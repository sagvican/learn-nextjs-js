import { NextResponse } from "next/server";
import { setSessionCookie, toPublicUser } from "@/lib/auth";
import { usersCollection } from "@/lib/mongodb";
import { hashPassword } from "@/lib/password";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import {
  pickAvatarColor,
  validateEmail,
  validateUsername,
} from "@/lib/validation";

export async function POST(request) {
  try {
    const limited = rateLimit(`register:${getClientIp(request.headers)}`, 8, 60 * 60_000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
      );
    }

    const body = await request.json();
    const name = String(body?.name ?? "").trim();
    const username = String(body?.username ?? "").trim().toLowerCase();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const bio = String(body?.bio ?? "").trim().slice(0, 240);

    if (name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { error: "Name must be between 2 and 60 characters." },
        { status: 400 },
      );
    }

    if (!validateUsername(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3-24 characters using lowercase letters, numbers, or underscores.",
        },
        { status: 400 },
      );
    }

    if (!validateEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    if (password.length < 6 || password.length > 100) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 },
      );
    }

    const users = await usersCollection();
    const existing = await users.findOne({
      $or: [{ email }, { username }],
    });

    if (existing) {
      const conflictField =
        existing.email === email ? "email" : "username";
      return NextResponse.json(
        {
          error:
            conflictField === "email"
              ? "An account with this email already exists."
              : "This username is already taken.",
        },
        { status: 409 },
      );
    }

    const now = new Date();
    const passwordHash = await hashPassword(password);
    const avatarColor = pickAvatarColor(username);

    const newUser = {
      name,
      username,
      email,
      passwordHash,
      bio,
      avatarColor,
      createdAt: now,
      updatedAt: now,
    };

    const result = await users.insertOne(newUser);
    const createdDoc = { ...newUser, _id: result.insertedId };

    await setSessionCookie({
      id: result.insertedId.toString(),
      email,
      name,
      username,
    });

    return NextResponse.json(
      { user: toPublicUser(createdDoc, true) },
      { status: 201 },
    );
  } catch (error) {
    if (error?.code === 11000) {
      // Lost a race against another sign-up with the same email/username.
      return NextResponse.json(
        { error: "That email or username is already taken." },
        { status: 409 },
      );
    }
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Failed to create account." },
      { status: 500 },
    );
  }
}
