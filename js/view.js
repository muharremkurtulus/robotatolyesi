/* Ortak 3D görünüm: tek renderer, sahne değiştirme, kamera kontrolü, kare döngüsü */
RS.View = (function () {
  let renderer, camera, controls, scene = null, el, frameFn = null, last = 0;
  let shake = 0;

  function init() {
    el = document.getElementById('viewport');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 6; controls.maxDistance = 120;
    new ResizeObserver(resize).observe(el);
    requestAnimationFrame(loop);
  }

  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    if (!scene || !el.clientWidth) return;
    if (frameFn) frameFn(dt);
    controls.update();
    if (shake > 0) {
      shake = Math.max(0, shake - dt * 2);
      const s = shake * 0.4;
      camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s;
    }
    renderer.render(scene, camera);
  }

  /* Standart ışıklandırma ekle */
  function addLights(sc, size = 30) {
    sc.add(new THREE.HemisphereLight(0xffffff, 0x9aa6c2, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(size * 0.6, size * 1.2, size * 0.8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = size * 4;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
    sc.add(sun);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.35); fill.position.set(-size, size * 0.5, -size * 0.5); sc.add(fill);
    return sun;
  }

  function setScene(sc, opts = {}) {
    scene = sc;
    frameFn = opts.onFrame || null;
    if (opts.cam) { camera.position.set(...opts.cam); }
    if (opts.target) { controls.target.set(...opts.target); }
    controls.minDistance = opts.minDist || 6; controls.maxDistance = opts.maxDist || 120;
    resize();
  }

  /* Kamerayı yumuşakça bir hedefe taşı */
  let tween = null;
  function flyTo(pos, target, dur = 0.8) {
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...target);
    const start = performance.now();
    if (tween) cancelAnimationFrame(tween);
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / (dur * 1000));
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(t0, t1, e);
      if (k < 1) tween = requestAnimationFrame(step);
    };
    step();
  }

  function project(v3) {
    const v = v3.clone().project(camera);
    return { x: (v.x + 1) / 2 * el.clientWidth, y: (1 - v.y) / 2 * el.clientHeight, vis: v.z < 1 };
  }

  return {
    init, setScene, addLights, flyTo, project,
    get camera() { return camera; }, get controls() { return controls; }, get renderer() { return renderer; },
    shake(v = 1) { shake = v; },
    /* test/öğretmen yardımcı: simülasyonu hızlı ileri sar */
    async fastForward(sec, dt = 1 / 60) {
      for (let i = 0; i < sec / dt && frameFn; i++) {
        frameFn(dt);
        for (let k = 0; k < 12; k++) await Promise.resolve();
      }
    }
  };
})();
