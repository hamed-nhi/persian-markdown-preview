# Changelog

## 1.0.0 — 2026-12-27

- Initial global release of **Persian Markdown Preview** (`hamed-nhi.persian-markdown-preview`).
- Bundled **Vazirmatn** fonts (`Regular`, `Medium`, `Bold`) with SIL OFL 1.1 license notice.
- Added yellow `H1`/`H2`/`H3` heading colors across **all languages** (dark, high-contrast, and light themes).
- Smart per-block RTL/LTR detection with default LTR for English and other LTR languages.
- Proper RTL layout for blockquotes, lists, checkboxes, tables, and `<details>` elements.
- Scoped `PMP-Code-Persian` font-face for Persian/Arabic comments inside monospace code blocks.
- Structured 2-column and numbered 3-column RTL grid rendering for plaintext Persian workflow `<pre>` blocks, with isolated inline Latin technical tokens.
- Kept programming language code blocks, `mermaid`, `svg`, `katex`, and ASCII/box-drawing diagrams strictly LTR.
- Automated unit test suite (`31` tests) and GitHub Actions release workflow.
