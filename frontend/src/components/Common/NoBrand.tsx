import { CreateBrandDialog } from "@/components/Brand/CreateBrandDialog"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"

export function NoBrand() {
  const { t } = useI18n()
  const { isLoading } = useBrand()
  if (isLoading) return <p role="status">{t("Loading...")}</p>
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed p-8">
      <div>
        <h2 className="text-lg font-semibold">
          {t("Create your first brand")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("Create a brand workspace to get started.")}
        </p>
      </div>
      <CreateBrandDialog />
    </div>
  )
}
