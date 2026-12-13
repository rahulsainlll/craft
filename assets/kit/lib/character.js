  /* ================= characters: one jointed cartoon body, built from a spec =================
     buildCharacter(spec) returns a rig. Faces +Z, its left is +X. An arm swings forward with negative rotation.x,
     the left arm lifts sideways with positive rotation.z (the right arm with negative).
     Every look option is listed in references/character.md. */
  const JOINTS = ['spine', 'head', 'shL', 'shR', 'elL', 'elR', 'hipL', 'hipR', 'knL', 'knR', 'ftL', 'ftR'];
  const BUILDS = { slim: { W: 0.88, D: 0.88, arm: 0.92 }, average: { W: 1, D: 1, arm: 1 }, round: { W: 1.24, D: 1.3, arm: 1.08 }, strong: { W: 1.26, D: 1.08, arm: 1.25 } };
  const KIND_DEFAULTS = {
    human: {},
    animal: { muzzle: true, ears: 'cat', tail: 'cat', hair: { style: 'bald' } },
    robot: { skin: '#c9d3e0', hair: { style: 'bald' }, ears: 'none', antenna: true, eye: '#35e0ff' }
  };
  function normSpec(s) {
    const k = KIND_DEFAULTS[s.kind || 'human'] || {}, o = Object.assign({ kind: 'human', height: 1, headSize: 1, build: 'average', skin: '#f0c39a', eye: '#5a3a22', ears: 'human', tail: 'none', glow: '#9ff5ff' }, k, s);
    const obj = (v, d) => Object.assign({}, d, typeof v === 'string' ? { style: v } : v || {});
    o.hair = obj(s.hair || k.hair, { style: 'short', color: '#3a2a22' }); o.top = obj(s.top, { style: 'tee', color: '#f2b134' }); o.bottom = obj(s.bottom, { style: 'trousers', color: '#3f6fb0' });
    o.shoes = obj(s.shoes, { style: 'sneakers', color: '#e2574c' }); o.face = Object.assign({ blush: true }, s.face); o.extras = s.extras || []; o.held = obj(s.held, { style: 'none' }); o.hat = obj(s.hat, { style: 'none', color: '#262932' });
    return o;
  }
  const newState = () => ({ anim: 'idle', act: null, actT: 0, talking: false, blink: 1.5, flare: 0.05, mood: 0 });
  const ACT = { jump: 0.95, wave: 1.5, spin: 0.8, nod: 0.9, shake: 1.0, power: 1.2 };
  const cast = [];                                   // every character built on this page

  function buildCharacter(spec) {
    const o = normSpec(spec), B = BUILDS[o.build] || BUILDS.average, W = B.W, D = B.D, robot = o.kind === 'robot';
    const c = { skin: o.skin, hair: o.hair.color, top: o.top.color, acc: o.top.accent || shade(o.top.color, -0.25), bottom: o.bottom.color, shoe: o.shoes.color };
    const top = o.top.style, long = !['tee', 'vest'].includes(top) && !(top === 'dress' && o.top.sleeves !== 'long'), bare = top === 'vest';
    const gown = top === 'dress' || top === 'robe', legsLong = !gown && o.bottom.style === 'trousers', legCol = gown ? (top === 'robe' ? c.top : c.skin) : c.bottom;
    const root = grp(scene), hips = grp(root, 0, 0.8, 0), J = { root, hips }, chains = []; root.scale.setScalar(o.height);
    const glowM = flat(o.glow);

    // ---- hips and legs
    add(hips, ball(0.19, W, 0.78, 0.9 * D), gown ? c.top : c.bottom);
    for (const s of [1, -1]) {
      const hip = grp(hips, s * 0.105 * W, -0.02, 0); add(hip, cap(0.09, legsLong ? 0.2 : 0.1), legCol, 0, 0.02, 0); if (!legsLong) add(hip, cap(0.07, 0.1), top === 'robe' ? c.top : c.skin, 0, -0.13, 0);
      const knee = grp(hip, 0, -0.34, 0), boots = o.shoes.style === 'boots'; add(knee, cap(0.068, 0.13), legsLong || top === 'robe' ? legCol : c.skin, 0, 0.03, 0);
      if (boots) add(knee, new THREE.CylinderGeometry(0.082, 0.078, 0.2, 12), c.shoe, 0, -0.2, 0); else add(knee, new THREE.CylinderGeometry(0.076, 0.072, 0.09, 12), robot ? shade(c.skin, -0.3) : M.white, 0, -0.25, 0, false);
      const foot = grp(knee, 0, -0.32, 0); add(foot, new THREE.CapsuleGeometry(0.086, 0.13, 6, 12).rotateX(Math.PI / 2), c.shoe, 0, -0.035, 0.055);
      J[s > 0 ? 'hipL' : 'hipR'] = hip; J[s > 0 ? 'knL' : 'knR'] = knee; J[s > 0 ? 'ftL' : 'ftR'] = foot;
    }
    if (!gown && o.bottom.style === 'skirt') add(hips, new THREE.CylinderGeometry(0.2 * W, 0.32 * W, 0.24, 18).translate(0, -0.1, 0), c.bottom).scale.z = D;
    if (top === 'dress') add(hips, new THREE.CylinderGeometry(0.2 * W, 0.38 * W, 0.44, 20).translate(0, -0.17, 0), c.top).scale.z = D;
    if (top === 'robe') add(hips, new THREE.CylinderGeometry(0.2 * W, 0.34 * W, 0.74, 20).translate(0, -0.32, 0), c.top).scale.z = D;

    // ---- torso
    const spine = J.spine = grp(hips, 0, 0.06, 0);
    add(spine, new THREE.CylinderGeometry(0.2 * W, 0.19 * W, 0.42, 18).translate(0, 0.21, 0), c.top).scale.z = D;
    if (o.build === 'round') add(spine, ball(0.2 * W, 1, 0.8, D), c.top, 0, 0.14, 0.04);
    const front = 0.2 * W * D;
    if (top === 'hoodie') { add(spine, ball(0.17, 1.1, 0.7, 0.75), c.top, 0, 0.44, -0.15 * D); box(spine, 0.2, 0.1, 0.03, c.acc, 0, 0.1, front - 0.005); for (const s of [1, -1]) box(spine, 0.012, 0.12, 0.012, M.white, s * 0.05, 0.33, front, false); }
    if (top === 'jacket' || top === 'coat') { box(spine, 0.11 * W, 0.4, 0.02, o.top.shirt || '#f7f0e1', 0, 0.21, front - 0.008, false); for (const s of [1, -1]) { const l = box(spine, 0.07, 0.15, 0.02, c.acc, s * 0.075 * W, 0.36, front, false); l.rotation.z = s * 0.35; } }
    if (top === 'coat') { const t = add(hips, new THREE.CylinderGeometry(0.21 * W, 0.3 * W, 0.5, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6).translate(0, -0.2, 0), T(c.top, { side: THREE.DoubleSide })); t.scale.z = D; }
    if (top === 'armor') { add(spine, ball(0.19 * W, 1, 0.9, 0.55), c.acc, 0, 0.26, front - 0.07); }
    if (top === 'vest') box(spine, 0.1 * W, 0.4, 0.02, o.top.shirt || '#f7f0e1', 0, 0.21, front - 0.008, false);
    if (top === 'robe' || o.extras.includes('belt')) { add(spine, new THREE.CylinderGeometry(0.205 * W, 0.205 * W, 0.06, 18), c.acc, 0, 0.03, 0).scale.z = D; box(spine, 0.07, 0.07, 0.02, '#edbd4c', 0, 0.03, front + 0.006); }
    if (o.top.emblem && o.top.emblem !== 'none') { add(spine, emblemGeo(o.top.emblem), flat(o.top.emblemColor || '#ffffff', { side: THREE.DoubleSide }), 0, 0.27, front + 0.004, false); }
    if (robot) { box(spine, 0.2 * W, 0.14, 0.02, shade(c.top, -0.35), 0, 0.25, front - 0.004, false); for (let i = 0; i < 3; i++) add(spine, new THREE.CircleGeometry(0.02, 12), i === 1 ? glowM : M.white, -0.06 + i * 0.06, 0.25, front + 0.008, false); }

    // ---- arms
    const ar = B.arm;
    for (const s of [1, -1]) {
      const sh = grp(spine, s * 0.255 * W, 0.385, 0); add(sh, cap(0.075 * ar, 0.15), bare ? c.skin : c.top, 0, 0.03, 0);
      if (top === 'armor') add(sh, ball(0.12 * ar, 1, 0.8, 1), c.acc, s * 0.02, 0.02, 0);
      const el = grp(sh, 0, -0.26, 0); add(el, cap(0.068 * ar, 0.12), long ? c.top : c.skin, 0, 0.03, 0);
      if (robot) add(el, new THREE.TorusGeometry(0.07 * ar, 0.016, 6, 14).rotateX(Math.PI / 2), shade(c.skin, -0.3), 0, 0, 0, false);
      const hand = grp(el, 0, -0.27, 0); add(hand, ball(0.066 * ar, 1, 1.1, 0.9), c.skin); add(hand, ball(0.028 * ar), c.skin, s * -0.048, 0, 0.04);
      J[s > 0 ? 'shL' : 'shR'] = sh; J[s > 0 ? 'elL' : 'elR'] = el; J[s > 0 ? 'hdL' : 'hdR'] = hand;
    }

    // ---- head
    add(spine, new THREE.CylinderGeometry(0.058, 0.066, 0.1, 12), robot ? shade(c.skin, -0.3) : c.skin, 0, 0.47, 0);
    const head = J.head = grp(spine, 0, 0.5, 0), HY = 0.28; head.scale.setScalar(o.headSize);
    if (robot) { const hb = add(head, new THREE.BoxGeometry(0.6, 0.52, 0.52), c.skin, 0, HY, 0); box(head, 0.5, 0.26, 0.02, '#1c2330', 0, HY + 0.02, 0.262, false); for (const s of [1, -1]) tube(head, 0.05, 0.05, 0.05, shade(c.skin, -0.3), s * 0.325, HY - 0.03, 0, true, 12).rotation.z = Math.PI / 2; }
    else { add(head, ball(0.33, 1, 0.95, 0.95), c.skin, 0, HY, 0); }
    buildEars(head, o, c, HY, chains); if (!robot) buildHair(head, o, c, HY, chains);
    if (o.muzzle) { add(head, ball(0.15, 1.15, 0.8, 0.8), o.muzzleColor || shade(c.skin, 0.55), 0, HY - 0.1, 0.23); }
    const eyes = [], iris = flat(o.eye), EZ = robot ? 0.275 : 0.283;
    for (const s of [1, -1]) {
      const e = grp(head, s * 0.125, HY + (robot ? 0.03 : 0), EZ); e.rotation.y = robot ? 0 : s * 0.33;
      if (robot) { add(e, new THREE.CircleGeometry(0.07, 20), iris, 0, 0, 0, false); add(e, new THREE.CircleGeometry(0.03, 16), M.white, 0.02, 0.025, 0.002, false); }
      else { add(e, ball(0.07, 1, 1.22, 0.3), M.white, 0, 0, 0, false); add(e, ball(0.052, 1, 1.25, 0.3), iris, s * -0.008, -0.006, 0.012, false); add(e, ball(0.03, 1, 1.25, 0.3), M.dark, s * -0.008, -0.012, 0.02, false); add(e, ball(0.016), M.white, 0.02, 0.035, 0.026, false); }
      let brow = null; if (!robot) { brow = add(head, new THREE.BoxGeometry(0.12, o.face.brows === 'thick' ? 0.042 : 0.026, 0.02), c.hair, s * 0.125, HY + 0.15, 0.29, false); brow.rotation.set(0, s * 0.33, 0); brow.userData = { z0: 0, s }; }
      if (o.face.lashes && !robot) { const l = add(e, new THREE.BoxGeometry(0.045, 0.013, 0.01), M.dark, s * 0.078, 0.045, 0.008, false); l.rotation.z = s * 0.5; }
      eyes.push({ e, brow });
    }
    const MZ = o.muzzle ? 0.36 : robot ? 0.266 : 0.3;
    if (!robot) add(head, ball(o.muzzle ? 0.034 : 0.018, o.muzzle ? 1.3 : 1, 1, 1), o.muzzle ? M.dark : shade(c.skin, -0.12), 0, HY - (o.muzzle ? 0.04 : 0.07), o.muzzle ? 0.345 : 0.315, false);
    const smile = add(head, new THREE.TorusGeometry(robot ? 0.07 : 0.055, 0.012, 6, 14, Math.PI), robot ? iris : M.dark, 0, HY - (robot ? 0.06 : 0.115), MZ, false); smile.rotation.z = Math.PI;
    const shout = add(head, ball(0.055, 1, 0.95, 0.25), robot ? iris : M.mouth, 0, HY - (robot ? 0.09 : 0.15), MZ, false); shout.visible = false;
    if (o.face.blush && !robot) for (const s of [1, -1]) { const b = add(head, new THREE.CircleGeometry(0.042, 16), M.blush, s * 0.215, HY - 0.085, 0.235, false); b.rotation.y = s * 0.75; }
    if (o.face.freckles) for (const s of [1, -1]) for (let i = 0; i < 3; i++) add(head, new THREE.CircleGeometry(0.008, 8), shade(c.skin, -0.3), s * (0.17 + i * 0.028), HY - 0.05 - (i % 2) * 0.02, 0.268 - i * 0.012, false).rotation.y = s * 0.6;
    if (o.face.glasses) { for (const s of [1, -1]) { const g = add(head, new THREE.TorusGeometry(0.085, 0.012, 6, 20), M.dark, s * 0.125, HY, 0.3, false); g.rotation.y = s * 0.33; } box(head, 0.08, 0.014, 0.014, M.dark, 0, HY + 0.01, 0.325, false); }
    if (o.face.beard) add(head, ball(0.2, 1, 0.7, 0.6), c.hair, 0, HY - 0.2, 0.17);
    if (o.face.moustache) for (const s of [1, -1]) add(head, ball(0.06, 1.5, 0.5, 0.5), c.hair, s * 0.06, HY - 0.1, 0.31).rotation.z = s * -0.3;
    if (o.antenna) { const a = grp(head, 0, HY + (robot ? 0.26 : 0.32), 0); tube(a, 0.012, 0.012, 0.18, shade(c.skin, -0.3), 0, 0, 0, false, 8); add(a, ball(0.045), glowM, 0, 0.2, 0, false); glowAt(a, 0.2, o.glow, 0.3, 0.3, 0.6); chains.push({ kind: 'antenna', parts: [a] }); }
    const hat = buildHat(head, o, HY, robot);

    // ---- tail, cape, scarf, pack, wings, held things, custom parts
    buildTail(hips, o, c, chains);
    for (const ex of o.extras) {
      const [name, col] = ex.split(':');
      if (name === 'cape') { const parts = []; let p = grp(spine, 0, 0.43, -0.19 * D); for (let i = 0; i < 4; i++) { const w = 0.46 + i * 0.07; add(p, new THREE.BoxGeometry(w * W, 0.24, 0.02).translate(0, -0.12, 0), T(col || '#c8323c', { side: THREE.DoubleSide })); parts.push(p); p = grp(p, 0, -0.23, 0); } chains.push({ kind: 'cape', parts }); add(spine, new THREE.CylinderGeometry(0.1, 0.13, 0.05, 14), col || '#c8323c', 0, 0.44, 0); }
      if (name === 'scarf') { add(spine, new THREE.TorusGeometry(0.1, 0.045, 8, 18).rotateX(Math.PI / 2), col || '#e2574c', 0, 0.46, 0); const parts = []; let p = grp(spine, 0.08, 0.45, -0.1); for (let i = 0; i < 3; i++) { add(p, new THREE.BoxGeometry(0.09, 0.02, 0.16).translate(0, 0, -0.08), col || '#e2574c'); parts.push(p); p = grp(p, 0, 0, -0.15); } chains.push({ kind: 'scarf', parts }); }
      if (name === 'backpack') { box(spine, 0.3 * W, 0.34, 0.14, col || '#5b8fe0', 0, 0.24, -front - 0.07); box(spine, 0.2 * W, 0.1, 0.03, shade(col || '#5b8fe0', -0.25), 0, 0.16, -front - 0.145, false); }
      if (name === 'wings') { const parts = []; for (const s of [1, -1]) { const w = grp(spine, s * 0.06, 0.34, -front - 0.01); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.35, 0.35, 0.5, 0.12); sh.quadraticCurveTo(0.36, 0.02, 0.4, -0.16); sh.quadraticCurveTo(0.18, -0.12, 0, 0); const m = add(w, new THREE.ShapeGeometry(sh), T(col || '#ffffff', { side: THREE.DoubleSide }), 0, 0, 0, false); m.scale.x = s; w.userData.s = s; parts.push(w); } chains.push({ kind: 'wings', parts }); }
      if (name === 'halo') { const h = add(head, new THREE.TorusGeometry(0.2, 0.02, 8, 24).rotateX(Math.PI / 2), flat(col || '#ffe9a6'), 0, HY + 0.5, 0, false); h.add(glowS(col || '#ffe9a6', 0.7, 0.3, 0.5)); }
    }
    const held = buildHeld(J, o, glowM);
    for (const p of spec.parts || []) addPart(J, p);
    const rig = { name: spec.name || 'someone', spec: o, root, hips, J, eyes, smile, shout, chains, hat, held, S: newState(), baseY: 0, film: null, lookAt: null, flat: false, glow: o.glow };
    cast.push(rig); return rig;
  }

  function emblemGeo(kind) { const sh = new THREE.Shape();
    if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.035 : 0.085; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } }
    else if (kind === 'heart') { sh.moveTo(0, -0.07); sh.bezierCurveTo(0.12, 0.0, 0.08, 0.1, 0, 0.04); sh.bezierCurveTo(-0.08, 0.1, -0.12, 0.0, 0, -0.07); }
    else if (kind === 'bolt') { for (const [x, y] of [[0.02, 0.09], [-0.05, -0.01], [-0.005, -0.01], [-0.02, -0.09], [0.05, 0.02], [0.005, 0.02]]) sh.currentPoint.x || sh.currentPoint.y ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    else sh.absarc(0, 0, 0.06, 0, Math.PI * 2);
    return new THREE.ShapeGeometry(sh); }
  function buildHair(head, o, c, HY, chains) {
    const st = o.hair.style, m = c.hair, H = (x, y, z, r, sx = 1, sy = 1, sz = 1, rz = 0) => { const b = add(head, ball(r, sx, sy, sz), m, x, HY + y, z); b.rotation.z = rz; return b; };
    if (st === 'bald') return;
    if (st === 'mohawk') { for (let i = 0; i < 6; i++) cone(head, 0.07, 0.24 - Math.abs(i - 2.2) * 0.03, m, 0, HY + 0.26 * Math.cos((i - 2.2) * 0.42), -0.02 + 0.3 * Math.sin((i - 2.2) * 0.42)).rotation.x = (i - 2.2) * 0.42; return; }
    add(head, new THREE.SphereGeometry(0.352, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 0, HY + 0.01, -0.02).rotation.x = -0.3; H(0, -0.04, -0.1, 0.3, 1, 0.95, 0.8);
    const fringe = () => { for (const [x, y, z, rz] of [[-0.12, 0.22, 0.23, 0.4], [0.14, 0.22, 0.22, -0.4]]) H(x, y, z, 0.11, 1.3, 0.55, 0.6, rz); };
    const chain = (x, y, z, n, r, kind, taper = 0.85, step = 0.17) => { const parts = []; let p = grp(head, x, HY + y, z), rr = r; for (let i = 0; i < n; i++) { add(p, ball(rr, 1, 1.25, 1), m, 0, -step * 0.5, 0); parts.push(p); p = grp(p, 0, -step, 0); rr *= taper; } chains.push({ kind, parts, side: Math.sign(x) }); };
    if (st === 'short') fringe();
    else if (st === 'messy') { for (const [x, y, z, rz, sx] of [[-0.18, 0.21, 0.2, 0.55, 1], [0.0, 0.25, 0.25, 0.1, 1.2], [0.18, 0.2, 0.2, -0.6, 1], [-0.28, 0.05, 0.08, 0.2, 0.8], [0.28, 0.05, 0.08, -0.2, 0.8], [0.08, 0.33, -0.02, -0.5, 0.9], [-0.12, 0.33, -0.05, 0.6, 0.9]]) H(x, y, z, 0.1, 1.25 * sx, 0.62, 0.6, rz); cone(head, 0.06, 0.2, m, 0.05, HY + 0.32, -0.05).rotation.z = -0.5; }
    else if (st === 'spiky') { fringe(); const R = rnd('spk'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = 0.2 + R() * 0.06; const s = cone(head, 0.085, 0.26, m, Math.cos(a) * r, HY + 0.2, Math.sin(a) * r - 0.04); s.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); } cone(head, 0.09, 0.26, m, 0, HY + 0.28, -0.02); }
    else if (st === 'bun') { fringe(); H(0, 0.36, -0.12, 0.14); }
    else if (st === 'ponytail') { fringe(); H(0, 0.2, -0.3, 0.08); chain(0, 0.2, -0.36, 4, 0.1, 'pony'); }
    else if (st === 'twin') { fringe(); for (const s of [1, -1]) { H(s * 0.3, 0.12, -0.05, 0.07); chain(s * 0.36, 0.1, -0.05, 3, 0.09, 'pony'); } }
    else if (st === 'long') { fringe(); add(head, new THREE.CapsuleGeometry(0.26, 0.3, 6, 14), m, 0, HY - 0.3, -0.16).scale.z = 0.5; for (const s of [1, -1]) H(s * 0.29, -0.16, 0.02, 0.09, 0.8, 2.2, 0.9); }
    else if (st === 'bob') { fringe(); H(0, -0.12, -0.08, 0.34, 1.02, 0.85, 0.9); for (const s of [1, -1]) H(s * 0.28, -0.12, 0.06, 0.12, 0.8, 1.5, 1); }
    else if (st === 'curly') { const R = rnd('curl'); for (let i = 0; i < 22; i++) { const a = R() * 6.28, b = R() * 1.5; H(Math.cos(a) * Math.sin(b) * 0.33, 0.02 + Math.cos(b) * 0.33, Math.sin(a) * Math.sin(b) * 0.33 - 0.05, 0.1 + R() * 0.04); } for (const x of [-0.16, 0, 0.16]) H(x, 0.24, 0.24, 0.09); }
    else fringe();
  }
  function buildEars(head, o, c, HY, chains) {
    const e = o.ears, inner = o.earInner || '#f7b7c0', col = o.kind === 'animal' ? c.skin : (o.earColor || c.skin), parts = [];
    if (e === 'human') { for (const s of [1, -1]) add(head, ball(0.06, 0.5, 1, 0.8), c.skin, s * 0.325, HY - 0.02, 0); return; }
    for (const s of [1, -1]) {
      if (e === 'elf') { const g = cone(head, 0.05, 0.2, c.skin, s * 0.32, HY - 0.03, 0); g.rotation.z = -s * 1.15; continue; }
      const g = grp(head, s * (e === 'bear' ? 0.25 : 0.19), HY + (e === 'bear' ? 0.25 : 0.27), 0); g.rotation.z = -s * (e === 'bunny' ? 0.12 : 0.28); g.userData.z0 = g.rotation.z; parts.push(g);
      if (e === 'cat' || e === 'fox') { const k = e === 'fox' ? 1.3 : 1; cone(g, 0.1 * k, 0.2 * k, col, 0, -0.02, 0, true, 4); cone(g, 0.06 * k, 0.13 * k, inner, 0, -0.01, 0.03, false, 4); }
      if (e === 'bunny') { add(g, new THREE.CapsuleGeometry(0.06, 0.3, 6, 12), col, 0, 0.2, 0).scale.z = 0.6; add(g, new THREE.CapsuleGeometry(0.03, 0.24, 6, 10), inner, 0, 0.2, 0.03, false).scale.z = 0.5; }
      if (e === 'bear') { add(g, ball(0.1, 1, 1, 0.6), col); add(g, ball(0.055, 1, 1, 0.4), inner, 0, 0, 0.04, false); }
    }
    if (parts.length) chains.push({ kind: 'ears', parts });
  }
  function buildTail(hips, o, c, chains) {
    const t = o.tail; if (!t || t === 'none') return; const col = o.tailColor || (o.kind === 'animal' ? c.skin : c.hair);
    if (t === 'bunny') { add(hips, ball(0.09), '#ffffff', 0, 0, -0.2); return; }
    const n = t === 'fox' ? 4 : 5, parts = []; const base = grp(hips, 0, 0, -0.16); base.rotation.y = Math.PI; let p = grp(base);
    for (let i = 0; i < n; i++) { const r = t === 'fox' ? [0.07, 0.11, 0.12, 0.08][i] : t === 'dragon' ? 0.085 - i * 0.014 : 0.04; add(p, ball(r, 1, t === 'fox' ? 1.3 : 1.6, 1), t === 'fox' && i === n - 1 ? '#ffffff' : col, 0, 0.07, 0); if (t === 'dragon' && i < 4) cone(p, 0.03, 0.07, o.glow, 0, 0.05, -r, false, 4).rotation.x = -Math.PI / 2; parts.push(p); p = grp(p, 0, t === 'fox' ? 0.15 : 0.12, 0); }
    chains.push({ kind: 'tail', parts });
  }
  function buildHat(head, o, HY, robot) {
    const st = o.hat.style, col = o.hat.color, acc = o.hat.accent || '#edbd4c'; if (st === 'none') return null; const g = grp(head, 0, HY + (robot ? 0.26 : 0.2), 0);
    if (st === 'cap') { add(g, new THREE.SphereGeometry(0.345, 22, 12, 0, 6.3, 0, 1.45), col, 0, -0.17, -0.01); const b = add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.025, 18, 1, false, -1.2, 2.4), col, 0, 0, 0.26); b.scale.z = 1.3; }
    if (st === 'beanie') { add(g, new THREE.SphereGeometry(0.35, 22, 12, 0, 6.3, 0, 1.5), col, 0, -0.16, -0.01); add(g, new THREE.TorusGeometry(0.335, 0.045, 8, 22).rotateX(Math.PI / 2), acc, 0, -0.1, -0.01); add(g, ball(0.08), acc, 0, 0.22, 0); }
    if (st === 'wizard') { add(g, new THREE.CylinderGeometry(0.5, 0.5, 0.03, 24), col, 0, 0.0, 0); const c1 = cone(g, 0.3, 0.42, col, 0, 0.01, 0, true, 18); const tip = cone(g, 0.12, 0.26, col, 0.03, 0.38, -0.04, true, 12); tip.rotation.z = -0.6; add(g, new THREE.CylinderGeometry(0.305, 0.305, 0.06, 18), acc, 0, 0.05, 0, false); }
    if (st === 'crown') { add(g, new THREE.CylinderGeometry(0.2, 0.19, 0.1, 18, 1, true), T(col === '#262932' ? '#edbd4c' : col, { side: THREE.DoubleSide }), 0, 0.14, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; cone(g, 0.045, 0.11, col === '#262932' ? '#edbd4c' : col, Math.cos(a) * 0.19, 0.18, Math.sin(a) * 0.19, false, 4); add(g, ball(0.024), flat(acc === '#edbd4c' ? '#e2574c' : acc), Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2, false); } }
    if (st === 'straw') { add(g, new THREE.CylinderGeometry(0.56, 0.56, 0.025, 26), col, 0, 0.0, 0); add(g, new THREE.SphereGeometry(0.3, 20, 10, 0, 6.3, 0, 1.55), col, 0, -0.03, 0); add(g, new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20), acc, 0, 0.035, 0, false); }
    if (st === 'tophat') { add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), col, 0, 0.02, 0); tube(g, 0.24, 0.26, 0.36, col, 0, 0.03, 0, true, 20); add(g, new THREE.CylinderGeometry(0.265, 0.265, 0.06, 20), acc, 0, 0.08, 0, false); }
    if (st === 'helmet') { add(g, new THREE.SphereGeometry(0.36, 22, 12, 0, 6.3, 0, 1.6), col, 0, -0.18, -0.01); for (const s of [1, -1]) { const h = cone(g, 0.05, 0.2, '#f1e3c0', s * 0.3, 0.0, 0, true, 8); h.rotation.z = -s * 0.9; } }
    if (st === 'bow') { for (const s of [1, -1]) { const b = cone(g, 0.11, 0.2, col, s * 0.03, 0.13, 0, true, 4); b.rotation.z = -s * Math.PI / 2; b.position.x = s * 0.22; } add(g, ball(0.05), acc, 0, 0.13, 0); }
    return g;
  }
  function buildHeld(J, o, glowM) {
    const st = o.held.style, col = o.held.color; if (st === 'none') return null; const hand = o.held.hand === 'left' ? J.hdL : J.hdR, g = grp(hand, 0, -0.05, 0.02);
    if (st === 'sword') { g.rotation.x = Math.PI / 2; add(g, new THREE.BoxGeometry(0.06, 0.62, 0.016).translate(0, 0.4, 0), col || '#dfe7ee'); cone(g, 0.042, 0.12, col || '#dfe7ee', 0, 0.71, 0, true, 4).scale.z = 0.3; box(g, 0.2, 0.04, 0.05, '#edbd4c', 0, 0.07, 0); tube(g, 0.024, 0.024, 0.16, '#4a2d1b', 0, -0.1, 0, true, 8); }
    if (st === 'staff') { g.position.set(o.held.hand === 'left' ? 0.05 : -0.05, -0.05, 0.11); g.rotation.z = o.held.hand === 'left' ? -0.1 : 0.1; tube(g, 0.022, 0.026, 1.3, col || '#8d6039', 0, -0.5, 0, true, 8); add(g, ball(0.08), glowM, 0, 0.86, 0, false); glowAt(g, 0.86, o.glow, 0.6, 0.6, 0.6); add(g, new THREE.TorusGeometry(0.07, 0.016, 6, 14), '#edbd4c', 0, 0.8, 0); }
    if (st === 'wand') { g.rotation.x = Math.PI / 2; tube(g, 0.012, 0.016, 0.4, col || '#5a3320', 0, -0.05, 0, true, 8); add(g, emblemGeo('star'), flat(o.glow, { side: THREE.DoubleSide }), 0, 0.42, 0, false); glowAt(g, 0.4, o.glow, 0.4, 0.4, 0.7); }
    if (st === 'book') { g.rotation.x = Math.PI / 2; box(g, 0.24, 0.3, 0.06, col || '#7b5cff', 0, 0.1, 0.02); box(g, 0.21, 0.27, 0.062, '#f7f0e1', 0.01, 0.1, 0.02, false); }
    if (st === 'balloon') { tube(g, 0.004, 0.004, 0.9, M.dark, 0, 0, 0, false, 5); add(g, ball(0.2, 1, 1.15, 1), col || '#e2574c', 0, 1.1, 0); g.userData.float = true; }
    if (st === 'lantern') { tube(g, 0.008, 0.008, 0.12, M.dark, 0, -0.14, 0, false, 5); box(g, 0.12, 0.16, 0.12, col || '#3d3745', 0, -0.24, 0); add(g, ball(0.045), glowM, 0, -0.24, 0, false); glowAt(g, -0.24, o.glow, 0.8, 0.8, 0.7); }
    if (st === 'shield') { g.rotation.set(0, o.held.hand === 'left' ? -Math.PI / 2 : Math.PI / 2, 0); add(g, new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20).rotateX(Math.PI / 2), col || '#3f6fb0', 0, 0.02, 0.06); add(g, new THREE.CircleGeometry(0.1, 5), flat('#edbd4c'), 0, 0.02, 0.085, false); }
    if (st === 'umbrella') { tube(g, 0.012, 0.012, 0.9, M.dark, 0, -0.1, 0, false, 6); const u = cone(g, 0.5, 0.22, T(col || '#e2574c', { side: THREE.DoubleSide }), 0, 0.72, 0, true, 10); }
    if (st === 'flower') { tube(g, 0.008, 0.008, 0.3, '#3fae5a', 0, 0, 0, false, 5); for (let i = 0; i < 5; i++) add(g, ball(0.035), col || '#ff8fb1', Math.cos(i * 1.26) * 0.045, 0.31 + Math.sin(i * 1.26) * 0.045, 0, false); add(g, ball(0.03), '#ffd76a', 0, 0.31, 0.01, false); }
    return g;
  }
  // a custom piece from the spec: {joint:'head', shape:'ball|box|cone|tube', size:[..], pos:[x,y,z], rot:[x,y,z], color:'#hex', glow:true}
  function addPart(J, p) {
    const j = J[p.joint || 'spine'], s = p.size || [0.1], m = p.glow ? flat(p.color || '#9ff5ff') : (p.color || '#ffffff'), [x, y, z] = p.pos || [0, 0, 0]; let mesh;
    if (p.shape === 'box') mesh = box(j, s[0], s[1] ?? s[0], s[2] ?? s[0], m, x, y, z, !p.glow);
    else if (p.shape === 'cone') mesh = cone(j, s[0], s[1] ?? s[0] * 2, m, x, y, z, !p.glow);
    else if (p.shape === 'tube') mesh = tube(j, s[0], s[1] ?? s[0], s[2] ?? 0.2, m, x, y, z, !p.glow);
    else mesh = add(j, ball(s[0], s[1] ?? 1, s[2] ?? 1, s[3] ?? 1), m, x, y, z, !p.glow);
    if (p.rot) mesh.rotation.set(...p.rot); if (p.glow) mesh.add(glowS(p.color || '#9ff5ff', s[0] * 5, s[0] * 5, 0.5)); return mesh;
  }

  /* ---------- poses: every frame a pose is worked out, then the joints ease toward it ---------- */
  function basePose(rig, t) {
    const S = rig.S, ph = rig.root.id * 1.3, P = { hy: 0, ry: 0, flare: 0.05, rate: 10, mouth: false, spin: 0 }; for (const n of JOINTS) P[n] = [0, 0, 0];
    P.shL = [0.04, 0, 0.14]; P.shR = [0.04, 0, -0.14]; P.elL = [-0.28, 0, 0]; P.elR = [-0.28, 0, 0]; P.hipL = [0, 0, 0.07]; P.hipR = [0, 0, -0.07];
    const mode = S.act || S.anim;
    if (mode === 'idle') { const b = Math.sin(t * 1.7 + ph); P.hy = b * 0.008; P.flare = 0.06 + b * 0.015; P.spine = [b * 0.015, Math.sin(t * 0.5 + ph) * 0.05, 0]; P.head = [0, Math.sin(t * 0.7 + ph) * 0.15, Math.sin(t * 0.9 + ph) * 0.03]; P.shR[2] -= b * 0.02; P.shL[2] += b * 0.02; }
    else if (mode === 'walk' || mode === 'run') {
      const run = mode === 'run', p = t * (run ? 11.5 : 7) + ph, s = Math.sin(p), c = Math.cos(p), A = run ? 0.95 : 0.55;
      P.hipL = [-s * A, 0, 0.03]; P.hipR = [s * A, 0, -0.03]; P.knL = [Math.max(0, Math.sin(p + 1.9)) * (run ? 1.6 : 1.0), 0, 0]; P.knR = [Math.max(0, Math.sin(p + 1.9 + Math.PI)) * (run ? 1.6 : 1.0), 0, 0];
      P.ftL = [Math.max(0, -s) * 0.3, 0, 0]; P.ftR = [Math.max(0, s) * 0.3, 0, 0];
      P.shL = [s * (run ? 1.0 : 0.5), 0, 0.12]; P.shR = [-s * (run ? 1.0 : 0.5), 0, -0.12]; P.elL = [run ? -1.5 : -0.5, 0, 0]; P.elR = [run ? -1.5 : -0.5, 0, 0];
      P.spine = [run ? 0.3 : 0.06, s * (run ? 0.2 : 0.1), 0]; P.head = [run ? -0.2 : 0, -s * 0.08, 0]; P.hy = Math.abs(c) * (run ? 0.07 : 0.03) - (run ? 0.03 : 0); P.flare = (run ? 0.55 : 0.16) + Math.sin(p * 2) * 0.07; P.rate = 16;
    }
    else if (mode === 'cheer') { const w = Math.sin(t * 9); P.ry = Math.abs(Math.sin(t * 5)) * 0.14; P.shR = [0, 0, -2.25 + w * 0.25]; P.elR = [0, 0, -0.25 - w * 0.2]; P.shL = [0, 0, 2.25 + w * 0.25]; P.elL = [0, 0, 0.25 + w * 0.2]; P.head = [-0.22, 0, w * 0.06]; P.spine = [-0.08, 0, w * 0.04]; P.knL = [0.25, 0, 0]; P.knR = [0.25, 0, 0]; P.hipL = [-0.12, 0, 0.1]; P.hipR = [-0.12, 0, -0.1]; P.flare = 0.25 + Math.abs(w) * 0.1; P.mouth = true; P.rate = 14; }
    else if (mode === 'dance') { const w = Math.sin(t * 6), v = Math.sin(t * 12); P.hy = -0.05 + Math.abs(w) * 0.05; P.spine = [0, w * 0.35, w * 0.12]; P.head = [0, -w * 0.2, -w * 0.1]; P.shL = [-0.6 + v * 0.3, 0, 1.1 + w * 0.6]; P.shR = [-0.6 - v * 0.3, 0, -1.1 + w * 0.6]; P.elL = [-1.2, 0, 0]; P.elR = [-1.2, 0, 0]; P.hipL = [-0.15 - w * 0.25, 0, 0.12]; P.hipR = [-0.15 + w * 0.25, 0, -0.12]; P.knL = [0.35 + w * 0.3, 0, 0]; P.knR = [0.35 - w * 0.3, 0, 0]; P.flare = 0.3; P.rate = 14; }
    else if (mode === 'sit') { P.hipL = [-1.5, 0, 0.1]; P.hipR = [-1.5, 0, -0.1]; P.knL = [1.45, 0, 0]; P.knR = [1.45, 0, 0]; P.hy = -0.38; P.shL = [-0.5, 0, 0.1]; P.shR = [-0.5, 0, -0.1]; P.elL = [-0.6, 0, 0]; P.elR = [-0.6, 0, 0]; }
    else if (mode === 'jump') { const u = S.actT / ACT.jump, cr = ease(seg(u, 0, 0.2)) * (1 - seg(u, 0.2, 0.3)) + ease(seg(u, 0.82, 0.9)) * (1 - seg(u, 0.9, 1)), air = seg(u, 0.22, 0.84), up = air > 0 && air < 1, tuck = up ? Math.sin(air * Math.PI) : 0;
      P.ry = tuck * 0.9 * (S.jumpH || 1); P.hy = -0.2 * cr; P.hipL = [-1.0 * cr - 0.9 * tuck, 0, 0.1]; P.hipR = [-1.0 * cr - 0.6 * tuck, 0, -0.1]; P.knL = [1.7 * cr + 1.5 * tuck, 0, 0]; P.knR = [1.7 * cr + 1.1 * tuck, 0, 0]; P.spine = [0.35 * cr - 0.1 * tuck, 0, 0];
      P.shL = [0.8 * cr, 0, 0.14 + 2.3 * tuck]; P.shR = [0.8 * cr, 0, -0.14 - 2.3 * tuck]; P.elL = [-0.4, 0, 0]; P.elR = [-0.4, 0, 0]; P.flare = 0.1 + (up ? 0.75 * Math.max(0, -Math.cos(air * Math.PI)) + 0.2 : 0); P.mouth = up; P.rate = 24; }
    else if (mode === 'wave') { const k = Math.sin(seg(S.actT / ACT.wave, 0, 1) * Math.PI); P.shR = [0, 0, (-2.5 + Math.sin(t * 10) * 0.3) * Math.min(1, k * 3) - 0.14]; P.elR = [0, 0, -0.4]; P.head = [0, 0, -0.08 * k]; P.mouth = k > 0.3; P.rate = 16; }
    else if (mode === 'spin') { const u = S.actT / ACT.spin; P.spin = ease(u) * Math.PI * 2; P.ry = Math.sin(u * Math.PI) * 0.25; P.shL = [0, 0, 1.4]; P.shR = [0, 0, -1.4]; P.flare = 0.6; P.rate = 20; }
    else if (mode === 'nod') { P.head = [Math.max(0, Math.sin(S.actT / ACT.nod * Math.PI * 4)) * 0.45, 0, 0]; P.rate = 18; }
    else if (mode === 'shake') { P.head = [0, Math.sin(S.actT / ACT.shake * Math.PI * 5) * 0.5, 0]; P.rate = 18; }
    else if (mode === 'power') { const u = S.actT / ACT.power, a = ease(seg(u, 0, 0.3)) * (1 - ease(seg(u, 0.8, 1))); P.shR = [-2.9 * a, 0, -0.14 - 0.2 * a]; P.elR = [-0.28 + 0.2 * a, 0, 0]; P.shL = [-0.4 * a, 0, 0.14 + 0.7 * a]; P.spine = [-0.15 * a, 0, 0]; P.head = [-0.25 * a, 0, 0]; P.ry = 0.12 * a; P.flare = 0.1 + 0.5 * a; P.mouth = a > 0.5; P.rate = 18; }
    if (S.talking && !P.mouth) P.mouth = Math.sin(t * 15 + ph) > -0.1;
    return P;
  }
  const hv = new THREE.Vector3();
  const headPos = (rig, out = new THREE.Vector3()) => { rig.J.head.getWorldPosition(out); out.y += 0.27 * rig.root.scale.y * rig.J.head.scale.y; return out; };
  const handPos = (rig, side = 'R', out = new THREE.Vector3()) => rig.J['hd' + side].getWorldPosition(out);
  function animate(rig, dt) {
    const S = rig.S, J = rig.J; if (S.act) { S.actT += dt; if (S.actT >= ACT[S.act]) S.act = null; }
    const P = basePose(rig, clock); if (rig.film) rig.film(P, clock);
    if (rig.lookAt) { headPos(rig, hv); const dx = rig.lookAt[0] - hv.x, dy = rig.lookAt[1] - hv.y, dz = rig.lookAt[2] - hv.z; let yaw = Math.atan2(dx, dz) - rig.root.rotation.y; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); P.head = [clamp(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.8, -0.6, 0.6) + (P.head[0] || 0) * 0.3, clamp(yaw, -1.15, 1.15), P.head[2] || 0]; }
    const k = Math.min(1, dt * P.rate);
    if (rig.spec.top.style === 'robe' || rig.spec.top.style === 'dress') { const m = rig.spec.top.style === 'robe' ? 0.45 : 0.75; for (const n of ['hipL', 'hipR']) P[n][0] = clamp(P[n][0], -m, m); for (const n of ['knL', 'knR']) P[n][0] = Math.min(P[n][0], m * 1.4); }
    for (const n of JOINTS) { const r = J[n].rotation, g = P[n]; r.x += (g[0] - r.x) * k; r.y += (g[1] - r.y) * k; r.z += (g[2] - r.z) * k; }
    rig.hips.position.y += (0.8 + P.hy - rig.hips.position.y) * k; rig.hips.rotation.y = P.spin; rig.root.position.y = rig.baseY + (rig.lift = (rig.lift || 0) + (P.ry - (rig.lift || 0)) * Math.min(1, dt * 30)) * rig.root.scale.y;
    S.flare += (P.flare - S.flare) * Math.min(1, dt * 8); const f = S.flare, lean = J.spine.rotation.x;
    for (const ch of rig.chains) {
      if (ch.kind === 'cape') ch.parts.forEach((g, i) => { g.rotation.x = i ? Math.sin(clock * 3.6 - i * 0.9) * (0.05 + f * 0.2) + f * 0.25 : 0.1 + f * 1.1 - lean * 0.6 + Math.sin(clock * 2.4) * 0.03; });
      else if (ch.kind === 'scarf') ch.parts.forEach((g, i) => { g.rotation.x = i ? Math.sin(clock * 4.2 - i * 0.9) * (0.16 + f * 0.3) : -0.9 + f * 1.4 + Math.sin(clock * 3) * 0.07; g.rotation.y = i ? Math.sin(clock * 3.1 - i * 0.7) * 0.15 : 0.3; });
      else if (ch.kind === 'pony') ch.parts.forEach((g, i) => { g.rotation.x = (i ? 0.1 : 0.25) + f * (i ? 0.3 : 0.9) + Math.sin(clock * 3.2 - i * 0.8) * (0.05 + f * 0.2); g.rotation.z = Math.sin(clock * 2.4 - i * 0.7) * 0.07 + (i ? 0 : (ch.side || 0) * 0.5); });
      else if (ch.kind === 'tail') ch.parts.forEach((g, i) => { g.rotation.x = i ? -0.3 + f * 0.26 + Math.sin(clock * 2.2 - i * 0.6) * 0.1 : 1.25 - f * 0.5; g.rotation.z = Math.sin(clock * 1.8 - i * 0.7) * (0.16 + f * 0.25) * (i ? 1 : 0.5); });
      else if (ch.kind === 'ears') ch.parts.forEach((g, i) => { g.rotation.x = -f * 0.5 + Math.sin(clock * 2 + i) * 0.03; g.rotation.z = g.userData.z0 * (1 + f * 0.8); });
      else if (ch.kind === 'antenna') ch.parts[0].rotation.x = Math.sin(clock * 3) * 0.08 - f * 0.5;
      else if (ch.kind === 'wings') ch.parts.forEach(g => { g.rotation.y = g.userData.s * (-0.5 + Math.sin(clock * (3 + f * 14)) * (0.25 + f * 0.5)); });
    }
    if (rig.held && rig.held.userData.float) { rig.held.quaternion.copy(J.hdR.getWorldQuaternion(new THREE.Quaternion()).invert()); }
    S.blink -= dt; const shut = S.blink < 0.11; if (S.blink < 0) S.blink = 2.2 + (Math.sin(clock * 91.7 + rig.root.id) * 0.5 + 0.5) * 2.5;
    for (const ey of rig.eyes) ey.e.scale.y = shut ? 0.12 : 1;
    rig.smile.visible = !P.mouth && !rig.flat; rig.shout.visible = P.mouth;
  }
  const act = (rig, name, opt = {}) => { rig.S.act = name; rig.S.actT = 0; Object.assign(rig.S, opt); };
  // brows: +1 worried, 0 calm, -1 determined
  const brow = (rig, v) => { for (const ey of rig.eyes) if (ey.brow) ey.brow.rotation.z = ey.brow.userData.z0 - ey.brow.userData.s * v * 0.35; };
  const put = (rig, x, y, z, rot = 0) => { rig.root.position.set(x, y + (rig.lift || 0) * rig.root.scale.y, z); rig.baseY = y; rig.root.rotation.y = rot; rig.root.visible = true; };
  const hide = rig => { rig.root.position.set(0, -60, 0); rig.baseY = -60; };
  const sparkle = (rig, n = 30, y = 1.2) => { const p = rig.root.position; fx.sparks.pts.material.color.set(rig.glow); fx.sparks.burst(p.x, rig.baseY + y * rig.root.scale.y, p.z, n, 2.6); };

  /* ---------- a library of held poses for films: rig.film = P => POSE.awe(P) ---------- */
  const POSE = {
    arms(P) { P.shL = [0.04, 0, 0.14]; P.shR = [0.04, 0, -0.14]; P.elL = [-0.28, 0, 0]; P.elR = [-0.28, 0, 0]; },
    awe(P) { P.shL = [-0.35, 0, 0.4]; P.shR = [-0.35, 0, -0.4]; P.elL = [-1.3, 0, 0]; P.elR = [-1.3, 0, 0]; P.spine = [-0.1, 0, 0]; P.mouth = true; },
    shield(P) { P.shL = [-1.9, 0, -0.45]; P.shR = [-1.9, 0, 0.45]; P.elL = [-1.4, 0, 0]; P.elR = [-1.4, 0, 0]; P.spine = [-0.25, 0, 0]; P.mouth = true; P.rate = 22; },
    cheer(P, t) { const w = Math.sin(t * 9); P.shR = [0, 0, -2.25 + w * 0.25]; P.elR = [0, 0, -0.25 - w * 0.2]; P.shL = [0, 0, 2.25 + w * 0.25]; P.elL = [0, 0, 0.25 + w * 0.2]; P.head = [-0.2, 0, w * 0.06]; P.mouth = true; P.rate = 14; },
    point(P) { P.shR = [-1.5, 0, -0.1]; P.elR = [-0.05, 0, 0]; },
    pointUp(P) { P.shR = [-2.7, 0, -0.2]; P.elR = [-0.05, 0, 0]; P.head = [-0.3, 0, 0]; },
    offer(P) { P.shL = [-1.3, 0, -0.25]; P.shR = [-1.3, 0, 0.25]; P.elL = [-0.2, 0, 0]; P.elR = [-0.2, 0, 0]; P.spine = [0.16, 0, 0]; },
    reach(P) { P.shR = [-1.55, 0, -0.15]; P.elR = [-0.1, 0, 0]; P.spine = [0.1, 0, 0]; },
    holdUp(P) { P.shR = [-1.55, 0, -0.25]; P.elR = [-0.1, 0, 0]; },
    sad(P) { POSE.arms(P); P.head = [0.38, 0, 0]; P.spine = [0.14, 0, 0]; },
    think(P) { P.shR = [-0.9, 0, 0.35]; P.elR = [-2.1, 0, 0]; P.shL = [-0.5, 0, -0.4]; P.elL = [-1.4, 0, 0]; P.head = [0.05, 0.2, 0.12]; },
    fold(P) { P.shL = [-0.6, 0, -0.5]; P.shR = [-0.6, 0, 0.5]; P.elL = [-1.5, 0, 0]; P.elR = [-1.5, 0, 0]; },
    hips(P) { P.shL = [0.1, 0, 0.75]; P.shR = [0.1, 0, -0.75]; P.elL = [-0.5, 0, -1.75]; P.elR = [-0.5, 0, 1.75]; },
    wave(P, t) { P.shR = [0, 0, -2.5 + Math.sin(t * 9) * 0.3]; P.elR = [0, 0, -0.4]; },
    hug(P) { P.shL = [-1.5, 0, -0.5]; P.shR = [-1.5, 0, 0.5]; P.elL = [-0.5, 0, 0]; P.elR = [-0.5, 0, 0]; P.spine = [0.15, 0, 0]; },
    carry(P) { P.shL = [-2.95, 0, 0.3]; P.shR = [-2.95, 0, -0.3]; P.elL = [-0.1, 0, 0]; P.elR = [-0.1, 0, 0]; },
    crouch(P) { P.hipL = [-0.9, 0, 0.07]; P.hipR = [-0.9, 0, -0.07]; P.knL = [1.6, 0, 0]; P.knR = [1.6, 0, 0]; P.spine = [0.3, 0, 0]; P.hy = -0.22; },
    sit(P) { P.hipL = [-1.5, 0, 0.1]; P.hipR = [-1.5, 0, -0.1]; P.knL = [1.45, 0, 0]; P.knR = [1.45, 0, 0]; P.hy = -0.38; P.shL = [-0.5, 0, 0.1]; P.shR = [-0.5, 0, -0.1]; P.elL = [-0.6, 0, 0]; P.elR = [-0.6, 0, 0]; },
    sitGround(P) { P.hipL = [-1.5, 0, 0.25]; P.hipR = [-1.5, 0, -0.25]; P.knL = [0.2, 0, 0]; P.knR = [0.2, 0, 0]; P.hy = -0.62; P.shL = [0.2, 0, 0.3]; P.shR = [0.2, 0, -0.3]; },
    fly(P, t) { P.spine = [0.9, 0, 0]; P.head = [-0.8, 0, 0]; P.shL = [-2.9, 0, 0.2]; P.shR = [-2.9, 0, -0.2]; P.hipL = [0.5 + Math.sin(t * 6) * 0.1, 0, 0.05]; P.hipR = [0.5 - Math.sin(t * 6) * 0.1, 0, -0.05]; P.flare = 0.8; },
    hover(P, t, h = 0.35) { P.ry += h + Math.sin(t * 2.1) * 0.05; P.hipL = [0.15, 0, 0.07]; P.hipR = [-0.05, 0, -0.07]; P.knL = [0.35, 0, 0]; P.knR = [0.2, 0, 0]; P.flare = Math.max(P.flare, 0.22); },
    sleep(P) { P.head = [0.5, 0, 0.2]; P.spine = [0.2, 0, 0]; POSE.arms(P); }
  };
