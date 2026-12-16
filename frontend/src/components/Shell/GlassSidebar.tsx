import { useQuery } from "@tanstack/react-query"
import { Link as RouterLink, useRouterState } from "@tanstack/react-router"
import { ZarnegarService } from "@/client"
import { MaterialSymbol } from "@/components/Common/MaterialSymbol"
import { User } from "@/components/Sidebar/User"
import useAuth from "@/hooks/useAuth"
import { useBrand } from "@/hooks/useBrand"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

type NavItem = { icon: string; label: string; path: string }
type NavGroup = { label: string; items: NavItem[] }

const home: NavItem = { icon: "dashboard", label: "Home", path: "/" }
const products: NavItem = {
  icon: "diamond",
  label: "Products",
  path: "/products",
}
const studio: NavItem = {
  icon: "auto_awesome",
  label: "Studio",
  path: "/studio",
}
const models: NavItem = { icon: "person", label: "Models", path: "/models" }
const library: NavItem = {
  icon: "description",
  label: "Library",
  path: "/content",
}
const calendar: NavItem = {
  icon: "calendar_month",
  label: "Calendar",
  path: "/planner",
}
const brandProfile: NavItem = {
  icon: "palette",
  label: "Brand Profile",
  path: "/brand/profile",
}
const brandAssets: NavItem = {
  icon: "photo_library",
  label: "Assets",
  path: "/brand/assets",
}
const brandImport: NavItem = {
  icon: "upload_file",
  label: "Import",
  path: "/brand/import",
}
const team: NavItem = { icon: "group", label: "Team", path: "/team" }
const account: NavItem = {
  icon: "manage_accounts",
  label: "Account settings",
  path: "/settings",
}

const admin: NavItem = {
  icon: "admin_panel_settings",
  label: "Admin",
  path: "/admin",
}

export function GlassSidebar({
  collapsed,
  onToggleCollapse,
  onNavigate,
  onClose,
  inDrawer = false,
}: {
  collapsed: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  onClose?: () => void
  inDrawer?: boolean
}) {
  const { t, formatNumber, language } = useI18n()
  const { brand } = useBrand()
  const credits = useQuery({
    queryKey: ["credits", brand?.id, 0],
    enabled: !!brand,
    queryFn: async () =>
      (
        await ZarnegarService.readCredits({
          path: { brand_id: brand?.id ?? "" },
          query: { offset: 0 },
        })
      ).data,
  })
  const { user } = useAuth()
  const currentPath = useRouterState({ select: (s) => s.location.pathname })
  const isActive = (path: string) => {
    return (
      currentPath === path ||
      (path !== "/" && currentPath.startsWith(`${path}/`))
    )
  }
  const item = (n: NavItem) => {
    const label = t(n.label)
    const active = isActive(n.path)
    return (
      <RouterLink
        key={n.path}
        to={n.path}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
        aria-label={n.path === "/" ? `${label} · ${t("Dashboard")}` : label}
        aria-current={
          currentPath.replace(/\/$/, "") === n.path.replace(/\/$/, "")
            ? "page"
            : active
              ? "location"
              : undefined
        }
        className={cn(
          "relative flex min-h-11 shrink-0 items-center gap-3 rounded-lg text-sm outline-none transition-colors motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--gold-hi)]",
          collapsed ? "w-11 justify-center" : "px-3",
          active
            ? "bg-white/10 font-semibold text-white"
            : "text-[#d2c9bd] hover:bg-white/[.07] hover:text-white",
        )}
      >
        {active && (
          <span
            aria-hidden
            className="absolute start-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-e-full bg-[var(--gold-hi)]"
          />
        )}
        <MaterialSymbol
          name={n.icon}
          size={19}
          fill={active}
          className={cn(active ? "text-[var(--gold-hi)]" : "")}
        />
        <span className={cn("truncate", collapsed && "hidden")}>{label}</span>
      </RouterLink>
    )
  }

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "z-10 shrink-0 flex-col overflow-hidden bg-[#1b1b1d] text-white",
        inDrawer
          ? "flex min-h-0 flex-1 w-full"
          : "sticky top-6 hidden h-[calc(100svh-3rem)] rounded-2xl border border-white/10 md:flex",
        !inDrawer && (collapsed ? "w-[68px]" : "w-[240px]"),
      )}
    >
      {/* Logo + collapse */}
      <div
        className={cn(
          "flex shrink-0 pb-3 pt-4",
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
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              "border border-white/[.12] text-[#d2c9bd] transition-colors",
              "focus-visible:ring-2 focus-visible:ring-[var(--gold-hi)]",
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
        {inDrawer && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close navigation")}
            className="ms-auto flex size-11 shrink-0 items-center justify-center rounded-lg text-[#d2c9bd] hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--gold-hi)]"
          >
            <MaterialSymbol name="close" />
          </button>
        )}
      </div>

      <nav
        aria-label={t("Main navigation")}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-3 pt-2"
      >
        {(
          [
            { label: "Overview", items: [home] },
            { label: "Create", items: [products, studio, models] },
            { label: "Content", items: [library, calendar] },
            { label: "Brand", items: [brandProfile, brandAssets, brandImport] },
            {
              label: "Manage",
              items: user?.is_superuser
                ? [team, account, admin]
                : [team, account],
            },
          ] as NavGroup[]
        ).map((group, index) => (
          <div
            key={group.label}
            className={cn(
              index > 0 && collapsed && "border-t border-white/10 pt-3",
            )}
          >
            {!collapsed && (
              <p
                className={cn(
                  "px-3 pb-1 pt-1 text-[11px] font-bold text-[#8f857a]",
                  language === "fa" ? "tracking-normal" : "tracking-widest",
                )}
              >
                {t(group.label)}
              </p>
            )}
            <div className="grid gap-1">{group.items.map(item)}</div>
          </div>
        ))}
      </nav>

      {brand && (
        <div
          className={cn(
            "shrink-0 border-t border-white/10 py-3",
            collapsed ? "px-2" : "px-3",
          )}
        >
          {item({ icon: "token", path: "/credits", label: "Studio credits" })}
          {!collapsed && credits.data && (
            <p className="px-3 pt-1 text-sm text-[var(--gold-hi)]">
              {t("Available credits")} ·{" "}
              {formatNumber(credits.data.available_units)}
            </p>
          )}
        </div>
      )}

      {!inDrawer && (
        <div
          className={cn(
            "shrink-0 border-t border-white/10 py-3",
            collapsed ? "flex justify-center" : "px-3",
          )}
        >
          <User user={user} compact={collapsed} />
        </div>
      )}
    </aside>
  )
}

export default GlassSidebar
