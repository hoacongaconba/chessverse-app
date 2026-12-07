---
name: ChessVerse — Grandmaster Emerald & Obsidian Gold
version: 1.0.0
modes: [dark, light]
---

# ChessVerse Design System (`DESIGN.md`)

## 1. Visual World & Aesthetic Direction
**Grandmaster Emerald & Obsidian Gold** — a tournament-hall luxury interface built for deep focus, rapid board scanning, and zero visual clutter. Primary surface is Obsidian Emerald Slate (`#070B0A`) paired with an ivory paper Light Mode (`#F6F7F4`) achieving full WCAG AA (`>= 4.5:1`) contrast parity in both modes.

## 2. Color Tokens
| Token | Dark Mode | Light Mode | Role |
| :--- | :--- | :--- | :--- |
| `--cv-bg` | `#070B0A` | `#F6F7F4` | Page canvas |
| `--cv-surface` | `#0E1513` | `#FFFFFF` | Primary panels, header, nav |
| `--cv-surface-2` | `#15201D` | `#EEF2EF` | Interactive controls, inputs, hover surfaces |
| `--cv-border` | `rgba(210, 232, 224, 0.12)` | `rgba(16, 32, 26, 0.12)` | Crisp 1px hairlines |
| `--cv-ink` | `#EEF5F2` | `#10201A` | Primary headings & body text |
| `--cv-ink-muted` | `#99B3AA` | `#466157` | Secondary descriptions & metadata |
| `--cv-emerald` | `#10B981` | `#059669` | Brand accent, primary CTA, active nav |
| `--cv-emerald-strong` | `#059669` | `#047857` | Button hover / high-contrast fill |
| `--cv-gold` | `#EAB308` | `#B45309` | Prestige: Elo, crowns, best moves, trophies |
| `--cv-danger` | `#EF4444` | `#DC2626` | Check halo, blunder, resign, low clock |
| `--cv-info` | `#38BDF8` | `#0284C7` | Brilliant moves, hints, tablebase info |

## 3. Board Themes
- **Emerald (Default):** Light `#EAEEDB` / Dark `#4E7B63` / Last move `#D9C75B`
- **Obsidian:** Light `#D2D8DC` / Dark `#3B4A54` / Last move `#64B58D`
- **Walnut:** Light `#F0D9B5` / Dark `#A6754B` / Last move `#E2C258`
- **Arctic:** Light `#E8F0F6` / Dark `#5E83A1` / Last move `#EAB308`

## 4. Typography
- **UI & Vietnamese Copy:** `Be Vietnam Pro` (weights 400, 500, 600, 700), body 15–16px, line-height 1.55.
- **Notation, FEN, Clocks, Elo:** `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
- **Craft Rules:** No eyebrow kickers above headings, no gradient text, no one-sided colored bars on rounded boxes, no emojis as structural icons (use `lucide-react` & Staunton SVG exclusively).

## 5. Performance & Browser Surfaces
- Pure CSS radial gradients only (no `blur-[130px]` ambient layers).
- Custom themed `::selection`, `caret-color`, `:focus-visible` ring, and subtle emerald scrollbars.
- `.card-virtual` uses `content-visibility: auto` on long lists.
- Touch targets `>= 44x44px`, mobile bottom nav `<= 5` items with safe-area insets.
