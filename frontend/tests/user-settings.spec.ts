import { expect } from "@playwright/test"
import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { test } from "./english-test"
import { waitForEmailHtml } from "./utils/mailpit"
import { createUser } from "./utils/privateApi.ts"
import { randomEmail, randomPassword } from "./utils/random"
import { logInUser, logOutUser } from "./utils/user"

const tabs = ["My profile", "Password", "Danger zone"]

test("My profile tab is active by default", async ({ page }) => {
  await page.goto("/settings")
  await expect(page.getByRole("tab", { name: "My profile" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
})

test("All tabs are visible", async ({ page }) => {
  await page.goto("/settings")
  for (const tab of tabs) {
    await expect(page.getByRole("tab", { name: tab })).toBeVisible()
  }
})

test.describe("Edit user profile", () => {
  test.use({ storageState: { cookies: [], origins: [] } })
  let email: string
  let password: string

  test.beforeAll(async () => {
    email = randomEmail()
    password = randomPassword()
    await createUser({ email, password })
  })

  test.beforeEach(async ({ page }) => {
    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "My profile" }).click()
  })

  test("Edit user name with a valid name", async ({ page }) => {
    const updatedName = "Test User 2"

    await page.getByRole("button", { name: "Edit" }).click()
    await page.getByLabel("Full name").fill(updatedName)
    await page.getByRole("button", { name: "Save" }).click()

    await expect(page.getByText("User updated successfully")).toBeVisible()
    await expect(
      page.locator("form").getByText(updatedName, { exact: true }),
    ).toBeVisible()
  })
})

test.describe("Edit user email", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Changing the email requires confirming the new address", async ({
    page,
  }) => {
    const email = randomEmail()
    const password = randomPassword()
    const updatedEmail = randomEmail()

    await createUser({ email, password })
    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "My profile" }).click()

    // The old inline email edit is gone; the profile form shows a read-only
    // email with a separate verified change flow.
    await page.getByTestId("change-email-button").click()
    await page.getByTestId("new-email-input").fill(updatedEmail)
    await page.getByTestId("current-password-input").fill(password)
    await page.getByRole("button", { name: "Send confirmation link" }).click()

    await expect(
      page.getByText("Confirmation link sent to both addresses"),
    ).toBeVisible()
    // The address only changes after the emailed link is confirmed.
    await expect(page.getByText(email).first()).toBeVisible()
  })

  test("Confirming the emailed link applies the new email", async ({
    page,
  }) => {
    const email = randomEmail()
    const password = randomPassword()
    const updatedEmail = randomEmail()

    await createUser({ email, password })
    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "My profile" }).click()

    await page.getByTestId("change-email-button").click()
    await page.getByTestId("new-email-input").fill(updatedEmail)
    await page.getByTestId("current-password-input").fill(password)
    await page.getByRole("button", { name: "Send confirmation link" }).click()
    await expect(
      page.getByText("Confirmation link sent to both addresses"),
    ).toBeVisible()

    // Follow the emailed link (both addresses receive it; use the new one).
    const emailHtml = await waitForEmailHtml({
      request: page.request,
      query: `to:${updatedEmail}`,
    })
    const confirmUrl = emailHtml.match(/\/settings\?token=[^"]+/)?.[0]
    expect(confirmUrl).toBeDefined()
    await page.goto(confirmUrl as string)

    await expect(page.getByText("Email updated", { exact: true })).toBeVisible()
    await expect(page.getByText(updatedEmail).first()).toBeVisible()
    await expect(page.getByText(email).first()).toHaveCount(0)
  })

  test("Change email form validates the new address", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    await createUser({ email, password })
    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "My profile" }).click()

    await page.getByTestId("change-email-button").click()
    await page.getByTestId("current-password-input").fill(password)
    await page.getByRole("button", { name: "Send confirmation link" }).click()

    await expect(page.getByText("Invalid email address")).toBeVisible()
  })
})

