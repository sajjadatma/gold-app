import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const routes = ["/settings", "/brand/profile", "/brand/import", "/studio", "/planner", "/products/new", "/models/new", "/credits", "/team", "/admin"]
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
    await page.waitForTimeout(200)
    const m = await page.evaluate(() => {
      const w = (sel) => {
        const els = Array.from(document.querySelectorAll(`main ${sel}`))
        return els.slice(0, 3).map((el) => Math.round(el.getBoundingClientRect().width))
      }
      const main = document.querySelector("main")
      const inner = main?.firstElementChild
      return {
        content: Math.round(inner?.getBoundingClientRect().width ?? 0),
        inputs: w("input:not([type=hidden])"),
        textareas: w("textarea"),
        buttons: w("button"),
        cards: w('[data-slot="card"]'),
      }
    })
    console.log(path, JSON.stringify(m))
  }
} catch (e) {
  console.log("FAILED", e.message)
} finally {
  await browser.close()
}
