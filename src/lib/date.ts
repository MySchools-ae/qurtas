export function isValidIsoDate(iso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function isYearOnly(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\d{4}$/.test(trimmed)) return false;
  const year = Number(trimmed);
  return year >= 1000 && year <= 9999;
}

export function formatIsoToDmy(iso: string | null | undefined): string {
  if (!iso) return "";
  const trimmed = iso.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function parseDmyToIso(dmy: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dmy.trim());
  if (!match) return null;
  const day = String(Number(match[1])).padStart(2, "0");
  const month = String(Number(match[2])).padStart(2, "0");
  const year = match[3] || "";
  const iso = `${year}-${month}-${day}`;
  return isValidIsoDate(iso) ? iso : null;
}

export function normalizeDmy(dmy: string): string | null {
  const iso = parseDmyToIso(dmy);
  return iso ? formatIsoToDmy(iso) : null;
}

export function dmyToDate(dmy: string): Date | undefined {
  const iso = parseDmyToIso(dmy);
  if (!iso) return undefined;
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

export function dateToDmy(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear()).padStart(4, "0");
  return `${day}/${month}/${year}`;
}

export function isIssueYearCopy(text: string | null | undefined, yearReleased: number): boolean {
  return !!text && text.trim() === String(yearReleased);
}

export function resolveBanknoteIssueDate(
  input: string,
  yearReleased: number,
): { date_released: string | null; date_released_text: string } | null {
  const trimmed = input.trim();
  // A bare repeat of the issue year is not an issue date: store it empty so it is not displayed.
  if (!trimmed || isIssueYearCopy(trimmed, yearReleased)) {
    return { date_released: null, date_released_text: "" };
  }
  if (isYearOnly(trimmed)) return { date_released: null, date_released_text: trimmed };
  const iso = parseDmyToIso(trimmed);
  if (!iso) return null;
  return { date_released: iso, date_released_text: formatIsoToDmy(iso) };
}

export function displayBanknoteIssueDate(note: {
  date_released: string | null;
  date_released_text?: string | null;
  year_released: number;
}): string {
  if (note.date_released) return formatIsoToDmy(note.date_released);
  if (isIssueYearCopy(note.date_released_text, note.year_released)) return "";
  if (note.date_released_text?.trim()) return note.date_released_text.trim();
  return "";
}