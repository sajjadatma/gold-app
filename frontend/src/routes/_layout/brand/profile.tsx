import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "sonner"
import { BrandsService } from "@/client"
import { BrandKitForm } from "@/components/Brand/BrandKit"
import { PricingSettings } from "@/components/Pricing/Settings"
import { Button } from "@/components/ui/button"
import { useBrand } from "@/hooks/useBrand"
import { fetchPrivateFile } from "@/lib/privateFiles"

export const Route = createFileRoute("/_layout/brand/profile")({
  component: BrandKitPage,
  head: () => ({ meta: [{ title: "هویت برند" }] }),
})

function BrandKitPage() {
  const { brand, brands, isLoading, createBrand, refresh } = useBrand()
  const client = useQueryClient()
  const id = brand?.id
  const query = useQuery({
    queryKey: ["kit", id],
    enabled: !!id,
    queryFn: async () =>
      (await BrandsService.readBrandKit({ path: { brand_id: id! } })).data,
  })
  const logoId = query.data?.logo_id
  const image = useQuery({
    queryKey: ["kit-logo", id, logoId],
    enabled: !!id && !!logoId,
    queryFn: async () => {
      const blob = await fetchPrivateFile(
        `/api/v1/brands/${id}/assets/${logoId}/preview`,
      )
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })
    },
  })
  if (
    isLoading ||
    (!brand && brands.length) ||
    query.isLoading ||
    image.isLoading
  )
    return <p role="status">در حال بارگذاری هویت برند…</p>
  if (query.isError)
    return (
      <Button onClick={() => query.refetch()}>
        دریافت هویت برند ناموفق بود. تلاش دوباره
      </Button>
    )
  const personal = /^studio-[a-f0-9]{32}$/.test(brand?.slug ?? "")
  return (
    <>
      {image.isError && (
        <p role="alert">
          نمایش لوگو ممکن نشد. می‌توانید لوگو را جایگزین یا حذف کنید.
        </p>
      )}
      <BrandKitForm
        key={id ?? "new"}
        initialName={personal ? "" : (brand?.name ?? "")}
        existing={Boolean(id && !personal)}
        initial={query.data}
        initialLogo={image.data}
        readOnly={!!brand && brand.role !== "owner"}
        onSave={async (name, kit) => {
          if (id) {
            await BrandsService.updateBrand({
              path: { brand_id: id },
              body: { name, kit },
            })
            await refresh()
          } else await createBrand(name, kit)
          toast.success("تغییرات برند با موفقیت ذخیره شد.")
          await Promise.all(
            ["kit", "profile"].map((key) =>
              client.invalidateQueries({ queryKey: [key] }),
            ),
          )
        }}
      />
      {brand?.role === "owner" && (
        <PricingSettings key={brand.id} id={brand.id} />
      )}
    </>
  )
}
