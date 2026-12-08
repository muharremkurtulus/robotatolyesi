/* 3D yapı parçaları: tuğlalar, plakalar, akıllı hub, motor, sensörler, tekerlekler...
   Birim: 1 = bir "stud" aralığı. Tuğla yüksekliği 1.2, plaka 0.4.
   Tuğla/plaka/sensör orijini: alt-orta. Tekerlek/aks/kiriş orijini: merkez. */
RS.Parts = (function () {
  const COLORS = {
    kirmizi: { hex: 0xd3221b, tr: 'kırmızı' },
    mavi: { hex: 0x1660d6, tr: 'mavi' },
    acikmavi: { hex: 0x4fb4e6, tr: 'açık mavi' },
    sari: { hex: 0xf7c815, tr: 'sarı' },
    yesil: { hex: 0x22a04f, tr: 'yeşil' },
    lime: { hex: 0x9ccf2a, tr: 'fıstık yeşili' },
    turuncu: { hex: 0xff7d14, tr: 'turuncu' },
    mor: { hex: 0x8752d6, tr: 'mor' },
    beyaz: { hex: 0xf3f4f3, tr: 'beyaz' },
    gri: { hex: 0xa5aab0, tr: 'açık gri' },
    koyugri: { hex: 0x5c616a, tr: 'koyu gri' },
    siyah: { hex: 0x26292f, tr: 'siyah' }
  };

  const matCache = {};
  function mat(hex, opts = {}) {
    const key = hex + JSON.stringify(opts);
    if (!matCache[key]) {
      matCache[key] = new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.34, metalness: 0.02 }, opts));
    }
    return matCache[key];
  }
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16 });
  const studGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 16);
  const geoCache = {};
  function boxGeo(w, h, d) {
    const k = [w, h, d].join(',');
    if (!geoCache[k]) geoCache[k] = new THREE.BoxGeometry(w, h, d);
    return geoCache[k];
  }

  function addBox(g, w, h, d, m, x = 0, y = 0, z = 0, edges = true) {
    const mesh = new THREE.Mesh(boxGeo(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    if (edges) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeMat);
      mesh.add(e);
    }
    g.add(mesh);
    return mesh;
  }
  function addCyl(g, rt, rb, h, m, x, y, z, seg = 20, rot = null) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  }
  function studs(g, w, d, y, m, skip) {
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
      const x = -w / 2 + 0.5 + i, z = -d / 2 + 0.5 + j;
      if (skip && skip(x, z)) continue;
      const s = new THREE.Mesh(studGeo, m);
      s.position.set(x, y + 0.09, z);
      s.castShadow = true;
      g.add(s);
    }
  }

  function labelTexture(text, bg = '#2b3040', fg = '#fff', w = 128, h = 128, font = 'bold 84px Nunito, Arial') {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 4);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  /* ---------- temel parçalar ---------- */
  function brick(w, d, h, colorHex, opts = {}) {
    const g = new THREE.Group();
    const m = mat(colorHex, opts.transparent ? { transparent: true, opacity: 0.7 } : {});
    addBox(g, w - 0.03, h - 0.02, d - 0.03, m, 0, h / 2, 0);
    if (!opts.tile) studs(g, w, d, h, m);
    return g;
  }

  function hub() {
    const g = new THREE.Group();
    const white = mat(COLORS.beyaz.hex), dark = mat(0x3a4152), blue = mat(0x2c6fd8);
    addBox(g, 5.96, 2.38, 3.96, white, 0, 1.19, 0);
    addBox(g, 3.0, 0.14, 3.3, dark, 1.3, 2.43, 0);
    studs(g, 6, 4, 2.38, white, (x) => x > -0.2);
    // yeşil düğme + ışık halkası
    addCyl(g, 0.62, 0.62, 0.28, mat(0x2fc26a), 1.3, 2.56, 0, 24);
    const lightMat = new THREE.MeshStandardMaterial({ color: 0x2f6bff, emissive: 0x2f6bff, emissiveIntensity: 0.9, roughness: 0.3 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.13, 10, 32), lightMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(1.3, 2.52, 0);
    g.add(ring);
    // bağlantı noktaları A ve B (arka yüz, -x)
    ['A', 'B'].forEach((L, i) => {
      const lm = new THREE.MeshStandardMaterial({ map: labelTexture(L, '#2b3040'), roughness: 0.5 });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), lm);
      p.position.set(-3.0, 1.1, i === 0 ? 1.0 : -1.0); p.rotation.y = -Math.PI / 2;
      g.add(p);
    });
    // yan şerit
    addBox(g, 6.0, 0.3, 4.0, blue, 0, 0.15, 0, false);
    g.userData.lightMat = lightMat;
    return g;
  }

  function motor() {
    const g = new THREE.Group();
    const white = mat(COLORS.beyaz.hex), dark = mat(0x3a4152);
    addBox(g, 3.96, 1.58, 1.96, white, 0, 0.79, 0);
    studs(g, 4, 2, 1.58, white);
    addCyl(g, 0.78, 0.78, 0.3, dark, 2.1, 0.8, 0, 24, [0, 0, Math.PI / 2]);
    addBox(g, 0.5, 0.2, 0.62, mat(0x26292f), 2.3, 0.8, 0, false);
    addBox(g, 0.5, 0.62, 0.2, mat(0x26292f), 2.3, 0.8, 0, false);
    addCyl(g, 0.16, 0.16, 0.8, mat(0x26292f), -2.3, 0.6, 0, 10, [0, 0, Math.PI / 2]);
    addBox(g, 0.1, 0.8, 1.6, mat(0x2c6fd8), -2.0, 0.8, 0, false);
    return g;
  }

  function dsensor() {
    const g = new THREE.Group();
    const white = mat(COLORS.beyaz.hex), dark = mat(0x343a4a);
    addBox(g, 1.96, 1.18, 2.96, white, 0, 0.59, 0);
    studs(g, 2, 3, 1.18, white);
    addBox(g, 0.12, 0.9, 2.5, dark, 1.0, 0.6, 0, false);
    const lens = mat(0x14243f, { roughness: 0.1, metalness: 0.3 });
    [-0.62, 0.62].forEach(z => {
      addCyl(g, 0.38, 0.38, 0.14, lens, 1.08, 0.6, z, 20, [0, 0, Math.PI / 2]);
      addCyl(g, 0.1, 0.1, 0.16, mat(0x9fd8ff, { emissive: 0x4fa8ff, emissiveIntensity: 0.6 }), 1.12, 0.7, z + 0.1, 10, [0, 0, Math.PI / 2]);
    });
    return g;
  }

  function csensor() {
    const g = new THREE.Group();
    const white = mat(COLORS.beyaz.hex), dark = mat(0x26292f);
    addBox(g, 1.96, 1.18, 1.96, white, 0, 0.59, 0);
    studs(g, 2, 2, 1.18, white);
    addCyl(g, 0.6, 0.6, 0.14, dark, 0, -0.05, 0, 24);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.8 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = -0.13;
    g.add(ring);
    addBox(g, 0.1, 0.6, 1.2, mat(0x13b39a), 1.0, 0.6, 0, false);
    g.userData.ringMat = ringMat;
    return g;
  }

  function tsensor() {
    const g = new THREE.Group();
    const white = mat(COLORS.beyaz.hex);
    addBox(g, 1.96, 1.18, 1.96, white, 0, 0.59, 0);
    const sh = new THREE.Shape();
    sh.moveTo(0.75, 0); sh.lineTo(-0.1, 0.6); sh.lineTo(-0.1, 0.25); sh.lineTo(-0.7, 0.25);
    sh.lineTo(-0.7, -0.25); sh.lineTo(-0.1, -0.25); sh.lineTo(-0.1, -0.6); sh.lineTo(0.75, 0);
    const ar = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), mat(0xff7d14));
    ar.rotation.x = -Math.PI / 2; ar.position.y = 1.19;
    g.add(ar);
    addBox(g, 0.1, 0.6, 1.2, mat(0xff7d14), 1.0, 0.6, 0, false);
    return g;
  }

  function wheel() {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.0, 32), mat(0x1d1f24, { roughness: 0.85 }));
    tire.rotation.x = Math.PI / 2; tire.castShadow = true;
    g.add(tire);
    // diş izleri
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      const t = new THREE.Mesh(boxGeo(0.25, 0.12, 1.02), mat(0x15171b, { roughness: 0.9 }));
      t.position.set(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0); t.rotation.z = a + Math.PI / 2;
      g.add(t);
    }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 1.06, 24), mat(COLORS.gri.hex));
    rim.rotation.x = Math.PI / 2; g.add(rim);
    const holeM = mat(0x3a3f48);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.08, 10), holeM);
      h.rotation.x = Math.PI / 2; h.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0);
      g.add(h);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 12), mat(COLORS.koyugri.hex));
    cap.rotation.x = Math.PI / 2; g.add(cap);
    return g;
  }

  function axle(len) {
    const g = new THREE.Group();
    const m = mat(0x7d838c);
    addBox(g, 0.26, 0.1, len, m, 0, 0, 0, false);
    addBox(g, 0.1, 0.26, len, m, 0, 0, 0, false);
    return g;
  }

  function beam(len, colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex), hole = mat(0x22252b);
    addBox(g, len - 1, 0.96, 0.8, m, 0, 0, 0);
    [-(len - 1) / 2, (len - 1) / 2].forEach(x => addCyl(g, 0.48, 0.48, 0.8, m, x, 0, 0, 20, [Math.PI / 2, 0, 0]));
    for (let i = 0; i < len; i++) {
      addCyl(g, 0.24, 0.24, 0.82, hole, -(len - 1) / 2 + i, 0, 0, 12, [Math.PI / 2, 0, 0]);
    }
    return g;
  }

  function gear(colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex);
    addCyl(g, 1.2, 1.2, 0.45, m, 0, 0, 0, 32, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2;
      const t = new THREE.Mesh(boxGeo(0.28, 0.32, 0.45), m);
      t.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0); t.rotation.z = a; t.castShadow = true;
      g.add(t);
    }
    addCyl(g, 0.22, 0.22, 0.5, mat(0x22252b), 0, 0, 0, 10, [Math.PI / 2, 0, 0]);
    return g;
  }

  function gearSmall(colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex);
    addCyl(g, 0.66, 0.66, 0.45, m, 0, 0, 0, 24, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const t = new THREE.Mesh(boxGeo(0.22, 0.26, 0.45), m);
      t.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0); t.rotation.z = a; t.castShadow = true;
      g.add(t);
    }
    // dönüşü görünür kılan işaret
    addBox(g, 0.12, 0.5, 0.47, mat(0xffffff), 0, 0.3, 0, false);
    addCyl(g, 0.16, 0.16, 0.5, mat(0x22252b), 0, 0, 0, 10, [Math.PI / 2, 0, 0]);
    return g;
  }

  /* Delikli teknik tuğla: yüksekliği 1.56, delik merkezi alttan 0.78 */
  function tbrick(len, colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex), hole = mat(0x22252b);
    addBox(g, len - 0.03, 1.54, 0.97, m, 0, 0.78, 0);
    studs(g, len, 1, 1.56, m);
    for (let i = 0; i < len; i++) addCyl(g, 0.26, 0.26, 0.99, hole, -(len - 1) / 2 + i, 0.78, 0, 12, [Math.PI / 2, 0, 0]);
    return g;
  }

  function round2(colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex);
    addCyl(g, 0.98, 0.98, 1.18, m, 0, 0.59, 0, 28);
    studs(g, 2, 2, 1.18, m);
    return g;
  }

  function slope2(colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex);
    const sh = new THREE.Shape();
    sh.moveTo(-1, 0); sh.lineTo(1, 0); sh.lineTo(1, 0.35); sh.lineTo(0, 1.2); sh.lineTo(-1, 1.2); sh.lineTo(-1, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.96, bevelEnabled: false });
    geo.translate(0, 0, -0.98);
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
    g.add(mesh);
    studs(g, 2, 2, 1.2, m, (x) => x > 0);
    return g;
  }

  function cone(colorHex) {
    const g = new THREE.Group();
    const m = mat(colorHex);
    addCyl(g, 0.22, 0.48, 1.18, m, 0, 0.59, 0, 20);
    studs(g, 1, 1, 1.18, m);
    return g;
  }

  function eyes() {
    const g = new THREE.Group();
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#f7c815'; x.fillRect(0, 0, 256, 128);
    [72, 184].forEach(cx => {
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, 64, 46, 0, 7); x.fill();
      x.fillStyle = '#1b1e26'; x.beginPath(); x.arc(cx + 8, 68, 24, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 15, 58, 8, 0, 7); x.fill();
    });
    const face = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.35 });
    const y = mat(COLORS.sari.hex);
    // +x yüzüne göz baskısı (BoxGeometry yüz sırası: +x,-x,+y,-y,+z,-z)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.97, 1.18, 1.97), [face, y, y, y, y, y]);
    mesh.position.y = 0.59; mesh.castShadow = true;
    g.add(mesh);
    studs(g, 1, 2, 1.18, y);
    return g;
  }

  function antenna(colorHex) {
    const g = new THREE.Group();
    addCyl(g, 0.45, 0.45, 0.4, mat(COLORS.koyugri.hex), 0, 0.2, 0, 16);
    addCyl(g, 0.07, 0.07, 2.4, mat(0x8a9099), 0, 1.6, 0, 8);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat(colorHex, { emissive: colorHex, emissiveIntensity: 0.25 }));
    s.position.y = 2.85; s.castShadow = true; g.add(s);
    return g;
  }

  function light(colorHex) {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.1 });
    addCyl(g, 0.46, 0.46, 0.4, m, 0, 0.2, 0, 18);
    const s = new THREE.Mesh(studGeo, m); s.position.y = 0.49; g.add(s);
    return g;
  }

  /* ---------- katalog ---------- */
  const SPECIAL = {
    hub: { name: 'Akıllı Hub', kind: 'hub', make: hub, tip: 'Robotun beyni! Pil ve bağlantı noktaları burada.' },
    motor: { name: 'Orta Motor', kind: 'motor', make: motor, tip: 'Dönme hareketi üretir.' },
    dsensor: { name: 'Mesafe Sensörü', kind: 'dsensor', make: dsensor, tip: 'İki "göz" ile önündeki cismi algılar.' },
    csensor: { name: 'Renk Sensörü', kind: 'csensor', make: csensor, tip: 'Altındaki rengi okur.' },
    tsensor: { name: 'Eğim Sensörü', kind: 'tsensor', make: tsensor, tip: 'Eğildiği yönü algılar.' },
    wheel: { name: 'Tekerlek', kind: 'wheel', make: wheel, tip: 'Lastikli tekerlek.' },
    eyes: { name: 'Gözlü Tuğla', kind: 'eyes', make: eyes, tip: 'Robotuna sevimli gözler!' },
    gear: { name: 'Dişli Çark', kind: 'gear', make: () => gear(COLORS.gri.hex), tip: 'Hareketi aktarır.' },
    gearS: { name: 'Küçük Dişli', kind: 'gearS', make: () => gearSmall(COLORS.turuncu.hex), tip: 'Motorun dönüşünü aksa aktarır. İki dişli birbirine geçer!' }
  };

  const defs = {};
  function get(id) {
    if (defs[id]) return defs[id];
    let d;
    if (SPECIAL[id]) d = Object.assign({ id, colorKey: null }, SPECIAL[id]);
    else {
      const [kind, a, b] = id.split('_');
      const col = COLORS[b] || COLORS[a];
      const ck = COLORS[b] ? b : a;
      const ctr = col ? col.tr : '';
      if (kind === 'brick' || kind === 'plate') {
        const [w, dd] = a.split('x').map(Number);
        const h = kind === 'brick' ? 1.2 : 0.4;
        d = { kind: kind + a, name: `${w}x${dd} ${kind === 'brick' ? 'Tuğla' : 'Plaka'}`, make: () => brick(w, dd, h, col.hex) };
      } else if (kind === 'axle') {
        d = { kind: 'axle' + a, name: `Aks (${a} birim)`, make: () => axle(Number(a)) }; d.noColor = true;
      } else if (kind === 'beam') {
        d = { kind: 'beam' + a, name: `Kiriş 1x${a}`, make: () => beam(Number(a), col.hex) };
      } else if (kind === 'tbrick') {
        d = { kind: 'tbrick' + a, name: `Delikli Tuğla 1x${a}`, make: () => tbrick(Number(a), col.hex) };
      } else if (kind === 'round') d = { kind: 'round', name: 'Yuvarlak Tuğla 2x2', make: () => round2(col.hex) };
      else if (kind === 'slope') d = { kind: 'slope', name: 'Eğimli Tuğla 2x2', make: () => slope2(col.hex) };
      else if (kind === 'cone') d = { kind: 'cone', name: 'Koni 1x1', make: () => cone(col.hex) };
      else if (kind === 'antenna') d = { kind: 'antenna', name: 'Anten', make: () => antenna(col.hex) };
      else if (kind === 'light') d = { kind: 'light', name: 'Şeffaf Far', make: () => light(col.hex) };
      else throw new Error('Bilinmeyen parça: ' + id);
      d.id = id;
      d.colorKey = d.noColor ? null : ck;
      if (!d.noColor && ctr) d.name += ' (' + ctr + ')';
    }
    defs[id] = d;
    return d;
  }

  function make(id) {
    const g = get(id).make();
    g.userData.partId = id;
    return g;
  }

  /* ---------- küçük resim (thumbnail) üretici ---------- */
  let tr = null, tScene = null, tCam = null;
  const thumbCache = {};
  function initThumb() {
    tr = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    tr.setSize(220, 220); tr.setPixelRatio(1);
    tr.outputEncoding = THREE.sRGBEncoding;
    tScene = new THREE.Scene();
    tScene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 0.9));
    const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(4, 8, 6); tScene.add(dl);
    const dl2 = new THREE.DirectionalLight(0xffffff, 0.35); dl2.position.set(-6, 3, -4); tScene.add(dl2);
    tCam = new THREE.PerspectiveCamera(28, 1, 0.1, 500);
  }
  function renderThumb(obj, dir = [1, 0.85, 1.25]) {
    if (!tr) initThumb();
    tScene.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    const r = box.getSize(new THREE.Vector3()).length() / 2;
    const dist = r / Math.sin(THREE.MathUtils.degToRad(14)) * 0.98;
    const v = new THREE.Vector3(...dir).normalize();
    tCam.position.copy(c).addScaledVector(v, dist);
    tCam.lookAt(c);
    tr.render(tScene, tCam);
    const url = tr.domElement.toDataURL('image/png');
    tScene.remove(obj);
    return url;
  }
  function thumb(id) {
    if (!thumbCache[id]) thumbCache[id] = renderThumb(make(id));
    return thumbCache[id];
  }

  return { COLORS, mat, get, make, thumb, renderThumb, brick, labelTexture, addBox, studs };
})();
