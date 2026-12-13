import Drawer from "@mui/material/Drawer"
import { Outlet } from "@tanstack/react-router"
import { useCallback, useState } from "react"
import { Appearance } from "@/components/Common/Appearance"
import { BreakUiToggle } from "@/components/Common/BreakUiToggle"
import { Footer } from "@/components/Common/Footer"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { GlassSidebar } from "@/components/Shell/GlassSidebar"
import { User } from "@/components/Sidebar/User"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { useIsMobile } from "@/hooks/useMobile"
import { useI18n } from "@/i18n"
import { useDataMode, worstBrands, worstUser } from "@/utils/worstCase"

const STORAGE_KEY = "canvas-sidebar-collapsed"

/**
 * change_v3 shell: porcelain ground with living gradient, ONE navigation —
 * the pin-style glass sidebar (primary + expandable Brand group + CTA +
 * profile footer). The top bar keeps logo, language, theme, user only.
 * Testids (theme-button, light-mode, dark-mode, user-menu) preserved.
 */
export function CanvasShell() {
  const { user: authUser } = useAuth()
  const { dir } = useI18n()
  const { brand } = useBrand()
  const mode = useDataMode()
  const user = mode === "worst" ? worstUser : authUser
  const displayName =
    mode === "worst" ? worstBrands[3].name : (brand?.name ?? "")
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

  const anchor = dir === "rtl" ? "right" : "left"

  return (
    <div className="relative min-h-svh bg-background">
      {/* Living gradient — clipped in its own layer so the drifting blobs
          never create document scrollbars (and sticky keeps working) */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient">
          <div className="blob blob-b1" />
          <div className="blob blob-b2" />
          <div className="blob blob-b3" />
        </div>
      </div>

      {/* break-ui dev toggle */}
      <BreakUiToggle />

      <div className="relative z-[1] mx-auto flex min-h-svh max-w-[1500px] gap-4 p-4 md:p-6">
        {/* Pin-style glass sidebar (desktop) */}
        <GlassSidebar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          overrideUser={mode === "worst" ? worstUser : undefined}
        />

        {/* The canvas */}
        <div className="flex min-w-0 flex-1 flex-col rounded-3xl border border-border bg-card shadow-[0_24px_70px_-36px_rgba(28,25,23,.35)]">
          {/* Top bar — actions only, no nav (sidebar owns navigation) */}
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 rounded-t-3xl border-b border-border bg-card/95 px-4 backdrop-blur-sm">
            <button
              type="button"
              className="rounded-full p-2 text-muted-foreground outline-none transition-colors hover:bg-muted md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={dir === "rtl" ? "فتح القائمة" : "Open menu"}
            >
              <MaterialSymbol name="menu" size={20} />
            </button>
            <div className="hidden min-w-0 items-center gap-2 md:flex">
              <span className="truncate text-sm font-medium text-muted-foreground">
                {displayName}
              </span>
            </div>
            <div className="flex-1" />
            <LanguageSwitcher compact />
            <Appearance />
            {/* Account lives in the sidebar footer on desktop; top bar repeats
                it only on mobile — exactly one instance per view */}
            {isMobile ? <User user={user} /> : null}
          </header>

          {/* Content */}
          <main className="flex-1 p-5 md:p-7">
            <div className="mx-auto w-full max-w-[1200px]">
              <Outlet />
            </div>
          </main>
          <Footer />
        </div>
      </div>

      {/* Mobile drawer */}
      <Drawer
        anchor={anchor}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{ paper: { sx: { width: 272, bgcolor: "transparent" } } }}
      >
        <div className="h-full bg-transparent p-0">
          <GlassSidebar
            collapsed={false}
            inDrawer
            onNavigate={() => setMobileOpen(false)}
          />
        </div>
      </Drawer>
    </div>
  )
}

export default CanvasShell
