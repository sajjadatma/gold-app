import { expect, test } from "@playwright/test"
import { reviewSource } from "./utils/photoCheck"

test("RTL kit previews are local and responsive", async ({ page }, info) => {
  const modified: string[] = []
  await page.addInitScript(() =>
    localStorage.setItem("vite-ui-theme", "system"),
  )
  await page.goto("/brand/profile")
  // Work only on a fresh brand when using the shared Playwright account.
  const created = await page.evaluate(async () => {
    const api = "/api/v1/brands"
    const response = await fetch(api)
    if (!response.ok) throw new Error("Missing session")
    if (!(await response.json()).count) return null
    const saved = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `Kit ${Date.now()}` }),
    })
    if (!saved.ok) throw new Error("Could not create fixture")
    const row = await saved.json()
    localStorage.setItem("selected_brand_id", row.id)
    return row.name
  })
  if (created) await page.reload()
  const name = page.getByRole("textbox", { name: "نام برند" })
  await expect(name).toBeVisible()
  if (created) await expect(name).toHaveValue(created)
  page.on("request", (request) => {
    if (request.method() !== "GET" && request.url().includes("/api/"))
      modified.push(request.url())
  })
  await name.fill("گالری زر")
  const form = page.locator(".kit")
  const preview = page.getByTestId("kit-preview")
  await expect(form).toHaveAttribute("dir", "rtl")
  await expect(preview).toContainText("گالری زر")
  const radios = form.getByRole("radio")
  await expect(radios).toHaveCount(6)
  await form.locator("label").filter({ hasText: "مینیمال" }).click()
  await expect(form.locator("input[value=minimal]")).toBeChecked()
  await form.locator("label").filter({ hasText: "طبیعی" }).click()
  await expect(form.locator("input[value=natural]")).toBeChecked()
  await form.getByRole("combobox").first().selectOption("Vazirmatn")
  await form.getByRole("combobox").last().selectOption("Manrope Variable")
  await expect(preview.locator("strong")).toHaveCSS("font-family", /Vazirmatn/)
  await expect(preview.locator("span")).toHaveCSS("font-family", /Manrope/)
  await form.locator("#background").fill("#F8F3ED")
  await expect(preview).toHaveCSS("background-color", "rgb(248, 243, 237)")
  await form.locator("#primary").fill("bad")
  await expect(form.locator("#primary")).toHaveAttribute("aria-invalid", "true")
  await form.locator("#primary").fill("#473829")
  const file = form.locator("input[type=file]")
  await file.setInputFiles({
    name: "too-big.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(2097153),
  })
  await expect(form.getByRole("alert")).toBeVisible()
  await file.setInputFiles({
    name: "bad.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg><script/></svg>"),
  })
  await expect(form.getByRole("alert")).toBeVisible()
  await file.setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="32"><path fill="#9E793F" d="M2 28L15 3L30 28L45 3L58 28Z"/></svg>',
    ),
  })
  await expect(preview.locator("img")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1440, 1080],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.scrollTo(0, 0))
    const theme = width < 600 ? "dark" : "light"
    await page.emulateMedia({ colorScheme: theme })
    await expect(page.locator("html")).toHaveClass(new RegExp(theme))
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur()
    })
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width)
    await expect(preview).toBeVisible()
    const rect = await preview.boundingBox()
    expect(rect!.width / rect!.height).toBeCloseTo(0.8, 2)
    if (process.env.KIT_SCREENSHOTS) {
      await page.screenshot({
        path: info.outputPath(`top-${width}.png`),
        animations: "disabled",
      })
      await page.screenshot({
        path: info.outputPath(`kit-${width}.png`),
        fullPage: true,
        animations: "disabled",
      })
    }
  }
  await form.getByRole("button", { name: "استوری" }).click()
  const story = await preview.boundingBox()
  expect(story!.width / story!.height).toBeCloseTo(9 / 16, 2)
  expect(modified).toEqual([])
  if (process.env.KIT_SCREENSHOTS) {
    await page.locator("#kit-preview").scrollIntoViewIfNeeded()
    await page.screenshot({
      path: info.outputPath("kit-story.png"),
      animations: "disabled",
    })
  }
  const save = () =>
    page.waitForResponse(
      (response) =>
        response.url().includes("/api/v1/brands") &&
        ["PATCH", "POST"].includes(response.request().method()),
    )
  const submitted = save()
  await form.locator("button[type=submit]").click()
  const response = await submitted
  expect(response.ok()).toBe(true)
  const id = (await response.json()).id
  await expect(
    page.getByText("تغییرات برند با موفقیت ذخیره شد.").first(),
  ).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue("گالری زر")
  await expect(preview.locator("img")).toBeVisible()
  await expect(form.locator("input[value=natural]")).toBeChecked()
  await form.getByRole("button", { name: "حذف لوگو" }).click()
  const removed = save()
  await form.locator("button[type=submit]").click()
  expect((await removed).ok()).toBe(true)
  await expect(
    page.getByText("تغییرات برند با موفقیت ذخیره شد.").first(),
  ).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue("گالری زر")
  await expect(preview.locator("img")).toHaveCount(0)
  await page.setViewportSize({ width: 1280, height: 940 })
  await page.goto("/studio")
  const visual = page
    .locator("select")
    .filter({ has: page.locator("option[value=natural]") })
  await expect(visual.locator("option").first()).toContainText("طبیعی")
  await visual.selectOption("dramatic")
  await page.goto("/brand/profile")
  await expect(form.locator("input[value=natural]")).toBeChecked()
  expect(modified.filter((url) => url.includes("/generations"))).toEqual([])
  expect(
    modified.filter((url) => url.endsWith(`/${id}`) || url.endsWith("/brands")),
  ).toHaveLength(2)
})

test("Studio takes a single upload without a kit or a catalog entry", async ({
  page,
}) => {
  await page.goto("/studio")
  const start = page.getByRole("button", { name: /^شروع (بدون برند|با عکس)$/ })
  const uploader = page
    .locator('input[type="file"][accept*="image/png"]')
    .first()
  await expect(start.or(uploader).first()).toBeAttached()
  if (await start.isVisible()) {
    const opening = page.waitForResponse((item) =>
      item.url().endsWith("/brands/studio"),
    )
    await start.click()
    const personal = await (await opening).json()
    await expect
      .poll(() =>
        page.evaluate(() => localStorage.getItem("selected_brand_id")),
      )
      .toBe(personal.id)
    await expect(start).toHaveCount(0)
  }
  const target = await page.evaluate(() =>
    localStorage.getItem("selected_brand_id"),
  )
  const upload = page.waitForResponse(
    (item) =>
      item.request().method() === "POST" && item.url().endsWith("/images"),
  )
  await uploader.setInputFiles("tests/fixtures/brand-hero.png")
  const incoming = await upload
  expect(incoming.url()).toContain(`/brands/${target}/images`)
  expect(incoming.ok()).toBe(true)
  await reviewSource(page)
  const submit = page.getByRole("button", {
    name: /^(Generate image|تولید تصویر)$/,
  })
  await expect(submit).toBeEnabled({ timeout: 15000 })
  const response = page.waitForResponse(
    (item) =>
      item.request().method() === "POST" && item.url().endsWith("/generations"),
  )
  await submit.click()
  const generation = await response
  expect(generation.ok()).toBe(true)
  const data = await generation.json()
  expect(data.brand_id).toBe(target)
  expect(data.product_id).toBeNull()
  expect(data.brand_profile_id).toBeNull()
  await expect(
    page.getByRole("button", { name: /^(Download|دانلود)$/ }),
  ).toBeVisible({ timeout: 20000 })
})
