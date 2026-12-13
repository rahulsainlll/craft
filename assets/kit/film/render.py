#!/usr/bin/env python3
"""Render a whole episode: every shot (two at a time), the sound mix, then one MP4.
  python3 film/render.py episodes/my-episode            # all shots
  python3 film/render.py episodes/my-episode door,sky   # only these shots again, then re-join everything
Writes out/<title>.mp4 and out/final_sheet.jpg. Look at the sheet before sending the film to anyone."""
import sys, os, json, subprocess, re
F = os.path.dirname(os.path.abspath(__file__)); ep = os.path.abspath(sys.argv[1]); plan = json.load(open(ep + '/plan.json'))
allshots = [s['id'] for s in plan['shots']]; todo = sys.argv[2].split(',') if len(sys.argv) > 2 else allshots
dur = {s['id']: s['dur'] for s in plan['shots']}; a, b = [], []
for s in sorted(todo, key=lambda s: -dur[s]): (a if sum(dur[x] for x in a) <= sum(dur[x] for x in b) else b).append(s)
procs = [subprocess.Popen([sys.executable, F + '/capture.py', ep, ','.join(g)]) for g in (a, b) if g]
if any(p.wait() for p in procs): sys.exit('a capture failed')
missing = [s for s in allshots if not os.path.exists(f'{ep}/out/{s}.mp4')]
if missing: sys.exit('shots not rendered yet: ' + ', '.join(missing))
mix = ep + '/mix.py' if os.path.exists(ep + '/mix.py') else F + '/default_mix.py'
subprocess.run([sys.executable, mix, ep], check=True, cwd=ep)
out = ep + '/out'; name = re.sub(r'[^\w .-]', '', plan['title']).strip() or 'film'
open(out + '/list.txt', 'w').write(''.join(f"file '{s}.mp4'\n" for s in allshots))
run = lambda *c: subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *c], check=True)
run('-f', 'concat', '-safe', '0', '-i', out + '/list.txt', '-c', 'copy', out + '/silent.mp4')
run('-i', out + '/silent.mp4', '-i', out + '/audio.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', out + '/film.part.mp4')
os.replace(out + '/film.part.mp4', f'{out}/{name}.mp4'); total = sum(dur.values())
run('-i', f'{out}/{name}.mp4', '-vf', f'fps=16/{total:.2f},scale=270:480,tile=8x2', '-frames:v', '1', out + '/final_sheet.jpg')
print(f'wrote {out}/{name}.mp4 ({total:.1f} s) and {out}/final_sheet.jpg')
