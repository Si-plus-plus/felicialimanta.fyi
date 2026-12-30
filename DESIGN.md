# Design System & Convention Guideline — `felicialimanta.fyi`

> **Purpose**: Single source of truth for replicating and extending the visual design of `felicialimanta.fyi` without prior context.
> **Audience**: Optimized for unambiguous parsing by AI coding agents, LLMs, and human contributors.
> **Stack**: Pure semantic CSS + CSS Custom Properties (no CSS framework, no Tailwind). Self-hosted `Noto Sans`. Light & Dark themes via `[data-theme]`.

---

## 1. Design Principles & Invariants

Follow these rules strictly when creating or modifying any UI:

1. **Editorial Minimalism**: High whitespace, single-column `680px` reading measure, monochrome canvas, and a single muted violet accent (`--accent`).
2. **Flat by Default**: Separate content with whitespace and `1px solid var(--lines)` hairline dividers—**not** filled cards, heavy borders, or drop shadows.
3. **Opacity-Driven Hierarchy**: Express text hierarchy using `--text-primary` at deliberate opacity tiers (`1.0`, `0.85`, `0.7`, `0.5`, `0.4`) rather than inventing extra gray hex codes.
4. **Proportional Scaling**: Use `rem` (or `em`) for typography so the user-controlled `--font-size-base` (`12px`–`24px`) scales the entire interface cleanly.
5. **Inverted Active States**: Active filter pills and segmented controls invert monochrome (`background: var(--text-primary); color: var(--bg-primary)`), reserving `--accent` for hover states, links, highlights, and key metrics.
6. **Subtle Tactile Feedback**: Every interactive element transitions smoothly (`var(--transition-speed) ease` = `0.3s ease`) with gentle micro-motion (`2px`–`12px` shifts).
7. **Zero Unstyled FOUC**: Theme (`data-theme`) and root font size (`--font-size-base`) must be applied synchronously in `<head>` before first paint.

### Anti-Patterns (DO NOT)
- **DO NOT** introduce utility CSS frameworks (Tailwind, Bootstrap) or external icon libraries.
- **DO NOT** use saturated background fills, gradients on cards/buttons, or heavy box shadows (`> 0.15` alpha in light mode).
- **DO NOT** hardcode `#ffffff`, `#000000`, or `#4f3b78` in components; always use CSS variables (except static email templates or data-URI SVGs that cannot read CSS vars).
- **DO NOT** copy legacy fallback tokens (`--bg-secondary`, `--border-color`, `--text-secondary`, `--bg-surface`, `#9d4edd`) found in `MermaidRenderer.svelte` or unused `.travel-btn` rules—they are non-canonical.

---

## 2. Color System & Theming

### 2.1 Core Semantic Tokens

Define these on `:root`. Every component MUST consume these tokens.

| CSS Variable | Light Theme (Default) | Dark Theme (`[data-theme='dark']`) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-primary` | `#ffffff` | `#0a0a0a` | Page canvas, floating panels, inverted text on dark fills |
| `--text-primary` | `#171717` | `#fafafa` | Primary text, headings, inverted active button backgrounds |
| `--accent` | `#4f3b78` | `#a592d6` | Links, hover states, nav slash prefix, key metrics, `::selection`, click burst |
| `--lines` | `#e5e7eb` | `#262626` | `1px`/`2px` dividers, borders, code backgrounds, scrollbar thumb, slider track |
| `--color-bg-panel` | `rgba(255, 255, 255, 0.85)` | `rgba(10, 10, 10, 0.85)` | Translucent panel backdrop (reserved token) |

### 2.2 Derived Tints & Component Surfaces

Use `color-mix()` where possible; use theme-scoped `rgba` / hex only for opaque sticky surfaces or browser compatibility.

