export const EXIT_ANIM_MS = 150

export function exitDelayMs(): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : EXIT_ANIM_MS
}
