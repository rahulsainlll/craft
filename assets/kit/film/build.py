#!/usr/bin/env python3
"""Assemble one episode into a single page that can be stepped frame by frame.

  python3 film/build.py episodes/my-episode

Reads episode.json, voice/lines.json (from say.py), timeline.json and shots.js; writes plan.json and film.html.
The voice drives the clock: lines sit back to back and a shot lasts exactly as long as its lines.
timeline.json is [[shot id, [line ids], extra hold in seconds], ...]. A hold over 1 s keeps the last caption up (the ending).
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import _env
ep = os.path.abspath(sys.argv[1]); E = json.load(open(os.path.join(ep, 'episode.json')))
specs = {k: _env.spec(os.path.join(ep, p)) for k, p in E.get('cast', {}).items()}
lines = {l['id']: l for l in json.load(open(os.path.join(ep, 'voice/lines.json')))}
LEAD, GAP, TAIL = 0.1, E.get('gap', 0.2), 0.1; shots = []
for sid, ls, hold in json.load(open(os.path.join(ep, 'timeline.json'))):
    at = LEAD; out = []
    for l in ls:
        L = lines[l]; e = {'id': l, 'at': round(at, 3), 'dur': L['dur'], 'text': L['text'], 'who': L['who']}
        if hold > 1 and l == ls[-1]: e['hold'] = hold + 0.5
        out.append(e); at += L['dur'] + GAP
    shots.append({'id': sid, 'dur': math.ceil((at - GAP + TAIL + hold) * 30) / 30, 'lines': out})
used = [l for s in shots for l in s['lines']]; missing = set(lines) - {l['id'] for l in used}
if missing: print('warning: lines not placed in timeline.json:', sorted(missing))
plan = {'title': E.get('title', os.path.basename(ep)), 'shots': shots}; json.dump(plan, open(os.path.join(ep, 'plan.json'), 'w'), indent=1)
CSS = '''
#cap{position:fixed;left:6%;right:6%;top:66%;text-align:center;font:900 8vw/1.12 "Arial Black","DejaVu Sans","Liberation Sans",system-ui,sans-serif;color:#fff;letter-spacing:-.01em;
  text-shadow:-.045em -.045em 0 #16121a,.045em -.045em 0 #16121a,-.045em .045em 0 #16121a,.045em .045em 0 #16121a,0 .06em 0 #16121a,0 -.06em 0 #16121a,.06em 0 0 #16121a,-.06em 0 0 #16121a,0 .1em .18em rgba(0,0,0,.45)}
#fade{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none}
'''
js = ('  const PLAN = ' + json.dumps(plan).replace('<', '\\u003c') + ';\n  const SPECS = ' + json.dumps(specs).replace('<', '\\u003c') + ';\n'
      + _env.lib('core', 'character', 'sets', 'engine') + open(os.path.join(ep, 'shots.js')).read()
      + "\n  for (const s of film.shots) if (!film.fns[s.id]) console.warn('no shot function for', s.id);\n  document.body.dataset.ready = '1';\n")
open(os.path.join(ep, 'film.html'), 'w').write(_env.page(plan['title'], js, CSS, '<div id="cap"></div><div id="fade"></div>'))
t = 0
for s in shots: print(f"{s['id']:10s} {t:6.2f}  dur {s['dur']:.2f}  " + ' '.join(f"{l['id']}@{l['at']}" for l in s['lines'])); t += s['dur']
print('total', round(t, 2), 's')