| Purpose | Light Value | Dark Value | Notes |
| :--- | :--- | :--- | :--- |
| Text selection (`::selection`) | `bg: var(--accent)`, `color: var(--bg-primary)` | Same | High contrast accent highlight |
| Card hover tint | `color-mix(in srgb, var(--accent) 4%, transparent)` | Same | Series navigation boxes |
| Badge tint (Pinned) | `color-mix(in srgb, var(--accent) 10%, transparent)` | Same | `.pinned-badge` background |
| Search match `<mark>` | `rgba(79, 59, 120, 0.15)` | `rgba(165, 146, 214, 0.25)` | Text color `var(--accent)` |
| Disabled / unavailable text | `color-mix(in srgb, var(--text-primary) 25%–28%, transparent)` | Same | Unavailable filter pills/segments |
| Disabled / unavailable border | `color-mix(in srgb, var(--lines) 55%, transparent)` | Same | Unavailable tag buttons |
| Opaque table header (`thead`) | `#f3f4f6` | `#18181b` | Required when sticky columns scroll underneath |
| Opaque category row | `#f8f9fa` (hover `#f1f3f5`) | `#141416` (hover `#1c1c1f`) | Collapsible matrix category rows |
| Matrix row hover tint | `rgba(79, 59, 120, 0.04)` | `rgba(165, 146, 214, 0.08)` | Highlighted data row |
| Matrix column hover tint | `rgba(79, 59, 120, 0.03)` | `rgba(165, 146, 214, 0.06)` | Highlighted data column |
| Muted accent dot (summary) | `#9d8ec4` (`opacity: 0.7`) | `#c4b5fd` (`opacity: 0.75`) | Category-level active indicator |
| Map marker fill | `#a592d6` | `#a592d6` | Stroked with `var(--bg-primary)` |
| Error text (fallback) | `#e53e3e` | `#e53e3e` | Diagram render errors |

### 2.3 Theme Resolution Rules

1. **Attribute**: `document.documentElement.setAttribute('data-theme', 'light' | 'dark')`.
2. **Persistence**: `localStorage.getItem('theme')` (`'light'` or `'dark'`).
3. **System Fallback**: If no valid `localStorage` value exists, read `window.matchMedia('(prefers-color-scheme: dark)').matches`.
4. **CSS Cascade**:
   ```css
   :root {
     --bg-primary: #ffffff;
     --text-primary: #171717;
     --accent: #4f3b78;
     --lines: #e5e7eb;
     --color-bg-panel: rgba(255, 255, 255, 0.85);
     --font-size-base: 16px;
     --transition-speed: 0.3s;
   }

   :root[data-theme='dark'] {
     --bg-primary: #0a0a0a;
     --text-primary: #fafafa;
     --accent: #a592d6;
     --lines: #262626;
     --color-bg-panel: rgba(10, 10, 10, 0.85);
   }

   :root[data-theme='light'] {
     --bg-primary: #ffffff;
     --text-primary: #171717;
     --accent: #4f3b78;
     --lines: #e5e7eb;
     --color-bg-panel: rgba(255, 255, 255, 0.85);
   }

   @media (prefers-color-scheme: dark) {
     :root:not([data-theme='light']) {
       --bg-primary: #0a0a0a;
       --text-primary: #fafafa;
       --accent: #a592d6;
       --lines: #262626;
       --color-bg-panel: rgba(10, 10, 10, 0.85);
     }
   }
   ```
5. **Pre-Paint Inline Script** (in `<head>`):
   ```html
   <script>
     try {
       const storedTheme = localStorage.getItem('theme');
       const theme = (storedTheme === 'dark' || storedTheme === 'light')
         ? storedTheme
         : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
       document.documentElement.setAttribute('data-theme', theme);
       const fontSize = localStorage.getItem('font-size');
       if (fontSize) {
         document.documentElement.style.setProperty('--font-size-base', fontSize + 'px');
       }
     } catch (e) {}
   </script>
   ```

---

## 3. Typography

### 3.1 Font Families & Loading

- **Primary (UI & Prose)**: Self-hosted `'Noto Sans'` (weights `400` and `500`, `font-display: swap`):
  ```css
  @font-face {
    font-family: 'Noto Sans';
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url('/fonts/noto-sans-regular.woff2') format('woff2');
  }

  @font-face {
    font-family: 'Noto Sans';
    font-style: normal;
    font-weight: 500;
    font-display: swap;
    src: url('/fonts/noto-sans-medium.woff2') format('woff2');
  }
  ```
- **Body Font Stack**:
  ```css
  font-family: 'Noto Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  ```
- **Monospace Stack** (inline code, code blocks):
  ```css
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  ```
- **Font Smoothing** (on `body`):
  ```css
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  ```

### 3.2 User-Scalable Root Font Size

- `html { font-size: var(--font-size-base, 16px); }`
- Include `<meta name="text-scale" content="scale" />` in `<head>`.
- Floating control panel adjusts `--font-size-base` in `2px` steps within `[12px, 24px]`, persisted to `localStorage` key `'font-size'`.

### 3.3 Type Scale Specification

