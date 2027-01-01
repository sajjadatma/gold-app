import { Aperture } from "lucide-react"
import { expect } from "storybook/test"
import { Button } from "@/components/ui/button"
import preview from "../../../.storybook/preview"
import { PageHeader } from "./PageHeader"

const meta = preview.meta({
  component: PageHeader,
  tags: ["ai-generated"],
})

export const TitleAndSubtitle = meta.story({
  args: {
    title: "Products",
    subtitle: "Jewelry pieces available for photography.",
  },
})

export const WithActions = meta.story({
  args: {
    title: "Brand Profile",
    subtitle: "Validate what was extracted from your existing brand material.",
    actions: (
      <>
        <Button size="sm" variant="outline">
          Activate
        </Button>
        <Button size="sm">Save changes</Button>
      </>
    ),
  },
})

export const ResponsiveTitle = meta.story({
  args: {
    title: "گردنبند طلای دست‌ساز با نگین زمرد و زنجیر ظریف",
    subtitle: "کد محصول ZN-00241",
    actions: <Button>ویرایش محصول</Button>,
  },
  decorators: [
    (Story) => (
      <div className="@container w-full max-w-sm">
        <Story />
      </div>
    ),
  ],
})

export const Collection = meta.story({
  args: {
    cover: "catalog",
    title: "محصولات",
    subtitle: "جواهرات آماده برای عکاسی",
    actions: <Button>افزودن محصول</Button>,
  },
  play: async ({ canvas, userEvent }) => {
    const action = canvas.getByRole("button")
    await userEvent.tab()
    await expect(action).toHaveFocus()
  },
})
export const Library = meta.story({
  args: {
    cover: "library",
    title: "کتابخانهٔ محتوا",
    subtitle: "عکس‌ها و پیش‌نویس‌های برند",
  },
})
export const Models = meta.story({
  args: {
    cover: "models",
    title: "Brand models",
    actions: <Button>New model</Button>,
  },
  globals: { language: "en" },
})
export const Assets = meta.story({
  args: { cover: "assets", title: "دارایی‌های برند" },
})
export const Studio = meta.story({
  args: {
    icon: Aperture,
    title: "استودیوی عکاسی",
    subtitle: "سبک عکاسی و محصول را انتخاب کن.",
  },
})
