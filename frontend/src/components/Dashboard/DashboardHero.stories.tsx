import { expect } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { DashboardHero } from "./DashboardHero"

const meta = preview.meta({
  component: DashboardHero,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
  args: {
    title: "سلام، نگار",
    brandName: "زرگر",
    productCount: 14,
    children: (
      <img
        alt=""
        src="/assets/images/zarnegar-hero.jpg"
        className="size-full object-cover"
      />
    ),
  },
})
export const ReturningBrand = meta.story({
  globals: { language: "fa", theme: "dark" },
  play: async ({ canvas, userEvent }) => {
    const catalog = canvas.getByRole("link", { name: /زرگر/ })
    await expect(catalog).toHaveAttribute("href", "/products")
    await userEvent.tab()
    await expect(catalog).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole("link", { name: "تولید تصویر" }),
    ).toHaveFocus()
  },
})
export const SmallScreen = meta.story({
  globals: { language: "en", theme: "light" },
  args: {
    title: "Hi, Julian",
    productCount: 1,
    brandName: "Moonlight Jewellery Atelier",
  },
  decorators: [
    (Story) => (
      <div className="@container mx-auto max-w-[18rem]">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "Upload a product photo" }),
    ).toHaveAttribute("href", "/products/new")
  },
})

export const CatalogUnavailable = meta.story({
  args: { productCount: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "زرگر" })).toHaveAttribute(
      "href",
      "/products",
    )
  },
})
