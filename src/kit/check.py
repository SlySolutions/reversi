#!/usr/bin/env python3
"""Sly kit check: opens a built game in Chrome without a window and checks what every Sly game promises.
A Sly Solutions project (https://slysolutions.nl)

    python3 src/kit/check.py                  check the game this copy of the kit belongs to
    python3 src/kit/check.py --shots docs/shots   also write pictures of every theme (375 wide, and one wide)
    python3 kit/check.py examples/tictactoe/src   from the kit itself: name the src folder of a game

What is checked, on a copy of site/<slug>/ served on this computer for the length of the check:
  - the page loads without an error in the console (a blocked request or script shows up there too: the CSP reports it)
  - every request goes to the page's own folder; nothing goes anywhere else, also not from the service worker
  - auto, light, dark and nerd at 375 pixels wide: no sideways scrolling, and the header stays on one line
  - the theme is remembered in bb_theme, and the language buttons change the language of the page
  - offline: after the first visit the page still opens when the server is gone
  - a changed page on the server makes the button "Load new version" appear
  - the game's own check, if it has one: src/check.js is run in the page and must end in the text 'ok'
    (anything else, or an error, is shown as the reason). It may use await.

Needs Chrome or Chromium (set CHROME to its path if it is not found) and Python; nothing else."""
import base64, fcntl, functools, http.server, json, os, select, shutil, subprocess, sys, tempfile, threading, time

KIT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KIT)
import slykit

THEMES = ('auto', 'light', 'dark', 'nerd')


