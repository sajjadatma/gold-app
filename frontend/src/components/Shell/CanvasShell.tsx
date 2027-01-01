import Drawer from "@mui/material/Drawer"
import useMediaQuery from "@mui/material/useMediaQuery"
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router"
import { Loader2 } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { GenerationsService, ZarnegarService } from "@/client"
import { BrandSwitcher } from "@/components/Brand/BrandSwitcher"
import { Inbox } from "@/components/Calendar/Inbox"
import { PlanContext } from "@/components/Calendar/PlanContext"
import { Appearance } from "@/components/Common/Appearance"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { QuickPricing } from "@/components/Pricing/QuickPricing"
import { GlassSidebar } from "@/components/Shell/GlassSidebar"
import { HeaderCredit } from "@/components/Shell/HeaderCredit"
import { HeaderDateTime } from "@/components/Shell/HeaderDateTime"
import { User } from "@/components/Sidebar/User"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { useKieBalance } from "@/hooks/useKieBalance"
import { useIsMobile } from "@/hooks/useMobile"
import { useI18n } from "@/i18n"

const STORAGE_KEY = "canvas-sidebar-collapsed"

function GenerationActivity({ brandId }: { brandId: string }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const key = useMemo(() => ["watch-generations", brandId], [brandId])
  const { data: ids = [] } = useQuery<string[]>({
    queryKey: key,
    enabled: false,
    initialData: [],
  })
  const results = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["generation", brandId, id],
      queryFn: async () =>
        (
          await GenerationsService.readGeneration({
            path: { brand_id: brandId, request_id: id },
          })
        ).data,
      enabled: pathname !== "/studio/generations/" + id,
      refetchInterval: 3000,
      staleTime: 1500,
    })),
  })
  useEffect(() => {
    results.forEach(({ data, isError }, index) => {
      if (
        (!isError || data) &&
        (!data || data.status === "queued" || data.status === "processing")
      )
        return
      const id = ids[index]
      if (!client.getQueryData<string[]>(key)?.includes(id)) return
      client.setQueryData<string[]>(key, (old) =>
        old?.filter((current) => current !== id),
      )
      if (
        pathname === "/studio/generations/" + id ||
        !data ||
        isError ||
        data.status === "cancelled"
      )
        return
      const notify = data.status === "completed" ? toast.success : toast.error
      notify(
        data.status === "completed"
          ? "نتیجهٔ تولید تصویر آماده است"
          : "تولید تصویر انجام نشد",
        {
          action: {
            label: "مشاهده",
            onClick: () =>
              void navigate({ to: "/studio/generations/$id", params: { id } }),
          },
        },
      )
    })
  }, [results, ids, client, key, pathname, navigate])
  const active = ids.find((id) => pathname !== "/studio/generations/" + id)
  return active ? (
    <Link
      to="/studio/generations/$id"
      params={{ id: active }}
      aria-label="پیگیری تولید تصویر"
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Loader2 className="size-5 motion-safe:animate-spin" aria-hidden="true" />
    </Link>
  ) : null
}