| Role / Element | Size | Weight | Line Height | Letter Spacing | Opacity | Transform / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Error Status (`404`) | `5rem` | `500` | `1` | normal | `1` | Color `var(--accent)` |
| Page Title / Article `h1` | `2.25rem` | `500` | `1.2` | `-0.03em` | `1` | `.page-title`, `.article-header h1` |
| Stat Metric Value | `2.25rem` | `500` | `1.2` | normal | `1` | Color `var(--accent)` |
| Home Site Title | `2rem` | `500` | `1.6` | `-0.03em` | `1` | `.home-header .site-title` |
| Error Heading | `1.75rem` | `500` | `1.6` | normal | `1` | `.error-section .message` |
| Section Heading `h2` | `1.5rem` | `500` | `1.6` | `-0.02em` | `1` | `margin: 32px 0 20px` (article: `56px 0 24px`) |
| Article List Title | `1.35rem` | `400` | `1.6` | `-0.01em` | `1` | Hover turns `var(--accent)` |
| Inner Site Title | `1.25rem` | `500` | `1.6` | `-0.02em` | `1` | `.inner-header .site-title` |
| Article Subtitle / Lead | `1.2rem` | `400` | `1.5` | normal | `0.7` | `.article-header .article-description` |
| Subheading `h3` | `1.2rem` | `500` | `1.6` | `-0.015em` | `0.9` | `margin: 28px 0 16px` (article: `40px 0 16px`) |
| Subheading `h4` | `1rem` | `500` | `1.6` | normal | `0.85` | `margin: 20px 0 12px` (article: `28px 0 12px`) |
| Body / Prose Paragraph | `1rem` | `400` | `1.6`–`1.8` | normal | `0.85`–`0.9` | Article prose uses `1.8` line-height, `0.85` opacity |
| List Card Description | `0.95rem` | `400` | `1.5` | normal | `0.7` | Clamped to 2 lines (`line-clamp: 2`) |
| Search Snippet | `0.9rem` | `400` | `1.5` | normal | `0.75` | Highlighted matches inside `<mark>` |
| Article Header Date | `0.9rem` | `400` | `1.6` | `0.05em` | `0.5` | `text-transform: uppercase` |
| Nav Links / List Date / Footer / Captions / Search Input | `0.85rem` | `400`–`500` | `1.5`–`1.6` | `0` (`0.05em` for dates) | `0.5`–`0.8` | Nav links: `500` (active/hover `600`) |
| Tag Filter Pill | `0.82rem` | `400` | `1.4` | normal | `0.6` | Active/hover `1.0` |
| Segmented Control / Reset / Series Label | `0.78rem`–`0.8rem` | `500` | `1.4` | normal | `0.55`–`1` | Series label uses `var(--accent)` |
| Table Header / Stat Label | `0.75rem` | `500`–`600` | `1.25` | `0.04em`–`0.05em` | `0.65`–`0.7` | `text-transform: uppercase` |
| Tooltip Text | `0.72rem` | `400` | `1.3`–`1.35` | normal | `1` | Inverted `bg: var(--text-primary)`, `color: var(--bg-primary)` |
| Micro Badge (Pinned) | `0.58rem` | `500` | `1` | `0.06em` | `0.85` | `text-transform: uppercase`, color `var(--accent)` |

### 3.4 Opacity Tiers (Quick Reference)

- `1.0` — Headings, titles, active controls, hovered links.
- `0.85`–`0.9` — Body copy, lists, blockquotes, subscribe button default.
- `0.7`–`0.8` — Bio, subtitles, descriptions, snippets, nav links default, tag text.
- `0.5`–`0.6` — Dates, captions, footer, read articles, empty states, default control buttons.
- `0.4`–`0.45` — Decorative icons, dot separators (`·`), reading-minute metadata, inactive matrix dots.

---

## 4. Layout, Spacing & Responsive System

### 4.1 Page Shell

Every page renders inside a single centered flex-column container:

```css
html {
  font-size: var(--font-size-base, 16px);
  box-sizing: border-box;
  scrollbar-gutter: stable;
}

*, *:before, *:after {
  box-sizing: inherit;
}

.container {
  max-width: 680px;
  margin: 0 auto;
  padding: 80px 24px 40px;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

main {
  flex: 1;
  view-transition-name: main-content;
}
```

### 4.2 Header Variants

1. **Home Header (`.site-header.home-header`)** — Used on `/`:
   - Vertical stack: `<h1 class="site-title">` (`2rem`, `margin-bottom: 16px`) → `<p class="site-bio">` (`1rem`, `opacity: 0.8`, `margin-bottom: 32px`) → `<nav class="site-nav">` (`margin-top: 16px`).
   - Bottom separator: `padding-bottom: 40px; border-bottom: 1px solid var(--accent); margin-bottom: 24px;`.
