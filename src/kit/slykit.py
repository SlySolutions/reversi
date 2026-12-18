#!/usr/bin/env python3
"""Sly kit build: a Sly Solutions project (https://slysolutions.nl)

Assembles one self-contained page for a Sly game from the kit (this folder) and the game's own files, as described in
the game's src/game.json. Fonts, logo and icons are inlined, so the page is a single file. The Content-Security-Policy
meta tag gets a sha256 hash per inline script and allows no connections at all (no connect-src), so the browser
enforces "nothing leaves this page". The only extras: worker-src blob: for an engine that runs in a Worker built from
the page's own code, and 'self' for the files next to index.html that make the app installable and usable offline.

Written next to the page, from the same game.json so that name and address cannot drift apart: sw.js,
manifest.webmanifest and .htaccess. The icons and the share image are made by the game's make_icon.py and make_og.py
(they need Pillow; this script needs only Python itself).

Use, from the game's src/build.py:
    import os, sys
    H = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, os.path.join(H, 'kit'))
    import slykit
    slykit.build(H)
"""
import base64, hashlib, html, json, os, re, sys

KIT = os.path.dirname(os.path.abspath(__file__))
JS_PARTS = ['core', 'share', 'update', 'sound', 'worker', 'clock', 'hints', 'history']   # core is always first
CSS_PARTS = ['base', 'play']
REQUIRED = ['name', 'brand', 'slug', 'storage', 'title', 'description', 'about', 'og_description', 'og_alt', 'body', 'js']
DARK = re.compile(r'(^|[}\n/])([ \t]*):root\[data-theme="dark"\][ \t]*\{([^{}]*)\}')
AUTO = '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]):not([data-theme="nerd"]){%s}}'
# Words that would mean a request to somewhere. The CSP blocks them anyway; this stops them before the page exists.
NETWORK = ['fetch(', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'importScripts', 'RTCPeerConnection']


class BuildError(Exception):
    pass


def _read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def _b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode()


def version():
    return _read(os.path.join(KIT, 'VERSION')).strip()


def config(src):
    """The game's src/game.json with the defaults filled in. Also used by make_icon.py and make_og.py."""
    path = os.path.join(src, 'game.json')
    if not os.path.exists(path):
        raise BuildError('no game.json in ' + src)
    c = json.loads(_read(path))
    missing = [k for k in REQUIRED if not c.get(k)]
    if missing:
        raise BuildError('game.json misses: ' + ', '.join(missing))
    if not re.fullmatch(r'[a-z0-9-]+', c['slug']):
        raise BuildError('slug is the folder on the site: lower-case letters, digits and - only')
    if not (isinstance(c['brand'], list) and len(c['brand']) == 2):
        raise BuildError('brand is the name in two parts, for example ["Sly", "Chess"]')
    c.setdefault('site', 'https://slysolutions.nl')
    c['url'] = c['site'].rstrip('/') + '/' + c['slug'] + '/'
    c.setdefault('repo', '')
    c.setdefault('offline', True)
    c.setdefault('cache', c['name'].lower() + '-v1')
    c.setdefault('manifest_description', c['og_description'])
    c.setdefault('css', [])
    c.setdefault('kit', {})
    c['kit'].setdefault('css', ['base', 'play'])
    c['kit'].setdefault('js', ['core'])
    for part, known in ((c['kit']['css'], CSS_PARTS), (c['kit']['js'], JS_PARTS)):
        for p in part:
            if p not in known:
                raise BuildError('unknown part of the kit: ' + p + ' (choose from ' + ', '.join(known) + ')')
    if 'base' not in c['kit']['css']:
        raise BuildError('kit.css needs "base"')
    if 'core' not in c['kit']['js']:
        raise BuildError('kit.js needs "core"')
    c['kit']['js'] = [p for p in JS_PARTS if p in c['kit']['js']]      # fixed order: core first
    c['kit']['css'] = [p for p in CSS_PARTS if p in c['kit']['css']]
    c['site_dir'] = os.path.normpath(os.path.join(src, '..', 'site', c['slug']))
    return c


def expand_dark(css):
    """The dark colours are written once, under :root[data-theme="dark"]; "follow the device" needs the same colours
    when the device is dark and no theme is chosen. This adds that second rule right after the first."""
    return DARK.sub(lambda m: m.group(0) + '\n' + AUTO % m.group(3), css)


def _check_network(name, text):
    for word in NETWORK:
        if word in text:
            raise BuildError(name + ' contains "' + word + '": a Sly game makes no requests (also not in a comment, to keep this check simple)')


