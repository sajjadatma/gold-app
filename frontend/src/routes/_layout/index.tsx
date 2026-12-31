import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { CheckCircle2, ChevronRight, ImagePlus, Sparkles } from "lucide-react"
import { useState } from "react"
import {
  BrandImportService,
  GenerationsService,
  ProductsService,
} from "@/client"
import { Calendar } from "@/components/Calendar/Calendar"
import { DashboardPhoto } from "@/components/Common/DashboardPhoto"
import { NoBrand } from "@/components/Common/NoBrand"
import { ZarnegarOverview } from "@/components/Common/ZarnegarOverview"
import { PageHeader } from "@/components/Shell/PageHeader"
import { Badge } from "@/components/ui/badge"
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
  const { t, formatNumber } = useI18n()
  const [photoUnavailable, setPhotoUnavailable] = useState(false)
  const products = useQuery({
    queryKey: ["products", brand?.id],
    queryFn: async () =>
      (
        await ProductsService.readProducts({
          path: { brand_id: brand?.id ?? "" },
          query: {},
        })
      ).data,
    enabled: Boolean(brand),
  })
  const profile = useQuery({
    queryKey: ["profile", brand?.id],
    queryFn: async () => {
      try {
        return (
          await BrandImportService.readLatestProfile({
            path: { brand_id: brand?.id ?? "" },
          })
        ).data
      } catch {
        return null
      }
    },
    enabled: Boolean(brand),
    retry: false,
  })
  const generations = useQuery({
    queryKey: ["generations", brand?.id],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brand?.id ?? "" },
        })
      ).data,
    enabled: Boolean(brand),
  })
  const productCount = products.data?.count ?? products.data?.data.length ?? 0
  const freshBrand = products.isSuccess && productCount === 0
  const steps = [
    {
      key: "profile",
      title: t("Brand Profile"),
      description: t(
        "Add your logo, colors and photography style so images match your brand.",
      ),
      done: profile.data?.status === "active",
      to: "/brand/profile",
      action: t("Set up brand profile"),
    },
    {
      key: "product",
      title: t("Add your first product"),
      description: t(
        "Add a jewelry piece with a clear source photo for AI photography.",
      ),
      done: productCount > 0,
      to: "/products/new",
      action: t("Upload a product photo"),
    },
    {
      key: "image",
      title: t("Generate your first image"),
      description: t(
        "Pick the product and a style in AI Photography to create your first visual.",
      ),
      done: (generations.data?.data.length ?? 0) > 0,
      to: "/studio",
      action: t("Open AI studio"),
    },
  ] as const
  const completed = steps.filter((step) => step.done).length
  const nextStep = steps.find((step) => !step.done)
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Hi, {name}", {
          name: user?.full_name || user?.email?.split("@")[0] || "",
        })}
        actions={
          brand && (
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link to="/planner">
                {t("Content calendar")}
                <ChevronRight className="rtl:rotate-180" />
              </Link>
            </Button>
          )
        }
      />

      {isLoading ? (
        <p role="status">{t("Loading...")}</p>
      ) : brand ? (
        <div
          className={
            freshBrand
              ? "space-y-6"
              : "grid min-w-0 items-start gap-6 @[900px]:grid-rows-[max-content_1fr] @[900px]:grid-cols-[minmax(0,1fr)_21rem] @[1120px]:grid-cols-[minmax(0,1fr)_24rem]"
          }
        >
          <div className="min-w-0 @[900px]:row-span-2">
            <Calendar key={brand.id} brandId={brand.id} />
          </div>
          {freshBrand ? (
            <section
              data-first-run
              className="apple-card grid overflow-hidden rounded-[22px] bg-card @[54rem]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)]"
            >
              <div className="flex flex-col justify-between gap-6 bg-secondary p-5 @2xl:p-8">
                <div>
                  <p className="text-sm font-semibold text-primary">
                    {t("Getting started")}
                  </p>
                  <h2 className="mt-2 max-w-[23ch] text-balance text-2xl leading-snug font-extrabold text-foreground [overflow-wrap:anywhere] @2xl:text-3xl">
                    {t("Set up {brand} for its first image.", {
                      brand: brand.name,
                    })}
                  </h2>
                  <p className="mt-3 max-w-[42ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {t(
                      "Complete these steps to unlock AI photography and your first content draft.",
                    )}
                  </p>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
                    <span>
                      {t("{done} of {total} steps complete", {
                        done: formatNumber(completed),
                        total: formatNumber(steps.length),
                      })}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={t("Getting started")}
                    aria-valuemin={0}
                    aria-valuenow={completed}
                    aria-valuemax={steps.length}
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary/15"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{
                        width: `${(completed / steps.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
              <ol className="divide-y divide-border/70 p-2 sm:p-4">
                {steps.map((step, index) => {
                  const isNext = nextStep?.key === step.key
                  return (
                    <li
                      key={step.key}
                      className="flex flex-col gap-3 rounded-[18px] p-4 @xl:flex-row @xl:items-center @xl:gap-4"
                    >
                      <span
                        className={
                          step.done
                            ? "flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"
                            : "flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold text-muted-foreground"
                        }
                      >
                        {step.done ? (
                          <CheckCircle2 className="size-5" aria-hidden="true" />
                        ) : (
                          formatNumber(index + 1)
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-heading text-base font-bold text-foreground">
                          {step.title}
                        </h3>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                      {step.done ? (
                        <Badge variant="secondary">{t("Done")}</Badge>
                      ) : (
                        <Button
                          asChild
                          size="sm"
                          variant={isNext ? "default" : "outline"}
                        >
                          <Link to={step.to}>{step.action}</Link>
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ol>
            </section>
          ) : (
            <section
              data-dashboard-hero
              className="apple-card min-w-0 overflow-hidden rounded-[22px] bg-card text-card-foreground"
            >
              <div className="relative [&_[data-dashboard-photo]]:min-h-0 [&_[data-dashboard-photo]]:aspect-[2.35]">
                <DashboardPhoto
                  onUnavailable={() => setPhotoUnavailable(true)}
                />
                {!freshBrand && !photoUnavailable && (
                  <p className="absolute bottom-2 end-2 rounded-lg bg-black/70 px-2 py-1 text-xs text-white">
                    {t("Photo by")}{" "}
                    <a
                      className="underline underline-offset-2"
                      href="https://unsplash.com/@prahantstudio?utm_source=zarnegar&utm_medium=referral"
                      target="_blank"
                      rel="noreferrer"
                    >
                      PRAHANT STUDIO
                    </a>{" "}
                    {t("on")}{" "}
                    <a
                      className="underline underline-offset-2"
                      href="https://unsplash.com/?utm_source=zarnegar&utm_medium=referral"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Unsplash
                    </a>
                  </p>
                )}
              </div>
              <div className="space-y-3 p-4">
                <h2 className="text-xl font-bold">{t("Create new content")}</h2>
                <div className="grid gap-2">
                  <Button asChild>
                    <Link to="/studio">
                      <Sparkles />
                      {t("Generate image")}
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/products/new">
                      <ImagePlus />
                      {t("Upload a product photo")}
                    </Link>
                  </Button>
                </div>
              </div>
            </section>
          )}
          <ZarnegarOverview brandId={brand.id} hideMetrics={freshBrand} />
        </div>
      ) : (
        <NoBrand />
      )}
    </div>
  )
}
