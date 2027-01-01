import { expect, test } from "@playwright/test"
import type { GoldQuote, QuoteInput } from "../src/client"

for (const width of [375, 1440]) {
  test("Quick pricing RTL " + width, async ({ page, context }, info) => {
    await page.setViewportSize({ width, height: width < 500 ? 812 : 940 })
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    let rateCalls = 0
    let pendingQuote: Promise<void> | undefined
    let saved: GoldQuote | undefined
    await page.route("**/api/v1/**", async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname
      const json = (data: unknown) => route.fulfill({ json: data })
      if (path.endsWith("/users/me"))
        return json({
          id: "u",
          email: "user@example.com",
          language: "fa",
          digits: "persian",
          calendar: "jalali",
          is_active: true,
        })
      if (path.endsWith("/brands"))
        return json({
          data: [{ id: "brand", slug: "test", name: "زرگر", role: "owner" }],
          count: 1,
        })
      if (path.endsWith("/brand/pricing"))
        return json({
          purity: "750",
          fee_type: "percentage",
          fee: "10",
          tax: "10",
          profit: "7",
          deduction: "0",
          deduction_type: "fixed",
          purchases: { "750": "740" },
          minutes: 10,
        })
      if (path.endsWith("/pricing/rate")) {
        rateCalls++
        if (rateCalls === 1) return route.fulfill({ status: 503 })
        return json({
          rate: "17000000",
          updated: new Date(
            Date.now() - (rateCalls === 2 ? 3600000 : 1000),
          ).toISOString(),
        })
      }
      const product = {
        id: "gold",
        name: "النگوی نمونه",
        category: "bracelet",
        status: "active",
        images: [],
        metal_purity: "21K",
        weight_grams: "4.5",
      }
      if (path.endsWith("/products")) return json({ data: [product], count: 1 })
      if (path.endsWith("/products/gold")) return json(product)
      if (path.endsWith("/pricing/history")) return json(saved ? [saved] : [])
      if (path.endsWith("/pricing/quote")) {
        await pendingQuote
        const inputs: QuoteInput = req.postDataJSON()
        const sell = inputs.sell.length > 0
        const buy = inputs.buy.length > 0
        const base = {
          net: "3.25",
          gram: "15000000",
          gold: "48750000",
          fee: "4875000",
          profit: "3753750",
          tax: "862875",
          deduction: "0",
          total: "58241625",
        }
        const quote: GoldQuote = {
          brand: "زرگر",
          created: "2026-01-20T07:00:00Z",
          inputs,
          sell: sell ? [base] : [],
          buy: buy
            ? [
                {
                  net: "9.5",
                  gram: "14800000",
                  gold: "140600000",
                  fee: "0",
                  profit: "0",
                  tax: "0",
                  deduction: "0",
                  total: "140600000",
                },
              ]
            : [],
          sell_total: sell ? base.total : "0",
          buy_total: buy ? "140600000" : "0",
          total: buy ? (sell ? "82358375" : "140600000") : base.total,
          weight: buy ? (sell ? "12.75" : "9.5") : "3.25",
          direction: buy ? "store" : "customer",
        }
        if (url.searchParams.has("save")) saved = quote
        return json(quote)
      }
      return json({ data: [], count: 0 })
    })
    await page.goto("/products")
    const trigger = page.getByRole("link", { name: "استعلام سریع" }).first()
    await trigger.focus()
    await trigger.press("Enter")
    await expect(page).toHaveURL(/\/pricing$/)
    await expect(page.getByRole("dialog")).toHaveCount(0)
    const box = page.getByRole("main")
    const button = (name: string) =>
      box.getByRole("button", { name, exact: true }).first()
    const shot = async (mode: string) => {
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      )
      await box.evaluate(async (el) => {
        await Promise.allSettled(
          el.ownerDocument
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((animation) => animation.finished),
        )
      })
      expect(
        await box.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBeTruthy()
      await expect(button("کپی قیمت")).toBeInViewport()
      await page.screenshot({
        path: info.outputPath("pricing-" + width + "-" + mode + ".png"),
        animations: "disabled",
      })
    }
    const field = box.getByLabel(/نرخ هر گرم/)
    await field.pressSequentially("15000000")
    await expect(field).toHaveValue("۱۵٬۰۰۰٬۰۰۰")
    await field.evaluate((el: HTMLInputElement) => el.setSelectionRange(3, 3))
    await field.press("Backspace")
    await expect(field).toHaveValue("۱٬۰۰۰٬۰۰۰")
    await field.press("5")
    await expect(field).toHaveValue("۱۵٬۰۰۰٬۰۰۰")
    await field.fill("۱۶۵۵۵۵۵۵")
    await expect(field).toHaveValue("۱۶٬۵۵۵٬۵۵۵")
    await field.fill("۱۵٬۰۰۰٬۰۰۰")
    await expect(button("کپی قیمت")).toBeDisabled()
    const weight = box.getByLabel("وزن کل (گرم)")
    await weight.pressSequentially("3.25")
    await expect(weight).toHaveValue("۳٫۲۵")
    await box.getByLabel("نام قطعه").fill("انگشتر")
    await button("فروش").focus()
    await expect(
      box.locator("[aria-live]").getByText("۵۸٬۲۴۱٬۶۲۵ تومان", { exact: true }),
    ).toBeVisible()
    await shot("sell")
    const summary = box.getByRole("region", { name: "خلاصهٔ استعلام" })
    const details = summary.getByRole("button", { name: "ریز محاسبات" })
    await expect(details).toHaveAttribute("aria-expanded", "false")
    await details.press("Enter")
    await expect(summary.getByText("۸۶۲٬۸۷۵ تومان")).toBeVisible()
    await expect(
      summary.getByRole("button", { name: "کپی قیمت" }),
    ).toBeInViewport()
    if (width === 375) await expect(summary).toHaveCSS("position", "static")
    await shot("details")
    await details.click()
    // Hold a recalculation open so the pending layout is observable on fast machines.
    const rate = box.getByLabel(/نرخ هر گرم/)
    await rate.focus()
    const top = () => rate.evaluate((el) => el.getBoundingClientRect().top)
    const initialTop = await top()
    let release!: () => void
    pendingQuote = new Promise<void>((resolve) => {
      release = resolve
    })
    await rate.fill("1500000")
    await expect(button("کپی قیمت")).toBeDisabled()
    await expect(box.getByText("ریز محاسبات")).toBeVisible()
    expect(await top()).toBe(initialTop)
    release()
    await expect(button("کپی قیمت")).toBeEnabled()
    expect(await top()).toBe(initialTop)
    await rate.press("0")
    await expect(button("کپی قیمت")).toBeEnabled()
    expect(await top()).toBe(initialTop)
    await button("کپی قیمت").click()
    await expect.poll(() => saved?.inputs.rate).toBe("15000000")
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "۵۸٬۲۴۱٬۶۲۵ تومان",
    )
    await expect(page.getByText("قیمت کپی شد.")).toBeHidden()
    await button("خرید").click()
    await box.getByLabel("وزن کل (گرم)").fill("۱۰")
    await box.getByLabel("سنگ و متعلقات (گرم)").fill("۰٫۵")
    await expect(box.getByLabel("عیار مبنای خرید")).toHaveValue("۷۴۰")
    await button("خرید").focus()
    await expect(
      box
        .locator("[aria-live]")
        .getByText("۱۴۰٬۶۰۰٬۰۰۰ تومان", { exact: true }),
    ).toBeVisible()
    await shot("buy")
    await button("تعویض").click()
    await expect(
      box.locator("[aria-live]").getByText("۸۲٬۳۵۸٬۳۷۵ تومان", { exact: true }),
    ).toBeVisible()
    await shot("exchange")
    await button("افزودن قطعه").click()
    await expect(button("کپی قیمت")).toBeDisabled()
    await button("حذف قطعه").click()
    await button("استعلام‌های اخیر").click()
    await box.getByText(/پرداخت توسط مشتری/).click()
    await box.getByText("ریز محاسبات").click()
    await expect(box.getByText("۸۶۲٬۸۷۵ تومان")).toBeVisible()
    await page.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async ({ text }: { text: string }) => {
          document.body.dataset.shared = text
        },
      }),
    )
    await button("اشتراک‌گذاری").click()
    await expect(page.locator("body")).toHaveAttribute(
      "data-shared",
      /۵۸٬۲۴۱٬۶۲۵ تومان/,
    )
    await button("استفاده با نرخ فعلی").click()
    await expect(box.getByText(/نرخ قبلی/)).toBeVisible()
    await button("به‌روزرسانی نرخ").click()
    await expect(box.getByText(/نرخ قدیمی/)).toBeVisible()
    await expect(box.getByLabel(/نرخ هر گرم/)).toHaveValue("۱۵٬۰۰۰٬۰۰۰")
    await button("به‌روزرسانی نرخ").click()
    await expect(box.getByLabel(/نرخ هر گرم/)).toHaveValue("۱۷٬۰۰۰٬۰۰۰")
    await button("افزودن قطعه").click()
    await box.getByText("انتخاب محصول", { exact: true }).last().click()
    await page.getByRole("dialog").last().getByText("النگوی نمونه").click()
    await expect(box.getByLabel("وزن کل (گرم)").last()).toHaveValue("۴٫۵")
    await expect(box.getByLabel("نام قطعه").last()).toHaveValue("النگوی نمونه")
    await page.goto("/pricing?product=gold")
    await expect(box.getByLabel("نام قطعه")).toHaveValue("النگوی نمونه")
    await expect(box.getByLabel("وزن کل (گرم)")).toHaveValue("۴٫۵")
  })
}
