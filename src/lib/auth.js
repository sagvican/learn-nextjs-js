import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { usersCollection } from "./mongodb";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./token";

export function toPublicUser(
  user,
  includeEmail = false,
) {
  return {
    id: user._id.toString(),
    name: user.name,
    username: user.username,
    ...(includeEmail ? { email: user.email } : {}),
    bio: user.bio || "",
    avatarColor: user.avatarColor || "#0f766e",
    avatarUrl: user.avatarUrl || "",
    createdAt: user.createdAt.toISOString(),
  };
}

export async function setSessionCookie(user) {
  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    username: user.username,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session || !ObjectId.isValid(session.userId)) {
    return null;
  }

  const users = await usersCollection();
  const user = await users.findOne({ _id: new ObjectId(session.userId) });
  if (!user) {
    return null;
  }

  return toPublicUser(user, true);
}
