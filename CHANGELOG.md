# Changelog

## 1.1.0 — 2026-12-27

- Added a **top reading progress bar** styled in golden yellow (adapts to light/dark themes).
- Added a subtle **floating reading toolbar** (persisted via `localStorage`) with:
  - Collapsible **Table of Contents (TOC) drawer** with per-heading RTL/LTR alignment and active section tracking.
  - **Comfortable reading width toggle** (`880px` centered vs. full width).
  - **Font size zoom** controls (`A-` / `A+`).
  - **Direction mode cycle** (`Auto` / `RTL` / `LTR`).
  - **Estimated reading time** badge.
- Added **GitHub-style Callout / Alert cards** (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) with full RTL/LTR support.
- Added **language badge and one-click Copy button** on every fenced code block (always copies clean raw source).
- Added **polished table wrapper** (horizontal scroll, subtle zebra striping, hover highlight), **keyboard `<kbd>` keycaps**, and **refined inline code pills**.
- Split documentation into English-only [`README.md`](README.md) and full Persian [`README.fa.md`](README.fa.md) with a language switcher at the top.

## 1.0.0 — 2026-12-27

- Initial global release of **Persian Markdown Preview** (`hamed-nhi.persian-markdown-preview`).
- Bundled **Vazirmatn** fonts (`Regular`, `Medium`, `Bold`) with SIL OFL 1.1 license notice.
- Added yellow `H1`/`H2`/`H3` heading colors across **all languages** (dark, high-contrast, and light themes).
- Smart per-block RTL/LTR detection with default LTR for English and other LTR languages.
- Proper RTL layout for blockquotes, lists, checkboxes, tables, and `<details>` elements.
- Scoped `PMP-Code-Persian` font-face for Persian/Arabic comments inside monospace code blocks.
- Structured 2-column and numbered 3-column RTL grid rendering for plaintext Persian workflow `<pre>` blocks, with isolated inline Latin technical tokens.
- Kept programming language code blocks, `mermaid`, `svg`, `katex`, and ASCII/box-drawing diagrams strictly LTR.
- Automated unit test suite and GitHub Actions release workflow.
