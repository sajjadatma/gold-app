import { withThemeByClassName } from "@storybook/addon-themes"
import { definePreview } from "@storybook/react-vite"
import type { ReactNode } from "react"

import { I18nProvider } from "../src/i18n"
import "@fontsource-variable/fraunces/full.css"
import "@fontsource-variable/fraunces/full-italic.css"
import "@fontsource-variable/manrope/index.css"
import "../src/index.css"

function Providers({ children }: { children: ReactNode }) {
  return <I18nProvider>{children}</I18nProvider>
}

export default definePreview({
  addons: [],
  decorators: [
    withThemeByClassName({
      themes: { light: "", dark: "dark" },
      defaultTheme: "light",
    }),
    (Story) => (
      <Providers>
        <div className="bg-background p-6 text-foreground">
          <Story />
        </div>
      </Providers>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      options: {
        page: { name: "bg-background", value: "var(--background)" },
        card: { name: "bg-card", value: "var(--card)" },
        muted: { name: "bg-muted", value: "var(--muted)" },
      },
    },
  },
  initialGlobals: { backgrounds: { value: "page" } },
})
