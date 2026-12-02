import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  createPost,
  listPostsByAuthor,
  listPublishedPosts,
} from "@/lib/posts";
import { validateCoverImage } from "@/lib/validation";

export async function GET(request) {
  try {
    const { searchParams } = request.nextUrl;
    const mine = searchParams.get("mine");
    const current = await getCurrentUser();

    if (mine === "1") {
      if (!current) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const statusParam = searchParams.get("status");
      const status =
        statusParam === "draft" || statusParam === "published"
          ? statusParam
          : undefined;
      const posts = await listPostsByAuthor(current.id, status);
      return NextResponse.json({ posts });
    }

    const q = searchParams.get("q") || undefined;
    const tag = searchParams.get("tag") || undefined;
    const authorId = searchParams.get("authorId") || undefined;
    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "9");

    const data = await listPublishedPosts({
      q,
      tag,
      authorId,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 9,
      viewerId: current?.id ?? null,
    });

    return NextResponse.json(data);
  } catch (error) {
    unstable_rethrow(error);
    console.error("List posts error:", error);
    return NextResponse.json(
      { error: "Failed to load posts." },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body?.title ?? "").trim();
    const content = String(body?.content ?? "").trim();
    const excerpt =
      body?.excerpt !== undefined ? String(body.excerpt) : undefined;
    const coverImage = String(body?.coverImage ?? "").trim();
    const status =
      body?.status === "draft" ? "draft" : "published";

    if (title.length < 3 || title.length > 140) {
      return NextResponse.json(
        { error: "Title must be between 3 and 140 characters." },
        { status: 400 },
      );
    }

    if (content.length < 10) {
      return NextResponse.json(
        { error: "Content must be at least 10 characters long." },
        { status: 400 },
      );
    }

    if (!validateCoverImage(coverImage)) {
      return NextResponse.json(
        { error: "Cover image must be a valid http(s) URL or relative path." },
        { status: 400 },
      );
    }

    const post = await createPost({
      authorId: current.id,
      title,
      excerpt,
      content,
      coverImage,
      tags: body?.tags,
      status,
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Create post error:", error);
    return NextResponse.json(
      { error: "Failed to create post." },
      { status: 500 },
    );
  }
}
