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

  await page.getByTestId("theme-button").click()
  await page.getByTestId("dark-mode").click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.body).backgroundColor),
    )
    .toBe("rgb(20, 19, 17)")
})
