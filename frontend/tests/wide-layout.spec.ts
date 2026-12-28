import { expect, test } from "@playwright/test"

test("wide workspace is centered with aligned content in both directions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  let language: "fa" | "en" = "fa"
  await page.route("**/api/v1/users/me", async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.language = language
    json.calendar = "jalali"
    json.digits = "persian"
    await route.fulfill({ response, json })
  })
  await page.goto("/settings")
  // Heavy parallel load can fail the session check once; the cookie is
  // still valid, so re-entering resolves the transient guard redirect.
  if (!page.url().includes("/settings")) {
    await page.goto("/settings")
  }

  for (const next of ["fa", "en"] as const) {
    language = next
    await page.evaluate((lang) => {
      localStorage.setItem("app_language", lang)
      localStorage.setItem("vite-ui-theme", "light")
    }, next)
    await page.reload({ waitUntil: "networkidle" })
    if (!page.url().includes("/settings")) {
      await page.goto("/settings")
    }
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      next === "fa" ? "rtl" : "ltr",
    )
    // The shell mounts after the session check; under parallel load the
    // guard can still be redirecting when the geometry is measured.
    await page.waitForSelector("aside[data-collapsed]", {
      state: "visible",
      timeout: 15_000,
    })

    for (const width of [1440, 1920, 2560, 3440]) {
      await page.setViewportSize({ width, height: 1080 })
      for (const collapsed of [true, false]) {
        const toggle = page.locator("aside button[aria-expanded]").first()
        if ((await toggle.getAttribute("aria-expanded")) === String(collapsed))
          await toggle.click()
        await expect
          .poll(() =>
            page
              .locator("aside[data-collapsed]")
              .evaluate((el) => el.getBoundingClientRect().width),
          )
          .toBeCloseTo(collapsed ? 74 : 244, 0)
        const geometry = await page.evaluate(() => {
          const box = (selector: string) => {
            const rect = document
              .querySelector(selector)
              ?.getBoundingClientRect()
            return rect
              ? {
                  left: rect.left,
                  right: rect.right,
                  top: rect.top,
                  width: rect.width,
                  height: rect.height,
                }
              : null
          }
          const dir = document.documentElement.dir
          const header = box("header")
          const aside = box("aside[data-collapsed]")
          const main = box("main")
          const content = box("main > div")
          if (!header || !aside || !main || !content) return null
          const rtl = dir === "rtl"
          return {
            dir,
            edgeGap: rtl ? window.innerWidth - aside.right : aside.left,
            headerWidth: header.width,
            headerTop: header.top,
            asideTop: aside.top,
            contentWidth: content.width,
            contentGapToHeader: Math.abs(
              (rtl ? content.right : content.left) -
                (rtl ? header.right - 20 : header.left + 20),
            ),
            headerToAside: rtl
              ? aside.left - header.right
              : header.left - aside.right,
          }
        })

        expect(geometry).not.toBeNull()
        expect(geometry?.edgeGap).toBeCloseTo(
          20 + Math.max(0, width - 2048) / 2,
          0,
        )
        expect(geometry?.headerTop).toBeCloseTo(geometry?.asideTop ?? 0, 0)
        expect(geometry?.contentWidth).toBeCloseTo(
          (geometry?.headerWidth ?? 0) - 40,
          0,
        )
        expect(geometry?.contentGapToHeader).toBeLessThanOrEqual(1)
        expect(geometry?.headerToAside).toBeCloseTo(24, 0)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width)
      }
    }
  }
})
