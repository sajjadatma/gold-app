import { Link as RouterLink, useRouterState } from "@tanstack/react-router"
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
  const { t } = useI18n()
  const { brand } = useBrand()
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
          "apple-press relative flex min-w-0 shrink-0 items-center gap-3 overflow-hidden rounded-full px-3.5 text-sm outline-none motion-reduce:transition-none",
          inDrawer ? "min-h-11" : "min-h-10",
          "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--gold-hi)]",
          active
            ? "bg-[var(--sidebar-accent)] font-bold text-[var(--sidebar-accent-foreground)] shadow-[inset_0_0_0_1px_rgba(129,89,22,0.08)]"
            : "text-muted-foreground hover:bg-muted/75 hover:text-foreground",
        )}
      >
        <MaterialSymbol
          name={n.icon}
          size={19}
          fill={active}
          className={cn("shrink-0", active && "text-primary")}
        />
        <span aria-hidden={collapsed} className="sidebar-label truncate">
          {label}
        </span>
      </RouterLink>
    )
  }

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "z-10 shrink-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground",
        !inDrawer && "sidebar-rail",
        inDrawer
          ? "flex min-h-0 w-full flex-1"
          : "apple-glass sticky top-4 hidden h-[calc(100svh-2rem)] rounded-[26px] border shadow-[var(--card-ring),var(--card-shadow-hover)] md:flex",
        !inDrawer && (collapsed ? "w-[74px]" : "w-[244px]"),
      )}
    >
      {/* Logo + collapse */}
      <div
        className={cn(
          "flex shrink-0 items-center",
          inDrawer ? "gap-3 pb-2 pt-3" : "sidebar-header h-[72px] px-4",
        )}
      >
        <div
          aria-hidden={collapsed}
          className="sidebar-label flex min-w-0 items-center gap-3 overflow-hidden"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary-container)] text-primary">
            <MaterialSymbol name="diamond" size={20} fill />
          </div>
          <span className="font-heading truncate text-[20px] font-extrabold tracking-[-0.03em] text-foreground">
            {t("Zarnegar")}
          </span>
        </div>
        {onToggleCollapse && !inDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t("Toggle sidebar")}
            aria-expanded={!collapsed}
            className={cn(
              "apple-press ms-auto flex size-11 shrink-0 items-center justify-center rounded-full",
              "border border-border/70 bg-card/65 text-muted-foreground transition-colors",
              "focus-visible:ring-2 focus-visible:ring-[var(--gold-hi)]",
              "hover:border-border hover:bg-card hover:text-foreground",
            )}
          >
            <MaterialSymbol
              name="chevron_left"
              size={16}
              className="rtl-flip sidebar-chevron"
            />
          </button>
        )}
        {inDrawer && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close navigation")}
            className="ms-auto flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--gold-hi)]"
          >
            <MaterialSymbol name="close" />
          </button>
        )}
      </div>

      <nav
        aria-label={t("Main navigation")}
        className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-3 pb-2 pt-1"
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
            className={index > 0 ? "sidebar-group" : undefined}
          >
            <p
              aria-hidden={collapsed}
              className="sidebar-heading truncate px-3.5 text-[11px] leading-4 font-semibold text-muted-foreground"
            >
              {t(group.label)}
            </p>
            <div className="grid gap-1">{group.items.map(item)}</div>
          </div>
        ))}
      </nav>

      {brand && inDrawer && (
        <div className="shrink-0 border-t border-border/70 px-3 py-1">
          {item({ icon: "token", path: "/credits", label: "Studio credits" })}
        </div>
      )}

      {!inDrawer && (
        <div
          className={cn(
            "shrink-0 border-t border-border/70 py-2",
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
