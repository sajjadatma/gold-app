import { Gem, Plus, ShieldCheck } from "lucide-react"
import { expect, fn } from "storybook/test"
import { getColumns } from "@/components/Admin/columns"
import { DataTable } from "@/components/Common/DataTable"
import { Fixture, sampleUser } from "../../../.storybook/Fixture"
import "@/components/Admin/users.css"
import { LibraryNavigation } from "@/components/Library/LibraryNavigation"
import { ProductFilters } from "@/components/Products/ProductFilters"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n"
import preview from "../../../.storybook/preview"
import { EmptyState } from "./EmptyState"
import { PageHeader } from "./PageHeader"

const meta = preview.meta({
  title: "Design system/Workspace",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "الگوی صفحه در عرض‌های مختلف. زبان و پوسته را از نوار ابزار تغییر دهید. با کلید Tab و جهت‌های صفحه‌کلید جابه‌جا شوید.",
      },
    },
  },
})

function Catalog() {
  const { t } = useI18n()
  return (
    <div className="@container mx-auto max-w-5xl space-y-6">
      <PageHeader
        cover="catalog"
        title={t("Products")}
        subtitle={t("Jewelry pieces available for photography.")}
        actions={
          <Button>
            <Plus aria-hidden />
            {t("Add product")}
          </Button>
        }
      />
      <ProductFilters
        values={{ q: "ZN-128", status: "active", sort: "newest" }}
        onChange={fn()}
        onClear={fn()}
        resultCount={0}
        view="grid"
        onViewChange={fn()}
      />
      <EmptyState
        icon={Gem}
        title={t("No products match your filters")}
        hint={t("Try a different search or clear the filters.")}
        action={<Button variant="outline">{t("Clear filters")}</Button>}
      />
    </div>
  )
}
export const CatalogFilters = meta.story({
  render: () => <Catalog />,
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole("button", { name: /^(Filters|فیلترها)$/ })
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute("aria-expanded", "true")
    await userEvent.click(toggle)
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
  },
})
export const Narrow = meta.story({
  globals: { language: "fa", theme: "dark" },
  render: () => (
    <div className="mx-auto w-full max-w-[18rem]">
      <Catalog />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth + 1,
    )
  },
})
export const Library = meta.story({
  render: () => (
    <div className="@container mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="کتابخانهٔ محتوا"
        cover="library"
        actions={<LibraryNavigation value="images" onChange={fn()} />}
      />
      <EmptyState
        icon={Gem}
        title="هنوز تصویری وجود ندارد"
        hint="برای ساخت اولین تصویر، یک عکس به استودیو اضافه کنید."
        action={<Button>رفتن به استودیو</Button>}
      />
    </div>
  ),
})

function Users() {
  const { t } = useI18n()
  return (
    <div className="@container mx-auto max-w-sm">
      <div className="admin-users space-y-4">
        <PageHeader title={t("Users")} icon={ShieldCheck} />
        <DataTable
          columns={getColumns(t)}
          data={[
            {
              ...sampleUser,
              isCurrentUser: false,
              email: "member@example.com",
            },
          ]}
        />
      </div>
    </div>
  )
}

export const CompactUsers = meta.story({
  render: () => (
    <Fixture>
      <Users />
    </Fixture>
  ),
  play: async ({ canvas }) => {
    const table = canvas.getByRole("table")
    await expect(canvas.getByText("member@example.com")).toBeVisible()
    await expect(table.scrollWidth).toBeLessThanOrEqual(table.clientWidth + 1)
  },
})
