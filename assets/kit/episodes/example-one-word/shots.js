  /* The robot who knew one word: a worked example. One function per shot in timeline.json; lt is seconds into the shot.
     Each function places everything it needs, every frame. Times come from the voice (cut, line), never from fixed numbers. */
  const { pip, nova } = C;
  const rock = prop('rock'), mark = prop(g => g.add(label('?', { size: 0.7 }))), heart = prop(g => g.add(label('♥', { color: '#ff5d8f', size: 0.6 })));

  // 1. Pip found a robot in the park. It only knew one word. / "Hello."
  film.fns.find = (lt, shot) => { useSet('park'); sky('day', [0, 0, 0], 12); const c0 = line('find', 1).at - 0.1;
    put(nova, 1.2, 0, 0.3, -0.7);
    if (lt < c0) { travel(pip, [-4.5, 0.3], [-0.4, 0.3], lt / (c0 * 0.75)); pip.lookAt = [1.2, 1.2, 0.3]; nova.lookAt = [pip.root.position.x, 1, 2.5]; wideShot(0.4, 0.3, lt / c0, { dist: 6.4, height: 1.3, lookY: 0.95 }); }
    else { put(nova, 1.2, 0, 0.3, -0.25); nova.film = (P, t) => POSE.wave(P, t); closeUp(nova, (lt - c0) / (shot.dur - c0)); } };

  // 2. It said hello to a tree. To the pond. To one very confused rock.
  film.fns.hello = (lt, shot) => { useSet('park'); sky('day', [0, 0, 0], 14); const a = cut('hello', 0.36), b = cut('hello', 0.58);
    nova.film = (P, t) => POSE.wave(P, t);
    if (lt < a) { put(nova, -2.6, 0, -2.0, -0.9); nova.lookAt = [-4, 3, -4]; wideShot(-3.1, -2.6, lt / a, { dist: 6.5, height: 1.4, lookY: 1.9 }); }
    else if (lt < b) { put(nova, 4.4, 0, -1.6, 0.5 + Math.PI); nova.lookAt = [6, 0, -5.5]; wideShot(5.0, -3.0, (lt - a) / (b - a), { dist: 7.5, height: 2.6, lookY: 0.6 }); }
    else { put(nova, 0.8, 0, 1.0, 0.75); at(rock, 2.0, 0, 0.8, 0.4, 0.9); nova.lookAt = [2.0, 0.3, 2.2]; const k = prog(lt, b + 0.5, 0.3); at(mark, 2.0, 0.75 + k * 0.3, 0.8, 0, Math.max(0.001, k)); wideShot(1.35, 0.9, (lt - b) / (shot.dur - b), { dist: 5.6, height: 1.2, lookY: 0.75 }); } };

  // 3. So Pip taught it a second word. / "Goodbye."
  film.fns.teach = (lt, shot) => { useSet('park'); sky('day', [0, 0, 0], 12); const c0 = line('teach', 1).at - 0.1;
    put(pip, -0.5, 0, 0.3, 0.7); put(nova, 0.7, 0, 0.3, -0.6);
    if (lt < c0) { pip.film = P => POSE.point(P); pip.lookAt = [0.7, 1.3, 1.6]; nova.lookAt = [-0.5, 1.0, 2.2]; twoShot(pip, nova, lt / c0); }
    else { put(pip, -0.5, 0, 0.3, 0.15); pip.film = (P, t) => POSE.wave(P, t); hide(nova); closeUp(pip, (lt - c0) / (shot.dur - c0)); } };

  // 4. The robot waved. Pip walked home. And the robot walked right behind.
  film.fns.follow = (lt, shot) => { useSet('town'); sky('sunset', [0, 0, 2.5], 14); const a = cut('follow', 0.3), k = lt / shot.dur, x = -5 + k * 7;
    if (lt < a) { useSet('park'); sky('day', [0, 0, 0], 12); put(nova, 0.7, 0, 0.3, -0.2); nova.film = (P, t) => POSE.wave(P, t); closeUp(nova, lt / a); return; }
    travel(pip, [x, 2.5], [x + 1, 2.5], 0.5); travel(nova, [x - 1.6, 2.5], [x - 0.6, 2.5], 0.5); pip.lookAt = lt > cut('follow', 0.8) ? [x - 0.8, 1, 5] : null;
    shotCam([x - 0.6, 1.3, 9.0, x - 0.3, 0.85, 2.5], [x - 0.1, 1.3, 8.7, x - 0.3, 0.85, 2.5], k, 40); };

  // 5. "Hello."
  film.fns.door = (lt, shot) => { useSet('town'); sky('sunset', [0, 0, -3], 12);
    put(nova, 0.9, 0, -3.2, Math.PI - 0.5); nova.film = (P, t) => POSE.wave(P, t); put(pip, -0.1, 0, -4.2, 0.4); pip.film = P => POSE.awe(P); pip.lookAt = [0.9, 1.2, -3.2];
    put(nova, 0.9, 0, -3.2, 0.2); closeUp(nova, lt / shot.dur, { side: 0.3 }); };

  // 6. Now it knows three words. Can you guess the third?
  film.fns.third = (lt, shot) => { useSet('town'); sky('sunset', [0, 0, -3], 12); const b = cut('third', 0.45), k = prog(lt, b, 0.4);
    put(pip, -0.45, 0, -3.4, 0.5); put(nova, 0.55, 0, -3.4, -0.45); pip.film = P => { POSE.arms(P); P.head = [0, 0, 0.12]; }; pip.lookAt = [0.55, 1.3, -2.2]; nova.lookAt = [-0.45, 0.95, -1.6];
    if (lt > b) { nova.film = P => POSE.hug(P); at(heart, 0.05, 1.75 + k * 0.25 + Math.sin(lt * 3) * 0.03, -3.3, 0, Math.max(0.001, k)); once('pop', true, () => fx.golds.burst(0.05, 1.8, -3.3, 30, 2.2)); }
    twoShot(pip, nova, lt / shot.dur, { dist: 4.6 }); };
