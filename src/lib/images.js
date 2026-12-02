/**
 * Client-safe image helpers shared by the upload UI, the upload API route and
 * the renderers. Nothing in here may import server-only modules.
 */

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(",");
export const IMAGE_FORMAT_LABEL = "JPG, PNG, WebP or GIF";

const MB = 1024 * 1024;

/** Maximum upload size per image kind. Enforced on the client AND the server. */
export const IMAGE_LIMITS = {
  cover: { maxBytes: 5 * MB },
  inline: { maxBytes: 5 * MB },
  avatar: { maxBytes: 2 * MB },
};

export const LARGEST_IMAGE_BYTES = Math.max(
  ...Object.values(IMAGE_LIMITS).map((l) => l.maxBytes),
);

export function isImageKind(value) {
  return value === "cover" || value === "avatar" || value === "inline";
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0)} MB`;
}

/** Returns a human-readable error, or null when the file is acceptable. */
export function validateImageFile(
  file,
  kind,
) {
  const { maxBytes } = IMAGE_LIMITS[kind];
  if (file.size <= 0) {
    return "That file is empty.";
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `Unsupported file type. Please use ${IMAGE_FORMAT_LABEL}.`;
  }
  if (file.size > maxBytes) {
    return `Image is too large (${formatBytes(file.size)}). The limit is ${formatBytes(maxBytes)}.`;
  }
  return null;
}

/**
 * Only http(s) URLs and single-slash relative paths are allowed as image
 * sources. `//host/path` (protocol-relative) is rejected on purpose.
 */
export function safeImageSrc(url) {
  if (!url) return null;
  const value = url.trim();
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) {
    return value;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? value
      : null;
  } catch {
    return null;
  }
}

/**
 * Adds on-the-fly optimisation (f_auto, q_auto and an optional resize) to
 * Cloudinary delivery URLs. Any other URL is returned untouched.
 */
export function cloudinaryUrl(
  url,
  { width, height, crop = "limit" } = {},
) {
  const match = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/.exec(
    url,
  );
  if (!match) return url;

  const transforms = ["f_auto", "q_auto"];
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (width || height) transforms.push(`c_${crop}`);
  if (crop === "fill") transforms.push("g_auto");

  return `${match[1]}${transforms.join(",")}/${match[2]}`;
}
