import { z } from "zod";
import type { Rect } from "./banknote-image";

export const RESTORATION_PROMPT =
  "Seamless banknote restoration and inpainting: completely remove all serial numbers and typography in the selected area. Flawlessly reconstruct and extend the underlying complex geometric guilloché security patterns, fine intaglio engraved linework, and micro-patterns seamlessly from the adjacent intact background. Perfect optical color calibration, matching aged vintage paper grain, natural fiber texture, and subtle patina of aged currency ink. Ensure ultra-sharp, high-fidelity fine lines with zero blur, no smudging, no ghosting, no residual text, and no phantom numbers.";
export const RESTORATION_INSTRUCTIONS = `${RESTORATION_PROMPT}\nThe transparent mask marks the only area to restore. Extend real patterns from the intact surrounding pixels; do not invent new security features. Preserve the alignment, scale, colors and lighting of the surrounding image. Do not add lettering, digits or watermarks. The supplied area has already been redacted for privacy. Restore only the masked background, not the removed content.`;
export const MAX_RESTORATION_EDGE = 1536;
export const MAX_RESTORATION_BYTES = 8 * 1024 * 1024;

export function restorationCrop(rects: Rect[], width: number, height: number): Rect {
  if (!rects.length) throw new Error("حدد منطقة الرقم أولاً");
  const bounds = rects.map((r) => ({
    x: Math.max(0, Math.floor(r.x)),
    y: Math.max(0, Math.floor(r.y)),
    right: Math.min(width, Math.ceil(r.x + r.width)),
    bottom: Math.min(height, Math.ceil(r.y + r.height)),
  }));
  if (bounds.some((r) => r.right <= r.x || r.bottom <= r.y)) throw new Error("تحديد غير صالح");
  const left = Math.min(...bounds.map((r) => r.x)),
    top = Math.min(...bounds.map((r) => r.y));
  const right = Math.max(...bounds.map((r) => r.right)),
    bottom = Math.max(...bounds.map((r) => r.bottom));
  const margin = Math.max(64, Math.ceil(Math.max(right - left, bottom - top) * 0.3));
  const x = Math.max(0, left - margin),
    y = Math.max(0, top - margin);
  const crop = {
    x,
    y,
    width: Math.min(width, right + margin) - x,
    height: Math.min(height, bottom + margin) - y,
  };
  if (crop.width > MAX_RESTORATION_EDGE || crop.height > MAX_RESTORATION_EDGE)
    throw new Error("حدد منطقة أصغر؛ الحد الأقصى للمقطع المحيط 1536 × 1536 بكسل");
  return crop;
}

const pngBlob = z
  .instanceof(Blob)
  .refine(
    (b) => b.type === "image/png" && b.size > 24 && b.size <= MAX_RESTORATION_BYTES,
    "PNG up to 8 MB required",
  );
export function parseRestorationInput(input: unknown) {
  if (!(input instanceof FormData)) throw new Error("Invalid restoration request");
  return z.object({ image: pngBlob, mask: pngBlob, consent: z.literal("yes") }).parse({
    image: input.get("image"),
    mask: input.get("mask"),
    consent: input.get("consent"),
  });
}

export async function pngDimensions(blob: Blob) {
  const bytes = new Uint8Array(await blob.slice(0, 24).arrayBuffer());
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (
    signature.some((b, i) => bytes[i] !== b) ||
    String.fromCharCode(...bytes.slice(12, 16)) !== "IHDR"
  )
    throw new Error("Invalid PNG");
  const view = new DataView(bytes.buffer);
  const width = view.getUint32(16),
    height = view.getUint32(20);
  if (!width || !height || width > MAX_RESTORATION_EDGE || height > MAX_RESTORATION_EDGE)
    throw new Error("Invalid crop dimensions");
  return { width, height };
}

export function compositeRestoration(
  target: { data: Uint8ClampedArray; width: number; height: number },
  patch: { data: Uint8ClampedArray; width: number; height: number },
  crop: Rect,
  rects: Rect[],
) {
  for (const r of rects) {
    for (
      let y = Math.max(0, Math.floor(r.y));
      y < Math.min(target.height, Math.ceil(r.y + r.height));
      y++
    )
      for (
        let x = Math.max(0, Math.floor(r.x));
        x < Math.min(target.width, Math.ceil(r.x + r.width));
        x++
      ) {
        const dest = (y * target.width + x) * 4;
        const src = ((y - crop.y) * patch.width + x - crop.x) * 4;
        for (let channel = 0; channel < 4; channel++)
          target.data[dest + channel] = patch.data[src + channel] ?? 0;
      }
  }
}

/** Prepare flat masked areas from surrounding pixels only, including image-edge selections. */
export function redactRestorationInput(
  image: { data: Uint8ClampedArray; width: number; height: number },
  rects: Rect[],
) {
  const inside = (x: number, y: number) =>
    rects.some(
      (r) =>
        x >= Math.floor(r.x) &&
        y >= Math.floor(r.y) &&
        x < Math.ceil(r.x + r.width) &&
        y < Math.ceil(r.y + r.height),
    );
  const original = image.data.slice();
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)),
      y0 = Math.max(0, Math.floor(r.y));
    const x1 = Math.min(image.width, Math.ceil(r.x + r.width)),
      y1 = Math.min(image.height, Math.ceil(r.y + r.height));
    const sum = [0, 0, 0];
    let count = 0;
    for (let y = Math.max(0, y0 - 8); y < Math.min(image.height, y1 + 8); y++)
      for (let x = Math.max(0, x0 - 8); x < Math.min(image.width, x1 + 8); x++) {
        if (inside(x, y)) continue;
        const offset = (y * image.width + x) * 4;
        for (let channel = 0; channel < 3; channel++)
          sum[channel] = (sum[channel] ?? 0) + (original[offset + channel] ?? 0);
        count++;
      }
    if (!count) throw new Error("حدد منطقة أصغر واترك جزءاً سليماً حول الرقم");
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const offset = (y * image.width + x) * 4;
        for (let channel = 0; channel < 3; channel++)
          image.data[offset + channel] = (sum[channel] ?? 0) / count;
        image.data[offset + 3] = 255;
      }
  }
}
