import path from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, "../../.env") })
dotenv.config({ path: path.join(__dirname, "../.env") })

/**
 * English E2E specs use the shared superuser account in English for the run.
 * Restore the product's Persian-first locale profile so the local app returns
 * to Persian defaults after tests. Cookie-session flow: the login response's
 * session cookie is replayed on the PATCH.
 */
export default async function globalTeardown() {
  const apiUrl = process.env.VITE_API_URL ?? "http://localhost:8000"
  const email = process.env.FIRST_SUPERUSER
  const password = process.env.FIRST_SUPERUSER_PASSWORD
  if (!email || !password) return
  try {
    const login = await fetch(`${apiUrl}/api/v1/login/access-token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: email, password }),
    })
    if (!login.ok) return
    const setCookie = login.headers.getSetCookie?.() ?? []
    const session = setCookie
      .map((cookie) => cookie.split(";")[0])
      .find((cookie) => cookie.startsWith("zarnegar_session="))
    if (!session) return
    await fetch(`${apiUrl}/api/v1/users/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: session,
      },
      body: JSON.stringify({
        language: "fa",
        calendar: "jalali",
        digits: "persian",
      }),
    })
  } catch {
    console.warn("Could not restore the superuser Persian locale profile.")
  }
}
