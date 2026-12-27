import { expect, test } from "@playwright/test"

test("wide screens anchor navigation and content to the sidebar edge in both directions", async ({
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

    const geometry = await page.evaluate(() => {
      const box = (selector: string) => {
        const rect = document.querySelector(selector)?.getBoundingClientRect()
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
    expect(geometry?.edgeGap).toBeCloseTo(20, 0)
    expect(geometry?.headerWidth).toBeGreaterThan(1500)
    expect(geometry?.headerTop).toBeCloseTo(geometry?.asideTop ?? 0, 0)
    expect(geometry?.contentWidth).toBeLessThanOrEqual(1220.5)
    expect(geometry?.contentWidth).toBeGreaterThan(1150)
    expect(geometry?.contentGapToHeader).toBeLessThanOrEqual(1)
    expect(geometry?.headerToAside).toBeCloseTo(24, 0)
  }
})
