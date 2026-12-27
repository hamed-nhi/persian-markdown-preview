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

    // Check first strong directional letter
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (RTL_CHAR_RE.test(ch)) {
        return 'rtl';
      }
      if (LTR_CHAR_RE.test(ch)) {
        break;
      }
    }

    // Handle Persian sentences that start with an English term/name (e.g. "FastAPI یک فریم‌ورک است")
    if (rtlCount >= 2 && rtlCount / (rtlCount + ltrCount) >= 0.25) {
      return 'rtl';
    }

    return 'ltr';
  }

  /**
   * Check whether a <code> element inside <pre> is plaintext (no real code language).
   */
  function isPlainTextCodeBlock(codeEl) {
    if (!codeEl || !codeEl.classList) {
      return false;
    }
    var hasLangClass = false;
    for (var i = 0; i < codeEl.classList.length; i++) {
      var cls = codeEl.classList[i];
      if (cls.indexOf('language-') === 0) {
        hasLangClass = true;
        if (!PLAIN_LANG_CLASSES[cls]) {
          return false;
        }
      }
    }
    return true || !hasLangClass;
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
   * Returns an array of { type: 'row', key, val } / { type: 'line', text } items, or null.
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

    // Second pass: recover rows where the longest key left only a single space before Persian text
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

      // Trim trailing ':', ',', or a single '.' (not part of '..') so punctuation stays RTL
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

  /**
   * Collect visible text inside an element, skipping technical or excluded tags.
   */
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

  function processPreBlock(pre) {
    if (!pre || !pre.getAttribute || pre.getAttribute('data-pmp-processed') === '1') {
      return;
    }

    var code = pre.querySelector ? pre.querySelector('code') : null;
    if (!code || !isPlainTextCodeBlock(code)) {
      if (pre.getAttribute('dir') !== 'ltr') {
        pre.setAttribute('dir', 'ltr');
      }
      return;
    }

    var rawText = code.textContent || '';
    if (isAsciiDiagram(rawText)) {
      pre.setAttribute('dir', 'ltr');
      pre.classList.add('pmp-pre-diagram');
      pre.setAttribute('data-pmp-processed', '1');
      return;
    }

    if (detectDirection(rawText) !== 'rtl') {
      if (pre.getAttribute('dir') !== 'ltr') {
        pre.setAttribute('dir', 'ltr');
      }
      pre.setAttribute('data-pmp-processed', '1');
      return;
    }

    if (code.children && code.children.length > 0) {
      pre.setAttribute('dir', 'ltr');
      pre.setAttribute('data-pmp-processed', '1');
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
          var keyDir = detectDirection(keyLabel);
          setElementDirection(keyEl, keyDir);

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
      // 1. Leaf blocks
      var leaves = targetRoot.querySelectorAll(LEAF_SELECTOR);
      for (var i = 0; i < leaves.length; i++) {
        var leaf = leaves[i];
        var leafText = extractVisibleText(leaf, DEFAULT_SKIP_TAGS);
        setElementDirection(leaf, detectDirection(leafText));
      }

      // 2. List items (excluding nested ul/ol/code/pre text)
      var items = targetRoot.querySelectorAll('li');
      for (var j = 0; j < items.length; j++) {
        var li = items[j];
        var liText = extractVisibleText(li, LI_SKIP_TAGS);
        setElementDirection(li, detectDirection(liText));
      }

      // 3. Lists (bottom-up so nested lists are handled cleanly)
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
        setElementDirection(list, rtlItems > 0 && rtlItems >= ltrItems ? 'rtl' : 'ltr');
      }

      // 4. Blockquotes
      var quotes = targetRoot.querySelectorAll('blockquote');
      for (var q = 0; q < quotes.length; q++) {
        var bq = quotes[q];
        var bqText = extractVisibleText(bq, DEFAULT_SKIP_TAGS);
        setElementDirection(bq, detectDirection(bqText));
      }

      // 5. Table cells
      var cells = targetRoot.querySelectorAll('th, td');
      for (var c = 0; c < cells.length; c++) {
        var cell = cells[c];
        var cellText = extractVisibleText(cell, DEFAULT_SKIP_TAGS);
        setElementDirection(cell, detectDirection(cellText));
      }

      // 6. Tables
      var tables = targetRoot.querySelectorAll('table');
      for (var t = 0; t < tables.length; t++) {
        var table = tables[t];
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
        var isTableRtl =
          (nonEmptyCells > 0 && rtlCells > 0 && rtlCells / nonEmptyCells >= 0.3) ||
          detectDirection(tableText) === 'rtl';
        setElementDirection(table, isTableRtl ? 'rtl' : 'ltr');
      }

      // 7. Details match their summary direction
      var detailsList = targetRoot.querySelectorAll('details');
      for (var d = 0; d < detailsList.length; d++) {
        var det = detailsList[d];
        var summaries = getDirectChildrenByTag(det, 'SUMMARY');
        if (summaries.length > 0) {
          setElementDirection(det, summaries[0].classList.contains(CLASS_RTL) ? 'rtl' : 'ltr');
        } else {
          setElementDirection(det, detectDirection(extractVisibleText(det, DEFAULT_SKIP_TAGS)));
        }
      }

      // 8. Code blocks: keep real code/diagrams LTR, format Persian plaintext cleanly
      var preBlocks = targetRoot.querySelectorAll('pre');
      for (var p = 0; p < preBlocks.length; p++) {
        processPreBlock(preBlocks[p]);
      }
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
    }, 50);
  }

  function init() {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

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
