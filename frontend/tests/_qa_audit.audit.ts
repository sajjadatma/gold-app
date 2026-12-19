import { mkdirSync, writeFileSync } from "node:fs"
import { expect, type Page, test } from "@playwright/test"

const BID = "ee7fbdea-ab95-498f-af00-6744daf3afe7"
const PRODUCT = "48365922-e87d-48fc-870f-cdbaff345e91"
const PRODUCT_LONG = "9df11909-8e06-4051-8b73-3ef6e0d69905"
const DRAFT_APPROVED = "47850d2c-4e85-43e4-8839-6ee6cfad64df"
const DRAFT_NEW = "438f17ff-cf6e-41ae-bfab-1a7af4064603"
const GEN = "7aba54fc-b430-4947-a91c-5948256afc19"
const MODEL = "4a54a7de-bfdc-4201-a880-e37fb98b4f9a"
const IMPORT_BIG = "05870ee5-1869-4901-802e-08b60cd82cba"
const OUT = "/Users/sajad/Documents/Tasks/Projects/gold/.local/qa-audit"

const routes: [string, string][] = [
  ["dashboard", "/"],
  ["products", "/products"],
  ["product-detail", `/products/${PRODUCT}`],
  ["product-long", `/products/${PRODUCT_LONG}`],
  ["product-new", "/products/new"],
  ["studio", "/studio"],
  ["generation", `/studio/generations/${GEN}`],
  ["content", "/content"],
  ["draft-approved", `/content/${DRAFT_APPROVED}`],
  ["draft-new", `/content/${DRAFT_NEW}`],
  ["planner", "/planner"],
  ["brand", "/brand"],
  ["brand-profile", "/brand/profile"],
  ["brand-import", "/brand/import"],
  ["import-detail", `/brand/imports/${IMPORT_BIG}`],
  ["brand-assets", "/brand/assets"],
  ["models", "/models"],
  ["model-detail", `/models/${MODEL}`],
  ["models-new", "/models/new"],
  ["credits", "/credits"],
  ["team", "/team"],
  ["settings", "/settings"],
  ["admin", "/admin"],
  ["items", "/items"],
]