2. **Inner Header (`.site-header.inner-header`)** — Used on all other routes (`/about`, `/articles/[slug]`, `/globetrotter`, error):
   - Container resets `padding-top: 0` via `.container:has(.inner-header)` so the header owns its own symmetric vertical padding.
   - Responsive flex row: `display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px;`.
   - Left: `<h1 class="site-title">` (`1.25rem`, `line-height: 1.3`, `margin: 0`, `white-space: nowrap`). Right: `<nav class="site-nav">` (`gap: 10px 24px`, `white-space: nowrap` links).
   - Padding & separator: `padding: 24px 0; border-bottom: 2px solid var(--lines); margin-bottom: 40px;`.

### 4.3 Footer

```css
footer {
  margin-top: 80px;
  padding-top: 40px;
  border-top: 1px solid var(--lines);
  font-size: 0.85rem;
  color: var(--text-primary);
  opacity: 0.6;
  text-align: center;
  transition: border-color var(--transition-speed) ease, color var(--transition-speed) ease;
}
```
Contains a centered `.footer-subscription` (`margin-bottom: 24px`) above `.footer-credit` (`margin: 0`).

### 4.4 Spacing Scale

Use a 4px / 8px vertical rhythm:
- **Micro gaps**: `4px`, `8px`, `10px`, `12px` (icon gaps, tag lists, stacked controls)
- **Element spacing**: `16px`, `20px`, `24px` (paragraph bottom margin `24px`, card padding `16px 20px`, container horizontal padding `24px`)
- **Section spacing**: `32px`, `40px`, `48px`, `56px` (controls bottom `32px`, section bottom `40px`, figures/hr `48px 0`, article `h2` top `56px`)
- **Page boundaries**: `80px` (container top padding, footer top margin, error section vertical padding)

### 4.5 Responsive Breakpoints & Interaction Queries

| Media Query | Behavior |
| :--- | :--- |
| `@media (min-width: 560px)` | `.controls-top` switches from `flex-direction: column` to `row` (`justify-content: space-between; align-items: center`). Edge-aligned tooltips on `.length-control` switch alignment. |
| `@media (max-width: 600px)` | `.stats-grid` collapses from `repeat(4, 1fr)` to `repeat(2, 1fr)`. |
| `@media (hover: hover)` | Enables desktop article list hover effects: `translateX(12px)`, title turns `var(--accent)`, and `.article-footer` overlays `.article-description` and `.article-tags` in the same `grid-area: 1 / 1` cell (swapping opacity on hover/focus-visible). Touch devices show both stacked vertically. |
| `@media (prefers-reduced-motion: reduce)` | Collapses all animations, transitions, and view transitions to instant (`0s` / `1ms`), except `.burst-line` (see §8.4). |

### 4.6 Z-Index Scale

| Layer | `z-index` | Element |
| :--- | :--- | :--- |
| Inline canvas | `1`–`2` | Matrix connector lines (`1`), matrix dots (`2`) |
| Local floating | `10` | Map zoom control panel |
| Table sticky & tooltips | `30`–`70` | Table headers (`30`), filter tooltips (`40`), sticky column (`45`), header tooltips (`50`), sticky corner (`60`), hovered sticky row (`65`), skill tooltips (`70`) |
| Global floating UI | `1000` | `.control-panel` (font size & theme toggle) |
| Global FX | `10000` | `.burst-container` (click burst animation) |
| Fullscreen overlay | `99999` | `.mermaid-modal-backdrop` |

---

## 5. Buttons, Links & Interactive Controls

### 5.1 Navigation Links (`.site-nav a`)
- Signature `/` prefix rendered via `::before` in `var(--accent)`.
- Default: `font-size: 0.85rem; font-weight: 500; opacity: 0.8; color: var(--text-primary); text-decoration: none;`.
- `::before`: `content: '/'; color: var(--accent); margin-right: 8px; font-weight: 600; opacity: 0.8; font-size: 1.1em; transition: transform 0.3s ease;`.
- Hover / `.active`: `opacity: 1; color: var(--accent); font-weight: 600;`.
- Hover prefix motion: `transform: translateX(-4px);`.

### 5.2 Inline Content Links (`main a`)
- Default: `color: var(--accent); text-decoration: none; border-bottom: 1px solid transparent; transition: border-color 0.3s ease, color 0.3s ease;`.
- Hover: `border-bottom-color: var(--accent);`.
- Exclude utility links/buttons (`.article-link`, `.tag-button`, `.length-btn`, `.reset-btn`, `.site-title a`, `.series-nav-box`) from this underline rule.

