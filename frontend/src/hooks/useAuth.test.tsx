// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  loginAccessToken: vi.fn(),
  logout: vi.fn(),
  readUserMe: vi.fn(),
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
}))

vi.mock("@/client", () => ({
  LoginService: {
    loginAccessToken: mocks.loginAccessToken,
    logout: mocks.logout,
  },
  UsersService: { readUserMe: mocks.readUserMe },
}))

import useAuth, { ensureSession } from "./useAuth"

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
)

describe("useAuth", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it("login stores no token in localStorage", async () => {
    mocks.loginAccessToken.mockResolvedValue({
      data: { email: "user@example.com", id: "u1" },
    })
    const { result } = renderHook(() => useAuth(), { wrapper })
    await result.current.loginMutation.mutateAsync({
      username: "user@example.com",
      password: "password",
    })
    await waitFor(() =>
      expect(result.current.loginMutation.isSuccess).toBe(true),
    )
    expect(localStorage.getItem("access_token")).toBeNull()
    expect(mocks.loginAccessToken).toHaveBeenCalledWith({
      body: { username: "user@example.com", password: "password" },
    })
  })

  it("logout revokes the server session and clears the cache", async () => {
    mocks.logout.mockResolvedValue({ data: { message: "Logged out" } })
    const queryClient = new QueryClient()
    queryClient.setQueryData(["currentUser"], { email: "user@example.com" })
    const hookWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useAuth(), { wrapper: hookWrapper })
    result.current.logout()
    await waitFor(() => expect(mocks.logout).toHaveBeenCalled())
    expect(queryClient.getQueryData(["currentUser"])).toBeUndefined()
    expect(localStorage.getItem("access_token")).toBeNull()
  })

  it("ensureSession resolves the signed-in user from the cookie session", async () => {
    mocks.readUserMe.mockResolvedValue({
      data: { email: "user@example.com" },
    })
    const queryClient = new QueryClient()
    const user = await ensureSession(queryClient)
    expect(user).toEqual({ email: "user@example.com" })
    expect(localStorage.getItem("access_token")).toBeNull()
  })

  it("ensureSession returns null when the cookie session is missing or expired", async () => {
    mocks.readUserMe.mockRejectedValue(
      Object.assign(new Error("Unauthorized"), {
        response: { status: 401 },
        isAxiosError: true,
      }),
    )
    const queryClient = new QueryClient()
    const user = await ensureSession(queryClient)
    expect(user).toBeNull()
    expect(localStorage.getItem("access_token")).toBeNull()
  })
})
