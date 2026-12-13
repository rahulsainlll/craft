#!/usr/bin/env python3
"""Make a page where you can walk a character around: python3 tools/play.py characters/pip.json  ->  characters/pip.play.html
Arrow keys or WASD to walk, Shift to run, Space to jump, 1 wave, 2 cheer, 3 dance, 4 power, 5 spin. On a phone, use the buttons.
The page is one self-contained file (three.js comes from a CDN), so it can be opened, shared or published as it is."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import _env
path = os.path.abspath(sys.argv[1]); sp = _env.spec(path); out = os.path.splitext(path)[0] + '.play.html'
place = sys.argv[2] if len(sys.argv) > 2 else 'park'
CSS = '''
#hud{position:fixed;left:0;right:0;bottom:0;padding:12px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none;user-select:none;-webkit-user-select:none}
#hud button{pointer-events:auto;font:700 15px system-ui,sans-serif;color:#fff;background:rgba(22,18,26,.62);border:2px solid rgba(255,255,255,.55);border-radius:14px;min-width:54px;height:54px;margin:3px;touch-action:none}
#hud button:active{background:rgba(255,255,255,.35)}
#pad{display:grid;grid-template-columns:repeat(3,60px);grid-template-rows:repeat(2,60px)}
#acts{display:flex;flex-wrap:wrap;justify-content:flex-end;max-width:250px}
#name{position:fixed;left:16px;top:12px;font:900 22px system-ui,sans-serif;color:#fff;text-shadow:0 2px 0 #16121a,0 0 8px rgba(0,0,0,.4)}
#tip{position:fixed;right:16px;top:14px;font:600 13px system-ui,sans-serif;color:#fff;text-shadow:0 1px 0 #16121a;opacity:.9;text-align:right}
'''
HTML = '''<div id="name"></div><div id="tip">Arrows or WASD: move · Shift: run · Space: jump · 1-5: moves</div>
<div id="hud"><div id="pad"><span></span><button data-k="up">▲</button><span></span><button data-k="left">◀</button><button data-k="down">▼</button><button data-k="right">▶</button></div>
<div id="acts"><button data-a="wave">Wave</button><button data-a="cheer">Cheer</button><button data-a="dance">Dance</button><button data-a="power">Power</button><button data-a="spin">Spin</button><button data-k="run">Run</button><button data-a="jump">Jump</button></div></div>'''
JS = _env.lib('core', 'character', 'sets') + '''
  const me = buildCharacter(''' + json.dumps(sp) + '''); document.getElementById('name').textContent = me.name; useSet(''' + json.dumps(place) + '''); put(me, 0, 0, 1.2, 0);
  const keys = {}, K = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ShiftLeft: 'run', ShiftRight: 'run' };
  let hold = null, holdT = 0;
  const doAct = a => { if (a === 'cheer' || a === 'dance') { hold = a; holdT = 2.4; } else { hold = null; act(me, a); if (a === 'power') sparkle(me, 50, 2.1); } };
  addEventListener('keydown', e => { if (K[e.code]) { keys[K[e.code]] = true; e.preventDefault(); } if (e.code === 'Space') { doAct('jump'); e.preventDefault(); } const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code); if (n >= 0) doAct(['wave', 'cheer', 'dance', 'power', 'spin'][n]); });
  addEventListener('keyup', e => { if (K[e.code]) keys[K[e.code]] = false; });
  for (const b of document.querySelectorAll('#hud button')) { const k = b.dataset.k, a = b.dataset.a; b.addEventListener('pointerdown', e => { e.preventDefault(); if (k) keys[k] = true; if (a) doAct(a); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (k) keys[k] = false; }); }
  const camP = new THREE.Vector3(0, 2.2, 7.5), look = new THREE.Vector3(0, 1, 1.2); let last = 0, auto = new URLSearchParams(location.search).get('demo');
  function frame(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms; clock += dt;
    if (auto) { const t = clock % 12; keys.right = t < 2.5; keys.run = t > 1.2 && t < 2.5; keys.left = t > 6 && t < 8.5; if (Math.abs(t - 3.2) < dt) doAct('jump'); if (Math.abs(t - 4.6) < dt) doAct('wave'); if (Math.abs(t - 9) < dt) doAct('power'); if (Math.abs(t - 10.4) < dt) doAct('cheer'); }
    const dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), dz = (keys.down ? 1 : 0) - (keys.up ? 1 : 0), moving = dx || dz, sp = (keys.run ? 5.2 : 2.3) * me.root.scale.y;
    if (moving) { hold = null; const a = Math.atan2(dx, dz); let d = a - me.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); me.root.rotation.y += d * Math.min(1, dt * 12); const l = Math.hypot(dx, dz); me.root.position.x = clamp(me.root.position.x + dx / l * sp * dt, -16, 16); me.root.position.z = clamp(me.root.position.z + dz / l * sp * dt, -2.4, 7); }
    if (hold) { holdT -= dt; if (holdT <= 0) hold = null; }
    me.S.anim = moving ? (keys.run ? 'run' : 'walk') : hold || 'idle'; scene.updateMatrixWorld(); animate(me, dt); fxStep(dt);
    const p = me.root.position, h = me.root.scale.y, wide = camera.aspect > 1; look.lerp(new THREE.Vector3(p.x, 1.05 * h, p.z), Math.min(1, dt * 5)); camP.lerp(new THREE.Vector3(p.x, 1.5 * h + 0.6, p.z + (wide ? 5.2 : 7.4) * (0.6 + h * 0.4)), Math.min(1, dt * 3));
    camera.position.copy(camP); camera.lookAt(look); sky('day', [p.x, 0, p.z], 12); renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  window.demoAt = t => { auto = true; for (let i = 0; i < t * 30; i++) frame((last || 0) + 1000 / 30); };
  requestAnimationFrame(frame); document.body.dataset.ready = '1';
'''
open(out, 'w').write(_env.page(sp['name'] + ' · playground', JS, CSS, HTML)); print('wrote', out)
