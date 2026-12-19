import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query"
import { AxiosError } from "axios"

/** Public routes where a 401 must not bounce the user back to /login. */
const PUBLIC_PATHS = [
  "/login",
  "/signup",
  "/recover-password",
  "/reset-password",
]

export const handleApiError = (error: Error) => {
  const status =
    error instanceof AxiosError ? error.response?.status : undefined
  if (
    status === 401 &&
    !PUBLIC_PATHS.some((path) => window.location.pathname.startsWith(path))
  ) {
    window.location.href = "/login"
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handleApiError,
  }),
  mutationCache: new MutationCache({
    onError: handleApiError,
  }),
})
