import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const routes = ["/planner", "/studio", "/brand/profile", "/credits", "/admin", "/products/new", "/models/new"]
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 2545, height: 1000 } })
try {
  await page.goto(`${base}/login`)
  await page.locator('[data-testid="email-input"]').fill(process.env.FIRST_SUPERUSER)
  await page.locator('[data-testid="password-input"]').fill(process.env.FIRST_SUPERUSER_PASSWORD)
  await page.getByRole("button", { name: "ورود" }).click()
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20000 })
  for (const path of routes) {
    await page.goto(`${base}${path}`)
    await page.waitForLoadState("networkidle").catch(() => {})
    await page.waitForTimeout(300)
    await page.screenshot({ path: `.local/wide-${path.replaceAll("/", "_")}.png`, fullPage: true })
  }
} finally {
  await browser.close()
}
