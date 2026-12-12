import { createFileRoute, redirect } from "@tanstack/react-router"

import { CanvasShell } from "@/components/Shell/CanvasShell"
import { isLoggedIn } from "@/hooks/useAuth"
import { BrandProvider } from "@/hooks/useBrand"

export const Route = createFileRoute("/_layout")({
  component: Layout,
  beforeLoad: async () => {
    if (!isLoggedIn()) {
      throw redirect({
        to: "/login",
      })
    }
  },
})

function Layout() {
  return (
    <BrandProvider>
      <CanvasShell />
    </BrandProvider>
  )
}
