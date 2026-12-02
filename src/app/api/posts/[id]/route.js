import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/auth";
import {
  deletePost,
  getPostById,
  getPostBySlug,
  updatePost,
} from "@/lib/posts";
import { validateCoverImage } from "@/lib/validation";

export async function GET(
  _request,
  context,
) {
  try {
    const { id } = await context.params;
    const current = await getCurrentUser();

    const post = ObjectId.isValid(id)
      ? await getPostById(id, current?.id ?? null)
      : await getPostBySlug(id, current?.id ?? null);

    if (!post) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    return NextResponse.json({ post });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Get post error:", error);
    return NextResponse.json(
      { error: "Failed to fetch post." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request,
  context,
) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();

    if (body?.title !== undefined) {
      const title = String(body.title).trim();
      if (title.length < 3 || title.length > 140) {
        return NextResponse.json(
          { error: "Title must be between 3 and 140 characters." },
          { status: 400 },
        );
      }
    }

    if (body?.content !== undefined) {
      const content = String(body.content).trim();
      if (content.length < 10) {
        return NextResponse.json(
          { error: "Content must be at least 10 characters long." },
          { status: 400 },
        );
      }
    }

    if (body?.coverImage !== undefined) {
      const coverImage = String(body.coverImage).trim();
      if (!validateCoverImage(coverImage)) {
        return NextResponse.json(
          {
            error:
              "Cover image must be a valid http(s) URL or relative path.",
          },
          { status: 400 },
        );
      }
    }

    const status =
      body?.status === "draft" || body?.status === "published"
        ? body.status
        : undefined;

    const result = await updatePost(id, current.id, {
      title: body?.title !== undefined ? String(body.title) : undefined,
      excerpt: body?.excerpt !== undefined ? String(body.excerpt) : undefined,
      content: body?.content !== undefined ? String(body.content) : undefined,
      coverImage:
        body?.coverImage !== undefined ? String(body.coverImage) : undefined,
      tags: body?.tags,
      status,
    });

    if (result.error === "not_found") {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    if (result.error === "forbidden") {
      return NextResponse.json(
        { error: "You do not have permission to edit this post." },
        { status: 403 },
      );
    }

    return NextResponse.json({ post: result.post });
  } catch (error) {
    console.error("Update post error:", error);
    return NextResponse.json(
      { error: "Failed to update post." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request,
  context,
) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const result = await deletePost(id, current.id);

    if (result.error === "not_found") {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    if (result.error === "forbidden") {
      return NextResponse.json(
        { error: "You do not have permission to delete this post." },
        { status: 403 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete post error:", error);
    return NextResponse.json(
      { error: "Failed to delete post." },
      { status: 500 },
    );
  }
}
