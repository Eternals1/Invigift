---
version: alpha
name: Invigift
description: Commercial digital keepsake studio where people customize interactive web gifts with photos, music, and printable QR codes at one transparent flat price.
colors:
  ground: "#FFFFFF"
  surface: "#FFFFFF"
  subtle: "#F5F5F7"
  ink: "#111113"
  muted: "#58585E"
  signal: "#B91C47"
  verified: "#1B5E4B"
typography:
  display:
    fontFamily: SF Pro Display
    fontSize: 3.75rem
    fontWeight: 600
    letterSpacing: -0.035em
  body:
    fontFamily: SF Pro Display
    fontSize: 1rem
    lineHeight: 1.6
rounded:
  sm: 9999px
  md: 16px
  lg: 22px
spacing:
  sm: 0.75rem
  md: 1.5rem
  lg: 4.5rem
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.sm}"
    padding: 0.8rem 1.55rem
---

## Overview

Invigift is an Indonesian commercial web platform for creating personalized digital gifts and interactive keepsake pages at one transparent flat price (`Rp 38.000` per template, one-time payment), complete with live animated opening previews, custom slugs, persistent background audio, and printable QR codes. The visual language pairs a pure white gallery ground (`#FFFFFF`), high-contrast SF Pro typography (`#111113`), soft neutral bento surfaces (`#F5F5F7`), and tactile stacked template cards with realistic multi-layer elevation shadows.

## Colors

- **Ground (`#FFFFFF` / dark `#1C1C1E`):** Pure white studio canvas in light mode and neutral charcoal in dark mode — avoiding cream/parchment (`SD1`), sand/beige (`SD9`), and dark blue/slate (`SD9`).
- **Subtle (`#F5F5F7` / dark `#242428`):** Soft neutral surface for bento blocks, secondary pill buttons, and alternating bands.
- **Ink (`#111113` / dark `#F4F4F5`):** High-contrast SF Pro ink (>18:1 contrast ratio on white ground), also used for primary pill CTAs.
- **Muted (`#58585E` / dark `#A1A1AA`):** Secondary copy maintaining >7.0:1 WCAG AA contrast on ground.
- **Signal (`#B91C47` / dark `#E0476F`):** Carmine accent reserved for brand highlights, focus rings, and interactive indicators.
- **Verified (`#1B5E4B` / dark `#3FA384`):** Botanical pine reserved strictly for published/verified status, payment confirmation, and available slug indicators.

## Typography

- **Unified System (`SF Pro Display` / `SF Pro Text`):** Self-hosted locally (`public/fonts/SFProDisplay-*.woff`) with native Apple system fallback (`-apple-system`, `BlinkMacSystemFont`). All type levels follow the **Golden Ratio ($\phi = 1.618$)** modular scale anchored at `1rem` (`16px`): Display `4.236rem` (`67.8px`), Section H1 `2.618rem` (`41.9px`), Hero Lead & H2 `1.618rem` (`25.9px`), H3 `1.272rem` (`20.4px`), Body & CTA `1rem` (`16px`), Tag `0.786rem` (`12.6px`), and `1.618` body line-height. Solid ink only — never gradient-clipped text, never single accented words.

## Layout

- **12-Column Grid & Golden Ratio Proportions:** Hero uses a 12-column grid (`2/12` for Display headline, `1/-1` for borderless fanned 6-card template deck with drifting cursor and speed-ramp hover `cubic-bezier(0.42, 0.02, 0.16, 1)`, `3/11` for enlarged $\phi^1$ Hero Lead copy and paired pill CTAs `Make Your Surprise` + `Lihat Daftar Harga`), fading as its cursor exits downward on scroll. Workflow (`WorkflowScrollDeck`) sits directly on the pure `#FFFFFF` ground with zero stuck sticky scroll: its header matches Display & Lead scale, and 4 alternating White (`#FFFFFF`) & Carmine (`#B91C47`) cards (`01`–`04` in SF Pro Black `900`, title in Black `900`, short action line in Thin `200`/`300`, concentric `1.875rem`/`1.05rem` radii) fade in and unfold simultaneously while scrolling between Hero and Cara Kerja, receive sequential cursor hover, and re-stacks on continued scroll. Pricing (`PricingShowcase`) centers an oversized `38K` display figure, `1 Harga untuk Semua` subtitle, and `Make Your Surprise` pill CTA flanked left & right by 6 concise benefit callouts that fade in sequentially one-by-one on scroll while 5 angled template preview cards rise upward from the bottom horizon into a stacked collage. Delivery (`DeliveryMethods` — `Cara Memberikan`) presents 2 side-by-side landscape split plates (`Fisik` / `Selipkan di kado fisik.` on White `#FFFFFF` and `Digital` / `Kirim secara online.` on Carmine `#B91C47`, each with a concentric right-hand mockup frame) using a clean slide-up and fade-in entrance. Moments (`WhenToShare` — `When to Share`) pairs concise human left-column copy with a staggered 2×2 portrait photo collage on the right, each photo adorned with an angled double-rimmed oval sticker label (`Ulang Tahun`, `Anniversary`, `Hari Wisuda`, `Terima Kasih`). Navbar uses a `1fr auto 1fr` 3-zone grid.
- Wider horizontal studio container (`1320px` main grid, `1360px` navigation bar, `1140px` checkout/account workspace, `860px` editorial FAQ measure).
- Single flat-price monetization (`Rp 38.000` per template, zero class tiers).

## Elevation & Depth

- Borderless full-bleed hero stacked cards separated purely by realistic multi-layer ambient + directional drop shadows (zero white card strokes) with speed-ramp hover lift and neighbor parting.
- Content sections and bento panels stay crisp and flat (`#F5F5F7` or `1px solid #E5E7EB`). No colored glow shadows.

## Shapes

- `9999px` pill geometry for primary/secondary buttons and navigation controls.
- `16px` for editorial bento cards and panels.
- `22px` for the fanned hero template cards and modal dialogs.

## Components

- Transparent borderless fixed navigation bar (`Navbar`) that lets the page ground show through without a bottom divider line, featuring an upright geometric brand mark + SF Pro wordmark, centered navigation links, compact theme/language pills, and right-aligned pill CTA.
- Compact studio footer with real working links (`Beranda`, `Katalog`, `Daftar Harga`, `Dasbor`, `Syarat & Ketentuan`, `Kebijakan Privasi`).

## Do's and Don'ts

- Do reuse SF Pro, the `1320px` studio width, pill buttons, and flat `Rp 38.000` pricing across every page.
- Do keep interface iconography crisp with consistent 1.75px stroke SVGs (never emoji in UI chrome, never sparkle glyphs).
- Don't change: Keep the two curated gift templates (`sakura-gift` and `starlight-celebration`) intact with their own celebratory internal art.
- Don't use: Purple/indigo gradients (`C1`/`C2`), gradient headline text (`C6`), floating blurred orbs (`C11`), glassmorphism cards (`K3`), cream+terracotta (`SD1`), dark navy/slate (`SD9`), emerald fallback (`SD8`), decorative `01/02/03` (`SD6`), 3-tier pricing classes (`L7`), or arrow glyphs stapled to button labels (`CP3`).
