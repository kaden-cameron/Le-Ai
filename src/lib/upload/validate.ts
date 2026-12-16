export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB ?? 10) * 1024 * 1024;

export type FileKind = "pdf" | "jpeg" | "png" | "webp";

export class UploadError extends Error {
  constructor(public userMessage: string) {
    super(userMessage);
  }
}

/** Detects the real file type from its first bytes; the browser-supplied MIME type is not trusted. */
export function sniffKind(buf: Uint8Array): FileKind | null {
  const b = buf;
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return "pdf"; // %PDF-
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a)
    return "png";
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

export function validateUpload(buf: Uint8Array): FileKind {
  if (buf.length === 0) throw new UploadError("O arquivo está vazio. Tente enviar novamente.");
  if (buf.length > MAX_UPLOAD_BYTES)
    throw new UploadError(`O arquivo é grande demais. O limite é ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  const kind = sniffKind(buf);
  if (!kind) throw new UploadError("Formato não aceito. Envie um PDF ou uma foto (JPG, PNG ou WEBP).");
  return kind;
}
