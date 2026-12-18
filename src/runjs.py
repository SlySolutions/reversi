#!/usr/bin/env python3
"""SlyReversi: run engine.js plus a piece of JavaScript in Chrome without a window, and print what it gives back.
Used by test_engine.py; there is no Node on the machines this is built on, and Chrome runs the same engine as the page.

    python3 runjs.py 'E.perft(5)'          E is a fresh engine; the last expression is printed as JSON"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, 'kit'))
from check import Chrome


def run(code, timeout=600):
    engine = open(os.path.join(H, 'engine.js'), encoding='utf-8').read()
    ch = Chrome()
    try:
        target = ch.call('Target.createTarget', {'url': 'about:blank'})['targetId']
        s = ch.call('Target.attachToTarget', {'targetId': target, 'flatten': True})['sessionId']
        expr = engine + '\n;(async () => { const E = SlyReversiEngine();\n' + code + '\n})()'
        r = ch.call('Runtime.evaluate', {'expression': expr, 'awaitPromise': True, 'returnByValue': True}, session=s, timeout=timeout)
        if 'exceptionDetails' in r:
            d = r['exceptionDetails']
            raise RuntimeError((d.get('exception') or {}).get('description') or d.get('text', 'error'))
        return r['result'].get('value')
    finally:
        ch.close()


if __name__ == '__main__':
    print(json.dumps(run('return ' + sys.argv[1])))
