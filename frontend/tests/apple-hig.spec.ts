import { expect } from "@playwright/test"
import { test } from "./english-test"

test("uses the Apple HIG palette, glass chrome, and photo-led dashboard", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("vite-ui-theme", "light"))
  await page.goto("/")
  await page.getByRole("button", { name: "New brand", exact: true }).click()
  await page.locator("#brand-name").fill(`Apple HIG ${Date.now()}`)
  await page.getByRole("button", { name: "Create brand" }).click()
  await expect(page.getByText("Brand created", { exact: true })).toBeVisible({
    timeout: 15000,
  })

  const guide = page.locator("[data-first-run]")
  await expect(guide).toBeVisible()
  await expect(
    guide.getByRole("link", { name: "Upload a product photo" }),
  ).toBeVisible()

  await page.goto("/products/new")
  await page.locator("#product-name").fill("Hero product")
  await page.getByRole("button", { name: "Create product" }).click()
  await page.waitForURL(/\/products\//)
  await page.goto("/")

  const hero = page.locator("[data-dashboard-hero]")
  await expect(hero).toBeVisible()
  await expect(
    hero.getByRole("link", { name: "Upload a product photo" }),
  ).toBeVisible()
  await expect
    .poll(() =>
      hero.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0)

  const light = await page.evaluate(() => {
    const action = document.querySelector(
      '[data-dashboard-hero] a[data-slot="button"]',
    )
    const sidebar = document.querySelector("aside[data-collapsed]")
    const header = document.querySelector("header")
    const heading = document.querySelector("main h1")
    return {
      background: getComputedStyle(document.body).backgroundColor,
      action: action ? getComputedStyle(action).backgroundColor : "",
      sidebar: sidebar ? getComputedStyle(sidebar).backgroundColor : "",
      sidebarBlur: sidebar ? getComputedStyle(sidebar).backdropFilter : "",
      headerBlur: header ? getComputedStyle(header).backdropFilter : "",
      headingWeight: heading ? getComputedStyle(heading).fontWeight : "",
    }
  })
  expect(light.background).toBe("rgb(246, 245, 243)")
  expect(light.action).toBe("rgb(129, 89, 22)")
  expect(light.sidebar).not.toBe("rgb(27, 27, 29)")
  expect(light.sidebarBlur).not.toBe("none")
  expect(light.headerBlur).not.toBe("none")
  expect(light.headingWeight).toBe("800")

  const toolbar = await page.evaluate(() => {
    const box = (el: Element | null) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { width: r.width, height: r.height, top: r.top }
    }
    return {
      header: box(document.querySelector("header")),
      sidebar: box(document.querySelector("aside[data-collapsed]")),
      brand: box(document.querySelector("header [data-slot=select-trigger]")),
      add: box(document.querySelector('header button[title="New brand"]')),
      language: box(
        document.querySelector('header button[aria-label="Language"]'),
      ),
      theme: box(document.querySelector("header [data-testid=theme-button]")),
    }
  })
  expect(toolbar.header?.height).toBe(72)
  expect(toolbar.sidebar?.top).toBe(toolbar.header?.top)
  expect(toolbar.brand?.height).toBe(44)
  expect(toolbar.brand?.width).toBeGreaterThanOrEqual(220)
  expect(toolbar.brand?.width).toBeLessThanOrEqual(286)
  for (const control of [toolbar.add, toolbar.language, toolbar.theme]) {
    expect(control?.width).toBe(44)
    expect(control?.height).toBe(44)
  }

  const clock = page.locator("[data-header-clock]")
  await expect(clock).toBeVisible()
  await expect(clock).toContainText(/\d{2}:\d{2}/)
  const cluster = await page.evaluate(() => {
    const box = (selector: string) => {
      const r = document.querySelector(selector)?.getBoundingClientRect()
      return r ? { left: r.left, right: r.right, height: r.height } : null
    }
    return {
      clock: box("[data-header-clock]"),
      language: box('header button[aria-label="Language"]'),
      theme: box("header [data-testid=theme-button]"),
    }
  })
  expect(cluster.clock?.height).toBe(44)
  expect(
    (cluster.language?.left ?? 0) - (cluster.clock?.right ?? 0),
  ).toBeLessThanOrEqual(16)
  expect(
    (cluster.theme?.left ?? 0) - (cluster.language?.right ?? 0),
  ).toBeLessThanOrEqual(16)

  await page.getByTestId("theme-button").click()
  await page.getByTestId("dark-mode").click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.body).backgroundColor),
    )
    .toBe("rgb(20, 19, 17)")
})
