import { createFileRoute, Link } from "@tanstack/react-router"
import { ImagePlus, Sparkles } from "lucide-react"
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
    <div className="space-y-6">
      <PageHeader
        title={t("Hi, {name}", {
          name: user?.full_name || user?.email?.split("@")[0] || "",
        })}
        subtitle={
          brand ? t("Working in {name}.", { name: brand.name }) : undefined
        }
      />
      {isLoading ? (
        <p role="status">{t("Loading...")}</p>
      ) : brand ? (
        <>
          <section
            data-dashboard-hero
            className="apple-card grid overflow-hidden rounded-[30px] bg-secondary text-foreground sm:grid-cols-[1fr_44%]"
          >
            <div className="flex flex-col items-start justify-center gap-4 p-6 sm:p-9 lg:p-11">
              <h2 className="max-w-[16ch] text-[2rem] leading-[1.3] font-extrabold tracking-[-0.03em] text-foreground sm:text-[34px]">
                {t("Create new content")}
              </h2>
              <p className="max-w-[42ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                {t("From a product photo to a studio-ready image.")}
              </p>
              <div className="mt-1 flex flex-wrap gap-2.5">
                <Button asChild>
                  <Link to="/products/new">
                    <ImagePlus />
                    {t("Upload a product photo")}
                  </Link>
                </Button>
                <Button asChild variant="outline" className="bg-card/85">
                  <Link to="/studio">
                    <Sparkles />
                    {t("Generate image")}
                  </Link>
                </Button>
              </div>
            </div>
            <div className="relative order-first min-h-[190px] overflow-hidden sm:order-last sm:min-h-[310px]">
              <img
                src="/assets/images/zarnegar-hero.jpg"
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
              />
            </div>
          </section>
          <ZarnegarOverview brandId={brand.id} />
        </>
      ) : (
        <NoBrand />
      )}
    </div>
  )
}
