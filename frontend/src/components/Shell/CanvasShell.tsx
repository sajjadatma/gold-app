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
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(STORAGE_KEY) === "1",
  )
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
    setCollapsed((prev) => {
      localStorage.setItem(STORAGE_KEY, prev ? "0" : "1")
      return !prev
    })
  }, [])

  return (
    <div className="relative min-h-svh bg-background">
      <div className="relative flex min-h-svh w-full gap-6 md:px-5 md:py-4">
        {/* Pin-style glass sidebar (desktop) */}
        <GlassSidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />

        {/* The canvas */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar — actions only, no nav (sidebar owns navigation) */}
          <header className="apple-glass sticky top-0 z-20 flex h-[72px] items-center gap-2 rounded-b-[22px] border-b px-2 max-[380px]:gap-1 max-[380px]:px-1 sm:gap-3 sm:px-5 md:top-3 md:rounded-[22px]">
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
            <div className="min-w-0 flex-1">
              <BrandSwitcher />
            </div>
            {brand && <Inbox />}
            {brand && <GenerationActivity key={brand.id} brandId={brand.id} />}
            {brand && (
              <div className="hidden min-[400px]:contents">
                <HeaderCredit
                  kie={kie.enabled}
                  value={
                    kie.enabled ? kie.value : credits.data?.available_units
                  }
                  loading={kie.enabled ? kie.loading : credits.isLoading}
                />
              </div>
            )}
            {!isMobile && (
              <>
                <HeaderDateTime className="hidden lg:flex" />
                <LanguageSwitcher compact />
                <Appearance />
              </>
            )}
            {/* Account lives in the sidebar footer on desktop; top bar repeats
                it only on mobile — exactly one instance per view */}
            {isMobile ? <User user={user} compact /> : null}
          </header>

          {/* Content */}
          <main className="flex-1 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-5 md:py-8">
            <div data-app-content className="@container w-full">
              <PlanContext>
                <Outlet key={brand?.id} />
              </PlanContext>
            </div>
          </main>
          {isMobile && (
            <nav
              aria-label={t("Quick access")}
              className="apple-glass fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-[26px] border p-1.5 pb-[max(env(safe-area-inset-bottom),6px)] shadow-[var(--card-ring),var(--card-shadow-hover)]"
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
                  className="apple-press flex min-h-14 flex-col items-center justify-center gap-1 rounded-[18px] text-[11px] font-medium text-muted-foreground aria-[current]:bg-secondary aria-[current]:font-bold aria-[current]:text-primary"
                >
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
        <div className="flex shrink-0 items-center gap-2 border-b border-border/70 bg-sidebar px-4 py-1">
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
