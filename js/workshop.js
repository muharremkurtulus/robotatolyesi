/* Serbest Tasarım Atölyesi: öğrenci kendi robotunu LEGO parçalarıyla tasarlar.
   Parçayı seç → bir yüzeye tıkla (üstüne, yanına, altına takılır). R ile döndür.
   Tasarım bitince exportRobot() onu simülasyonda sürülebilen bir robota çevirir. */
RS.Workshop = (function () {
  const $ = id => document.getElementById(id);
  const P = () => RS.Parts;

  /* Atölye parça kataloğu: [şekil anahtarı, renkli mi] */
  const CATALOG = {
    brick: [['brick_1x1', 1], ['brick_1x2', 1], ['brick_1x4', 1], ['brick_2x2', 1], ['brick_2x4', 1], ['brick_2x6', 1], ['slope', 1], ['round', 1]],
    plate: [['plate_1x2', 1], ['plate_2x2', 1], ['plate_2x4', 1], ['plate_2x6', 1], ['plate_4x4', 1], ['plate_6x4', 1], ['plate_8x4', 1], ['plate_8x6', 1], ['plate_10x6', 1]],
    tech: [['wheel', 0], ['axle_6', 0], ['axle_8', 0], ['axle_10', 0], ['beam_5', 1], ['beam_8', 1], ['beam_12', 1], ['tbrick_3', 1], ['tbrick_4', 1], ['gearS', 0], ['gear', 0]],
    elec: [['hub', 0], ['motor', 0], ['dsensor', 0], ['csensor', 0], ['tsensor', 0]],
    deco: [['eyes', 0], ['antenna', 1], ['light', 1], ['cone', 1]]
  };
  const CAT_NAMES = { brick: 'Tuğla', plate: 'Plaka', tech: 'Teknik', elec: 'Elektronik', deco: 'Süsleme' };
  const COLOR_KEYS = ['kirmizi', 'mavi', 'acikmavi', 'sari', 'yesil', 'lime', 'turuncu', 'mor', 'beyaz', 'gri', 'koyugri', 'siyah'];
  const STAND_H = 1.88;

  let scene = null, active = false, cat = 'plate', color = 'kirmizi', sel = null, rot = 0, delMode = false;
  let recs = [], undo = [], ghost = null, ghostState = null, hoverRec = null, stand = null, ground = null;
  let onTest = null, onChange = null, wired = false;
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();

  const fullId = (key, colored) => {
    if (!colored) return key;
    if (/^(slope|round|antenna|light|cone)$/.test(key)) return key + '_' + color;
    return key + '_' + color;
  };
  const kindOf = id => P().get(id).kind;
  const isAxle = id => /^axle/.test(kindOf(id));
  const isRound = id => /^(wheel|gear|gearS)$/.test(kindOf(id));

  /* ---------- sahne ---------- */
  function makeScene() {
    scene = new THREE.Scene();
    RS.View.addLights(scene, 18);
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#5aa86a'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.arc(34, 34, 18, 0, 7); x.fill();
    x.fillStyle = '#69b878'; x.beginPath(); x.arc(32, 32, 17, 0, 7); x.fill();
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(32, 32); tex.encoding = THREE.sRGBEncoding;
    ground = new THREE.Mesh(new THREE.BoxGeometry(32, 0.6, 32), [0, 0, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), 0, 0, 0].map(m => m || new THREE.MeshStandardMaterial({ color: 0x4a9459 })));
    ground.position.y = -0.3; ground.receiveShadow = true; ground.userData.ground = true;
    scene.add(ground);
    // ön tarafı gösteren ok
    const arrow = new THREE.Group();
    const am = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), am); shaft.rotation.x = -Math.PI / 2; shaft.position.x = 2; arrow.add(shaft);
    const sh = new THREE.Shape(); sh.moveTo(0, 1.2); sh.lineTo(2, 0); sh.lineTo(0, -1.2); sh.lineTo(0, 1.2);
    const head = new THREE.Mesh(new THREE.ShapeGeometry(sh), am); head.rotation.x = -Math.PI / 2; head.position.x = 4; arrow.add(head);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({ map: P().labelTexture('ÖN', '#5aa86a', '#fff', 192, 72, 'bold 56px Nunito, Arial'), transparent: true }));
    lbl.rotation.x = -Math.PI / 2; lbl.position.set(2.2, 0.01, -1.4); arrow.add(lbl);
    arrow.position.set(9, 0.02, 0); scene.add(arrow);
    // kaldırma sehpası (robotun parçası değildir)
    stand = new THREE.Group();
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, STAND_H - 0.28, 1.4), P().mat(0xf7c815));
    col.position.y = (STAND_H - 0.28) / 2; col.castShadow = true; stand.add(col);
    const top = P().brick(2, 2, 0.28, 0xf7c815, { tile: true }); top.position.y = STAND_H - 0.28; stand.add(top);
    stand.userData.stand = true;
    scene.add(stand);
  }

  /* ---------- parça kutuları ---------- */
  const boxCache = {};
  function localBox(id, r) {
    const k = id + '@' + r;
    if (!boxCache[k]) {
      const o = P().make(id); o.rotation.y = r * Math.PI / 180; o.updateMatrixWorld(true);
      boxCache[k] = new THREE.Box3().setFromObject(o);
    }
    return boxCache[k];
  }
  function worldBox(rec) { return localBox(rec.id, rec.rot).clone().translate(rec.pos); }

  /* ---------- yerleştirme hesabı ---------- */
  const snap = (v, s = 0.5) => Math.round(v / s) * s;
  function recOf(obj) { while (obj) { if (obj.userData.rec) return obj.userData.rec; if (obj.userData.stand) return 'stand'; if (obj.userData.ground) return 'ground'; obj = obj.parent; } return null; }

  function pick(ev) {
    const el = RS.View.renderer.domElement, r = el.getBoundingClientRect();
    mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, RS.View.camera);
    const targets = [ground, stand, ...recs.map(x => x.obj)];
    const hits = ray.intersectObjects(targets, true).filter(h => h.object.isMesh && h.face && !(h.object.parent && h.object.parent === ghost));
    return hits[0] || null;
  }

  function placement(hit, id, r) {
    const target = recOf(hit.object);
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const p = hit.point;
    const b = localBox(id, r);
    const pos = new THREE.Vector3();
    const tBox = target && target !== 'ground' && target !== 'stand' ? worldBox(target) : (target === 'stand' ? new THREE.Box3().setFromObject(stand) : null);
    const tCenter = tBox ? tBox.getCenter(new THREE.Vector3()) : null;
    if (n.y > 0.6) {
      pos.set(snap(p.x), p.y - b.min.y, snap(p.z));
    } else if (n.y < -0.6) {
      pos.set(snap(p.x), p.y - b.max.y, snap(p.z));
    } else {
      const ax = Math.abs(n.x) > Math.abs(n.z) ? 'x' : 'z', other = ax === 'x' ? 'z' : 'x';
      const s = Math.sign(n[ax]);
      if (isAxle(id) && target && target.id && /^(beam|tbrick)/.test(kindOf(target.id))) {
        // aks delikten geçer: tüm yapının ortasına hizalanır, deliğin merkezine oturur
        const all = buildBox();
        pos[ax] = all ? snap((all.min[ax] + all.max[ax]) / 2) : p[ax];
        const L = Number(target.id.split('_')[1]);
        const base = tCenter[other] - (L - 1) / 2;
        pos[other] = base + Math.round(p[other] - base);
        pos.y = /^tbrick/.test(kindOf(target.id)) ? tBox.min.y + 0.78 : tCenter.y;
      } else {
        pos[ax] = p[ax] - (s > 0 ? b.min[ax] : b.max[ax]);
        if (isRound(id) && target && target.id && (isAxle(target.id) || kindOf(target.id) === 'motor')) {
          // tekerlek / dişli: aksın ya da motor milinin merkezine oturur
          pos.y = kindOf(target.id) === 'motor' ? tBox.min.y + 0.8 : tCenter.y;
          pos[other] = tCenter[other];
        } else if (isRound(id) || isAxle(id)) {
          pos.y = snap(p.y, 0.1); pos[other] = snap(p[other]);
        } else {
          pos.y = (tBox ? tBox.min.y : 0) - b.min.y;
          pos[other] = snap(p[other]);
        }
      }
    }
    if (pos.y + b.min.y < -0.01) pos.y = -b.min.y; // zeminin altına inmesin
    // çakışma kontrolü
    const gb = b.clone().translate(pos).expandByScalar(-0.07);
    let ok = true;
    if (!isAxle(id)) {
      for (const o of recs) {
        if (isAxle(o.id)) continue;
        if (worldBox(o).expandByScalar(-0.07).intersectsBox(gb)) { ok = false; break; }
      }
      if (ok && new THREE.Box3().setFromObject(stand).expandByScalar(-0.05).intersectsBox(gb)) ok = false;
    }
    return { pos, ok };
  }

  function buildBox() {
    if (!recs.length) return null;
    const bb = new THREE.Box3();
    recs.forEach(r => bb.union(worldBox(r)));
    return bb;
  }

  /* ---------- hayalet ---------- */
  const gOk = new THREE.MeshStandardMaterial({ color: 0x19d36b, transparent: true, opacity: 0.55, emissive: 0x19d36b, emissiveIntensity: 0.5, depthWrite: false });
  const gBad = new THREE.MeshStandardMaterial({ color: 0xff4040, transparent: true, opacity: 0.5, emissive: 0xff2020, emissiveIntensity: 0.5, depthWrite: false });
  function makeGhost() {
    if (ghost) scene.remove(ghost);
    ghost = null;
    if (!sel) return;
    ghost = P().make(sel);
    ghost.rotation.y = rot * Math.PI / 180;
    ghost.traverse(o => { if (o.isMesh) { o.material = gOk; o.castShadow = false; o.raycast = () => { }; } if (o.isLineSegments) o.visible = false; });
    ghost.visible = false;
    scene.add(ghost);
  }

  function onMove(ev) {
    if (!active) return;
    const hit = pick(ev);
    setHover(null);
    if (delMode) {
      const r = hit && recOf(hit.object);
      if (r && r.obj) setHover(r);
      return;
    }
    if (!ghost || !hit) { if (ghost) ghost.visible = false; ghostState = null; return; }
    const pl = placement(hit, sel, rot);
    ghost.position.copy(pl.pos); ghost.visible = true;
    ghost.traverse(o => { if (o.isMesh) o.material = pl.ok ? gOk : gBad; });
    ghostState = pl;
  }

  function setHover(r) {
    if (hoverRec && hoverRec !== r) hoverRec.obj.traverse(o => { if (o.isMesh && o.userData.m0) { o.material = o.userData.m0; delete o.userData.m0; } });
    hoverRec = r;
    if (r) r.obj.traverse(o => { if (o.isMesh && !o.userData.m0) { o.userData.m0 = o.material; o.material = gBad; } });
  }

  let down = null;
  function onDown(ev) { if (active && ev.button === 0) down = { x: ev.clientX, y: ev.clientY }; }
  function onUp(ev) {
    if (!active || !down) return;
    const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5;
    down = null;
    if (moved) return;
    if (delMode) {
      const hit = pick(ev); const r = hit && recOf(hit.object);
      if (r && r.obj) { setHover(null); removeRec(r, true); RS.Audio.ui.trash(); }
      return;
    }
    if (!sel) { RS.App.toast('Önce aşağıdaki kutudan bir parça seç 👇'); return; }
    if (!ghostState) return;
    if (!ghostState.ok) { RS.Audio.ui.wrong(); RS.App.toast('Burada başka bir parça var! Başka bir yere tak.', 'bad'); return; }
    addRec(sel, rot, ghostState.pos, true);
    RS.Audio.ui.snap();
    onMove(ev);
  }

  function addRec(id, r, pos, record) {
    const obj = P().make(id);
    obj.rotation.y = r * Math.PI / 180;
    obj.position.copy(pos);
    const rec = { id, rot: r, pos: pos.clone(), obj };
    obj.userData.rec = rec;
    scene.add(obj);
    recs.push(rec);
    if (record) undo.push({ t: 'add', rec });
    changed();
    return rec;
  }
  function removeRec(rec, record) {
    scene.remove(rec.obj);
    recs = recs.filter(r => r !== rec);
    if (record) undo.push({ t: 'del', rec });
    changed();
  }
  function undoLast() {
    const a = undo.pop();
    if (!a) return;
    if (a.t === 'add') removeRec(a.rec, false);
    else { scene.add(a.rec.obj); recs.push(a.rec); changed(); }
    RS.Audio.ui.click();
  }

  /* ---------- durum / kontrol listesi ---------- */
  function analyze() {
    const count = k => recs.filter(r => kindOf(r.id) === k).length;
    const motors = count('motor'), wheels = recs.filter(r => kindOf(r.id) === 'wheel');
    const bb = buildBox();
    let grounded = false;
    if (bb && wheels.length) {
      const wMin = Math.min(...wheels.map(w => worldBox(w).min.y));
      grounded = wMin - bb.min.y < 0.15;
    }
    return {
      hub: count('hub') > 0, motors, wheels: wheels.length, grounded,
      dist: count('dsensor') > 0, color: count('csensor') > 0, tilt: count('tsensor') > 0, n: recs.length
    };
  }

  function changed() {
    const a = analyze();
    const li = (ok, txt, warn) => `<li class="${ok ? 'ok' : warn ? 'warn' : ''}">${ok ? '✅' : warn ? '⚠️' : '⬜'} ${txt}</li>`;
    $('wsChecklist').innerHTML =
      li(a.hub, 'Akıllı Hub (robotun beyni)') +
      li(a.motors > 0, a.motors > 1 ? `${a.motors} motor` : 'En az 1 motor') +
      li(a.wheels >= 2, a.wheels ? `${a.wheels} tekerlek` : 'Tekerlekler') +
      li(a.grounded, a.wheels ? (a.grounded ? 'Tekerlekler yere basıyor' : 'Tekerlekler yere değmiyor!') : 'Tekerlekler yere basmalı', a.wheels && !a.grounded) +
      `<li class="opt">📡 Mesafe ${a.dist ? '✔' : '–'} &nbsp; 🎨 Renk ${a.color ? '✔' : '–'} &nbsp; 📐 Eğim ${a.tilt ? '✔' : '–'}</li>`;
    $('wsType').innerHTML = a.motors >= 2
      ? '🚜 <b>Paletli robot</b>: A motoru sol (−) tekerlekleri, B motoru sağ tekerlekleri döndürür.'
      : a.motors === 1 ? '🚗 <b>Araba robot</b>: motor bütün tekerlekleri döndürür.' : '🔧 Motor ekleyince robotun hareket edebilir.';
    $('wsCount').textContent = a.n + ' parça';
    if (onChange) onChange(serialize());
  }

  /* ---------- dışa aktarma ---------- */
  function serialize() { return recs.map(r => ({ id: r.id, p: [r.pos.x, r.pos.y, r.pos.z].map(v => Math.round(v * 1000) / 1000), r: r.rot })); }
  function load(list) {
    recs.forEach(r => scene.remove(r.obj));
    recs = []; undo = [];
    (list || []).forEach(o => addRec(o.id, o.r || 0, new THREE.Vector3(...o.p), false));
    changed();
  }

  function exportRobot(name) {
    const a = analyze();
    const bb = buildBox();
    const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, y0 = bb.min.y;
    const steps = recs.map(r => {
      const k = kindOf(r.id);
      const st = { part: r.id, pos: [r.pos.x - cx, r.pos.y - y0, r.pos.z - cz], rot: r.rot };
      if (k === 'wheel' || k === 'gearS' || k === 'gear') st.group = (r.pos.z - cz) < 0 ? 'wl' : 'wr';
      if (k === 'tsensor') st.group = 'tilt';
      return st;
    });
    const wheels = recs.filter(r => kindOf(r.id) === 'wheel');
    const zs = wheels.map(w => w.pos.z - cz);
    const track = zs.length ? Math.max(4, Math.max(...zs) - Math.min(...zs)) : 6;
    const ds = recs.find(r => kindOf(r.id) === 'dsensor'), cs = recs.find(r => kindOf(r.id) === 'csensor');
    const sensors = [];
    if (a.dist) sensors.push('dist'); if (a.color) sensors.push('color'); if (a.tilt) sensors.push('tilt');
    const halfX = (bb.max.x - bb.min.x) / 2, halfZ = (bb.max.z - bb.min.z) / 2;
    const MOTOR = ['motor_on', 'motor_off', 'motor_for', 'motor_power', 'motor_dir'];
    return {
      id: 'custom', no: 0, custom: true, name: name || 'Benim Robotum', concept: 'Serbest Tasarım', color: '#22b866', icon: '🛠️',
      type: a.motors >= 2 ? 'tank' : 'car', motors: Math.max(1, Math.min(2, a.motors)), sensors,
      radius: Math.max(2.5, Math.max(halfX, halfZ) * 0.92),
      distFront: ds ? worldBox(ds).max.x - cx : 4, distY: ds ? worldBox(ds).getCenter(new THREE.Vector3()).y - y0 : 3,
      colorFront: cs ? cs.pos.x - cx : 3, track,
      noDrive: !(a.motors > 0 && a.wheels > 0 && a.grounded),
      steps, learn: [], missions: [], extras: [],
      blocks: [...MOTOR, 'wait_time', ...(a.dist ? ['wait_dist'] : []), ...(a.color ? ['wait_color'] : []), ...(a.tilt ? ['wait_tilt'] : []), 'repeat', 'light', 'sound', 'display'],
      free: {
        start: { x: -12, z: 0, yaw: 0 },
        zones: [{ x: 4, z: -8, w: 5, d: 5, color: 'yesil' }, { x: 12, z: 8, w: 5, d: 5, color: 'mavi' }, { x: -4, z: 9, w: 6, d: 3, color: 'kirmizi' }, { x: 8, z: 0, w: 2, d: 8, color: 'sari' }],
        walls: [{ x: 18, z: 0, w: 2, d: 14, h: 3, color: 'kirmizi' }, { x: -2, z: -12, w: 8, d: 2, h: 2, color: 'mor' }]
      }
    };
  }

  /* ---------- arayüz ---------- */
  function renderTray() {
    $('wsCats').innerHTML = Object.keys(CATALOG).map(k => `<button data-c="${k}" class="${k === cat ? 'on' : ''}">${CAT_NAMES[k]}</button>`).join('');
    $('wsCats').querySelectorAll('button').forEach(b => b.onclick = () => { cat = b.dataset.c; RS.Audio.ui.click(); renderTray(); });
    $('wsColors').innerHTML = COLOR_KEYS.map(k => `<button data-k="${k}" class="${k === color ? 'on' : ''}" title="${P().COLORS[k].tr}" style="background:#${P().COLORS[k].hex.toString(16).padStart(6, '0')}"></button>`).join('');
    $('wsColors').querySelectorAll('button').forEach(b => b.onclick = () => {
      color = b.dataset.k; RS.Audio.ui.click();
      if (sel) { const it = currentItem(); if (it && it[1]) { sel = fullId(it[0], 1); makeGhost(); } }
      renderTray();
    });
    const tray = $('wsTray'); tray.innerHTML = '';
    CATALOG[cat].forEach(([key, colored]) => {
      const id = fullId(key, colored);
      const b = document.createElement('button');
      b.className = 'titem' + (sel === id ? ' right' : '');
      b.innerHTML = `<img src="${P().thumb(id)}" alt=""><div class="tname">${P().get(id).name.replace(/ \(.+\)$/, '')}</div>`;
      b.onclick = () => { sel = sel === id ? null : id; selKey = key; delMode = false; updateTools(); RS.Audio.ui.pick(); makeGhost(); renderTray(); };
      tray.appendChild(b);
    });
  }
  let selKey = null;
  function currentItem() { for (const c in CATALOG) for (const it of CATALOG[c]) if (it[0] === selKey) return it; return null; }
  function updateTools() {
    $('wsDel').classList.toggle('on', delMode);
    $('viewport').style.cursor = delMode ? 'not-allowed' : sel ? 'crosshair' : '';
    if (ghost) ghost.visible = false;
  }
  function rotate() { rot = (rot + 90) % 360; RS.Audio.ui.click(); makeGhost(); }

  function wire() {
    if (wired) return; wired = true;
    const el = RS.View.renderer.domElement;
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('contextmenu', e => { if (!active) return; e.preventDefault(); const h = pick(e); const r = h && recOf(h.object); if (r && r.obj) { removeRec(r, true); RS.Audio.ui.trash(); } });
    window.addEventListener('keydown', e => {
      if (!active || e.target.tagName === 'INPUT') return;
      if (e.key === 'r' || e.key === 'R') rotate();
      if (e.key === 'Escape') { sel = null; delMode = false; makeGhost(); renderTray(); updateTools(); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undoLast(); }
      if (e.key === 'Delete' || e.key === 'Backspace') { delMode = !delMode; updateTools(); }
    });
    $('wsRot').onclick = rotate;
    $('wsDel').onclick = () => { delMode = !delMode; if (delMode) { sel = null; makeGhost(); renderTray(); } RS.Audio.ui.click(); updateTools(); };
    $('wsUndo').onclick = undoLast;
  }

  function start(designParts, cbs = {}) {
    onTest = cbs.onTest; onChange = cbs.onChange;
    if (!scene) makeScene();
    active = true;
    wire();
    RS.View.setScene(scene, { cam: [16, 13, 18], target: [0, 1.5, 0], minDist: 6, maxDist: 70, onFrame: null });
    load(designParts || []);
    renderTray();
    makeGhost();
    updateTools();
  }
  function stop() { active = false; setHover(null); if (ghost) ghost.visible = false; $('viewport').style.cursor = ''; }

  return {
    start, stop, load, serialize, exportRobot, analyze, undoLast,
    clear() { recs.forEach(r => scene.remove(r.obj)); recs = []; undo = []; changed(); },
    thumb(robot) { const sk = RS.Builder.assemble(robot); return P().renderThumb(sk.root); }
  };
})();
