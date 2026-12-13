#!/usr/bin/env python3
"""See the ready-made places and skies: python3 tools/places.py [characters/pip.json]  ->  places.jpg
Each place is shown in a tall frame with one character standing at its usual acting spot, for scale."""
import sys, os, json, asyncio, subprocess, tempfile
KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, KIT); import _env
from playwright.async_api import async_playwright
sp = _env.spec(sys.argv[1] if len(sys.argv) > 1 else os.path.join(KIT, 'characters/pip.json'))
VIEWS = [['town', 'day', 0, 2.5], ['town', 'sunset', 0, 2.5], ['room', 'day', 0.2, 0.4], ['room', 'night', 0.2, 0.4], ['park', 'day', 0, 0.3], ['park', 'dawn', 0, 0.3], ['clouds', 'day', 0, 1], ['clouds', 'night', 0, 1], ['empty', 'storm', 0, 0]]
JS = _env.lib('core', 'character', 'sets') + '''
  const me = buildCharacter(''' + json.dumps(sp) + '''), V = ''' + json.dumps(VIEWS) + ''';
  window.show = i => { const [set, s, x, z] = V[i]; useSet(set); sky(s, [x, 0, z], 14); put(me, x, 0, z, 0.3); clock = 5; for (let k = 0; k < 30; k++) { clock += 1 / 30; scene.updateMatrixWorld(); animate(me, 1 / 30); }
    camera.fov = 46; camera.updateProjectionMatrix(); camera.position.set(x, 1.8, z + (set === 'room' ? 6.5 : 9)); camera.lookAt(x, 1.3, z); renderer.render(scene, camera); };
  window.show(0); document.body.dataset.ready = '1';
'''
async def main():
    with tempfile.TemporaryDirectory() as tmp:
        open(tmp + '/p.html', 'w').write(_env.page('places', JS))
        async with async_playwright() as p:
            b, pg, errs = await _env.open_page(p, tmp + '/p.html', 360, 640)
            for i in range(len(VIEWS)): await pg.evaluate(f'show({i})'); await pg.screenshot(path=f'{tmp}/v{i}.jpg', type='jpeg', quality=88)
            await b.close(); print('errors:', errs[:5])
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/v%d.jpg', '-frames:v', '1', '-vf', f'scale=300:-1,tile={len(VIEWS)}x1', '-q:v', '3', 'places.jpg'], check=True)
    print('wrote places.jpg:', ' | '.join(f'{a} {b}' for a, b, *_ in VIEWS))
asyncio.run(main())
