import { expect } from "@playwright/test"
import { test } from "./english-test"

test("a fresh brand sees clear next steps on dashboard, products, and planner", async ({
  page,
}) => {
  await page.goto("/")
  await page.getByRole("button", { name: "New brand", exact: true }).click()
  await page.locator("#brand-name").fill(`Guided Studio ${Date.now()}`)
  await page.getByRole("button", { name: "Create brand" }).click()
  await expect(page.getByText("Brand created", { exact: true })).toBeVisible({
    timeout: 15000,
  })

  const guide = page.locator("[data-first-run]")
  await expect(guide).toBeVisible()
  await expect(
    guide.getByText("Getting started", { exact: true }),
  ).toBeVisible()
  await expect(
    guide.getByRole("link", { name: "Set up brand profile" }),
  ).toBeVisible()
  await expect(guide.getByText("Add your first product")).toBeVisible()
  await expect(guide.getByText("Generate your first image")).toBeVisible()

  await page.goto("/products")
  await expect(page.getByText("No products yet", { exact: true })).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Add your first product" }),
  ).toHaveCount(1)
  await expect(page.getByRole("link", { name: "New product" })).toHaveCount(0)

  await page.goto("/planner")
  await expect(
    page.getByText("Nothing planned for this day yet."),
  ).toBeVisible()
  await expect(page.locator("#planner-title")).toHaveCount(0)
  await page.getByRole("button", { name: "Add entry" }).click()
  await expect(page.locator("#planner-title")).toBeVisible()
})
