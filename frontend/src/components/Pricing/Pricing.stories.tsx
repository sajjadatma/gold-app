import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import { PreferencesForm } from "./Settings"

const meta = {
  component: PreferencesForm,
  title: "Pricing/Preferences",
  args: {
    initial: {
      purity: "750",
      fee_type: "percentage",
      fee: "10",
      tax: "10",
      profit: "7",
      deduction: "0",
      deduction_type: "fixed",
      purchases: { "750": "740" },
      minutes: 10,
    },
    saving: false,
    submit: fn(),
  },
} satisfies Meta<typeof PreferencesForm>
export default meta
type Story = StoryObj<typeof meta>
export const StoreDefaults: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText("ذخیره تنظیمات قیمت‌گذاری"))
    await expect(args.submit).toHaveBeenCalledWith(args.initial)
  },
}
export const InvalidMapping: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("افزودن مبنای خرید"))
    await expect(canvas.getByText("ذخیره تنظیمات قیمت‌گذاری")).toBeDisabled()
  },
}
