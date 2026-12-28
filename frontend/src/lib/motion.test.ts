// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { EXIT_ANIM_MS, exitDelayMs } from "./motion"

afterEach(() => vi.restoreAllMocks())

describe("exitDelayMs", () => {
  it("returns the exit animation duration when motion is allowed", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
    }))
    expect(exitDelayMs()).toBe(EXIT_ANIM_MS)
  })
  it("returns 0 when the user prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      media: query,
    }))
    expect(exitDelayMs()).toBe(0)
  })
})