### 5.3 Outlined Pill CTA (`.subscribe-btn`)
- Default: `display: inline-flex; align-items: center; gap: 8px; padding: 8px 18px; border: 1px solid var(--lines); border-radius: 20px; background: transparent; color: var(--text-primary); font-size: 0.85rem; font-weight: 500; opacity: 0.85;`.
- Leading icon (`.subscribe-icon`): `14px × 14px`, `color: var(--accent)`.
- Hover: `border-color: var(--accent); color: var(--accent); opacity: 1; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(79, 59, 120, 0.12);`. Icon transforms `scale(1.2) rotate(15deg)`. Triggers click burst at button's top-right corner on `mouseenter`.

### 5.4 Solid Primary Button (`.back-link` / Error CTA)
- Default: `display: inline-block; padding: 0.75rem 1.5rem; border-radius: 4px; background-color: var(--text-primary); color: var(--bg-primary); font-size: 0.95rem; font-weight: 500; text-decoration: none;`.
- Hover: `background-color: var(--accent);`.

### 5.5 Filter Tag Pill (`.tag-button`)
- Default: `padding: 5px 13px; border: 1px solid var(--lines); border-radius: 99px; background: transparent; color: var(--text-primary); opacity: 0.6; font-size: 0.82rem; line-height: 1.4; white-space: nowrap;`.
- Hover / focus-visible (enabled, inactive; hover scoped to `@media (hover: hover)`): `border-color: var(--accent); color: var(--accent); opacity: 1;`.
- Active: `background: var(--text-primary); color: var(--bg-primary); border-color: var(--text-primary); opacity: 1;` (hover under `@media (hover: hover)` dims only to `opacity: 0.85` without overriding color).
- Unavailable (`.unavailable`): `opacity: 1; color: color-mix(in srgb, var(--text-primary) 28%, transparent); border-color: color-mix(in srgb, var(--lines) 55%, transparent); cursor: not-allowed; user-select: none;`, reveals CSS tooltip via `data-tooltip`.

### 5.6 Segmented Pill Control (`.length-control` + `.length-btn`)
- Outer track: `display: inline-flex; align-items: center; border: 1px solid var(--lines); border-radius: 99px; padding: 3px; background: transparent;`.
- Segment (`.length-btn`): `padding: 4px 12px; border-radius: 99px; font-size: 0.78rem; font-weight: 500; line-height: 1.4; opacity: 0.55; white-space: nowrap;`.
- Divider (`.length-divider`): `width: 1px; height: 12px; background-color: var(--lines);`. Automatically hides (`opacity: 0`) when immediately before or after `.length-btn.active`.
- Hover / focus-visible (enabled, inactive; hover scoped to `@media (hover: hover)`): `color: var(--accent); opacity: 1;`.
- Active: `background: var(--text-primary); color: var(--bg-primary); opacity: 1;` (hover under `@media (hover: hover)` dims only to `opacity: 0.85` without overriding color).
- Unavailable: `color: color-mix(in srgb, var(--text-primary) 25%, transparent); cursor: not-allowed;`, shows CSS tooltip via `data-tooltip`.

### 5.7 Subtle Text Action (`.reset-btn`)
- `margin-left: auto; font-size: 0.78rem; font-weight: 500; color: var(--accent); opacity: 0.75; padding: 4px 6px; text-decoration: none;`.
- Hover: `opacity: 1; text-decoration: underline;`.

### 5.8 Floating Control Panel & Icon Buttons (`.control-panel`, `.map-control-panel`)
- Container: `position: fixed; bottom: 24px; right: 24px;` (or `position: absolute; bottom: 1.5rem; right: 1.5rem;` inside map), `display: flex; align-items: center; background: var(--bg-primary); border: 1px solid var(--lines); border-radius: 24px; padding: 4px 12px;`.
- Shadow: `0 4px 12px rgba(0, 0, 0, 0.03)` (light) | `0 4px 20px rgba(0, 0, 0, 0.4)` (dark).
- Button (`.control-btn`): `background: transparent; border: none; color: var(--text-primary); font-size: 0.85rem; font-weight: 500; padding: 6px 8px; opacity: 0.5; cursor: pointer; display: flex; align-items: center; justify-content: center;`.
- Hover: `color: var(--accent); opacity: 1;`.
- Divider (`.control-divider`): `width: 1px; height: 14px; background-color: var(--lines); margin: 0 4px;`.

