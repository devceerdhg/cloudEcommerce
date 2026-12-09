---
name: rose-editorial-theme
description: Locked 3-color professional dusty-rose, ivory, and espresso-charcoal design system and mobile-first UI guidelines for the ShopBD eCommerce frontend. Use whenever designing, styling, or modifying any frontend page, component, or layout in this repository.
---

# Rose Editorial Design System (ShopBD)

Use this strict 3-color palette across every React component and page. Avoid generic blue/indigo gradients, neon pinks, or multi-color clutter.

## Locked 3-Color Palette

1. **Primary Canvas — Warm Ivory (`#FAF7F5`)**
   - Main background: `bg-canvas` (`#FAF7F5`)
   - Elevated card surface: `bg-white` (`#FFFFFF`)
   - Subtle hairline border: `border-line` (`#E6DCDF`)
2. **Primary Anchor — Espresso Charcoal (`#1F171A`)**
   - Headings, primary copy, primary dark buttons, footer, announcement bar: `text-ink` / `bg-ink` (`#1F171A`)
   - Muted secondary copy: `text-ink-muted` (`#6B5B61`)
3. **Brand Accent — Dusty Rosewood (`#C25972`)**
   - Subtle rose accent for badges, active states, highlights, and secondary CTAs: `text-rose-brand` / `bg-rose-brand` (`#C25972`)
   - Hover/deep state: `bg-rose-deep` (`#A44259`)
   - Soft blush surface tint: `bg-rose-tint` (`#F9EEF1`)

## Typography

- **Display / Editorial Headings (`font-serif`)**: `'Playfair Display', Georgia, serif`
- **UI / Body / Prices (`font-sans`)**: `'Plus Jakarta Sans', system-ui, sans-serif`

## Mobile-First Rules

- Minimum 44px touch targets on interactive buttons and variant pills.
- Include a sticky mobile bottom navigation bar (`md:hidden`) in `MainLayout` (`pb-20 md:pb-0`).
- Provide mobile search access from the top header (expandable bar) without overcrowding desktop nav.
- Product cards use `aspect-[4/5]` proportions with restrained badge clutter (at most 1 top-left pill).
- Product details include a sticky mobile Add-to-Cart action bar on small screens.
