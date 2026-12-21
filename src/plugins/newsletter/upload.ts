import { z } from "zod";

// upload_image: Claude puts an image it made or was given into the
// newsletter's media, through the connector like any other tool. A tool
// call carries text, so the image comes as base64, and a whole image is too
// long for one call: it comes in pieces, each call continuing the last
// (upload: the id the first call returned), until last: true. The pieces
// wait in plugin storage; the last one checks the bytes are an image and
// stores it as media (the bucket, when there is one). Unfinished uploads are
// dropped after an hour.

export const PIECE_MAX = 100_000;
/** The largest image this takes, decoded. */
export const IMAGE_MAX = 8 * 1024 * 1024;
const STALE_MS = 60 * 60 * 1000;

const TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"] as const;
type ImageType = (typeof TYPES)[number];

export const uploadImageInput = z.object({
  filename: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[\w.-]+\.(png|jpe?g|gif|webp)$/i, "A file name like hero.png: letters, digits, dots and dashes")
    .describe("The file's name, with its extension (hero.png). Same in every piece."),
  contentType: z.enum(TYPES).describe("image/png, image/jpeg, image/gif or image/webp. Same in every piece."),
  data: z
    .string()
    .min(1)
    .max(PIECE_MAX)
    .describe(`The next piece of the image's base64, in order: up to ${PIECE_MAX} characters, no data: prefix.`),
  upload: z
    .uuid()
    .optional()
    .describe("Leave out on the first piece; on every later one, the upload id the first call returned."),
  last: z.boolean().describe("true on the final piece: the image is then checked and stored."),
  alt: z.string().max(300).optional().describe("What the picture shows, for the image's alt text (final piece)."),
});
export type UploadImageInput = z.infer<typeof uploadImageInput>;

export const uploadImageOutput = z.object({
  upload: z.string().describe("Pass as upload with the next piece"),
  received: z.number().describe("Base64 characters received so far"),
  done: z.boolean().describe("True once the image is stored"),
  path: z
    .string()
    .nullable()
    .describe("When done: the image's path on this site (/_emdash/api/media/file/...), to use in an edition: ![alt](path)"),
  mediaId: z.string().nullable(),
});

export interface StoredUpload {
  filename: string;
  contentType: ImageType;
  data: string;
  at: number;
}

interface Store {
  get(id: string): Promise<unknown>;
  put(id: string, data: StoredUpload): Promise<void>;
  delete(id: string): Promise<boolean>;
  query(options: { where: Record<string, unknown>; limit: number }): Promise<{ items: { id: string }[] }>;
}

interface Media {
  upload(filename: string, contentType: string, bytes: ArrayBuffer): Promise<{ mediaId: string; storageKey: string; url: string }>;
}

export class UploadError extends Error {}

/** One piece of an image upload; on the last, the stored image's path. */
export async function uploadImagePiece(
  store: Store,
  media: Media | undefined,
  input: UploadImageInput,
  now = Date.now(),
): Promise<z.infer<typeof uploadImageOutput>> {
  // Old unfinished uploads go first, so they never pile up.
  const stale = await store.query({ where: { at: { lt: now - STALE_MS } }, limit: 20 });
  for (const item of stale.items) await store.delete(item.id);

  const piece = input.data.replace(/\s+/g, "").replace(/^data:[^,]*,/, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(piece)) throw new UploadError("That piece isn't base64: send the file's base64 text only.");

  const id = input.upload ?? crypto.randomUUID();
  const previous = input.upload ? ((await store.get(id)) as StoredUpload | null) : null;
  if (input.upload && !previous) {
    throw new UploadError("No upload with that id: it finished, or waited over an hour. Start again without upload.");
  }
  if (previous && (previous.filename !== input.filename || previous.contentType !== input.contentType)) {
    throw new UploadError("filename and contentType must be the same in every piece of an upload.");
  }
  if (previous && /=$/.test(previous.data)) throw new UploadError("A piece ended with = padding, which only the last piece may have.");

  const data = (previous?.data ?? "") + piece;
  if ((data.length * 3) / 4 > IMAGE_MAX) {
    await store.delete(id);
    throw new UploadError(`The image is over ${IMAGE_MAX / 1024 / 1024} MB. Make it smaller (about 1600 pixels wide, JPEG for photos) and start again.`);
  }

  if (!input.last) {
    await store.put(id, { filename: input.filename, contentType: input.contentType, data, at: now });
    return { upload: id, received: data.length, done: false, path: null, mediaId: null };
  }

  await store.delete(id);
  if (!media) throw new UploadError("This newsletter can't store media from its tools.");
  const bytes = Buffer.from(data, "base64");
  const kind = imageKind(bytes);
  if (!kind) throw new UploadError("Those bytes aren't a PNG, JPEG, GIF or WebP image: check every piece was sent, in order, and start again.");
  const filename = kind === input.contentType ? input.filename : input.filename.replace(/\.[^.]+$/, extension(kind));
  const stored = await media.upload(filename, kind, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  return {
    upload: id,
    received: data.length,
    done: true,
    path: `/_emdash/api/media/file/${stored.storageKey}`,
    mediaId: stored.mediaId,
  };
}

/** What the bytes really are, by their first bytes; null if not an image this takes. */
export function imageKind(b: Uint8Array): ImageType | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return "image/gif";
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP")
    return "image/webp";
  return null;
}

function extension(type: ImageType): string {
  return type === "image/png" ? ".png" : type === "image/jpeg" ? ".jpg" : type === "image/gif" ? ".gif" : ".webp";
}
