/* İnşa modu: parça kutusundan doğru parçayı bul, hayalet konuma tak.
   Ayrıca robotun tam modelini oluşturan assemble() burada. */
RS.Builder = (function () {
  const P = () => RS.Parts;

  /* Robotun parça gruplarını (kol, eğim, tekerlekler) hazırlayan iskelet */
  function skeleton(robot) {
    const root = new THREE.Group();
    const sk = { root, wl: [], wr: [], mg: [], arm: null, tilt: null, hubLight: null, colorRing: null };
    if (robot.pivot) {
      sk.arm = new THREE.Group();
      sk.arm.position.set(...robot.pivot);
      root.add(sk.arm);
    }
    return sk;
  }

  function placePart(sk, robot, step, obj) {
    obj.rotation.y = (step.rot || 0) * Math.PI / 180;
    let parent = sk.root;
    const pos = new THREE.Vector3(...step.pos);
    if (step.group === 'arm' && sk.arm) {
      parent = sk.arm; pos.sub(sk.arm.position);
    } else if (step.group === 'tilt') {
      sk.tilt = new THREE.Group();
      sk.tilt.position.copy(pos);
      sk.root.add(sk.tilt);
      parent = sk.tilt; pos.set(0, 0, 0);
    }
    obj.position.copy(pos);
    parent.add(obj);
    if (step.group === 'wl') sk.wl.push(obj);
    if (step.group === 'wr') sk.wr.push(obj);
    if (step.group === 'mg') sk.mg.push(obj);
    if (obj.userData.lightMat) sk.hubLight = obj.userData.lightMat;
    if (obj.userData.ringMat) sk.colorRing = obj.userData.ringMat;
    return { parent, pos };
  }

  function assemble(robot) {
    const sk = skeleton(robot);
    robot.steps.forEach(st => placePart(sk, robot, st, P().make(st.part)));
    return sk;
  }

  const robotThumbs = {};
  function robotThumb(robot) {
    if (!robotThumbs[robot.id]) {
      const sk = assemble(robot);
      if (robot.type === 'gate') sk.arm.rotation.x = 0;
      robotThumbs[robot.id] = P().renderThumb(sk.root, robot.type === 'gate' ? [-0.9, 0.8, 1.3] : [1, 0.8, 1.3]);
    }
    return robotThumbs[robot.id];
  }

  /* ---------------- İnşa sahnesi ---------------- */
  let stand = null;
  let scene, sk, robot, stepIdx, inventory, ghost, arrow, busy, onDone, filter = 'all', turntable = false;
  const $ = id => document.getElementById(id);

  function makeScene() {
    scene = new THREE.Scene();
    scene.background = null;
    RS.View.addLights(scene, 14);
    // çalışma masası
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(12, 12.6, 0.8, 64), new THREE.MeshStandardMaterial({ color: 0x2f6bff, roughness: 0.6 }));
    mat.position.y = -0.4; mat.receiveShadow = true; scene.add(mat);
    const top = new THREE.Mesh(new THREE.CircleGeometry(11.3, 64), new THREE.MeshStandardMaterial({ color: 0xf4f7fc, roughness: 0.8 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.01; top.receiveShadow = true; scene.add(top);
    const grid = new THREE.GridHelper(22, 22, 0xbfcbe0, 0xdae2ef);
    grid.position.y = 0.02; grid.material.transparent = true; grid.material.opacity = 0.6;
    scene.add(grid);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.12 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.8; floor.receiveShadow = true; scene.add(floor);
    // ok işareti
    arrow = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 20), new THREE.MeshStandardMaterial({ color: 0xffc928, emissive: 0xff9a00, emissiveIntensity: 0.4 }));
    cone.rotation.x = Math.PI; arrow.add(cone);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 12), cone.material);
    stick.position.y = 1.1; arrow.add(stick);
    scene.add(arrow);
  }

  function ghostify(obj) {
    const gm = new THREE.MeshStandardMaterial({ color: 0x19d36b, transparent: true, opacity: 0.5, emissive: 0x19d36b, emissiveIntensity: 0.6, depthWrite: false });
    const lm = new THREE.LineBasicMaterial({ color: 0x0a8f43, transparent: true, opacity: 0.9 });
    obj.traverse(o => {
      if (o.isMesh) { o.material = gm; o.castShadow = false; }
      if (o.isLineSegments) o.material = lm;
    });
    obj.userData.gm = gm;
    return obj;
  }

  function start(r, doneCb) {
    robot = r; onDone = doneCb; stepIdx = 0; busy = false; turntable = false;
    if (!scene) makeScene();
    if (sk) scene.remove(sk.root);
    sk = skeleton(robot);
    scene.add(sk.root);
    // şaseyi tutan kaldırma sehpası (gerçekte de araba yapılırken altına destek konur)
    if (stand) { scene.remove(stand); stand = null; }
    if (!robot.noStand) {
      const st = Object.assign({ x: 0, w: 3, h: 1.88 }, robot.stand || {});
      const ch = st.h - 0.58;
      stand = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(st.w + 0.6, 0.3, 2.6), RS.Parts.mat(0x3a4152));
      base.position.y = 0.15; base.castShadow = base.receiveShadow = true; stand.add(base);
      const col = new THREE.Mesh(new THREE.BoxGeometry(st.w * 0.6, ch, 1.2), RS.Parts.mat(0xf7c815));
      col.position.y = 0.3 + ch / 2; col.castShadow = true; stand.add(col);
      const top = RS.Parts.brick(st.w, 2, 0.28, 0xf7c815, { tile: true });
      top.position.y = st.h - 0.28; stand.add(top);
      stand.position.x = st.x;
      scene.add(stand);
    }
    // envanter: gerekli + şaşırtıcı parçalar
    const counts = {};
    robot.steps.forEach(s => counts[s.part] = (counts[s.part] || 0) + 1);
    robot.extras.forEach(id => counts[id] = (counts[id] || 0) + 1 + (Math.random() < 0.3 ? 1 : 0));
    inventory = Object.keys(counts).map(id => ({ id, qty: counts[id] })).sort(() => Math.random() - 0.5);
    $('buildDone').classList.add('hidden');
    renderTray();
    RS.View.setScene(scene, { cam: [12, 7, 15], target: [0, 1.6, 0], minDist: 8, maxDist: 60, onFrame: frame });
    showStep();
  }

  function frame(dt) {
    const t = performance.now() / 1000;
    if (ghost) {
      ghost.userData.gm.opacity = 0.5 + Math.sin(t * 5) * 0.2;
      const wp = new THREE.Vector3(); ghost.getWorldPosition(wp);
      const box = new THREE.Box3().setFromObject(ghost);
      arrow.position.set(wp.x, box.max.y + 1.4 + Math.sin(t * 4) * 0.35, wp.z);
      arrow.visible = true;
    } else arrow.visible = false;
    if (turntable) sk.root.rotation.y += dt * 0.6;
  }

  function showStep() {
    const total = robot.steps.length;
    $('stepTotal').textContent = total;
    $('buildProgress').style.width = (stepIdx / total * 100) + '%';
    if (ghost) { ghost.parent.remove(ghost); ghost = null; }
    if (stepIdx >= total) return finish();
    const st = robot.steps[stepIdx];
    const def = P().get(st.part);
    $('stepNo').textContent = stepIdx + 1;
    $('stepTitle').textContent = st.title || 'Parçayı tak';
    $('needImg').src = P().thumb(st.part);
    $('needName').textContent = def.name;
    $('needTip').textContent = def.tip || '';
    ghost = ghostify(P().make(st.part));
    placePart(sk, robot, st, ghost);
    // hayaletin gruptan kaydını geri al (tekerlek listeleri)
    sk.wl = sk.wl.filter(o => o !== ghost); sk.wr = sk.wr.filter(o => o !== ghost); sk.mg = sk.mg.filter(o => o !== ghost);
  }

  function categorize(id) {
    const k = P().get(id).kind;
    if (/^(hub|motor|dsensor|csensor|tsensor)$/.test(k)) return 'elec';
    if (/^(axle|beam|gear|wheel)/.test(k)) return 'tech';
    if (/^(brick|plate)/.test(k)) return 'brick';
    return 'deco';
  }

  function renderTray() {
    const cats = [['all', 'Hepsi'], ['brick', 'Tuğla & Plaka'], ['tech', 'Teknik'], ['elec', 'Elektronik'], ['deco', 'Süsleme']];
    $('trayFilter').innerHTML = cats.map(([k, l]) => `<button data-f="${k}" class="${filter === k ? 'on' : ''}">${l}</button>`).join('');
    $('trayFilter').querySelectorAll('button').forEach(b => b.onclick = () => { filter = b.dataset.f; RS.Audio.ui.click(); renderTray(); });
    const tray = $('tray');
    tray.innerHTML = '';
    let n = 0;
    inventory.forEach(item => {
      if (filter !== 'all' && categorize(item.id) !== filter) return;
      n += item.qty;
      const b = document.createElement('button');
      b.className = 'titem' + (item.qty <= 0 ? ' empty' : '');
      b.innerHTML = `<img src="${P().thumb(item.id)}" alt=""><div class="tname">${P().get(item.id).name}</div><span class="tq">×${item.qty}</span>`;
      b.onclick = () => pick(item, b);
      tray.appendChild(b);
    });
    $('trayCount').textContent = inventory.reduce((a, i) => a + i.qty, 0) + ' parça';
  }

  function hintFor(wrongId, rightId) {
    const w = P().get(wrongId), r = P().get(rightId);
    if (w.kind === r.kind && w.colorKey !== r.colorKey) return 'Şekli doğru ama rengi farklı! 🎨';
    if (w.colorKey && w.colorKey === r.colorKey) return 'Rengi doğru ama şekli farklı! 🔍';
    if (categorize(wrongId) !== categorize(rightId)) {
      const names = { elec: 'Elektronik', tech: 'Teknik', brick: 'Tuğla & Plaka', deco: 'Süsleme' };
      return `Bu parça değil. İpucu: “${names[categorize(rightId)]}” bölümüne bak!`;
    }
    return 'Bu parça değil, resme dikkatlice bak! 👀';
  }

  function pick(item, btn) {
    if (busy || stepIdx >= robot.steps.length) return;
    const st = robot.steps[stepIdx];
    if (item.id !== st.part) {
      RS.Audio.ui.wrong();
      btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
      RS.App.toast(hintFor(item.id, st.part), 'bad');
      return;
    }
    item.qty--;
    RS.Audio.ui.pick();
    btn.classList.add('right');
    setTimeout(renderTray, 250);
    attach(st);
  }

  function attach(st) {
    busy = true;
    const obj = P().make(st.part);
    const { pos } = placePart(sk, robot, st, obj);
    if (ghost) { ghost.parent.remove(ghost); ghost = null; }
    const from = pos.clone().add(new THREE.Vector3(0, 9, 0));
    const t0 = performance.now(), dur = 520;
    obj.position.copy(from);
    obj.scale.setScalar(1.15);
    const anim = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      // düşüş + küçük sekme
      const e = k < 0.75 ? Math.pow(k / 0.75, 2) : 1 - Math.sin((k - 0.75) / 0.25 * Math.PI) * 0.08;
      obj.position.lerpVectors(from, pos, Math.min(e, 1.0));
      if (k >= 0.75) obj.position.y = pos.y + Math.sin((k - 0.75) / 0.25 * Math.PI) * 0.5;
      obj.scale.setScalar(1.15 - 0.15 * k);
      if (k < 1) requestAnimationFrame(anim);
      else {
        obj.position.copy(pos); obj.scale.setScalar(1);
        RS.Audio.ui.snap();
        flash(obj);
        stepIdx++;
        busy = false;
        showStep();
      }
    };
    anim();
  }

  function flash(obj) {
    const mats = [];
    obj.traverse(o => { if (o.isMesh && o.material && o.material.emissive) mats.push(o.material); });
    const uniq = [...new Set(mats)];
    const saved = uniq.map(m => [m.emissive.getHex(), m.emissiveIntensity]);
    uniq.forEach(m => { m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.5; });
    setTimeout(() => uniq.forEach((m, i) => { m.emissive.setHex(saved[i][0]); m.emissiveIntensity = saved[i][1]; }), 160);
  }

  function removeStand() {
    if (!stand) return;
    const s = stand, t0 = performance.now();
    const a = () => {
      const k = Math.min(1, (performance.now() - t0) / 700);
      s.position.y = -2.4 * k * k;
      if (k < 1) requestAnimationFrame(a); else { scene.remove(s); if (stand === s) stand = null; }
    };
    RS.Audio.ui.whoosh();
    a();
  }

  function finish() {
    removeStand();
    $('buildProgress').style.width = '100%';
    $('stepTitle').textContent = 'Tamamlandı! 🎉';
    $('needName').textContent = robot.name;
    $('needImg').src = robotThumb(robot);
    $('needTip').textContent = 'Robotun hazır!';
    turntable = true;
    RS.Audio.ui.buildDone();
    RS.App.confetti();
    RS.View.flyTo([14, 10, 16], [0, 2.5, 0], 1.2);
    setTimeout(() => $('buildDone').classList.remove('hidden'), 900);
    if (onDone) onDone();
  }

  function focus() {
    if (!ghost) return;
    const wp = new THREE.Vector3(); ghost.getWorldPosition(wp);
    RS.View.flyTo([wp.x + 10, wp.y + 9, wp.z + 12], [wp.x, wp.y, wp.z]);
  }

  function skip() {
    if (busy || stepIdx >= robot.steps.length) return;
    const st = robot.steps[stepIdx];
    const item = inventory.find(i => i.id === st.part && i.qty > 0);
    if (item) item.qty--;
    renderTray();
    attach(st);
  }

  return { assemble, robotThumb, start, focus, skip };
})();
