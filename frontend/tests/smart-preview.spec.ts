import { expect, test } from "@playwright/test"

for (const width of [375, 1440]) {
  test("smart preview " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 })
    const jobs: Record<string, any> = {}
    const calls: string[] = []
    let pending = true
    let queued = false
    let measured = false
    let uploads = 0
    let originalMissing = false
    const sheet =
      '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">' +
      Array.from(
        { length: 9 },
        (_, i) =>
          '<g transform="translate(' +
          (i % 3) * 300 +
          " " +
          Math.floor(i / 3) * 300 +
          ')"><rect width="300" height="300" fill="hsl(' +
          i * 40 +
          ',35%,60%)"/><text x="140" y="160" font-size="60">' +
          i +
          "</text></g>",
      ).join("") +
      "</svg>"
    await page.route("**/api/v1/**", async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const path = url.pathname
      const json = (data: unknown) => route.fulfill({ json: data })
      if (path.endsWith("/users/me"))
        return json({
          id: "u",
          email: "user@example.com",
          language: "fa",
          digits: "persian",
          calendar: "jalali",
          is_active: true,
        })
      if (path.endsWith("/brands"))
        return json({
          data: [{ id: "brand", slug: "test", name: "زرگر", role: "owner" }],
          count: 1,
        })
      if (path.endsWith("/images") && req.method() === "POST")
        return json({ id: ["source", "first-view", "side"][uploads++] })
      if (path.endsWith("/products"))
        return json({
          data: [
            {
              id: "ring",
              name: "انگشتر",
              status: "active",
              category: "ring",
              images: [{ id: "one", is_primary: true }, { id: "source" }],
            },
          ],
          count: 1,
        })
      if (width === 1440) {
        const kit = {
          primary: "#852437",
          secondary: "#c09c79",
          background: "#fff8ed",
          logo_id: "sign",
          persian_font: "Arad",
          english_font: "Fraunces Variable",
        }
        if (path.endsWith("/profile/current") || path.endsWith("/profile"))
          return json({ status: "active", profile_json: { kit } })
        if (path.endsWith("/kit")) return json(kit)
        if (path.endsWith("/sign/preview"))
          return route.fulfill({ path: "tests/fixtures/brand-logo.png" })
        if (path.endsWith("/final/download"))
          return route.fulfill({ path: "tests/fixtures/brand-hero.png" })
      }
      if (path.endsWith("/pricing"))
        return json({ smart_preview: 10, smart_final: 6, "1K": 6 })
      if (path.endsWith("/styles")) return json({ favorites: [] })
      if (originalMissing && path.endsWith("/images/source/download")) {
        return route.fulfill({ status: 404 })
      }
      if (path.endsWith("/download") || path.includes("/images/"))
        return route.fulfill({ contentType: "image/svg+xml", body: sheet })
      if (path.endsWith("/generations") && req.method() === "POST") {
        const { smart, quoted_units } = req.postDataJSON()
        const editing = smart.action === "edit"
        expect(quoted_units).toBe(
          editing
            ? smart.adjustments
              ? 0
              : 6
            : smart.action === "final"
              ? 6
              : 10,
        )
        if (editing) {
          expect(smart.cell).toBe(8)
          expect(smart.edit_from).toBe(smart.adjustments ? "batch3" : "batch4")
          if (smart.adjustments) expect(smart.adjustments.brightness).toBe(50)
          else expect(req.postDataJSON().edit_instruction).toContain("مشکی")
        }
        if (smart.action === "start") {
          expect(smart.output_width).toBe(1080)
          expect(smart.output_height).toBe(width === 375 ? 1920 : 1350)
          expect(req.postDataJSON().additional_image_ids).toEqual(
            width === 375 ? ["side"] : ["one"],
          )
          expect(req.postDataJSON().source_image_id).toBe("source")
          expect(req.postDataJSON().product_id).toBe(
            width === 375 ? undefined : "ring",
          )
        }
        if (["similar", "final"].includes(smart.action))
          expect(smart.cell).toBe(8)
        const id = "batch" + calls.length
        const final = smart.action === "final"
        calls.push(smart.action)
        jobs[id] = {
          id,
          brand_id: "brand",
          provider: "kie",
          brand_profile_id: width === 1440 ? "current" : null,
          status: final ? "failed" : "completed",
          mode: "studio",
          aspect_ratio: "1:1",
          created_at: new Date().toISOString(),
          parameters_json: {
            ...smart,
            smart_action: smart.action,
            smart_style: "luxury",
            session_id: "session",
            source_image_id: "source",
            credits: quoted_units,
            kind: final || editing ? "final" : "grid",
            review_required: final || editing,
            additional_image_ids: ["side"],
          },
          assets: final
            ? []
            : [
                {
                  id: "sheet" + id,
                  integrity_findings_json: {
                    fidelity: {
                      expert_available: id !== "batch0",
                      cells: Array.from({ length: 9 }, (_, i) => ({
                        status:
                          i === 2
                            ? "suspect"
                            : i === 3
                              ? "inconclusive"
                              : "similar",
                        view: i % 2,
                        expert: {
                          score: 99,
                          decision:
                            i === 2 ? "reject" : i === 4 ? "review" : "accept",
                          changed: i === 2 ? ["stones"] : [],
                        },
                      })),
                    },
                  },
                },
              ],
        }
        return json(jobs[id])
      }
      if (path.endsWith("/generations"))
        return json({ data: Object.values(jobs).reverse() })
      const [, id, action] =
        path.split("/generations/")[1]?.match(/^(batch\d+)\/?(.*)$/) ?? []
      if (id) {
        const job = jobs[id]
        if (pending && id === "batch0")
          return json({
            ...job,
            status: queued ? "queued" : "processing",
            provider: "kie",
            parameters_json: {
              ...job.parameters_json,
              progress: queued ? 0 : measured ? 63 : undefined,
              stage: queued ? "queued" : "generating",
              attempt_at: job.created_at,
            },
            assets: [],
          })
        if (action === "review") {
          expect(url.searchParams.get("action")).not.toBe("confirm")
          expect(job.parameters_json.reviewed_asset_id).toBeUndefined()
          if (url.searchParams.get("action") === "recheck") {
            job.assets[0].integrity_findings_json.fidelity.expert_available = true
          } else job.parameters_json.saved = true
        }
        if (action === "retry") {
          job.status = "completed"
          job.assets = [
            {
              id: "final",
              integrity_findings_json: {
                fidelity: {
                  expert: { score: 96, decision: "review", changed: [] },
                },
              },
            },
          ]
        }
        return json(job)
      }
      return json({ data: [], count: 0 })
    })
    if (width === 375) {
      await page.goto("/studio")
      await page
        .locator("input[type=file]")
        .first()
        .setInputFiles([
          "tests/fixtures/brand-hero.png",
          "tests/fixtures/brand-logo.png",
        ])
      await page.waitForURL("**/studio?source=source")
    } else {
      await page.goto("/studio?product=ring")
      await page.getByRole("button", { name: "عکس ۲", exact: true }).click()
      await page.waitForURL(/source=source/)
    }
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true })
    if (width === 375) {
      await expect(button("نمای کمکی ۱")).toHaveAttribute(
        "aria-pressed",
        "true",
      )
      await button("عکس ۲").click()
      await page.waitForURL(/source=first-view/)
      await button("عکس ۲").click()
      await page.waitForURL(/source=source/)
      await button("نمای کمکی ۱").click()
      await expect(page.getByText("۱ از ۵ عکس")).toBeVisible()
      await page
        .getByLabel("افزودن نمای کمکی")
        .setInputFiles("tests/fixtures/brand-logo.png")
    }
    const view = button("نمای کمکی ۱")
    await expect(view).toHaveAttribute("aria-pressed", "true")
    if (width === 1440) {
      await view.click()
      await expect(view).toHaveAttribute("aria-pressed", "false")
      await view.click()
    }
    await page.getByText("راهنمای زاویه‌ها").click()
    await expect(page.getByText("سه‌رخ ۴۵°")).toBeVisible()
    await expect(page.getByText("۲ از ۵ عکس")).toBeVisible()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await page.screenshot({
      path: info.outputPath("angles.png"),
      fullPage: true,
    })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    await page.getByText("راهنمای زاویه‌ها").click()
    await expect(page.locator('img[src*="/studio/styles/"]')).toHaveCount(9)
    await page
      .locator("fieldset label")
      .filter({ hasText: width === 375 ? "استوری" : "پست" })
      .click()
    await button("لوکس").click()
    await page.screenshot({ path: info.outputPath("start.png") })
    await button("ساخت ۹ پیشنهاد · ۱۰ زر").click()
    await expect(page.getByText(/در حال آماده‌سازی ۹/)).toBeVisible()
    await expect(page.locator(".generating-bar")).toBeVisible()
    await expect(page.getByRole("progressbar")).not.toHaveAttribute(
      "aria-valuenow",
    )
    await page.screenshot({ path: info.outputPath("unmeasured.png") })
    measured = true
    await expect(page.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "63",
    )
    await expect(button("لغو تولید")).toHaveCount(0)
    await page.waitForFunction(
      () =>
        !document
          .getAnimations()
          .some(
            (a) =>
              a.playState === "running" &&
              a.effect?.getTiming().iterations === 1,
          ),
    )
    await page.screenshot({ path: info.outputPath("waiting.png") })
    await page.getByRole("link", { name: "بازگشت به استودیو" }).click()
    await expect(
      page.getByRole("link", { name: "پیگیری تولید تصویر" }),
    ).toBeVisible()
    pending = false
    await expect(page.getByText("نتیجهٔ تولید تصویر آماده است")).toBeVisible({
      timeout: 7000,
    })
    await button("مشاهده").click()
    await page.waitForURL("**/batch0")
    await page.reload()
    const zoom = async (title: string, index?: number) => {
      await button("پیش‌نمایش تصویر · " + title).click()
      const dialog = page.getByRole("dialog")
      await expect(dialog).toBeVisible()
      if (index !== undefined) {
        const tile = dialog.getByRole("img")
        await expect(tile).toHaveCSS(
          "background-position",
          (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%",
        )
        const box = await tile.evaluate((el) => [
          el.clientWidth,
          el.clientHeight,
        ])
        expect(box[0]).toBeGreaterThan(0)
        expect(box[0]).toBe(box[1])
      }
      await button("بزرگ‌تر").click()
      await expect(dialog).toContainText("۱۵۰%")
      const viewport = dialog.locator('[data-enlarged="true"]')
      await expect
        .poll(() => viewport.evaluate((el) => el.scrollWidth / el.clientWidth))
        .toBeCloseTo(1.5, 1)
      if (index === 2) {
        const initial = await viewport.evaluate((el) => el.scrollLeft)
        await viewport.hover()
        await page.mouse.down()
        const box = await viewport.boundingBox()
        if (box)
          await page.mouse.move(
            box.x + box.width / 2 - 35,
            box.y + box.height / 2,
            { steps: 4 },
          )
        await page.mouse.up()
        expect(await viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(
          initial,
        )
      }
      await button("نمایش کامل عکس").click()
      await expect(dialog).toContainText("۱۰۰%")
      if (title === "پیشنهاد ۳")
        await page.screenshot({ path: info.outputPath("zoom.png") })
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
    }
    await button("پیشنهاد ۱").click()
    await expect(button("ساخت عکس نهایی · ۶ زر")).toBeEnabled()
    await button("بررسی دوبارهٔ ۹ پیشنهاد").click()
    await expect(button("بررسی دوبارهٔ ۹ پیشنهاد")).toHaveCount(0)
    expect(calls).toEqual(["start"])
    for (let i = 0; i < 9; i++) {
      const cell = button("پیشنهاد " + (i + 1).toLocaleString("fa-IR"))
      await cell.click()
      await expect(cell).toHaveAttribute("aria-pressed", "true")
      await expect(page.getByRole("img", { name: "عکس مرجع" })).toBeVisible()
      await zoom("پیشنهاد " + (i + 1).toLocaleString("fa-IR"), i)
      if (i === 2) {
        await zoom("عکس مرجع")
        await expect(cell).toHaveAttribute("aria-pressed", "true")
        await expect(page.getByText(/اختلاف در سنگ‌ها/)).toBeVisible()
        await expect(
          page.getByText(/احتمال تغییر محصول وجود دارد/),
        ).toBeVisible()
        await expect(button("ساخت عکس نهایی · ۶ زر")).toBeDisabled()
        await expect(button("مشابه این بساز · ۱۰ زر")).toBeDisabled()
      }
      if (i === 4) {
        await expect(
          page.getByText(/مطابقت این پیشنهاد با محصول تأیید نشد/),
        ).toBeVisible()
        await expect(button("ساخت عکس نهایی · ۶ زر")).toBeEnabled()
        await expect(button("مشابه این بساز · ۱۰ زر")).toBeEnabled()
      }
      if (i === 3) await expect(page.getByText(/شواهد کافی/)).toBeVisible()
      await expect(cell).toHaveCSS(
        "background-position",
        (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%",
      )
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    await page.screenshot({ path: info.outputPath("grid.png"), fullPage: true })
    await button("مشابه این بساز · ۱۰ زر").click()
    await page.waitForURL("**/batch1")
    await button("پیشنهادهای بیشتر · ۱۰ زر").click()
    await page.waitForURL("**/batch2")
    await page
      .getByRole("navigation", { name: "دسته‌های پیشنهاد" })
      .getByText("۱", { exact: true })
      .click()
    await button("ساخت عکس نهایی · ۶ زر").click()
    await button("تلاش دوباره · ۶ زر").click()
    await expect(
      page.getByText(/امتیاز مدل|از ۱۰۰|ساخت نسخه دیگر/),
    ).toHaveCount(0)
    await button("مقایسه با عکس اصلی").click()
    const slider = page.getByRole("slider", { name: "مرز مقایسه" })
    await slider.press("End")
    const divider = page.getByRole("dialog").locator("span.absolute.inset-y-0")
    await expect(divider).toBeVisible()
    for (const key of ["Home", "End"]) {
      await slider.press(key)
      expect(
        await divider.evaluate((el) => {
          const frame = el.parentElement!.getBoundingClientRect()
          const bar = el.getBoundingClientRect()
          return (
            frame.width > 100 &&
            Math.abs(frame.width - frame.height) < 1 &&
            bar.left >= frame.left - 0.5 &&
            bar.right <= frame.right + 0.5
          )
        }),
      ).toBeTruthy()
    }
    await page.keyboard.press("Escape")
    await expect(button("ذخیره در کتابخانه")).toBeEnabled()
    await expect(button("دانلود عکس")).toBeEnabled()
    await expect(page.getByText(/پیش از انتشار، جزئیات طلا/)).toBeVisible()
    await button("ذخیره در کتابخانه").click()
    await expect(button("در کتابخانه ذخیره شد")).toBeDisabled()
    if (width === 1440) {
      await page.getByRole("button", { name: /امضای بصری برند/ }).click()
      const signature = page.getByLabel("نوشته روی عکس")
      await expect(signature).toHaveValue("زرگر")
      await signature.fill("Zargar")
      await expect(signature).toHaveCSS("font-family", /Fraunces/)
      await signature.fill("زرگر")
      await expect(signature).toHaveCSS("font-family", /Arad/)
      const signed = page.waitForEvent("download")
      await button("دانلود با لوگو و امضا").click()
      expect((await signed).suggestedFilename()).toBe(
        "zarnegar-branded-final.png",
      )
    } else await expect(page.getByText(/امضای بصری برند/)).toHaveCount(0)
    const download = page.waitForEvent("download")
    await button("دانلود عکس").click()
    expect((await download).suggestedFilename()).toContain("zarnegar")
    originalMissing = true
    await button("مقایسه با عکس اصلی").click()
    await expect(page.getByRole("dialog").getByText("—")).toBeVisible()
    await expect(button("نمای کمکی 1")).toBeEnabled()
    await expect(button("تأیید مطابقت محصول")).toHaveCount(0)
    await page.keyboard.press("Escape")
    originalMissing = false
    await button("مقایسه با عکس اصلی").click()
    await button("نمای کمکی 1").click()
    await expect(button("نمای کمکی 1")).toHaveAttribute("aria-pressed", "true")
    await expect(page.getByRole("dialog").getByRole("checkbox")).toHaveCount(0)
    await expect(button("تأیید مطابقت محصول")).toHaveCount(0)
    await expect(page.getByText("تولید دوباره شروع شد")).toHaveCount(0)
    await page.screenshot({
      path: info.outputPath("review.png"),
      animations: "disabled",
    })
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await page.getByText("بازگشت به پیشنهادها").click()
    await expect(button("پیشنهاد ۹")).toHaveAttribute("aria-pressed", "true")
    await page.getByRole("link", { name: "مشاهده عکس نهایی" }).click()
    await page.waitForURL("**/batch3")
    await expect(page.getByRole("img", { name: "عکس نهایی" })).toBeVisible()
    await zoom("عکس نهایی")
    await page.screenshot({
      path: info.outputPath("result.png"),
      animations: "disabled",
      fullPage: true,
    })
    await button("ویرایش عکس").click()
    await page.getByRole("slider", { name: "روشنایی" }).press("End")
    await button("نمایش قبل").click()
    await button("نمایش ویرایش").click()
    await page.getByRole("button", { name: /استوری.*9:16/ }).click()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    await page.screenshot({
      path: info.outputPath("manual.png"),
      animations: "disabled",
      fullPage: true,
    })
    await button("ذخیره نسخه جدید · رایگان").click()
    await page.waitForURL("**/batch4")
    await expect(button("دانلود عکس")).toBeEnabled()
    await expect(button("ذخیره در کتابخانه")).toBeEnabled()
    await expect(page.getByText(/پیش از انتشار، جزئیات طلا/)).toBeVisible()
    await button("ویرایش عکس").click()
    await button("هوشمند").click()
    await button("لباس مدل را مشکی کن").click()
    await page.screenshot({
      path: info.outputPath("ai.png"),
      animations: "disabled",
      fullPage: true,
    })
    await button("ویرایش هوشمند · ۶ زر").click()
    await page.waitForURL("**/batch5")
    await button("نمایش قبل").click()
    await button("نمایش بعد").click()
    await page.getByRole("link", { name: "نسخه اول" }).click()
    await page.waitForURL("**/batch3")
    await expect(button("در کتابخانه ذخیره شد")).toBeDisabled()
    pending = true
    queued = true
    jobs.batch0.created_at = new Date().toISOString()
    await page.goto("/studio/generations/batch0")
    await expect(page.getByText("در صف تولید")).toBeVisible()
    await expect(page.getByText(/تا شروع تولید/)).toHaveCount(0)
    await expect(page.getByRole("progressbar")).not.toHaveAttribute(
      "aria-valuenow",
    )
    await page.screenshot({ path: info.outputPath("queued.png") })
    await expect(button("لغو تولید")).toHaveCount(0)
    expect(calls).toEqual(["start", "similar", "more", "final", "edit", "edit"])
  })
}
