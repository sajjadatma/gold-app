import { toLatinDigits } from "./persianNumber"

/**
 * Maps Arabic code points to their Persian equivalents for storage-safe
 * comparison and search folding. Never rewrites user-typed stored text.
 */
export function normalizeArabicToPersian(text: string): string {
  return text.replace(/[يك]/g, (char) => (char === "ي" ? "ی" : "ک"))
}

/**
 * Folds text for search and comparison: Arabic characters to Persian,
 * digits from any system to Latin, zero-width non-joiner removed,
 * case-normalized. Both sides of a comparison must be folded.
 */
export function foldForSearch(text: string): string {
  return toLatinDigits(normalizeArabicToPersian(text))
    .replace(/\u200C/g, "")
    .toLowerCase()
}

const RTL_PATTERN = /\p{Script=Arabic}/u

/** Whether the text contains right-to-left (Arabic-script) characters. */
export function isRtlText(text: string): boolean {
  return RTL_PATTERN.test(text)
}
