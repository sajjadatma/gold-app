import { Link as RouterLink, useRouterState } from "@tanstack/react-router"
import { useState } from "react"

import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import useAuth from "@/hooks/useAuth"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import type { worstUser } from "@/utils/worstCase"

type NavItem = { icon: string; label: string; path: string }

const primaryNav = (t: (k: string) => string): NavItem[] => [
  { icon: "dashboard", label: t("Dashboard"), path: "/" },
  { icon: "auto_awesome", label: t("Studio"), path: "/studio" },
  { icon: "diamond", label: t("Products"), path: "/products" },
  { icon: "description", label: t("Content"), path: "/content" },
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
  overrideUser,
}: {
  collapsed: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  inDrawer?: boolean
  overrideUser?: typeof worstUser
}) {
  const { t } = useI18n()
  const { user: authUser } = useAuth()
  const user = overrideUser ?? authUser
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
      <div className="flex items-center gap-3 px-4 pb-3 pt-4">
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
            Gold Studio
          </span>
        )}
        {onToggleCollapse && !inDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t("Toggle sidebar")}
            className={cn(
              "ms-auto flex size-7 shrink-0 items-center justify-center rounded-full",
              "border border-white/[.12] text-[#b8b1a6] transition-all duration-300",
              "hover:border-[var(--gold-hi)]/50 hover:text-white",
              collapsed && "rotate-180",
            )}
          >
            <MaterialSymbol
              name={collapsed ? "chevron_right" : "chevron_left"}
              size={16}
            />
          </button>
        )}
      </div>
      <div className="mx-4 h-px bg-white/[.08]" />

      {/* Primary nav */}
      <nav
        aria-label={t("Dashboard")}
        className="flex flex-col gap-1 overflow-y-auto overflow-x-hidden px-3 pb-2 pt-3"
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
            <div className="relative ms-6 flex flex-col gap-0.5 border-s border-white/[.12] py-1 ps-3">
              {brandNav(t).map((n) => {
                const active = isActive(n.path)
                return (
                  <RouterLink
                    key={n.path}
                    to={n.path}
                    onClick={onNavigate}
                    className={cn(
                      "relative flex items-center rounded-lg px-3 py-2 text-[13px] outline-none transition-colors",
                      "focus-visible:ring-2 focus-visible:ring-[var(--gold-hi)]/60",
                      active
                        ? "bg-white/[.08] font-semibold text-white"
                        : "text-[#b8b1a6] hover:text-white",
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden
                        className="absolute -start-[13px] top-1/2 size-[5px] -translate-y-1/2 rounded-full bg-[var(--gold-hi)]"
                      />
                    )}
                    {n.label}
                  </RouterLink>
                )
              })}
            </div>
          </div>
        </div>
      </nav>

      <div className="mx-4 h-px bg-white/[.08]" />

      {/* Dashed CTA — New piece */}
      <div className="px-4 py-4">
        {collapsed ? (
          <RouterLink
            to="/products/new"
            onClick={onNavigate}
            aria-label={t("New piece")}
            className="flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold-hi)] to-[var(--gold-lo)] text-white shadow-[0_8px_20px_-8px_rgba(180,83,9,.6)] transition-transform hover:scale-105"
          >
            <MaterialSymbol name="add" size={20} />
          </RouterLink>
        ) : (
          <RouterLink
            to="/products/new"
            onClick={onNavigate}
            className="group/cta flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/[.18] px-4 py-4 text-[13px] font-semibold text-[#c9c2b6] transition-colors hover:border-[var(--gold-hi)]/60 hover:text-white"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold-hi)] to-[var(--gold-lo)] text-white shadow-[0_8px_20px_-8px_rgba(180,83,9,.6)] transition-transform group-hover/cta:scale-105">
              <MaterialSymbol name="add" size={20} />
            </span>
            {t("New piece")}
          </RouterLink>
        )}
      </div>

      <div className="mt-auto" />
      {/* Profile footer (display; interactive menu lives in the top bar) */}
      <div className="flex items-center gap-3 border-t border-white/[.08] px-4 py-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e8c39e] to-[#c96f4a] text-[12px] font-bold text-white">
          {(user?.full_name || user?.email || "U").charAt(0).toUpperCase()}
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[#fafaf9]">
              {user?.full_name || user?.email || "—"}
            </p>
            {user?.full_name ? (
              <p className="truncate text-[11px] text-[#8a857c]">
                {user?.email}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </aside>
  )
}

export default GlassSidebar
