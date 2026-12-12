import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import { LogOut, Plus, Users } from "lucide-react"

import { ProductsService } from "@/client"
import { CreateBrandDialog } from "@/components/Brand/CreateBrandDialog"
import { NoBrand } from "@/components/Common/NoBrand"
import { GenerationsChart } from "@/components/Dashboard/GenerationsChart"
import { GenerationsLedger } from "@/components/Dashboard/GenerationsLedger"
import { StatCard } from "@/components/Dashboard/StatCard"
import { Button } from "@/components/ui/button"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { pageTitle, useI18n } from "@/i18n"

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

function Dashboard() {
  const { user: currentUser, logout } = useAuth()
  const { brand, brands } = useBrand()
  const { t } = useI18n()

  const { data: productsData } = useQuery({
    queryKey: ["dashboard-products", brand?.id],
    queryFn: async () =>
      (
        await ProductsService.readProducts({
          path: { brand_id: brand?.id ?? "" },
          query: {},
        })
      ).data,
    enabled: Boolean(brand),
  })

  const productCount = productsData?.count ?? productsData?.data.length ?? 0

  return (
    <div className="space-y-8">
      <div className="anim flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="max-w-2xl truncate font-heading text-2xl font-semibold md:text-[1.75rem]">
            {t("Hi, {name}", {
              name: currentUser?.full_name || currentUser?.email || "",
            })}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {brand
              ? t("Working in {name}.", { name: brand.name })
              : t("Create a brand workspace to get started.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {brand ? <CreateBrandDialog /> : null}
          <Button variant="outline" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            {t("Log out")}
          </Button>
        </div>
      </div>

      {!brand ? <NoBrand /> : null}

      {brand ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              kicker={t("Collection")}
              value={productCount}
              caption={t("pieces in the catalog")}
              chip={
                <span className="rounded-full bg-success/15 px-3 py-0.5 text-xs font-semibold text-success">
                  {t("{count} brands available", { count: brands.length })}
                </span>
              }
            />
            <StatCard
              kicker={t("House voice")}
              value={t(brand.role)}
              caption={brand.name}
              tone="honey"
              className="anim-d3"
            />
            <StatCard
              kicker={t("Status")}
              value={t(brand.status)}
              caption={t("brand workspace")}
              tone="sage"
              className="anim-d4"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <GenerationsLedger />
            </div>
            <div className="lg:col-span-2">
              <GenerationsChart />
            </div>
          </div>

          <div className="anim anim-d4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-card p-5">
            <div>
              <h2 className="font-heading text-base font-semibold text-foreground">
                {t("Team")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("Invite content managers or another owner.")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/team">
                  <Users className="mr-2 h-4 w-4" /> {t("Manage team")}
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/products/new">
                  <Plus className="mr-2 h-4 w-4" /> {t("New product")}
                </Link>
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

export default Dashboard
