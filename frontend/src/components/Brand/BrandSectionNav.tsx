import { Link, useRouterState } from "@tanstack/react-router"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"

export function BrandSectionNav() {
  const { t } = useI18n()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const links = [
    { to: "/brand/profile", label: "Brand Profile" },
    { to: "/brand/import", label: "Brand Import" },
    { to: "/brand/assets", label: "Brand Assets" },
  ] as const
  return (
    <nav aria-label={t("Brand workspace")} className="flex flex-wrap gap-2">
      {links.map(({ to, label }) => {
        const active =
          pathname === to ||
          (to === "/brand/import" && pathname.startsWith("/brand/imports/"))
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-2 text-sm",
              active
                ? "bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted",
            )}
          >
            {t(label)}
          </Link>
        )
      })}
    </nav>
  )
}
