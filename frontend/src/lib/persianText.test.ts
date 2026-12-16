import { describe, expect, it } from "vitest"

import {
  foldForSearch,
  isRtlText,
  normalizeArabicToPersian,
} from "./persianText"

describe("normalizeArabicToPersian", () => {
  it("maps Arabic yeh to Persian yeh", () => {
    expect(normalizeArabicToPersian("طلاي")).toBe("طلای")
  })

  it("maps Arabic kaf to Persian kaf", () => {
    expect(normalizeArabicToPersian("ك")).toBe("ک")
  })

  it("leaves Persian text unchanged", () => {
    const text = "طلای منو"
    expect(normalizeArabicToPersian(text)).toBe(text)
  })
})

describe("foldForSearch", () => {
  it("finds Persian text typed with Arabic characters", () => {
    // "طلاي" (Arabic yeh) must match "طلای" (Persian yeh)
    expect(foldForSearch("طلاي")).toBe(foldForSearch("طلای"))
  })

  it("folds digits from any system", () => {
    expect(foldForSearch("۱۲٣")).toBe("123")
  })

  it("removes zero-width non-joiner", () => {
    expect(foldForSearch("می‌خواهم")).toBe(foldForSearch("میخواهم"))
  })

  it("is case-insensitive for Latin text", () => {
    expect(foldForSearch("Necklace")).toBe(foldForSearch("necklace"))
  })
})

describe("isRtlText", () => {
  it("detects Persian text", () => {
    expect(isRtlText("طلا و جواهر")).toBe(true)
  })

  it("rejects Latin text", () => {
    expect(isRtlText("necklace")).toBe(false)
  })
})
