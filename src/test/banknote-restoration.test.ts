import { describe, expect, it, vi } from "vitest";
import {
  compositeRestoration,
  parseRestorationInput,
  pngDimensions,
  restorationCrop,
  RESTORATION_PROMPT,
  redactRestorationInput,
  RESTORATION_INSTRUCTIONS,
} from "@/lib/banknote-restoration";
import { redactPixels } from "@/lib/banknote-image";
import { Blob as NodeBlob } from "node:buffer";

function png(width: number, height: number) {
  const buffer = new Uint8Array(25);
  buffer.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  buffer.set([73, 72, 68, 82], 12);
  const view = new DataView(buffer.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return new NodeBlob([buffer], { type: "image/png" }) as unknown as Blob;
}

describe("banknote restoration rules", () => {
  it("keeps surrounding context within the source image", () => {
    expect(restorationCrop([{ x: 10, y: 10, width: 20, height: 10 }], 100, 80)).toEqual({
      x: 0,
      y: 0,
      width: 94,
      height: 80,
    });
    expect(() => restorationCrop([], 100, 80)).toThrow();
    expect(() =>
      restorationCrop([{ x: 10, y: 10, width: 1800, height: 10 }], 3000, 1000),
    ).toThrow();
  });
  it("only changes selected pixels and keeps zero-valued coordinates", () => {
    const target = { width: 3, height: 2, data: new Uint8ClampedArray(24).fill(10) };
    const patch = { width: 2, height: 2, data: new Uint8ClampedArray(16).fill(200) };
    compositeRestoration(target, patch, { x: 0, y: 0, width: 2, height: 2 }, [
      { x: 0, y: 0, width: 1, height: 1 },
    ]);
    expect([...target.data.slice(0, 4)]).toEqual([200, 200, 200, 200]);
    expect([...target.data.slice(4)]).toEqual(new Array(20).fill(10));
  });
  it("eliminates selected serial pixels before transfer using only surrounding pixels", () => {
    const image = { width: 5, height: 5, data: new Uint8ClampedArray(100).fill(120) };
    const center = (2 * 5 + 2) * 4;
    image.data.set([0, 0, 0, 255], center);
    redactPixels(image, { x: 2, y: 2, width: 1, height: 1 }, "fill");
    expect([...image.data.slice(center, center + 4)]).toEqual([120, 120, 120, 255]);
  });
  it("does not transmit serial pixels at an image edge or inside overlapping masks", () => {
    const image = { width: 5, height: 5, data: new Uint8ClampedArray(100).fill(120) };
    image.data.fill(0, 0, 8);
    redactRestorationInput(image, [
      { x: 0, y: 0, width: 1, height: 1 },
      { x: 0, y: 0, width: 2, height: 1 },
    ]);
    expect([...image.data.slice(0, 8)]).toEqual([120, 120, 120, 255, 120, 120, 120, 255]);
    expect(() => redactRestorationInput(image, [{ x: 0, y: 0, width: 5, height: 5 }])).toThrow();
  });
  it("requires explicit consent and rejects URLs or arbitrary input", () => {
    expect(() => parseRestorationInput({ image: "https://example.com" })).toThrow();
    const data = new FormData();
    data.set("image", new Blob([new Uint8Array(25)], { type: "image/png" }));
    data.set("mask", new Blob([new Uint8Array(25)], { type: "image/png" }));
    expect(() => parseRestorationInput(data)).toThrow();
    data.set("consent", "yes");
    expect(parseRestorationInput(data).consent).toBe("yes");
  });
  it("rejects forged, empty or oversized PNG dimensions", async () => {
    expect(await pngDimensions(png(200, 100))).toEqual({ width: 200, height: 100 });
    await expect(pngDimensions(png(1600, 100))).rejects.toThrow();
    await expect(pngDimensions(png(0, 100))).rejects.toThrow();
    await expect(
      pngDimensions(new NodeBlob([new Uint8Array(25)]) as unknown as Blob),
    ).rejects.toThrow();
  });
  it("keeps the owner prompt and scope restrictions intact", () => {
    expect(RESTORATION_INSTRUCTIONS).toContain(RESTORATION_PROMPT);
    expect(RESTORATION_INSTRUCTIONS).toContain("do not invent new security features");
  });
});

vi.mock("@lovable.dev/ai-gateway", () => ({
  editImageStream: vi.fn(),
  GatewayError: class extends Error {},
}));
import { editImageStream } from "@lovable.dev/ai-gateway";
import { restoreBanknoteCrop } from "@/lib/banknote-restoration.server";
describe("restoration stream", () => {
  it("consumes the complete stream and uses only a final image", async () => {
    let completed = false;
    vi.mocked(editImageStream).mockResolvedValueOnce(
      (async function* () {
        yield { type: "image_edit.partial_image", b64_json: "partial" };
        yield { type: "image_edit.completed", b64_json: "final" };
        completed = true;
      })() as unknown as Awaited<ReturnType<typeof editImageStream>>,
    );
    expect(await restoreBanknoteCrop(png(200, 100), png(200, 100))).toEqual({
      ok: true,
      image: "final",
    });
    expect(completed).toBe(true);
  });
  it("does not accept partial-only results or automatically retry", async () => {
    vi.mocked(editImageStream).mockClear();
    vi.mocked(editImageStream).mockResolvedValueOnce(
      (async function* () {
        yield { type: "image_edit.partial_image", b64_json: "partial" };
      })() as unknown as Awaited<ReturnType<typeof editImageStream>>,
    );
    expect(await restoreBanknoteCrop(png(200, 100), png(200, 100))).toEqual({
      ok: false,
      reason: "failed",
    });
    expect(editImageStream).toHaveBeenCalledTimes(1);
  });
  it("rejects mismatched mask dimensions before calling the model", async () => {
    vi.mocked(editImageStream).mockClear();
    await expect(restoreBanknoteCrop(png(200, 100), png(100, 100))).rejects.toThrow();
    expect(editImageStream).not.toHaveBeenCalled();
  });
});
