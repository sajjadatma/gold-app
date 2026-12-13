import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"

import { GenerationsService, ProductsService } from "@/client"
import { CreateBrandDialog } from "@/components/Brand/CreateBrandDialog"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { NoBrand } from "@/components/Common/NoBrand"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import {
  useDataMode,
  worstBrands,
  worstGenerations,
  worstUser,
} from "@/utils/worstCase"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Dashboard - Jewelry Brand Studio",
          "داشبورد - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

const DAY_MS = 24 * 60 * 60 * 1000
const DAYS = 7

function useDashboardData(brandId?: string) {
  const generations = useQuery({
    queryKey: ["dashboard-generations", brandId],
    queryFn: async () =>
      (
        await GenerationsService.readGenerations({
          path: { brand_id: brandId ?? "" },
        })
      ).data,
    enabled: Boolean(brandId),
  })
  const products = useQuery({
    queryKey: ["dashboard-products", brandId],
    queryFn: async () =>
      (
        await ProductsService.readProducts({
          path: { brand_id: brandId ?? "" },
          query: {},
        })
      ).data,
    enabled: Boolean(brandId),
  })
  return { generations, products }
}

function StatusChip({ status }: { status: string }) {
  const { t } = useI18n()
  const map: Record<string, { bg: string; dot: string }> = {
    completed: {
      bg: "bg-[var(--good-bg)] text-[var(--good)]",
      dot: "bg-[var(--good)]",
    },
    succeeded: {
      bg: "bg-[var(--good-bg)] text-[var(--good)]",
      dot: "bg-[var(--good)]",
    },
    running: {
      bg: "bg-[var(--warn-bg)] text-[var(--warn)]",
      dot: "bg-[var(--warn)]",
    },
    processing: {
      bg: "bg-[var(--warn-bg)] text-[var(--warn)]",
      dot: "bg-[var(--warn)]",
    },
    pending: {
      bg: "bg-[var(--warn-bg)] text-[var(--warn)]",
      dot: "bg-[var(--warn)]",
    },
    failed: {
      bg: "bg-[var(--bad-bg)] text-[var(--bad)]",
      dot: "bg-[var(--bad)]",
    },
    error: {
      bg: "bg-[var(--bad-bg)] text-[var(--bad)]",
      dot: "bg-[var(--bad)]",
    },
  }
  const s = map[status] ?? {
    bg: "bg-muted text-muted-foreground",
    dot: "bg-[var(--faint)]",
  }
  const running = ["running", "processing"].includes(status)
  return (
    <span
      className={cn(
        "chip-in inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11.5px] font-semibold",
        s.bg,
      )}
    >
      {running ? (
        <span className="halo-dot" style={{ width: 7, height: 7 }} />
      ) : (
        <span className={cn("size-[7px] rounded-full", s.dot)} />
      )}
      {t(status.charAt(0).toUpperCase() + status.slice(1))}
    </span>
  )
}

