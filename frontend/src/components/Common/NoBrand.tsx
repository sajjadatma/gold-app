import { Gem } from "lucide-react"
import { CreateBrandDialog } from "@/components/Brand/CreateBrandDialog"
import { EmptyState } from "@/components/Shell/EmptyState"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"

export function NoBrand() {
  const { t } = useI18n()
  const { isLoading } = useBrand()
  if (isLoading) return <p role="status">{t("Loading...")}</p>
  return (
    <EmptyState
      icon={Gem}
      heading="h1"
      title={t("Create your first brand")}
      hint={t("Create a brand workspace to get started.")}
      action={<CreateBrandDialog />}
    />
  )
}
