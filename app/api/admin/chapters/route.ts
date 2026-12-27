import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const bookId = searchParams.get("bookId");

  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from("chapters")
    .select(
      "id, book_id, chapter_number, is_free, coin_price, is_published, created_at, chapter_translations(id, language_code, title)"
    )
    .order("chapter_number", { ascending: true });

  if (bookId) {
    query = query.eq("book_id", bookId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const chapters = (data ?? []).sort(
    (a, b) => Number(a.chapter_number) - Number(b.chapter_number)
  );
  const maxNum = chapters.reduce(
    (max, ch) => Math.max(max, Math.floor(Number(ch.chapter_number))),
    0
  );

  return NextResponse.json({
    chapters,
    nextChapterNumber: maxNum + 1,
  });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      book_id?: string;
      chapter_number?: number | string;
      is_published?: boolean;
      is_free?: boolean;
      coin_price?: number;
      title?: string;
      content?: string;
    };

    const bookId = body.book_id?.trim();
    const chapterNumber = Number(body.chapter_number);
    const title = body.title?.trim();
    const content = body.content?.trim();
    const isPublished =
      typeof body.is_published === "boolean" ? body.is_published : true;
    const isFree = typeof body.is_free === "boolean" ? body.is_free : true;
    const coinPrice =
      typeof body.coin_price === "number" ? body.coin_price : 10;

    if (!bookId || !Number.isFinite(chapterNumber) || chapterNumber < 0) {
      return NextResponse.json(
        { error: "Valid book_id and chapter_number are required." },
        { status: 400 }
      );
    }

    if (!title || !content) {
      return NextResponse.json(
        { error: "English title and content are required." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();

    const { data: book } = await supabase
      .from("books")
      .select("id, slug")
      .eq("id", bookId)
      .maybeSingle();

    if (!book) {
      return NextResponse.json({ error: "Book not found." }, { status: 404 });
    }

    const { data: duplicate } = await supabase
      .from("chapters")
      .select("id")
      .eq("book_id", bookId)
      .eq("chapter_number", chapterNumber)
      .maybeSingle();

    if (duplicate) {
      return NextResponse.json(
        {
          error: `Chapter ${chapterNumber} already exists for this book.`,
        },
        { status: 409 }
      );
    }

    const { data: chapter, error: chapterError } = await supabase
      .from("chapters")
      .insert({
        book_id: bookId,
        chapter_number: chapterNumber,
        is_published: isPublished,
        is_free: isFree,
        coin_price: coinPrice,
      })
      .select(
        "id, book_id, chapter_number, is_free, coin_price, is_published, created_at"
      )
      .single();

    if (chapterError || !chapter) {
      return NextResponse.json(
        { error: chapterError?.message ?? "Failed to create chapter." },
        { status: 500 }
      );
    }

    const { error: transError } = await supabase
      .from("chapter_translations")
      .insert({
        chapter_id: chapter.id,
        language_code: "en",
        title,
        content,
      });

    if (transError) {
      await supabase.from("chapters").delete().eq("id", chapter.id);
      return NextResponse.json({ error: transError.message }, { status: 500 });
    }

    revalidateTag("books", { expire: 0 });
    revalidateTag("chapters", { expire: 0 });
    revalidateTag(`book-${book.slug}`, { expire: 0 });
    revalidateTag(`chapter-${book.slug}-${chapterNumber}`, { expire: 0 });

    return NextResponse.json({ chapter }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 }
    );
  }
}
