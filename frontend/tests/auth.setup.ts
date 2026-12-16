import { firstSuperuser, firstSuperuserPassword } from "./config.ts"
import { test as setup } from "./english-test"

const authFile = "playwright/.auth/user.json"

setup("authenticate", async ({ page }) => {
  await page.goto("/login")
  await page.getByTestId("email-input").fill(firstSuperuser)
  await page.getByTestId("password-input").fill(firstSuperuserPassword)
  await page.getByRole("button", { name: "Log In" }).click()
  await page.waitForURL("/")
  // Language switches in tests persist to the server profile; reset the
  // suite's account to English mode so every run starts from a known state.
  await page.evaluate(async (apiUrl) => {
    const token = localStorage.getItem("access_token")
    await fetch(`${apiUrl}/api/v1/users/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        language: "en",
        calendar: "gregorian",
        digits: "latin",
      }),
    })
  }, process.env.VITE_API_URL)
  await page.context().storageState({ path: authFile })
})
