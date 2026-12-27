# راهنمای پیش‌نمایش فارسی مارک‌داون (نسخه 1.1.0)

این فایل برای تست افزونه **Persian Markdown Preview** ساخته شده است. میانبر پیش‌نمایش: <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>

> [!TIP]
> روی نوار ابزار شناور در گوشه بالا-چپ ماوس را ببرید تا **فهرست مطالب (TOC)**، **عرض مطالعه**، **اندازه فونت** و **جهت متن (`AUTO`/`RTL`/`LTR`)** را امتحان کنید.

> [!WARNING]
> بلوک‌های کد و نمودارهای ASCII همیشه به‌صورت `LTR` و Monospace باقی می‌مانند تا خوانایی فنی حفظ شود.

## بررسی متن ترکیبی فارسی و انگلیسی

FastAPI یک فریم‌ورک سریع و مدرن برای ساخت سرویس‌های بک‌اند با پایتون است. در این خط جمله با یک کلمه انگلیسی شروع شده، اما همچنان باید کاملاً **راست‌چین** نمایش داده شود.

### ۳. چرخهٔ کار (۶ مرحله) — بلوک plaintext دوستونی

```
0. Auto-Discover   اجرای scripts/discover_repo.py --repo <repo> --json (۷ گذر: اسناد، استک‌ها، نسخه SDK، تست‌ها، سرویس‌های compose، کتابخانه‌های مشترک، /health، CI موجود، Mirrorها، Drift)
1. Mode & Topology تشخیص docs-only / code-only / hybrid / ci-evolve / guided-discovery و توپولوژی مخزن
2. Clarify         کارت‌های سؤال فارسی صریح و بی‌طرفانه (نوع Runner Docker/K8s/Shell، seccomp/apparmor، Custom CA/Proxy، Merge Trains، Driftهای C-XXX، تأیید امنیت پیش‌فرض)
3. Synthesize      پیش‌نویس جدول سرویس‌ها، استراتژی کش (به تفکیک استک)، ماتریس تریگرها و تصمیم‌های D-XXX برای تأیید کاربر
4. Commit          تولید ۵ خروجی قطعی بخش ۲
5. Validate        اجرای اجباری validate_ci.py --strict (و includes/extends/Parent-Child بازگشایی CI-01..CI-16 + glab ci lint --dry-run در صورت نصب)
```

### کد پایتون با کامنت فارسی (دکمه Copy + نشان زبان)

```python
# تابع خوشامدگویی ساده با خروجی ترکیبی
def greet(name: str) -> str:
    return f"Hello, {name}! (سلام)"
```

---

# English Section (Default LTR)

This section must remain **left-to-right (LTR)** using the default Markdown font. Yellow heading colors for `H1`, `H2`, and `H3` apply to **all languages**.

> [!NOTE]
> Hover any code block to reveal its language badge and one-click **Copy** button.

## Mixed English Sentence with a Persian Word

The Persian word "سلام" means hello in English, and this paragraph stays left-aligned because it is primarily English.

| Feature | Behavior |
| :--- | :--- |
| English Text | Default LTR alignment |
| Persian Text | Smart RTL with bundled `Vazirmatn` |
| Headings | Yellow `H1`, `H2`, `H3` across all languages |
| Toolbar | TOC, reading width, font scale, direction toggle |
