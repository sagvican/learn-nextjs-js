import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { incrementPostViews } from "@/lib/posts";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(
  request,
  context,
) {
  try {
    const { id } = await context.params;

    // One counted view per visitor per post per minute is plenty.
    const limited = rateLimit(`view:${getClientIp(request.headers)}:${id}`, 1, 60_000);
    if (!limited.ok) {
      return NextResponse.json({ counted: false });
    }

    const current = await getCurrentUser();
    const counted = await incrementPostViews(id, current?.id ?? null);
    return NextResponse.json({ counted });
  } catch (error) {
    console.error("View count error:", error);
    return NextResponse.json({ counted: false }, { status: 500 });
  }
}
