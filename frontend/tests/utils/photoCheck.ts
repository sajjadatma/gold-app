import { expect, type Page } from "@playwright/test"

export async function reviewSource(page: Page) {
  await expect(page.getByText("گزارش بررسی عکس ورودی")).toBeVisible()
  const accept = page.getByRole("button", { name: "ادامه با همین عکس" })
  if (await accept.isVisible()) {
    await expect(
      page.getByRole("button", { name: /^(Generate image|تولید تصویر)$/ }),
    ).toBeDisabled()
    await accept.click()
    await expect(accept).toBeHidden()
  }
}
