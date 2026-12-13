import { Link as RouterLink, useRouterState } from "@tanstack/react-router"
import { useState } from "react"

import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { User } from "@/components/Sidebar/User"
import useAuth from "@/hooks/useAuth"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

type NavItem = { icon: string; label: string; path: string }

const primaryNav = (t: (k: string) => string): NavItem[] => [
  { icon: "dashboard", label: t("Dashboard"), path: "/" },
  { icon: "auto_awesome", label: t("Studio"), path: "/studio" },
  { icon: "diamond", label: t("Products"), path: "/products" },
  { icon: "description", label: t("Content"), path: "/content" },
  { icon: "calendar_month", label: t("Content calendar"), path: "/planner" },
  { icon: "token", label: t("Studio credits"), path: "/credits" },
  { icon: "share", label: t("Social"), path: "/social" },
  { icon: "group", label: t("Team"), path: "/team" },
]

const brandNav = (t: (k: string) => string): NavItem[] => [
  { icon: "upload", label: t("Brand Import"), path: "/brand/import" },
  { icon: "photo_library", label: t("Brand Assets"), path: "/brand/assets" },
  { icon: "palette", label: t("Brand Profile"), path: "/brand/profile" },
  { icon: "person", label: t("Models"), path: "/models" },
]

/**
 * change_v3 sidebar — pin-style dark glass (docs/design reference:
 * "Navbar Design" pin): labels + expandable Brand group + dashed CTA +
 * profile footer; collapses to an icon rail. Always-dark surface.
 */
