import { expect } from "@playwright/test"
import { test } from "./english-test"

test("the template catalog bookmark opens the jewelry catalog", async ({
  page,
}) => {
  await page.goto("/")
  await page.getByRole("button", { name: "New brand", exact: true }).click()
  await page.locator("#brand-name").fill(`Catalog bookmark ${Date.now()}`)
  await page.getByRole("button", { name: "Create brand" }).click()
  // Full parallel runs contend for the backend threadpool; allow a slow toast.
  await expect(page.getByText("Brand created", { exact: true })).toBeVisible({
    timeout: 15000,
  })
  await page.goto("/items")
  await page.waitForURL(/\/products\/?$/)
  await expect(
    page.getByRole("heading", { name: "Products", exact: true }),
  ).toBeVisible()
  await expect(page.getByRole("button", { name: "Add Item" })).toHaveCount(0)
})
