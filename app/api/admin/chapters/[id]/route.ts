import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import { isSupportedLanguage } from "@/types/database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createSupabaseAdminClient();

  const { data: chapter, error } = await supabase
    .from("chapters")
    .select(
      "id, book_id, chapter_number, is_free, coin_price, is_published, created_at, books(id, slug, title), chapter_translations(id, language_code, title, content, created_at)"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!chapter) {
    return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  }

  return NextResponse.json({ chapter });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as {
      chapter_number?: number | string;
      is_published?: boolean;
      is_free?: boolean;
      coin_price?: number;
      title?: string;
      content?: string;
      translationUpdate?: {
        language_code?: string;
        title?: string;
        content?: string;
      };
    };

    const supabase = createSupabaseAdminClient();
    const { data: existing } = await supabase
      .from("chapters")
      .select("id, book_id, chapter_number, books(slug)")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    const chapterUpdates: Record<string, unknown> = {};

    if (body.chapter_number !== undefined) {
      const num = Number(body.chapter_number);
      if (!Number.isFinite(num) || num < 0) {
        return NextResponse.json(
          { error: "Invalid chapter number." },
          { status: 400 }
        );
      }
      if (num !== Number(existing.chapter_number)) {
        const { data: conflict } = await supabase
          .from("chapters")
          .select("id")
          .eq("book_id", existing.book_id)
          .eq("chapter_number", num)
          .neq("id", id)
          .maybeSingle();
        if (conflict) {
          return NextResponse.json(
            { error: `Chapter ${num} already exists for this book.` },
            { status: 409 }
          );
        }
      }
      chapterUpdates.chapter_number = num;
    }

    if (typeof body.is_published === "boolean") {
      chapterUpdates.is_published = body.is_published;
    }
    if (typeof body.is_free === "boolean") {
      chapterUpdates.is_free = body.is_free;
    }
    if (typeof body.coin_price === "number") {
      chapterUpdates.coin_price = body.coin_price;
    }

    let updatedChapter = existing;
    if (Object.keys(chapterUpdates).length > 0) {
      const { data, error } = await supabase
        .from("chapters")
        .update(chapterUpdates)
        .eq("id", id)
        .select(
          "id, book_id, chapter_number, is_free, coin_price, is_published, created_at"
        )
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      updatedChapter = { ...data, books: existing.books };
    }

    // Update English translation if title or content provided
    if (typeof body.title === "string" || typeof body.content === "string") {
      const { data: enTrans } = await supabase
        .from("chapter_translations")
        .select("id, title, content")
        .eq("chapter_id", id)
        .eq("language_code", "en")
        .maybeSingle();

      const nextTitle =
        typeof body.title === "string"
          ? body.title.trim()
          : enTrans?.title ?? "";
      const nextContent =
        typeof body.content === "string"
          ? body.content.trim()
          : enTrans?.content ?? "";

      if (!nextTitle || !nextContent) {
        return NextResponse.json(
          { error: "English title and content cannot be empty." },
          { status: 400 }
        );
      }

      if (enTrans) {
        const { error: updateTransErr } = await supabase
          .from("chapter_translations")
          .update({ title: nextTitle, content: nextContent })
          .eq("id", enTrans.id);

        if (updateTransErr) {
          return NextResponse.json(
            { error: updateTransErr.message },
            { status: 500 }
          );
        }
      } else {
        const { error: insertTransErr } = await supabase
          .from("chapter_translations")
          .insert({
            chapter_id: id,
            language_code: "en",
            title: nextTitle,
            content: nextContent,
          });

        if (insertTransErr) {
          return NextResponse.json(
            { error: insertTransErr.message },
            { status: 500 }
          );
        }
      }
    }

    // Update or create a specific non-English translation when provided
    if (body.translationUpdate) {
      const lang = body.translationUpdate.language_code?.trim();
      const trTitle = body.translationUpdate.title?.trim();
      const trContent = body.translationUpdate.content?.trim();

      if (!lang || !isSupportedLanguage(lang) || lang === "en") {
        return NextResponse.json(
          { error: "Valid target translation language_code is required." },
          { status: 400 }
        );
      }

      if (!trTitle || !trContent) {
        return NextResponse.json(
          { error: "Translation title and content cannot be empty." },
          { status: 400 }
        );
      }

      const { data: existingTr } = await supabase
        .from("chapter_translations")
        .select("id")
        .eq("chapter_id", id)
        .eq("language_code", lang)
        .maybeSingle();

      if (existingTr) {
        const { error: trUpdateErr } = await supabase
          .from("chapter_translations")
          .update({ title: trTitle, content: trContent })
          .eq("id", existingTr.id);

        if (trUpdateErr) {
          return NextResponse.json(
            { error: trUpdateErr.message },
            { status: 500 }
          );
        }
      } else {
        const { error: trInsertErr } = await supabase
          .from("chapter_translations")
          .insert({
            chapter_id: id,
            language_code: lang,
            title: trTitle,
            content: trContent,
          });

        if (trInsertErr) {
          return NextResponse.json(
            { error: trInsertErr.message },
            { status: 500 }
          );
        }
      }
    }

    const bookObj = Array.isArray(existing.books)
      ? existing.books[0]
      : existing.books;

    revalidateTag("books", { expire: 0 });
    revalidateTag("chapters", { expire: 0 });
    if (bookObj?.slug) {
      revalidateTag(`book-${bookObj.slug}`, { expire: 0 });
      revalidateTag(
        `chapter-${bookObj.slug}-${existing.chapter_number}`,
        { expire: 0 }
      );
      revalidateTag(
        `chapter-${bookObj.slug}-${updatedChapter.chapter_number}`,
        { expire: 0 }
      );
    }

    return NextResponse.json({ chapter: updatedChapter });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createSupabaseAdminClient();

  const { data: existing } = await supabase
    .from("chapters")
    .select("id, chapter_number, books(slug)")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
  }

  await supabase.from("chapter_translations").delete().eq("chapter_id", id);
  const { error } = await supabase.from("chapters").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const bookObj = Array.isArray(existing.books)
    ? existing.books[0]
    : existing.books;

  revalidateTag("books", { expire: 0 });
  revalidateTag("chapters", { expire: 0 });
  if (bookObj?.slug) {
    revalidateTag(`book-${bookObj.slug}`, { expire: 0 });
    revalidateTag(
      `chapter-${bookObj.slug}-${existing.chapter_number}`,
      { expire: 0 }
    );
  }

  return NextResponse.json({ deleted: true });
}
