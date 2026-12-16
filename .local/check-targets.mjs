import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const targets = [
  ["/planner", 2545],
  ["/planner", 1440],
  ["/planner", 360],
  ["/team", 360],
  ["/", 1920],
]
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
try {
  await page.goto(`${base}/login`)
  await page.locator('[data-testid="email-input"]').fill(process.env.FIRST_SUPERUSER)
  await page.locator('[data-testid="password-input"]').fill(process.env.FIRST_SUPERUSER_PASSWORD)
  await page.getByRole("button", { name: "ورود" }).click()
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20000 })
  for (const [path, width] of targets) {
    await page.setViewportSize({ width, height: 1000 })
    await page.goto(`${base}${path}`)
    await page.waitForLoadState("networkidle").catch(() => {})
    await page.waitForTimeout(300)
    const m = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth
      const dateInput = document.querySelector("#planner-day")
      const roleSelect = [...document.querySelectorAll("li select, li [role=combobox]")]
      const rows = [...document.querySelectorAll("li")]
      return {
        vw: window.innerWidth,
        doc: document.documentElement.scrollWidth,
        overflow,
        dateWidth: dateInput ? Math.round(dateInput.getBoundingClientRect().width) : null,
        roleWidth: roleSelect[0] ? Math.round(roleSelect[0].getBoundingClientRect().width) : null,
        rowWidths: rows.slice(0, 3).map((r) => Math.round(r.getBoundingClientRect().width)),
      }
    })
    console.log(width, path, JSON.stringify(m))
    await page.screenshot({ path: `.local/check-${path.replaceAll("/", "_") || "dash"}-${width}.png`, fullPage: width === 2545 || width === 1440 })
  }
} finally {
  await browser.close()
}
