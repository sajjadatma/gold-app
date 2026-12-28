import { expect, test } from "@playwright/test"

// Read-only route checks. Use an authenticated development storage state.
// Detail pages need fixture IDs, so they are checked separately.
const routes = [
  "/",
  "/brand/profile",
  "/brand/assets",
  "/brand/import",
  "/products",
  "/products/new",
  "/credits",
  "/settings",
  "/studio",
  "/content",
  "/team",
  "/planner",
  "/models",
  "/models/new",
  "/not-found",
]

for (const language of ["fa", "en"]) {
  for (const theme of ["light", "dark"]) {
    test(`layout ${language} ${theme}`, async ({ page }) => {
      test.setTimeout(180_000)
      await page.addInitScript(
        ({ language, theme }) => {
          localStorage.setItem("app_language", language)
          localStorage.setItem("vite-ui-theme", theme)
        },
        { language, theme },
      )
      await page.route("**/api/v1/users/me", async (route) => {
        if (route.request().method() !== "GET") return route.continue()
        const response = await route.fetch()
        if (!response.ok()) return route.fulfill({ response })
        await route.fulfill({
          response,
          json: {
            ...(await response.json()),
            language,
            calendar: language === "fa" ? "jalali" : "gregorian",
          },
        })
      })
      for (const path of routes) {
        await test.step(path, async () => {
          await page.goto(path)
          const root = page.locator("html")
          await expect(root).toHaveAttribute(
            "dir",
            language === "fa" ? "rtl" : "ltr",
          )
          await expect(root).toHaveAttribute("lang", language)
          await expect
            .poll(() => root.evaluate((el) => el.classList.contains("dark")))
            .toBe(theme === "dark")
          await expect(page.locator("h1:visible")).toHaveCount(1)
          expect(new URL(page.url()).pathname).toBe(path)
          for (const width of [320, 375, 768, 1440, 812]) {
            await page.setViewportSize({
              width,
              height: width === 812 ? 375 : 850,
            })
            await expect
              .poll(() =>
                page.evaluate(
                  () => document.documentElement.scrollWidth - innerWidth,
                ),
              )
              .toBeLessThanOrEqual(0)
            await expect(
              page.getByRole("button", { name: "", exact: true }),
            ).toHaveCount(0)
          }
        })
      }
    })
  }
}

test("large text reflows on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const path of [
    "/brand/assets",
    "/brand/import",
    "/studio",
    "/planner",
    "/products",
  ]) {
    await page.goto(path)
    await expect(page.locator("h1:visible")).toHaveCount(1)
    await page.addStyleTag({ content: "html { font-size: 200% !important }" })
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      )
      .toBeLessThanOrEqual(0)
  }
})

test("Back preserves a registration when leaving is declined", async ({
  page,
}) => {
  await page.goto("/products")
  await expect(page.locator("h1:visible")).toHaveCount(1)
  await page
    .getByRole("link")
    .and(page.locator('[href="/products/new"]'))
    .first()
    .click()
  const name = page.locator("#product-name")
  await name.fill("آزمون ثبت سریع")
  const prompt = page.waitForEvent("dialog")
  page.once("dialog", (dialog) => dialog.dismiss())
  await page.evaluate(() => history.back())
  await prompt
  await expect(name).toHaveValue("آزمون ثبت سریع")
})
