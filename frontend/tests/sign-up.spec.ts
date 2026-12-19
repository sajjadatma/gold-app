import { expect } from "@playwright/test"
import { firstSuperuser } from "./config"
import { test } from "./english-test"
import { setUserLocaleEnglish } from "./utils/privateApi"
import { randomEmail, randomPassword } from "./utils/random"
import { inviteAndGetToken, logInUser, signUpNewUser } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

// With no token, the page asks for an email and sends a setup link.
test("Email input is visible, empty and editable", async ({ page }) => {
  await page.goto("/signup")

  const input = page.getByTestId("email-input")
  await expect(input).toBeVisible()
  await expect(input).toHaveText("")
  await expect(input).toBeEditable()
})

test("Send setup link button is visible", async ({ page }) => {
  await page.goto("/signup")

  await expect(
    page.getByRole("button", { name: "Send setup link" }),
  ).toBeVisible()
})

test("Log In link is visible", async ({ page }) => {
  await page.goto("/signup")

  await expect(page.getByRole("link", { name: "Log In" })).toBeVisible()
})

test("Requests a setup link with a valid email", async ({ page }) => {
  await page.goto("/signup")
  await page.getByTestId("email-input").fill(randomEmail())
  await page.getByRole("button", { name: "Send setup link" }).click()

  await expect(page.getByTestId("signup-link-sent")).toBeVisible()
})

test("Rejects an invalid email on the request-link form", async ({ page }) => {
  await page.goto("/signup")
  await page.getByTestId("email-input").fill("invalid-email")
  await page.getByRole("button", { name: "Send setup link" }).click()

  await expect(page.getByText("Invalid email address")).toBeVisible()
})

test("Sign up from an invite link creates the account and logs in", async ({
  page,
}) => {
  const name = "Test User"
  const email = randomEmail()
  const password = randomPassword()
  const token = await inviteAndGetToken(page, email)

  await page.goto(`/signup?token=${token}`)
  await page.getByTestId("full-name-input").fill(name)
  await page.getByTestId("password-input").fill(password)
  await page.getByTestId("confirm-password-input").fill(password)
  await page.getByRole("button", { name: "Sign Up" }).click()

  // The server logs the new browser in via the session cookie.
  await page.waitForURL("/")
  await page.getByTestId("user-menu").click()
  await expect(page.getByText(email).first()).toBeVisible()
})

test("Sign up from an invite link rejects a weak password", async ({
  page,
}) => {
  const email = randomEmail()
  const token = await inviteAndGetToken(page, email)

  await page.goto(`/signup?token=${token}`)
  await page.getByTestId("full-name-input").fill("Test User")
  await page.getByTestId("password-input").fill("weak")
  await page.getByTestId("confirm-password-input").fill("weak")
  await page.getByRole("button", { name: "Sign Up" }).click()

  await expect(
    page.getByText("Password must be at least 15 characters"),
  ).toBeVisible()
})

test("Sign up from an invite link rejects mismatched passwords", async ({
  page,
}) => {
  const email = randomEmail()
  const token = await inviteAndGetToken(page, email)

  await page.goto(`/signup?token=${token}`)
  await page.getByTestId("full-name-input").fill("Test User")
  await page.getByTestId("password-input").fill(randomPassword())
  await page.getByTestId("confirm-password-input").fill(randomPassword())
  await page.getByRole("button", { name: "Sign Up" }).click()

  await expect(page.getByText("The passwords don't match")).toBeVisible()
})

test("Sign up from an invite link for an existing email fails", async ({
  page,
}) => {
  const token = await inviteAndGetToken(page, firstSuperuser)
  const password = randomPassword()

  await page.goto(`/signup?token=${token}`)
  await page.getByTestId("full-name-input").fill("Test User")
  await page.getByTestId("password-input").fill(password)
  await page.getByTestId("confirm-password-input").fill(password)
  await page.getByRole("button", { name: "Sign Up" }).click()

  await expect(page.getByText("Invalid or expired link")).toBeVisible()
})

test("A signup created through the invite flow can log in afterwards", async ({
  page,
}) => {
  const email = randomEmail()
  const password = randomPassword()
  await signUpNewUser(page, "Test User", email, password)
  // UI signup defaults to Persian; the login assertion is language-neutral.
  await setUserLocaleEnglish(email)

  await logInUser(page, email, password)
})
