"""Shared by the kit's scripts: finds three.js, wraps kit code into one self-contained page, and holds the browser flags."""
import os, json
HERE = os.path.dirname(os.path.abspath(__file__))
GL = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
def three():
    for p in (os.environ.get('THREE_MODULE'), os.path.join(HERE, 'node_modules/three/build/three.module.min.js')):
        if p and os.path.exists(p): return open(p).read()
    raise SystemExit('three.js not found. Run "npm i three@0.160.0" inside the kit folder, or set THREE_MODULE to three.module.min.js')
def lib(*names):
    return ''.join(open(os.path.join(HERE, 'lib', n + '.js')).read() + '\n' for n in names)
def spec(path):
    s = json.load(open(path)); s.setdefault('name', os.path.splitext(os.path.basename(path))[0]); return s
def page(title, js, css='', html=''):
    """One HTML file: a full-window canvas, three.js from the CDN (headless tools swap in the local copy), then js."""
    return '''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>''' + title + '''</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#101018;font-family:system-ui,sans-serif}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block}
''' + css + '''
</style></head><body>
<canvas id="stage"></canvas>''' + html + '''
<script type="module">
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
const cv = document.getElementById('stage');
let renderer = null; try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="color:#fff;padding:2em">This page needs WebGL.</p>'); }
if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(window.innerWidth, window.innerHeight, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 600);
  addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight, false); camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); });
''' + js + '''
}
</script></body></html>
'''
async def open_page(p, path, w, h, scale=1):
    """Playwright: open a built page with the local three.js and wait until it says it is ready."""
    b = await p.chromium.launch(args=GL); pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); LIB = three()
    async def route(r): await r.fulfill(body=LIB, content_type='text/javascript', headers={'access-control-allow-origin': '*'})
    await pg.route('**/three.module.min.js', route); await pg.goto('file://' + os.path.abspath(path))
    try: await pg.wait_for_selector('body[data-ready="1"]', timeout=40000)
    except Exception: raise SystemExit('page did not start: ' + ' | '.join(errs[:5]))
    return b, pg, errs
