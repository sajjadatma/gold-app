import { createTheme, type Theme } from "@mui/material/styles"

/**
 * Apple HIG-inspired design tokens: warm paper, white cards, honey gold.
 * Mirrors the CSS custom properties in index.css for MUI surfaces.
 */
export const atelier = {
  light: {
    background: "#f6f5f3",
    onBackground: "#211f1c",
    card: "#ffffff",
    onCard: "#211f1c",
    inkStrong: "#211f1c",
    gold: "#815916",
    goldSoft: "#b8842c",
    goldWash: "#f4ead6",
    surfaceWash: "#efede9",
    hairline: "#e4dfd8",
    hairlineStrong: "#d7d0c7",
    mutedText: "#696560",
    success: "#256b46",
    successWash: "#e2f3e9",
    warning: "#795a1f",
    warningWash: "#f8edcf",
    error: "#b42318",
    errorWash: "#fde8e5",
  },
  dark: {
    background: "#141311",
    onBackground: "#faf8f2",
    card: "#242320",
    onCard: "#faf8f2",
    inkStrong: "#faf8f2",
    gold: "#edc784",
    goldSoft: "#b48b50",
    goldWash: "#443824",
    surfaceWash: "#302e29",
    hairline: "#3d3a34",
    hairlineStrong: "#4b4740",
    mutedText: "#c1bbb2",
    success: "#a5d6b8",
    successWash: "#203b2d",
    warning: "#eacb8d",
    warningWash: "#46381f",
    error: "#ffb4a8",
    errorWash: "#511d18",
  },
} as const

const headingStack = "var(--font-ui)"
const bodyStack = "var(--font-ui)"

export function createAtelierTheme(mode: "light" | "dark"): Theme {
  const c = atelier[mode]
  const dark = mode === "dark"

  return createTheme({
    cssVariables: true,
    colorSchemes: { [mode]: {} },
    palette: {
      mode,
      primary: {
        main: c.gold,
        contrastText: dark ? "#211c14" : "#ffffff",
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
        fontWeight: 800,
        fontSize: "2.25rem",
        letterSpacing: "-0.03em",
        lineHeight: 1.35,
      },
      h2: {
        fontFamily: headingStack,
        fontWeight: 800,
        fontSize: "1.75rem",
        letterSpacing: "-0.025em",
        lineHeight: 1.35,
      },
      h3: {
        fontFamily: headingStack,
        fontWeight: 750,
        fontSize: "1.35rem",
        lineHeight: 1.4,
      },
      h4: {
        fontFamily: headingStack,
        fontWeight: 700,
        fontSize: "1.0625rem",
        lineHeight: 1.4,
      },
      h5: {
        fontFamily: headingStack,
        fontWeight: 700,
        fontSize: "1rem",
      },
      h6: {
        fontFamily: headingStack,
        fontWeight: 700,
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
            borderRadius: 22,
            backgroundImage: "none",
            boxShadow: "0 2px 8px rgba(47, 36, 21, 0.045)",
            transition:
              "transform .22s cubic-bezier(.23,1,.32,1), box-shadow .22s ease",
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
            borderRadius: 14,
            backgroundColor: c.card,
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
          paper: { borderRadius: 18, border: `1px solid ${c.hairline}` },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 26 },
        },
      },
      MuiBadge: { styleOverrides: { root: { fontWeight: 600 } } },
    },
  })
}