export function CanvasShell() {
  const { user } = useAuth()
  const { brand } = useBrand()
  const { dir, t } = useI18n()
  const compact = useMediaQuery("(max-width: 1023px)")
  const [desktopCollapsed, setDesktopCollapsed] = useState(
    () => localStorage.getItem(STORAGE_KEY) === "1",
  )
  const [tabletCollapsed, setTabletCollapsed] = useState(true)
  const collapsed = compact ? tabletCollapsed : desktopCollapsed
  const [mobileOpen, setMobileOpen] = useState(false)
  const isMobile = useIsMobile()
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const kie = useKieBalance()
  const credits = useQuery({
    queryKey: ["credits", brand?.id, 0],
    enabled: Boolean(brand),
    queryFn: async () =>
      (
        await ZarnegarService.readCredits({
          path: { brand_id: brand?.id ?? "" },
          query: { offset: 0 },
        })
      ).data,
  })

  const toggleCollapse = useCallback(() => {
    if (compact) {
      setTabletCollapsed((previous) => !previous)
      return
    }
    localStorage.setItem(STORAGE_KEY, desktopCollapsed ? "0" : "1")
    setDesktopCollapsed(!desktopCollapsed)
  }, [compact, desktopCollapsed])

  useEffect(() => {
    if (!isMobile) setMobileOpen(false)
  }, [isMobile])

  const balance = brand && (
    <HeaderCredit
      kie={kie.enabled}
      value={kie.enabled ? kie.value : credits.data?.available_units}
      loading={kie.enabled ? kie.loading : credits.isLoading}
    />
  )

  return (
    <div className="relative min-h-svh bg-background">
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:text-primary-foreground"
      >
        {t("Skip to content")}
      </a>
      <div className="relative flex min-h-svh w-full gap-4 md:px-5 md:py-4 lg:gap-6">
        {/* Pin-style glass sidebar (desktop) */}
        <GlassSidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />

        {/* The canvas */}
        <div className="@container/chrome flex min-w-0 flex-1 flex-col">
          {/* Top bar — actions only, no nav (sidebar owns navigation) */}
          <header className="apple-glass sticky top-0 z-20 flex h-[max(72px,4.5rem)] items-center gap-2 rounded-b-[22px] border-b px-2 max-[380px]:gap-1 max-[380px]:px-1 @[36rem]/chrome:gap-3 @[36rem]/chrome:px-5 md:top-4 md:rounded-[22px]">
            <button
              type="button"
              className="apple-press flex size-11 shrink-0 items-center justify-center rounded-full bg-card/70 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={t("Open navigation")}
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
            >
              <MaterialSymbol name="menu" size={20} />
            </button>
            <div className="brand-control min-w-0 flex-1">
              <BrandSwitcher />
            </div>
            <QuickPricing />
            {brand && <Inbox />}
            {brand && <GenerationActivity key={brand.id} brandId={brand.id} />}
            {balance && (
              <div className="hidden @[30rem]/chrome:contents md:contents">
                {balance}
              </div>
            )}
            {!isMobile && (
              <>
                <HeaderDateTime className="hidden @[48rem]/chrome:flex" />
                <LanguageSwitcher compact />
                <Appearance />
              </>
            )}
            {/* Account lives in the sidebar footer on desktop; top bar repeats
                it only on mobile — exactly one instance per view */}
            {isMobile ? <User user={user} compact /> : null}
          </header>

          {/* Content */}
          <main
            id="workspace"
            tabIndex={-1}
            className="min-w-0 flex-1 px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:px-3 md:py-8 lg:px-5"
          >
            <div data-app-content className="@container w-full">
              <PlanContext>
                <Outlet key={brand?.id} />
              </PlanContext>
            </div>
          </main>
          {isMobile && (
            <nav
              aria-label={t("Quick access")}
              className="apple-glass quick-nav fixed inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-md grid-cols-5 rounded-[26px] border p-1.5 shadow-[var(--card-ring),var(--card-shadow-hover)]"
            >
              {(
                [
                  ["/", "dashboard", "Home"],
                  ["/products", "diamond", "Products"],
                  ["/studio", "auto_awesome", "Studio"],
                  ["/content", "description", "Library"],
                  ["/planner", "calendar_month", "Calendar"],
                ] as const
              ).map(([to, icon, label]) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: to === "/", includeSearch: false }}
                  className="nav-destination apple-press relative isolate flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-[18px] text-[11px] font-medium text-muted-foreground aria-[current]:font-bold aria-[current]:text-primary"
                >
                  <span aria-hidden="true" className="nav-highlight" />
                  <span className="grid size-7 place-items-center rounded-full">
                    <MaterialSymbol name={icon} size={22} />
                  </span>
                  {t(label)}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>

      {/* Mobile drawer */}
      <Drawer
        anchor="left"
        open={mobileOpen}
        transitionDuration={reduceMotion ? 0 : { enter: 220, exit: 160 }}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            "aria-label": t("Main navigation"),
            dir,
            sx: {
              width: "min(18rem, 100vw)",
              bgcolor: "var(--background)",
              overflow: "hidden",
            },
          },
        }}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-border/70 bg-sidebar px-4 py-2">
          <div className="me-auto min-w-0">{balance}</div>
          <LanguageSwitcher compact />
          <Appearance />
        </div>
        <GlassSidebar
          collapsed={false}
          inDrawer
          onClose={() => setMobileOpen(false)}
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>
    </div>
  )
}

export default CanvasShell
