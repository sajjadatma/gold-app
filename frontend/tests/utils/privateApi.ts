// Note: the `PrivateService` is only available when generating the client
// for local environments
import { LoginService, PrivateService, UsersService } from "../../src/client"
import { client } from "../../src/client/client.gen"
import { firstSuperuser, firstSuperuserPassword } from "../config.ts"

client.setConfig({
  baseURL: `${process.env.VITE_API_URL}`,
})

/** Authenticates the Node-side client as the superuser for admin endpoints. */
let authReady: Promise<unknown> | null = null
async function ensureSuperuserAuth() {
  if (!authReady) {
    authReady = (async () => {
      const response = await LoginService.loginAccessToken({
        body: {
          grant_type: "password",
          username: firstSuperuser,
          password: firstSuperuserPassword,
        },
      })
      client.setConfig({
        auth: () => (response.data as { access_token: string }).access_token,
      })
    })()
  }
  return authReady
}

/**
 * Switches an account created through the UI (e.g. signup) to English mode,
 * for suites that assert English labels.
 */
export const setUserLocaleEnglish = async (email: string) => {
  await ensureSuperuserAuth()
  const users = (await UsersService.readUsers({ query: { limit: 100 } })).data
  const match = users.data.find((user) => user.email === email)
  if (!match) throw new Error(`User ${email} not found for locale update`)
  await UsersService.updateUser({
    path: { user_id: match.id },
    body: { language: "en", calendar: "gregorian", digits: "latin" },
  })
}

export const createUser = async ({
  email,
  password,
}: {
  email: string
  password: string
}) => {
  await ensureSuperuserAuth()
  const response = await PrivateService.createUser({
    body: {
      email,
      password,
      is_verified: true,
      full_name: "Test User",
    },
  })
  // New users default to the Persian-first locale; the English E2E suite
  // needs the account profile switched to English mode.
  await UsersService.updateUser({
    path: { user_id: response.data.id },
    body: { language: "en", calendar: "gregorian", digits: "latin" },
  })
  return response.data
}
