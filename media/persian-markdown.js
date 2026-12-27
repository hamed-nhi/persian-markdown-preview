(function (global) {
  'use strict';

  var RTL_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var RTL_GLOBAL_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  var LTR_CHAR_RE = /[A-Za-z\u00C0-\u024F]/;
  var LTR_GLOBAL_RE = /[A-Za-z\u00C0-\u024F]/g;

  var BOX_DRAWING_RE = /[┌┐└┘├┤┬┴┼│─═║╔╗╚╝╠╣╦╩╬▼▲►◄]/;
  var ASCII_CONNECTOR_RE = /(?:\+---+|--->|<---|\|\s+\|)/g;
  var TWO_COL_RE = /^(\S(?:.*?\S)?)[ \t]{2,}(\S.*)$/;
  var NUMBERED_KEY_RE = /^([0-9۰-۹]+[.)])\s+(.+)$/;
  var SINGLE_SPACE_ROW_RE = /^([0-9A-Za-z._&/()\-+ ]+?)[ \t]+([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF].*)$/;
  var LTR_RUN_RE = /(?:(?:--?|\.|\/|<)?[A-Za-z][A-Za-z0-9_./:<>\-+&]*)(?:[ \t]+(?:\/[ \t]+)?(?:--?|\.|\/|<)?[A-Za-z0-9][A-Za-z0-9_./:<>\-+&]*)*/g;
  var CALLOUT_RE = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

  var CALLOUT_META = {
    note: { icon: 'ℹ️', labelEn: 'Note', labelFa: 'یادداشت' },
    tip: { icon: '💡', labelEn: 'Tip', labelFa: 'نکته' },
    important: { icon: '❗', labelEn: 'Important', labelFa: 'مهم' },
    warning: { icon: '⚠️', labelEn: 'Warning', labelFa: 'هشدار' },
    caution: { icon: '🛑', labelEn: 'Caution', labelFa: 'احتیاط' }
  };

  var PLAIN_LANG_CLASSES = {
    'language-text': true,
    'language-plaintext': true,
    'language-txt': true,
    'language-none': true
  };

  var DEFAULT_SKIP_TAGS = {
    CODE: true,
    PRE: true,
    KBD: true,
    SAMP: true,
    SVG: true,
    SCRIPT: true,
    STYLE: true
  };

  var LI_SKIP_TAGS = {
    CODE: true,
    PRE: true,
    KBD: true,
    SAMP: true,
    SVG: true,
    SCRIPT: true,
    STYLE: true,
    UL: true,
    OL: true
  };

  var LEAF_SELECTOR = 'h1, h2, h3, h4, h5, h6, p, dt, dd, summary, figcaption';
  var CLASS_RTL = 'pmp-rtl';
  var CLASS_LTR = 'pmp-ltr';

  var STORAGE_WIDTH = 'pmp_readable_width';
  var STORAGE_SCALE = 'pmp_font_scale';
  var STORAGE_DIR = 'pmp_dir_mode';

  var state = {
    readableWidth: true,
    fontScale: 1,
    dirMode: 'auto', // 'auto' | 'rtl' | 'ltr'
    tocOpen: false
  };

  function loadState() {
    try {
      if (typeof localStorage === 'undefined') {
        return;
      }
      var w = localStorage.getItem(STORAGE_WIDTH);
      if (w === '0') {
        state.readableWidth = false;
      } else if (w === '1') {
        state.readableWidth = true;
      }
      var s = parseFloat(localStorage.getItem(STORAGE_SCALE) || '');
      if (!isNaN(s) && s >= 0.85 && s <= 1.35) {
        state.fontScale = s;
      }
      var d = localStorage.getItem(STORAGE_DIR);
      if (d === 'auto' || d === 'rtl' || d === 'ltr') {
        state.dirMode = d;
      }
    } catch (_) {
      // Ignore storage errors inside restricted webviews
    }
  }

  function saveState() {
    try {
      if (typeof localStorage === 'undefined') {
        return;
      }
      localStorage.setItem(STORAGE_WIDTH, state.readableWidth ? '1' : '0');
      localStorage.setItem(STORAGE_SCALE, String(state.fontScale));
      localStorage.setItem(STORAGE_DIR, state.dirMode);
    } catch (_) {
      // Ignore storage errors inside restricted webviews
    }
  }

  /**
   * Detect text direction for a string.
   * Defaults to 'ltr' (English) unless Persian/Arabic script is present and dominant or leading.
   */
  function detectDirection(text) {
    if (!text || typeof text !== 'string') {
      return 'ltr';
    }

    var rtlMatches = text.match(RTL_GLOBAL_RE);
    var rtlCount = rtlMatches ? rtlMatches.length : 0;
    if (rtlCount === 0) {
      return 'ltr';
    }

    var ltrMatches = text.match(LTR_GLOBAL_RE);
    var ltrCount = ltrMatches ? ltrMatches.length : 0;
    if (ltrCount === 0) {
      return 'rtl';
    }

    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (RTL_CHAR_RE.test(ch)) {
        return 'rtl';
      }
      if (LTR_CHAR_RE.test(ch)) {
        break;
      }
    }

    if (rtlCount >= 2 && rtlCount / (rtlCount + ltrCount) >= 0.25) {
      return 'rtl';
    }

    return 'ltr';
  }

  function resolveDirection(text) {
    if (state.dirMode === 'rtl') {
      return 'rtl';
    }
    if (state.dirMode === 'ltr') {
      return 'ltr';
    }
    return detectDirection(text);
  }

  /**
   * Estimate word count and reading time in minutes (200 WPM).
   */
  function estimateReadingStats(text) {
    if (!text || typeof text !== 'string') {
      return { words: 0, minutes: 1 };
    }
    var trimmed = text.trim();
    if (!trimmed) {
      return { words: 0, minutes: 1 };
    }
    var words = trimmed.split(/\s+/).filter(Boolean).length;
    var minutes = Math.max(1, Math.ceil(words / 200));
    return { words: words, minutes: minutes };
  }

  /**
   * Detect GitHub-style callout/alert prefix at the start of a blockquote.
   */
  function detectCalloutType(text) {
    if (!text || typeof text !== 'string') {
      return null;
    }
    var m = text.match(CALLOUT_RE);
    return m ? m[1].toLowerCase() : null;
  }

  /**
   * Extract a short uppercase language badge from a <code> element inside <pre>.
   */
  function extractLanguageLabel(codeEl) {
    if (!codeEl || !codeEl.classList) {
      return '';
    }
    for (var i = 0; i < codeEl.classList.length; i++) {
      var cls = codeEl.classList[i];
      if (cls.indexOf('language-') === 0) {
        if (PLAIN_LANG_CLASSES[cls]) {
          return '';
        }
        return cls.slice('language-'.length).toUpperCase();
      }
    }
    return '';
  }

  /**
   * Check whether a <code> element inside <pre> is plaintext (no real code language).
   */
  function isPlainTextCodeBlock(codeEl) {
    if (!codeEl || !codeEl.classList) {
      return false;
    }
    for (var i = 0; i < codeEl.classList.length; i++) {
      var cls = codeEl.classList[i];
      if (cls.indexOf('language-') === 0 && !PLAIN_LANG_CLASSES[cls]) {
        return false;
      }
    }
    return true;
  }

  /**
   * Detect Unicode box-drawing or ASCII-art diagrams that must stay strictly LTR.
   */
  function isAsciiDiagram(text) {
    if (!text || typeof text !== 'string') {
      return false;
    }
    if (BOX_DRAWING_RE.test(text)) {
      return true;
    }
    var connectors = text.match(ASCII_CONNECTOR_RE);
    return !!(connectors && connectors.length >= 2);
  }

  /**
   * Parse 2-column plaintext Persian blocks (e.g. "0. Auto-Discover   اسکن خودکار پروژه").
   */
  function parseTwoColumnLines(text) {
    if (!text || typeof text !== 'string') {
      return null;
    }
    var rawLines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') {
      rawLines.pop();
    }

    var items = [];
    var nonEmptyCount = 0;
    var matchedCount = 0;
    var rtlValCount = 0;
    var maxKeyLen = 0;

    for (var i = 0; i < rawLines.length; i++) {
      var line = rawLines[i];
      var trimmed = line.trim();
      if (trimmed === '') {
        continue;
      }
      nonEmptyCount++;
      var m = line.match(TWO_COL_RE);
      if (m) {
        var key = m[1].trim();
        var val = m[2].trim();
        matchedCount++;
        if (key.length > maxKeyLen) {
          maxKeyLen = key.length;
        }
        if (detectDirection(val) === 'rtl') {
          rtlValCount++;
        }
        items.push({ type: 'row', key: key, val: val });
      } else {
        items.push({ type: 'line', text: trimmed, raw: line });
      }
    }

    if (matchedCount >= 2) {
      var keyLimit = Math.max(maxKeyLen + 10, 28);
      for (var j = 0; j < items.length; j++) {
        if (items[j].type !== 'line') {
          continue;
        }
        var sm = items[j].raw.match(SINGLE_SPACE_ROW_RE);
        if (sm) {
          var sKey = sm[1].trim();
          var sVal = sm[2].trim();
          if (sKey.length > 0 && sKey.length <= keyLimit) {
            items[j] = { type: 'row', key: sKey, val: sVal };
            matchedCount++;
            if (detectDirection(sVal) === 'rtl') {
              rtlValCount++;
            }
          }
        }
      }
    }

    for (var c = 0; c < items.length; c++) {
      if (items[c].type === 'line') {
        delete items[c].raw;
      }
    }

    if (nonEmptyCount < 2) {
      return null;
    }
    if (matchedCount === 0 || matchedCount / nonEmptyCount < 0.6) {
      return null;
    }
    if (rtlValCount / matchedCount < 0.5) {
      return null;
    }

    return items;
  }

  /**
   * Split a leading step number (e.g. "0. Auto-Discover" or "۳) مرحله سوم") into { num, label }.
   */
  function splitNumberedKey(key) {
    if (!key || typeof key !== 'string') {
      return null;
    }
    var m = key.trim().match(NUMBERED_KEY_RE);
    if (!m) {
      return null;
    }
    return { num: m[1], label: m[2].trim() };
  }

  /**
   * Split an RTL string into alternating RTL text and isolated LTR technical runs.
   */
  function tokenizeRtlWithLtrRuns(text) {
    if (!text || typeof text !== 'string') {
      return [];
    }
    var segments = [];
    var lastIndex = 0;
    LTR_RUN_RE.lastIndex = 0;
    var match;

    while ((match = LTR_RUN_RE.exec(text)) !== null) {
      var token = match[0];
      var start = match.index;

      var trimmedEnd = token;
      while (trimmedEnd.length > 0) {
        var lastCh = trimmedEnd.charAt(trimmedEnd.length - 1);
        if (lastCh === ':' || lastCh === ',') {
          trimmedEnd = trimmedEnd.slice(0, -1);
        } else if (lastCh === '.' && (trimmedEnd.length < 2 || trimmedEnd.charAt(trimmedEnd.length - 2) !== '.')) {
          trimmedEnd = trimmedEnd.slice(0, -1);
        } else {
          break;
        }
      }

      if (trimmedEnd.length === 0) {
        continue;
      }

      if (start > lastIndex) {
        segments.push({ text: text.slice(lastIndex, start), isLtr: false });
      }
      segments.push({ text: trimmedEnd, isLtr: true });
      lastIndex = start + trimmedEnd.length;
    }

    if (lastIndex < text.length) {
      segments.push({ text: text.slice(lastIndex), isLtr: false });
    }

    return segments;
  }

  function extractVisibleText(el, skipTags) {
    var skip = skipTags || DEFAULT_SKIP_TAGS;
    var parts = [];

    function walk(node) {
      if (!node) {
        return;
      }
      if (node.nodeType === 3) {
        parts.push(node.nodeValue || '');
        return;
      }
      if (node.nodeType !== 1) {
        return;
      }
      var tag = node.tagName ? node.tagName.toUpperCase() : '';
      if (skip[tag]) {
        return;
      }
      var children = node.childNodes;
      for (var i = 0; i < children.length; i++) {
        walk(children[i]);
      }
    }

    walk(el);
    return parts.join(' ').trim();
  }

  function setElementDirection(el, dir) {
    if (!el || !el.setAttribute || !el.classList) {
      return;
    }
    var targetDir = dir === 'rtl' ? 'rtl' : 'ltr';
    if (el.getAttribute('dir') !== targetDir) {
      el.setAttribute('dir', targetDir);
    }
    if (targetDir === 'rtl') {
      el.classList.add(CLASS_RTL);
      el.classList.remove(CLASS_LTR);
    } else {
      el.classList.add(CLASS_LTR);
      el.classList.remove(CLASS_RTL);
    }
  }

  function getDirectChildrenByTag(el, tagName) {
    var result = [];
    var target = tagName.toUpperCase();
    var children = el.children || [];
    for (var i = 0; i < children.length; i++) {
      if (children[i].tagName && children[i].tagName.toUpperCase() === target) {
        result.push(children[i]);
      }
    }
    return result;
  }

  function copyText(text, btn) {
    function markCopied() {
      if (!btn) {
        return;
      }
      btn.textContent = 'Copied ✓';
      btn.classList.add('pmp-copied');
      setTimeout(function () {
        btn.textContent = 'Copy';
        btn.classList.remove('pmp-copied');
      }, 1500);
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied, function () {
        fallbackCopy(text, markCopied);
      });
    } else {
      fallbackCopy(text, markCopied);
    }
  }

  function fallbackCopy(text, onDone) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (onDone) {
        onDone();
      }
    } catch (_) {
      // Ignore copy failure
    }
  }

  function enhanceCallout(bq) {
    if (!bq || bq.getAttribute('data-pmp-callout') === '1') {
      return;
    }
    var firstP = getDirectChildrenByTag(bq, 'P')[0];
    if (!firstP) {
      return;
    }
    var firstText = firstP.textContent || '';
    var calloutType = detectCalloutType(firstText);
    if (!calloutType) {
      return;
    }

    // Remove the [!TYPE] token from the first text node
    var walker = firstP.childNodes;
    for (var i = 0; i < walker.length; i++) {
      if (walker[i].nodeType === 3) {
        var replaced = (walker[i].nodeValue || '').replace(CALLOUT_RE, '');
        if (replaced !== walker[i].nodeValue) {
          walker[i].nodeValue = replaced;
          break;
        }
      }
    }

    // Remove leading <br> left after [!TYPE]\n
    while (firstP.firstChild && firstP.firstChild.nodeType === 1 && firstP.firstChild.tagName === 'BR') {
      firstP.removeChild(firstP.firstChild);
    }

    var bodyDir = detectDirection(extractVisibleText(bq, DEFAULT_SKIP_TAGS));
    var meta = CALLOUT_META[calloutType];

    var header = document.createElement('div');
    header.className = 'pmp-callout-header';
    header.textContent = meta.icon + ' ' + (bodyDir === 'rtl' ? meta.labelFa : meta.labelEn);
    bq.insertBefore(header, bq.firstChild);

    if (!firstP.textContent.trim() && firstP.children.length === 0) {
      firstP.remove();
    }

    bq.classList.add('pmp-callout', 'pmp-callout-' + calloutType);
    bq.setAttribute('data-pmp-callout', '1');
  }

  function wrapTable(table) {
    if (!table || !table.parentNode) {
      return;
    }
    if (table.parentNode.classList && table.parentNode.classList.contains('pmp-table-wrap')) {
      return;
    }
    var wrap = document.createElement('div');
    wrap.className = 'pmp-table-wrap';
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  }

  function attachCodeToolbar(pre, rawText, langLabel, isRtlPre) {
    if (!pre || !pre.parentNode) {
      return;
    }
    var wrap = pre.parentNode;
    if (!wrap.classList || !wrap.classList.contains('pmp-code-wrap')) {
      wrap = document.createElement('div');
      wrap.className = 'pmp-code-wrap';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
    }
    wrap.classList.toggle('pmp-code-rtl', !!isRtlPre);

    if (wrap.querySelector('.pmp-code-toolbar')) {
      return;
    }

    var bar = document.createElement('div');
    bar.className = 'pmp-code-toolbar';

    if (langLabel) {
      var badge = document.createElement('span');
      badge.className = 'pmp-code-lang';
      badge.textContent = langLabel;
      bar.appendChild(badge);
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pmp-copy-btn';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy code');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      copyText(pre.getAttribute('data-pmp-raw') || rawText || '', btn);
    });
    bar.appendChild(btn);

    wrap.appendChild(bar);
  }

  function processPreBlock(pre) {
    if (!pre || !pre.getAttribute || pre.getAttribute('data-pmp-processed') === '1') {
      return;
    }

    var code = pre.querySelector ? pre.querySelector('code') : null;
    var rawText = code ? (code.textContent || '') : (pre.textContent || '');
    var langLabel = extractLanguageLabel(code);
    pre.setAttribute('data-pmp-raw', rawText);

    if (!code || !isPlainTextCodeBlock(code)) {
      if (pre.getAttribute('dir') !== 'ltr') {
        pre.setAttribute('dir', 'ltr');
      }
      pre.setAttribute('data-pmp-processed', '1');
      attachCodeToolbar(pre, rawText, langLabel, false);
      return;
    }

    if (isAsciiDiagram(rawText)) {
      pre.setAttribute('dir', 'ltr');
      pre.classList.add('pmp-pre-diagram');
      pre.setAttribute('data-pmp-processed', '1');
      attachCodeToolbar(pre, rawText, '', false);
      return;
    }

    if (detectDirection(rawText) !== 'rtl') {
      if (pre.getAttribute('dir') !== 'ltr') {
        pre.setAttribute('dir', 'ltr');
      }
      pre.setAttribute('data-pmp-processed', '1');
      attachCodeToolbar(pre, rawText, '', false);
      return;
    }

    if (code.children && code.children.length > 0) {
      pre.setAttribute('dir', 'ltr');
      pre.setAttribute('data-pmp-processed', '1');
      attachCodeToolbar(pre, rawText, langLabel, false);
      return;
    }

    var twoCol = parseTwoColumnLines(rawText);
    if (twoCol) {
      var listEl = document.createElement('div');
      listEl.className = 'pmp-pre-grid-list';

      var rowCount = 0;
      var numberedCount = 0;
      for (var rc = 0; rc < twoCol.length; rc++) {
        if (twoCol[rc].type === 'row') {
          rowCount++;
          if (splitNumberedKey(twoCol[rc].key)) {
            numberedCount++;
          }
        }
      }
      var useNumberedGrid = rowCount > 0 && numberedCount > 0 && numberedCount / rowCount >= 0.6;
      if (useNumberedGrid) {
        listEl.classList.add('pmp-pre-grid-numbered');
      }

      for (var i = 0; i < twoCol.length; i++) {
        var entry = twoCol[i];
        if (entry.type === 'row') {
          var rowEl = document.createElement('div');
          rowEl.className = 'pmp-pre-row';

          var keyLabel = entry.key;
          if (useNumberedGrid) {
            var split = splitNumberedKey(entry.key);
            var numEl = document.createElement('span');
            numEl.className = 'pmp-pre-num';
            numEl.setAttribute('dir', 'rtl');
            numEl.textContent = split ? split.num : '\u00A0';
            rowEl.appendChild(numEl);
            if (split) {
              keyLabel = split.label;
            }
          }

          var keyEl = document.createElement('span');
          keyEl.className = 'pmp-pre-key';
          keyEl.textContent = keyLabel;
          setElementDirection(keyEl, detectDirection(keyLabel));

          var valEl = document.createElement('span');
          valEl.className = 'pmp-pre-val';
          var valDir = detectDirection(entry.val);
          if (valDir === 'rtl') {
            var segs = tokenizeRtlWithLtrRuns(entry.val);
            for (var s = 0; s < segs.length; s++) {
              if (segs[s].isLtr) {
                var ltrSpan = document.createElement('span');
                ltrSpan.className = 'pmp-bidi-ltr';
                ltrSpan.setAttribute('dir', 'ltr');
                ltrSpan.textContent = segs[s].text;
                valEl.appendChild(ltrSpan);
              } else {
                valEl.appendChild(document.createTextNode(segs[s].text));
              }
            }
          } else {
            valEl.textContent = entry.val;
          }
          setElementDirection(valEl, valDir);

          rowEl.appendChild(keyEl);
          rowEl.appendChild(valEl);
          listEl.appendChild(rowEl);
        } else {
          var lineEl = document.createElement('span');
          lineEl.className = 'pmp-pre-grid-line';
          lineEl.textContent = entry.text;
          setElementDirection(lineEl, detectDirection(entry.text));
          listEl.appendChild(lineEl);
        }
      }
      code.textContent = '';
      code.appendChild(listEl);
      pre.classList.add('pmp-pre-grid');
      pre.setAttribute('dir', 'rtl');
      pre.setAttribute('data-pmp-processed', '1');
      attachCodeToolbar(pre, rawText, '', true);
      return;
    }

    var lines = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    while (lines.length > 0 && lines[lines.length - 1] === '') {
      lines.pop();
    }
    var frag = document.createDocumentFragment();
    for (var l = 0; l < lines.length; l++) {
      var span = document.createElement('span');
      span.className = 'pmp-pre-line';
      span.textContent = lines[l] === '' ? '\u00A0' : lines[l];
      setElementDirection(span, detectDirection(lines[l]));
      frag.appendChild(span);
    }
    code.textContent = '';
    code.appendChild(frag);
    pre.classList.add('pmp-pre-rtl');
    pre.setAttribute('dir', 'rtl');
    pre.setAttribute('data-pmp-processed', '1');
    attachCodeToolbar(pre, rawText, '', true);
  }

  /* ---- Reading Experience UI (Progress Bar, Toolbar, TOC Drawer) ---- */
  var progressBarEl = null;
  var toolbarEl = null;
  var tocDrawerEl = null;
  var dirBtnEl = null;
  var widthBtnEl = null;
  var tocBtnEl = null;
  var readTimeEl = null;
  var tocHeadings = [];

  function applyPreferences() {
    if (typeof document === 'undefined' || !document.body) {
      return;
    }
    document.body.classList.toggle('pmp-readable-width', !!state.readableWidth);
    document.documentElement.style.setProperty('--pmp-font-scale', state.fontScale.toFixed(2));
    if (dirBtnEl) {
      dirBtnEl.textContent = state.dirMode.toUpperCase();
      dirBtnEl.classList.toggle('pmp-on', state.dirMode !== 'auto');
    }
    if (widthBtnEl) {
      widthBtnEl.classList.toggle('pmp-on', !!state.readableWidth);
    }
    if (tocBtnEl) {
      tocBtnEl.classList.toggle('pmp-on', !!state.tocOpen);
    }
    if (tocDrawerEl) {
      tocDrawerEl.classList.toggle('pmp-open', !!state.tocOpen);
    }
    if (toolbarEl) {
      toolbarEl.classList.toggle('pmp-active', !!state.tocOpen);
    }
  }

  function updateProgress() {
    if (!progressBarEl || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    var doc = document.documentElement;
    var scrollTop = window.scrollY || doc.scrollTop || 0;
    var maxScroll = Math.max(0, doc.scrollHeight - doc.clientHeight);
    var pct = maxScroll > 0 ? Math.min(100, (scrollTop / maxScroll) * 100) : 0;
    progressBarEl.style.width = pct.toFixed(1) + '%';
    updateActiveTocHeading();
  }

  function updateActiveTocHeading() {
    if (!tocDrawerEl || !state.tocOpen || tocHeadings.length === 0) {
      return;
    }
    var activeIdx = 0;
    for (var i = 0; i < tocHeadings.length; i++) {
      var rect = tocHeadings[i].el.getBoundingClientRect();
      if (rect.top <= 120) {
        activeIdx = i;
      }
    }
    for (var j = 0; j < tocHeadings.length; j++) {
      tocHeadings[j].link.classList.toggle('pmp-toc-active', j === activeIdx);
    }
  }

  function refreshTOCAndReadTime() {
    if (!document.body) {
      return;
    }
    // Clone-free reading text excluding our own UI
    var rawText = '';
    var children = document.body.children;
    for (var i = 0; i < children.length; i++) {
      var ch = children[i];
      if (ch === progressBarEl || ch === toolbarEl || ch === tocDrawerEl) {
        continue;
      }
      rawText += ' ' + (ch.textContent || '');
    }
    var stats = estimateReadingStats(rawText);
    var isFa = detectDirection(rawText) === 'rtl';
    if (readTimeEl) {
      readTimeEl.textContent = isFa ? ('~' + stats.minutes + ' دقیقه') : ('~' + stats.minutes + ' min');
      readTimeEl.title = isFa ? (stats.words + ' کلمه') : (stats.words + ' words');
    }

    if (!tocDrawerEl) {
      return;
    }
    tocDrawerEl.textContent = '';
    var titleEl = document.createElement('div');
    titleEl.className = 'pmp-toc-title';
    titleEl.textContent = isFa ? 'فهرست مطالب' : 'Contents';
    tocDrawerEl.appendChild(titleEl);

    tocHeadings = [];
    var headings = document.body.querySelectorAll('h1, h2, h3, h4');
    if (headings.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'pmp-toc-empty';
      empty.textContent = isFa ? 'تیتر یافت نشد' : 'No headings found';
      tocDrawerEl.appendChild(empty);
      return;
    }

    for (var h = 0; h < headings.length; h++) {
      (function (heading) {
        var lvl = parseInt(heading.tagName.charAt(1), 10) || 1;
        var text = (heading.textContent || '').trim();
        if (!text) {
          return;
        }
        var link = document.createElement('button');
        link.type = 'button';
        var dir = resolveDirection(text);
        link.className = 'pmp-toc-item pmp-toc-lvl-' + lvl + (dir === 'rtl' ? ' pmp-toc-rtl' : ' pmp-toc-ltr');
        link.textContent = text;
        link.title = text;
        link.addEventListener('click', function () {
          heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        tocDrawerEl.appendChild(link);
        tocHeadings.push({ el: heading, link: link });
      })(headings[h]);
    }
    updateActiveTocHeading();
  }

  function ensureReadingUI() {
    if (typeof document === 'undefined' || !document.body || toolbarEl) {
      return;
    }

    // Progress bar
    progressBarEl = document.createElement('div');
    progressBarEl.className = 'pmp-progress-bar';
    progressBarEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBarEl);

    // Floating toolbar
    toolbarEl = document.createElement('div');
    toolbarEl.className = 'pmp-toolbar';
    toolbarEl.setAttribute('role', 'toolbar');
    toolbarEl.setAttribute('aria-label', 'Reading controls');

    tocBtnEl = document.createElement('button');
    tocBtnEl.type = 'button';
    tocBtnEl.className = 'pmp-tb-btn';
    tocBtnEl.textContent = '☰';
    tocBtnEl.title = 'Toggle Table of Contents';
    tocBtnEl.addEventListener('click', function () {
      state.tocOpen = !state.tocOpen;
      if (state.tocOpen) {
        refreshTOCAndReadTime();
      }
      applyPreferences();
    });

    widthBtnEl = document.createElement('button');
    widthBtnEl.type = 'button';
    widthBtnEl.className = 'pmp-tb-btn';
    widthBtnEl.textContent = '⇔';
    widthBtnEl.title = 'Toggle Comfortable Reading Width';
    widthBtnEl.addEventListener('click', function () {
      state.readableWidth = !state.readableWidth;
      saveState();
      applyPreferences();
    });

    var decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'pmp-tb-btn';
    decBtn.textContent = 'A-';
    decBtn.title = 'Decrease font size';
    decBtn.addEventListener('click', function () {
      state.fontScale = Math.max(0.85, +(state.fontScale - 0.05).toFixed(2));
      saveState();
      applyPreferences();
    });

    var incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'pmp-tb-btn';
    incBtn.textContent = 'A+';
    incBtn.title = 'Increase font size';
    incBtn.addEventListener('click', function () {
      state.fontScale = Math.min(1.35, +(state.fontScale + 0.05).toFixed(2));
      saveState();
      applyPreferences();
    });

    dirBtnEl = document.createElement('button');
    dirBtnEl.type = 'button';
    dirBtnEl.className = 'pmp-tb-btn';
    dirBtnEl.title = 'Cycle Direction Mode (Auto / RTL / LTR)';
    dirBtnEl.addEventListener('click', function () {
      state.dirMode = state.dirMode === 'auto' ? 'rtl' : state.dirMode === 'rtl' ? 'ltr' : 'auto';
      saveState();
      applyPreferences();
      applyDirection(document.body);
    });

    var sep1 = document.createElement('span');
    sep1.className = 'pmp-tb-sep';
    var sep2 = document.createElement('span');
    sep2.className = 'pmp-tb-sep';

    readTimeEl = document.createElement('span');
    readTimeEl.className = 'pmp-tb-readtime';

    toolbarEl.appendChild(tocBtnEl);
    toolbarEl.appendChild(widthBtnEl);
    toolbarEl.appendChild(sep1);
    toolbarEl.appendChild(decBtn);
    toolbarEl.appendChild(incBtn);
    toolbarEl.appendChild(dirBtnEl);
    toolbarEl.appendChild(sep2);
    toolbarEl.appendChild(readTimeEl);
    document.body.appendChild(toolbarEl);

    // TOC Drawer
    tocDrawerEl = document.createElement('nav');
    tocDrawerEl.className = 'pmp-toc-drawer';
    tocDrawerEl.setAttribute('aria-label', 'Table of contents');
    document.body.appendChild(tocDrawerEl);

    applyPreferences();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
  }

  var observer = null;
  var debounceTimer = null;
  var isApplying = false;

  function applyDirection(root) {
    if (typeof document === 'undefined') {
      return;
    }
    var targetRoot = root || document.body;
    if (!targetRoot || isApplying) {
      return;
    }

    isApplying = true;
    if (observer) {
      observer.disconnect();
    }

    try {
      ensureReadingUI();

      // 0. Enhance GitHub-style callout blockquotes first
      var quotes = targetRoot.querySelectorAll('blockquote');
      for (var q0 = 0; q0 < quotes.length; q0++) {
        enhanceCallout(quotes[q0]);
      }

      // 1. Leaf blocks
      var leaves = targetRoot.querySelectorAll(LEAF_SELECTOR);
      for (var i = 0; i < leaves.length; i++) {
        var leaf = leaves[i];
        if (toolbarEl && toolbarEl.contains(leaf)) {
          continue;
        }
        if (tocDrawerEl && tocDrawerEl.contains(leaf)) {
          continue;
        }
        var leafText = extractVisibleText(leaf, DEFAULT_SKIP_TAGS);
        setElementDirection(leaf, resolveDirection(leafText));
      }

      // 2. List items
      var items = targetRoot.querySelectorAll('li');
      for (var j = 0; j < items.length; j++) {
        var li = items[j];
        var liText = extractVisibleText(li, LI_SKIP_TAGS);
        setElementDirection(li, resolveDirection(liText));
      }

      // 3. Lists (bottom-up)
      var lists = targetRoot.querySelectorAll('ul, ol');
      for (var k = lists.length - 1; k >= 0; k--) {
        var list = lists[k];
        var directItems = getDirectChildrenByTag(list, 'LI');
        var rtlItems = 0;
        var ltrItems = 0;
        for (var m = 0; m < directItems.length; m++) {
          if (directItems[m].classList.contains(CLASS_RTL)) {
            rtlItems++;
          } else {
            ltrItems++;
          }
        }
        var listDir = state.dirMode === 'auto'
          ? (rtlItems > 0 && rtlItems >= ltrItems ? 'rtl' : 'ltr')
          : state.dirMode;
        setElementDirection(list, listDir);
      }

      // 4. Blockquotes / Callouts
      for (var q = 0; q < quotes.length; q++) {
        var bq = quotes[q];
        var bqText = extractVisibleText(bq, DEFAULT_SKIP_TAGS);
        setElementDirection(bq, resolveDirection(bqText));
      }

      // 5. Table cells
      var cells = targetRoot.querySelectorAll('th, td');
      for (var c = 0; c < cells.length; c++) {
        var cell = cells[c];
        var cellText = extractVisibleText(cell, DEFAULT_SKIP_TAGS);
        setElementDirection(cell, resolveDirection(cellText));
      }

      // 6. Tables (wrapped for clean horizontal scrolling)
      var tables = targetRoot.querySelectorAll('table');
      for (var t = 0; t < tables.length; t++) {
        var table = tables[t];
        wrapTable(table);
        var tableCells = table.querySelectorAll('th, td');
        var rtlCells = 0;
        var nonEmptyCells = 0;
        for (var tc = 0; tc < tableCells.length; tc++) {
          var tcText = extractVisibleText(tableCells[tc], DEFAULT_SKIP_TAGS);
          if (tcText.length > 0) {
            nonEmptyCells++;
            if (tableCells[tc].classList.contains(CLASS_RTL)) {
              rtlCells++;
            }
          }
        }
        var tableText = extractVisibleText(table, DEFAULT_SKIP_TAGS);
        var tableDir = state.dirMode === 'auto'
          ? ((nonEmptyCells > 0 && rtlCells > 0 && rtlCells / nonEmptyCells >= 0.3) || detectDirection(tableText) === 'rtl' ? 'rtl' : 'ltr')
          : state.dirMode;
        setElementDirection(table, tableDir);
      }

      // 7. Details match their summary direction
      var detailsList = targetRoot.querySelectorAll('details');
      for (var d = 0; d < detailsList.length; d++) {
        var det = detailsList[d];
        var summaries = getDirectChildrenByTag(det, 'SUMMARY');
        if (summaries.length > 0) {
          setElementDirection(det, summaries[0].classList.contains(CLASS_RTL) ? 'rtl' : 'ltr');
        } else {
          setElementDirection(det, resolveDirection(extractVisibleText(det, DEFAULT_SKIP_TAGS)));
        }
      }

      // 8. Code blocks
      var preBlocks = targetRoot.querySelectorAll('pre');
      for (var p = 0; p < preBlocks.length; p++) {
        processPreBlock(preBlocks[p]);
      }

      refreshTOCAndReadTime();
      updateProgress();
    } finally {
      if (observer && document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }
      isApplying = false;
    }
  }

  function scheduleApply() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(function () {
      debounceTimer = null;
      applyDirection(document.body);
    }, 60);
  }

  function init() {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

    loadState();
    applyDirection(document.body);

    window.addEventListener('vscode.markdown.updateContent', function () {
      applyDirection(document.body);
    });

    if (typeof MutationObserver !== 'undefined' && document.body) {
      observer = new MutationObserver(function () {
        scheduleApply();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  var api = {
    detectDirection: detectDirection,
    estimateReadingStats: estimateReadingStats,
    detectCalloutType: detectCalloutType,
    extractLanguageLabel: extractLanguageLabel,
    isPlainTextCodeBlock: isPlainTextCodeBlock,
    isAsciiDiagram: isAsciiDiagram,
    parseTwoColumnLines: parseTwoColumnLines,
    splitNumberedKey: splitNumberedKey,
    tokenizeRtlWithLtrRuns: tokenizeRtlWithLtrRuns,
    extractVisibleText: extractVisibleText,
    applyDirection: applyDirection
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (global) {
    global.__pmpTestHooks = api;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
