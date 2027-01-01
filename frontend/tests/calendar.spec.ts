import { expect, test } from "@playwright/test"
import { tehranToday } from "../src/lib/tehranDate"

for (const [width, language] of [
  [375, "fa"],
  [1440, "en"],
  [1280, "fa"],
  [2512, "fa"],
  [320, "en"],
] as const) {
  test(`daily workspace ${language} ${width}`, async ({ page }, info) => {
    const fa = language === "fa"
    await page.setViewportSize({ width, height: 940 })
    await page.addInitScript(
      (theme) => localStorage.setItem("vite-ui-theme", theme),
      fa ? "dark" : "light",
    )
    const day = tehranToday()
    const entries = [
      {
        title: fa ? "انگشتر طلای نگین‌دار" : "Solitaire ring",
        day,
        id: "ring",
        kind: "story",
        planned_time: "13:00",
        product_id: "ring",
        original_id: "image",
      },
      {
        title: fa ? "معرفی مجموعه جدید" : "New collection",
        day,
        id: "collection",
        kind: "post",
        planned_time: "17:30",
        thumbnail_id: "asset",
        draft_id: "draft",
        ready: true,
      },
    ]
    const grid = {
      id: "grid",
      brand_id: "b",
      status: "completed",
      mode: "studio",
      aspect_ratio: "1:1",
      created_at: new Date().toISOString(),
      parameters_json: {
        smart_action: "start",
        smart_style: "luxury",
        session_id: "session",
        kind: "grid",
      },
      assets: [{ id: "sheet" }],
    }
    let selected: number | null = null
    let read = false
    let paid = 0
    let failWeek = false
    await page.route("**/api/v1/**", (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const path = url.pathname
      const json = (data: unknown) => route.fulfill({ json: data })
      if (path.endsWith("/users/me"))
        return json({
          id: "u",
          full_name: "Nika",
          email: "test@example.com",
          language,
          digits: fa ? "persian" : "latin",
          calendar: fa ? "jalali" : "gregorian",
          is_active: true,
        })
      if (path.endsWith("/brands"))
        return json({
          data: [
            {
              id: "b",
              name: fa ? "زرگر" : "Atelier",
              role: "owner",
              slug: "test",
            },
          ],
          count: 1,
        })
      if (path.endsWith("/inbox")) {
        if (request.method() === "PATCH") read = true
        return json({
          items: [
            {
              kind: "approved",
              key: "ok",
              draft_id: "draft",
              title: entries[1].title,
              at: new Date().toISOString(),
              read,
            },
            ...Array.from({ length: 20 }, (_, index) => ({
              kind: index % 2 ? "grid" : "completed",
              key: String(index),
              generation_id: String(index),
              at: new Date(Date.now() - index * 60000).toISOString(),
              read: read || index === 0,
            })),
          ],
          preferences: { generations: true, approvals: true, reminders: true },
        })
      }
      if (path.endsWith("/planner/backlog"))
        return json({ count: 0, entries: [] })
      if (path.endsWith("/planner/ring")) {
        if (request.method() === "PATCH") {
          const body = request.postDataJSON()
          expect(body.resume_generation_id).toBe(grid.id)
          selected = body.selected_cell
        }
        return json({
          ...entries[0],
          generation_id: grid.id,
          selected_cell: selected,
          version: selected === null ? 1 : 2,
        })
      }
      if (path.endsWith("/generations/grid")) return json(grid)
      if (path.endsWith("/generations") && request.method() === "GET") {
        if (url.searchParams.has("smart_session"))
          return json({ data: [grid], count: 1 })
        const photos = ["campaign", "details", "surfaces"].map((id) => ({
          ...grid,
          id,
          parameters_json: { kind: "final" },
          assets: [{ id }],
        }))
        return json({ data: [grid, ...photos], count: 4 })
      }
      if (path.endsWith("/planner")) {
        if (failWeek)
          return route.fulfill({ status: 503, json: { detail: "unavailable" } })
        if (request.method() === "POST") {
          const e = { ...request.postDataJSON(), id: "new" }
          entries.push(e)
          return json(e)
        }
        return json(
          entries.filter(
            (e) =>
              e.day >= url.searchParams.get("start")! &&
              e.day <= url.searchParams.get("end")!,
          ),
        )
      }
      if (path.endsWith("/download")) {
        const asset = path.match(
          /assets\/(campaign|details|surfaces)\/download$/,
        )
        return route.fulfill({
          path: asset
            ? `public/studio/${asset[1]}.webp`
            : path.includes("generations")
              ? "public/studio/details.webp"
              : "public/studio/campaign.webp",
        })
      }
      if (path.endsWith("/generations") && request.method() === "POST") paid++
      if (path.endsWith("/styles")) return json({ favorites: [] })
      if (path.endsWith("/pricing"))
        return json({ smart_preview: 10, smart_final: 6 })
      if (path.endsWith("/products"))
        return json({
          data: [
            {
              id: "ring",
              name: "Ring",
              category: "ring",
              status: "active",
              images: [{ id: "image", is_primary: true }],
            },
          ],
          count: 1,
        })
      return json({ data: [], count: 0 })
    })
    await page.route("https://images.unsplash.com/**", (route) => route.abort())
    await page.goto("/")
    await expect(
      page.getByRole("article").filter({ hasText: entries[0].title }),
    ).toBeVisible()
    await expect(page.locator("article img")).toHaveCount(2)
    await page.evaluate(() => document.fonts.ready)
    const hero = page.locator("[data-dashboard-hero]")
    const recent = page.locator("[data-dashboard-recent]")
    await expect(hero.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(hero.locator('a[href="/studio"]')).toBeVisible()
    await expect(hero.locator('a[href="/products/new"]')).toBeVisible()
    await expect(
      recent.locator('a[href^="/studio/generations/"] img'),
    ).toHaveCount(3)
    await expect(recent.locator('a[href$="/grid"]')).toHaveCount(0)
    await expect(recent.locator('a[href*="tab=content"]')).toHaveCount(2)
    await expect(page.locator("section button[aria-current=date]")).toHaveCount(
      0,
    )
    await expect(page.getByRole("progressbar")).toHaveAttribute("max", "2")
    const week = await page.locator("[data-day-plans]").boundingBox()
    expect(week!.width).toBeLessThan(1000)
    expect((await hero.boundingBox())!.y).toBeLessThan(week!.y)
    const brand = page.locator("header [data-slot=select-trigger]")
    await expect(brand).toBeVisible()
    expect((await brand.boundingBox())!.width).toBeGreaterThan(90)
    await page.screenshot({
      animations: "disabled",
      path: info.outputPath("home.png"),
      fullPage: true,
    })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    await page.goto("/planner")
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      fa ? "rtl" : "ltr",
    )
    await expect(page.getByRole("article")).toHaveCount(2)
    await expect(page.locator("article img")).toHaveCount(2)
    await expect(page.locator("section button[aria-pressed]")).toHaveCount(7)
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    const card = page.getByRole("article").first()
    const image = await card.locator("img").boundingBox()
    const action = await card.getByRole("button").last().boundingBox()
    expect(action!.y < image!.y + image!.height).toBe(width >= 1280)
    await page.screenshot({
      animations: "disabled",
      path: info.outputPath("day.png"),
    })
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true })
    await button(fa ? "اعلان‌ها" : "Notifications").click()
    const menu = page.getByRole("menu")
    await expect(menu).toBeVisible()
    await expect
      .poll(async () => {
        const box = await menu.boundingBox()
        return box && box.x >= 10 && box.x + box.width <= width - 10
      })
      .toBe(true)
    await page.screenshot({
      animations: "disabled",
      path: info.outputPath("inbox.png"),
    })
    const markAll = menu.getByText(fa ? "خواندن همه" : "Mark all as read")
    await markAll.hover()
    await expect(markAll).toBeFocused()
    await expect(markAll).not.toHaveCSS("outline-offset", "3px")
    await page.keyboard.press("ArrowDown")
    await expect(menu.getByRole("menuitemradio").first()).toBeFocused()
    await expect(menu.getByRole("menuitemradio").first()).toHaveCSS(
      "outline-offset",
      "-2px",
    )
    const unreadFilter = menu.getByRole("menuitemradio").last()
    await unreadFilter.hover()
    await expect(unreadFilter).toBeFocused()
    await expect(unreadFilter).toHaveCSS("box-shadow", "none")
    await menu.screenshot({
      path: info.outputPath("hover.png"),
      animations: "disabled",
    })
    await expect(menu.locator("time")).toHaveCount(21)
    await menu.getByText(fa ? "خوانده‌نشده" : "Unread").click()
    await expect(menu.locator("time")).toHaveCount(20)
    await page.getByText(fa ? "خواندن همه" : "Mark all as read").click()
    await expect.poll(() => read).toBeTruthy()
    await expect(menu.locator("time")).toHaveCount(0)
    await page.keyboard.press("Escape")
    await page.locator("section button[aria-pressed=false]").first().click()
    await expect(page.getByRole("article")).toHaveCount(0)
    await button(fa ? "امروز" : "Today").click()
    failWeek = true
    await button(fa ? "هفتهٔ بعد" : "Next week").click()
    await expect(
      page.getByText(fa ? /دریافت برنامه‌ها ممکن نشد/ : /Could not load plans/),
    ).toBeVisible()
    failWeek = false
    await page
      .getByText(fa ? /دریافت برنامه‌ها ممکن نشد/ : /Could not load plans/)
      .click()
    await expect(
      page.getByText(fa ? /دریافت برنامه‌ها ممکن نشد/ : /Could not load plans/),
    ).toHaveCount(0)
    await expect(page.getByRole("article")).toHaveCount(0)
    await button(fa ? "امروز" : "Today").click()
    await expect(page.getByRole("article")).toHaveCount(2)
    await button(fa ? "افزودن برنامه" : "Add entry").click()
    await page.locator("#planner-title").fill("Summer")
    await page.screenshot({
      animations: "disabled",
      path: info.outputPath("quick.png"),
    })
    await button(fa ? "ذخیره" : "Save").click()
    await expect(page.getByText("Summer")).toBeVisible()
    await expect(page.getByRole("progressbar")).toHaveAttribute("max", "3")
    await page
      .getByRole("article")
      .first()
      .getByRole("button", { name: fa ? "گزینه‌های برنامه" : "Plan actions" })
      .click()
    await page
      .getByRole("menuitem", {
        name: fa ? "ساخت پست از این استوری" : "Create post from story",
      })
      .click()
    await expect(button(fa ? "پست" : "Post")).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    await expect(page.locator("#planner-title")).toHaveValue(entries[0].title)
    await page.locator("#planner-title").fill("Independent post")
    await button(fa ? "ذخیره" : "Save").click()
    await expect(page.getByText("Independent post")).toBeVisible()
    expect(entries[3]).toMatchObject({
      product_id: "ring",
      kind: "post",
      planned_time: null,
    })
    expect(entries[0].kind).toBe("story")
    await page.getByRole("article").first().getByRole("button").last().click()
    await expect(page).toHaveURL(/plan=ring/)
    await page.reload()
    await page
      .getByRole("link", {
        name: fa ? "بازگشت به برنامه روز" : "Back to daily plan",
      })
      .click()
    await expect(page).toHaveURL(new RegExp(`day=${day}`))
    await page.goto("/studio/generations/grid?plan=ring")
    await button("پیشنهاد ۵").click()
    await expect.poll(() => selected).toBe(4)
    await page.evaluate(() => sessionStorage.clear())
    await page.reload()
    await expect(button("پیشنهاد ۵")).toHaveAttribute("aria-pressed", "true")
    expect(paid).toBe(0)
  })
}
