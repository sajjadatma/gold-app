import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, waitFor } from "storybook/test"

import {
  emptyProductForm,
  ProductFormFields,
  type ProductFormValues,
} from "./ProductForm"

function Example({ initial = {} }: { initial?: Partial<ProductFormValues> }) {
  const [data, setData] = useState<ProductFormValues>({
    ...emptyProductForm,
    ...initial,
  })
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <ProductFormFields
        values={data}
        onChange={(patch) => setData({ ...data, ...patch })}
      />
    </div>
  )
}

const meta = {
  component: Example,
  title: "Products/ProductFormFields",
} satisfies Meta<typeof Example>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Example
      initial={{ name: "انگشتر طلای زرد با نگین زمرد طبیعی و برلیان" }}
    />
  ),
}

export const Empty: Story = {
  render: () => <Example />,
}

export const Invalid: Story = {
  render: () => (
    <ProductFormFields
      values={emptyProductForm}
      nameError="نام محصول الزامی است"
      onChange={() => {}}
    />
  ),
}

export const PricingFilled: Story = {
  render: () => (
    <Example
      initial={{
        weight_grams: "۳٫۱۲۵",
        price_amount: "1250000",
        manufacturing_fee_amount: "200000",
        tax_amount: "9",
      }}
    />
  ),
}

export const LongValues: Story = {
  render: () => (
    <Example
      initial={{
        name: "گردنبند طلای هجده عیار با آویز قلب و زنجیر حلقه‌ای ظریف مناسب استفاده روزمره با ضمانت مادام‌العمر اصالت جواهر",
        sku: "ZN-RING-SOL-18K-5412-EMERALD-2026",
        description:
          "توضیحات طولانی محصول: این گردنبند با دست ساخته شده و سنگ‌های آن به‌صورت دستی نشانده شده‌اند؛ مناسب هدیه برای مناسبت‌های خاص با بسته‌بندی مخصوص جواهرات و نگهداری در جعبه جدا.",
      }}
    />
  ),
}

export const MoreDetailsToggle: Story = {
  render: () => <Example />,
  play: async ({ canvas, userEvent }) => {
    // Collapsed by default; toggling reveals the optional detail fields.
    await expect(canvas.getByLabelText(/SKU|کد کالا/)).not.toBeVisible()
    const toggle = canvas.getByText(/More details|جزئیات بیشتر/)
    await expect(toggle.querySelector("svg")).toBeNull()
    await userEvent.click(toggle)
    const sku = canvas.getByLabelText(/SKU|کد کالا/)
    await waitFor(() => expect(sku).toBeVisible())
    await Promise.all(
      toggle.parentElement
        ?.getAnimations({ subtree: true })
        .map((animation) => animation.finished) ?? [],
    )
    await userEvent.type(sku, "ZN-42")
    await userEvent.click(toggle)
    await waitFor(() =>
      expect(toggle.parentElement).not.toHaveAttribute("open"),
    )
    await userEvent.click(toggle)
    await waitFor(() => expect(toggle.parentElement).toHaveAttribute("open"))
    await waitFor(() => expect(sku).toBeVisible())
    await expect(sku).toHaveValue("ZN-42")
  },
}

export const QuickPurity: Story = {
  args: { initial: { weight_grams: "3.25", metal_purity: "18K" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByDisplayValue("18K")).toBeVisible()
  },
}
