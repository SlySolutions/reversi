/* Sly kit, worker: run the engine of a game in a Worker, so the page stays smooth while it thinks.
   The Worker is built from the page's own code (a blob), so there is no second file and no request; the CSP of the page
   allows exactly that (worker-src blob:). Where a Worker is not possible (some browsers when the page is opened from
   disk) the same job runs in the page itself, a moment later.

   eng = SlyKit.worker({
     make: MyEngine,                       // a function that builds one engine; it may not use anything outside itself
     run: function (E, q, info) { ... },   // one job: E is the engine, q the question, info(x) reports progress; returns
                                           // the answer. May not use anything outside itself either. q.sync is true
                                           // when the job runs in the page: think shorter there.
     onFallback: () => { ... },            // optional: told once when the Worker could not be used
   });
   eng.ask(q, answer => { ... }, progress => { ... });   // a new question replaces the one that is still running
   eng.cancel(); eng.busy()

   make and run are turned into text with toString(), which is why they have to stand on their own. */
SlyKit.worker = function (o) {
  'use strict';
  const SRC = 'var E=(' + o.make.toString() + ')(),R=(' + o.run.toString() + ');onmessage=function(e){var d=e.data;' +
    'var r=R(E,d.q,function(x){postMessage({id:d.id,info:x});});postMessage({id:d.id,done:r});};';
  let worker = null, url = null, job = null, jid = 0, noWorker = false, syncE = null;
  function mk() {
    if (noWorker) return null;
    try {
      url = url || URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' }));
      const w = new Worker(url);
      w.onmessage = e => {
        const d = e.data; if (!job || d.id !== job.id) return;
        if ('info' in d) { if (job.onInfo) job.onInfo(d.info); return; }
        const j = job; job = null; j.cb(d.done);
      };
      w.onerror = () => { noWorker = true; worker = null; if (o.onFallback) o.onFallback(); if (job) runSync(job); };
      return w;
    } catch (e) { noWorker = true; if (o.onFallback) o.onFallback(); return null; }
  }
  function runSync(j) {
    setTimeout(() => {
      if (job !== j) return;
      syncE = syncE || o.make();
      const r = o.run(syncE, Object.assign({}, j.q, { sync: true }), x => { if (j.onInfo) j.onInfo(x); });
      job = null; j.cb(r);
    }, 40);
  }
  const api = {
    ask(q, cb, onInfo) {
      api.cancel();
      job = { id: ++jid, q, cb, onInfo };
      if (!worker) worker = mk();
      if (worker) worker.postMessage({ id: job.id, q }); else runSync(job);
    },
    /* Stop the running job: the Worker is thrown away and a new one is made for the next question */
    cancel() { if (job) { job = null; if (worker) { worker.terminate(); worker = null; } } },
    busy: () => !!job,
    inPage: () => noWorker,
  };
  return api;
};
