import { NextResponse } from "next/server";
import { setSessionCookie, toPublicUser } from "@/lib/auth";
import { usersCollection } from "@/lib/mongodb";
import { verifyPassword } from "@/lib/password";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

// Verified against when the account does not exist, so response time does not
// reveal which emails/usernames are registered.
const DUMMY_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

export async function POST(request) {
  try {
    const body = await request.json();
    const identifier = String(body?.identifier ?? body?.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body?.password ?? "");

    const limited = rateLimit(
      `login:${getClientIp(request.headers)}:${identifier}`,
      10,
      15 * 60_000,
    );
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please try again in a few minutes." },
        { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
      );
    }

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/username and password are required." },
        { status: 400 },
      );
    }

    const users = await usersCollection();
    const user = await users.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    });

    if (!user) {
      await verifyPassword(password, DUMMY_HASH);
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401 },
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401 },
      );
    }

    await setSessionCookie({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      username: user.username,
    });

    return NextResponse.json({ user: toPublicUser(user, true) });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Failed to sign in." },
      { status: 500 },
    );
  }
}
