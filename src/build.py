#!/usr/bin/env python3
"""SlyReversi build: writes ../site/reversi/ (index.html, sw.js, manifest.webmanifest, .htaccess) from game.json, the
game's own files in this folder and its copy of the Sly kit in kit/."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, 'kit'))
import slykit
slykit.main(H)
