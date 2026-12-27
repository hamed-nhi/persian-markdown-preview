import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  detectDirection,
  estimateReadingStats,
  detectCalloutType,
  extractLanguageLabel,
  isAsciiDiagram,
  parseTwoColumnLines,
  splitNumberedKey,
  tokenizeRtlWithLtrRuns
} = require('../media/persian-markdown.js');

const directionCases = [
  // Pure English (default LTR)
  ['Pure English sentence', 'This is a normal English paragraph.', 'ltr'],
  ['English heading', 'Architecture Overview', 'ltr'],
  ['Empty string', '', 'ltr'],
  ['Null input', null, 'ltr'],
  ['Numbers and punctuation only', '12345 - 67890 (v1.0.0) !?', 'ltr'],
  ['URL only', 'https://example.com/docs/intro', 'ltr'],

  // Pure Persian (RTL)
  ['Pure Persian sentence', 'این یک پاراگراف نمونه به زبان فارسی است.', 'rtl'],
  ['Persian heading', 'معماری سیستم و راهنمای استفاده', 'rtl'],
  ['Persian with numbers', 'نسخه ۱.۲.۳ در تاریخ ۱۴۰۵/۱۰/۰۵ منتشر شد.', 'rtl'],
  ['Arabic script', 'مرحبا بالعالم هذا نص تجريبي', 'rtl'],
  ['Single Persian word', 'سلام', 'rtl'],

  // Mixed Persian-dominant (should be RTL)
  ['Persian starting with English term', 'FastAPI یک فریم‌ورک مدرن و سریع برای ساخت API است.', 'rtl'],
  ['Persian starting with acronym', 'VS Code برای نمایش فایل‌های مارک‌داون عالی است.', 'rtl'],
  ['Persian bullet with English tech word', 'پیکربندی Docker و PostgreSQL در محیط پروداکشن انجام شد.', 'rtl'],
  ['Short Persian with English word', 'فایل config آماده است.', 'rtl'],
  ['English prefix but >= 25% Persian', 'API های پروژه باید مستند شوند.', 'rtl'],

  // Mixed English-dominant (should stay LTR)
  ['English quoting one Persian word', 'The Persian word "سلام" means hello in English.', 'ltr'],
  ['English sentence with short Persian note', 'This API endpoint returns a JSON response for user profiles (پروفایل).', 'ltr'],
  ['Code-like English with tiny Persian comment', 'const greeting = "hello world"; // سلام', 'ltr'],
  ['Mostly English heading with Persian tag', 'Getting Started with FastAPI Documentation (راهنما)', 'ltr'],
];

let passed = 0;
for (const [name, input, expected] of directionCases) {
  const actual = detectDirection(input);
  assert.equal(actual, expected, `[FAIL] ${name}: expected ${expected}, got ${actual} for ${JSON.stringify(input)}`);
  passed++;
}

// isAsciiDiagram tests
assert.equal(isAsciiDiagram('┌───┐\n│ A │\n└───┘'), true, 'Box-drawing diagram should be detected');
passed++;
assert.equal(isAsciiDiagram('A ---> B\nB <--- C'), true, 'ASCII arrow diagram should be detected');
passed++;
assert.equal(isAsciiDiagram('0. Auto-Discover   اسکن خودکار پوشه پروژه برای فایل‌های فعلی'), false, 'Persian step list is not an ASCII diagram');
passed++;
assert.equal(isAsciiDiagram('یک متن ساده فارسی در چند خط\nبدون هیچ نموداری'), false, 'Plain Persian prose is not an ASCII diagram');
passed++;

// parseTwoColumnLines tests (6-step workflow)
const workflowText = [
  '0. Auto-Discover   اسکن خودکار پوشهٔ پروژه برای arch-docs/، OpenAPI، کد، lockfile، تست‌ها، CI و Dockerfileهای فعلی',
  '1. Mode Select     تشخیص حالت A (اسناد طراحی v4.1.0 + کد) یا حالت B (فقط کد / Brownfield)؛ پرسیدن صریح فقط اگر اسناد پیدا نشد',
  '2. Clarify         ارائهٔ کارت‌های فارسی کوتاه برای ابهام‌های واقعی (موتور بیلد buildkit-rootless/dind-buildx/kaniko، tags، تست اسموک، فرایند)',
  '3. Synthesize      پیش‌نویس کوتاه جدول کانتینرها، استراتژی کش، ماتریس تریگرها و تصمیم‌های D-XXX برای تأیید کاربر',
  '4. Commit          تولید .gitlab-ci.yml، Dockerfileهای چندمرحله‌ای، .dockerignore، ci-artifacts.yaml و decisions-and-questions.md',
  '5. Validate        اجرای اجباری validate_ci.py --strict (و glab ci lint --dry-run در صورت نصب و لاگین بودن)',
].join('\n');

const parsedWorkflow = parseTwoColumnLines(workflowText);
assert.ok(Array.isArray(parsedWorkflow), '6-step Persian workflow should parse as 2-column grid');
assert.equal(parsedWorkflow.length, 6, 'All 6 workflow rows should be parsed');
assert.equal(parsedWorkflow[0].type, 'row');
assert.equal(parsedWorkflow[0].key, '0. Auto-Discover');
assert.equal(detectDirection(parsedWorkflow[0].val), 'rtl', 'Workflow row 0 description should be RTL');
assert.equal(parsedWorkflow[5].key, '5. Validate');
assert.equal(detectDirection(parsedWorkflow[5].val), 'rtl', 'Workflow row 5 description should be RTL');
for (const row of parsedWorkflow) {
  assert.equal(row.type, 'row');
  assert.equal(detectDirection(row.val), 'rtl');
}
passed++;

