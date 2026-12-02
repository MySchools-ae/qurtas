export type Rect = { x: number; y: number; width: number; height: number };
export function normalizedRect(a: { x: number; y: number }, b: { x: number; y: number }): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}
// Only pixels OUTSIDE a selected rectangle are used. Digits are not retained under blur.
export function redactPixels(
  image: { data: Uint8ClampedArray; width: number; height: number },
  rect: Rect,
  mode: "fill" | "blur",
) {
  const { data, width, height } = image;
  const x0 = Math.max(0, Math.floor(rect.x)),
    y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(width, Math.ceil(rect.x + rect.width)),
    y1 = Math.min(height, Math.ceil(rect.y + rect.height));
  if (x1 <= x0 || y1 <= y0) return;
  const original = data.slice();
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      const top = (Math.max(0, y0 - 1) * width + x) * 4,
        bottom = (Math.min(height - 1, y1) * width + x) * 4;
      const left = (y * width + Math.max(0, x0 - 1)) * 4,
        right = (y * width + Math.min(width - 1, x1)) * 4;
      for (let c = 0; c < 3; c++) {
        const v = (y - y0 + 1) / (y1 - y0 + 1),
          h = (x - x0 + 1) / (x1 - x0 + 1);
        const vertical = (original[top + c] ?? 0) * (1 - v) + (original[bottom + c] ?? 0) * v;
        const horizontal = (original[left + c] ?? 0) * (1 - h) + (original[right + c] ?? 0) * h;
        data[i + c] =
          mode === "fill" ? vertical * 0.65 + horizontal * 0.35 : (vertical + horizontal) / 2;
      }
      data[i + 3] = 255;
    }
}
export function enhancePixels(image: { data: Uint8ClampedArray; width: number; height: number }) {
  const { data, width, height } = image,
    source = data.slice();
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++)
      for (let c = 0; c < 3; c++) {
        const i = (y * width + x) * 4 + c;
        const center = source[i] ?? 0;
        const average =
          ((source[i - 4] ?? 0) +
            (source[i + 4] ?? 0) +
            (source[i - width * 4] ?? 0) +
            (source[i + width * 4] ?? 0)) /
          4;
        data[i] = Math.max(
          0,
          Math.min(255, (center + (center - average) * 0.12 - 128) * 1.015 + 128),
        );
      }
}
export function canvasBlob(
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality = 1,
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("تعذر تجهيز الصورة"))),
      type,
      quality,
    ),
  );
}
