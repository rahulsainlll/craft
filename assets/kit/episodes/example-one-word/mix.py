#!/usr/bin/env python3
"""The sound for this episode. Runs inside the episode folder (film/render.py does that)."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../film')); from sound import Mix
mx = Mix('.')
mx.music('bright', 0, mx.start('follow')); mx.music('warm', mx.start('follow'))          # playful in the park, softer on the way home
mx.chime(mx.at('find', 0.0, 1), 0.12, (1046.5, 1318.5))                                    # each "hello" gets a little two-note beep
mx.chime(mx.at('hello', 0.36) - 0.1, 0.08, (1046.5, 1318.5)); mx.chime(mx.at('hello', 0.58) - 0.1, 0.08, (1046.5, 1318.5))
mx.fall(mx.at('hello', 0.58) + 0.5, 700, 350, 0.35, 0.07)                                  # the confused rock
mx.chime(mx.at('door', 0.0), 0.12, (1046.5, 1318.5))
mx.chime(mx.at('third', 0.45), 0.18)                                                       # the heart
mx.write()
