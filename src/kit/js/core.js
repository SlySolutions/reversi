/* Sly kit, core: what every Sly game shares. A Sly Solutions project (https://slysolutions.nl). No network requests, ever.
   Language (Dutch and English), settings and game in localStorage, theme (shared key bb_theme), message, copy,
   two-step buttons and small helpers for the controls. The other files in this folder add optional parts to SlyKit. */
const SlyKit = (function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const K = { version: '{{KIT_VERSION}}', $, $$, root };

/* ---------- Texts of the shared parts; a game can replace any of them with its own ---------- */
K.T = {
  nl: {
    thAuto: 'Volg apparaat', thLight: 'Licht', thDark: 'Donker', sure: 'Zeker?', copied: 'Gekopieerd', updReady: 'Nieuwe versie laden',
    footA: 'Een <b>Sly Solutions</b>-project', footB: 'Alles draait in je browser · er wordt niets verstuurd · geen cookies, geen trackers', footSrc: 'Broncode op GitHub',
  },
  en: {
    thAuto: 'Follow device', thLight: 'Light', thDark: 'Dark', sure: 'Sure?', copied: 'Copied', updReady: 'Load new version',
    footA: 'A <b>Sly Solutions</b> project', footB: 'Everything runs in your browser · nothing is sent anywhere · no cookies, no trackers', footSrc: 'Source on GitHub',
  },
};
K.lang0 = () => (navigator.language || 'nl').toLowerCase().indexOf('nl') === 0 ? 'nl' : 'en';

/* t = SlyKit.i18n({ nl: {...}, en: {...} }, () => S.lang)
   t('key', { n: 3 }) gives the text with {n} filled in; a text may also be an array or an object (t('lv')[2]).
   t.apply() fills the page: data-i18n (text), data-i18n-html, data-i18n-title, data-i18n-aria, the title of the page
   (text 'title') and the pressed state of the language buttons. */
K.i18n = function (texts, getLang) {
  const T = { nl: Object.assign({}, K.T.nl, texts.nl), en: Object.assign({}, K.T.en, texts.en) };
  const t = (k, v) => {
    let s = T[getLang()][k]; if (s == null) s = T.en[k]; if (s == null) return k;
    if (v && typeof s === 'string') for (const x in v) s = s.split('{' + x + '}').join(v[x]);
    return s;
  };
  t.apply = function () {
    const lang = getLang(); root.lang = lang; if (T[lang].title) document.title = t('title');
    $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    $$('[data-i18n-html]').forEach(e => { e.innerHTML = t(e.dataset.i18nHtml); });
    $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
    $$('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
    $$('[data-lang-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.langSet === lang)));
  };
  K.t = t;
  return t;
};
/* The NL / EN buttons in the header: set(lang) is called with the chosen language */
K.langButtons = function (set) { $$('[data-lang-set]').forEach(b => b.addEventListener('click', () => set(b.dataset.langSet))); };

/* ---------- Storage: one key per game, holding the settings S and the running game G ----------
   st = SlyKit.store('slygame_v1', DEFAULTS): st.S are the settings (a stored value is only taken over when it has the
   same type as the default, so an old or damaged copy can do no harm), st.game is the stored game or null,
   st.save(G) writes both. */
K.store = function (key, DEF) {
  DEF = Object.assign({ lang: K.lang0() }, DEF);
  let raw = null; try { raw = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
  const S = Object.assign({}, DEF);
  if (raw && raw.S) for (const k in DEF) if (typeof raw.S[k] === typeof DEF[k]) S[k] = raw.S[k];
  if (S.lang !== 'nl' && S.lang !== 'en') S.lang = DEF.lang;
  return {
    S, DEF, game: raw && raw.G != null ? raw.G : null,
    save(G) { try { localStorage.setItem(key, JSON.stringify({ S, G: G == null ? null : G })); } catch (e) {} },
  };
};
/* Save when the page goes to the background or is closed (a phone may never give another chance) */
K.autosave = function (fn) {
  document.addEventListener('visibilitychange', () => { if (document.hidden) fn(); });
  window.addEventListener('pagehide', fn);
};

/* ---------- Theme: auto, light, dark and nerd. The key bb_theme is shared by all Sly apps on the site ---------- */
K.theme = {
  get: () => root.getAttribute('data-theme') || 'auto',
  isNerd: () => root.getAttribute('data-theme') === 'nerd',
  set(th, store) {
    if (th === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', th);
    $$('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeSet === th)));
    if (store) try { localStorage.setItem('bb_theme', JSON.stringify(th)); } catch (e) {}
  },
  /* Binds the theme buttons; onChange(theme) is called after the user picked one (redraw what depends on it) */
  init(onChange) {
    K.theme.set(K.theme.get(), false);
    $$('[data-theme-set]').forEach(b => b.addEventListener('click', () => { K.theme.set(b.dataset.themeSet, true); if (onChange) onChange(b.dataset.themeSet); }));
  },
};

/* ---------- Message at the bottom of the screen, and copying to the clipboard ---------- */
let toastT;
K.toast = function (msg, ms) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms || 3200);
};
K.copy = function (text, msg) {
  const done = () => K.toast(msg || (K.t ? K.t('copied') : 'Copied'));
  const fb = () => { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb); else fb();
};
/* A file made in the page itself (a game record, a CSV): offered as a download, nothing is sent */
K.download = function (text, name, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

/* ---------- Controls ---------- */
/* A button that asks "sure?" first: the label changes for three seconds and the second press does it.
   label and sure are functions that give the text (so they follow the language); need() says whether asking is needed now. */
K.twoStep = function (btn, label, sure, fn, need) {
  let armed = 0; const lab = () => btn.querySelector('i') || btn;
  btn.addEventListener('click', () => {
    if ((!need || need()) && !armed) { armed = setTimeout(() => { armed = 0; lab().textContent = label(); }, 3000); lab().textContent = sure(); return; }
    clearTimeout(armed); armed = 0; lab().textContent = label(); fn();
  });
};
/* A row of choices (.seg with buttons that carry data-v): set(value) on a press, draw(value) marks the chosen one */
K.seg = function (el, set) {
  el = typeof el === 'string' ? $(el) : el;
  el.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) set(b.dataset.v); });
  return { draw(v) { $$('button[data-v]', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v)))); } };
};
/* A minus / value / plus control (.step with two buttons that carry data-d and an output) */
K.stepper = function (el, o) {
  el = typeof el === 'string' ? $(el) : el;
  const out = $('output', el), btns = $$('button[data-d]', el);
  const draw = () => { const v = o.get(); out.textContent = o.show ? o.show(v) : v; btns.forEach(b => { b.disabled = +b.dataset.d < 0 ? v <= o.min : v >= o.max; }); };
  el.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; o.set(Math.max(o.min, Math.min(o.max, o.get() + +b.dataset.d * (o.by || 1)))); draw(); });
  draw();
  return { draw };
};
/* A log for the nerd theme: the last lines in a <pre class="term"> */
K.log = function (el, max) {
  el = typeof el === 'string' ? $(el) : el; const lines = [];
  return function (s) { lines.push(s); if (lines.length > (max || 70)) lines.shift(); if (el) { el.textContent = lines.join('\n'); el.scrollTop = el.scrollHeight; } };
};

return K;
})();
