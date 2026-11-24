import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Configured } from "./settings";

export const STORAGE_ROOT = path.join(process.cwd(), "storage", "uploads");
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/svg+xml": "svg",
  "image/webp": "webp",
} as const;

export type AllowedImageType = keyof typeof ALLOWED_IMAGE_TYPES;

export interface StoredFile {
  key: string;
  url: string;
  contentType: string;
  size: number;
  originalName: string;
}

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: process.env.S3_REGION || "auto",
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.S3_FORCE_PATH_STYLE === "true"),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
      },
    });
  }
  return s3Client;
}

function detectType(buffer: Buffer, declared: string): AllowedImageType | null {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  const head = buffer
    .subarray(0, 4096)
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimStart()
    .toLowerCase();
  const svgIndex = head.indexOf("<svg");
  if (svgIndex >= 0 && svgIndex < 1000 && !head.slice(0, svgIndex).includes("<html")) {
    return "image/svg+xml";
  }
  // El tipo declarado por el cliente nunca se usa como prueba: si la firma real
  // del archivo no coincide con un formato permitido, se rechaza. Así un HTML
  // renombrado como .svg o .png no puede colarse en el almacenamiento.
  void declared;
  return null;
}

/** Decodifica entidades XML/NUMÉRICAS antes de validar, para evitar evasiones. */
function decodeSvgEntities(value: string): string {
  const decodeCodePoint = (code: number, fallback: string): string => {
    if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return fallback;
    try {
      return String.fromCodePoint(code);
    } catch {
      return fallback;
    }
  };
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (match, hex: string) => decodeCodePoint(Number.parseInt(hex, 16), match))
    .replace(/&#(\d+);?/g, (match, dec: string) => decodeCodePoint(Number.parseInt(dec, 10), match))
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function publicUrlForKey(key: string): string {
  if (s3Configured()) {
    const base = (process.env.S3_PUBLIC_URL || "").replace(/\/$/, "");
    return `${base}/${key}`;
  }
  return `/api/files/${key}`;
}

export function isSafeSvg(value: string): boolean {
  const decoded = decodeSvgEntities(value.slice(0, 1_000_000));
  return (
    !/<script[\s/>]/i.test(decoded) &&
    !/<foreignObject[\s/>]/i.test(decoded) &&
    !/<!ENTITY[\s>]/i.test(decoded) &&
    !/\bon(?:load|error|click|dblclick|mouse\w*|pointer\w*|touch\w*|key\w*|focus|blur|wheel|scroll|drag\w*|drop|copy|cut|paste|input|change|submit|reset|select|toggle|begin|end|animation\w*|abort|canplay\w*|ended|pause|play|playing|progress|seeked|seeking|stalled|suspend|timeupdate|volumechange|waiting)\s*=/i.test(
      decoded,
    ) &&
    !/javascript:/i.test(decoded) &&
    !/data:text\/html/i.test(decoded) &&
    !/data:image\/svg/i.test(decoded)
  );
}

export async function storeUpload(
  buffer: Buffer,
  declaredType: string,
  originalName: string,
  scope: "originals" | "production" | "misc" = "originals",
): Promise<StoredFile> {
  if (!buffer.length) throw new Error("El archivo está vacío.");
  if (buffer.length > MAX_UPLOAD_BYTES) throw new Error("El archivo supera el límite de 20 MB.");
  const contentType = detectType(buffer, declaredType);
  if (!contentType) throw new Error("Formato no admitido. Usa PNG, JPG, WEBP o SVG.");
  if (contentType === "image/svg+xml" && !isSafeSvg(buffer.toString("utf8"))) {
    throw new Error("El SVG contiene scripts, eventos o contenido incrustado no permitido.");
  }

  const extension = ALLOWED_IMAGE_TYPES[contentType];
  const date = new Date();
  const key = `${scope}/${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${extension}`;

  if (s3Configured()) {
    await getS3Client().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
  } else {
    const fullPath = path.join(STORAGE_ROOT, key);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, buffer);
  }

  return {
    key,
    url: publicUrlForKey(key),
    contentType,
    size: buffer.length,
    originalName: originalName.slice(0, 180),
  };
}

export async function readLocalUpload(key: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  const normalized = key.replace(/\\/g, "/");
  if (normalized.includes("..") || normalized.startsWith("/")) return null;
  const fullPath = path.join(STORAGE_ROOT, normalized);
  const root = path.resolve(STORAGE_ROOT);
  const resolved = path.resolve(fullPath);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) return null;
  try {
    const buffer = await readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const contentType =
      ext === ".png"
        ? "image/png"
        : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : ext === ".svg"
            ? "image/svg+xml"
            : ext === ".webp"
              ? "image/webp"
              : "application/octet-stream";
    return { buffer, contentType };
  } catch {
    return null;
  }
}
