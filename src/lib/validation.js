const AVATAR_PALETTE = [
  "#0f766e",
  "#b45309",
  "#1d4ed8",
  "#be123c",
  "#6d28d9",
  "#047857",
  "#c2410c",
  "#334155",
];

export function pickAvatarColor(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function slugify(input) {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return base || "untitled-post";
}

export function estimateReadingTime(content) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function buildExcerpt(excerpt, content) {
  const cleanExcerpt = (excerpt || "").trim();
  if (cleanExcerpt) {
    return cleanExcerpt.slice(0, 260);
  }
  const plain = content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[*_`>\[\]()!]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= 180) return plain;
  return `${plain.slice(0, 177).trimEnd()}...`;
}

export function normalizeTags(raw) {
  let items = [];
  if (Array.isArray(raw)) {
    items = raw.map((item) => String(item));
  } else if (typeof raw === "string") {
    items = raw.split(",");
  }

  const seen = new Set();
  const result = [];
  for (const item of items) {
    const clean = item
      .trim()
      .toLowerCase()
      .replace(/^#/, "")
      .replace(/[^a-z0-9-\s]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 24);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
    if (result.length >= 6) break;
  }
  return result;
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateUsername(username) {
  return /^[a-z0-9_]{3,24}$/.test(username);
}

export function validateCoverImage(url) {
  if (!url) return true;
  if (url.length > 600) return false;
  // "//host/x" is protocol-relative and must not pass as a local path.
  if (url.startsWith("/")) return !url.startsWith("//") && !url.includes("\\");
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Only same-site paths may be used as a post-login redirect target. */
export function safeNextPath(raw, fallback = "/dashboard") {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (raw.includes("\\") || /[\u0000-\u001f]/.test(raw)) return fallback;
  return raw;
}
