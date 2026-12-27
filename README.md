# Persian Markdown Preview

<p align="center">
  <strong>English</strong> · <a href="./README.fa.md">فارسی (Persian)</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-FFD54F.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/VS%20Code-1.70%2B-007ACC.svg" alt="VS Code 1.70+" />
  <img src="https://img.shields.io/badge/Font-Vazirmatn%20Bundled-FFE082.svg" alt="Vazirmatn Bundled" />
</p>

A lightweight, reading-focused upgrade for VS Code's built-in **Markdown Preview** — built for **Persian & RTL** perfection while delivering a cleaner, more enjoyable reading experience for **English and every other language**.

---

## Features

### 1. Typography & Color Hierarchy (All Languages)
- **Bundled Vazirmatn Font (`Regular`, `Medium`, `Bold`)** — Works globally out of the box with zero local font installation required.
- **Yellow Heading Hierarchy (`H1`, `H2`, `H3`) Across All Languages**
  - **Dark & High-Contrast themes:** `H1` `#FFD54F` · `H2` `#FFE082` · `H3` `#FFF176`
  - **Light theme (accessible contrast):** `H1` `#B27B00` · `H2` `#C68A00` · `H3` `#D49B00`
- **Polished Reading Typography** — Balanced line height, horizontal scroll wrappers for wide tables, subtle zebra striping and hover highlights, refined inline `code` pills, and styled `<kbd>` keycaps.

### 2. Smart Persian & RTL Engine
- **Per-Block RTL / LTR Detection** — Persian and Arabic paragraphs, headings, lists, blockquotes, tables, and `<details>` automatically align **RTL** — even when a line begins with an English word or inline code (e.g. `FastAPI` or `` `app/main.py` ``). English and other LTR languages stay **default LTR**.
- **Complete RTL Layout** — Right-side blockquote accent borders, properly indented RTL lists & checkboxes, RTL table column ordering, and isolated inline links.
- **Persian Glyphs Inside Code Blocks** — Unicode-range scoped `@font-face` keeps code strictly monospace & LTR while rendering Persian comments in crisp `Vazirmatn`.
- **Structured 2/3-Column Grid for Plaintext Step Lists** — Automatically formats numbered or key-value plaintext Persian `<pre>` blocks into an aligned RTL grid (number column, label column, description column) with isolated inline Latin paths and flags (`/health`, `--repo <repo>`).
- **Safe Diagrams & Math** — `mermaid`, `svg`, `katex`, and ASCII/box-drawing diagrams always stay strictly LTR.

### 3. Enhanced Reading Experience (All Languages)
- **Reading Progress Bar** — Minimal golden-yellow bar at the top showing how far you are through the document.
- **Floating Reading Toolbar** (low-profile, persisted in `localStorage`):
  - **☰ Table of Contents (TOC) Drawer** — Auto-built from `H1`–`H4` with per-heading RTL/LTR alignment, smooth scroll, and active section highlighting.
  - **⇔ Comfortable Reading Width** — Toggle between centered `880px` reading mode and full width.
  - **A- / A+ Font Scaling** — Adjust preview font size from `85%` to `135%` in `5%` steps.
  - **Direction Mode Cycle** — Switch between `AUTO` (smart per-block), `RTL`, and `LTR` anytime.
  - **Estimated Reading Time** — Live word count and reading time badge.
- **GitHub-Style Callout / Alert Cards** — Blockquotes starting with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, or `[!CAUTION]` automatically render as clean tinted alert cards in both RTL and LTR.
- **Language Badge & One-Click Copy Button** — Every fenced code block displays its language label on hover with a one-click `Copy` button that always copies the original raw source.
- **Print-Ready** — Toolbar, TOC drawer, progress bar, and copy buttons are automatically hidden when printing or exporting to PDF.

---

## Installation

### From VS Code Marketplace
Open Extensions (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd>), search for **`Persian Markdown Preview`** (`hamed-nhi.persian-markdown-preview`), and click **Install**.

### From `.vsix` Release
Download the latest `.vsix` from [GitHub Releases](https://github.com/hamed-nhi/persian-markdown-preview/releases) and install it:

```bash
code --install-extension persian-markdown-preview-1.1.0.vsix
```

Then run **`Developer: Reload Window`** (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) and open any Markdown preview (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>).

---

## Callout Syntax Example

```markdown
> [!NOTE]
> Useful context that helps readers understand the topic.

> [!TIP]
> A quick shortcut or best practice.

> [!WARNING]
> An important caveat to keep in mind before proceeding.
```

---

## Development

```bash
npm test
npm run package
```

Or build the `.vsix` with Python (zero npm dependencies):

```bash
python scripts/build_vsix.py
```

---

## Credits & License

- Extension source code is licensed under the [MIT License](LICENSE) — © 2026 Hamed Nahali.
- Bundled [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font is licensed under the [SIL Open Font License 1.1](media/fonts/OFL.txt) — © Saber Rastikerdar.
