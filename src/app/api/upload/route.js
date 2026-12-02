import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  CloudinaryError,
  getCloudinaryConfig,
  uploadToCloudinary,
} from "@/lib/cloudinary";
import {
  IMAGE_FORMAT_LABEL,
  IMAGE_LIMITS,
  LARGEST_IMAGE_BYTES,
  formatBytes,
  isImageKind,
  validateImageFile,
} from "@/lib/images";
import { rateLimit } from "@/lib/rate-limit";
import { sniffImageType } from "@/lib/upload";

// Multipart framing adds a little overhead on top of the file itself.
const MULTIPART_OVERHEAD = 256 * 1024;

export async function POST(request) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Please sign in to upload." }, { status: 401 });
    }

    if (!getCloudinaryConfig()) {
      return NextResponse.json(
        { error: "Image uploads are not configured on this server." },
        { status: 503 },
      );
    }

    const limited = rateLimit(`upload:${current.id}`, 20, 10 * 60_000);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many uploads. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
      );
    }

    // Reject oversized bodies before buffering anything.
    const contentLength = Number(request.headers.get("content-length"));
    if (!Number.isFinite(contentLength) || contentLength <= 0) {
      return NextResponse.json({ error: "Missing Content-Length." }, { status: 411 });
    }
    if (contentLength > LARGEST_IMAGE_BYTES + MULTIPART_OVERHEAD) {
      return NextResponse.json(
        { error: `Image is too large. The limit is ${formatBytes(LARGEST_IMAGE_BYTES)}.` },
        { status: 413 },
      );
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
    }

    const kind = form.get("kind");
    const file = form.get("file");
    if (!isImageKind(kind)) {
      return NextResponse.json({ error: "Unknown image type." }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image was provided." }, { status: 400 });
    }

    const invalid = validateImageFile(file, kind);
    if (invalid) {
      const status = file.size > IMAGE_LIMITS[kind].maxBytes ? 413 : 400;
      return NextResponse.json({ error: invalid }, { status });
    }

    // Trust the bytes, not the declared MIME type or extension.
    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = sniffImageType(bytes);
    if (!detected) {
      return NextResponse.json(
        { error: `That doesn't look like a valid image. Please use ${IMAGE_FORMAT_LABEL}.` },
        { status: 400 },
      );
    }

    const uploaded = await uploadToCloudinary(bytes, detected, {
      userId: current.id,
      kind,
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Upload error:", error);
    const message =
      error instanceof CloudinaryError
        ? "The image service rejected this upload. Try a different image."
        : "Failed to upload image.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
