import { createFileRoute, redirect } from "@tanstack/react-router"

// Old bookmarks lead to the current publishing workflow.
export const Route = createFileRoute("/_layout/social/")({
  beforeLoad: () => {
    throw redirect({ to: "/content", replace: true })
  },
})
