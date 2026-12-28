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
          dedupe: ["react", "react-dom"],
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
          dedupe: ["react", "react-dom"],
          alias: { "@": path.resolve(import.meta.dirname, "./src") },
        },
        optimizeDeps: {
          include: [
            "@emotion/cache",
            "@emotion/react",
            "@hookform/resolvers/zod",
            "@mui/material/CssBaseline",
            "@mui/material/styles",
            "@tanstack/react-table",
            "jalaali-js",
            "stylis-plugin-rtl",
            "stylis",
            "zod",
            "react",
            "react-dom",
            "react-day-picker",
            "@radix-ui/react-tabs",
            "@radix-ui/react-tooltip",
            "@radix-ui/react-dialog",
            "@radix-ui/react-dropdown-menu",
          ],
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
