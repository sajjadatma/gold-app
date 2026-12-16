# Apple HIG Redesign Implementation Plan

**Goal:** Apply the approved Apple HIG preview to Zarnegar without changing application behavior.

**Architecture:** Keep existing routes, the five-group sidebar, mobile quick navigation, forms, i18n, and Storybook components. Replace M3 visual tokens with warm neutral surfaces, honey-gold actions, Apple-style radii and shadows, translucent chrome, and a photo-led dashboard hero.

**Design direction:** Warm paper `#f6f5f3`, white `#ffffff` cards, ink `#211f1c`, honey gold `#815916`; dark `#141311` with card `#242320` and lighter gold `#edc784`. Arad/Manrope sans headings, 22px cards, 26px pill actions, subtle hairline rings, soft layered shadows, and translucent sticky chrome.

Asset: dashboard hero photograph bundled at `frontend/public/assets/images/zarnegar-hero.jpg` from Unsplash (`photo-1602173574767-37ac01994b2a`).

## Tasks

- [x] Add failing regression coverage for the palette, light/dark tokens, glass chrome, and dashboard hero; update the existing button color assertion.
- [x] Replace global light/dark tokens, typography, radii, surfaces, and shared controls.
- [x] Reskin the app shell: glass sidebar, sticky translucent toolbar, mobile tab bar, drawer surfaces.
- [x] Rework the dashboard feature panel and overview cards around the photography-led direction.
- [x] Verify RTL/LTR, light/dark, build, Vitest, Storybook, Playwright; update progress and commit.
