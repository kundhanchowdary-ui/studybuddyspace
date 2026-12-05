import { inspectBinaryMagicBytes } from "../utils/sanitize.ts";

export interface UploadScanResult {
  clean: boolean;
  reason?: string;
}

const PDF_ACTIVE_CONTENT_MARKERS = [
  /\/JavaScript\b/i,
  /\/JS\b/i,
  /\/Launch\b/i,
  /\/RichMedia\b/i,
  /<script[\s>]/i,
  /<\?php\b/i,
];

/**
 * Inspect uploaded bytes from storage: verifies binary magic signature against
 * declared MIME type and rejects PDFs/images containing embedded script/executable payloads.
 */
export function scanUploadedBytes(bytes: Uint8Array, declaredMime: string): UploadScanResult {
  if (!bytes || bytes.length === 0) {
    return { clean: false, reason: "Empty file payload." };
  }

  const isPdf = declaredMime === "application/pdf";
  const isImage = ["image/png", "image/jpeg", "image/webp"].includes(declaredMime);
  if (!isPdf && !isImage) {
    return { clean: false, reason: "Disallowed MIME type." };
  }

  if (!inspectBinaryMagicBytes(bytes, isPdf ? "pdf" : "image")) {
    return { clean: false, reason: "File signature does not match declared MIME type." };
  }

  // Decode up to 512 KB slice as latin1 to detect active scripts or polyglot payloads
  const sample = new TextDecoder("latin1").decode(bytes.subarray(0, 524_288));
  if (isPdf) {
    for (const pattern of PDF_ACTIVE_CONTENT_MARKERS) {
      if (pattern.test(sample)) {
        return { clean: false, reason: "PDF contains disallowed active/script actions." };
      }
    }
  } else {
    if (/<script[\s>]/i.test(sample) || /<\?php\b/i.test(sample) || /<html[\s>]/i.test(sample)) {
      return { clean: false, reason: "Image contains suspicious HTML or script tags." };
    }
  }

  return { clean: true };
}
