import { Outlet, useRouterState } from "@tanstack/react-router"
import Drawer from "@mui/material/Drawer"
import { useCallback, useState } from "react"

import { BrandSwitcher } from "@/components/Brand/BrandSwitcher"
import { Footer } from "@/components/Common/Footer"
import { Logo } from "@/components/Common/Logo"
import {
  AtelierSidebarNav,
  AtelierSidebar,
  useSidebarItems,
} from "@/components/Shell/AtelierSidebar"
import { TopBar } from "@/components/Shell/TopBar"
import useAuth from "@/hooks/useAuth"
import { useI18n } from "@/i18n"

const STORAGE_KEY = "atelier-sidebar-collapsed"

/**
 * Atelier shell: grouped collapsible sidebar + top bar + content area.
 * Sidebar sits first in DOM order, so RTL direction flips it automatically.
 */
export function AtelierShell() {
  const { user } = useAuth()
  const { t, dir } = useI18n()
  const currentPath = useRouterState({ select: (s) => s.location.pathname })

  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(STORAGE_KEY) === "1",
  )
  const [mobileOpen, setMobileOpen] = useState(false)

  const groups = useSidebarItems(t, Boolean(user?.is_superuser))

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      localStorage.setItem(STORAGE_KEY, prev ? "0" : "1")
      return !prev
    })
  }, [])

  const anchor = dir === "rtl" ? "right" : "left"

  return (
    <div className="flex min-h-svh bg-background">
      <AtelierSidebar
        groups={groups}
        currentPath={currentPath}
        collapsed={collapsed}
      />
      <Drawer
        anchor={anchor}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{
          paper: { sx: { width: 272, bgcolor: "var(--sidebar)" } },
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-2 px-4 pb-3 pt-5">
            <Logo variant="full" />
          </div>
          <div className="px-3 pb-3">
            <BrandSwitcher />
          </div>
          <AtelierSidebarNav
            groups={groups}
            currentPath={currentPath}
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
          />
        </div>
      </Drawer>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          onOpenMobile={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-6 md:p-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

export default AtelierShell
