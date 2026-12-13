  /* ================= core: cel shading, ink outlines, small helpers =================
     Everything in lib/ runs inside one module scope that already has THREE, scene, camera and renderer. */
  const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  const toon = (color, extra) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: ramp }, extra));
  const flat = (color, extra) => new THREE.MeshBasicMaterial(Object.assign({ color }, extra));
  const ink = new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * 0.013, 1.0); }',
    fragmentShader: 'void main(){ gl_FragColor = vec4(0.13, 0.09, 0.10, 1.0); }' });
  // T('#hex') returns one shared toon material per colour, so thousands of parts stay cheap
  const T = (() => { const c = new Map(); return (col, extra) => { const k = col + (extra ? JSON.stringify(extra) : ''); if (!c.has(k)) c.set(k, toon(col, extra)); return c.get(k); }; })();
  const mat = m => typeof m === 'string' ? T(m) : m;
  const M = { white: flat('#ffffff'), dark: flat('#21161a'), mouth: flat('#8f2a33'), blush: flat('#f08f8f', { transparent: true, opacity: 0.55 }) };
  function add(parent, geo, m, x = 0, y = 0, z = 0, outline = true) {
    const mesh = new THREE.Mesh(geo, mat(m)); mesh.position.set(x, y, z); mesh.castShadow = outline; parent.add(mesh);
    if (outline) mesh.add(new THREE.Mesh(geo, ink));
    return mesh;
  }
  const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14).translate(0, -(len / 2 + r * 0.6), 0);      // a limb that hangs down from its joint
  const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 22, 16).scale(sx, sy, sz);
  const box = (p, w, h, d, col, x = 0, y = 0, z = 0, ol = true) => add(p, new THREE.BoxGeometry(w, h, d), col, x, y, z, ol);
  const tube = (p, r0, r1, h, col, x = 0, y = 0, z = 0, ol = true, n = 16) => add(p, new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0), col, x, y, z, ol);
  const cone = (p, r, h, col, x = 0, y = 0, z = 0, ol = true, n = 12) => add(p, new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0), col, x, y, z, ol);
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = u => u * u * (3 - 2 * u), seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
  // rnd('seed') is a repeatable random stream: the same film renders the same way every time
  const rnd = seed => { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shade = (hex, k) => { const c = new THREE.Color(hex); k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#ffffff'), k); return '#' + c.getHexString(); };
  let clock = 0;

  /* ---------- glow and particles ---------- */
  const dotT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glowS = (color, sx = 1, sy = 1, opacity = 0.6) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotT, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(sx, sy, 1); return s; };
  const glowAt = (parent, y, color, sx, sy, opacity) => { const s = glowS(color, sx, sy, opacity); s.position.y = y; parent.add(s); return s; };
  function pool(color, size, additive = true) {
    const N = 320, pos = new Float32Array(N * 3).fill(-99), vel = new Float32Array(N * 3), life = new Float32Array(N); let nx = 0; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotT, color, transparent: true, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
    const emit = (x, y, z, vx, vy, vz, l) => { const i = nx; nx = (nx + 1) % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; life[i] = l; };
    return { pts, emit, burst(x, y, z, n = 24, sp = 2.5, R = rnd('b' + x + y + z + n)) { for (let i = 0; i < n; i++) { const a = R() * 6.28, b = R() * 3.14; emit(x, y, z, Math.cos(a) * Math.sin(b) * sp, Math.cos(b) * sp + 0.6, Math.sin(a) * Math.sin(b) * sp, 0.5 + R() * 0.7); } },
      clear() { pos.fill(-99); life.fill(0); geo.attributes.position.needsUpdate = true; },
      step(dt, g = 0.8) { for (let i = 0; i < N; i++) if (life[i] > 0) { life[i] -= dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; vel[i * 3 + 1] -= dt * g; if (life[i] <= 0) pos[i * 3 + 1] = -99; } geo.attributes.position.needsUpdate = true; } };
  }
  // fx.sparks: light blue magic · fx.golds: warm sparkle · fx.puffs: soft white dust, smoke and snow
  const fx = { sparks: pool('#9ff5ff', 0.17), golds: pool('#ffd76a', 0.2), puffs: pool('#ffffff', 0.34, false) };
  const fxStep = dt => { fx.sparks.step(dt, 0.3); fx.golds.step(dt, 1.6); fx.puffs.step(dt, -0.25); };
  const fxClear = () => { for (const k in fx) fx[k].clear(); };
