(() => {
  const DICTS = { ar: {}, en: {} };
  const STORAGE_KEY = 'megaschool_lang';
  const legacyKey = 'lang';
  const sourceText = new WeakMap();

  function readSavedLanguage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(legacyKey);
      return saved === 'ar' ? 'ar' : 'en';
    } catch (_) {
      return 'en';
    }
  }

  let currentLang = readSavedLanguage();

  function resolve(obj, key) {
    return key.split('.').reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
  }

  function interpolate(value, vars = {}) {
    return String(value).replace(/\{(\w+)\}/g, (_, name) => (vars[name] != null ? vars[name] : `{${name}}`));
  }

  function t(key, vars = {}) {
    const value = resolve(DICTS[currentLang], key) ?? resolve(DICTS.en, key);
    if (value == null) return `\u27e6${key}\u27e7`;
    return interpolate(value, vars);
  }

  function tp(baseKey, count, vars = {}) {
    const rule = new Intl.PluralRules(currentLang).select(Number(count));
    const value = resolve(DICTS[currentLang], `${baseKey}.${rule}`)
      ?? resolve(DICTS[currentLang], `${baseKey}.other`)
      ?? resolve(DICTS.en, `${baseKey}.${rule}`)
      ?? resolve(DICTS.en, `${baseKey}.other`);
    if (value == null) return `\u27e6${baseKey}\u27e7`;
    return interpolate(value, { ...vars, count });
  }

  function localeCode() {
    return currentLang === 'ar' ? 'ar-EG' : 'en-US';
  }

  function formatDate(input, options = { year: 'numeric', month: 'short', day: 'numeric' }) {
    const date = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(localeCode(), options).format(date);
  }

  function formatTime(input, options = { hour: 'numeric', minute: '2-digit' }) {
    const date = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(localeCode(), options).format(date);
  }

  function formatNumber(input) {
    const number = Number(input);
    if (!Number.isFinite(number)) return '—';
    return new Intl.NumberFormat(localeCode()).format(number);
  }

  function translateLegacyText(text) {
    const dict = DICTS[currentLang];
    const normalizedText = String(text).replace(/\s+/g, ' ').trim();
    const exact = dict?.legacyText?.[normalizedText];
    if (exact != null && (currentLang === 'ar' || exact !== normalizedText)) return exact;
    if (currentLang === 'ar') {
      const legacySource = Object.entries(DICTS.en?.legacyText || {}).find(([, value]) => value === normalizedText)?.[0];
      if (legacySource) return DICTS.ar?.legacyText?.[legacySource] ?? legacySource;
      const findEnglishValue = (object, prefix = '') => {
        for (const [key, value] of Object.entries(object || {})) {
          if (key === 'legacyText') continue;
          const path = prefix ? `${prefix}.${key}` : key;
          if (typeof value === 'string' && value === normalizedText) return path;
          if (value && typeof value === 'object') {
            const found = findEnglishValue(value, path);
            if (found) return found;
          }
        }
        return null;
      };
      const englishKey = findEnglishValue(DICTS.en);
      const arabicValue = englishKey && resolve(DICTS.ar, englishKey);
      if (arabicValue != null) return arabicValue;
    }
    const otherLanguage = currentLang === 'ar' ? 'en' : 'ar';
    const sourceTemplates = DICTS[otherLanguage]?.legacyTemplates || {};
    const targetTemplates = dict?.legacyTemplates || {};
    for (const [key, sourceTemplate] of Object.entries(sourceTemplates)) {
      const names = [];
      const pattern = String(sourceTemplate).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(\w+)\\\}/g, (_, name) => {
        names.push(name);
        return '(.+?)';
      });
      const match = normalizedText.match(new RegExp(`^${pattern}$`, 'u'));
      if (!match || targetTemplates[key] == null) continue;
      const numericNames = new Set(['count', 'added', 'updated', 'skipped', 'rate', 'maximum', 'grade']);
      const values = Object.fromEntries(names.map((name, index) => {
        const captured = match[index + 1];
        if (numericNames.has(name) && captured.trim() !== '' && Number.isFinite(Number(captured))) return [name, formatNumber(captured)];
        if (['color', 'month', 'suffix'].includes(name)) return [name, translateLegacyText(captured)];
        if (name === 'teacher' && captured.startsWith(' مع ')) return [name, ` with ${captured.slice(4)}`];
        return [name, captured];
      }));
      return interpolate(targetTemplates[key], values);
    }
    return text;
  }

  function applyLegacyDom(root) {
    if (!root || !root.ownerDocument && root !== document) return;
    const doc = root.nodeType === Node.DOCUMENT_NODE ? root : root.ownerDocument;
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest('script, style, textarea, noscript, template, [data-i18n]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let node;
    while ((node = walker.nextNode())) {
      const raw = node.nodeValue || '';
      const trimmed = raw.trim();
      if (!trimmed) continue;
      let record = sourceText.get(node);
      if (!record || trimmed !== record.rendered) {
        record = { source: trimmed, rendered: trimmed };
      }
      const translated = translateLegacyText(record.source);
      const leading = raw.match(/^\s*/)?.[0] || '';
      const trailing = raw.match(/\s*$/)?.[0] || '';
      const output = `${leading}${translated}${trailing}`;
      if (raw !== output) node.nodeValue = output;
      record.rendered = translated;
      sourceText.set(node, record);
    }

    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
    elements.push(...root.querySelectorAll('[placeholder], [title], [aria-label]'));
    for (const element of elements) {
      for (const attribute of ['placeholder', 'title', 'aria-label']) {
        if (element.hasAttribute(`data-i18n-${attribute === 'aria-label' ? 'aria' : attribute}`)) continue;
        if (!element.hasAttribute(attribute)) continue;
        let records = sourceText.get(element);
        if (!records) { records = {}; sourceText.set(element, records); }
        const current = element.getAttribute(attribute) || '';
        const record = records[attribute];
        const source = record && current === record.rendered ? record.source : current;
        const translated = translateLegacyText(source);
        if (current !== translated) element.setAttribute(attribute, translated);
        records[attribute] = { source, rendered: translated };
      }
    }
  }

  function applyDom(root = document) {
    const doc = root.nodeType === Node.DOCUMENT_NODE ? root : root.ownerDocument || document;
    doc.documentElement.lang = currentLang;
    doc.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    doc.title = t('app.pageTitle');

    const translateElements = (selector, update) => {
      if (root.nodeType === Node.ELEMENT_NODE && root.matches(selector)) update(root);
      root.querySelectorAll(selector).forEach(update);
    };

    translateElements('[data-i18n]', element => {
      element.textContent = t(element.getAttribute('data-i18n'));
    });

    const attrMap = [
      ['data-i18n-placeholder', 'placeholder'],
      ['data-i18n-title', 'title'],
      ['data-i18n-aria', 'aria-label'],
    ];
    for (const [dataAttribute, targetAttribute] of attrMap) {
      translateElements(`[${dataAttribute}]`, element => {
        element.setAttribute(targetAttribute, t(element.getAttribute(dataAttribute)));
      });
    }
    applyLegacyDom(root);
  }

  function setLang(lang, rerender) {
    currentLang = lang === 'ar' ? 'ar' : 'en';
    try {
      localStorage.setItem(STORAGE_KEY, currentLang);
      localStorage.setItem(legacyKey, currentLang);
    } catch (_) { /* Language selection still applies for this session. */ }
    applyDom();
    if (typeof rerender === 'function') rerender();
  }

  window.i18n = {
    register(lang, dict) {
      if (lang !== 'ar' && lang !== 'en') return;
      DICTS[lang] = { ...DICTS[lang], ...dict };
    },
    t,
    tp,
    formatDate,
    formatTime,
    formatNumber,
    translateLegacyText,
    applyDom,
    setLang,
    getLang: () => currentLang,
    _dicts: DICTS,
  };

  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const added of record.addedNodes || []) {
        if (added.nodeType === Node.ELEMENT_NODE) applyDom(added);
        else if (added.nodeType === Node.TEXT_NODE) applyLegacyDom(added.parentElement || document);
      }
    }
  });
  if (document.documentElement) observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
