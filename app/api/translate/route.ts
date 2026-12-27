import { GoogleGenerativeAI } from "@google/generative-ai";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import {
  getLanguageInfo,
  isSupportedLanguage,
  type ChapterTranslation,
  type LanguageCode,
} from "@/types/database";

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"];

interface TranslateRequestBody {
  chapterId?: string;
  targetLanguage?: string;
  force?: boolean;
}

function parseGeminiJson(rawText: string): { title: string; content: string } {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned) as { title?: unknown; content?: unknown };
  if (
    typeof parsed.title !== "string" ||
    typeof parsed.content !== "string" ||
    !parsed.content.trim()
  ) {
    throw new Error("Invalid JSON structure from translation model");
  }

  return {
    title: parsed.title.trim(),
    content: parsed.content.trim(),
  };
}

async function translateWithGemini(
  title: string,
  content: string,
  targetLanguage: LanguageCode
): Promise<{ title: string; content: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const langInfo = getLanguageInfo(targetLanguage);
  const genAI = new GoogleGenerativeAI(apiKey);

  const prompt = `You are a professional literary translator for web novels.
Translate the following novel chapter from English into ${langInfo.label} (${langInfo.nativeName}).

Rules:
1. Preserve the literary tone, pacing, dialogue formatting, and all paragraph breaks (\\n\\n).
2. Translate naturally and idiomatically for ${langInfo.label} readers. Do not leave untranslated English sentences unless they are proper nouns/names that work better kept.
3. Return ONLY a valid JSON object with two string keys: "title" and "content". Do not wrap in markdown or add commentary.

Input JSON:
${JSON.stringify({ title, content })}`;

  let lastError: unknown = null;

  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      return parseGeminiJson(text);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Translation failed");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TranslateRequestBody;
    const chapterId = body.chapterId?.trim();
    const targetLanguage = body.targetLanguage?.trim();
    const force = body.force === true;

    if (!chapterId || !targetLanguage || !isSupportedLanguage(targetLanguage)) {
      return NextResponse.json(
        { error: "Valid chapterId and targetLanguage are required." },
        { status: 400 }
      );
    }

    if (force) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const supabase = createSupabaseAdminClient();

    // 1. Check if translation already exists
    const { data: existing } = await supabase
      .from("chapter_translations")
      .select("id, chapter_id, language_code, title, content, created_at")
      .eq("chapter_id", chapterId)
      .eq("language_code", targetLanguage)
      .maybeSingle();

    if (existing && !force) {
      return NextResponse.json({
        translation: existing as ChapterTranslation,
        cached: true,
      });
    }

    if (targetLanguage === "en") {
      if (existing) {
        return NextResponse.json({
          translation: existing as ChapterTranslation,
          cached: true,
        });
      }
      return NextResponse.json(
        { error: "English source translation not found." },
        { status: 404 }
      );
    }

    // 2. Fetch English source translation and chapter/book metadata for cache invalidation
    const [{ data: englishSource }, { data: chapterMeta }] = await Promise.all([
      supabase
        .from("chapter_translations")
        .select("id, chapter_id, language_code, title, content, created_at")
        .eq("chapter_id", chapterId)
        .eq("language_code", "en")
        .maybeSingle(),
      supabase
        .from("chapters")
        .select("chapter_number, books(slug)")
        .eq("id", chapterId)
        .maybeSingle(),
    ]);

    if (!englishSource) {
      return NextResponse.json(
        { error: "English source chapter is missing." },
        { status: 404 }
      );
    }

    // 3. Translate via Gemini API
    const translated = await translateWithGemini(
      englishSource.title,
      englishSource.content,
      targetLanguage
    );

    // 4. Save or overwrite in chapter_translations
    let savedTranslation: ChapterTranslation;

    if (existing && force) {
      const { data: updated, error: updateError } = await supabase
        .from("chapter_translations")
        .update({
          title: translated.title,
          content: translated.content,
        })
        .eq("id", existing.id)
        .select("id, chapter_id, language_code, title, content, created_at")
        .single();

      if (updateError || !updated) {
        throw new Error(updateError?.message ?? "Failed to update translation");
      }
      savedTranslation = updated as ChapterTranslation;
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("chapter_translations")
        .insert({
          chapter_id: chapterId,
          language_code: targetLanguage,
          title: translated.title,
          content: translated.content,
        })
        .select("id, chapter_id, language_code, title, content, created_at")
        .single();

      if (insertError) {
        // Handle race condition if another request inserted concurrently
        const { data: concurrent } = await supabase
          .from("chapter_translations")
          .select("id, chapter_id, language_code, title, content, created_at")
          .eq("chapter_id", chapterId)
          .eq("language_code", targetLanguage)
          .maybeSingle();

        if (concurrent) {
          return NextResponse.json({
            translation: concurrent as ChapterTranslation,
            cached: true,
          });
        }

        throw new Error(insertError.message);
      }

      savedTranslation = inserted as ChapterTranslation;
    }

    // 5. Revalidate cached chapter data
    if (chapterMeta) {
      const bookRel = Array.isArray(chapterMeta.books)
        ? chapterMeta.books[0]
        : chapterMeta.books;
      if (bookRel?.slug) {
        revalidateTag(
          `chapter-${bookRel.slug}-${chapterMeta.chapter_number}`,
          { expire: 0 }
        );
      }
    }

    return NextResponse.json({
      translation: savedTranslation,
      cached: false,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Translation failed";
    return NextResponse.json(
      { error: message, fallbackLanguage: "en" },
      { status: 500 }
    );
  }
}
