import { realpathSync } from "node:fs"
import path from "node:path"
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import tailwindcss from "@tailwindcss/vite"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: { "@": path.resolve(import.meta.dirname, "./src") },
        },
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["./src/test/setup.ts"],
        },
      },
      {
        resolve: {
          alias: { "@": path.resolve(import.meta.dirname, "./src") },
        },
        server: {
          fs: {
            allow: [
              path.resolve(import.meta.dirname, ".."),
              realpathSync(path.resolve(import.meta.dirname, "node_modules")),
              realpathSync(
                path.resolve(
                  import.meta.dirname,
                  "node_modules/@storybook/addon-vitest",
                ),
              ),
            ],
          },
        },
        plugins: [tailwindcss(), storybookTest({ configDir: ".storybook" })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
})
