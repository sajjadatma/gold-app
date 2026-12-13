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
    <div className="space-y-5">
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
          <section className="relative isolate overflow-hidden rounded-3xl bg-[#1b1b1d] p-6 text-[#f5f3ef] sm:p-9">
            <svg
              aria-hidden="true"
              viewBox="0 0 440 230"
              className="pointer-events-none absolute inset-y-0 end-0 -z-10 h-full w-auto text-[#d6b578] opacity-25 sm:opacity-90"
              fill="none"
              stroke="currentColor"
            >
              <defs>
                <radialGradient id="shine">
                  <stop stopColor="currentColor" stopOpacity=".22" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle
                cx="220"
                cy="116"
                r="190"
                fill="url(#shine)"
                stroke="none"
              />
              {[98, 104, 130, 164, 195].map((r) => (
                <circle
                  key={r}
                  cx="220"
                  cy="116"
                  r={r}
                  opacity={r === 98 ? 0.6 : 0.18}
                />
              ))}
              <g
                transform="translate(220 116) rotate(-14)"
                strokeWidth="1.4"
                strokeLinejoin="round"
              >
                <path d="M-76 -20 -43 -55 H43 L76 -20 0 65 Z M-76 -20 H76 M-43 -55 -32 -20 0 65 32 -20 43 -55 M-32 -20 0 -55 32 -20 M-76 -20 -32 -20 -43 -55 M76 -20 32 -20 43 -55" />
                <path
                  d="M65 -80 Q65 -60 48 -60 Q65 -60 65 -40 Q65 -60 82 -60 Q65 -60 65 -80"
                  fill="currentColor"
                />
              </g>
            </svg>
            <h2 className="mb-5 text-2xl font-bold sm:text-3xl">
              {t("Create new content")}
            </h2>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                className="bg-[#d6b578] text-black hover:bg-[#e4c99b]"
              >
                <Link to="/products/new">
                  <ImagePlus />
                  {t("Upload a product photo")}
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="border border-white/30 bg-black/25 text-white/90 hover:bg-black/35 hover:text-white"
              >
                <Link to="/studio">
                  <Sparkles />
                  {t("Generate image")}
                </Link>
              </Button>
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
