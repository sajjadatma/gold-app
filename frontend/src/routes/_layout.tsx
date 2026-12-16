import { createFileRoute, redirect } from "@tanstack/react-router"

import { CanvasShell } from "@/components/Shell/CanvasShell"
import { UserLocaleSync } from "@/components/UserSettings/UserLocaleSync"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import { BrandProvider } from "@/hooks/useBrand"

/** Applies the signed-in user's locale profile to the running UI. */
function UserLocaleSyncBridge() {
  const { user } = useAuth()
  return <UserLocaleSync user={user} />
}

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
      <UserLocaleSyncBridge />
      <CanvasShell />
    </BrandProvider>
  )
}
