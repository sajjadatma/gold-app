import { expect, it } from "vitest"
import type { PricingPreferences, ProductPublic } from "@/client"
import { amountOK, fa, newItem, numeric, productPurity, valid } from "./values"

const p: PricingPreferences = {
  purity: "750",
  fee_type: "percentage",
  fee: "10",
  tax: "10",
  profit: "7",
  deduction: "0",
  deduction_type: "fixed",
  purchases: { "750": "740" },
  minutes: 10,
}
it("accepts Persian amounts and rejects broken groupings", () => {
  expect(numeric("۱۵٬۰۰۰٬۰۰۰")).toBe("15000000")
  expect(numeric("٣٫۲۵")).toBe("3.25")
  expect(fa("58241625")).toBe("۵۸٬۲۴۱٬۶۲۵")
  for (const s of ["NaN", "-1", "1,4", "1e3", "1.0001"])
    expect(amountOK(numeric(s))).toBe(false)
})
it("maps product karats and applies purchase policy only when configured", () => {
  expect(
    ["۱۴ عیار", "18K", "21", "22k", "24", "910"].map(productPurity),
  ).toEqual(["585", "750", "875", "916", "999", "910"])
  expect(newItem(p).purchase).toBe("740")
  const item = newItem(p, {
    metal_purity: "21K",
    weight_grams: "2.500",
    manufacturing_fee_type: "fixed",
    manufacturing_fee_amount: "125.00",
    price_currency: "IRR",
  } as ProductPublic)
  expect(item).toMatchObject({ gross: "2.5", purchase: "875", fee: "12.500" })
  expect(p.fee).toBe("10")
})
it("does not submit incomplete or zero quotations", () => {
  const data = {
    mode: "sell" as const,
    rate: "1",
    minutes: 10,
    sell: [newItem(p)],
    buy: [],
  }
  expect(valid(data)).toBe(false)
  data.sell[0].gross = "0.001"
  expect(valid(data)).toBe(true)
  expect(valid({ ...data, rate: "0" })).toBe(false)
})
