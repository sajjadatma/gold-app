import { describe, expect, it } from "vitest"

import { addCalendarDays, tehranToday } from "./tehranDate"

describe("tehranDate facade", () => {
  it("keeps the existing API stable", () => {
    expect(tehranToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(addCalendarDays("2026-11-30", 1)).toBe("2026-12-01")
  })
})
