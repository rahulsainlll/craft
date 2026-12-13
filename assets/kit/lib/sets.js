  /* ================= sky, light and ready-made places =================
     sky('day' | 'sunset' | 'night' | 'dawn' | 'storm', [x, y, z] the spot the light should favour, radius it should cover)
     useSet('town' | 'room' | 'park' | 'clouds' | 'empty')   one place at a time; coordinates are in references/film.md */
  const hemiL = new THREE.HemisphereLight('#ffffff', '#8a7f70', 1.0), sunL = new THREE.DirectionalLight('#ffffff', 1.6); scene.add(hemiL, sunL, sunL.target);
  sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.03;
  const SKIES = {
    day: { top: '#4aa3f0', mid: '#9fd4f7', low: '#e8f6ff', hemi: ['#ffffff', '#9c8f7a', 1.05], sun: ['#fff4dc', 1.7, [6, 12, 8]], fog: ['#d8eefc', 40, 160], stars: 0 },
    dawn: { top: '#6f8fd8', mid: '#f3b6c6', low: '#ffe7c2', hemi: ['#ffe9e0', '#8f86a0', 0.95], sun: ['#ffd9b0', 1.4, [10, 6, 6]], fog: ['#f6d9d6', 40, 150], stars: 0.15 },
    sunset: { top: '#4b3f8f', mid: '#f08a5d', low: '#ffd9a0', hemi: ['#fff0e6', '#8f7a86', 1.1], sun: ['#ffc9a0', 1.25, [-10, 6, 7]], fog: ['#f4b48c', 36, 150], stars: 0.25 },
    night: { top: '#0b1030', mid: '#1c2460', low: '#39408a', hemi: ['#aebcff', '#2a2f55', 0.95], sun: ['#c9d6ff', 1.1, [-6, 12, 6]], fog: ['#1c2460', 34, 140], stars: 1 },
    storm: { top: '#3a4250', mid: '#6b7684', low: '#9aa5b0', hemi: ['#cfd8e0', '#5a5f66', 0.85], sun: ['#dfe6ee', 0.9, [4, 12, 6]], fog: ['#8c97a3', 26, 110], stars: 0 }
  };
  const skyCv = document.createElement('canvas'); skyCv.width = 4; skyCv.height = 256; const skyTx = new THREE.CanvasTexture(skyCv); skyTx.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: skyTx, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; scene.add(dome);
  const stars = (() => { const R = rnd('stars'), n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.28, b = R() * 1.45, r = 280; pos[i * 3] = Math.cos(a) * Math.sin(b) * r; pos[i * 3 + 1] = Math.cos(b) * r; pos[i * 3 + 2] = Math.sin(a) * Math.sin(b) * r; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 3.2, map: dotT, color: '#ffffff', transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(p); return p; })();
  const orb = glowS('#fff6d0', 60, 60, 0.95); orb.material.fog = false; orb.material.blending = THREE.NormalBlending; scene.add(orb);       // the sun, or the moon at night
  let skyName = '';
  function sky(name = 'day', focus = [0, 0, 0], radius = 16) {
    const s = SKIES[name] || SKIES.day;
    if (name !== skyName) { skyName = name; const g = skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, s.top); gr.addColorStop(0.45, s.mid); gr.addColorStop(0.62, s.low); gr.addColorStop(1, s.low); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyTx.needsUpdate = true;
      hemiL.color.set(s.hemi[0]); hemiL.groundColor.set(s.hemi[1]); hemiL.intensity = s.hemi[2]; sunL.color.set(s.sun[0]); sunL.intensity = s.sun[1]; scene.fog = new THREE.Fog(s.fog[0], s.fog[1], s.fog[2]); stars.material.opacity = s.stars;
      orb.material.color.set(name === 'night' ? '#eef2ff' : name === 'sunset' ? '#ffd08a' : '#fff6d0'); orb.visible = name !== 'storm'; }
    const d = s.sun[2]; sunL.target.position.set(focus[0], focus[1], focus[2]); sunL.position.set(focus[0] + d[0] * 2, focus[1] + d[1] * 2, focus[2] + d[2] * 2);
    const c = sunL.shadow.camera; c.left = c.bottom = -radius; c.right = c.top = radius; c.near = 1; c.far = 90; c.updateProjectionMatrix();
    orb.position.set(focus[0] + d[0] * 14, Math.max(30, d[1] * 12), focus[2] - 220); orb.scale.setScalar(name === 'night' ? 34 : 60); dome.position.set(focus[0], 0, focus[2]); stars.position.copy(dome.position);
  }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 40).rotateX(-Math.PI / 2), toon('#8ccf6a')); ground.receiveShadow = true; scene.add(ground);
  const floorOf = (parent, w, d, col, x = 0, y = 0.01, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), T(col)); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };

  /* ---------- small things to dress a scene; each returns a group you can move, or parks itself under the ground ---------- */
  const MAKE = {
    tree(g, o) { tube(g, 0.16, 0.22, 1.3, '#8d6039'); const c = o.color || '#4fae5a'; add(g, ball(0.95), c, 0, 2.0, 0); add(g, ball(0.7), shade(c, 0.12), 0.55, 1.6, 0.2); add(g, ball(0.65), shade(c, -0.1), -0.5, 1.7, -0.2); },
    pine(g, o) { tube(g, 0.14, 0.18, 0.7, '#8d6039'); const c = o.color || '#3f8f5a'; for (let i = 0; i < 3; i++) cone(g, 0.95 - i * 0.24, 1.0, c, 0, 0.6 + i * 0.62, 0, true, 10); },
    bush(g, o) { const c = o.color || '#4fae5a'; add(g, ball(0.45, 1, 0.8, 1), c, 0, 0.3, 0); add(g, ball(0.34, 1, 0.8, 1), shade(c, 0.12), 0.38, 0.24, 0.1); add(g, ball(0.3, 1, 0.8, 1), shade(c, -0.1), -0.36, 0.22, 0.05); },
    rock(g, o) { add(g, new THREE.DodecahedronGeometry(0.4), o.color || '#9aa3ad', 0, 0.25, 0).scale.set(1.2, 0.8, 1); },
    flower(g, o) { tube(g, 0.012, 0.012, 0.3, '#3fae5a', 0, 0, 0, false, 5); for (let i = 0; i < 5; i++) add(g, ball(0.05), o.color || '#ff8fb1', Math.cos(i * 1.26) * 0.065, 0.32, Math.sin(i * 1.26) * 0.065, false); add(g, ball(0.045), '#ffd76a', 0, 0.33, 0, false); },
    crate(g, o) { box(g, 0.8, 0.8, 0.8, o.color || '#a87648', 0, 0.4, 0); for (const y of [0.15, 0.65]) box(g, 0.82, 0.07, 0.82, '#8d6039', 0, y, 0, false); },
    chest(g, o) { box(g, 0.9, 0.45, 0.55, o.color || '#8d6039', 0, 0.23, 0); const lid = grp(g, 0, 0.45, -0.275); add(lid, new THREE.CylinderGeometry(0.275, 0.275, 0.9, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 0, 0.275), o.color || '#8d6039'); box(g, 0.14, 0.16, 0.04, '#edbd4c', 0, 0.42, 0.285); g.userData.lid = lid; },
    bench(g, o) { box(g, 1.6, 0.08, 0.45, o.color || '#a87648', 0, 0.45, 0); box(g, 1.6, 0.4, 0.07, o.color || '#a87648', 0, 0.8, -0.2); for (const s of [1, -1]) box(g, 0.08, 0.45, 0.4, '#5a5f66', s * 0.7, 0.22, 0); },
    table(g, o) { tube(g, 0.75, 0.75, 0.06, o.color || '#c9955a', 0, 0.78, 0, true, 24); tube(g, 0.07, 0.1, 0.78, '#8d6039'); },
    chair(g, o) { box(g, 0.5, 0.06, 0.5, o.color || '#8d6039', 0, 0.48, 0); box(g, 0.5, 0.6, 0.06, o.color || '#8d6039', 0, 0.8, -0.22); for (const sx of [1, -1]) for (const sz of [1, -1]) box(g, 0.06, 0.48, 0.06, o.color || '#8d6039', sx * 0.2, 0.24, sz * 0.2); },
    lamp(g, o) { tube(g, 0.05, 0.07, 2.6, '#3d3745', 0, 0, 0, true, 8); box(g, 0.3, 0.34, 0.3, '#3d3745', 0, 2.75, 0); add(g, ball(0.11), flat('#ffe9a6'), 0, 2.72, 0, false); glowAt(g, 2.72, '#ffe9a6', 1.6, 1.6, 0.5); },
    sign(g, o) { tube(g, 0.04, 0.05, 1.2, '#8d6039', 0, 0, 0, true, 8); box(g, 0.9, 0.5, 0.06, o.color || '#f1e3c0', 0, 1.2, 0); if (o.text) { const l = label(o.text, { color: '#3a2f2a', size: 0.22 }); l.position.set(0, 1.2, 0.04); g.add(l); } },
    gift(g, o) { box(g, 0.5, 0.42, 0.5, o.color || '#e2574c', 0, 0.21, 0); box(g, 0.52, 0.44, 0.1, '#ffd76a', 0, 0.21, 0, false); box(g, 0.1, 0.44, 0.52, '#ffd76a', 0, 0.21, 0, false); for (const s of [1, -1]) add(g, ball(0.09, 1.4, 0.7, 0.7), '#ffd76a', s * 0.1, 0.5, 0).rotation.z = s * 0.5; },
    cloud(g, o) { const c = o.color || '#ffffff'; for (const [x, y, z, r] of [[0, 0, 0, 1], [0.9, -0.1, 0.1, 0.75], [-0.9, -0.12, 0, 0.7], [0.35, 0.35, -0.1, 0.7], [-0.4, 0.3, 0.1, 0.6]]) add(g, ball(r, 1, 0.7, 1), flat(c), x, y, z, false); },
    star(g, o) { const s = add(g, new THREE.CircleGeometry(0.3, 5), flat(o.color || '#ffd76a'), 0, 0, 0, false); s.material.side = THREE.DoubleSide; g.add(glowS(o.color || '#ffd76a', 1.4, 1.4, 0.6)); },
    ball(g, o) { add(g, ball(0.25), o.color || '#e2574c', 0, 0.25, 0); },
    house(g, o) { const c = o.color || '#f6e3c5', r = o.roof || '#c8553d'; box(g, 4, 3, 3.4, c, 0, 1.5, 0); const roof = add(g, new THREE.CylinderGeometry(0.01, 2.9, 1.7, 4).rotateY(Math.PI / 4), r, 0, 3.85, 0); roof.scale.set(1, 1, 0.88); box(g, 0.9, 1.7, 0.08, o.door || '#8d6039', 0, 0.85, 1.72); add(g, ball(0.05), '#edbd4c', 0.3, 0.85, 1.78, false);
      for (const s of [1, -1]) { box(g, 0.8, 0.8, 0.06, '#bfe3f5', s * 1.3, 1.8, 1.72); box(g, 0.86, 0.06, 0.08, '#ffffff', s * 1.3, 1.8, 1.73, false); box(g, 0.06, 0.86, 0.08, '#ffffff', s * 1.3, 1.8, 1.73, false); } box(g, 0.5, 0.9, 0.5, r, 1.1, 4.1, -0.4); }
  };
  const props = [];
  // prop('tree', {color}) makes one and parks it out of sight; place it from a shot with at(p, x, y, z, rotY, scale)
  function prop(kind, o = {}) { const g = new THREE.Group(); scene.add(g); if (typeof kind === 'function') kind(g, o); else MAKE[kind](g, o); g.position.set(0, -60, 0); props.push(g); return g; }
  const at = (g, x, y, z, rot = 0, s = 1) => { g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(s); return g; };
  // a flat text sign that always reads the right way round: label('+50', {color, bg, size})
  function label(text, o = {}) { const c = document.createElement('canvas'), g = c.getContext('2d'), F = '900 96px "Arial Black","DejaVu Sans",sans-serif'; g.font = F; const w = Math.ceil(g.measureText(text).width) + 60; c.width = w; c.height = 150; g.font = F; if (o.bg) { g.fillStyle = o.bg; g.beginPath(); g.roundRect(4, 4, w - 8, 142, 36); g.fill(); } g.fillStyle = o.color || '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'center'; if (!o.bg) { g.lineWidth = 14; g.strokeStyle = '#16121a'; g.lineJoin = 'round'; g.strokeText(text, w / 2, 80); } g.fillText(text, w / 2, 80);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: o.depthTest === true })); const h = o.size || 0.4; s.scale.set(h * w / 150, h, 1); s.renderOrder = 20; return s; }

  /* ---------- places ---------- */
  const sets = {}, setGround = { town: '#8ccf6a', room: '#5b4636', park: '#7fcf6a', clouds: '#bfe0fb', empty: '#8ccf6a' };
  function local(kind, parent, x, y, z, rot = 0, s = 1, o = {}) { const g = grp(parent, x, y, z); g.rotation.y = rot; g.scale.setScalar(s); MAKE[kind](g, o); return g; }
  sets.town = (() => { const g = new THREE.Group(); scene.add(g);       // a street along x. Road z -1.6..1.6, near pavement z 1.6..3.4, houses behind at z -6.5
    floorOf(g, 80, 3.2, '#6f7684'); floorOf(g, 80, 1.8, '#d9cdb8', 0, 0.012, 2.5); floorOf(g, 80, 1.8, '#d9cdb8', 0, 0.012, -2.5); for (let x = -38; x < 40; x += 2.4) floorOf(g, 1.1, 0.12, '#f4f0e0', x, 0.02, 0);
    const cols = [['#f6e3c5', '#c8553d'], ['#cfe6f2', '#4f6fa8'], ['#f7d3d0', '#8f4a5f'], ['#e3efc9', '#5c8a4a'], ['#fbe6a8', '#b0603a'], ['#e5dcf5', '#6a5aa8']];
    for (let i = 0; i < 9; i++) local('house', g, -24 + i * 6, 0, -6.4, 0, 1, { color: cols[i % 6][0], roof: cols[i % 6][1] });
    for (let i = 0; i < 9; i++) { local(i % 2 ? 'tree' : 'lamp', g, -21 + i * 6, 0, -3.6); local('bush', g, -22.5 + i * 6, 0, -4.2, i); }
    local('bench', g, 3, 0, -3.3); local('sign', g, -3.4, 0, -3.4, 0.2, 1, { text: 'MAIN ST' }); return g; })();
  sets.room = (() => { const g = new THREE.Group(); scene.add(g);       // a cosy room 8 wide, 6 deep, open toward +z. Back wall z -3, window in it at x 1.6
    floorOf(g, 8, 6, '#c9955a'); for (let x = -3.5; x < 4; x += 1) floorOf(g, 0.04, 6, '#a87648', x, 0.014, 0);
    const wall = '#f3e6d0'; box(g, 8.4, 8, 0.2, wall, 0, 4, -3.1, false).receiveShadow = true; for (const s of [1, -1]) box(g, 0.2, 8, 6, shade(wall, -0.06), s * 4.1, 4, 0, false);
    box(g, 8, 0.24, 0.24, '#8d6039', 0, 0.12, -2.98, false); box(g, 1.7, 1.5, 0.06, '#9fd4f7', 1.6, 2.0, -2.98, false); box(g, 1.9, 0.1, 0.12, '#ffffff', 1.6, 2.0, -2.95); box(g, 0.1, 1.6, 0.12, '#ffffff', 1.6, 2.0, -2.95); box(g, 1.94, 0.12, 0.2, '#ffffff', 1.6, 1.22, -2.9);
    for (const s of [1, -1]) box(g, 0.5, 1.8, 0.08, '#e2574c', 1.6 + s * 1.15, 2.0, -2.9);
    box(g, 2.2, 0.5, 1.3, '#8d6039', -2.6, 0.3, -2.1); box(g, 2.1, 0.22, 1.2, '#f7f0e1', -2.6, 0.62, -2.1); box(g, 1.3, 0.18, 1.22, '#5b8fe0', -2.2, 0.68, -2.1); add(g, ball(0.28, 1.3, 0.5, 0.9), '#ffffff', -3.25, 0.82, -2.1); box(g, 0.12, 1.1, 1.3, '#8d6039', -3.7, 0.7, -2.1);
    add(g, new THREE.CircleGeometry(1.3, 28).rotateX(-Math.PI / 2), '#e2574c', 0.2, 0.02, 0.4, false).receiveShadow = true; add(g, new THREE.CircleGeometry(0.95, 28).rotateX(-Math.PI / 2), '#f4a259', 0.2, 0.025, 0.4, false);
    box(g, 1.4, 1.9, 0.4, '#8d6039', 3.1, 0.95, -2.75); for (let i = 0; i < 3; i++) { box(g, 1.26, 0.04, 0.36, '#a87648', 3.1, 0.5 + i * 0.5, -2.72, false); for (let j = 0; j < 5; j++) box(g, 0.1, 0.32, 0.24, ['#e2574c', '#3f8fd2', '#edbd4c', '#5fbf4a', '#b06ad8'][(i + j) % 5], 2.62 + j * 0.2, 0.7 + i * 0.5, -2.68, false); }
    local('table', g, 2.6, 0, 0.9, 0, 0.8); local('chair', g, 3.4, 0, 0.9, -Math.PI / 2); return g; })();
  sets.park = (() => { const g = new THREE.Group(), R = rnd('park'); scene.add(g);       // open grass. A path along x at z 0, pond at (6, -5), big tree at (-4, -4)
    floorOf(g, 80, 2.2, '#e6d3a3'); add(g, new THREE.CircleGeometry(2.6, 30).rotateX(-Math.PI / 2), flat('#6fc3ea'), 6, 0.02, -5.5, false); add(g, new THREE.RingGeometry(2.6, 2.9, 30).rotateX(-Math.PI / 2), '#d9cdb8', 6, 0.022, -5.5, false);
    local('tree', g, -4, 0, -4, 0, 1.5); local('bench', g, -1.2, 0, -2.2); local('lamp', g, 1.6, 0, -2.2);
    for (let i = 0; i < 16; i++) { const x = -30 + R() * 60, z = -7 - R() * 22; local(R() > 0.5 ? 'tree' : 'pine', g, x, 0, z, R() * 6, 0.9 + R() * 0.8); }
    for (let i = 0; i < 30; i++) { const x = -14 + R() * 28, z = -6 + R() * 4.2; if (Math.hypot(x - 6, z + 5.5) > 3.2) local('flower', g, x, 0, z, 0, 0.9 + R() * 0.5, { color: ['#ff8fb1', '#ffd76a', '#ffffff', '#b89bff'][i % 4] }); }
    for (let i = 0; i < 8; i++) local(i % 2 ? 'bush' : 'rock', g, -16 + i * 4.4 + R() * 2, 0, -3 - R() * 3, R() * 6);
    for (let i = 0; i < 5; i++) { const h = add(g, ball(9 + R() * 6, 1, 0.3, 1), shade('#7fcf6a', -0.08 - R() * 0.1), -44 + i * 22, -0.6, -34 - R() * 8, false); h.castShadow = false; } return g; })();
  sets.clouds = (() => { const g = new THREE.Group(), R = rnd('clouds'); scene.add(g);       // a land above the clouds. Stand on the big island (radius 6 around 0,0,0); smaller ones float around
    const isl = (x, y, z, r) => { const c = add(g, ball(r, 1, 0.22, 1), flat('#ffffff'), x, y - r * 0.2, z, false); c.receiveShadow = true; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(g, ball(r * 0.42, 1, 0.6, 1), flat(i % 2 ? '#f3f8ff' : '#ffffff'), x + Math.cos(a) * r * 0.82, y - r * 0.18, z + Math.sin(a) * r * 0.82, false); } };
    isl(0, 0, 0, 6.5); isl(-11, 1.2, -9, 3); isl(11, -0.6, -8, 3.4); isl(4, 2.6, -17, 4); isl(-16, -1.5, -20, 5);
    for (let i = 0; i < 14; i++) local('cloud', g, -50 + R() * 100, -3 + R() * 14, -30 - R() * 50, 0, 2 + R() * 3);
    for (let i = 0; i < 7; i++) { const t = add(g, new THREE.TorusGeometry(14 - i * 0.45, 0.24, 6, 40, Math.PI), flat(['#e2574c', '#f4a259', '#ffd76a', '#5fbf4a', '#3f8fd2', '#5b5fd8', '#b06ad8'][i], { transparent: true, opacity: 0.75, fog: false }), 6, -1, -30, false); }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6.2, 36).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.18 })); floor.position.y = 0.02; floor.receiveShadow = true; g.add(floor); return g; })();
  sets.empty = new THREE.Group(); scene.add(sets.empty);
  let setName = '';
  function useSet(name) { if (name === setName) return; setName = name; for (const k in sets) sets[k].visible = k === name; ground.material.color.set(setGround[name] || '#8ccf6a'); ground.visible = name !== 'clouds'; ground.position.y = name === 'room' ? -0.01 : 0; }
  useSet('empty'); sky('day');
