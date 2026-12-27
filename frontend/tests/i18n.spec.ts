import { expect } from "@playwright/test"
import { test } from "./english-test"
import { createUserPersian } from "./utils/privateApi"
import { randomEmail, randomPassword } from "./utils/random"

test("switches to Farsi, applies RTL, and persists the choice", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: /Hi,/ })).toBeVisible()

  await page.getByRole("button", { name: "New brand" }).first().click()
  await page.locator("#brand-name").fill(`I18n Atelier ${Date.now()}`)
  await page.getByRole("button", { name: "Create brand" }).click()
  await expect(page.getByText("Brand created", { exact: true })).toBeVisible()

  await page.getByRole("button", { name: "Language" }).click()
  await page.getByRole("menuitem", { name: "فارسی" }).click()

  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(page.locator("html")).toHaveAttribute("lang", "fa")
  await expect(page.getByRole("link", { name: "داشبورد" })).toBeVisible()
  await expect(page.getByRole("heading", { name: /سلام،/ })).toBeVisible()
  await page.evaluate(() => document.fonts.load("16px Vazirmatn", "زرنگار"))
  const farsiFont = await page.evaluate(
    () => getComputedStyle(document.body).fontFamily,
  )
  expect(farsiFont).toContain("Vazirmatn")
  expect(
    await page.evaluate(() => document.fonts.check("16px Vazirmatn")),
  ).toBe(true)

  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(page.getByRole("link", { name: "داشبورد" })).toBeVisible()

  await page.getByRole("link", { name: "پروفایل برند" }).click()
  await page
    .getByRole("navigation", { name: "فضای برند" })
    .getByRole("link", { name: "ورود برند" })
    .click()
  await expect(
    page.getByRole("heading", { name: "ورود دارایی‌های برند" }),
  ).toBeVisible()
  await expect(page.getByRole("link", { name: "شبکه اجتماعی" })).toHaveCount(0)
  await page.goto("/social")
  await page.waitForURL("/content")
  await page.getByRole("link", { name: "تیم" }).click()
  await expect(page.getByRole("heading", { name: "تیم" })).toBeVisible()

  await page.getByRole("button", { name: "زبان" }).click()
  await page.getByRole("menuitem", { name: "English" }).click()
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr")
  await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible()
  const englishFont = await page.evaluate(
    () => getComputedStyle(document.body).fontFamily,
  )
  expect(englishFont).not.toContain("Vazirmatn")
})

test.describe("Persian mobile", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Persian mobile navigation, calendar and upload fit the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    // The signed-in account's locale drives the UI (browser prefs only seed
    // fresh sessions), so this Persian assertion needs a Persian account.
    const email = randomEmail()
    const password = randomPassword()
    await createUserPersian({ email, password })
    await page.goto("/login")
    await page.getByTestId("email-input").fill(email)
    await page.getByTestId("password-input").fill(password)
    await page.getByRole("button", { name: "Log In" }).click()
    await page.waitForURL("/")
    await page.getByRole("button", { name: "برند جدید" }).first().click()
    await page.locator("#brand-name").fill(`استودیو ${Date.now()}`)
    await page.getByRole("button", { name: "ساخت برند" }).click()
    await expect(
      page.getByRole("link", { name: "بارگذاری عکس محصول" }),
    ).toBeVisible()
    const nav = page.getByRole("navigation", { name: "دسترسی سریع" })
    await expect(nav.getByRole("link")).toHaveCount(5)
    const menu = page.getByRole("button", { name: "باز کردن منو" })
    await menu.click()
    const drawer = page.getByRole("dialog")
    await expect
      .poll(async () =>
        Math.round(
          await drawer.evaluate((e) => e.getBoundingClientRect().right),
        ),
      )
      .toBe(360)
    await page.keyboard.press("Escape")
    await expect(menu).toBeFocused()
    await nav.getByText("تقویم").click()
    const days = page.locator("main button[aria-pressed]")
    await expect(days).toHaveCount(7)
    await days.nth(2).click()
    await expect(days.nth(2)).toHaveAttribute("aria-pressed", "true")
    await page.getByRole("button", { name: "امروز", exact: true }).click()
    await expect(days.first()).toHaveAttribute("aria-pressed", "true")
    for (const width of [320, 375, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 812 })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width)
    }
    await page.setViewportSize({ width: 375, height: 812 })
    await nav.getByRole("link", { name: "خانه", exact: true }).click()
    await page.getByRole("link", { name: "بارگذاری عکس محصول" }).click()
    // The creation page offers gallery multi-select and mobile camera capture.
    await page
      .locator('input[accept="image/jpeg,image/webp,image/png"]')
      .setInputFiles("tests/fixtures/brand-hero.png")
    await page.locator("#product-name").fill("انگشتر طلا با نگین الماس سفید")
    await page.getByRole("button", { name: "ذخیره و ادامه در استودیو" }).click()
    await page.waitForURL(/studio.*product=/)
    // A brand new workspace has no active profile yet: product generation
    // is locked behind setup instead of failing at the API.
    await expect(
      page.getByRole("link", { name: "راه‌اندازی پروفایل برند" }),
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: "تولید تصویر" }),
    ).toBeDisabled()
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(375)
  })
})
