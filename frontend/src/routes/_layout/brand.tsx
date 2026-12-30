import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_layout/brand")({
  beforeLoad: ({ location }) => {
    if (
      location.pathname !== "/brand/profile" &&
      location.pathname !== "/brand/assets"
    )
      throw redirect({ to: "/brand/profile", replace: true })
  },
  component: Outlet,
})
