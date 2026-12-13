  /* ================= film engine: a page that can be stepped one frame at a time =================
     PLAN (shots and their voice lines) and SPECS (the cast) are written into the page by film/build.py.
     Every frame the engine first parks all characters and props out of sight and clears their acting,
     then calls the shot's function, which places what it needs. So a shot never inherits leftovers. */
  const C = {}; for (const k in SPECS) C[k] = buildCharacter(SPECS[k]);          // the cast, by the keys used in episode.json
  const CAPCOL = { narrator: '#ffffff' }; { const fallback = ['#9ff5ff', '#ffd76a', '#dcc8ff', '#ffb37a', '#8fe8d8', '#ffc2e4']; let i = 0; for (const k in SPECS) CAPCOL[k] = SPECS[k].captionColor || fallback[i++ % 6]; }
  const cam = camera, cl = new THREE.Vector3();
  // shotCam([x,y,z, lookX,lookY,lookZ] at the start, the same at the end, progress 0..1, lens angle)
  function shotCam(a, b, k, fov = 40) { k = ease(clamp(k, 0, 1)); cam.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); cl.set(lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k)); cam.lookAt(cl); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  // ready-made framings for a tall 9:16 picture. Captions sit two thirds of the way down, so faces are kept in the upper half.
  function closeUp(rig, k = 0, o = {}) { const h = headPos(rig), s = rig.root.scale.y * rig.J.head.scale.y, d = (o.dist || 3.7) * s, a = rig.root.rotation.y + (o.side ?? 0.12), y = h.y + (o.up || 0.03), ly = h.y - 0.3 * s; rig.S.blink = Math.max(rig.S.blink, 0.4);       // no blinking in a close-up
    shotCam([h.x + Math.sin(a) * d, y, h.z + Math.cos(a) * d, h.x, ly, h.z], [h.x + Math.sin(a) * d * 0.87, y, h.z + Math.cos(a) * d * 0.87, h.x, ly, h.z], k, o.fov || 30); }
  function fullBody(rig, k = 0, o = {}) { const p = rig.root.position, s = rig.root.scale.y, d = (o.dist || 6.2) * (0.35 + s * 0.65), a = o.angle || 0;
    shotCam([p.x + Math.sin(a) * d, rig.baseY + 1.2 * s, p.z + Math.cos(a) * d, p.x, rig.baseY + 0.72 * s, p.z], [p.x + Math.sin(a) * d * 0.9, rig.baseY + 1.2 * s, p.z + Math.cos(a) * d * 0.9, p.x, rig.baseY + 0.72 * s, p.z], k, o.fov || 40); }
  function twoShot(a, b, k = 0, o = {}) { const pa = a.root.position, pb = b.root.position, cx = (pa.x + pb.x) / 2, cz = (pa.z + pb.z) / 2, s = Math.max(a.root.scale.y, b.root.scale.y), d = o.dist || Math.max(4.4, (Math.abs(pa.x - pb.x) + 1.3) / 0.42), y = Math.max(a.baseY, b.baseY);
    shotCam([cx, y + 1.3 * s, cz + d, cx, y + 0.85 * s, cz], [cx, y + 1.3 * s, cz + d * 0.9, cx, y + 0.85 * s, cz], k, o.fov || 44); }
  function wideShot(x, z, k = 0, o = {}) { const d = o.dist || 9, h = o.height || 1.8, ly = o.lookY ?? 1.3; shotCam([x, h, z + d, x, ly, z], [x + (o.drift || 0), h, z + d * (o.push ?? 0.92), x, ly, z], k, o.fov || 46); }

  const capEl = document.getElementById('cap'), fadeEl = document.getElementById('fade');
  function caption(lines, lt) {
    let text = '', who = 'narrator';
    for (const L of lines) { const d = lt - L.at; if (d < 0 || d > L.dur + (L.hold || 0.25)) continue; const words = L.text.split(' '), chunks = []; let cur = [];
      for (const w of words) { cur.push(w); if (cur.length >= 4 || /[.,:?!]$/.test(w)) { chunks.push(cur.join(' ')); cur = []; } } if (cur.length) chunks.push(cur.join(' '));
      const total = chunks.reduce((s, c) => s + c.length + 2, 0); let acc = 0; text = chunks[chunks.length - 1];
      for (const c of chunks) { const span = (c.length + 2) / total * L.dur; if (d < acc + span) { text = c; break; } acc += span; } who = L.who; }
    if (capEl.textContent !== text) capEl.textContent = text; capEl.style.color = CAPCOL[who] || '#ffffff'; capEl.style.visibility = text ? 'visible' : 'hidden';
  }
  const fired = new Set(), once = (key, cond, fn) => { if (cond && !fired.has(key)) { fired.add(key); fn(); } };       // run something one time when a moment is reached
  const film = window.film = { fps: 30, n: 0, lt: 0, cur: null, shots: PLAN.shots, fns: {} };
  let fadeV = 0, fadeCol = '#ffffff'; const fade = (v, col) => { fadeV = clamp(v, 0, 1); if (col) fadeCol = col; };
  const updates = [];                                    // push (dt) => {...} here for things that must move every frame
  const dt = 1 / 30;
  function frameReset() {
    for (const r of cast) { hide(r); r.film = null; r.lookAt = null; r.flat = false; r.mute = false; r.S.anim = 'idle'; r.S.talking = false; r.root.rotation.set(0, 0, 0); r.root.scale.setScalar(r.spec.height); brow(r, 0); }
    for (const p of props) { p.position.set(0, -60, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); p.visible = true; } fadeV = 0;
  }
  function tick(lt, render) {
    const shot = film.cur; frameReset(); film.fns[shot.id](lt, shot);
    for (const L of shot.lines) if (C[L.who] && !C[L.who].mute && lt >= L.at && lt <= L.at + L.dur) C[L.who].S.talking = true;
    clock += dt; scene.updateMatrixWorld();
    for (const r of cast) if (r.baseY > -50) animate(r, dt);
    fxStep(dt); for (const u of updates) u(dt);
    if (render) { caption(shot.lines, lt); fadeEl.style.opacity = fadeV; fadeEl.style.background = fadeCol; renderer.render(scene, cam); }
  }
  film.begin = id => { film.cur = film.shots.find(s => s.id === id); if (!film.fns[id]) throw new Error('no shot function for "' + id + '"'); film.lt = 0; film.n = 0; fired.clear(); fxClear(); for (const r of cast) { r.S.act = null; r.lift = 0; }
    for (let i = 0; i < 34; i++) tick(0, false); fired.clear(); fxClear(); for (const r of cast) r.S.act = null; tick(0, true); return film.cur.dur; };       // 34 quiet frames let every pose settle before the first one that counts
  film.step = () => { film.lt += dt; film.n++; tick(film.lt, true); return film.lt >= film.cur.dur - 1e-6; };
  film.seek = (id, t) => { film.begin(id); while (film.lt < t - 1e-6) { film.lt += dt; film.n++; tick(film.lt, false); } tick(film.lt, true); };
  // timing helpers: shots are written against the voice, never against fixed seconds
  const S_ = id => film.shots.find(s => s.id === id);
  const line = (id, i = 0) => S_(id).lines[i];
  const cut = (id, f, i = 0) => line(id, i).at + line(id, i).dur * f;            // the moment a fraction f of the way through line i of a shot
  const prog = (lt, t0, d = 0.5) => ease(clamp((lt - t0) / d, 0, 1));            // 0 before t0, easing to 1 over d seconds
  const facing = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
  // walk or run a character from one spot to another as k goes 0..1; it turns to face the way it is going and stands still at the end
  function travel(rig, from, to, k, run = false) { k = clamp(k, 0, 1); const x = lerp(from[0], to[0], k), z = lerp(from[1], to[1], k); put(rig, x, from[2] || 0, z, facing(from[0], from[1], to[0], to[1])); if (k > 0 && k < 1) rig.S.anim = run ? 'run' : 'walk'; }
