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

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: books, error } = await supabase
    .from("books")
    .select(
      "id, slug, title, summary, cover_url, genres, status, created_at, chapters(id, is_published)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ books: books ?? [] });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      slug?: string;
      summary?: string;
      cover_url?: string | null;
      genres?: string[];
      status?: BookStatus;
    };

    const title = body.title?.trim();
    const rawSlug = body.slug?.trim() || title || "";
    const slug = slugify(rawSlug);
    const summary = body.summary?.trim() || "";
    const coverUrl = body.cover_url?.trim() || null;
    const genres = Array.isArray(body.genres)
      ? body.genres.map((g) => g.trim()).filter(Boolean)
      : [];
    const status: BookStatus =
      body.status && VALID_STATUSES.includes(body.status)
        ? body.status
        : "draft";

    if (!title || !slug) {
      return NextResponse.json(
        { error: "Title and a valid slug are required." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();

    const { data: existingSlug } = await supabase
      .from("books")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existingSlug) {
      return NextResponse.json(
        { error: "A book with this slug already exists." },
        { status: 409 }
      );
    }

    const { data: created, error } = await supabase
      .from("books")
      .insert({
        title,
        slug,
        summary,
        cover_url: coverUrl,
        genres,
        status,
      })
      .select("id, slug, title, summary, cover_url, genres, status, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateTag("books", { expire: 0 });
    revalidateTag(`book-${created.slug}`, { expire: 0 });

    return NextResponse.json({ book: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid request" },
      { status: 400 }
    );
  }
}
