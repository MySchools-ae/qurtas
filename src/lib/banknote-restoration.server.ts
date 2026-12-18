import { editImageStream, GatewayError } from "@lovable.dev/ai-gateway";
import { RESTORATION_INSTRUCTIONS, pngDimensions } from "./banknote-restoration";

export async function restoreBanknoteCrop(image: Blob, mask: Blob) {
  const [a, b] = await Promise.all([pngDimensions(image), pngDimensions(mask)]);
  if (a.width !== b.width || a.height !== b.height)
    throw new Error("Mask dimensions must match image");
  try {
    const stream = await editImageStream({
      model: "openai/gpt-image-2.5-sunburst",
      image,
      mask,
      prompt: RESTORATION_INSTRUCTIONS,
      n: 1,
      size: "auto",
      quality: "high",
      output_format: "png",
    });
    let result = "";
    let failed = false;
    for await (const event of stream) {
      if ("type" in event && event.type === "image_edit.completed") result = event.b64_json;
      if ("error" in event) failed = true;
    }
    if (failed || !result) return { ok: false as const, reason: "failed" as const };
    return { ok: true as const, image: result };
  } catch (error) {
    if (error instanceof GatewayError) {
      // Log identifiers only, never uploaded content or provider messages.
      console.error("banknote restoration", error.code, error.ids);
      if (error.httpStatus === 402) return { ok: false as const, reason: "credits" as const };
      if (error.httpStatus === 429) return { ok: false as const, reason: "rate" as const };
    }
    return { ok: false as const, reason: "failed" as const };
  }
}
