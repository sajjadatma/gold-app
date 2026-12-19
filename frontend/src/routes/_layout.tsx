import { createFileRoute, redirect } from "@tanstack/react-router"

import { CanvasShell } from "@/components/Shell/CanvasShell"
import { UserLocaleSync } from "@/components/UserSettings/UserLocaleSync"
import useAuth, { ensureSession } from "@/hooks/useAuth"
import { BrandProvider } from "@/hooks/useBrand"
import { queryClient } from "@/query-client"

/** Applies the signed-in user's locale profile to the running UI. */
function UserLocaleSyncBridge() {
  const { user } = useAuth()
  return <UserLocaleSync user={user} />
}

export const Route = createFileRoute("/_layout")({
  component: Layout,
  beforeLoad: async () => {
    const user = await ensureSession(queryClient)
    if (!user) {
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
