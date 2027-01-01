import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { BrandSignature } from "./BrandSignature"

const meta = preview.meta({
  component: BrandSignature,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
  args: {
    brandId: "sample",
    assetId: "sample",
    name: "زرگر",
    branding: {
      kit: { persian_font: "Arad", english_font: "Fraunces Variable" },
    },
  },
})
export const TextOnly = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText(/تنظیمات/))
    await userEvent.click(canvas.getByRole("textbox"))
    await userEvent.clear(canvas.getByRole("textbox"))
    await expect(canvas.getByRole("textbox")).toHaveValue("")
    await expect(canvas.getByRole("button", { name: /دانلود/ })).toBeDisabled()
  },
})
export const WithLogo = meta.story({
  args: {
    branding: { logoAssetId: "logo", kit: { persian_font: "Vazirmatn" } },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText(/تنظیمات/))
    await userEvent.click(canvas.getByRole("textbox"))
    await userEvent.clear(canvas.getByRole("textbox"))
    await expect(canvas.getByRole("textbox")).toHaveValue("")
    await expect(canvas.getByRole("button", { name: /دانلود/ })).toBeEnabled()
  },
})
export const Unconfigured = meta.story({
  args: { branding: {} },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/امضای بصری/)).toBeNull()
  },
})
