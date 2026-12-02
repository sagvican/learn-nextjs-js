import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { togglePostLike } from "@/lib/posts";

export async function POST(
  _request,
  context,
) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const result = await togglePostLike(id, current.id);
    if (!result) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Like post error:", error);
    return NextResponse.json(
      { error: "Failed to toggle like." },
      { status: 500 },
    );
  }
}