async function measure(page: Page, name: string, path: string, width: number) {
  await page.setViewportSize({ width, height: 1000 })
  await page.goto(path)
  await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {})
  await page.waitForTimeout(700)
  const base = await page.evaluate(() => {
    const vw = window.innerWidth
    const main = document.querySelector("main")
    const wrapper = main?.firstElementChild as HTMLElement | null
    const clippedByAncestor = (el: Element) => {
      let p = el.parentElement
      while (p && p !== document.documentElement) {
        const s = getComputedStyle(p)
        if (
          s.overflowX === "hidden" ||
          s.overflowX === "clip" ||
          s.overflowX === "auto" ||
          s.overflowX === "scroll"
        )
          return true
        p = p.parentElement
      }
      return false
    }
    const clipped: string[] = []
    const unclipped: string[] = []
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const h = el as HTMLElement
      const r = h.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const s = getComputedStyle(h)
      if (s.position === "fixed" || s.visibility === "hidden") continue
      if (r.right > vw + 1 || r.left < -1) {
        const tag = h.tagName.toLowerCase()
        const txt = (h.textContent || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 50)
        const label = `${tag}.${String(h.className || "").slice(0, 36)} L${Math.round(r.left)} R${Math.round(r.right)} W${Math.round(r.width)} "${txt}"`
        if (clippedByAncestor(h)) clipped.push(label)
        else unclipped.push(label)
      }
    }
    return {
      contentWidth: wrapper
        ? Math.round(wrapper.getBoundingClientRect().width)
        : -1,
      viewport: vw,
      docWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      unclipped: unclipped.slice(0, 6),
      clippedCount: clipped.length,
      dir: document.documentElement.dir,
      lang: document.documentElement.lang,
      h1: main?.querySelector("h1")?.textContent?.trim() ?? "",
    }
  })
  // page-specific probes
  const probe = await page.evaluate((n) => {
    const out: Record<string, unknown> = {}
    const r = (el: Element | null | undefined) => {
      if (!el) return null
      const b = el.getBoundingClientRect()
      return {
        x: Math.round(b.x),
        y: Math.round(b.y),
        w: Math.round(b.width),
        h: Math.round(b.height),
        r: Math.round(b.right),
      }
    }
    const main = document.querySelector("main")
    if (n === "dashboard") {
      const cols = main?.querySelectorAll(":scope > div > div > div")
      const stats = Array.from(
        main?.querySelectorAll("[data-slot=card]") ?? [],
      ).map((c) => r(c))
      const hero = main?.querySelector("section")
      const heroInner =
        hero?.querySelector("div.max-w-\\[65ch\\]") ??
        hero?.querySelector("div")
      out.cards = stats
      out.grid = Array.from(cols ?? [])
        .slice(0, 4)
        .map((c) => {
          const b = c.getBoundingClientRect()
          return {
            x: Math.round(b.x),
            y: Math.round(b.y),
            w: Math.round(b.width),
            h: Math.round(b.height),
          }
        })
      out.heroInner = r(heroInner)
      out.recentLinks =
        main?.querySelectorAll("div.grid.min-w-0.grid-cols-2 > a").length ?? 0
    }
    if (
      n === "products" ||
      n === "models" ||
      n === "content" ||
      n === "brand-assets" ||
      n === "import-detail"
    ) {
      const anchors = Array.from(
        main?.querySelectorAll("a[href]") ?? [],
      ).filter((a) => {
        const b = a.getBoundingClientRect()
        return b.width > 120 && b.height > 80
      })
      const tops = new Map<number, number>()
      const xs = new Set<number>()
      for (const a of anchors) {
        const b = a.getBoundingClientRect()
        xs.add(Math.round(b.x))
        tops.set(Math.round(b.y), (tops.get(Math.round(b.y)) ?? 0) + 1)
      }
      out.cardsInGrid = anchors.length
      out.columnXs = Array.from(xs).sort((a, b) => a - b)
      out.cardSample = r(anchors[0])
      const grid = anchors[0]?.closest(".grid") as HTMLElement | null
      const widest = Array.from(anchors).reduce(
        (m, a) => Math.max(m, a.getBoundingClientRect().width),
        0,
      )
      const h2s = Array.from(main?.querySelectorAll("article h2") ?? []).map(
        (h) => ({
          sw: h.scrollWidth,
          cw: h.clientWidth,
          text: (h.textContent || "").slice(0, 30),
        }),
      )
      out.gridBox = r(grid)
      out.gridOverflowX = grid ? getComputedStyle(grid).overflowX : null
      out.widestCard = Math.round(widest)
      out.longestH2 = h2s.sort((a, b) => b.sw - a.sw)[0]
      // text clipped inside cards without ellipsis/truncate
      const over = Array.from(main?.querySelectorAll("p,h3,span") ?? []).filter(
        (el) => {
          const h = el as HTMLElement
          return (
            h.scrollWidth > h.clientWidth + 2 &&
            getComputedStyle(h).textOverflow !== "ellipsis" &&
            getComputedStyle(h).overflowX === "visible"
          )
        },
      ).length
      out.textOverflowCount = over
    }
    if (n === "planner") {
      const inputs = Array.from(main?.querySelectorAll("input") ?? [])
      out.inputs = inputs.map((i) => ({ type: i.type, ...r(i) }))
      out.buttons = Array.from(main?.querySelectorAll("button") ?? [])
        .slice(0, 8)
        .map((b) => ({
          text: (b.textContent || "").trim().slice(0, 20),
          ...r(b),
        }))
      out.entries = Array.from(main?.querySelectorAll("li")).length
    }
    if (n === "team") {
      out.rows = Array.from(main?.querySelectorAll("li") ?? []).map((li) =>
        r(li),
      )
      out.selects = Array.from(
        main?.querySelectorAll("[role=combobox]") ?? [],
      ).map((s) => ({ label: s.getAttribute("aria-label"), ...r(s) }))
      out.removeButtons = Array.from(
        main?.querySelectorAll("li button") ?? [],
      ).map((b) => ({ label: b.getAttribute("aria-label"), ...r(b) }))
    }
    if (
      n === "generation" ||
      n === "draft-approved" ||
      n === "draft-new" ||
      n === "model-detail" ||
      n === "product-detail" ||
      n === "product-long"
    ) {
      out.imgs = Array.from(main?.querySelectorAll("img") ?? []).map((i) => ({
        alt: i.alt.slice(0, 30),
        ...r(i),
        natural: `${i.naturalWidth}x${i.naturalHeight}`,
      }))
      out.cards = Array.from(
        main?.querySelectorAll("[data-slot=card]") ?? [],
      ).map((c) => r(c))
      out.svgs = main?.querySelectorAll("svg").length ?? 0
    }
    return out
  }, name)
  return { name, path, ...base, probe }
}

