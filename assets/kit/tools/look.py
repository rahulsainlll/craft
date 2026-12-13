#!/usr/bin/env python3
"""Look at a character before using it: python3 tools/look.py characters/pip.json  ->  characters/pip.sheet.jpg
Eight views in one picture: front, three-quarter, side, back, walking, running, jumping, cheering."""
import sys, os, json, asyncio, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import _env
from playwright.async_api import async_playwright
path = os.path.abspath(sys.argv[1]); sp = _env.spec(path); out = os.path.splitext(path)[0] + '.sheet.jpg'
JS = _env.lib('core', 'character', 'sets') + '''
  const me = buildCharacter(''' + json.dumps(sp) + '''); useSet('empty'); sky('day', [0, 0, 0], 6); ground.material.color.set('#cfe6c8');
  const VIEWS = { front: [0, 'idle'], quarter: [0.7, 'idle'], side: [Math.PI / 2, 'walk'], back: [Math.PI, 'idle'], walk: [0.5, 'walk'], run: [-0.6, 'run'], jump: [0.3, 'jump'], cheer: [0, 'cheer'] };
  window.show = name => { const [rot, anim] = VIEWS[name], h = me.root.scale.y; put(me, 0, 0, 0, rot); me.S.anim = anim === 'jump' ? 'idle' : anim; me.S.act = null; clock = 10;
    if (anim === 'jump') act(me, 'jump'); const n = anim === 'jump' ? 15 : anim === 'idle' ? 40 : 46; for (let i = 0; i < n; i++) { clock += 1 / 30; scene.updateMatrixWorld(); animate(me, 1 / 30); } me.S.blink = 1; for (const ey of me.eyes) ey.e.scale.y = 1;
    camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(0, 1.25 * h, 6.4 * h + 0.6); camera.lookAt(0, (anim === 'jump' ? 1.45 : 1.05) * h, 0); renderer.render(scene, camera); };
  window.show('front'); document.body.dataset.ready = '1';
'''
async def main():
    with tempfile.TemporaryDirectory() as tmp:
        page = os.path.join(tmp, 'look.html'); open(page, 'w').write(_env.page('look', JS))
        async with async_playwright() as p:
            b, pg, errs = await _env.open_page(p, page, 360, 480, 1.5)
            for i, v in enumerate(['front', 'quarter', 'side', 'back', 'walk', 'run', 'jump', 'cheer']):
                await pg.evaluate(f"show('{v}')"); await pg.screenshot(path=f'{tmp}/v{i}.jpg', type='jpeg', quality=90)
            await b.close(); print('errors:', errs[:5])
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/v%d.jpg', '-frames:v', '1', '-vf', 'tile=4x2', '-q:v', '3', out], check=True)
    print('wrote', out)
asyncio.run(main())