### 5.9 Search Input (`.search-container` + `.search-input`)
- Input: `width: 100%; padding: 6px 30px 6px 34px; font-family: inherit; font-size: 0.85rem; line-height: 1.5; border: 1px solid var(--lines); border-radius: 99px; background: transparent; color: var(--text-primary); opacity: 0.65;`.
- Hide native WebKit search decorations (`-webkit-appearance: none`).
- Leading icon (`.search-icon`): `14px`, `left: 13px; top: 50%; transform: translateY(-50%); opacity: 0.4;`. Turns `color: var(--accent); opacity: 0.85;` on `:focus-within`.
- Hover / Focus: `outline: none; border-color: var(--accent); opacity: 1;`.
- Trailing clear button (`.clear-btn`): `right: 10px; top: 50%; transform: translateY(-50%); font-size: 1.1rem; opacity: 0.5;` → hover `color: var(--accent); opacity: 1;`.

### 5.10 Range Slider (`.timeline-slider`)
- Track: `-webkit-appearance: none; height: 6px; background: var(--lines); border-radius: 4px; outline: none;`.
- Thumb: `16px × 16px; border-radius: 50%; background: var(--accent); cursor: pointer; transition: transform 0.1s;`. Hover: `transform: scale(1.2)`.

---

## 6. Component & Content Patterns

### 6.1 Article List Item (`.article-item`)
- Border: `border-bottom: 1px solid var(--lines)` (`none` on `:last-child`).
- Read state (`.article-item.read`): `opacity: 0.5`, restores to `opacity: 1` on `:hover`.
- Link padding: `32px 0` (touch) / `32px 0 18px` (hover-capable devices).
- Optional `.pinned-badge`: `position: absolute; top: 32px; right: 0; padding: 2px 8px; border-radius: 99px; font-size: 0.58rem; font-weight: 500; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); opacity: 0.85;`. When pinned, `.article-date` gets `padding-right: 4.25rem`.
- Metadata row (`.article-tags`): Flex wrap, `gap: 8px`. Tags (`#tag`) in `var(--accent)` (`opacity: 0.8`, `0.85rem`), separated by `·` (`opacity: 0.45`) from reading minutes (`opacity: 0.45`).

### 6.2 Series Navigation Card (`.series-nav-box`)
- Container: `display: flex; align-items: center; gap: 16px; padding: 16px 20px; border: 1px solid var(--lines); border-radius: 8px; background: transparent; color: var(--text-primary); text-decoration: none;`.
- `.next-box`: `justify-content: space-between; text-align: right;`.
- Hover: `border-color: var(--accent); background: color-mix(in srgb, var(--accent) 4%, transparent); transform: translateY(-2px); box-shadow: 0 4px 12px rgba(79, 59, 120, 0.08);` (dark: `0 4px 16px rgba(0, 0, 0, 0.3)`).
- Arrow (`.box-arrow`): `1.25rem`, `color: var(--accent)`. Shifts `-4px` (`.prev-box:hover`) or `+4px` (`.next-box:hover`).

### 6.3 Editorial Prose Elements (`.article-content` & `main`)
- **Paragraphs**: `margin-bottom: 24px; font-size: 1rem; line-height: 1.8; opacity: 0.85;`.
- **Blockquotes**: `border-left: 3px solid var(--lines); margin: 24px 0` (article: `40px 0`), `padding-left: 20px` (article: `24px`), `font-style: italic; opacity: 0.7–0.85;`. Hover shifts `border-color: var(--accent)`. Optional `<cite>` inside: `display: block; font-size: 0.85rem; font-style: normal; opacity: 0.65;`.
- **Lists**: `margin-bottom: 24px; padding-left: 20px–24px; line-height: 1.8; opacity: 0.85–0.9;`, `li { margin-bottom: 8px; }`. Unstyled vertical link list utility: `ul.contact-list { list-style: none; padding: 0; margin: 0 0 24px 0; display: flex; flex-direction: column; gap: 10px; }`.
- **Inline Code**: `background-color: var(--lines); padding: 4px 6px; border-radius: 4px; font-size: 0.85em;`.
- **Code Blocks (`pre`)**: `background-color: var(--lines); padding: 24px; border-radius: 8px; overflow-x: auto; margin: 32px 0; line-height: 1.6;`. Inner `pre code` resets padding/background and sets `font-size: 0.9em`.
- **Horizontal Rule (`hr`)**: `border: 0; border-top: 1px solid var(--lines); margin: 48px 0;`.
- **Images & Videos (`.article-image`, `.article-video`)**:
  - Wrapper: `margin: 48px 0; text-align: center;`.
  - Media (`img`, `iframe`): `border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05); display: block; margin: 0 auto;`. Video `iframe` uses `width: 100%; aspect-ratio: 16 / 9; border: 0;`.
  - Caption (`figcaption`): `margin-top: 12px; font-size: 0.85rem; color: var(--text-primary); opacity: 0.6; font-style: italic;`.
  - Markdown image sizing convention: appending `#50` to an image src renders `style="width: 50%;"`.

