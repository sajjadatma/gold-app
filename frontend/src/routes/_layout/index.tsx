import { createFileRoute, Link } from "@tanstack/react-router"
import { NoBrand } from "@/components/Common/NoBrand"
import { ZarnegarOverview } from "@/components/Common/ZarnegarOverview"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Button } from "@/components/ui/button"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
  head: () => ({
    meta: [{ title: pageTitle("Dashboard - Zarnegar", "داشبورد زرنگار") }],
  }),
})

function Dashboard() {
  const { user } = useAuth()
  const { brand, isLoading } = useBrand()
  const { t } = useI18n()
  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Hi, {name}", { name: user?.full_name || user?.email || "" })}
        subtitle={
          brand ? t("Working in {name}.", { name: brand.name }) : undefined
        }
      />
      {isLoading ? (
        <p role="status">{t("Loading...")}</p>
      ) : brand ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/products/new">{t("New product")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/studio">{t("Generate image")}</Link>
            </Button>
          </div>
          <ZarnegarOverview brandId={brand.id} />
        </>
      ) : (
        <NoBrand />
      )}
    </div>
  )
}
