# راهنمای پیش‌نمایش فارسی مارک‌داون

این فایل برای تست افزونه محلی **Persian Markdown Preview** ساخته شده است. باید فونت وزیرمتن (`Vazirmatn`)، راست‌چین هوشمند و رنگ زرد برای تیترهای `H1`، `H2` و `H3` را بررسی کنید.

## بررسی متن ترکیبی فارسی و انگلیسی

FastAPI یک فریم‌ورک سریع و مدرن برای ساخت سرویس‌های بک‌اند با پایتون است. در این خط جمله با یک کلمه انگلیسی شروع شده، اما همچنان باید کاملاً **راست‌چین** نمایش داده شود.

### ۳. چرخهٔ کار (۶ مرحله) — بلوک plaintext دوستونی

```
0. Auto-Discover   اسکن خودکار پوشهٔ پروژه برای arch-docs/، OpenAPI، کد، lockfile، تست‌ها، CI و Dockerfileهای فعلی
1. Mode Select     تشخیص حالت A (اسناد طراحی v4.1.0 + کد) یا حالت B (فقط کد / Brownfield)؛ پرسیدن صریح فقط اگر اسناد پیدا نشد
2. Clarify         ارائهٔ کارت‌های فارسی کوتاه برای ابهام‌های واقعی (موتور بیلد buildkit-rootless/dind-buildx/kaniko، tags، تست اسموک، فرایند)
3. Synthesize      پیش‌نویس کوتاه جدول کانتینرها، استراتژی کش، ماتریس تریگرها و تصمیم‌های D-XXX برای تأیید کاربر
4. Commit          تولید .gitlab-ci.yml، Dockerfileهای چندمرحله‌ای، .dockerignore، ci-artifacts.yaml و decisions-and-questions.md
5. Validate        اجرای اجباری validate_ci.py --strict (و glab ci lint --dry-run در صورت نصب و لاگین بودن)
```

### لیست‌های فارسی با کد درون‌خطی

- `app/main.py` نقطه ورود اصلی برنامه است.
- `app/host/config.py` تنظیمات محیطی و اتصال به دیتابیس را مدیریت می‌کند.
- برای اجرای تست‌ها از دستور `pytest -q` استفاده کنید.

> این یک نقل‌قول (blockquote) فارسی است. خط عمودی کنار آن باید در سمت **راست** قرار بگیرد و متن با فونت وزیرمتن نمایش داده شود.

### جدول فارسی

| نام ماژول | مسیر فایل | توضیحات |
| :--- | :--- | :--- |
| هسته مرکزی | `app/host/` | ابزارهای مشترک فنی |
| کاتالوگ | `app/modules/catalog/` | مدیریت مراحل و وضعیت‌ها |
| کارخانه ایجنت | `app/modules/factory/` | اجرای درخواست‌ها و تولید خروجی |

### کد پایتون با کامنت فارسی (همیشه LTR، فارسی با وزیرمتن)

```python
# تابع خوشامدگویی ساده با خروجی ترکیبی
def greet(name: str) -> str:
    return f"Hello, {name}! (سلام)"
```

---

# English Section (Default LTR)

This section must remain **left-to-right (LTR)** using the default Markdown font. The heading colors for `H1`, `H2`, and `H3` are yellow in both languages.

## Mixed English Sentence with a Persian Word

The Persian word "سلام" means hello in English, and this paragraph should stay left-aligned because it is primarily English.

### English List & Table

- Keep `pre` and `code` blocks strictly LTR.
- Preserve default alignment for English documentation.

| Feature | Behavior |
| :--- | :--- |
| English Text | Default LTR alignment |
| Persian Text | Smart RTL with `Vazirmatn` |
| Headings | Yellow `H1`, `H2`, `H3` |
