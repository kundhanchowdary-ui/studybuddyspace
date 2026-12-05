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

/** Check file magic bytes for PDF (%PDF-) or allowed raster images. */
export async function hasValidMagicBytes(file: File, kind: "pdf" | "image"): Promise<boolean> {
  const buf = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (kind === "pdf") {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  }
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // WEBP: RIFF....WEBP
  if (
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
