/** Folds one character to its searchable form; marks and tatweel fold to nothing. */
function foldChar(char: string): string {
  if (/[\u064B-\u065F\u0670\u0640]/.test(char)) return "";
  if (/[أإآٱ]/.test(char)) return "ا";
  if (char === "ى") return "ي";
  if (char === "ة") return "ه";
  if (char === "ؤ") return "و";
  if (char === "ئ") return "ي";
  if (/[٠-٩]/.test(char)) return String(char.charCodeAt(0) - 0x660);
  if (/[۰-۹]/.test(char)) return String(char.charCodeAt(0) - 0x6f0);
  if (/\s/.test(char)) return " ";
  return char.toLowerCase();
}

/** Case, diacritic and Arabic letter-shape insensitive form used for site search. */
export function normalizeSearchText(value: string): string {
  return Array.from(value.normalize("NFKC"), foldChar).join("").replace(/ +/g, " ").trim();
}

/** Splits a keywords field on Arabic or Latin commas, semicolons and new lines. */
export function splitKeywords(value: string | null | undefined): string[] {
  const seen = new Set<string>();
  return (value ?? "")
    .split(/[,،;؛\n]+/)
    .map((keyword) => keyword.trim())
    .filter((keyword) => {
      const key = normalizeSearchText(keyword);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export type SearchMatch = { text: string; source: "keyword" | "detail" };

/**
 * Finds where a query occurs: search keywords win over the record's own details,
 * so the index can show the visitor the keyword that led to the record.
 */
export function findSearchMatch(
  query: string,
  keywords: string | null | undefined,
  details: readonly (string | null | undefined)[] = [],
): SearchMatch | null {
  const needle = normalizeSearchText(query);
  if (!needle) return null;
  const keyword = splitKeywords(keywords).find((k) => normalizeSearchText(k).includes(needle));
  if (keyword) return { text: keyword, source: "keyword" };
  const detail = details.find((d) => d && normalizeSearchText(d).includes(needle));
  return detail ? { text: detail.trim(), source: "detail" } : null;
}

/** Splits text into plain and matching parts so the matched query can be highlighted. */
export function highlightParts(text: string, query: string): { text: string; hit: boolean }[] {
  const needle = normalizeSearchText(query);
  const chars = Array.from(text);
  let folded = "";
  const origin: number[] = [];
  chars.forEach((char, index) => {
    for (const out of foldChar(char.normalize("NFKC"))) {
      folded += out;
      origin.push(index);
    }
  });
  const at = needle ? folded.indexOf(needle) : -1;
  const first = origin[at];
  const last = origin[at + needle.length - 1];
  if (at < 0 || first === undefined || last === undefined) return [{ text, hit: false }];
  return [
    { text: chars.slice(0, first).join(""), hit: false },
    { text: chars.slice(first, last + 1).join(""), hit: true },
    { text: chars.slice(last + 1).join(""), hit: false },
  ].filter((part) => part.text);
}
