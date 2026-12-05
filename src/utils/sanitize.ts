/** Normalize Unicode to NFC and strip control characters before storing/rendering. */
export function sanitizePlainText(input: string, maxLength = 2000): string {
  return input
    .normalize("NFC")
    .split("\0")
    .join("")
    .replace(/[<>]/g, (ch) => (ch === "<" ? "&lt;" : "&gt;"))
    .trim()
    .slice(0, maxLength);
}

/** Validate strong user passwords: >= 8 chars, upper, lower, digit, symbol. */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 72) return "Password must be 72 characters or fewer.";
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter.";
  if (!/[0-9]/.test(password)) return "Include at least one number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Include at least one symbol (e.g. !@#$%).";
  return null;
}

/** Sanitize AI Markdown responses against unsafe link schemes or HTML injection. */
export function sanitizeAiOutput(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?(script|iframe|object|embed|form)[^>]*>/gi, "")
    .replace(/\((?:\s*)(javascript|vbscript|data:text\/html):[^)]*\)/gi, "(#blocked-uri)")
    .trim();
}

/** Check raw file magic bytes against declared PDF/image type. */
export function inspectBinaryMagicBytes(bytes: Uint8Array, kind: "pdf" | "image"): boolean {
  if (kind === "pdf") {
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }
  if (bytes.length < 4) return false;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  return false;
}

/** Check File magic bytes in browser uploads for PDF (%PDF-) or raster images. */
export async function hasValidMagicBytes(file: File, kind: "pdf" | "image"): Promise<boolean> {
  const buf = await file.slice(0, 12).arrayBuffer();
  return inspectBinaryMagicBytes(new Uint8Array(buf), kind);
}

export type Sm2Rating = "again" | "hard" | "good" | "easy";

export function scheduleSm2(
  rating: Sm2Rating,
  prevIntervalDays: number,
  prevEase: number,
  prevReps: number,
): { intervalDays: number; easeFactor: number; repetitions: number; nextReviewAt: string } {
  const q = rating === "again" ? 1 : rating === "hard" ? 3 : rating === "good" ? 4 : 5;
  let repetitions = prevReps;
  let intervalDays = prevIntervalDays;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(prevIntervalDays * prevEase);
    repetitions += 1;
  }

  const easeFactor = Math.max(
    1.3,
    Number((prevEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)),
  );
  const next = new Date(Date.now() + intervalDays * 86400_000).toISOString();
  return { intervalDays, easeFactor, repetitions, nextReviewAt: next };
}
