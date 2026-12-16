import { describe, expect, it } from "vitest"

import {
  formatNumber,
  formatToman,
  toLatinDigits,
  toPersianDigits,
} from "./persianNumber"

describe("toPersianDigits", () => {
  it("converts Latin digits to Persian digits", () => {
    expect(toPersianDigits("123")).toBe("۱۲۳")
    expect(toPersianDigits(12500000)).toBe("۱۲۵۰۰۰۰۰")
  })

  it("leaves other characters untouched", () => {
    expect(toPersianDigits("a1b2-3")).toBe("a۱b۲-۳")
  })
})

describe("toLatinDigits", () => {
  it("folds Persian digits to Latin", () => {
    expect(toLatinDigits("۱۲۳")).toBe("123")
  })

  it("folds Arabic-Indic digits to Latin", () => {
    expect(toLatinDigits("١٢٣")).toBe("123")
  })

  it("folds mixed digit systems in one pass", () => {
    expect(toLatinDigits("۱۲3٤")).toBe("1234")
  })
})

describe("formatNumber", () => {
  it("formats with Persian digits and Persian separators", () => {
    expect(formatNumber(12500000, "persian")).toBe("۱۲٬۵۰۰٬۰۰۰")
  })

  it("formats with Latin digits for English", () => {
    expect(formatNumber(12500000, "latin")).toBe("12,500,000")
  })

  it("round-trips small values", () => {
    expect(formatNumber(7, "persian")).toBe("۷")
  })
})

describe("formatToman", () => {
  it("formats an amount with the Toman label in Persian", () => {
    expect(formatToman(12500000, "fa", "persian")).toBe("۱۲٬۵۰۰٬۰۰۰ تومان")
  })

  it("formats an amount with the Toman label in English", () => {
    expect(formatToman(12500000, "en", "latin")).toBe("12,500,000 Toman")
  })
})
