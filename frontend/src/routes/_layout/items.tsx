import { createFileRoute, redirect } from "@tanstack/react-router"

// The jewelry product catalog is the app's catalog. The template API and its
// records stay available to existing integrations.
export const Route = createFileRoute("/_layout/items")({
  beforeLoad: () => {
    throw redirect({ to: "/products", replace: true })
  },
})
