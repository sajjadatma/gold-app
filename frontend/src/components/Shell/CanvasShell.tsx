import Drawer from "@mui/material/Drawer"
import {
  Outlet,
  Link as RouterLink,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router"
import { useState } from "react"
import { Appearance } from "@/components/Common/Appearance"
import { Footer } from "@/components/Common/Footer"
import { LanguageSwitcher } from "@/components/Common/LanguageSwitcher"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { User } from "@/components/Sidebar/User"
import useAuth from "@/hooks/useAuth"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

type NavItem = {
  icon: string
  label: string
  path: string
  superOnly?: boolean
}

/* Primary destinations only — the pill nav must never overflow (UX rule:
   overloaded nav is an anti-pattern). Brand sub-pages live in the icon rail. */
const pillNav = (t: (k: string) => string): NavItem[] => [
  { icon: "dashboard", label: t("Dashboard"), path: "/" },
  { icon: "auto_awesome", label: t("Studio"), path: "/studio" },
  { icon: "diamond", label: t("Products"), path: "/products" },
  { icon: "description", label: t("Content"), path: "/content" },
  { icon: "share", label: t("Social"), path: "/social" },
  { icon: "group", label: t("Team"), path: "/team" },
]

const railNav = (t: (k: string) => string): NavItem[] => pillNav(t)

const railCatalog = (t: (k: string) => string): NavItem[] => [
  { icon: "upload", label: t("Brand Import"), path: "/brand/import" },
  { icon: "photo_library", label: t("Brand Assets"), path: "/brand/assets" },
  { icon: "palette", label: t("Brand Profile"), path: "/brand/profile" },
  { icon: "person", label: t("Models"), path: "/models" },
]

/**
 * change_v2 shell: porcelain ground with a living gradient, one white canvas
 * containing the top bar (logo pill + pill nav + actions) and a floating icon
 * rail. Testids (theme-button, light-mode, dark-mode, user-menu) preserved.
 */
export function CanvasShell() {
  const { user } = useAuth()
  const { t, dir } = useI18n()
  const navigate = useNavigate()
  const currentPath = useRouterState({ select: (s) => s.location.pathname })
  const [mobileOpen, setMobileOpen] = useState(false)

  const nav = pillNav(t)
  const rail = railNav(t).concat(
    user?.is_superuser
      ? [{ icon: "admin_panel_settings", label: t("Admin"), path: "/admin" }]
      : [],
  )
  const pillItems = user?.is_superuser
    ? [
        ...nav,
        { icon: "admin_panel_settings", label: t("Admin"), path: "/admin" },
      ]
    : nav
  const anchor = dir === "rtl" ? "right" : "left"

  const isActive = (path: string) =>
    path === "/" ? currentPath === "/" : currentPath.startsWith(path)

  const railIcon = (item: NavItem, extra?: string) => (
    <button
      key={item.path}
      type="button"
      title={item.label}
      aria-label={item.label}
      onClick={() => navigate({ to: item.path })}
      className={cn(
        "flex size-10 items-center justify-center rounded-full transition-all duration-200",
        "hover:bg-muted hover:scale-110",
        isActive(item.path)
          ? "bg-primary text-primary-foreground shadow-[0_4px_10px_-4px_rgba(28,25,23,.5)]"
          : "text-muted-foreground",
        extra,
      )}
    >
      <MaterialSymbol name={item.icon} size={19} fill={isActive(item.path)} />
    </button>
  )

  /* Catalog sub-pages: real links (single instance, safe for a11y + tests) */
  const railLink = (item: NavItem, extra?: string) => (
    <RouterLink
      key={item.path}
      to={item.path}
      title={item.label}
      aria-label={item.label}
      className={cn(
        "flex size-10 items-center justify-center rounded-full transition-all duration-200",
        "hover:bg-muted hover:scale-110",
        isActive(item.path)
          ? "bg-primary text-primary-foreground shadow-[0_4px_10px_-4px_rgba(28,25,23,.5)]"
          : "text-muted-foreground",
        extra,
      )}
    >
      <MaterialSymbol name={item.icon} size={19} fill={isActive(item.path)} />
    </RouterLink>
  )

  return (
    <div className="scene relative min-h-svh bg-background">
      {/* Living gradient — clipped in its own layer so the drifting blobs
          never create document scrollbars (and sticky keeps working) */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="ambient">
          <div className="blob blob-b1" />
          <div className="blob blob-b2" />
          <div className="blob blob-b3" />
        </div>
      </div>

      <div className="relative z-[1] mx-auto flex min-h-svh max-w-[1500px] gap-4 p-4 md:p-6">
        {/* Floating icon rail (desktop) */}
        <aside className="sticky top-6 hidden h-fit shrink-0 flex-col items-center gap-2.5 rounded-3xl border border-border bg-card px-1.5 py-3 shadow-[0_12px_34px_-20px_rgba(28,25,23,.35)] md:flex">
          {rail.map((item) => railIcon(item))}
          <div className="my-1 h-px w-6 bg-border" />
          {railCatalog(t).map((item) => railLink(item))}
          <div className="my-1 h-px w-6 bg-border" />
          <button
            type="button"
            title={t("Help")}
            aria-label={t("Help")}
            className="flex size-10 items-center justify-center rounded-full text-muted-foreground transition-all duration-200 hover:bg-muted"
          >
            <MaterialSymbol name="help" size={19} />
          </button>
        </aside>

        {/* The canvas */}
        <div className="flex min-w-0 flex-1 flex-col rounded-3xl border border-border bg-card shadow-[0_24px_70px_-36px_rgba(28,25,23,.35)]">
          {/* Top bar */}
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 rounded-t-3xl border-b border-border bg-card/95 px-4 backdrop-blur-sm">
            <button
              type="button"
              className="rounded-full p-2 text-muted-foreground outline-none transition-colors hover:bg-muted md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label={dir === "rtl" ? "فتح القائمة" : "Open menu"}
            >
              <MaterialSymbol name="menu" size={20} />
            </button>
            <div className="hidden min-w-0 items-center gap-2.5 rounded-full border border-border py-1 pl-1 pr-4 md:flex">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold-hi)] to-[var(--gold-lo)]">
                <MaterialSymbol
                  name="diamond"
                  size={16}
                  fill
                  className="text-white"
                />
              </div>
              <span className="font-heading truncate text-[15px] font-semibold">
                Gold Studio
              </span>
            </div>
            <nav
              aria-label={t("Dashboard")}
              className="hidden items-center gap-0.5 rounded-full border border-border bg-muted p-1 lg:flex"
            >
              {pillItems.map((item) => (
                <RouterLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium transition-all duration-200",
                    isActive(item.path)
                      ? "bg-primary font-semibold text-primary-foreground shadow-[0_4px_12px_-4px_rgba(28,25,23,.45)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <MaterialSymbol
                    name={item.icon}
                    size={17}
                    fill={isActive(item.path)}
                  />
                  {item.label}
                </RouterLink>
              ))}
            </nav>
            <div className="flex-1" />
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-full border border-border bg-transparent text-muted-foreground transition-colors hover:bg-muted md:hidden"
              aria-label={t("Dashboard")}
              onClick={() => setMobileOpen(true)}
            >
              <MaterialSymbol name="dashboard" size={18} />
            </button>
            <LanguageSwitcher compact />
            <Appearance />
            <User user={user} />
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
        slotProps={{ paper: { sx: { width: 272, bgcolor: "var(--card)" } } }}
      >
        <div className="flex h-full flex-col p-3">
          <div className="flex items-center gap-2.5 px-2 pb-3 pt-2">
            <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold-hi)] to-[var(--gold-lo)]">
              <MaterialSymbol
                name="diamond"
                size={17}
                fill
                className="text-white"
              />
            </div>
            <span className="font-heading text-[15px] font-semibold">
              Gold Studio
            </span>
          </div>
          <nav className="flex flex-col gap-1">
            {rail.map((item) => (
              <RouterLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isActive(item.path)
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                <MaterialSymbol
                  name={item.icon}
                  size={19}
                  fill={isActive(item.path)}
                />
                {item.label}
              </RouterLink>
            ))}
          </nav>
        </div>
      </Drawer>
    </div>
  )
}

export default CanvasShell
