# Grandpa's Garden — Noka-Inspired Design System (`DESIGN.md`)

> Redeveloped from the Noka Organics (`https://www.nokaorganics.com/`) teardown using the `site-clone` skill, adapted for **My Grandpa's Garden** (Malabar spices from Kerala, since 1954).

---

## 1. Visual Philosophy
- **Aesthetic**: Modern, tactile, high-contrast D2C organic food/spice storefront. Crisp white surfaces punctuated by bold, joyful, spice-inspired color blocks, soft pill buttons (`rounded-full`), generous rounded cards (`24px`–`32px`), curved section transitions, and lowercase geometric display typography with tight tracking.
- **Anti-Slop Guardrails**: No generic gradients, no boxy 3-column icon grids with drop shadows, no cluttered overlays. Every section alternates rhythm (full-bleed gradient → white → color-blocked cards → overlapping split → bold marigold tabbed card → warm terracotta reviews → clean white 2×2 → rounded-card forest footer).

---

## 2. Color Tokens
| Token | Hex | Usage |
|---|---|---|
| `--color-forest` | `#173f27` | Deep Malabar Forest — footer shell, dark accents, primary headings |
| `--color-green` | `#1f6b3a` | Primary Brand Green (Noka `#37a6ca` equivalent) — pill badges, cart pill, icon circles, primary buttons |
| `--color-green-hover` | `#175a30` | Hover state for primary green CTAs |
| `--color-spice` | `#e05336` | Warm Nutmeg Terracotta (Noka `#f44e37` equivalent) — reviews/social band, Nutmeg card, promo highlights |
| `--color-marigold` | `#f48c25` | Warm Turmeric/Marigold (Noka `#ff8025` equivalent) — tabbed lifestyle/process carousel band |
| `--color-cardamom` | `#6ab439` | Fresh Cardamom Lime (Noka `#73b938` equivalent) — Cardamom card, freshness accents |
| `--color-berry` | `#9e3568` | Kokum Berry (Noka `#bc459e` equivalent) — top infinite marquee announcement bar |
| `--color-gold` | `#e6b325` | Malabar Gold — star ratings, limited-offer accents |
| `--color-cream` | `#faf6ec` | Warm cream surface |
| `--color-sand` | `#efe6d0` | Soft sand border / secondary surface |
| `--color-ink` | `#222522` | Primary body copy |
| `--color-muted` | `#5a655e` | Secondary copy |
| `--color-line` | `#e5e2d9` | Subtle borders |

---

## 3. Typography
- **Display Font (`--font-head`)**: `"Plus Jakarta Sans", system-ui, sans-serif` — bold/extrabold (`700`–`800`), `text-transform: lowercase` on hero & section display headings, tight negative letter-spacing (`-0.03em`).
- **Editorial Accent (`--font-serif`)**: `"Fraunces", Georgia, serif` — used sparingly for heritage callouts (`1954`).
- **Body Font (`--font-body`)**: `"Plus Jakarta Sans", system-ui, sans-serif` — clean, legible `15px`–`17px` (`line-height: 1.55`).

---

## 4. Layout & Shape Rhythm
- **Container**: `max-w-7xl` (`1280px`) with `px-4 sm:px-6 lg:px-8`.
- **Border Radii**:
  - Pills & buttons: `9999px` (`rounded-full`)
  - Floating navbar: `18px`–`24px` (`rounded-2xl` / `rounded-full`)
  - Product & feature cards: `24px`–`28px` (`rounded-3xl`)
  - Section curved dividers: gentle concave/convex bottom curve (`rounded-b-[2.5rem]` / SVG wave)
- **Motion**:
  - Infinite CSS marquee for top announcement bar
  - Hero typewriter cycling word (`flavour` / `aroma` / `warmth`) with blinking caret
  - Scroll-triggered `IntersectionObserver` fade-up reveals (`data-reveal`)
  - Interactive tabbed carousel with progress segments & slide-over Cart Drawer
