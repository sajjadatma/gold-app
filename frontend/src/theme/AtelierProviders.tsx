import { CacheProvider } from "@emotion/react"
import CssBaseline from "@mui/material/CssBaseline"
import { ThemeProvider as MuiThemeProvider } from "@mui/material/styles"
import createCache, { type EmotionCache } from "@emotion/cache"
import { useMemo, type ReactNode } from "react"
import { prefixer } from "stylis"
import rtlPlugin from "stylis-plugin-rtl"

import { useTheme } from "@/components/theme-provider"
import { useI18n } from "@/i18n"
import { createAtelierTheme } from "@/theme/atelier"

function createAtelierCache(dir: "ltr" | "rtl"): EmotionCache {
  return createCache({
    key: dir === "rtl" ? "atelier-rtl" : "atelier",
    stylisPlugins: dir === "rtl" ? [prefixer, rtlPlugin as never] : [],
  })
}

/**
 * Bridges the app's existing theme provider (light/dark/system on <html>)
 * and i18n direction into MUI: Atelier theme + RTL-aware emotion cache.
 * Must be rendered inside <I18nProvider> and <ThemeProvider>.
 */
export function AtelierProviders({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme()
  const { dir } = useI18n()

  const theme = useMemo(
    () => createAtelierTheme(resolvedTheme),
    [resolvedTheme],
  )
  const cache = useMemo(() => createAtelierCache(dir), [dir])

  return (
    <CacheProvider value={cache}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
      </MuiThemeProvider>
    </CacheProvider>
  )
}

export default AtelierProviders
