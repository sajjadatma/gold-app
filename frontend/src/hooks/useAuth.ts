import type { QueryClient } from "@tanstack/react-query"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import {
  type Body_login_login_access_token as AccessToken,
  LoginService,
  type UserPublic,
  UsersService,
} from "@/client"
import { handleError } from "@/utils"
import useCustomToast from "./useCustomToast"

export const currentUserQuery = {
  queryKey: ["currentUser"] as const,
  queryFn: async () => (await UsersService.readUserMe()).data,
}

/**
 * Resolves the signed-in user from the cookie session. Returns null when the
 * browser has no valid session (also true when the server is unreachable for
 * auth purposes); never touches localStorage — credentials live in HttpOnly
 * cookies managed by the backend.
 */
export async function ensureSession(
  queryClient: QueryClient,
): Promise<UserPublic | null> {
  try {
    return await queryClient.fetchQuery({
      queryKey: currentUserQuery.queryKey,
      queryFn: currentUserQuery.queryFn,
      staleTime: 30_000,
      retry: false,
    })
  } catch {
    return null
  }
}

const useAuth = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showErrorToast } = useCustomToast()

  const { data: user, isPending: isPendingSession } = useQuery<
    UserPublic | null,
    Error
  >({
    ...currentUserQuery,
    retry: false,
  })

  const loginMutation = useMutation({
    mutationFn: (data: AccessToken) =>
      LoginService.loginAccessToken({ body: data }),
    onSuccess: (response) => {
      queryClient.setQueryData(currentUserQuery.queryKey, response.data)
      navigate({ to: "/" })
    },
    onError: handleError.bind(showErrorToast),
  })

  const logout = async () => {
    try {
      await LoginService.logout()
    } catch {
      // Even if the server call fails, drop the local state and move on.
    }
    // Wipe every cached query so another account on this browser can never
    // see the previous account's data.
    queryClient.clear()
    navigate({ to: "/login" })
  }

  return {
    loginMutation,
    logout,
    user,
    isPendingSession,
  }
}

export default useAuth
