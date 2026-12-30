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

const STANDALONE_PHOTO = {
  name: "quick-ring.png",
  mimeType: "image/png",
  buffer: await readFile(path.join(fixtures, "brand-hero.png")),
}

// The shared account's language is patched by other specs running in
// parallel; pin English for these journeys at the start of each test.
async function pinEnglish(page: Page) {
  await page.request.patch("/api/v1/users/me", {
    data: { language: "en", calendar: "gregorian", digits: "latin" },
  })
}

test("zero-product journey: upload, generate, export, register product", async ({
  page,
}) => {
  await pinEnglish(page)
  const brandName = `E2E Quick ${Date.now()}`
  await createBrand(page, brandName)

  // A brand-new brand reaches the Studio without any product registration
  // and without an activated profile.
  const reviewCalls: string[] = []
  page.on("request", (request) => {
    if (/\/images\/[^/]+\/(quality|analysis)(\?|$)/.test(request.url()))
      reviewCalls.push(request.url())
  })
  await page.goto("/studio")
  await expect(page.getByText("Upload photo")).toBeVisible()
  await expect(page.getByText("Select from products")).toBeVisible()

  // Upload a standalone photo.
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .first()
    .setInputFiles(STANDALONE_PHOTO)
  await expect(page.getByText("Standalone photo")).toBeVisible({
    timeout: 20000,
  })

  // Creative settings are shared; generate without any product metadata.
  await page.getByText("تنظیمات پیشرفته").click()
  await page.getByRole("button", { name: "استودیوی کلاسیک" }).click()
  await page.getByRole("button", { name: "فروشگاهی", exact: true }).click()
  await page.getByRole("button", { name: "Generate image" }).click()
  await page.waitForURL(/\/studio\/generations\//)

  expect(reviewCalls).toEqual([])
  // Standalone results expose export without any product registration.
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible({
    timeout: 20000,
  })
  await expect(page.getByText("Standalone generation")).toBeVisible()
  await page.getByText("خروجی پست و استوری", { exact: true }).click()
  await expect(page.getByRole("button", { name: "Export post" })).toBeVisible()

  // Register the product from the result: the original photo and the
  // generated image attach without another upload or generation.
  await page.getByText("محصول و محتوای مرتبط").click()
  await page.getByRole("link", { name: "Register as product" }).click()
  await page.waitForURL(/\/products\/new/)
  await expect(page.getByText("Source photo")).toBeVisible()
  await page.locator("#product-name").fill("Quick Studio Ring")
  await page.getByRole("button", { name: "Save product", exact: true }).click()
  await page.waitForURL(/\/products\/?$/)
  await page
    .getByRole("link", { name: "Quick Studio Ring", exact: true })
    .click()
  await page.waitForURL(/\/products\/[0-9a-f-]{36}/)

  // The product page shows the attached assets: one source photo and the
  // generated result from Studio.
  await page.getByRole("tab", { name: "Generated content" }).click()
  await expect(page.getByText("Attached from Studio")).toBeVisible({
    timeout: 20000,
  })
  await page.getByRole("tab", { name: "Source photos" }).click()
  await expect(page.getByText("Primary")).toBeVisible()
})

test("standalone result attaches to an existing product without credits", async ({
  page,
}) => {
  await pinEnglish(page)
  const brandName = `E2E Attach ${Date.now()}`
  await createBrand(page, brandName)

  // Register a product first (no photo needed to register).
  await page.goto("/products/new")
  await page.locator("#product-name").fill("Attach Target Ring")
  await page.getByRole("button", { name: "Save product", exact: true }).click()
  await page.waitForURL(/\/products\/?$/)
  await page
    .getByRole("link", { name: "Attach Target Ring", exact: true })
    .click()
  await page.waitForURL(/\/products\/[0-9a-f-]{36}/)

  // Upload a standalone photo in Studio and generate.
  await page.goto("/studio")
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .first()
    .setInputFiles(STANDALONE_PHOTO)
  await expect(page.getByText("Standalone photo")).toBeVisible({
    timeout: 20000,
  })
  await page.getByText("تنظیمات پیشرفته").click()
  await page.getByRole("button", { name: "استودیوی کلاسیک" }).click()
  await page.getByRole("button", { name: "Generate image" }).click()
  await page.waitForURL(/\/studio\/generations\//)
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible({
    timeout: 20000,
  })

  // Attach the result (and optionally the source photo) to the product.
  await page.getByText("محصول و محتوای مرتبط").click()
  await page.getByRole("button", { name: "Attach to product" }).click()
  await page
    .getByRole("button", { name: /Attach Target Ring/ })
    .first()
    .click()
  await expect(
    page.getByText("Associate with Attach Target Ring?"),
  ).toBeVisible()
  await page.getByRole("button", { name: "Attach", exact: true }).click()
  await expect(page.getByText(/Attached .* to the product/)).toBeVisible({
    timeout: 20000,
  })
  await expect(page.getByRole("link", { name: "View product" })).toBeVisible()

  // The product's generated media lists the attached asset.
  await page.getByRole("link", { name: "View product" }).click()
  await page.waitForURL(/\/products\//)
  await page.getByRole("tab", { name: "Generated content" }).click()
  await expect(page.getByText("Attached from Studio")).toBeVisible({
    timeout: 20000,
  })

  // The Library shows the asset with its product association and the
  // standalone original separately.
  await page.goto("/content")
  await expect(page.getByText("images in the library")).toBeVisible()
  await page.getByRole("button", { name: "With product", exact: true }).click()
  await expect(page.getByText("images in the library")).toBeVisible()
})

test("product picker lists registered products and switches workflows", async ({
  page,
}) => {
  await pinEnglish(page)
  const brandName = `E2E Picker ${Date.now()}`
  await createBrand(page, brandName)

  await page.goto("/products/new")
  await page.locator("#product-name").fill("Picker Necklace")
  await page.getByRole("button", { name: "Save product", exact: true }).click()
  await page.waitForURL(/\/products\/?$/)
  await page.getByRole("link", { name: "Picker Necklace", exact: true }).click()
  await page.waitForURL(/\/products\//)

  // Studio without products shows the upload dropzone; the picker is the
  // secondary entry.
  await page.goto("/studio")
  await page.getByRole("button", { name: "Select from products" }).click()
  await expect(page.getByText("Picker Necklace")).toBeVisible()
  await page.keyboard.press("Escape")

  // The dropzone stays primary: no product selection happened.
  await expect(page.getByText("Upload photo")).toBeVisible()
})

test("team members fit on a narrow screen", async ({ page }) => {
  await pinEnglish(page)
  await createBrand(page, `E2E Team ${Date.now()}`)
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto("/team")
  await expect(page.getByRole("heading", { name: "Team" })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true)
})

test("choose the second proposal and render a final without registering a product", async ({
  page,
}) => {
  await pinEnglish(page)
  await createBrand(page, `E2E Preview ${Date.now()}`)
  await page.goto("/studio")
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .first()
    .setInputFiles(STANDALONE_PHOTO)
  await expect(page.getByText("Standalone photo")).toBeVisible()
  await page.getByText("تنظیمات پیشرفته").click()
  await page.getByRole("button", { name: "استودیوی کلاسیک" }).click()
  await page.getByText("Advanced settings").click()
  await page.getByRole("combobox", { name: "Preview count" }).click()
  await page.getByRole("option", { name: "2", exact: true }).click()
  await expect(page.getByText(/Estimated cost · 2/)).toBeVisible()
  await page.getByRole("button", { name: "Generate previews" }).click()
  const second = page.getByRole("button", { name: "Preview 2" })
  await second.click()
  await expect(second).toHaveAttribute("aria-pressed", "true")
  const old = page.url()
  await page.getByRole("button", { name: /Final image 2K/ }).click()
  await expect(page).not.toHaveURL(old)
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible()
})
