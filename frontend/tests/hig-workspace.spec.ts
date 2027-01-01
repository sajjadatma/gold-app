import { expect, test } from "@playwright/test"

// These scenarios use only local fixtures, including guest routes.
test.use({ storageState: { cookies: [], origins: [] } })

const pages = [
  "/",
  "/products",
  "/products/new",
  "/products/archive",
  "/products/trash",
  "/studio",
  "/content",
  "/planner",
  "/brand/profile",
  "/brand/assets",
  "/brand/import",
  "/items",
  "/social",
  "/models",
  "/models/new",
  "/team",
  "/settings",
  "/admin",
  "/credits",
  "/products/example",
  "/models/example",
  "/brand/imports/example",
  "/content/example",
  "/studio/generations/example",
  "/login",
  "/signup",
  "/recover-password",
  "/reset-password",
]

const matrix = process.env.HIG_MATRIX
  ? [320, 375, 768, 812, 1440].flatMap((width) =>
      ["fa", "en"].flatMap((language) =>
        ["dark", "light"].map((theme) => ({ width, language, theme })),
      ),
    )
  : [
      { width: 375, language: "fa", theme: "dark" },
      { width: 1440, language: "en", theme: "light" },
    ]

for (const { width, language, theme } of matrix) {
  test(`workspace reflow ${width} ${language} ${theme}`, async ({
    page,
    baseURL,
  }, info) => {
    test.setTimeout(180000)
    await page.setViewportSize({ width, height: width === 812 ? 375 : 900 })
    await page.emulateMedia({
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    })
    await page.addInitScript(
      ({ language, theme }) => {
        localStorage.setItem("vite-ui-theme", theme)
        localStorage.setItem("app_language", language)
      },
      { language, theme },
    )
    const fa = language === "fa"
    let guest = false
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.route("https://images.unsplash.com/**", (route) => route.abort())
    await page.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname
      const json = (data: unknown) => route.fulfill({ json: data })
      const sample = {
        id: "example",
        brand_id: "b",
        name: fa ? "انگشتر طرح ماه" : "Moonlight ring",
        created_at: "2026-12-01T08:00:00Z",
      }
      if (path.endsWith("/users/")) {
        return json({
          count: 1,
          data: [
            {
              id: "u",
              is_active: true,
              is_superuser: true,
              full_name: "Nika",
              email: "nika.studio.management@example.com",
            },
          ],
        })
      }
      if (path.endsWith("/library") && theme === "light") {
        return json({
          count: 1,
          data: [{ ...sample, kind: "original", product_id: "example" }],
        })
      }
      if (path.endsWith("/images/example/download")) {
        return route.fulfill({ path: "public/studio/campaign.webp" })
      }
      if (path.endsWith("/products/example"))
        return json({
          ...sample,
          status: "active",
          category: "ring",
          sku: "ZN-000142",
          images: [],
          metal_type: "gold",
          price_currency: "IRR",
          price_amount: null,
          weight_grams: null,
        })
      if (path.endsWith("/models/example"))
        return json({
          ...sample,
          config_json: {},
          type: "virtual",
          references: [],
          status: "ready",
        })
      if (path.endsWith("/drafts/example"))
        return json({
          ...sample,
          product_id: "example",
          status: "draft",
          product_name: sample.name,
          product_category: "ring",
          caption: sample.name,
          hashtags: "#jewelry",
          alternative_captions_json: [],
          generation_request_id: "example",
        })
      if (path.endsWith("/generations/example"))
        return json({
          ...sample,
          product_id: "example",
          status: "failed",
          mode: "studio",
          aspect_ratio: "1:1",
          parameters_json: {
            kind: "grid",
            smart_action: "preview",
            session_id: "demo",
            smart_style: "luxury",
            retry_zar: 10,
          },
          assets: [],
        })
      if (path.endsWith("/users/me"))
        return guest
          ? route.fulfill({ status: 401, json: { detail: "Guest" } })
          : json({
              id: "u",
              email: "test@example.com",
              full_name: "Nika",
              language,
              digits: fa ? "persian" : "latin",
              calendar: fa ? "jalali" : "gregorian",
              is_superuser: true,
              is_active: true,
            })
      if (path.endsWith("/brands"))
        return json({
          data: [
            {
              id: "b",
              name: fa ? "زرگر" : "Atelier",
              role: "owner",
              slug: "test",
            },
          ],
          count: 1,
        })
      if (path.endsWith("/inbox"))
        return json({
          items: [],
          preferences: { generations: true, approvals: true, reminders: true },
        })
      if (path.endsWith("/planner")) return json([])
      if (path.endsWith("/backlog")) return json({ entries: [], count: 0 })
      if (path.endsWith("/pricing"))
        return json({ smart_preview: 10, smart_final: 6 })
      if (path.endsWith("/styles")) return json({ favorites: [] })
      if (path.endsWith("/image-balance"))
        return json({ enabled: true, available: true, balance: 12345 })
      if (path.endsWith("/products/catalog") && theme === "light") {
        const status = new URL(route.request().url()).searchParams.get("status")
        return json({
          count: 1,
          data: [
            {
              id: "ring",
              name: fa ? "انگشتر طلا با نگین" : "Gold ring",
              sku: "ZN-000142",
              category: "ring",
              status,
              deleted_at:
                status === "deleted" ? new Date().toISOString() : null,
              readiness: "missing_image",
              image_count: 0,
              generated_count: 0,
              primary_image: null,
            },
          ],
        })
      }
      if (path.endsWith("/credits"))
        return json({
          activity: [],
          starting_units: 100,
          available_units: 98,
          used_units: 2,
          count: 0,
        })
      return json({ data: [], items: [], count: 0 })
    })
    for (const path of pages) {
      if (path === "/login") guest = true
      const url = new URL(
        path,
        baseURL ?? process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5175",
      )
      if (path === "/reset-password") url.searchParams.set("token", "example")
      await page.goto(url.href)
      await page
        .locator("h1")
        .first()
        .waitFor({ state: "visible", timeout: 10000 })
      if (
        ["/products", "/products/archive", "/products/trash"].includes(path) &&
        theme === "light"
      )
        await expect(page.locator("article").first()).toBeVisible({
          timeout: 6000,
        })
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        )
      })
      if (process.env.HIG_SHOTS)
        await page.screenshot({
          path: info.outputPath(
            (path.slice(1).split("/").join("-") || "home") + ".png",
          ),
        })
      const state = await page.evaluate(() => ({
        path: location.pathname.replace(/\/$/, "") || "/",
        direction: document.documentElement.dir,
        width: document.documentElement.scrollWidth,
        titles: document.querySelectorAll("h1").length,
        error: !!document.querySelector(
          '[data-testid="error-component"], [data-testid="not-found"]',
        ),
        dark: document.documentElement.classList.contains("dark"),
        clippedHeader: Array.from(
          document.querySelectorAll("header.apple-glass, .quick-nav"),
        ).some((el) => el.scrollWidth > el.clientWidth + 1),
      }))
      const redirects: Record<string, string> = {
        "/brand/imports/example": "/brand/profile",
        "/brand/import": "/brand/profile",
        "/items": "/products",
        "/social": "/content",
      }
      expect.soft(state.path, path).toBe(redirects[path] ?? path)
      expect.soft(state.direction, path).toBe(fa ? "rtl" : "ltr")
      expect.soft(state.width, path).toBeLessThanOrEqual(width + 1)
      expect.soft(state.titles, path).toBe(1)
      expect.soft(state.error, path).toBe(false)
      expect.soft(state.dark, path).toBe(theme === "dark")
      expect.soft(state.clippedHeader, path).toBe(false)
      if (path === "/content" && theme === "light") {
        const preview = page.getByRole("button", {
          name: fa ? /پیش‌نمایش تصویر/ : /Image preview/,
        })
        await preview.click()
        const dialog = page.getByRole("dialog")
        await expect(dialog).toBeVisible()
        await expect(dialog.getByRole("img")).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(preview).toBeFocused()
      }
      if (path === "/admin") {
        const table = page.locator('[data-slot="table-container"]')
        await expect(table).toContainText("nika.studio.management@example.com")
        expect
          .soft(
            await table.evaluate((el) => el.scrollWidth - el.clientWidth),
            path,
          )
          .toBeLessThanOrEqual(1)
      }
      if (path === "/settings") {
        const tabs = page.getByRole("tab")
        await tabs.first().focus()
        await page.keyboard.press(
          width >= 1280 ? "ArrowDown" : fa ? "ArrowLeft" : "ArrowRight",
        )
        await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true")

        const trigger = page.locator("header").getByRole("button", {
          name: fa ? "برند جدید" : "New brand",
          exact: true,
        })
        await trigger.press("Enter")
        const dialog = page.getByRole("dialog")
        await expect(dialog).toBeVisible()
        await expect(dialog.locator("#brand-name")).toBeFocused()
        await page.keyboard.press("Escape")
        await expect(trigger).toBeFocused()
      }
    }
    expect(errors).toEqual([])
  })
}
