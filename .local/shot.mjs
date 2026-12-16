import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 2545, height: 1234 } })
page.on("console", (m) => {
  if (m.type() === "error") console.log("console:", m.text())
})
page.on("response", async (r) => {
  if (r.url().includes("/login")) {
    console.log("login response:", r.status(), r.request().method())
  }
})
try {
  await page.goto(`${base}/login`)
  await page.locator('[data-testid="email-input"]').fill(process.env.FIRST_SUPERUSER)
  await page
    .locator('[data-testid="password-input"]')
    .fill(process.env.FIRST_SUPERUSER_PASSWORD)
  await page.getByRole("button", { name: "ورود" }).click()
  await page.waitForTimeout(4000)
  console.log("after click URL:", page.url())
  const alerts = await page.locator('[role="alert"]').allTextContents()
  console.log("alerts:", JSON.stringify(alerts))
  if (page.url().endsWith("/login")) {
    await page.screenshot({ path: ".local/dashboard-failed.png", fullPage: true })
  } else {
    await page.waitForLoadState("networkidle")
    const width = await page.evaluate(() => {
      const main = document.querySelector("main")
      const inner = main?.firstElementChild
      return {
        viewport: window.innerWidth,
        main: Math.round(main?.getBoundingClientRect().width ?? 0),
        content: Math.round(inner?.getBoundingClientRect().width ?? 0),
      }
    })
    console.log("widths:", JSON.stringify(width))
    await page.screenshot({ path: ".local/dashboard-fullwidth.png", fullPage: true })
  }
} catch (error) {
  console.log("FAILED", error.message)
} finally {
  await browser.close()
}
