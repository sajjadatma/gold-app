import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 2545, height: 1234 } })
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) console.log("console", m.type(), m.text().slice(0, 200))
})
page.on("response", async (r) => {
  if (r.url().includes("access-token")) {
    console.log("login:", r.status(), (await r.text()).slice(0, 120))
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
  console.log("URL", page.url())
  const alerts = await page.locator('[role="alert"]').allTextContents()
  console.log("alerts", JSON.stringify(alerts))
  await page.screenshot({ path: ".local/login-debug.png", fullPage: true })
} catch (error) {
  console.log("FAILED", error.message, page.url())
} finally {
  await browser.close()
}
