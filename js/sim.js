/* 3D arena simülasyonu: robot fiziği, sensörler, görev kontrolü */
RS.Sim = (function () {
  const COLOR = {
    kirmizi: { hex: 0xe53935, css: '#e53935', tr: 'Kırmızı' },
    turuncu: { hex: 0xff8a1f, css: '#ff8a1f', tr: 'Turuncu' },
    sari: { hex: 0xfdd835, css: '#fdd835', tr: 'Sarı' },
    yesil: { hex: 0x34b35a, css: '#34b35a', tr: 'Yeşil' },
    mavi: { hex: 0x1e88e5, css: '#1e88e5', tr: 'Mavi' },
    mor: { hex: 0x8e5bd8, css: '#8e5bd8', tr: 'Mor' },
    beyaz: { hex: 0xffffff, css: '#ffffff', tr: 'Beyaz' },
    kapali: { hex: 0x333844, css: '#333844', tr: 'Kapalı' },
    yok: { hex: 0x9aa3b2, css: '#9aa3b2', tr: 'Yok' }
  };
  const TILT_TR = { yok: 'Düz', ileri: 'İleri ▲', geri: 'Geri ▼', sol: 'Sol ◀', sag: 'Sağ ▶' };
  const TABLE_W = 48, TABLE_D = 32;
  const MAXV = 5;           // güç 10'da birim/sn
  const ARM_SPEED = 120;    // güç 10'da derece/sn

  let scene, arenaGroup, robotObj = null, sk = null, robot = null, mission = null, mode = 'mission';
  let baseSpec = null, arena = null, S = null, waiters = [], running = false;
  let beam, beamHit, colorSpot, follow = false, showBeams = true, hudTimer = 0;
  let labels = [], speechEl = null, finished = false;
  const $ = id => document.getElementById(id);
  let onResult = null;

  /* ---------- sahne ---------- */
  function studTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#dfe4ec'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(0,0,0,0.07)'; x.beginPath(); x.arc(33, 34, 19, 0, 7); x.fill();
    x.fillStyle = '#e9edf3'; x.beginPath(); x.arc(32, 32, 18, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; x.beginPath(); x.arc(32, 32, 15, 3.6, 5.4); x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(TABLE_W, TABLE_D); t.anisotropy = 8;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function makeScene() {
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xdfe8f6, 90, 200);
    RS.View.addLights(scene, 34);
    const table = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W + 4, 2, TABLE_D + 4), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.7 }));
    table.position.y = -1.01; table.receiveShadow = true; scene.add(table);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(TABLE_W, TABLE_D), new THREE.MeshStandardMaterial({ map: studTexture(), roughness: 0.75 }));
    plate.rotation.x = -Math.PI / 2; plate.receiveShadow = true; scene.add(plate);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xcfd9ea, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -6; floor.receiveShadow = true; scene.add(floor);
    // kenar duvarları
    const border = [
      { x: 0, z: -TABLE_D / 2 - 0.5, w: TABLE_W + 2, d: 1 }, { x: 0, z: TABLE_D / 2 + 0.5, w: TABLE_W + 2, d: 1 },
      { x: -TABLE_W / 2 - 0.5, z: 0, w: 1, d: TABLE_D }, { x: TABLE_W / 2 + 0.5, z: 0, w: 1, d: TABLE_D }
    ];
    border.forEach(b => {
      const m = RS.Parts.brick(b.w, b.d, 1.2, 0x2f6bff);
      m.position.set(b.x, 0, b.z); scene.add(m);
    });
    arenaGroup = new THREE.Group(); scene.add(arenaGroup);
    // sensör ışını
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x31f28b, transparent: true, opacity: 0.55, depthWrite: false }));
    beam.rotation.z = Math.PI / 2;
    scene.add(beam);
    beamHit = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshBasicMaterial({ color: 0x31f28b, transparent: true, opacity: 0.8 }));
    scene.add(beamHit);
    colorSpot = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }));
    colorSpot.rotation.x = -Math.PI / 2;
    scene.add(colorSpot);
  }

  function clearArena() {
    while (arenaGroup.children.length) arenaGroup.remove(arenaGroup.children[0]);
    labels.forEach(l => l.el.remove()); labels = [];
  }

  function flagModel(color = 0x34b35a) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 8), RS.Parts.mat(0xdddddd));
    pole.position.y = 3; pole.castShadow = true; g.add(pole);
    const c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#1d2742'; x.fillRect(i * 8, j * 8, 8, 8); }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    fl.position.set(1.3, 5.1, 0); fl.castShadow = true; g.add(fl);
    g.userData.flag = fl;
    return g;
  }

  function carModel(colorHex) {
    const g = new THREE.Group();
    const body = RS.Parts.brick(5, 3, 1.2, colorHex); body.position.y = 0.7; g.add(body);
    const cab = RS.Parts.brick(2, 3, 1.2, 0xffffff); cab.position.set(-0.6, 1.9, 0); g.add(cab);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 2.6), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.7, roughness: 0.1 }));
    glass.position.set(0.45, 2.5, 0); g.add(glass);
    [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]].forEach(([x, z]) => {
      const w = RS.Parts.make('wheel'); w.scale.setScalar(0.5); w.position.set(x, 0.7, z); g.add(w);
    });
    const hl = RS.Parts.make('light_sari'); hl.rotation.z = -Math.PI / 2; hl.position.set(2.5, 1.3, 0.9); g.add(hl);
    const hl2 = hl.clone(); hl2.position.z = -0.9; g.add(hl2);
    return g;
  }

  function addLabel(text, pos, cls = 'zone-label') {
    const el = document.createElement('div'); el.className = cls; el.textContent = text;
    $('vpOverlay').appendChild(el);
    labels.push({ el, pos });
  }

  function buildArena() {
    clearArena();
    (arena.zones || []).forEach(z => {
      const c = COLOR[z.color] || COLOR.yesil;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.d), new THREE.MeshStandardMaterial({ color: c.hex, roughness: 0.6, transparent: !!z.target, opacity: z.target ? 0.85 : 1 }));
      m.rotation.x = -Math.PI / 2; m.position.set(z.x, 0.03, z.z); m.receiveShadow = true;
      arenaGroup.add(m);
      if (z.target) {
        const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(z.w, 0.01, z.d)), new THREE.LineBasicMaterial({ color: 0xffffff }));
        edge.position.set(z.x, 0.05, z.z); arenaGroup.add(edge);
      }
      if (z.label) addLabel(z.label, new THREE.Vector3(z.x, 0.5, z.z));
    });
    (arena.walls || []).forEach(w => {
      const m = RS.Parts.brick(w.w, w.d, w.h || 2.4, (RS.Parts.COLORS[w.color] || RS.Parts.COLORS.kirmizi).hex);
      m.position.set(w.x, 0, w.z); arenaGroup.add(m);
    });
    (arena.flags || []).forEach(f => { const fl = flagModel(); fl.position.set(f.x, 0, f.z); arenaGroup.add(fl); });
    if (arena.road) {
      const rz = arena.start.z - 7;
      arena.roadZ = rz;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(TABLE_W, 7), new THREE.MeshStandardMaterial({ color: 0x3c4150, roughness: 0.9 }));
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, rz); road.receiveShadow = true; arenaGroup.add(road);
      for (let x = -TABLE_W / 2 + 1; x < TABLE_W / 2; x += 4) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        d.rotation.x = -Math.PI / 2; d.position.set(x, 0.04, rz); arenaGroup.add(d);
      }
      const gx = arena.start.x + robot.pivot[0];
      const stop = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 7), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      stop.rotation.x = -Math.PI / 2; stop.position.set(gx - 1.5, 0.045, rz); arenaGroup.add(stop);
      const park = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshStandardMaterial({ color: 0x34b35a, transparent: true, opacity: 0.25 }));
      park.rotation.x = -Math.PI / 2; park.position.set(16, 0.03, rz); arenaGroup.add(park);
      addLabel('OTOPARK', new THREE.Vector3(16, 0.5, rz));
    }
  }

  /* ---------- durum ---------- */
  function freshState() {
    const st = arena.start;
    S = {
      t: 0, x: st.x, z: st.z, yaw: (st.yaw || 0), v: 0, w: 0,
      motors: [{ on: false, power: 8, dir: 1 }, { on: false, power: 8, dir: 1 }],
      arm: 0, armOpen: false, gateCloses: 0, carsPassed: 0, cars: [], carQueue: [],
      light: 'mavi', lightHistory: [], sounds: 0, displays: [], displayText: '',
      tilt: S ? S.tilt : 'yok', dist: 10, color: 'yok',
      collided: false, ended: false, endT: 0, stopped: true, vars: {},
      zones: arena.zones || [],
      inZone(z) { return Math.abs(this.x - z.x) <= z.w / 2 && Math.abs(this.z - z.z) <= z.d / 2; }
    };
    if (robot.type === 'gate') {
      const sched = (mode === 'mission' && mission.cars) ? mission.cars.slice() : [];
      S.carQueue = sched;
      S.carsEvery = mode === 'free' ? (arena.carsEvery || 7) : 0;
      S.nextCar = mode === 'free' ? 1 : null;
    }
  }

  function load(r, m, md) {
    if (!scene) makeScene();
    robot = r; mission = m; mode = md;
    baseSpec = md === 'free' ? r.free : m.arena;
    if (robotObj) scene.remove(robotObj);
    sk = RS.Builder.assemble(robot);
    robotObj = sk.root;
    scene.add(robotObj);
    if (speechEl) speechEl.remove();
    speechEl = document.createElement('div'); speechEl.className = 'speech hidden';
    $('vpOverlay').appendChild(speechEl);
    arena = null;
    prepareArena(true);
    RS.View.setScene(scene, { cam: camHome(), target: [0, 0, 0], minDist: 10, maxDist: 110, onFrame: frame });
    renderHudSkeleton();
  }

  function camHome() { return robot && robot.type === 'gate' ? [-26, 24, 30] : [0, 36, 36]; }

  function prepareArena(newLayout) {
    if (S && S.cars) S.cars.forEach(c => arenaGroup.remove(c.obj));
    if (newLayout || !arena) {
      arena = JSON.parse(JSON.stringify(baseSpec));
      if (baseSpec.randomize) baseSpec.randomize(arena);
      buildArena();
    }
    freshState();
    finished = false;
    syncVisuals(0);
  }

  /* ---------- fizik ---------- */
  const fwd = () => ({ x: Math.cos(S.yaw), z: -Math.sin(S.yaw) });
  function mSpeed(i) { const m = S.motors[i]; return m.on ? m.dir * m.power / 10 : 0; }

  function allWalls() {
    const w = (arena.walls || []).map(o => ({ x: o.x, z: o.z, w: o.w, d: o.d }));
    w.push({ x: 0, z: -TABLE_D / 2 - 0.5, w: TABLE_W + 2, d: 1 }, { x: 0, z: TABLE_D / 2 + 0.5, w: TABLE_W + 2, d: 1 },
      { x: -TABLE_W / 2 - 0.5, z: 0, w: 1, d: TABLE_D }, { x: TABLE_W / 2 + 0.5, z: 0, w: 1, d: TABLE_D });
    return w;
  }

  function hitsWall(x, z, r) {
    for (const w of allWalls()) {
      const cx = Math.max(w.x - w.w / 2, Math.min(x, w.x + w.w / 2));
      const cz = Math.max(w.z - w.d / 2, Math.min(z, w.z + w.d / 2));
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
    }
    return false;
  }

  function rayDist(ox, oz, dx, dz) {
    let best = Infinity;
    for (const w of allWalls()) {
      const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, z0 = w.z - w.d / 2, z1 = w.z + w.d / 2;
      let tmin = -Infinity, tmax = Infinity;
      if (Math.abs(dx) < 1e-9) { if (ox < x0 || ox > x1) continue; }
      else { let a = (x0 - ox) / dx, b = (x1 - ox) / dx; if (a > b) [a, b] = [b, a]; tmin = Math.max(tmin, a); tmax = Math.min(tmax, b); }
      if (Math.abs(dz) < 1e-9) { if (oz < z0 || oz > z1) continue; }
      else { let a = (z0 - oz) / dz, b = (z1 - oz) / dz; if (a > b) [a, b] = [b, a]; tmin = Math.max(tmin, a); tmax = Math.min(tmax, b); }
      if (tmax >= Math.max(tmin, 0) && tmin < best) best = Math.max(0, tmin);
    }
    return best;
  }

  function physics(dt) {
    if (robot.type === 'gate') return gatePhysics(dt);
    let v, w = 0;
    if (robot.type === 'tank') {
      const vl = mSpeed(0) * MAXV, vr = mSpeed(1) * MAXV;
      v = (vl + vr) / 2; w = (vr - vl) / robot.track;
      S.wheelL = vl; S.wheelR = vr;
    } else { v = mSpeed(0) * MAXV; S.wheelL = S.wheelR = v; }
    if (robot.noDrive) {
      if ((v || w) && !S.warnedDrive) { S.warnedDrive = true; RS.App.toast('Motor dönüyor ama robot gidemiyor: tekerlekler yere basmıyor ya da motor/tekerlek eksik! 🛞', 'bad'); }
      S.v = S.w = 0; S.stopped = true; return;
    }
    S.v = v; S.w = w;
    S.stopped = Math.abs(v) < 1e-4 && Math.abs(w) < 1e-4;
    if (S.stopped) return;
    const ny = S.yaw + w * dt;
    const nx = S.x + Math.cos(ny) * v * dt, nz = S.z - Math.sin(ny) * v * dt;
    if (hitsWall(nx, nz, robot.radius)) {
      if (!S.collided) { RS.Audio.ui.bump(); RS.View.shake(1); }
      S.collided = true;
      S.motors.forEach(m => m.on = false);
      S.v = S.w = 0; S.stopped = true; S.wheelL = S.wheelR = 0;
      return;
    }
    S.x = nx; S.z = nz; S.yaw = ny;
  }

  function gatePhysics(dt) {
    S.stopped = true;
    const prev = S.arm;
    S.arm = Math.max(0, Math.min(90, S.arm + mSpeed(0) * ARM_SPEED * dt));
    S.armMoving = Math.abs(S.arm - prev) > 1e-4;
    if (S.arm >= 60) S.armOpen = true;
    if (S.armOpen && S.arm < 10) { S.armOpen = false; S.gateCloses++; }
    // arabalar
    const gx = arena.start.x + robot.pivot[0];
    const stopLine = gx - 1.5;
    if (running || mode === 'free') {
      while (S.carQueue.length && S.t >= S.carQueue[0]) { S.carQueue.shift(); spawnCar(); }
      if (S.carsEvery && S.t >= S.nextCar) { spawnCar(); S.nextCar = S.t + S.carsEvery; }
    }
    S.cars.forEach((c, i) => {
      const ahead = S.cars[i - 1];
      let target = c.x + 5 * dt;
      const front = c.x + 2.5;
      if (!c.committed && S.arm < 70 && front <= stopLine + 0.01) target = Math.min(target, stopLine - 2.5);
      if (front > stopLine + 0.05 && S.arm >= 70) c.committed = true;
      if (ahead && !ahead.gone) target = Math.min(target, ahead.x - 6.5);
      c.moving = target > c.x + 1e-4;
      c.x = Math.max(c.x, target);
      c.obj.position.x = c.x;
      c.obj.children.forEach(ch => { if (ch.userData.partId === 'wheel') ch.rotation.z -= (c.moving ? 5 : 0) * dt / 0.7; });
      if (!c.passed && c.x - 2.5 > gx + 0.6) { c.passed = true; S.carsPassed++; RS.Audio.program.bip(); }
      if (c.x > TABLE_W / 2 + 6) { c.gone = true; arenaGroup.remove(c.obj); }
    });
    S.cars = S.cars.filter(c => !c.gone);
  }

  const CAR_COLORS = [0xd3221b, 0x1660d6, 0xf7c815, 0x22a04f, 0xff7d14, 0x8752d6];
  function spawnCar() {
    const obj = carModel(CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)]);
    const c = { x: -TABLE_W / 2 - 4, obj, passed: false, committed: false };
    const last = S.cars[S.cars.length - 1];
    if (last && last.x - 6.5 < c.x) c.x = last.x - 6.5;
    obj.position.set(c.x, 0, arena.roadZ);
    arenaGroup.add(obj);
    S.cars.push(c);
  }

  function sensors() {
    if (robot.sensors.includes('dist')) {
      if (robot.type === 'gate') {
        const sx = arena.start.x - 2.8;
        let d = 10;
        S.cars.forEach(c => { if (c.passed) return; const front = c.x + 2.5; if (front > sx + 6) return; d = Math.min(d, Math.max(0, sx - front)); });
        S.distRaw = d;
        S.dist = Math.max(0, Math.min(10, Math.round(d)));
      } else {
        const f = fwd(), off = robot.distFront || 4;
        const d = rayDist(S.x + f.x * off, S.z + f.z * off, f.x, f.z);
        S.distRaw = d;
        S.dist = Math.max(0, Math.min(10, Math.round(d)));
      }
    }
    if (robot.sensors.includes('color')) {
      const f = fwd(), off = robot.colorFront || 4;
      const px = S.x + f.x * off, pz = S.z + f.z * off;
      let col = 'yok';
      (arena.zones || []).forEach(z => { if (Math.abs(px - z.x) <= z.w / 2 && Math.abs(pz - z.z) <= z.d / 2) col = z.color; });
      S.color = col; S.colorPos = { x: px, z: pz };
    }
  }

  /* ---------- bekleyiciler (yorumlayıcı için) ---------- */
  function resolveWaiters() {
    waiters = waiters.filter(w => {
      let ok = false;
      try { ok = w.cond(); } catch (e) { ok = true; }
      if (ok) w.resolve(true);
      return !ok;
    });
  }
  function waitUntil(cond) { return new Promise(res => waiters.push({ cond, resolve: res })); }
  function waitTime(s) { const end = S.t + s; return waitUntil(() => S.t >= end - 1e-6); }
  function waitFrame() { let n = 0; return waitUntil(() => ++n > 1); }
  function cancelWaiters() { waiters.forEach(w => w.resolve(false)); waiters = []; }

  /* ---------- kare döngüsü ---------- */
  function frame(dt) {
    if (!S) return;
    if (running || (mode === 'free' && robot.type === 'gate')) S.t += dt;
    physics(dt);
    sensors();
    resolveWaiters();
    if (running && mode === 'mission' && !finished) evaluate();
    syncVisuals(dt);
    let motorLevel = 0;
    if (robot.type === 'gate') motorLevel = S.armMoving ? Math.abs(mSpeed(0)) : 0;
    else motorLevel = Math.max(Math.abs(mSpeed(0)), robot.motors > 1 ? Math.abs(mSpeed(1)) : 0) * (S.stopped ? 0 : 1);
    RS.Audio.setMotor(motorLevel);
    hudTimer += dt;
    if (hudTimer > 0.08) { hudTimer = 0; updateHud(); }
    positionLabels();
  }

  function evaluate() {
    let res = null;
    try { res = mission.check(S); } catch (e) { console.error(e); }
    if (res === 'success') return finish(true);
    if (S.collided) return finish(false, 'Çarptın! 💥 Robot engele çarptı. Kodunu değiştirip tekrar dene.');
    if (S.t > (mission.timeLimit || 40)) return finish(false, 'Süre doldu ⏰ ' + (mission.endFail || ''));
    if (S.ended && robot.type !== 'gate') {
      if (!S.endT) S.endT = S.t;
      // program bitti ama robot hâlâ hareket ediyorsa bekleme süresi tanı
      if (S.t - S.endT > 1.0) return finish(false, mission.endFail || 'Görev tamamlanmadı.');
    }
  }

  function finish(ok, msg) {
    finished = true;
    if (onResult) onResult(ok, msg);
  }

  const tmpV = new THREE.Vector3();
  function syncVisuals(dt) {
    robotObj.position.set(S.x, 0, S.z);
    robotObj.rotation.y = S.yaw;
    const r = 1.4;
    sk.wl.forEach(w => w.rotation.z -= (S.wheelL || 0) * dt / r);
    sk.wr.forEach(w => w.rotation.z -= (S.wheelR || 0) * dt / r);
    // motor dişlisi aks dişlisinin tersine döner
    sk.mg.forEach(g => g.rotation.z += (S.wheelR || 0) * dt / r);
    if (sk.arm) sk.arm.rotation.x = S.arm * Math.PI / 180;
    if (sk.tilt) {
      const tz = { ileri: -0.4, geri: 0.4 }[S.tilt] || 0, tx = { sol: -0.4, sag: 0.4 }[S.tilt] || 0;
      sk.tilt.rotation.z += (tz - sk.tilt.rotation.z) * Math.min(1, dt * 12);
      sk.tilt.rotation.x += (tx - sk.tilt.rotation.x) * Math.min(1, dt * 12);
    }
    if (sk.hubLight) {
      const c = COLOR[S.light] || COLOR.kapali;
      sk.hubLight.color.setHex(c.hex); sk.hubLight.emissive.setHex(c.hex);
      sk.hubLight.emissiveIntensity = S.light === 'kapali' ? 0.05 : 0.9;
    }
    // mesafe ışını
    const hasDist = robot.sensors.includes('dist');
    beam.visible = beamHit.visible = hasDist && showBeams;
    if (hasDist && showBeams) {
      let p0, p1;
      const len = Math.max(0.05, Math.min(S.distRaw ?? 10, 10));
      if (robot.type === 'gate') {
        p0 = new THREE.Vector3(arena.start.x - 2.9, 1.0, arena.start.z - 1.5);
        p1 = new THREE.Vector3(p0.x - len, 1.0, arena.roadZ);
      } else {
        const f = fwd(), off = robot.distFront || 4, y = robot.distY || (robot.type === 'tank' ? 2.9 : 4.5);
        p0 = new THREE.Vector3(S.x + f.x * off, y, S.z + f.z * off);
        p1 = new THREE.Vector3(p0.x + f.x * len, y, p0.z + f.z * len);
      }
      const L = p0.distanceTo(p1);
      beam.scale.set(1, Math.max(0.05, L), 1);
      beam.position.copy(p0).add(p1).multiplyScalar(0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      beamHit.position.copy(p1);
      const near = (S.dist ?? 10) < 4;
      beam.material.color.setHex(near ? 0xff4d4d : 0x31f28b); beamHit.material.color.copy(beam.material.color);
      beamHit.visible = showBeams && (S.distRaw ?? 99) <= 10;
    }
    const hasColor = robot.sensors.includes('color');
    colorSpot.visible = hasColor;
    if (hasColor && S.colorPos) {
      colorSpot.position.set(S.colorPos.x, 0.06, S.colorPos.z);
      const c = COLOR[S.color] || COLOR.yok;
      colorSpot.material.color.setHex(S.color === 'yok' ? 0xffffff : c.hex);
      if (sk.colorRing) { sk.colorRing.emissive.setHex(S.color === 'yok' ? 0xffffff : c.hex); }
    }
    // takip kamerası
    if (follow && robot.type !== 'gate') {
      const f = fwd();
      const cam = RS.View.camera, ctl = RS.View.controls;
      tmpV.set(S.x - f.x * 18, 13, S.z - f.z * 18);
      cam.position.lerp(tmpV, Math.min(1, dt * 3));
      ctl.target.lerp(tmpV.set(S.x + f.x * 4, 1.5, S.z + f.z * 4), Math.min(1, dt * 4));
    }
  }

  function positionLabels() {
    labels.forEach(l => {
      const p = RS.View.project(l.pos);
      l.el.style.left = p.x + 'px'; l.el.style.top = p.y + 'px';
      l.el.style.display = p.vis ? '' : 'none';
    });
    if (speechEl && S && S.displayText) {
      const p = RS.View.project(new THREE.Vector3(S.x, robot.type === 'tank' ? 9 : 7.5, S.z));
      speechEl.style.left = p.x + 'px'; speechEl.style.top = p.y + 'px';
      speechEl.textContent = S.displayText;
      speechEl.classList.remove('hidden');
    } else if (speechEl) speechEl.classList.add('hidden');
  }

  /* ---------- HUD ---------- */
  function renderHudSkeleton() {
    const cells = [];
    cells.push(cell('mA', robot.motors > 1 ? 'Motor A (sol)' : 'Motor A'));
    if (robot.motors > 1) cells.push(cell('mB', 'Motor B (sağ)'));
    if (robot.sensors.includes('dist')) cells.push(cell('dist', '📡 Mesafe'));
    if (robot.sensors.includes('color')) cells.push(cell('color', '🎨 Renk'));
    if (robot.sensors.includes('tilt')) cells.push(cell('tilt', '📐 Eğim'));
    if (robot.type === 'gate') { cells.push(cell('arm', '🚧 Kol açısı')); cells.push(cell('cars', '🚗 Geçen araba')); }
    cells.push(cell('light', '💡 Hub ışığı'));
    cells.push(cell('time', '⏱️ Süre'));
    cells.push(cell('disp', '📟 Ekran', true));
    $('hud').innerHTML = cells.join('');
    $('tiltPad').classList.toggle('hidden', !robot.sensors.includes('tilt'));
    updateHud();
  }
  function cell(k, label, wide) { return `<div class="hcell${wide ? ' wide' : ''}"><div class="hl">${label}</div><div class="hv" id="h_${k}">–</div></div>`; }
  function setH(k, html) { const e = $('h_' + k); if (e && e.innerHTML !== html) e.innerHTML = html; }
  function motorHtml(i) {
    const m = S.motors[i];
    const on = m.on;
    return `<span>${m.dir > 0 ? '↻' : '↺'} ${m.power}</span><span class="bar"><i style="width:${on ? m.power * 10 : 0}%;background:${on ? '#4ad991' : '#666'}"></i></span>`;
  }
  function updateHud() {
    if (!S) return;
    setH('mA', motorHtml(0));
    if (robot.motors > 1) setH('mB', motorHtml(1));
    setH('dist', `${S.dist} <span class="bar"><i style="width:${S.dist * 10}%;background:${S.dist < 4 ? '#ff6b6b' : '#4ad991'}"></i></span>`);
    const cc = COLOR[S.color] || COLOR.yok;
    setH('color', `<span class="swatch" style="background:${cc.css}"></span>${cc.tr}`);
    setH('tilt', TILT_TR[S.tilt] || 'Düz');
    setH('arm', Math.round(S.arm) + '°');
    setH('cars', S.carsPassed + (mission && mission.carsGoal && mode === 'mission' ? ' / ' + mission.carsGoal : ''));
    const lc = COLOR[S.light] || COLOR.kapali;
    setH('light', `<span class="swatch" style="background:${lc.css}"></span>${lc.tr}`);
    setH('time', S.t.toFixed(1) + ' sn');
    setH('disp', S.displayText ? escapeHtml(S.displayText) : '<span style="opacity:.4">boş</span>');
  }
  const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- yorumlayıcıya açılan arayüz ---------- */
  function portIdx(port) {
    if (robot.motors < 2) return [0];
    return port === 'A' ? [0] : port === 'B' ? [1] : [0, 1];
  }
  const api = {
    motors(port) { return portIdx(port).map(i => S.motors[i]); },
    setLight(c) { S.light = c; S.lightHistory.push(c); },
    sound(s) { (RS.Audio.program[s] || RS.Audio.program.bip)(); S.sounds++; },
    display(t) { S.displayText = String(t); S.displays.push(String(t)); },
    waitTime, waitUntil, waitFrame,
    get dist() { return S.dist; }, get color() { return S.color; }, get tilt() { return S.tilt; },
    get type() { return robot.type; },
    turnTime(deg) {
      const v = Math.max(0.1, S.motors[0].power / 10 * MAXV);
      return (deg * Math.PI / 180) / (2 * v / robot.track);
    }
  };

  function startRun() {
    prepareArena(false);
    running = true;
  }
  function stopRun() {
    running = false;
    cancelWaiters();
    if (S) { S.motors.forEach(m => m.on = false); }
    RS.Audio.setMotor(0);
  }
  function programEnded() { if (S) S.ended = true; }
  function resetPose() { stopRun(); prepareArena(!!baseSpec.randomize); }

  return {
    load, api, startRun, stopRun, programEnded, resetPose, COLOR,
    set onResult(f) { onResult = f; },
    setTilt(t) { if (S) S.tilt = t; },
    get state() { return S; },
    get running() { return running; },
    toggleFollow() { follow = !follow; if (!follow) RS.View.flyTo(camHome(), [0, 0, 0]); return follow; },
    toggleBeams() { showBeams = !showBeams; return showBeams; },
    camReset() { follow = false; RS.View.flyTo(camHome(), [0, 0, 0]); },
    unload() { stopRun(); labels.forEach(l => l.el.remove()); labels = []; if (speechEl) speechEl.classList.add('hidden'); }
  };
})();
