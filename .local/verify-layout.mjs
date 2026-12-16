import { chromium } from "playwright"
import "dotenv/config"

const base = "http://localhost:5173"
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 2545, height: 1234 } })
try {
  await page.goto(`${base}/login`)
  await page.locator('[data-testid="email-input"]').fill(process.env.FIRST_SUPERUSER)
  await page
    .locator('[data-testid="password-input"]')
    .fill(process.env.FIRST_SUPERUSER_PASSWORD)
  await page.getByRole("button", { name: "ورود" }).click()
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20000 })
  await page.waitForLoadState("networkidle")

  for (const width of [2545, 1440, 360]) {
    await page.setViewportSize({ width, height: 1234 })
    await page.waitForTimeout(600)
    const metrics = await page.evaluate(() => {
      const main = document.querySelector("main")
      const outer = main?.querySelector(":scope > div")
      const cards = main?.querySelectorAll('[data-slot="card"]')
      const statsGrid = cards?.[0]?.parentElement
      const headings = Array.from(main?.querySelectorAll("h2") ?? [])
      const recentHeading = headings.find((h) => h.textContent?.includes("ساخته"))
      const recentWrap = recentHeading?.closest("div")
      const recentGrid = recentWrap?.nextElementSibling
      const hero = main?.querySelector("section")
      const heroText = hero?.querySelector(":scope > div")
      return {
        viewport: window.innerWidth,
        docScrollWidth: document.documentElement.scrollWidth,
        mainWidth: Math.round(main?.getBoundingClientRect().width ?? 0),
        contentWidth: Math.round(outer?.getBoundingClientRect().width ?? 0),
        outerColumns: outer ? getComputedStyle(outer).gridTemplateColumns : null,
        statsColumns: statsGrid ? getComputedStyle(statsGrid).gridTemplateColumns : null,
        recentTag: recentGrid?.tagName ?? null,
        recentColumns: recentGrid ? getComputedStyle(recentGrid).gridTemplateColumns : null,
        recentWidth: Math.round(recentGrid?.getBoundingClientRect().width ?? 0),
        heroWidth: Math.round(hero?.getBoundingClientRect().width ?? 0),
        heroTextWidth: Math.round(heroText?.getBoundingClientRect().width ?? 0),
        cardWidths: Array.from(cards ?? []).map((c) => Math.round(c.getBoundingClientRect().width)),
      }
    })
    console.log(width, JSON.stringify(metrics))
    await page.screenshot({ path: `.local/dash-${width}.png`, fullPage: true })
  }
} catch (error) {
  console.log("FAILED", error.message, page.url())
} finally {
  await browser.close()
}
