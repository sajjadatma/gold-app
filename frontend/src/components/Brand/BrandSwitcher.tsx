import { CreateBrandDialog } from "@/components/Brand/CreateBrandDialog"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"

export function BrandSwitcher() {
  const { brands, brand, selectBrand } = useBrand()
  const { t } = useI18n()
  if (!brands.length) return null
  return (
    <div className="flex w-full min-w-0 items-center gap-1 sm:max-w-60 sm:gap-2">
      <Select value={brand?.id} onValueChange={selectBrand}>
        <SelectTrigger
          aria-label={t("Select brand")}
          className="h-9 min-w-0 flex-1 [&_span]:truncate"
        >
          <SelectValue placeholder={t("Select brand")} />
        </SelectTrigger>
        <SelectContent>
          {brands.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <CreateBrandDialog
        trigger={
          <Button
            variant="outline"
            size="icon"
            className="size-8 shrink-0"
            title={t("New brand")}
            aria-label={t("New brand")}
          >
            +
          </Button>
        }
      />
    </div>
  )
}