function Dashboard() {
  const { user: currentUser } = useAuth()
  const { brand, brands } = useBrand()
  const { t, formatDate, formatNumber } = useI18n()
  const { generations, products } = useDashboardData(brand?.id)
  const mode = useDataMode()

  // break-ui: fixture override at the data boundary
  const displayBrands =
    mode === "worst"
      ? worstBrands
      : mode === "empty"
        ? []
        : mode === "one"
          ? brands.slice(0, 1)
          : brands
  const displayGenerations =
    mode === "worst"
      ? worstGenerations
      : mode === "empty"
        ? { count: 0, data: [] }
        : mode === "one"
          ? { count: 1, data: (generations.data?.data ?? []).slice(0, 1) }
          : (generations.data ?? { count: 0, data: [] })
  const productCount =
    mode === "worst"
      ? 1284
      : mode === "empty"
        ? 0
        : mode === "one"
          ? 1
          : (products.data?.count ?? products.data?.data.length ?? 0)

  const genList = displayGenerations.data.slice(0, 4)
  const genTotal = displayGenerations.count

  const days = Array.from({ length: DAYS }, (_, i) => {
    const start = new Date().setHours(0, 0, 0, 0) - (DAYS - 1 - i) * DAY_MS
    const key = new Date(start).toLocaleDateString("en", { weekday: "short" })
    return { start, end: start + DAY_MS, key }
  })
  const counts = days.map(
    ({ start, end }) =>
      (generations.data?.data ?? []).filter((g) => {
        const ts = new Date(g.created_at).getTime()
        return ts >= start && ts < end
      }).length,
  )
  const max = Math.max(...counts, 1)

  if (!brand) {
    return (
      <div className="space-y-5">
        <div className="in in-s1 flex flex-wrap items-center gap-4">
          <div className="min-w-0">
            <h1 className="font-heading truncate text-[26px] font-semibold">
              {t("Hi, {name}", {
                name:
                  mode === "worst"
                    ? worstUser.full_name
                    : currentUser?.full_name || currentUser?.email || "",
              })}
            </h1>
            <p className="mt-0.5 text-sm font-medium text-muted-foreground">
              {t("Create a brand workspace to get started.")}
            </p>
          </div>
          <div className="flex-1" />
          <CreateBrandDialog />
        </div>
        <NoBrand />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Greeting + actions */}
      <div className="in in-s1 flex flex-wrap items-center gap-4">
        <div className="min-w-0">
          <h1 className="font-heading truncate text-[26px] font-semibold">
            {t("Hi, {name}", {
              name:
                mode === "worst"
                  ? worstUser.full_name
                  : currentUser?.full_name || currentUser?.email || "",
            })}
          </h1>
          <p className="mt-0.5 text-sm font-medium text-muted-foreground">
            {t("Working in {name}.", {
              name: mode === "worst" ? worstBrands[0].name : brand.name,
            })}
          </p>
        </div>
        <div className="flex-1" />
        {brand ? <CreateBrandDialog /> : null}
        <Button asChild className="rounded-full">
          <Link to="/products/new">
            <MaterialSymbol name="add" size={17} />
            {t("New product")}
          </Link>
        </Button>
      </div>

      {/* Bento row 1 */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[1.2fr_1.1fr_1fr]">
        {/* Catalog value card */}
        <div className="card in in-s2 min-w-0 rounded-[18px] border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-muted-foreground">
              {t("Catalog value")}
            </span>
            <span className="inline-flex h-8 items-center gap-1 rounded-full bg-muted px-2.5 text-xs font-semibold">
              USD
              <MaterialSymbol name="expand_more" size={15} />
            </span>
          </div>
          <div className="num mt-1 font-heading text-[34px] font-semibold tracking-tight">
            {products.isLoading ? (
              <Skeleton className="h-9 w-40" />
            ) : (
              <span className="pop-num" key={productCount}>
                {formatNumber(productCount)}
              </span>
            )}
            <span className="ms-2 text-base font-medium text-muted-foreground">
              {t("pieces in the catalog")}
            </span>
          </div>
          <div className="mt-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--good-bg)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--good)]">
              <MaterialSymbol name="trending_up" size={13} />
              {t("{count} brands available", { count: displayBrands.length })}
            </span>
          </div>
          <div className="mt-4 flex gap-2.5">
            <Button className="flex-1 rounded-full" asChild>
              <Link to="/products/new">
                <MaterialSymbol name="add" size={17} />
                {t("New piece")}
              </Link>
            </Button>
            <Button variant="outline" className="flex-1 rounded-full" asChild>
              <Link to="/studio">
                <MaterialSymbol name="auto_awesome" size={17} />
                {t("Generate")}
              </Link>
            </Button>
          </div>
          <div className="mt-4 rounded-[14px] border border-border bg-muted/60 p-3.5">
            <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground">
              {t("Brands")} <span className="text-border">|</span>
              <b className="font-semibold text-foreground">
                {t("{count} brands available", { count: displayBrands.length })}
              </b>
            </div>
            <div className="mt-2.5 flex gap-2">
              {displayBrands.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="min-w-0 flex-1 rounded-xl border border-border bg-card p-2.5"
                >
                  <div
                    className="truncate text-[10.5px] font-medium text-muted-foreground"
                    title={b.name}
                  >
                    {b.name}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold capitalize text-[var(--good)]">
                    {t(b.status)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Gold hero: AI generations + quota */}
        <div
          className="sheen-host in in-s3 relative flex min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-[18px] p-5 text-[#231a04]"
          style={{
            background:
              "linear-gradient(140deg, var(--gold-hi), #d9950f 40%, var(--gold-lo))",
            boxShadow:
              "0 1px 0 rgba(255,255,255,.65) inset, 0 16px 34px -14px rgba(180,83,9,.5)",
          }}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold">
                {t("AI generations")}
              </span>
              <span className="flex size-7 items-center justify-center rounded-full bg-[rgba(35,26,4,.15)]">
                <MaterialSymbol name="auto_awesome" size={16} fill />
              </span>
            </div>
            <div className="num mt-1.5 font-heading text-[38px] font-semibold leading-none">
              {generations.isLoading ? (
                <Skeleton className="h-9 w-24 bg-[rgba(35,26,4,.15)]" />
              ) : (
                <span className="pop-num" key={genTotal}>
                  {formatNumber(genTotal)}
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[rgba(35,26,4,.18)]">
              <div
                className="grow grow-left grow-g1 h-full rounded-full bg-[#231a04]"
                style={{ width: `${Math.min((genTotal / 100) * 100, 100)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10.5px] font-semibold text-[#3d2c08]">
              {t("Last 7 days: {count}", {
                count: counts.reduce((a, b) => a + b, 0),
              })}
            </div>
          </div>
        </div>

        {/* Small stat cards + chart */}
        <div className="grid gap-3">
          <div className="card hover in in-s4 flex items-center justify-between rounded-[18px] border border-border bg-card p-4">
            <div>
              <div className="kicker text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                {t("Products")}
              </div>
              <div
                className="rise-in num mt-1 text-[26px] font-extrabold tracking-tight"
                key={`p-${products.isLoading}`}
              >
                {formatNumber(productCount)}
              </div>
            </div>
            <MaterialSymbol
              name="diamond"
              size={22}
              className="text-[var(--faint)]"
            />
          </div>
          <div className="card hover in in-s5 rounded-[18px] border border-border bg-card p-4">
            <div style={{ fontWeight: 600, fontSize: 15 }}>Generations</div>
            <div className="mt-3 flex h-16 items-end gap-1.5">
              {counts.map((c, i) => (
                <div
                  key={days[i].key}
                  className="grow grow-g2 flex h-full flex-1 flex-col justify-end"
                  style={{ animationDelay: `${0.3 + i * 0.06}s` }}
                >
                  <div
                    className="w-full rounded-t-md"
                    style={{
                      height: `${Math.max((c / max) * 100, c > 0 ? 10 : 4)}%`,
                      background:
                        i === DAYS - 1
                          ? "linear-gradient(180deg, var(--gold-hi), var(--gold-lo))"
                          : c > 0
                            ? "linear-gradient(180deg, var(--gold-hi), #d9950f)"
                            : "var(--muted)",
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex gap-1.5 text-[10px] font-medium text-[var(--faint)]">
              {days.map(({ key }) => (
                <span key={key} className="flex-1 text-center">
                  {key}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bento row 2: recent generations */}
      <div className="card in in-s6 overflow-hidden rounded-[18px] border border-border bg-card p-0">
        <div className="flex items-center gap-3 px-4 pb-2.5 pt-4">
          <span className="text-[15px] font-semibold">
            {t("Recent generations")}
          </span>
          <div className="flex-1" />
          <Link
            to="/studio"
            className="text-xs font-semibold text-[var(--gold)] underline-offset-4 hover:underline"
          >
            <span className="inline-flex items-center gap-1">
              {t("View all")} <span className="rtl-flip">→</span>
            </span>
          </Link>
        </div>
        <div className="px-2 pb-2.5">
          <div
            className="gen-row"
            style={{
              color: "var(--faint)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: ".06em",
              textTransform: "uppercase",
              borderBottom: "1px solid var(--line)",
              gridTemplateColumns:
                "minmax(0,2fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.4fr)",
            }}
          >
            <span>{t("Product")}</span>
            <span>{t("Mode")}</span>
            <span>{t("Status")}</span>
            <span>{t("Date")}</span>
          </div>
          {generations.isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : !genList.length ? (
            <p className="p-4 text-sm font-medium text-muted-foreground">
              {t("Nothing yet — generate your first photos in the Studio.")}
            </p>
          ) : (
            genList.map((g) => (
              <div
                key={g.id}
                className="gen-row"
                style={{
                  gridTemplateColumns:
                    "minmax(0,2fr) minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.4fr)",
                }}
              >
                <span className="truncate font-semibold">
                  {t("Generation")} · {g.mode}
                </span>
                <span style={{ color: "var(--muted)" }}>{g.provider}</span>
                <span style={{ fontWeight: 500 }}>
                  <StatusChip key={g.status} status={g.status} />
                </span>
                <span
                  className="num truncate"
                  style={{ color: "var(--muted)" }}
                >
                  {formatDate(g.created_at, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
