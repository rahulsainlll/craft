#!/usr/bin/env python3
"""Used when an episode has no mix.py of its own: the voice over one mood of music (episode.json "music", default "bright")."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sound import Mix
ep = sys.argv[1] if len(sys.argv) > 1 else '.'; E = json.load(open(os.path.join(ep, 'episode.json')))
mx = Mix(ep); mx.music(E.get('music', 'bright')); mx.write()
