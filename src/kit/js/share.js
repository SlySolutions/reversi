/* Sly kit, share: the whole game lives in the part of the link after #, which browsers never send to a server.
   The game decides what goes in (short keys, compact values); this file only writes and reads the fragment. */
SlyKit.share = (function () {
'use strict';
const base = () => location.protocol === 'file:' ? location.href.split('#')[0] : location.origin + location.pathname;
return {
  /* url({ m: 'e2e4', o: 'c3w' }) gives the address of this page with #m=e2e4&o=c3w; empty values are left out */
  url(params) {
    const p = new URLSearchParams();
    for (const k in params) if (params[k] != null && params[k] !== '') p.set(k, params[k]);
    return base() + '#' + p.toString();
  },
  /* read() gives the values of the fragment as URLSearchParams, or null when there is none */
  read(hash) {
    const p = new URLSearchParams(String(hash == null ? location.hash : hash).replace(/^#/, ''));
    return Array.from(p.keys()).length ? p : null;
  },
  /* After loading a shared game: take the fragment out of the address bar, so a reload continues the stored game */
  clear() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} },
  /* A link pasted into the address bar while the page is open */
  onLink(fn) { window.addEventListener('hashchange', () => { const p = SlyKit.share.read(); if (p) fn(p); }); },
  /* Share a result: the share sheet on a phone, otherwise the text and the link go to the clipboard */
  send(o) {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: o.title, text: o.text, url: o.url }).catch(() => {});
    else SlyKit.copy(o.text + ' ' + o.url + (o.by ? '\n' + o.by : ''), o.copied);
  },
};
})();