// parseTwoColumnLines negative cases
assert.equal(
  parseTwoColumnLines('def greet(name: str) -> str:\n    return f"Hello, {name}!"'),
  null,
  'Python code should return null from parseTwoColumnLines'
);
passed++;
assert.equal(
  parseTwoColumnLines('این یک خط ساده فارسی است.\nاین هم خط دوم بدون دو ستون است.'),
  null,
  'Single-column Persian prose should return null from parseTwoColumnLines'
);
passed++;
assert.equal(
  parseTwoColumnLines('STEP 1   Run build\nSTEP 2   Run tests'),
  null,
  'English-only 2-column text should return null (stays default LTR)'
);
passed++;

// Single-space longest key recovery test
const singleSpaceWorkflow = [
  '0. Auto-Discover   اجرای scripts/discover_repo.py --repo <repo> --json (۷ گذر: اسناد، استک‌ها، نسخه SDK، تست‌ها، سرویس‌های compose، کتابخانه‌های مشترک، /health، CI موجود، Mirrorها، Drift)',
  '1. Mode & Topology تشخیص docs-only / code-only / hybrid / ci-evolve / guided-discovery و توپولوژی مخزن',
  '2. Clarify         کارت‌های سؤال فارسی صریح و بی‌طرفانه (نوع Runner Docker/K8s/Shell، seccomp/apparmor، Custom CA/Proxy، Merge Trains، Driftهای C-XXX، تأیید امنیت پیش‌فرض)',
  '3. Synthesize      پیش‌نویس جدول سرویس‌ها، استراتژی کش (به تفکیک استک)، ماتریس تریگرها و تصمیم‌های D-XXX برای تأیید کاربر',
  '4. Commit          تولید ۵ خروجی قطعی بخش ۲',
  '5. Validate        اجرای اجباری validate_ci.py --strict (و includes/extends/Parent-Child بازگشایی CI-01..CI-16 + glab ci lint --dry-run در صورت نصب)',
].join('\n');

const parsedSingle = parseTwoColumnLines(singleSpaceWorkflow);
assert.ok(Array.isArray(parsedSingle), 'Workflow with single-space row 1 should still parse as 2-column grid');
assert.equal(parsedSingle.length, 6, 'All 6 rows should parse as rows');
assert.equal(parsedSingle[1].type, 'row', 'Row 1 with single space should be recovered as a row');
assert.equal(parsedSingle[1].key, '1. Mode & Topology');
for (const row of parsedSingle) {
  assert.equal(row.type, 'row');
  assert.equal(detectDirection(row.val), 'rtl');
}
passed++;

// tokenizeRtlWithLtrRuns test
const sampleRtl = 'اجرای scripts/discover_repo.py --repo <repo> --json (۷ گذر: ...، /health، CI موجود، Mirrorها، Drift)';
const tokens = tokenizeRtlWithLtrRuns(sampleRtl);
const ltrTokens = tokens.filter((t) => t.isLtr).map((t) => t.text);
const rtlTokens = tokens.filter((t) => !t.isLtr).map((t) => t.text).join('');
assert.ok(ltrTokens.includes('scripts/discover_repo.py --repo <repo> --json'), `Expected script command in ${JSON.stringify(ltrTokens)}`);
assert.ok(ltrTokens.includes('/health'), `Expected /health in ${JSON.stringify(ltrTokens)}`);
assert.ok(ltrTokens.includes('Mirror'), `Expected Mirror in ${JSON.stringify(ltrTokens)}`);
assert.ok(ltrTokens.includes('Drift'), `Expected Drift in ${JSON.stringify(ltrTokens)}`);
assert.ok(rtlTokens.includes('(') && rtlTokens.includes(')'), 'Parentheses should remain in RTL text nodes');
passed++;

// splitNumberedKey tests
assert.deepEqual(splitNumberedKey('0. Auto-Discover'), { num: '0.', label: 'Auto-Discover' });
assert.deepEqual(splitNumberedKey('1. Mode & Topology'), { num: '1.', label: 'Mode & Topology' });
assert.deepEqual(splitNumberedKey('۳) مرحله سوم'), { num: '۳)', label: 'مرحله سوم' });
assert.equal(splitNumberedKey('Auto-Discover'), null);
passed++;

// estimateReadingStats tests
assert.deepEqual(estimateReadingStats(''), { words: 0, minutes: 1 });
assert.deepEqual(estimateReadingStats('one two three'), { words: 3, minutes: 1 });
const fourHundredWords = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
assert.deepEqual(estimateReadingStats(fourHundredWords), { words: 400, minutes: 2 });
passed++;

// detectCalloutType tests
assert.equal(detectCalloutType('[!NOTE] Helpful note'), 'note');
assert.equal(detectCalloutType('  [!tip]\nPersian tip'), 'tip');
assert.equal(detectCalloutType('[!IMPORTANT] Critical info'), 'important');
assert.equal(detectCalloutType('[!WARNING] Watch out'), 'warning');
assert.equal(detectCalloutType('[!CAUTION] Danger'), 'caution');
assert.equal(detectCalloutType('Regular blockquote text'), null);
passed++;

// extractLanguageLabel tests
assert.equal(extractLanguageLabel({ classList: ['language-python'] }), 'PYTHON');
assert.equal(extractLanguageLabel({ classList: ['language-typescript'] }), 'TYPESCRIPT');
assert.equal(extractLanguageLabel({ classList: ['language-plaintext'] }), '');
assert.equal(extractLanguageLabel({ classList: [] }), '');
passed++;

console.log(`PASS: All ${passed} tests passed.`);
