import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createComment, listCommentsForPost } from "@/lib/posts";

export async function GET(
  _request,
  context,
) {
  try {
    const { id } = await context.params;
    const comments = await listCommentsForPost(id);
    return NextResponse.json({ comments });
  } catch (error) {
    unstable_rethrow(error);
    console.error("List comments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch comments." },
      { status: 500 },
    );
  }
}

export async function POST(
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
    const content = String(body?.content ?? "").trim();

    if (content.length < 1 || content.length > 1000) {
      return NextResponse.json(
        { error: "Comment must be between 1 and 1000 characters." },
        { status: 400 },
      );
    }

    const comment = await createComment({
      postId: id,
      authorId: current.id,
      content,
    });

    if (!comment) {
      return NextResponse.json(
        { error: "Published post not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("Create comment error:", error);
    return NextResponse.json(
      { error: "Failed to post comment." },
      { status: 500 },
    );
  }
}
