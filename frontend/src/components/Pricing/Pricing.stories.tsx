import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, fn } from "storybook/test"
import type { QuoteInput } from "@/client"
import { Result } from "./Result"
import { PreferencesForm } from "./Settings"
import { newItem } from "./values"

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

export const PendingCalculation: Story = {
  render: ({ initial }) => {
    const input: QuoteInput = {
      mode: "sell",
      rate: "15000000",
      buy: [],
      sell: [{ ...newItem(initial), gross: "3.25" }],
      minutes: 10,
    }
    return (
      <div dir="rtl">
        <Result input={input} status="در حال محاسبه…" />
      </div>
    )
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("کپی قیمت")).toBeDisabled()
    await expect(canvas.getByText("وزن کل")).not.toBeVisible()
    await userEvent.click(canvas.getByText("ریز محاسبات"))
    await expect(canvas.getByText("وزن کل")).toBeVisible()
  },
}
