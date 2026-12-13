import { createTheme, type Theme } from "@mui/material/styles"

/**
 * Atelier design tokens (change_v1, docs/design/change_v1.html).
 * Warm cream paper, ink text, one honey-gold accent, hairline borders.
 */
export const atelier = {
  light: {
    background: "#f8f7f4",
    onBackground: "#3d362c",
    card: "#ffffff",
    onCard: "#3d362c",
    inkStrong: "#1c1917",
    gold: "#d98e2b",
    goldSoft: "#e9b44c",
    goldWash: "#f3d9a4",
    surfaceWash: "#f7ecdf",
    hairline: "#f0e6d6",
    hairlineStrong: "#eadfd0",
    mutedText: "#8a7d6b",
    success: "#4a7c2f",
    successWash: "#e9f2e4",
    warning: "#a3851a",
    warningWash: "#f6ecd0",
    error: "#b05c30",
    errorWash: "#f9e4d8",
  },
  dark: {
    background: "#111111",
    onBackground: "#f3efe6",
    card: "#1b1b1d",
    onCard: "#f3efe6",
    inkStrong: "#f3efe6",
    gold: "#e9b44c",
    goldSoft: "#c99333",
    goldWash: "#4a3d22",
    surfaceWash: "#242426",
    hairline: "#332b1f",
    hairlineStrong: "#3a3125",
    mutedText: "#b3a892",
    success: "#8fbf7a",
    successWash: "#243020",
    warning: "#d9bc6a",
    warningWash: "#332a14",
    error: "#e07856",
    errorWash: "#38221a",
  },
} as const

const headingStack = "'Fraunces Variable', Georgia, 'Times New Roman', serif"
const bodyStack = "'Manrope Variable', system-ui, sans-serif"

export function createAtelierTheme(mode: "light" | "dark"): Theme {
  const c = atelier[mode]
  const dark = mode === "dark"

  return createTheme({
    cssVariables: true,
    colorSchemes: { [mode]: {} },
    palette: {
      mode,
      primary: {
        main: dark ? "#d6b578" : "#1c1917",
        contrastText: dark ? "#111111" : "#ffffff",
      },
      secondary: { main: dark ? c.surfaceWash : c.inkStrong },
      success: { main: c.success },
      warning: { main: c.warning },
      error: { main: c.error },
      background: { default: c.background, paper: c.card },
      text: {
        primary: dark ? c.onBackground : c.inkStrong,
        secondary: c.mutedText,
      },
      divider: c.hairlineStrong,
    },
    shape: { borderRadius: 14 },
    typography: {
      fontFamily: bodyStack,
      htmlFontSize: 16,
      h1: {
        fontFamily: headingStack,
        fontWeight: 600,
        fontSize: "1.75rem",
        letterSpacing: "-0.01em",
        lineHeight: 1.25,
      },
      h2: {
        fontFamily: headingStack,
        fontWeight: 600,
        fontSize: "1.5rem",
        letterSpacing: "-0.01em",
        lineHeight: 1.3,
      },
      h3: {
        fontFamily: headingStack,
        fontWeight: 600,
        fontSize: "1.25rem",
        lineHeight: 1.35,
      },
      h4: {
        fontFamily: headingStack,
        fontWeight: 600,
        fontSize: "1.0625rem",
        lineHeight: 1.4,
      },
      h5: {
        fontFamily: headingStack,
        fontWeight: 600,
        fontSize: "1rem",
      },
      h6: {
        fontFamily: headingStack,
        fontWeight: 600,
        fontSize: "0.9375rem",
      },
      button: {
        fontFamily: bodyStack,
        textTransform: "none",
        fontWeight: 600,
        fontSize: "0.875rem",
      },
      body1: { fontSize: "0.9375rem", lineHeight: 1.55 },
      body2: { fontSize: "0.8125rem", lineHeight: 1.5 },
      caption: { fontSize: "0.75rem", color: c.mutedText },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: c.background,
            color: dark ? c.onBackground : c.inkStrong,
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingInline: 20,
            paddingBlock: 9,
            transition: "filter .15s ease, transform .12s ease",
            "&:active": { transform: "scale(.98)" },
          },
          contained: {
            "&:hover": { filter: "brightness(1.06)" },
          },
          outlined: {
            borderColor: c.hairlineStrong,
            color: dark ? c.onBackground : "#6b6257",
            "&:hover": {
              borderColor: c.hairlineStrong,
              backgroundColor: c.surfaceWash,
              color: dark ? c.onBackground : "#3d362c",
            },
          },
          text: { color: dark ? c.onBackground : "#6b6257" },
          sizeSmall: { paddingInline: 14, paddingBlock: 6 },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: `1px solid ${c.hairline}`,
            borderRadius: 14,
            backgroundImage: "none",
            transition:
              "transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s ease",
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            fontWeight: 600,
            fontSize: "0.75rem",
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundColor: dark ? c.surfaceWash : "#ffffff",
            "& fieldset": { borderColor: c.hairlineStrong },
            "&:hover fieldset": { borderColor: c.goldSoft },
            "&.Mui-focused fieldset": { borderColor: c.gold },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: { "&.Mui-focused": { color: c.gold } },
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
        styleOverrides: {
          tooltip: {
            backgroundColor: dark ? c.surfaceWash : c.inkStrong,
            color: dark ? c.onBackground : c.background,
            borderRadius: 10,
            fontSize: "0.75rem",
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: c.hairline },
          head: { fontWeight: 600 },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            "&.Mui-selected": {
              backgroundColor: dark ? c.surfaceWash : "#ffffff",
              color: dark ? c.onBackground : "#3d362c",
              "&:hover": {
                backgroundColor: dark ? c.surfaceWash : "#ffffff",
              },
            },
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: { borderRadius: 14, border: `1px solid ${c.hairline}` },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 18 },
        },
      },
      MuiBadge: { styleOverrides: { root: { fontWeight: 600 } } },
    },
  })
}
