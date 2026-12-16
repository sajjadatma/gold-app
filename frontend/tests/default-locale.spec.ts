import { expect, test } from "@playwright/test"

test.use({ storageState: { cookies: [], origins: [] } })

test("new visitors start in Persian without a stored preference", async ({
  page,
}) => {
  await page.goto("/login")
  await expect(page.locator("html")).toHaveAttribute("lang", "fa")
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(
    page.getByRole("heading", { name: "ورود به حساب کاربری" }),
  ).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("app_language")))
    .toBeNull()
})
