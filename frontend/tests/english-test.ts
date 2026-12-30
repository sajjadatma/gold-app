import { test as base } from "@playwright/test"

// The existing English scenarios verify English labels. Keep that choice
// explicit now that new Zarnegar sessions start in Persian.
export const test = base.extend<{ englishByDefault: undefined }>({
  englishByDefault: [
    async ({ context }, use) => {
      await context.addInitScript(() => {
        if (!localStorage.getItem("app_language")) {
          localStorage.setItem("app_language", "en")
        }
      })
      await use(undefined)
    },
    { auto: true },
  ],
})
