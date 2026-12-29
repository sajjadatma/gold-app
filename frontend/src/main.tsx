import { QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import ReactDOM from "react-dom/client"
import "./api-client"
import { GlobalRequestIndicator } from "./components/Common/GlobalRequestIndicator"
import { ThemeProvider } from "./components/theme-provider"
import { Toaster } from "./components/ui/sonner"
import { I18nProvider } from "./i18n"
import "@fontsource-variable/fraunces/full.css"
import "@fontsource-variable/fraunces/full-italic.css"
import "@fontsource-variable/manrope/index.css"
import "./index.css"
import { queryClient } from "./query-client"
import { routeTree } from "./routeTree.gen"
import { AtelierProviders } from "./theme/AtelierProviders"

const router = createRouter({
  routeTree,
  defaultViewTransition: {
    types: ({ pathChanged, fromLocation }) =>
      fromLocation &&
      pathChanged &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? ["page"]
        : false,
  },
  scrollRestoration: true,
})
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <AtelierProviders>
          <QueryClientProvider client={queryClient}>
            <GlobalRequestIndicator />
            <RouterProvider router={router} />
            <Toaster richColors closeButton />
          </QueryClientProvider>
        </AtelierProviders>
      </ThemeProvider>
    </I18nProvider>
  </StrictMode>,
)

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
    console.warn("Zarnegar offline page could not be registered", error)
  })
}
