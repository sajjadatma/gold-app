// Note: the `PrivateService` is only available when generating the client
// for local environments
import { LoginService, PrivateService, UsersService } from "../../src/client"
import { client } from "../../src/client/client.gen"
import { firstSuperuser, firstSuperuserPassword } from "../config.ts"

const API = process.env.VITE_API_URL || "http://localhost:8000"

client.setConfig({
  baseURL: API,
})

/** Authenticates the Node-side client as the superuser for admin endpoints. */
let authReady: Promise<string> | null = null
async function ensureSuperuserCookie(): Promise<string> {
  if (!authReady) {
    authReady = (async () => {
      const response = await LoginService.loginAccessToken({
        body: {
          grant_type: "password",
          username: firstSuperuser,
          password: firstSuperuserPassword,
        },
      })
      // Bearer tokens are gone; the session cookie is the credential.
      const setCookie =
        (response as unknown as { headers: { "set-cookie"?: string[] } })
          .headers["set-cookie"] ?? []
      const raw = setCookie
        .map((cookie) => cookie.split(";")[0])
        .find((cookie) => cookie.startsWith("zarnegar_session="))
      if (!raw) {
        throw new Error("Login did not set a session cookie")
      }
      return raw
    })()
  }
  return authReady
}

/** Per-request headers carrying the superuser session cookie. */
export async function authHeaders(): Promise<Record<string, string>> {
  const cookie = await ensureSuperuserCookie()
  return { Cookie: cookie }
}

/**
 * Switches an account created through the UI (e.g. signup) to English mode,
 * for suites that assert English labels.
 */
export const setUserLocaleEnglish = async (email: string) => {
  const headers = await authHeaders()
  const users = (
    await UsersService.readUsers({ query: { limit: 100 }, headers })
  ).data
  const match = users.data.find((user) => user.email === email)
  if (!match) throw new Error(`User ${email} not found for locale update`)
  await UsersService.updateUser({
    path: { user_id: match.id },
    body: { language: "en", calendar: "gregorian", digits: "latin" },
    headers,
  })
}

export const createUser = async ({
  email,
  password,
}: {
  email: string
  password: string
}) => {
  const headers = await authHeaders()
  const response = await PrivateService.createUser({
    body: {
      email,
      password,
      is_verified: true,
      full_name: "Test User",
    },
    headers,
  })
  // New users default to the Persian-first locale; the English E2E suite
  // needs the account profile switched to English mode.
  await UsersService.updateUser({
    path: { user_id: response.data.id },
    body: { language: "en", calendar: "gregorian", digits: "latin" },
    headers,
  })
  return response.data
}

/** Persian-first account, for suites that assert the Persian UI. */
export const createUserPersian = async ({
  email,
  password,
}: {
  email: string
  password: string
}) => {
  const headers = await authHeaders()
  const response = await PrivateService.createUser({
    body: {
      email,
      password,
      is_verified: true,
      full_name: "Test User",
    },
    headers,
  })
  return response.data
}
