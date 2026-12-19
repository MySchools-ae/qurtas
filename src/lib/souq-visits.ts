/** Turns the address the server saw into a stable visitor id, so a caller cannot pick its own. */
export async function visitorIdFromAddress(address: string | null | undefined): Promise<string | null> {
  const value = (address ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (!value || value.length > 64) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`qurtas-visit:${value}`));
  const hex = Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
