# Persian Markdown Preview

[![License: MIT](https://img.shields.io/badge/License-MIT-FFD54F.svg)](LICENSE)

Smart **Persian & RTL** enhancement for VS Code's built-in Markdown Preview — with **bundled Vazirmatn font**, **yellow `H1`/`H2`/`H3` headings across all languages**, default **LTR alignment for English** and other LTR languages, and clean **structured rendering for Persian plaintext step lists**.

افزونه‌ای سبک برای پیش‌نمایش داخلی Markdown در VS Code که فونت **وزیرمتن (Vazirmatn)** را به‌صورت داخلی همراه دارد، رنگ‌بندی زرد را روی تیترهای **`H1`/`H2`/`H3` در همه زبان‌ها** اعمال می‌کند، متون فارسی و راست‌به‌چپ را هوشمندانه راست‌چین می‌کند و متون انگلیسی را به‌صورت پیش‌فرض چپ‌چین نگه می‌دارد.

---

## Features / امکانات

- **Bundled Vazirmatn Font (`Regular`, `Medium`, `Bold`)** — Works globally out of the box without installing fonts locally.
- **Yellow Headings (`H1`, `H2`, `H3`) for ALL Languages**
  - Dark & High-Contrast themes: `H1` `#FFD54F` · `H2` `#FFE082` · `H3` `#FFF176`
  - Light theme (accessible contrast): `H1` `#B27B00` · `H2` `#C68A00` · `H3` `#D49B00`
- **Smart Per-Block RTL / LTR Detection**
  - Persian / Arabic paragraphs, headings, lists, blockquotes, tables, and `<details>` automatically align **RTL** — even if they begin with an English term or inline code (e.g. `FastAPI یک فریم‌ورک مدرن است`).
  - English and other LTR languages stay **default LTR**.
- **Clean RTL Layout Details** — Right-side blockquote borders, properly indented RTL lists & checkboxes, RTL table column order, and isolated inline links.
- **Persian Glyphs Inside Code Blocks** — `@font-face` Unicode-range scoping keeps code strictly monospace & LTR while rendering Persian comments with crisp `Vazirmatn`.
- **Structured 2/3-Column Grid for Plaintext Persian Step Lists** — Automatically formats numbered or key-value plaintext Persian `<pre>` blocks (e.g. `0. Auto-Discover   اسکن خودکار پروژه`) into an aligned RTL grid with isolated inline Latin paths/flags (`/health`, `--repo <repo>`).
- **Zero Disruption to Diagrams & Math** — `mermaid`, `svg`, `katex`, and ASCII/box-drawing diagrams stay strictly LTR.

---

## Installation / نصب

### From VS Code Marketplace
Search for **`Persian Markdown Preview`** (`hamed-nhi.persian-markdown-preview`) in the Extensions view (`Ctrl+Shift+X`).

### From `.vsix` Release
Download `persian-markdown-preview-1.0.0.vsix` from [GitHub Releases](https://github.com/hamed-nhi/persian-markdown-preview/releases) and run:

```bash
code --install-extension persian-markdown-preview-1.0.0.vsix
```

Then run **`Developer: Reload Window`** (`Ctrl+Shift+P`) and open any `.md` preview (`Ctrl+Shift+V`).

---

## Development / توسعه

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

- Extension code licensed under the [MIT License](LICENSE) — © 2026 Hamed Nahali.
- Bundled [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font licensed under the [SIL Open Font License 1.1](media/fonts/OFL.txt) — © Saber Rastikerdar.