class Chrome:
    """Chrome driven over a pipe (the DevTools protocol, messages ending in a zero byte): no port, no extra module."""

    def __init__(self):
        exe = os.environ.get('CHROME') or next((p for p in map(shutil.which, ('google-chrome', 'chromium', 'chromium-browser', 'chrome')) if p), None)
        if not exe:
            sys.exit('Chrome not found: set CHROME to the path of Chrome or Chromium')
        self.dir = tempfile.mkdtemp(prefix='slykit-check-')
        to_r, to_w = os.pipe()
        from_r, from_w = os.pipe()
        to_r, from_w = fcntl.fcntl(to_r, fcntl.F_DUPFD, 10), fcntl.fcntl(from_w, fcntl.F_DUPFD, 10)

        def fds():
            os.dup2(to_r, 3)
            os.dup2(from_w, 4)
        args = [exe, '--headless=new', '--remote-debugging-pipe', '--user-data-dir=' + self.dir, '--no-first-run', '--no-default-browser-check',
                '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--disable-extensions',
                '--hide-scrollbars', '--mute-audio', '--lang=nl', 'about:blank']
        if os.environ.get('CHROME_NO_SANDBOX'):
            args.insert(1, '--no-sandbox')
        self.proc = subprocess.Popen(args, preexec_fn=fds, pass_fds=(3, 4), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.close(to_r)
        os.close(from_w)
        self.w, self.r, self.buf, self.id, self.events = to_w, from_r, b'', 0, []

    def _read(self, timeout):
        """One message from Chrome, or None when nothing came in time."""
        end = time.time() + timeout
        while b'\0' not in self.buf:
            left = end - time.time()
            if left <= 0 or not select.select([self.r], [], [], left)[0]:
                return None
            chunk = os.read(self.r, 1 << 16)
            if not chunk:
                sys.exit('Chrome stopped (try CHROME_NO_SANDBOX=1 when it runs in a container)')
            self.buf += chunk
        raw, self.buf = self.buf.split(b'\0', 1)
        m = json.loads(raw)
        if m.get('method') == 'Target.attachedToTarget':
            # A worker or the service worker: a target of its own. It waits until its requests are being watched.
            sub = m['params']['sessionId']
            self.send('Network.enable', None, sub)
            self.send('Runtime.runIfWaitingForDebugger', None, sub)
        return m

    def send(self, method, params=None, session=None):
        self.id += 1
        msg = {'id': self.id, 'method': method, 'params': params or {}}
        if session:
            msg['sessionId'] = session
        os.write(self.w, json.dumps(msg).encode() + b'\0')
        return self.id

    def call(self, method, params=None, session=None, timeout=20):
        mine = self.send(method, params, session)
        end = time.time() + timeout
        while True:
            m = self._read(max(0.01, end - time.time()))
            if m is None:
                raise TimeoutError(method)
            if m.get('id') == mine:
                if 'error' in m:
                    raise RuntimeError(method + ': ' + m['error'].get('message', ''))
                return m.get('result', {})
            self.events.append(m)

    def wait(self, method, timeout=15):
        """Wait until an event with this name has come in; gives it back (earlier events stay in self.events)."""
        end = time.time() + timeout
        seen = 0
        while True:
            for m in self.events[seen:]:
                if m.get('method') == method:
                    self.events.remove(m)
                    return m
            seen = len(self.events)
            m = self._read(max(0.01, end - time.time()))
            if m is None:
                return None
            self.events.append(m)

    def pump(self, seconds):
        end = time.time() + seconds
        while time.time() < end:
            m = self._read(end - time.time())
            if m is not None:
                self.events.append(m)

    def close(self):
        try:
            self.call('Browser.close', timeout=5)
        except Exception:
            pass
        try:
            self.proc.wait(timeout=5)
        except Exception:
            self.proc.kill()
        shutil.rmtree(self.dir, ignore_errors=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    slow = 0            # seconds to wait before the page itself is sent: stands in for a real connection

    def log_message(self, *a):
        pass

    def do_GET(self):
        if Quiet.slow and self.path.split('?')[0].endswith('/'):
            time.sleep(Quiet.slow)
        super().do_GET()


def check(src, shots=None):
    c = slykit.config(src)
    site = c['site_dir']
    if not os.path.exists(os.path.join(site, 'index.html')):
        sys.exit('no built page in ' + site + ': run build.py first')
    # A copy, so that the check can change the page (to see the update button) without touching the real one
    tmp = tempfile.mkdtemp(prefix='slykit-site-')
    shutil.copytree(site, os.path.join(tmp, c['slug']))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=tmp))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = 'http://127.0.0.1:%d' % server.server_address[1]
    url = origin + '/' + c['slug'] + '/'
    print('check', c['name'], '·', url, '(a copy, served only for this check)')

    ch = Chrome()
    results = []

    def say(ok, text, detail=''):
        results.append(ok)
        print('  ' + ('ok  ' if ok else 'FAIL') + ' ' + text + (': ' + detail if detail else ''))

    try:
        target = ch.call('Target.createTarget', {'url': 'about:blank'})['targetId']
        s = ch.call('Target.attachToTarget', {'targetId': target, 'flatten': True})['sessionId']
        for dom in ('Page', 'Runtime', 'Log', 'Network'):
            ch.call(dom + '.enable', session=s)
        auto = {'autoAttach': True, 'waitForDebuggerOnStart': True, 'flatten': True}
        ch.call('Target.setAutoAttach', auto, session=s)      # the workers of the page
        ch.call('Target.setAutoAttach', auto)                 # the service worker

        def size(w, h, mobile):
            ch.call('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': 2 if mobile else 1, 'mobile': mobile}, session=s)

        def js(expr, timeout=20):
            r = ch.call('Runtime.evaluate', {'expression': expr, 'awaitPromise': True, 'returnByValue': True}, session=s, timeout=timeout)
            if 'exceptionDetails' in r:
                d = r['exceptionDetails']
                raise RuntimeError((d.get('exception') or {}).get('description') or d.get('text', 'error'))
            return r['result'].get('value')

        def load(address=None, reload=False):
            if reload:
                ch.call('Page.reload', session=s)
            else:
                ch.call('Page.navigate', {'url': address}, session=s)
            ch.wait('Page.loadEventFired')
            ch.pump(0.6)

        def shot(name, full):
            if not shots:
                return
            os.makedirs(shots, exist_ok=True)
            p = {'format': 'png'}
            if full:
                h = min(js('document.documentElement.scrollHeight'), 2600)
                p.update(captureBeyondViewport=True, clip={'x': 0, 'y': 0, 'width': js('innerWidth'), 'height': h, 'scale': 1})
            with open(os.path.join(shots, name), 'wb') as f:
                f.write(base64.b64decode(ch.call('Page.captureScreenshot', p, session=s)['data']))

        # 1. Load at phone size
        size(375, 812, True)
        load(url)
        def errors():
            out = []
            for m in ch.events:
                if m.get('method') == 'Runtime.exceptionThrown':
                    d = m['params']['exceptionDetails']
                    out.append((d.get('exception') or {}).get('description') or d.get('text', ''))
                elif m.get('method') == 'Log.entryAdded' and m['params']['entry'].get('level') == 'error':
                    out.append(m['params']['entry'].get('text', ''))
                elif m.get('method') == 'Runtime.consoleAPICalled' and m['params'].get('type') == 'error':
                    out.append(' '.join(str(a.get('value', a.get('description', ''))) for a in m['params'].get('args', [])))
            return out
        kit = js("typeof SlyKit === 'object' ? SlyKit.version : ''")
        say(bool(kit) and not errors(), 'the page loads without an error' + (' (kit ' + kit + ')' if kit else ''), '; '.join(errors())[:400])

        # 2. Themes at 375 pixels, the theme is remembered, the language buttons work
        bad = []
        for th in THEMES:
            js("document.querySelector('[data-theme-set=\"%s\"]').click()" % th)
            ch.pump(0.25)
            got = js("""(() => { const d = document.documentElement, h = document.querySelector('header.top'), a = h.querySelector('.brand').getBoundingClientRect(), b = h.querySelector('.controls').getBoundingClientRect();
                return { wide: d.scrollWidth - innerWidth, wrapped: b.top >= a.bottom, theme: d.getAttribute('data-theme') || 'auto', stored: JSON.parse(localStorage.getItem('bb_theme') || 'null'),
                         bg: getComputedStyle(document.body).backgroundColor }; })()""")
            if got['wide'] > 0:
                bad.append(th + ': scrolls sideways by %d px' % got['wide'])
            if got['wrapped']:
                bad.append(th + ': header on two lines')
            if got['theme'] != th or got['stored'] != th:
                bad.append(th + ': theme not set or not stored')
            shot('%s-%s-375.png' % (c['slug'], th), True)
        say(not bad, 'auto, light, dark and nerd at 375 pixels: no sideways scrolling, header on one line, choice stored in bb_theme', '; '.join(bad))
        langs = js("""(() => { const out = []; for (const l of ['en', 'nl']) { document.querySelector('[data-lang-set="' + l + '"]').click(); out.push(document.documentElement.lang + ':' + document.title); } return out; })()""")
        say(langs[0].startswith('en:') and langs[1].startswith('nl:') and langs[0][3:] != langs[1][3:], 'language buttons: Dutch and English', '' if langs[0][3:] != langs[1][3:] else 'the title is the same in both')
        load(reload=True)
        again = js("document.documentElement.getAttribute('data-theme')")
        say(again == 'nerd', 'the theme is back after a reload, before the first paint', str(again))
        if shots:
            size(1280, 800, False)
            for th in ('nerd', 'dark', 'light'):
                js("document.querySelector('[data-theme-set=\"%s\"]').click()" % th)
                ch.pump(0.25)
                shot('%s-%s-wide.png' % (c['slug'], th), False)
            size(375, 812, True)
        js("document.querySelector('[data-theme-set=\"auto\"]').click()")

        # 3. The game's own check
        own = os.path.join(src, 'check.js')
        if os.path.exists(own):
            load(reload=True)
            try:
                r = js('(async () => {' + open(own, encoding='utf-8').read() + '\n})()', timeout=60)
            except Exception as err:
                r = str(err)
            say(r == 'ok', "the game's own check (src/check.js)", '' if r == 'ok' else str(r)[:400])

        err = errors()
        say(not err, 'no error in the console after themes, languages, a reload and the own check', '; '.join(err)[:400])

        # 4. Offline and the update button
        if c['offline']:
            ready = js("Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 8000))])")
            ch.pump(1.0)
            with open(os.path.join(tmp, c['slug'], 'index.html'), 'a', encoding='utf-8') as f:
                f.write('<!-- changed by the check -->\n')
            # On this computer the server answers before the stored page has even started, and the message of the
            # service worker would find nobody listening. Over a real connection the answer comes later: wait a second.
            Quiet.slow = 1.0
            load(reload=True)
            btn = False
            for _ in range(20):
                btn = js("!!document.getElementById('updbtn')")
                if btn:
                    break
                ch.pump(0.25)
            Quiet.slow = 0
            say(bool(ready) and btn, 'service worker active, and a changed page on the server brings the button "Load new version"',
                '' if ready and btn else ('no service worker' if not ready else 'button not seen'))
            server.shutdown()
            server.server_close()
            load(reload=True)
            off = js("typeof SlyKit === 'object' && !!document.querySelector('.app')")
            say(bool(off), 'offline: the page opens with the server gone')
        else:
            say(True, 'not installable by choice (offline is false in game.json): no service worker to check')

        # 5. Every request seen, from the page, its workers and the service worker
        ch.pump(0.3)
        seen = []
        for m in ch.events:
            if m.get('method') == 'Network.requestWillBeSent':
                u = m['params']['request']['url']
                # only what goes over a network counts: not data: and blob:, and not Chrome's own pages (chrome://)
                if u.startswith(('http:', 'https:', 'ws:', 'wss:', 'ftp:')) and u not in seen:
                    seen.append(u)
        out = [u for u in seen if not u.startswith(url)]
        names = sorted({u[len(url):].split('#')[0] or 'index.html' for u in seen if u.startswith(url)})
        say(not out and bool(seen), '%d different requests, all to the page\'s own folder (%s)' % (len(seen), ', '.join(names)), ', '.join(out)[:400])
    finally:
        ch.close()
        try:
            server.shutdown()
        except Exception:
            pass
        shutil.rmtree(tmp, ignore_errors=True)
    if shots:
        print('pictures in', shots)
    print('all good' if all(results) else 'NOT good: %d of %d checks failed' % (results.count(False), len(results)))
    return all(results)


if __name__ == '__main__':
    a = sys.argv[1:]
    shots = None
    if '--shots' in a:
        i = a.index('--shots')
        shots = os.path.abspath(a[i + 1])
        del a[i:i + 2]
    src = os.path.abspath(a[0]) if a else os.path.normpath(os.path.join(KIT, '..'))
    try:
        sys.exit(0 if check(src, shots) else 1)
    except slykit.BuildError as err:
        sys.exit('check stopped: ' + str(err))
