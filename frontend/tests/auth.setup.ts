import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { test as setup } from "./english-test"

const authFile = "playwright/.auth/user.json"

setup("authenticate", async ({ page }) => {
  await page.goto("/login")
  await page.getByTestId("email-input").fill(firstSuperuser)
  await page.getByTestId("password-input").fill(firstSuperuserPassword)
  await page.getByRole("button", { name: "Log In" }).click()
  await page.waitForURL("/")
  // English specs rely on the shared account being in English for the run;
  // global teardown restores the Persian product default afterwards.
  // page.request shares the browser context, so the session cookie travels.
  await page.request.patch("/api/v1/users/me", {
    data: {
      language: "en",
      calendar: "gregorian",
      digits: "latin",
    },
  })
  await page.context().storageState({ path: authFile })
})