export function GlassSidebar({
  collapsed,
  onToggleCollapse,
  onNavigate,
  inDrawer = false,
}: {
  collapsed: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  inDrawer?: boolean
}) {
  const { t } = useI18n()
  const { user } = useAuth()
  const currentPath = useRouterState({ select: (s) => s.location.pathname })
  // Group defaults open (matches the reference pin and keeps sub-pages reachable)
  const [open, setOpen] = useState(true)

  const isActive = (path: string) =>
    path === "/" ? currentPath === "/" : currentPath.startsWith(path)

  const item = (n: NavItem, superOnly = false) => {
    if (superOnly && !user?.is_superuser) return null
    const active = isActive(n.path)
    return (
      <RouterLink
        key={n.path}
        to={n.path}
        onClick={onNavigate}
        title={collapsed ? n.label : undefined}
        aria-label={n.label}
        className={cn(
          "group/item relative flex items-center gap-3 rounded-xl text-[13.5px] outline-none transition-all duration-200",
          "focus-visible:ring-2 focus-visible:ring-[var(--gold-hi)]/60",
          collapsed ? "size-11 justify-center" : "px-3.5 py-2.5",
          active
            ? "bg-gradient-to-r from-[rgba(232,179,59,.22)] to-[rgba(232,179,59,.08)] font-semibold text-white"
            : "font-medium text-[#b8b1a6] hover:bg-white/[.06] hover:text-white",
        )}
      >
        {active && (
          <span
            aria-hidden
            className="anim-draw absolute start-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-e-full bg-[var(--gold-hi)]"
          />
        )}
        <MaterialSymbol
          name={n.icon}
          size={19}
          fill={active}
          className={cn(active ? "text-[var(--gold-hi)]" : "")}
        />
        <span className={cn("truncate", collapsed && "hidden")}>{n.label}</span>
      </RouterLink>
    )
  }

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "sticky top-6 z-10 flex h-[calc(100svh-3rem)] shrink-0 flex-col overflow-hidden rounded-3xl",
        "border border-white/[.08] text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,.55)]",
        "bg-[linear-gradient(180deg,rgba(35,30,25,.92),rgba(23,19,15,.96))] backdrop-blur-xl",
        "transition-[width] duration-300",
        collapsed ? "w-[76px]" : "w-[248px]",
        inDrawer ? "sticky" : "hidden md:flex",
      )}
    >
      {/* Logo + collapse */}
      <div
        className={cn(
          "flex pb-3 pt-4",
          collapsed
            ? "flex-col items-center gap-2 px-2"
            : "items-center gap-3 px-4",
        )}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold-hi)] to-[var(--gold-lo)]">
          <MaterialSymbol
            name="diamond"
            size={17}
            fill
            className="text-white"
          />
        </div>
        {!collapsed && (
          <span className="display truncate text-[16px] text-[#fafaf9]">
            {t("Zarnegar")}
          </span>
        )}
        {onToggleCollapse && !inDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t("Toggle sidebar")}
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full",
              "border border-white/[.12] text-[#b8b1a6] transition-all duration-300",
              "hover:border-[var(--gold-hi)]/50 hover:text-white",
              !collapsed && "ms-auto",
            )}
          >
            <MaterialSymbol
              name={collapsed ? "chevron_right" : "chevron_left"}
              size={16}
              className="rtl-flip"
            />
          </button>
        )}
      </div>
      <div className="mx-4 h-px bg-white/[.08]" />

      {/* Primary nav */}
      <nav
        aria-label={t("Dashboard")}
        className="sidebar-scroll flex flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 pb-2 pt-3"
      >
        {primaryNav(t).map((n) => item(n))}
        {user?.is_superuser
          ? item(
              {
                icon: "admin_panel_settings",
                label: t("Admin"),
                path: "/admin",
              },
              true,
            )
          : null}

        {/* Expandable Brand group with tree connector */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          title={collapsed ? t("Brands") : undefined}
          className={cn(
            "group/item relative mt-1 flex items-center gap-3 rounded-xl text-[13.5px] outline-none transition-all duration-200",
            "focus-visible:ring-2 focus-visible:ring-[var(--gold-hi)]/60",
            collapsed ? "size-11 justify-center" : "px-3.5 py-2.5",
            open ||
              currentPath.startsWith("/brand") ||
              currentPath.startsWith("/models")
              ? "font-semibold text-white"
              : "font-medium text-[#b8b1a6] hover:bg-white/[.06] hover:text-white",
          )}
        >
          <MaterialSymbol name="storefront" size={19} />
          <span
            className={cn("flex-1 truncate text-start", collapsed && "hidden")}
          >
            {t("Brands")}
          </span>
          {!collapsed && (
            <MaterialSymbol
              name="expand_more"
              size={18}
              className={cn(
                "text-[#8a857c] transition-transform duration-300",
                open && "rotate-180",
              )}
            />
          )}
        </button>
        <div
          className={cn(
            "grid transition-[grid-template-rows] duration-300",
            open && !collapsed ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            {/* Silk thread: fades at both ends instead of a hard hairline */}
            <div className="relative ms-7 flex flex-col gap-0.5 py-1.5">
              <span
                aria-hidden
                className="absolute start-0 top-0 bottom-0 w-px rounded-full bg-gradient-to-b from-transparent via-white/[.14] to-transparent"
              />
              {brandNav(t).map((n) => {
                const active = isActive(n.path)
                return (
                  <RouterLink
                    key={n.path}
                    to={n.path}
                    onClick={onNavigate}
                    className={cn(
                      "relative flex items-center rounded-xl px-3 py-2 text-[13px] outline-none transition-colors duration-200",
                      "focus-visible:ring-2 focus-visible:ring-[var(--gold-hi)]/60",
                      active
                        ? "bg-white/[.08] font-semibold text-white"
                        : "text-[#b8b1a6] hover:text-white",
                    )}
                  >
                    {/* Bead on the thread — pearl glow when active */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -start-[17px] top-1/2 -translate-y-1/2 rounded-full transition-all duration-300",
                        active
                          ? "size-2 bg-[var(--gold-hi)] shadow-[0_0_0_4px_rgba(232,179,59,.16)]"
                          : "size-1.5 bg-[#6b6558]",
                      )}
                    />
                    {n.label}
                  </RouterLink>
                )
              })}
            </div>
          </div>
        </div>
      </nav>

      <div className="mx-4 h-px bg-white/[.08]" />

      <div className="mt-auto" />
      {/* Account — the one place for identity (top bar repeats it only on mobile) */}
      <div
        className={cn(
          "border-t border-white/[.08]",
          collapsed ? "flex justify-center py-3" : "px-3 py-3",
        )}
      >
        <User user={user} compact={collapsed} />
      </div>
    </aside>
  )
}

export default GlassSidebar
