
/**
 * Detects the real image type from the file's magic bytes. The browser-supplied
 * MIME type and file extension are trivially spoofable, so they are never
 * trusted on their own.
 */
export function sniffImageType(buf) {
  if (buf.length < 12) return null;

  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";

  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return "image/png";
  }

  const head = String.fromCharCode(...buf.subarray(0, 6));
  if (head === "GIF87a" || head === "GIF89a") return "image/gif";

  const riff = String.fromCharCode(...buf.subarray(0, 4));
  const webp = String.fromCharCode(...buf.subarray(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";

  return null;
}
