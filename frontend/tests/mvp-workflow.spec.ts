import { readFile } from "node:fs/promises"
import path from "node:path"
import { expect, type Page } from "@playwright/test"
import { test } from "./english-test"

const fixtures = path.join(import.meta.dirname, "fixtures")

async function createBrand(page: Page, name: string) {
  await page.goto("/")
  await page.getByRole("button", { name: "New brand" }).first().click()
  await page.locator("#brand-name").fill(name)
  await page.getByRole("button", { name: "Create brand" }).click()
  await expect(page.getByText(`Working in ${name}.`)).toBeVisible()
}

test("complete MVP workflow with fake providers", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept())
  const brandName = `E2E Atelier ${Date.now()}`

  await createBrand(page, brandName)

  // The simplified kit activates on save. Legacy analysis stays covered by API tests.
  await page.goto("/brand/import")
  await page.waitForURL(/\/brand\/profile/)
  await expect(page.locator("#brand-files")).toHaveCount(0)
  await page
    .locator('input[type="file"][accept*="svg"]')
    .setInputFiles(path.join(fixtures, "brand-logo.png"))
  await expect(page.getByTestId("kit-preview").locator("img")).toBeVisible()
  await page.locator("#primary").fill("#AABBCC")
  await page.locator(".kit button[type=submit]").click()
  await expect(
    page.getByText("تغییرات برند با موفقیت ذخیره شد.").first(),
  ).toBeVisible()
  await page.reload()
  await expect(page.locator("#primary")).toHaveValue("#AABBCC")
  await expect(page.getByTestId("kit-preview").locator("img")).toBeVisible()

  // Virtual model
  await page.goto("/models/new")
  await page.locator("#model-name").fill("Aria")
  await page.getByRole("button", { name: "Create model" }).click()
  await page.waitForURL(/\/models\//)
  await page.getByRole("button", { name: "Generate previews" }).click()
  await expect(page.getByText("Canonical").first()).toBeVisible({
    timeout: 20000,
  })

  // Product
  await page.goto("/products/new")
  await page.locator("#product-name").fill("E2E Signet Ring")
  await page.locator("summary").click()
  await page.locator("#product-price").fill("1250000")
  await page.getByRole("button", { name: "Save product" }).click()
  await page.waitForURL(/\/products\//)
  // Source photos live in their own tab.
  await page.getByRole("tab", { name: "Source photos" }).click()
  await page
    .locator("#source-image")
    .setInputFiles(path.join(fixtures, "brand-hero.png"))
  await page.getByRole("button", { name: "Upload", exact: true }).click()
  await expect(page.getByText("Primary")).toBeVisible()
  await page.getByRole("tab", { name: "Overview" }).click()
  await expect(page.locator("#product-price")).toHaveValue("1250000")

  // Background removal as an edit generation
  await page.getByRole("tab", { name: "Source photos" }).click()
  await page.getByRole("button", { name: "Remove background" }).click()
  await page.waitForURL(/\/studio\/generations\//)
  await expect(page.getByRole("heading", { name: "Edit" })).toBeVisible()
  await page.getByText("محصول و محتوای مرتبط").click()
  await expect(
    page.getByRole("button", { name: "Create content draft" }),
  ).toBeVisible({ timeout: 20000 })

  // Studio generation — the product picker keeps product selection optional
  // and out of the default path.
  await page.goto("/studio")
  await page.getByRole("button", { name: "Select from products" }).click()
  await page
    .getByRole("button", { name: /E2E Signet Ring/ })
    .first()
    .click()
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(page.getByText("E2E Signet Ring")).toBeVisible()
  await page.getByText("تنظیمات پیشرفته").click()
  await page.getByRole("button", { name: "استودیوی کلاسیک" }).click()
  await page.getByRole("button", { name: "Generate image" }).click()
  await page.waitForURL(/\/studio\/generations\//)
  await page.getByText("محصول و محتوای مرتبط").click()
  await expect(
    page.getByRole("button", { name: "Create content draft" }),
  ).toBeVisible({ timeout: 20000 })

  // Refine the completed result into a new, separate generation
  const generationUrl = page.url()
  await page.locator("summary").filter({ hasText: "Refine this image" }).click()
  await page.locator("#refine-instruction").fill("Warm the lighting")
  await page.getByRole("button", { name: "Refine", exact: true }).click()
  await expect.poll(() => page.url()).not.toBe(generationUrl)
  await page.getByText("محصول و محتوای مرتبط").click()
  await expect(
    page.getByRole("button", { name: "Create content draft" }),
  ).toBeVisible({ timeout: 20000 })
  const refinedUrl = page.url()
  expect(refinedUrl).not.toBe(generationUrl)
  // Continue the flow on the original generation.
  await page.goto(generationUrl)
  await page.getByText("محصول و محتوای مرتبط").click()
  await expect(
    page.getByRole("button", { name: "Create content draft" }),
  ).toBeVisible({ timeout: 20000 })

  await page.getByRole("button", { name: "Compare details" }).click()
  const compare = page.getByRole("dialog")
  await expect(compare.getByRole("img")).toHaveCount(2)
  await compare.getByRole("slider", { name: "Comparison divider" }).fill("35")
  await compare.getByRole("slider", { name: "Zoom level" }).fill("3")
  await page.keyboard.press("Escape")
  await expect(compare).not.toBeVisible()

  // Content draft and caption
  await page.getByRole("button", { name: "Create content draft" }).click()
  await page.waitForURL(/\/content\//)
  const contentUrl = page.url()
  await expect(page.getByRole("button", { name: "Download post" })).toHaveCount(
    0,
  )
  await page.getByRole("button", { name: "Generate caption" }).click()
  await expect(page.locator("#caption")).not.toHaveValue("")
  await page.getByRole("button", { name: "Submit for approval" }).click()
  await page.getByRole("button", { name: "Approve" }).click()
  await expect(page.getByText(/Approved by Owner/)).toBeVisible()

  // Reopening the generation returns to the same draft.
  await page.goto(generationUrl)
  await page.getByRole("link", { name: "Open content draft" }).click()
  await page.waitForURL(contentUrl)

  // Both manual export formats download with the expected dimensions.
  for (const [name, height] of [
    ["Download post", 1350],
    ["Download story", 1920],
  ] as const) {
    const label = name.replace("Download", "Preview")
    await page.getByRole("button", { name: label }).click()
    await expect(page.getByRole("img", { name: label })).toHaveJSProperty(
      "naturalHeight",
      height,
    )
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name }).click(),
    ])
    const bytes = await readFile(await download.path())
    expect(bytes.readUInt32BE(16)).toBe(1080)
    expect(bytes.readUInt32BE(20)).toBe(height)
  }
  // Advertising copy and rewrite reuse the same caption flow.
  await page.getByRole("button", { name: "Advertising copy" }).click()
  await expect(page.locator("#caption")).toHaveValue(/^\[Ad\]/)
  await page.getByRole("button", { name: "Rewrite" }).click()
  await expect(page.locator("#caption")).toHaveValue(/^Rewritten:/)

  // Library: the unified image gallery lists originals and generations and
  // unreferenced images can be deleted.
  await page.goto("/content")
  await page.getByRole("button", { name: "Images" }).click()
  await expect(page.getByText("images in the library")).toBeVisible()
  await expect(page.getByRole("img").first()).toBeVisible({ timeout: 20000 })
  await page.getByRole("button", { name: "Delete image" }).last().click()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete image" })
    .click()
  await expect(page.getByText("Image deleted")).toBeVisible()

  // Planner: AI suggestions are proposals saved only on confirmation.
  await page.goto("/planner")
  await page
    .getByRole("button", { name: "Suggest content for this week" })
    .click()
  await page.getByRole("checkbox").first().check()
  await page.getByRole("button", { name: "Add selected to calendar" }).click()
  await expect(page.getByText("Suggestions added")).toBeVisible()
  await expect(
    page.getByText("showcase", { exact: false }).first(),
  ).toBeVisible()

  await expect(
    page.getByRole("button", { name: "Publish to Instagram" }),
  ).toHaveCount(0)
})

test("real model requires consent before default", async ({ page }) => {
  const brandName = `E2E Real ${Date.now()}`
  await createBrand(page, brandName)

  await page.goto("/models/new")
  await page.locator("#model-type").click()
  await page.getByRole("option", { name: "Real model" }).click()
  await page.locator("#model-name").fill("Noor")
  await page.getByRole("button", { name: "Create model" }).click()
  await page.waitForURL(/\/models\//)

  await page
    .locator("#reference-file")
    .setInputFiles(path.join(fixtures, "brand-hero.png"))
  await page.getByRole("button", { name: "Upload reference" }).click()
  await expect(page.getByText("Canonical").first()).toBeVisible()

  await expect(page.getByRole("button", { name: "Set default" })).toBeDisabled()
  await page.locator("#consent-check").click()
  await page.getByRole("button", { name: "Record consent" }).click()
  await expect(page.getByText("Consent recorded").first()).toBeVisible()
  await page.getByRole("button", { name: "Set default" }).click()
  await expect(page.getByText("Default", { exact: true })).toBeVisible()
})