### 6.4 Tooltips
- Inverted contrast pill/box: `background-color: var(--text-primary); color: var(--bg-primary); border: 1px solid var(--lines); border-radius: 4px–6px; padding: 5px 10px` (or `6px 10px`), `font-size: 0.72rem; line-height: 1.3; pointer-events: none; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12–0.15);`.
- Hidden by default (`opacity: 0; visibility: hidden; transform: translateY(±4px)`), transitions in over `0.18s–0.2s ease` to `opacity: 1; visibility: visible; transform: translateY(0)`.

### 6.5 Tables & Data Visualizations
- **Standard Table (`.history-table`)**: `width: 100%; border-collapse: collapse; text-align: left;`. Cells: `padding: 1rem 1.5rem; border-bottom: 1px solid var(--lines); font-size: 0.95rem;`. Headers: `0.75rem` uppercase, `opacity: 0.7`. Row hover: `background: var(--lines)`. Primary/date column in `var(--accent)`, `font-weight: 500`.
- **Interactive Matrix (`.skills-table`)**: Contained in `border: 1px solid var(--lines); border-radius: 8px; overflow-x: auto;`. Sticky `230px` opaque left column with `box-shadow: inset -1px -1px 0 var(--lines)` and a `6px` fade-out right gradient shadow. Category rows toggle open/closed with a `14px` chevron rotating `90deg` (`0.25s ease`).
- **Stat Cards (`.stats-grid` / `.stat-card`)**: 4-column grid (`2` columns `<= 600px`), `gap: 1rem`, borderless `var(--bg-primary)` surface, `padding: 1.5rem 1rem`, centered stack of `2.25rem` accent number + `0.75rem` uppercase label (`opacity: 0.7`). Hover: `translateY(-2px)`.
- **SVG Map (`.map-container`)**: `border-radius: 0.5rem`, `45deg` hatched water pattern (`stroke: var(--text-primary)`, opacity `0.12` light / `0.22` dark), land filled `var(--bg-primary)` with `0.5px` stroke (`opacity: 0.2`), `#a592d6` markers, zoom-normalized sizing via `--zoom-k`.

### 6.6 Email Newsletter Template (`src/lib/assets/email-template.html`)
- Light-mode only (`#FFFFFF` background, `#171717` text, `#4F3B78` accent, `#E5E7EB` hairlines).
- Same `680px` max-width container (`padding: 40px 24px`), `Noto Sans` via Google Fonts.
- Header right-aligned with `/felicialimanta.fyi` (`/` in `#4F3B78`, weight `600`, `margin-right: 8px`) above `1px solid #4F3B78` divider.
- Article preview framed by top/bottom `16px`-tall open hairline brackets (`8px` corners) with blurred teaser text (`filter: blur(4px); opacity: 0.5`).
- Primary CTA: solid `#4F3B78` background, `#ffffff` text, `padding: 14px 28px`, `border-radius: 8px`, `font-weight: 600`, `font-size: 14px`.

---

## 7. Border Radius, Elevation & Scrollbars

### 7.1 Border Radius Tokens

| Value | Usage |
| :--- | :--- |
| `2px` | Inline search highlight `<mark>` |
| `4px` | Inline `<code>`, solid `.back-link`, compact chart buttons, compact tooltips |
| `6px` | Filter tooltips |
| `8px` (`0.5rem`) | Series nav cards, images, video iframes, `<pre>` blocks, table/map containers, email CTA |
| `12px` (`0.75rem`) | Fullscreen modal dialog, timeline controls container |
| `20px`–`24px` | `.subscribe-btn` (`20px`), floating `.control-panel` (`24px`) |
| `99px` / `50%` | Filter pills, search input, segmented controls, pinned badge, slider thumb (`50%`) |

### 7.2 Elevation (Box Shadows)

Use shadows sparingly—only for floating controls, hovered elevated cards/buttons, media frames, tooltips, and modals:

