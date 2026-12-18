/* Sly kit, update: the service worker (sw.js) says when a newer page has been stored. Offer it with a button and never
   reload by itself: a game may be on. The label is the text 'updReady' and follows the language. */
SlyKit.update = function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || e.data.type !== 'updated' || document.getElementById('updbtn')) return;
    const b = document.createElement('button'); b.id = 'updbtn'; b.type = 'button'; b.className = 'btn primary upd';
    b.dataset.i18n = 'updReady'; b.textContent = SlyKit.t ? SlyKit.t('updReady') : 'Load new version';
    b.addEventListener('click', () => location.reload()); document.body.appendChild(b);
  });
};
