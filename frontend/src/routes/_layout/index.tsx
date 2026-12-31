import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { CheckCircle2, ImagePlus, Sparkles } from "lucide-react"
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
      title: "هویت برند",
      description: t(
        "Add your logo, colors and photography style so images match your brand.",
      ),
      done: profile.data?.status === "active",
      to: "/brand/profile",
      action: "تنظیم هویت برند",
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
        subtitle={
          brand ? t("Working in {name}.", { name: brand.name }) : undefined
        }
      />
      {brand && <Calendar key={brand.id} brandId={brand.id} />}
      {isLoading ? (
        <p role="status">{t("Loading...")}</p>
      ) : brand ? (
        <div
          className={
            freshBrand
              ? "space-y-6"
              : "grid min-w-0 gap-6 @[1120px]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
          }
        >
          {freshBrand ? (
            <section
              data-first-run
              className="apple-card grid overflow-hidden rounded-[30px] bg-card lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)]"
            >
              <div className="flex flex-col justify-between gap-6 bg-secondary p-6 sm:p-9">
                <div>
                  <p className="text-sm font-semibold text-primary">
                    {t("Getting started")}
                  </p>
                  <h2 className="mt-2 max-w-[18ch] text-[2rem] leading-[1.3] font-extrabold tracking-[-0.03em] text-foreground sm:text-[34px]">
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
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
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
                      className="flex flex-col gap-3 rounded-[18px] p-4 sm:flex-row sm:items-center sm:gap-4"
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
              className="apple-card grid min-w-0 overflow-hidden rounded-[26px] bg-card text-card-foreground sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]"
            >
              <div className="flex min-w-0 flex-col items-start justify-center gap-4 p-6 sm:p-8 lg:p-10">
                <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold text-secondary-foreground">
                  <Sparkles className="size-4" aria-hidden="true" />
                  {t("Studio")}
                </span>
                <h2 className="max-w-[20ch] text-[1.75rem] leading-[1.3] font-bold tracking-[-0.02em] text-foreground sm:text-[2rem]">
                  {t("Create new content")}
                </h2>
                <p className="max-w-[42ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {t("From a product photo to a studio-ready image.")}
                </p>
                <div className="mt-2 flex w-full flex-wrap gap-3">
                  <Button asChild>
                    <Link to="/products/new">
                      <ImagePlus />
                      {t("Upload a product photo")}
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/studio">
                      <Sparkles />
                      {t("Generate image")}
                    </Link>
                  </Button>
                </div>
              </div>
              <DashboardPhoto onUnavailable={() => setPhotoUnavailable(true)} />
            </section>
          )}
          <ZarnegarOverview brandId={brand.id} hideMetrics={freshBrand} />
          {!freshBrand && !photoUnavailable && (
            <p className="col-span-full text-xs leading-relaxed text-muted-foreground">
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
      ) : (
        <NoBrand />
      )}
    </div>
  )
}
