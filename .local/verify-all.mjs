import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const routes = [
  "/",
  "/products",
  "/products/new",
  "/studio",
  "/content",
  "/planner",
  "/brand",
  "/brand/profile",
  "/brand/assets",
  "/brand/import",
  "/models",
  "/models/new",
  "/credits",
  "/team",
  "/settings",
  "/admin",
  "/social",
]
const widths = [2545, 1920, 1440, 360]
const shots = new Set(["/", "/products", "/content", "/settings", "/team"])

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const results = []
try {
  await page.goto(`${base}/login`)
  await page.locator('[data-testid="email-input"]').fill(process.env.FIRST_SUPERUSER)
  await page.locator('[data-testid="password-input"]').fill(process.env.FIRST_SUPERUSER_PASSWORD)
  await page.getByRole("button", { name: "ورود" }).click()
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20000 })
  await page.waitForLoadState("networkidle")

  for (const width of widths) {
    await page.setViewportSize({ width, height: 1000 })
    for (const path of routes) {
      await page.goto(`${base}${path}`)
      await page.waitForLoadState("networkidle").catch(() => {})
      await page.waitForTimeout(250)
      const m = await page.evaluate(() => {
        const main = document.querySelector("main")
        const inner = main?.firstElementChild
        const vw = window.innerWidth
        const offenders = []
        for (const el of document.querySelectorAll("main *")) {
          const r = el.getBoundingClientRect()
          if (r.width > 0 && r.right > vw + 1) {
            offenders.push({
              tag: el.tagName.toLowerCase(),
              cls: (el.className || "").toString().slice(0, 60),
              right: Math.round(r.right),
            })
          }
        }
        return {
          vw,
          doc: document.documentElement.scrollWidth,
          main: Math.round(main?.getBoundingClientRect().width ?? 0),
          content: Math.round(inner?.getBoundingClientRect().width ?? 0),
          offenders: offenders.slice(0, 4),
          title: document.title,
        }
      })
      results.push({ path, mode: width, ...m, url: page.url().replace(base, "") })
      if (width === 2545 && shots.has(path)) {
        await page.screenshot({ path: `.local/fw-${path.replaceAll("/", "_") || "dash"}-${width}.png`, fullPage: true })
      }
      if (width === 360 && shots.has(path)) {
        await page.screenshot({ path: `.local/fw-${path.replaceAll("/", "_") || "dash"}-${width}.png`, fullPage: false })
      }
    }
  }
} catch (error) {
  console.log("FAILED", error.message, page.url())
} finally {
  await browser.close()
}
for (const r of results) {
  const flag = r.doc > r.vw || r.offenders.length ? "OVERFLOW" : "ok"
  console.log(`${r.mode}\t${r.path}\tcontent=${r.content}\tmain=${r.main}\tdoc=${r.doc}/${r.vw}\t${flag}\t${r.url}`)
  if (r.offenders.length) console.log("   ", JSON.stringify(r.offenders))
}