def build(src, quiet=False):
    """Builds ../site/<slug>/ next to the game's src folder. Returns the path of index.html."""
    src = os.path.abspath(src)
    c = config(src)
    e = lambda s: html.escape(str(s), quote=True)

    css = [_read(os.path.join(KIT, 'css', p + '.css')) for p in c['kit']['css']] + [_read(os.path.join(src, f)) for f in c['css']]
    css = expand_dark('\n'.join(css))
    if re.search(r'@import|url\(\s*["\']?(https?:)?//', css):
        raise BuildError('the css loads something from an address: inline it instead')

    js = [_read(os.path.join(KIT, 'js', p + '.js')) for p in c['kit']['js']]
    js[0] = js[0].replace('{{KIT_VERSION}}', version())
    for f in c['js']:
        text = _read(os.path.join(src, f))
        _check_network(f, text)
        js.append(text)
    body = _read(os.path.join(src, c['body']))
    if re.search(r'<script\b|<link\b|\bsrc\s*=\s*["\']?(https?:)?//', body, flags=re.I):
        raise BuildError(c['body'] + ' has a script, a link element or a picture from an address: scripts go in game.json, pictures are inlined')

    for icon in ('icon-tab.png', 'icon-touch.png'):
        if not os.path.exists(os.path.join(src, icon)):
            raise BuildError(icon + ' is missing in src: run make_icon.py first')

    sw = "<script>if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});</script>\n"
    parts = [
        ('{{BODY}}', body.rstrip('\n')), ('{{CSS}}', css.rstrip('\n')), ('{{JS}}', '\n'.join(s.rstrip('\n') for s in js)),
        ('{{MANIFEST_LINK}}', '<link rel="manifest" href="manifest.webmanifest">\n' if c['offline'] else ''),
        ('{{SW_SCRIPT}}', sw if c['offline'] else ''),
        ('{{SOURCE_LINE}}', '  Source, issues and ideas: ' + c['repo'] + '\n' if c['repo'] else ''),
        ('{{SOURCE_LINK}}', '    <a class="src" href="' + e(c['repo']) + '" rel="noopener noreferrer" target="_blank"><u data-i18n="footSrc"></u> ↗</a>\n' if c['repo'] else ''),
        ('{{TITLE}}', e(c['title'])), ('{{DESCRIPTION}}', e(c['description'])), ('{{ABOUT}}', c['about'].replace('--', '-')),
        ('{{OG_DESCRIPTION}}', e(c['og_description'])), ('{{OG_ALT}}', e(c['og_alt'])),
        ('{{NAME}}', e(c['name'])), ('{{BRAND_A}}', e(c['brand'][0])), ('{{BRAND_B}}', e(c['brand'][1])), ('{{URL}}', e(c['url'])),
        ('{{FONT_MANROPE}}', _b64(os.path.join(KIT, 'fonts', 'manrope.woff2'))),
        ('{{FONT_MONO400}}', _b64(os.path.join(KIT, 'fonts', 'spacemono400.woff2'))),
        ('{{FONT_MONO700}}', _b64(os.path.join(KIT, 'fonts', 'spacemono700.woff2'))),
        ('{{ICON_TAB}}', _b64(os.path.join(src, 'icon-tab.png'))), ('{{ICON_TOUCH}}', _b64(os.path.join(src, 'icon-touch.png'))),
        ('{{BRAND_SVG_SMALL}}', _read(os.path.join(KIT, 'brand.svg')).strip().replace('class="icon o"', '')),
    ]
    t = _read(os.path.join(KIT, 'shell.html'))
    for k, v in parts:
        t = t.replace(k, v)

    scripts = re.findall(r'<script\b[^>]*>(.*?)</script>', t, flags=re.S)
    want = 3 if c['offline'] else 2      # early theme script, kit + game, service worker registration
    if len(scripts) != want:
        raise BuildError('%d inline scripts, expected %d' % (len(scripts), want))
    hashes = ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode() + "'" for x in scripts)
    csp = ["default-src 'none'", 'script-src ' + hashes, "style-src 'unsafe-inline'", "img-src 'self' data:", 'font-src data:']
    if 'worker' in c['kit']['js'] or c['offline']:
        csp.append('worker-src' + (" 'self'" if c['offline'] else '') + (' blob:' if 'worker' in c['kit']['js'] else ''))
    if c['offline']:
        csp.append("manifest-src 'self'")
    csp += ["base-uri 'none'", "form-action 'none'"]
    t = t.replace('{{CSP}}', '; '.join(csp))

    out = {'index.html': t, '.htaccess': _read(os.path.join(KIT, 'site', 'htaccess')).replace('{{NAME}}', c['name'])}
    if c['offline']:
        out['sw.js'] = (_read(os.path.join(KIT, 'site', 'sw.js')).replace('{{NAME}}', c['name']).replace('{{CACHE}}', c['cache'])
                        .replace('{{CACHE_PREFIX}}', re.sub(r'v\d+$', '', c['cache'])))
        icon = lambda n, size, **kw: dict({'src': n, 'sizes': '%dx%d' % (size, size), 'type': 'image/png'}, **kw)
        out['manifest.webmanifest'] = json.dumps({
            'name': c['name'], 'short_name': c['name'], 'description': c['manifest_description'],
            'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#14171B', 'theme_color': '#14171B',
            'icons': [icon('icon-192.png', 192), icon('icon-512.png', 512), icon('icon-maskable-512.png', 512, purpose='maskable')],
        }, indent=2, ensure_ascii=False) + '\n'
    for name, text in out.items():
        left = re.search(r'\{\{[A-Z_0-9]+\}\}', text)
        if left:
            raise BuildError(name + ': placeholder not replaced: ' + left.group(0))
        if chr(0x2014) in text:
            raise BuildError(name + ': em dash in output')

    os.makedirs(c['site_dir'], exist_ok=True)
    for name, text in out.items():
        with open(os.path.join(c['site_dir'], name), 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
    if not quiet:
        rel = os.path.relpath(c['site_dir'], os.path.join(src, '..'))
        print('written', rel + '/index.html', round(len(t.encode()) / 1024), 'KB', '(kit ' + version() + ': ' + ' '.join(c['kit']['js']) + ')')
        print('written', ', '.join(n for n in out if n != 'index.html'))
        need = ['og-image.png'] + (['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'] if c['offline'] else [])
        gone = [n for n in need if not os.path.exists(os.path.join(c['site_dir'], n))]
        if gone:
            print('still to make (make_icon.py, make_og.py):', ', '.join(gone))
    return os.path.join(c['site_dir'], 'index.html')


def main(src):
    try:
        build(src)
    except BuildError as err:
        sys.exit('build stopped: ' + str(err))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.getcwd())
