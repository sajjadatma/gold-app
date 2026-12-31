import { withThemeByClassName } from "@storybook/addon-themes"
import { definePreview } from "@storybook/react-vite"
import { type ReactNode, useEffect } from "react"

import { I18nProvider, useI18n } from "../src/i18n"
import "@fontsource-variable/fraunces/full.css"
import "@fontsource-variable/fraunces/full-italic.css"
import "@fontsource-variable/manrope/index.css"
import "../src/index.css"

function Locale({
  language,
  children,
}: {
  language: "fa" | "en"
  children: ReactNode
}) {
  const { setLanguage } = useI18n()
  useEffect(() => setLanguage(language), [language, setLanguage])
  return <>{children}</>
}

export default definePreview({
  addons: [],
  decorators: [
    withThemeByClassName({
      themes: { light: "", dark: "dark" },
      defaultTheme: "light",
    }),
    (Story, context) => (
      <I18nProvider>
        <Locale language={context.globals.language}>
          <div
            className={
              context.parameters.layout === "fullscreen"
                ? "min-h-svh bg-background text-foreground"
                : "@container bg-background p-3 text-foreground sm:p-6"
            }
          >
            <Story />
          </div>
        </Locale>
      </I18nProvider>
    ),
  ],
  parameters: {
    options: {
      storySort: { order: ["Design system", "Components", "Calendar", "UI"] },
    },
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
  globalTypes: {
    language: {
      toolbar: {
        icon: "globe",
        items: [
          { value: "fa", title: "فارسی" },
          { value: "en", title: "English" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { language: "fa", backgrounds: { value: "page" } },
})
