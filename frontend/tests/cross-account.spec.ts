import { expect } from "@playwright/test"
import { test } from "./english-test"

import { createUser } from "./utils/privateApi"
import { randomEmail, randomPassword } from "./utils/random"
import { logInUser, logOutUser } from "./utils/user"

test.use({ storageState: { cookies: [], origins: [] } })

test("Switching accounts never shows the previous account's data", async ({
  page,
}) => {
  const passwordA = randomPassword()
  const passwordB = randomPassword()
  const userA = await createUser({
    email: randomEmail(),
    password: passwordA,
  })
  const userB = await createUser({
    email: randomEmail(),
    password: passwordB,
  })

  // Sign in as A and let the app cache account-scoped queries.
  await logInUser(page, userA.email, passwordA)
  await page.goto("/settings")
  await expect(page.getByText(userA.email).first()).toBeVisible()

  // Log out: every cached query is wiped and the session is revoked.
  await logOutUser(page)

  // Sign in as B in the same browser: only B's account is visible anywhere.
  await logInUser(page, userB.email, passwordB)
  await page.goto("/settings")
  await expect(page.getByText(userB.email).first()).toBeVisible()
  await expect(page.getByText(userA.email)).toHaveCount(0)
})
