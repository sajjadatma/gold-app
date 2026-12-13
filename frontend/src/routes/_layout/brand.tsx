import { createFileRoute, Outlet } from "@tanstack/react-router"
import { BrandSectionNav } from "@/components/Brand/BrandSectionNav"

export const Route = createFileRoute("/_layout/brand")({
  component: () => (
    <div className="space-y-5">
      <BrandSectionNav />
      <Outlet />
    </div>
  ),
})