| Context | Light Shadow | Dark Shadow |
| :--- | :--- | :--- |
| Floating control panel | `0 4px 12px rgba(0, 0, 0, 0.03)` | `0 4px 20px rgba(0, 0, 0, 0.4)` |
| Media (`img`, `iframe`) | `0 4px 12px rgba(0, 0, 0, 0.05)` | Same |
| Series card hover | `0 4px 12px rgba(79, 59, 120, 0.08)` | `0 4px 16px rgba(0, 0, 0, 0.3)` |
| Subscribe button hover | `0 4px 12px rgba(79, 59, 120, 0.12)` | Same |
| Tooltips | `0 4px 12px rgba(0, 0, 0, 0.12–0.15)` | Same |
| Fullscreen modal | `0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)` | Same |

### 7.3 Custom Scrollbar (WebKit)

```css
::-webkit-scrollbar { width: 14px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background-color: var(--lines);
  border-radius: 14px;
  border: 4px solid var(--bg-primary);
  transition: background-color var(--transition-speed) ease;
}
::-webkit-scrollbar-thumb:hover { background-color: var(--accent); }
```

---

## 8. Motion, Micro-Interactions & Accessibility

### 8.1 Timing & Easing
- **Standard token**: `--transition-speed: 0.3s` with `ease` (theme switches, borders, colors, opacity, transforms).
- **Article list hover shift**: `0.3s cubic-bezier(0.4, 0, 0.2, 1)`.
- **Tooltip reveal**: `0.18s`–`0.2s ease`.
- **Page entrance (`.fade-in`)**: `0.4s ease-out forwards` (`opacity: 0, translateY(4px)` → `opacity: 1, translateY(0)`).

### 8.2 Signature Click Burst (`src/lib/clickBurst.ts`)
- Triggered globally on every `document` click (and on `.subscribe-btn` `mouseenter`).
- Renders a fixed `0×0` `.burst-container` (`z-index: 10000`, `pointer-events: none`) with 4 directional `.burst-line` bars (`n`, `s` = `2px × 6px`; `e`, `w` = `6px × 2px`) colored `var(--accent)`.
- Each bar shoots `12px` outward while scaling `0.5 → 1` and fading `1 → 0` over `0.18s cubic-bezier(0.1, 0.8, 0.3, 1)`, then is removed from the DOM after `180ms`.

### 8.3 Route Transitions
- Uses native `document.startViewTransition` inside SvelteKit's `onNavigate`.
- Named transition elements: `main` (`main-content`) and `.random-article-btn` (`random-article`).

### 8.4 Reduced Motion & Accessibility
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` zeroes out all durations/delays and disables `::view-transition-*` animations, intentionally exempting `:not(.burst-line)` so subtle click feedback remains.
- **Keyboard & Screen Readers**:
  - Every icon-only button MUST have `title` and `aria-label`.
  - Decorative SVGs, dividers, and separators (`·`, arrows) MUST have `aria-hidden="true"`.
  - Unavailable filters render as `<span>` with `aria-disabled="true"` and descriptive `aria-label` (not clickable links).
  - Hover reveals on interactive cards MUST also trigger on `:focus-visible`.
  - Fullscreen modals MUST close on `Escape` and lock document scroll while open.

---

## 9. Iconography

- **Style**: Inline Lucide-style stroke SVGs—`viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`.
- **Sizes**:
  - `14px`: Inline UI icons (search magnifier, subscribe envelope, accordion chevron).
  - `16px`: Control panel icons (theme moon/sun, map zoom `+/-`, fullscreen expand).
  - `18px`: Modal close (`×`).
  - `8px`–`10px`: Filled micro-badges (pinned thumbtack, `fill="currentColor"`).
- **Typographic Glyphs**: Use plain Unicode characters for `/` (nav prefix), `←` / `→` (series arrows), `·` (metadata separator), `●` / `·` (matrix dots), and `×` (clear search).

---

## 10. Agent Pre-Ship Checklist

Before finishing any UI change, verify all items:

- [ ] Uses only canonical tokens (`--bg-primary`, `--text-primary`, `--accent`, `--lines`, `--font-size-base`, `--transition-speed`).
- [ ] Works identically in both `[data-theme='light']` and `[data-theme='dark']` (and OS `prefers-color-scheme: dark`).
- [ ] All font sizes use `rem` / `em` so `A-`/`A+` (`12px`–`24px`) scales cleanly without clipping or overflow.
- [ ] Fits cleanly within the `680px` container on mobile (`375px`) and desktop (`1280px+`).
- [ ] Interactive states define hover, active/focus-visible, and disabled states with `var(--transition-speed) ease`.
- [ ] No heavy shadows, no saturated backgrounds, no external CSS/icon dependencies.
- [ ] Accessible: `aria-label` on icon buttons, `aria-hidden="true"` on decorative elements, keyboard-navigable.
