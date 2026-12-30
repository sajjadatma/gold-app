import { expect, fn } from "storybook/test"
import preview from "../../../.storybook/preview"
import { ScenePicker } from "./ScenePicker"

const meta = preview.meta({ component: ScenePicker })
const args = {
  scene: "black" as const,
  recommended: [
    "white",
    "black",
    "beige",
    "silk",
    "stone",
    "marble",
  ] as import("./scenes").Scene[],
  recent: [],
  preferences: { favorites: [], owner: true, default_scene: null },
  busy: false,
  error: false,
  change: fn(),
  select: fn(),
}
export const Choose = meta.story({
  args,
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ابریشم" }))
    await expect(args.select).toHaveBeenCalledWith("silk")
    await userEvent.click(
      canvas.getByRole("button", { name: "علاقه‌مندی ابریشم" }),
    )
    await expect(args.change).toHaveBeenCalledWith({
      scene: "silk",
      action: "favorite",
    })
    await userEvent.click(canvas.getByText("علاقه‌مندی‌ها"))
    await expect(canvas.getByText(/برای ذخیره/)).toBeVisible()
    await userEvent.click(canvas.getByText("مشاهدهٔ همه سبک‌ها"))
    await expect(canvas.getByText("روی مدل")).toBeVisible()
  },
})
export const Saved = meta.story({
  args: {
    ...args,
    preferences: { favorites: ["black"], default_scene: "black", owner: true },
    recent: ["black"],
  },
})
export const Saving = meta.story({ args: { ...args, busy: true } })
export const Unavailable = meta.story({
  args: { ...args, preferences: undefined, error: true },
})
