import { createHash } from "node:crypto";
import { after } from "next/server";
import { postsCollection, usersCollection } from "./mongodb";

/** Every asset lives under inkwell/<userId>/<kind>/ so ownership is checkable. */
export const ROOT_FOLDER = "inkwell";

export class CloudinaryError extends Error {}

/**
 * Reads credentials from CLOUDINARY_CLOUD_NAME / _API_KEY / _API_SECRET, or from
 * the single CLOUDINARY_URL string Cloudinary shows in its dashboard.
 */
export function getCloudinaryConfig() {
  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
    CLOUDINARY_URL: url,
  } = process.env;

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  if (url) {
    try {
      const parsed = new URL(url);
      if (
        parsed.protocol === "cloudinary:" &&
        parsed.username &&
        parsed.password &&
        parsed.hostname
      ) {
        return {
          cloudName: parsed.hostname,
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      // fall through
    }
  }
  return null;
}

function sign(params, apiSecret) {
  const payload = Object.keys(params)
    .filter((key) => params[key] !== "")
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

/** Incoming transformations: cap dimensions so originals never get huge. */
const INCOMING_TRANSFORM = {
  cover: "c_limit,w_2400,h_2400",
  inline: "c_limit,w_2400,h_2400",
  avatar: "c_fill,g_auto,w_512,h_512",
};

const EXTENSION = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function uploadToCloudinary(
  data,
  mime,
  { userId, kind },
) {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new CloudinaryError("Cloudinary is not configured.");
  }

  const params = {
    allowed_formats: "jpg,png,webp,gif",
    folder: `${ROOT_FOLDER}/${userId}/${kind}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
    transformation: INCOMING_TRANSFORM[kind],
  };

  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, value);
  form.append("api_key", config.apiKey);
  form.append("signature", sign(params, config.apiSecret));
  form.append(
    "file",
    new Blob([new Uint8Array(data)], { type: mime }),
    `upload.${EXTENSION[mime]}`,
  );

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    { method: "POST", body: form, signal: AbortSignal.timeout(30_000) },
  );
  const json = (await res.json().catch(() => null));

  if (!res.ok || !json?.secure_url || !json.public_id) {
    throw new CloudinaryError(json?.error?.message || `HTTP ${res.status}`);
  }

  return {
    url: json.secure_url,
    publicId: json.public_id,
    width: json.width ?? 0,
    height: json.height ?? 0,
    bytes: json.bytes ?? data.byteLength,
  };
}

/**
 * Extracts our public_id (inkwell/<user>/<kind>/<name>) from a Cloudinary
 * delivery URL, ignoring transformations, version and extension. Returns null
 * for anything that is not one of this app's own Cloudinary assets.
 */
export function parseCloudinaryPublicId(url) {
  const config = getCloudinaryConfig();
  if (!config) return null;

  const match = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/.exec(
    url.split(/[?#]/)[0],
  );
  if (!match || match[1] !== config.cloudName) return null;

  const rest = match[2];
  const start = rest.indexOf(`${ROOT_FOLDER}/`);
  if (start === -1 || (start > 0 && rest[start - 1] !== "/")) return null;

  return rest.slice(start).replace(/\.[a-z0-9]+$/i, "");
}

/** True when `url` is an image this exact user uploaded (optionally of `kind`). */
export function isOwnedImage(
  url,
  userId,
  kind,
) {
  const publicId = parseCloudinaryPublicId(url);
  if (!publicId) return false;
  const prefix = `${ROOT_FOLDER}/${userId}/${kind ? `${kind}/` : ""}`;
  return publicId.startsWith(prefix);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function isStillReferenced(publicId) {
  const [posts, users] = await Promise.all([
    postsCollection(),
    usersCollection(),
  ]);
  const pattern = new RegExp(escapeRegex(publicId));
  const [inPosts, inUsers] = await Promise.all([
    posts.countDocuments(
      { $or: [{ coverImage: pattern }, { content: pattern }] },
      { limit: 1 },
    ),
    users.countDocuments({ avatarUrl: pattern }, { limit: 1 }),
  ]);
  return inPosts > 0 || inUsers > 0;
}

async function destroyAsset(publicId) {
  const config = getCloudinaryConfig();
  if (!config) return;

  const params = {
    invalidate: "true",
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.append(key, value);
  form.append("api_key", config.apiKey);
  form.append("signature", sign(params, config.apiSecret));

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
    { method: "POST", body: form, signal: AbortSignal.timeout(15_000) },
  );
  if (!res.ok) {
    throw new CloudinaryError(`destroy failed: HTTP ${res.status}`);
  }
}

/**
 * Deletes Cloudinary assets that were uploaded by `ownerId` and are no longer
 * referenced by any post or profile. Never throws: a failed cleanup must not
 * fail the user's save/delete.
 */
export async function cleanupImages(
  urls,
  ownerId,
) {
  const ids = new Set();
  for (const url of urls) {
    if (isOwnedImage(url, ownerId)) {
      const id = parseCloudinaryPublicId(url);
      if (id) ids.add(id);
    }
  }

  for (const id of ids) {
    try {
      if (await isStillReferenced(id)) continue;
      await destroyAsset(id);
    } catch (error) {
      console.error("Cloudinary cleanup failed:", id, error);
    }
  }
}

/** Runs cleanup after the response is sent (falls back to fire-and-forget). */
export function cleanupImagesInBackground(
  urls,
  ownerId,
) {
  if (urls.length === 0) return;
  const task = () => cleanupImages(urls, ownerId);
  try {
    after(task);
  } catch {
    void task();
  }
}
