import Drawer from "@mui/material/Drawer"
import { Link, Outlet } from "@tanstack/react-router"
import { useCallback, useState } from "react"
import { BrandSwitcher } from "@/components/Brand/BrandSwitcher"
import { Appearance } from "@/components/Common/Appearance"

import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { GlassSidebar } from "@/components/Shell/GlassSidebar"
import { User } from "@/components/Sidebar/User"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { useIsMobile } from "@/hooks/useMobile"
import { useI18n } from "@/i18n"

const STORAGE_KEY = "canvas-sidebar-collapsed"

export function CanvasShell() {
  const { user } = useAuth()
  const { brand } = useBrand()
  const { dir, t } = useI18n()
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(STORAGE_KEY) === "1",
  )
  const [mobileOpen, setMobileOpen] = useState(false)
  const isMobile = useIsMobile()

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      localStorage.setItem(STORAGE_KEY, prev ? "0" : "1")
      return !prev
    })
  }, [])

  return (
    <div className="relative min-h-svh bg-background">
      <div className="relative mx-auto flex min-h-svh max-w-[1600px] gap-6 md:px-6">
        {/* Pin-style glass sidebar (desktop) */}
        <GlassSidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />

        {/* The canvas */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar — actions only, no nav (sidebar owns navigation) */}
          <header className="sticky top-0 z-20 flex h-16 items-center gap-1 border-b border-border bg-background/95 px-2 backdrop-blur-sm sm:gap-3 sm:px-4">
            <button
              type="button"
              className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:hidden"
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
            {!isMobile && (
              <>
                <LanguageSwitcher compact />
                <Appearance />
              </>
            )}
            {/* Account lives in the sidebar footer on desktop; top bar repeats
                it only on mobile — exactly one instance per view */}
            {isMobile ? <User user={user} compact /> : null}
          </header>

          {/* Content */}
          <main className="flex-1 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-1 md:py-8">
            <div className="mx-auto w-full max-w-[1200px]">
              <Outlet key={brand?.id} />
            </div>
          </main>
          {isMobile && (
            <nav
              aria-label={t("Quick access")}
              className="fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)]"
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
                  className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs text-muted-foreground aria-[current]:text-[var(--gold)] aria-[current]:font-bold"
                >
                  <span
                    className={
                      to === "/studio"
                        ? "-mt-3 grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground"
                        : "flex"
                    }
                  >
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
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: {
            "aria-label": t("Main navigation"),
            dir,
            sx: {
              width: "min(18rem, 100vw)",
              bgcolor: "#1b1b1d",
              overflow: "hidden",
            },
          },
        }}
      >
        <div className="flex items-center gap-2 bg-card px-4 py-1 shrink-0">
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
