#!/usr/bin/env python3
"""Check framing before the full render.
  python3 film/stills.py episodes/my-episode                         # two frames from every shot
  python3 film/stills.py episodes/my-episode '[["door",0.4],["door",2.1]]'   # chosen moments: [shot id, seconds into the shot]
Writes st_00.jpg ... and sheet.jpg (all of them side by side, up to 8 a row) into the episode folder. Look at the sheet."""
import sys, asyncio, json, os, subprocess, glob
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import _env
from playwright.async_api import async_playwright
async def main():
    ep = os.path.abspath(sys.argv[1]); plan = json.load(open(ep + '/plan.json'))
    wants = json.loads(sys.argv[2]) if len(sys.argv) > 2 else [[s['id'], round(s['dur'] * f, 2)] for s in plan['shots'] for f in (0.25, 0.8)]
    for f in glob.glob(ep + '/st_*.jpg'): os.remove(f)
    async with async_playwright() as p:
        b, pg, errs = await _env.open_page(p, ep + '/film.html', 360, 640)
        for i, (s, t) in enumerate(wants):
            await pg.evaluate(f"film.seek('{s}', {t})"); await pg.screenshot(path=f'{ep}/st_{i:02d}.jpg', type='jpeg', quality=85)
        print('page errors:', errs[:6]); await b.close()
    cols = min(8, len(wants)); rows = -(-len(wants) // cols)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '1', '-i', f'{ep}/st_%02d.jpg', '-frames:v', '1', '-vf', f'scale=300:534,tile={cols}x{rows}', f'{ep}/sheet.jpg'])
    print('wrote', ep + '/sheet.jpg', 'with', len(wants), 'frames:', ' '.join(f'{s}@{t}' for s, t in wants))
asyncio.run(main())
