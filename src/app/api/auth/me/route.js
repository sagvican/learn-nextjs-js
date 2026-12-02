import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser, setSessionCookie, toPublicUser } from "@/lib/auth";
import { cleanupImagesInBackground, isOwnedImage } from "@/lib/cloudinary";
import { usersCollection } from "@/lib/mongodb";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(request) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const name =
      body?.name !== undefined ? String(body.name).trim() : current.name;
    const bio =
      body?.bio !== undefined
        ? String(body.bio).trim().slice(0, 240)
        : current.bio;
    const avatarColor =
      body?.avatarColor !== undefined &&
      /^#[0-9a-fA-F]{6}$/.test(String(body.avatarColor))
        ? String(body.avatarColor)
        : current.avatarColor;

    let avatarUrl = current.avatarUrl;
    if (body?.avatarUrl !== undefined) {
      const next = String(body.avatarUrl).trim();
      // Only images this user uploaded as an avatar are accepted (or "" to clear).
      if (next && !isOwnedImage(next, current.id, "avatar")) {
        return NextResponse.json(
          { error: "Please upload your avatar using the image uploader." },
          { status: 400 },
        );
      }
      avatarUrl = next;
    }

    if (name.length < 2 || name.length > 60) {
      return NextResponse.json(
        { error: "Name must be between 2 and 60 characters." },
        { status: 400 },
      );
    }

    const users = await usersCollection();
    await users.updateOne(
      { _id: new ObjectId(current.id) },
      {
        $set: {
          name,
          bio,
          avatarColor,
          avatarUrl,
          updatedAt: new Date(),
        },
      },
    );

    const updated = await users.findOne({ _id: new ObjectId(current.id) });
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (current.avatarUrl && current.avatarUrl !== avatarUrl) {
      cleanupImagesInBackground([current.avatarUrl], current.id);
    }

    await setSessionCookie({
      id: updated._id.toString(),
      email: updated.email,
      name: updated.name,
      username: updated.username,
    });

    return NextResponse.json({ user: toPublicUser(updated, true) });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 },
    );
  }
}
