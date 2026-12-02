
export const SESSION_COOKIE_NAME = "inkwell_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const DEV_FALLBACK_SECRET =
  "inkwell-local-dev-secret-change-me-in-production-32bytes";

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    // Fail closed: a guessable fallback would let anyone forge sessions.
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }
  return DEV_FALLBACK_SECRET;
}

function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input) {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + "=".repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(usage) {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usage,
  );
}

export async function signSessionToken(
  payload,
) {
  const fullPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoder = new TextEncoder();
  const body = toBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey(["sign"]);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(body),
  );
  const sig = toBase64Url(new Uint8Array(signature));
  return `${body}.${sig}`;
}

export async function verifySessionToken(
  token,
) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const sigBytes = fromBase64Url(sig);
  const bodyBytes = fromBase64Url(body);
  if (!sigBytes || !bodyBytes) return null;

  try {
    const encoder = new TextEncoder();
    const key = await importHmacKey(["verify"]);
    const sigBuffer = new Uint8Array(sigBytes).buffer;
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      encoder.encode(body),
    );
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(bodyBytes),
    );
    if (
      !decoded ||
      typeof decoded.userId !== "string" ||
      typeof decoded.exp !== "number" ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return decoded;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("SESSION_SECRET")) {
      console.error(error.message);
    }
    return null;
  }
}
