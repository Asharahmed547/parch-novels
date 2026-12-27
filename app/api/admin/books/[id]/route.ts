import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { BookStatus } from "@/types/database";

const VALID_STATUSES: BookStatus[] = ["ongoing", "completed", "draft"];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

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
  const { data: book, error } = await supabase
    .from("books")
    .select("id, slug, title, summary, cover_url, genres, status, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  return NextResponse.json({ book });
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
      title?: string;
      slug?: string;
      summary?: string;
      cover_url?: string | null;
      genres?: string[];
      status?: BookStatus;
    };

    const supabase = createSupabaseAdminClient();
    const { data: existingBook } = await supabase
      .from("books")
      .select("id, slug")
      .eq("id", id)
      .maybeSingle();

    if (!existingBook) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (!trimmed) {
        return NextResponse.json(
          { error: "Title cannot be empty." },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (typeof body.slug === "string") {
      const cleaned = slugify(body.slug);
      if (!cleaned) {
        return NextResponse.json(
          { error: "Valid slug is required." },
          { status: 400 }
        );
      }
      if (cleaned !== existingBook.slug) {
        const { data: slugTaken } = await supabase
          .from("books")
          .select("id")
          .eq("slug", cleaned)
          .neq("id", id)
          .maybeSingle();
        if (slugTaken) {
          return NextResponse.json(
            { error: "Another book already uses this slug." },
            { status: 409 }
          );
        }
      }
      updates.slug = cleaned;
    }

    if (typeof body.summary === "string") {
      updates.summary = body.summary.trim();
    }

    if (body.cover_url !== undefined) {
      updates.cover_url = body.cover_url ? body.cover_url.trim() : null;
    }

    if (Array.isArray(body.genres)) {
      updates.genres = body.genres.map((g) => g.trim()).filter(Boolean);
    }

    if (body.status && VALID_STATUSES.includes(body.status)) {
      updates.status = body.status;
    }

    const { data: updated, error } = await supabase
      .from("books")
      .update(updates)
      .eq("id", id)
      .select("id, slug, title, summary, cover_url, genres, status, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateTag("books", { expire: 0 });
    revalidateTag("chapters", { expire: 0 });
    revalidateTag(`book-${existingBook.slug}`, { expire: 0 });
    revalidateTag(`book-${updated.slug}`, { expire: 0 });

    return NextResponse.json({ book: updated });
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

  const { data: book } = await supabase
    .from("books")
    .select("id, slug")
    .eq("id", id)
    .maybeSingle();

  if (!book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  // Delete child translations & chapters defensively in case FK cascade isn't set
  const { data: chapters } = await supabase
    .from("chapters")
    .select("id")
    .eq("book_id", id);

  if (chapters && chapters.length > 0) {
    const chapterIds = chapters.map((c) => c.id);
    await supabase
      .from("chapter_translations")
      .delete()
      .in("chapter_id", chapterIds);
    await supabase.from("chapters").delete().eq("book_id", id);
  }

  const { error } = await supabase.from("books").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidateTag("books", { expire: 0 });
  revalidateTag("chapters", { expire: 0 });
  revalidateTag(`book-${book.slug}`, { expire: 0 });

  return NextResponse.json({ deleted: true });
}
