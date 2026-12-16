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
  const measure = async (path) => {
    await page.goto(`${base}${path}`)
    await page.waitForLoadState("networkidle")
    return page.evaluate(() => {
      const main = document.querySelector("main")
      const wrapper = main?.querySelector(":scope > div")
      return {
        width: Math.round(wrapper?.getBoundingClientRect().width ?? 0),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }
    })
  }
  console.log("dashboard", JSON.stringify(await measure("/")))
  console.log("products", JSON.stringify(await measure("/products")))
  console.log("content", JSON.stringify(await measure("/content")))
} catch (error) {
  console.log("FAILED", error.message, page.url())
} finally {
  await browser.close()
}