test.describe("Cancel edit actions", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Cancel edit action restores original name", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    const user = await createUser({ email, password })

    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "My profile" }).click()
    await page.getByRole("button", { name: "Edit" }).click()
    await page.getByLabel("Full name").fill("Test User")
    await page.getByRole("button", { name: "Cancel" }).first().click()

    await expect(
      page.locator("form").getByText(user.full_name as string, { exact: true }),
    ).toBeVisible()
  })

  test("Cancel change-email action keeps the original email", async ({
    page,
  }) => {
    const email = randomEmail()
    const password = randomPassword()
    await createUser({ email, password })

    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "My profile" }).click()
    await page.getByTestId("change-email-button").click()
    await page.getByTestId("new-email-input").fill(randomEmail())
    await page.getByTestId("current-password-input").fill(password)
    await page.getByRole("button", { name: "Cancel" }).last().click()

    await expect(page.getByTestId("change-email-button")).toBeVisible()
    await expect(page.getByText(email).first()).toBeVisible()
  })
})

test.describe("Change password", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Update password successfully", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    const newPassword = randomPassword()

    await createUser({ email, password })
    await logInUser(page, email, password)

    await page.goto("/settings")
    await page.getByRole("tab", { name: "Password" }).click()
    await page.getByTestId("current-password-input").fill(password)
    await page.getByTestId("new-password-input").fill(newPassword)
    await page.getByTestId("confirm-password-input").fill(newPassword)
    await page.getByRole("button", { name: "Update Password" }).click()

    await expect(page.getByText("Password updated successfully")).toBeVisible()

    await logOutUser(page)
    await logInUser(page, email, newPassword)
  })
})

test.describe("Change password validation", () => {
  test.use({ storageState: { cookies: [], origins: [] } })
  let email: string
  let password: string

  test.beforeAll(async () => {
    email = randomEmail()
    password = randomPassword()
    await createUser({ email, password })
  })

  test.beforeEach(async ({ page }) => {
    await logInUser(page, email, password)
    await page.goto("/settings")
    await page.getByRole("tab", { name: "Password" }).click()
  })

  test("Update password with weak passwords", async ({ page }) => {
    const weakPassword = "weak"

    await page.getByTestId("current-password-input").fill(password)
    await page.getByTestId("new-password-input").fill(weakPassword)
    await page.getByTestId("confirm-password-input").fill(weakPassword)
    await page.getByRole("button", { name: "Update Password" }).click()

    await expect(
      page.getByText("Password must be at least 15 characters"),
    ).toBeVisible()
  })

  test("New password and confirmation password do not match", async ({
    page,
  }) => {
    await page.getByTestId("current-password-input").fill(password)
    await page.getByTestId("new-password-input").fill(randomPassword())
    await page.getByTestId("confirm-password-input").fill(randomPassword())
    await page.getByRole("button", { name: "Update Password" }).click()

    await expect(page.getByText("The passwords don't match")).toBeVisible()
  })

  test("Current password and new password are the same", async ({ page }) => {
    await page.getByTestId("current-password-input").fill(password)
    await page.getByTestId("new-password-input").fill(password)
    await page.getByTestId("confirm-password-input").fill(password)
    await page.getByRole("button", { name: "Update Password" }).click()

    await expect(
      page.getByText("New password cannot be the same as the current one"),
    ).toBeVisible()
  })
})

test("Appearance button is visible in sidebar", async ({ page }) => {
  await page.goto("/settings")
  await expect(page.getByTestId("theme-button")).toBeVisible()
})

test("User can switch between theme modes", async ({ page }) => {
  await page.goto("/settings")

  await page.getByTestId("theme-button").click()
  await page.getByTestId("dark-mode").click()
  await expect(page.locator("html")).toHaveClass(/dark/)

  await expect(page.getByTestId("dark-mode")).not.toBeVisible()

  await page.getByTestId("theme-button").click()
  await page.getByTestId("light-mode").click()
  await expect(page.locator("html")).toHaveClass(/light/)
})

// A dedicated account in a clean context: the logout below revokes its
// session only, never the shared superuser session other parallel specs
// are using.
test.describe("Selected mode is preserved across sessions", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("Selected mode is preserved across sessions", async ({ page }) => {
    const email = randomEmail()
    const password = randomPassword()
    await createUser({ email, password })
    await logInUser(page, email, password)

    await page.goto("/settings")

    await page.getByTestId("theme-button").click()
    await page.getByTestId("light-mode").click()
    await expect(page.locator("html")).toHaveClass(/light/)
    await expect(page.getByTestId("light-mode")).not.toBeVisible()

    await page.getByTestId("theme-button").click()
    await page.getByTestId("dark-mode").click()
    await expect(page.locator("html")).toHaveClass(/dark/)

    await logOutUser(page)
    await logInUser(page, email, password)

    await expect(page.locator("html")).toHaveClass(/dark/)
  })
})
