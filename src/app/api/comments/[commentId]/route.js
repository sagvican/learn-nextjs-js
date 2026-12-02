import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteComment } from "@/lib/posts";

export async function DELETE(
  _request,
  context,
) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { commentId } = await context.params;
    const result = await deleteComment(commentId, current.id);

    if (result.error === "not_found") {
      return NextResponse.json(
        { error: "Comment not found." },
        { status: 404 },
      );
    }
    if (result.error === "forbidden") {
      return NextResponse.json(
        { error: "You do not have permission to delete this comment." },
        { status: 403 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete comment error:", error);
    return NextResponse.json(
      { error: "Failed to delete comment." },
      { status: 500 },
    );
  }
}
