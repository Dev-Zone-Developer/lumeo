import "server-only";
import fs from "node:fs/promises";

export const VIDEO_EXTENSIONS = ["mp4", "webm", "mov"] as const;
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;

export interface DetectedFile {
  ext: string;
  mime: string;
}

export async function readHead(filePath: string, bytes = 32): Promise<Buffer> {
  const fh = await fs.open(filePath, "r");
  try {
    const buf = Buffer.alloc(bytes);
    const { bytesRead } = await fh.read(new Uint8Array(buf.buffer, buf.byteOffset, bytes), 0, bytes, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

/** Identifies MP4 / MOV / WebM by their actual header bytes, not by the filename. */
export function detectVideo(head: Buffer): DetectedFile | null {
  if (head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    return { ext: "webm", mime: "video/webm" };
  }
  if (head.length >= 12) {
    const box = head.toString("latin1", 4, 8);
    if (box === "ftyp") {
      const brand = head.toString("latin1", 8, 12);
      return brand === "qt  " ? { ext: "mov", mime: "video/quicktime" } : { ext: "mp4", mime: "video/mp4" };
    }
    // Older QuickTime files begin directly with a movie/data atom.
    if (["moov", "mdat", "wide", "free", "skip", "pnot"].includes(box)) {
      return { ext: "mov", mime: "video/quicktime" };
    }
  }
  return null;
}

export function detectImage(head: Buffer): DetectedFile | null {
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: "png", mime: "image/png" };
  }
  if (head.length >= 12 && head.toString("latin1", 0, 4) === "RIFF" && head.toString("latin1", 8, 12) === "WEBP") {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export const MIME_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
