import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { AxiosError } from "axios"
import { StrictMode } from "react"
import ReactDOM from "react-dom/client"
import { client } from "./client/client.gen"
import { GlobalRequestIndicator } from "./components/Common/GlobalRequestIndicator"
import { ThemeProvider } from "./components/theme-provider"
import { Toaster } from "./components/ui/sonner"
import { I18nProvider } from "./i18n"
import "@fontsource-variable/fraunces/full.css"
import "@fontsource-variable/fraunces/full-italic.css"
import "@fontsource-variable/manrope/index.css"
import "./index.css"
import { routeTree } from "./routeTree.gen"
import { AtelierProviders } from "./theme/AtelierProviders"

client.setConfig({
  baseURL: import.meta.env.VITE_API_URL ?? "",
  auth: () => localStorage.getItem("access_token") || "",
})

const handleApiError = (error: Error) => {
  if (
    error instanceof AxiosError &&
    [401, 403].includes(error.response?.status ?? 0)
  ) {
    localStorage.removeItem("access_token")
    window.location.href = "/login"
  }
}
const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handleApiError,
  }),
  mutationCache: new MutationCache({
    onError: handleApiError,
  }),
})

const router = createRouter({
  routeTree,
  defaultViewTransition: true,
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
