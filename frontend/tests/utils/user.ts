import { expect, type Page } from "@playwright/test"
import { waitForEmailHtml } from "./mailpit"
import { authHeaders } from "./privateApi"

const API = process.env.VITE_API_URL || "http://localhost:8000"

async function inviteUser(page: Page, email: string) {
  const headers = await authHeaders()
  const response = await page.request.post(`${API}/api/v1/users/invites`, {
    headers,
    data: { email },
  })
  if (!response.ok()) {
    throw new Error(
      `Invite failed: ${response.status()} ${await response.text()}`,
    )
  }
  const emailHtml = await waitForEmailHtml({
    request: page.request,
    query: `to:${email}`,
    contains: "/signup?token=",
  })
  const match = emailHtml.match(/\/signup\?token=([A-Za-z0-9_-]+)/)
  if (!match) {
    throw new Error(
      `No signup token found in invite email: ${emailHtml.slice(0, 200)}`,
    )
  }
  return match[1]
}

/** Superuser-invites an email and returns the single-use signup token. */
export async function inviteAndGetToken(page: Page, email: string) {
  return inviteUser(page, email)
}

export async function signUpNewUser(
  page: Page,
  name: string,
  email: string,
  password: string,
) {
  const token = await inviteUser(page, email)

  // The invite link opens the setup form; the email comes from the link.
  await page.goto(`/signup?token=${token}`)
  await page.getByTestId("full-name-input").fill(name)
  await page.getByTestId("password-input").fill(password)
  await page.getByTestId("confirm-password-input").fill(password)
  await page.getByRole("button", { name: "Sign Up" }).click()
  // Signup ends logged in (cookie session); sign out so callers can log in
  // with explicit credentials. The account defaults to Persian, and its
  // synced locale overrode the browser preference — clear that override so
  // each suite's own language expectation applies.
  await page.waitForURL("/")
  await page.getByTestId("user-menu").click()
  await page.getByRole("menuitem", { name: /^(Log out|خروج)$/ }).click()
  await page.waitForURL("/login")
  await page.evaluate(() => localStorage.removeItem("app_language"))
}

export async function logInUser(page: Page, email: string, password: string) {
  await page.goto("/login")

  await page.getByTestId("email-input").fill(email)
  await page.getByTestId("password-input").fill(password)
  await page.getByRole("button", { name: "Log In" }).click()
  await page.waitForURL("/")
  await expect(page.getByRole("heading", { name: /^Hi,/ })).toBeVisible({
    timeout: 20_000,
  })
}

export async function logOutUser(page: Page) {
  await page.getByTestId("user-menu").click()
  // The account's locale drives the UI language; accept both labels.
  // The app's logout flow revokes the server session, wipes the query
  // cache and navigates to /login itself — wait for that navigation
  // instead of racing it with a goto.
  await page.getByRole("menuitem", { name: /^(Log out|خروج)$/ }).click()
  await page.waitForURL("/login")
}