test("qa fullwidth audit with populated data", async ({ page }) => {
  test.setTimeout(420_000)
  await page.addInitScript(
    ([bid]) => {
      localStorage.setItem("selected_brand_id", bid)
      localStorage.setItem("app_language", "fa")
    },
    [BID],
  )
  await page.goto("/")
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${OUT}/dashboard-2545.png` })
  await page.setViewportSize({ width: 360, height: 1000 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/dashboard-360.png` })

  const results: any[] = []
  const shots: Record<string, boolean> = {}
  for (const width of [2545, 1920, 1440, 360]) {
    mkdirSync(OUT, { recursive: true })
    for (const [name, path] of routes) {
      const m = await measure(page, name, path, width)
      results.push(m)
      const shotKey = `${name}-${width}`
      if (
        (width === 360 &&
          [
            "team",
            "planner",
            "product-detail",
            "product-long",
            "draft-approved",
            "generation",
            "model-detail",
            "import-detail",
            "products",
            "content",
            "admin",
            "dashboard",
          ].includes(name)) ||
        (width === 2545 &&
          [
            "dashboard",
            "products",
            "models",
            "content",
            "team",
            "planner",
            "draft-approved",
            "generation",
            "product-detail",
            "import-detail",
            "model-detail",
            "brand-assets",
            "admin",
          ].includes(name))
      ) {
        await page.setViewportSize({
          width,
          height: width === 360 ? 1000 : 1300,
        })
        await page.waitForTimeout(400)
        await page.screenshot({ path: `${OUT}/${shotKey}.png` })
        shots[shotKey] = true
      }
    }
  }
  writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1))
  console.log("SHOTS", Object.keys(shots).length)

  // team interaction at 360
  await page.setViewportSize({ width: 360, height: 1000 })
  await page.goto("/team")
  await page.waitForTimeout(1200)
  const combo = page.locator("main li [role=combobox]").first()
  const comboBox = await combo.boundingBox()
  await combo.click()
  await page.waitForTimeout(300)
  const listboxVisible = await page
    .locator("[role=listbox]")
    .isVisible()
    .catch(() => false)
  await page.screenshot({ path: `${OUT}/team-360-open.png` })
  await page.keyboard.press("Escape")
  await page.waitForTimeout(200)
  const removeBtn = page.locator("main li button").first()
  const removeBox = await removeBtn.boundingBox()
  const hit = await page.evaluate(() => {
    const btns = document.querySelectorAll("main li button")
    const last = btns[btns.length - 1] as HTMLElement
    const b = last.getBoundingClientRect()
    const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
    return last.contains(el)
  })
  const teamInteraction = {
    comboBox,
    listboxVisible,
    removeBox,
    removeHitTarget: hit,
    hScroll: await page.evaluate(() => document.documentElement.scrollWidth),
  }
  writeFileSync(
    `${OUT}/team-interaction.json`,
    JSON.stringify(teamInteraction, null, 1),
  )
  expect(comboBox).not.toBeNull()
})
