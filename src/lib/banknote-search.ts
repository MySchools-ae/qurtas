import type { Banknote } from "./qurtapedia";

function normalizeCode(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[\s‐‑–—−-]+/g, "-");
}

export function banknoteMatchesCode(note: Pick<Banknote, "q_id">, search: string): boolean {
  return normalizeCode(note.q_id).startsWith(normalizeCode(search));
}
