import { Link as RouterLink } from "@tanstack/react-router"
import {
  Camera,
  FileText,
  Gem,
  Home,
  Images,
  Palette,
  Share2,
  Upload,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

import { BrandSwitcher } from "@/components/Brand/BrandSwitcher"
import { Logo } from "@/components/Common/Logo"
import { useI18n } from "@/i18n"

type Item = { icon: LucideIcon; title: string; path: string }
type Group = { label: string; items: Item[] }

export function useSidebarItems(
  t: (key: string) => string,
  isSuperuser: boolean,
): Group[] {
  const groups: Group[] = [
    {
      label: t("Workspace"),
      items: [
        { icon: Home, title: t("Dashboard"), path: "/" },
        { icon: Camera, title: t("Studio"), path: "/studio" },
      ],
    },
    {
      label: t("Catalog"),
      items: [
        { icon: Upload, title: t("Brand Import"), path: "/brand/import" },
        { icon: Images, title: t("Brand Assets"), path: "/brand/assets" },
        { icon: Palette, title: t("Brand Profile"), path: "/brand/profile" },
        { icon: UserRound, title: t("Models"), path: "/models" },
        { icon: Gem, title: t("Products"), path: "/products" },
      ],
    },
    {
      label: t("House"),
      items: [
        { icon: FileText, title: t("Content"), path: "/content" },
        { icon: Share2, title: t("Social"), path: "/social" },
        { icon: Users, title: t("Team"), path: "/team" },
      ],
    },
  ]

  if (isSuperuser) {
    groups[2].items.push({ icon: Users, title: t("Admin"), path: "/admin" })
  }

  return groups
}

function NavItem({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: Item
  active: boolean
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <RouterLink
      to={item.path}
      onClick={onNavigate}
      title={collapsed ? item.title : undefined}
      className={cn(
        "group/item relative flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-sm text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
        collapsed && "justify-center px-0",
        active &&
          "bg-card font-medium text-foreground shadow-[0_1px_6px_rgba(160,120,60,0.10)]",
      )}
    >
      {active && (
        <span
          aria-hidden
          className="anim-draw absolute start-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-e-full bg-primary"
        />
      )}
      <item.icon className="size-4 shrink-0" aria-hidden />
      <span
        className={cn(
          "truncate",
          collapsed && "hidden",
        )}
      >
        {item.title}
      </span>
    </RouterLink>
  )
}

function SidebarContentInner({
  groups,
  currentPath,
  collapsed,
  onNavigate,
}: {
  groups: Group[]
  currentPath: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <div className="flex flex-col gap-1 overflow-y-auto px-3 pb-4">
      {groups.map((group) => (
        <div key={group.label} className="mb-1">
          <p
            className={cn(
              "px-3.5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-primary/80",
              collapsed && "text-center",
            )}
          >
            {collapsed ? "•" : group.label}
          </p>
          <nav aria-label={group.label} className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavItem
                key={item.title}
                item={item}
                active={currentPath === item.path}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </nav>
        </div>
      ))}
    </div>
  )
}

/**
 * Atelier sidebar: grouped (Workspace / Catalog / House), collapsible to an
 * icon rail on desktop, swipeable drawer on mobile. `data-collapsed` drives
 * the icon-only mode; direction follows the document dir automatically.
 */
export function AtelierSidebar({
  groups,
  currentPath,
  collapsed,
  onNavigate,
}: {
  groups: Group[]
  currentPath: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  const { dir } = useI18n()

  return (
    <aside
      dir={dir}
      data-collapsed={collapsed}
      className="group sticky top-0 hidden h-svh w-[248px] shrink-0 flex-col border-e border-sidebar-border bg-sidebar transition-[width] duration-200 data-[collapsed=true]:w-[64px] md:flex"
    >
      <div className="flex items-center gap-2 px-4 pb-3 pt-5 group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0">
        <Logo variant="responsive" />
      </div>
      <div className="px-3 pb-3 group-data-[collapsed=true]:px-1">
        <BrandSwitcher />
      </div>
      <SidebarContentInner
        groups={groups}
        currentPath={currentPath}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />
    </aside>
  )
}

export { SidebarContentInner as AtelierSidebarNav }
