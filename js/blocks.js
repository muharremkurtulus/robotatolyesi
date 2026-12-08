/* WeDo tarzı yatay blok editörü: sürükle-bırak, parametre düzenleme, döngü kapsayıcısı */
RS.Blocks = (function () {
  const COLORS = RS.Sim.COLOR;
  const sw = c => `<span class="sw" style="background:${COLORS[c].css}"></span>`;
  const colorOpts = list => list.map(c => ({ v: c, label: COLORS[c].tr, sw: c }));

  const DEFS = {
    motor_on: { cat: 'motor', icon: '⚙️', label: 'Motor Aç', port: true, info: 'Motoru açar. Durdurana kadar döner.' },
    motor_off: { cat: 'motor', icon: '⏹️', label: 'Motor Dur', port: true, info: 'Motoru durdurur.' },
    motor_for: { cat: 'motor', icon: '⏳', label: 'Motor … sn', port: true, info: 'Motoru belirtilen saniye çalıştırır, sonra durdurur.', params: [{ k: 's', type: 'num', min: 0.25, max: 20, step: 0.25, def: 1, quick: [0.5, 1, 2, 3, 4, 5] }], fmt: p => p.s + ' sn' },
    motor_power: { cat: 'motor', icon: '⚡', label: 'Güç', port: true, info: 'Motor gücü: 1 yavaş, 10 en hızlı.', params: [{ k: 'v', type: 'num', min: 1, max: 10, step: 1, def: 8, quick: [2, 4, 6, 8, 10] }], fmt: p => p.v },
    motor_dir: { cat: 'motor', icon: '🔄', label: 'Yön', port: true, info: 'Motorun dönme yönü: ileri ya da geri.', params: [{ k: 'd', type: 'choice', def: 'ileri', options: [{ v: 'ileri', label: '↻ İleri' }, { v: 'geri', label: '↺ Geri' }] }], fmt: p => p.d === 'geri' ? '↺ Geri' : '↻ İleri' },
    wait_time: { cat: 'flow', icon: '⏱️', label: 'Bekle', info: 'Belirtilen saniye kadar bekler.', params: [{ k: 's', type: 'num', min: 0.25, max: 20, step: 0.25, def: 1, quick: [0.5, 1, 2, 3, 5] }], fmt: p => p.s + ' sn' },
    repeat: { cat: 'flow', icon: '🔁', label: 'Tekrarla', info: 'İçindeki blokları tekrar eder. 0 = sonsuza kadar (∞).', params: [{ k: 'n', type: 'num', min: 0, max: 20, step: 1, def: 0, quick: [0, 2, 3, 4, 5, 10], zero: '∞' }], fmt: p => p.n == 0 ? '∞' : p.n + '×' },
    wait_dist: { cat: 'sensor', icon: '📡', label: 'Mesafe', info: 'Mesafe sensörü bu değeri görene kadar bekler.', params: [{ k: 'op', type: 'choice', def: '<', options: [{ v: '<', label: '< küçük' }, { v: '>', label: '> büyük' }] }, { k: 'v', type: 'num', min: 0, max: 10, step: 1, def: 3, quick: [1, 2, 3, 5, 8] }], fmt: p => p.op + ' ' + p.v },
    wait_color: { cat: 'sensor', icon: '🎨', label: 'Renk bekle', info: 'Renk sensörü bu rengi görene kadar bekler.', params: [{ k: 'c', type: 'choice', def: 'kirmizi', options: colorOpts(['kirmizi', 'sari', 'yesil', 'mavi']) }], fmt: p => sw(p.c) },
    wait_tilt: { cat: 'sensor', icon: '📐', label: 'Eğim bekle', info: 'Eğim sensörü bu yöne eğilene kadar bekler.', params: [{ k: 'd', type: 'choice', def: 'ileri', options: [{ v: 'ileri', label: '▲ İleri' }, { v: 'geri', label: '▼ Geri' }, { v: 'sol', label: '◀ Sol' }, { v: 'sag', label: '▶ Sağ' }, { v: 'yok', label: '● Düz' }] }], fmt: p => ({ ileri: '▲', geri: '▼', sol: '◀', sag: '▶', yok: '●' })[p.d] },
    light: { cat: 'fx', icon: '💡', label: 'Işık', info: 'Hub ışığının rengini değiştirir.', params: [{ k: 'c', type: 'choice', def: 'kirmizi', options: colorOpts(['kapali', 'kirmizi', 'turuncu', 'sari', 'yesil', 'mavi', 'mor', 'beyaz']) }], fmt: p => sw(p.c) },
    sound: { cat: 'fx', icon: '🔊', label: 'Ses', info: 'Bir ses çalar.', params: [{ k: 's', type: 'choice', def: 'bip', options: [['bip', '🔔 Bip'], ['korna', '📯 Korna'], ['robot', '🤖 Robot'], ['zafer', '🏆 Zafer'], ['lazer', '⚡ Lazer'], ['kedi', '🐱 Kedi'], ['alarm', '🚨 Alarm'], ['davul', '🥁 Davul']].map(([v, label]) => ({ v, label })) }], fmt: p => ({ bip: '🔔', korna: '📯', robot: '🤖', zafer: '🏆', lazer: '⚡', kedi: '🐱', alarm: '🚨', davul: '🥁' })[p.s] },
    /* ---- Kolay mod blokları ---- */
    go_fwd_for: { cat: 'motor', icon: '⬆️', label: 'İleri git', easy: true, info: 'Robot belirtilen saniye kadar ileri gider, sonra durur.', params: [{ k: 's', type: 'num', min: 0.25, max: 20, step: 0.25, def: 2, quick: [1, 2, 3, 4, 5, 6] }], fmt: p => p.s + ' sn' },
    go_back_for: { cat: 'motor', icon: '⬇️', label: 'Geri git', easy: true, info: 'Robot belirtilen saniye kadar geri gider, sonra durur.', params: [{ k: 's', type: 'num', min: 0.25, max: 20, step: 0.25, def: 2, quick: [1, 2, 3, 4, 5] }], fmt: p => p.s + ' sn' },
    drive_fwd: { cat: 'motor', icon: '🚗', label: 'İleri sür', easy: true, info: 'Robot ileri gitmeye başlar ve “Dur” bloğuna kadar gider.' },
    drive_back: { cat: 'motor', icon: '🔙', label: 'Geri sür', easy: true, info: 'Robot geri gitmeye başlar ve “Dur” bloğuna kadar gider.' },
    stop: { cat: 'motor', icon: '🛑', label: 'Dur', easy: true, info: 'Robot durur.' },
    turn_left: { cat: 'motor', icon: '↩️', label: 'Sola dön', easy: true, info: 'Robot olduğu yerde sola döner.', params: [{ k: 'a', type: 'choice', def: 90, options: [{ v: 45, label: '45°' }, { v: 90, label: '90°' }, { v: 180, label: '180°' }] }], fmt: p => p.a + '°' },
    turn_right: { cat: 'motor', icon: '↪️', label: 'Sağa dön', easy: true, info: 'Robot olduğu yerde sağa döner.', params: [{ k: 'a', type: 'choice', def: 90, options: [{ v: 45, label: '45°' }, { v: 90, label: '90°' }, { v: 180, label: '180°' }] }], fmt: p => p.a + '°' },
    arm_open: { cat: 'motor', icon: '🔼', label: 'Kolu aç', easy: true, info: 'Bariyer kolunu yukarı kaldırır.' },
    arm_close: { cat: 'motor', icon: '🔽', label: 'Kolu kapat', easy: true, info: 'Bariyer kolunu aşağı indirir.' },
    display: { cat: 'fx', icon: '📟', label: 'Ekran', info: 'Ekrana yazı yazar.', params: [{ k: 'txt', type: 'text', def: 'Merhaba' }], fmt: p => (p.txt || '').slice(0, 8) || '…' }
  };
  const CAT_COLOR = { flow: 'var(--c-flow)', motor: 'var(--c-motor)', sensor: 'var(--c-sensor)', fx: 'var(--c-fx)' };
  const CAT_NAME = { all: 'Hepsi', flow: 'Akış', motor: 'Motor', sensor: 'Sensör', fx: 'Işık & Ses' };

  let robot = null, program = [], allowed = [], catFilter = 'all', onChange = null, locked = false;
  let nextId = 1;
  const $ = id => document.getElementById(id);

  function newBlock(t, p = {}, extra = {}) {
    const def = DEFS[t];
    const params = {};
    (def.params || []).forEach(pd => params[pd.k] = p[pd.k] !== undefined ? p[pd.k] : pd.def);
    const b = { id: 'b' + (nextId++), t, p: params };
    if (def.port) b.port = extra.port || (robot && robot.motors > 1 ? 'AB' : 'A');
    if (t === 'repeat') b.c = (extra.c || []).map(cb => newBlock(cb.t, cb.p, cb));
    return b;
  }

  /* ---------- yapboz şekli ----------
     88x88 gövde: solda içe girintili yuva, sağda dışa çıkıntılı dil. Yan yana gelince birbirine geçer. */
  const W = 88, H = 88, R = 14, KN = 11, NT = 12;
  function shapePath(kind) {
    const m = H / 2;
    let left;
    if (kind === 'start') left = `H${H / 2} Q0,${H} 0,${m} Q0,0 ${H / 2},0`;
    else left = `H${R} Q0,${H} 0,${H - R} V${m + NT} A${NT},${NT} 0 0,0 0,${m - NT} V${R} Q0,0 ${R},0`;
    const right = kind === 'head'
      ? `M${R},0 H${W} V${H}`
      : `M${kind === 'start' ? H / 2 : R},0 H${W - R} Q${W},0 ${W},${R} V${m - KN} A${KN},${KN} 0 1,1 ${W},${m + KN} V${H - R} Q${W},${H} ${W - R},${H}`;
    return right + ' ' + left + ' Z';
  }
  const pathCache = {};
  function shapeSvg(kind) {
    const d = pathCache[kind] || (pathCache[kind] = shapePath(kind));
    return `<svg class="bshape" viewBox="-1 -1 ${W + KN + 3} ${H + 8}" preserveAspectRatio="none" aria-hidden="true">
      <path d="${d}" transform="translate(0,5)" class="s1"/><path d="${d}" transform="translate(0,5)" class="s2"/>
      <path d="${d}" class="s3"/><path d="${d}" class="s4"/></svg>`;
  }
  let justDropped = null;

  /* ---------- çizim ---------- */
  function blockEl(b, inPalette) {
    const def = DEFS[b.t];
    const el = document.createElement('div');
    el.className = 'blk';
    el.style.setProperty('--c', CAT_COLOR[def.cat]);
    el.dataset.id = b.id;
    el.title = def.label + ' — ' + def.info;
    const pill = def.params ? `<div class="bp" data-act="param">${def.fmt(b.p)}</div>` : '';
    const port = def.port && robot && robot.motors > 1 ? `<div class="bport" data-act="port">${b.port}</div>` : '';
    if (b.t === 'repeat' && !inPalette) {
      el.classList.add('repeat');
      el.innerHTML = `<div class="rep-head" data-drag="1">${shapeSvg('head')}<div class="bi">${def.icon}</div><div class="bl">${def.label}</div>${pill}</div><div class="rep-body"></div>`;
      el.querySelector('.rep-body').appendChild(stripEl(b.id, b.c, false));
    } else {
      el.dataset.drag = '1';
      el.innerHTML = `${shapeSvg('mid')}${port}<div class="bi">${def.icon}</div><div class="bl">${def.label}</div>${pill}`;
    }
    if (b.id === justDropped) el.classList.add('snap');
    return el;
  }

  function stripEl(path, arr, withStart) {
    const s = document.createElement('div');
    s.className = 'strip'; s.dataset.path = path;
    if (withStart) {
      const st = document.createElement('div');
      st.className = 'blk start'; st.title = 'Başla: Çalıştır’a basınca program buradan başlar.';
      st.innerHTML = shapeSvg('start') + '<div class="bi">▶</div><div class="bl">Başla</div>';
      s.appendChild(st);
    }
    arr.forEach(b => s.appendChild(blockEl(b)));
    return s;
  }

  function render() {
    const pg = $('program');
    pg.innerHTML = '';
    pg.appendChild(stripEl('root', program, true));
    $('blockCount').textContent = count(program) + ' blok';
  }

  function renderPalette() {
    const cats = ['all', ...new Set(allowed.map(t => DEFS[t].cat))];
    $('paletteCats').innerHTML = cats.map(c => `<button data-c="${c}" title="${CAT_NAME[c]}" class="${c === catFilter ? 'on' : ''}" style="background:${c === 'all' ? 'linear-gradient(90deg,#ff9a1f,#2f7bff,#13b39a,#ec4c97)' : CAT_COLOR[c]}"></button>`).join('');
    $('paletteCats').querySelectorAll('button').forEach(b => b.onclick = () => { catFilter = b.dataset.c; RS.Audio.ui.click(); renderPalette(); });
    const pal = $('palette');
    pal.innerHTML = '';
    allowed.filter(t => catFilter === 'all' || DEFS[t].cat === catFilter).forEach(t => {
      const b = newBlock(t);
      const el = blockEl(b, true);
      el.dataset.new = t;
      pal.appendChild(el);
    });
  }

  /* ---------- program ağacında arama ---------- */
  function findArr(path, arr = program) {
    if (path === 'root') return program;
    for (const b of arr) {
      if (b.id === path) return b.c;
      if (b.c) { const r = findArr(path, b.c); if (r) return r; }
    }
    return null;
  }
  function findBlock(id, arr = program) {
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].id === id) return { b: arr[i], arr, i };
      if (arr[i].c) { const r = findBlock(id, arr[i].c); if (r) return r; }
    }
    return null;
  }
  function count(arr) { return arr.reduce((n, b) => n + 1 + (b.c ? count(b.c) : 0), 0); }

  /* ---------- sürükle bırak ---------- */
  let drag = null;
  function onDown(e) {
    if (locked && !e.target.closest('#palette')) { /* çalışırken düzenleme yok */ }
    const actEl = e.target.closest('[data-act]');
    const blk = e.target.closest('.blk');
    if (!blk || blk.classList.contains('start')) return;
    const fromPalette = !!blk.closest('#palette');
    if (actEl && !fromPalette) return; // tıklama ile parametre düzenleme
    const dragEl = e.target.closest('[data-drag]');
    if (!dragEl) return;
    if (locked) { RS.App.toast('Program çalışırken düzenleyemezsin. Önce Durdur’a bas.'); return; }
    e.preventDefault();
    drag = { x0: e.clientX, y0: e.clientY, started: false, fromPalette, type: blk.dataset.new, id: blk.dataset.id, srcEl: blk };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
  }

  function onMove(e) {
    if (!drag) return;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
      drag.started = true;
      if (drag.fromPalette) drag.block = newBlock(drag.type);
      else {
        const f = findBlock(drag.id);
        drag.block = f.b; drag.orig = { arr: f.arr, i: f.i };
        f.arr.splice(f.i, 1);
        render();
        $('trash').classList.add('show');
      }
      drag.ghost = blockEl(drag.block, true);
      drag.ghost.classList.add('ghost');
      document.body.appendChild(drag.ghost);
      RS.Audio.ui.pick();
    }
    drag.ghost.style.left = (e.clientX - 40) + 'px';
    drag.ghost.style.top = (e.clientY - 40) + 'px';
    const over = document.elementFromPoint(e.clientX, e.clientY);
    const trashHot = !drag.fromPalette && over && over.closest('.palette-wrap');
    $('trash').classList.toggle('hot', !!trashHot);
    placeMarker(over, e.clientX);
  }

  function dropTarget(over, x) {
    if (!over) return null;
    let strip = over.closest('#program .strip');
    if (!strip && over.closest('#canvasWrap')) strip = $('program').querySelector('.strip[data-path="root"]');
    if (!strip) return null;
    const kids = [...strip.children].filter(c => c.classList.contains('blk') && !c.classList.contains('start'));
    let idx = kids.length;
    for (let i = 0; i < kids.length; i++) {
      const r = kids[i].getBoundingClientRect();
      if (x < r.left + r.width / 2) { idx = i; break; }
    }
    return { strip, idx, kids };
  }

  function placeMarker(over, x) {
    document.querySelectorAll('.drop-marker').forEach(m => m.remove());
    const t = dropTarget(over, x);
    if (!t) return;
    const m = document.createElement('div'); m.className = 'drop-marker';
    if (t.idx < t.kids.length) t.strip.insertBefore(m, t.kids[t.idx]);
    else t.strip.appendChild(m);
  }

  function onUp(e) {
    window.removeEventListener('pointermove', onMove);
    const d = drag; drag = null;
    if (!d) return;
    if (!d.started) {
      // palet bloğuna tıklama: programın sonuna ekle
      if (d.fromPalette) {
        const nb = newBlock(d.type);
        program.push(nb); justDropped = nb.id;
        RS.Audio.ui.snap(); changed();
        const cw = $('canvasWrap'); cw.scrollLeft = cw.scrollWidth;
      }
      return;
    }
    d.ghost.remove();
    $('trash').classList.remove('show', 'hot');
    const over = document.elementFromPoint(e.clientX, e.clientY);
    document.querySelectorAll('.drop-marker').forEach(m => m.remove());
    if (!d.fromPalette && over && over.closest('.palette-wrap')) {
      RS.Audio.ui.trash(); changed(); return;
    }
    const t = dropTarget(over, e.clientX);
    if (t) {
      const arr = findArr(t.strip.dataset.path);
      arr.splice(t.idx, 0, d.block);
      justDropped = d.block.id;
      RS.Audio.ui.snap();
    } else if (!d.fromPalette) {
      d.orig.arr.splice(d.orig.i, 0, d.block);
    }
    changed();
  }

  function onClick(e) {
    const act = e.target.closest('[data-act]');
    if (!act || act.closest('#palette')) return;
    if (locked) { RS.App.toast('Program çalışırken düzenleyemezsin. Önce Durdur’a bas.'); return; }
    const blk = act.closest('.blk');
    const f = findBlock(blk.dataset.id);
    if (!f) return;
    if (act.dataset.act === 'port') {
      const order = ['AB', 'A', 'B'];
      f.b.port = order[(order.indexOf(f.b.port) + 1) % 3];
      RS.Audio.ui.click(); changed();
    } else openPopover(f.b, act);
  }

  /* ---------- parametre penceresi ---------- */
  function openPopover(b, anchor) {
    const def = DEFS[b.t];
    const pop = $('popover');
    let html = `<h4>${def.icon} ${def.label}</h4>`;
    def.params.forEach(pd => {
      if (pd.type === 'num') {
        html += `<div class="pop-num" data-k="${pd.k}"><button data-d="-1">−</button><div class="val">${fmtNum(pd, b.p[pd.k])}</div><button data-d="1">+</button></div>`;
        if (pd.quick) html += `<div class="pop-quick" data-k="${pd.k}">${pd.quick.map(q => `<button data-q="${q}">${fmtNum(pd, q)}</button>`).join('')}</div>`;
      } else if (pd.type === 'choice') {
        html += `<div class="pop-grid" data-k="${pd.k}" style="margin-bottom:8px">${pd.options.map(o => `<button data-v="${o.v}" class="${b.p[pd.k] === o.v ? 'on' : ''}">${o.sw ? sw(o.sw) : ''}${o.label}</button>`).join('')}</div>`;
      } else if (pd.type === 'text') {
        html += `<input class="pop-text" data-k="${pd.k}" maxlength="20" value="${String(b.p[pd.k]).replace(/"/g, '&quot;')}">`;
      }
    });
    pop.innerHTML = html;
    pop.classList.remove('hidden');
    const r = anchor.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px';
    pop.style.top = Math.max(70, r.top - ph - 10) + 'px';
    pop.querySelectorAll('.pop-num').forEach(n => {
      const pd = def.params.find(p => p.k === n.dataset.k);
      n.querySelectorAll('button').forEach(btn => btn.onclick = () => {
        let v = Number(b.p[pd.k]) + Number(btn.dataset.d) * pd.step;
        v = Math.round(Math.max(pd.min, Math.min(pd.max, v)) * 100) / 100;
        b.p[pd.k] = v; n.querySelector('.val').textContent = fmtNum(pd, v);
        RS.Audio.ui.click(); changed(true);
      });
    });
    pop.querySelectorAll('.pop-quick').forEach(n => n.querySelectorAll('button').forEach(btn => btn.onclick = () => {
      const pd = def.params.find(p => p.k === n.dataset.k);
      b.p[pd.k] = Number(btn.dataset.q);
      pop.querySelector(`.pop-num[data-k="${pd.k}"] .val`).textContent = fmtNum(pd, b.p[pd.k]);
      RS.Audio.ui.click(); changed(true);
    }));
    pop.querySelectorAll('.pop-grid').forEach(g => g.querySelectorAll('button').forEach(btn => btn.onclick = () => {
      b.p[g.dataset.k] = btn.dataset.v;
      g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === btn));
      RS.Audio.ui.click(); changed(true);
      if (def.params.length === 1) closePopover();
    }));
    const ti = pop.querySelector('.pop-text');
    if (ti) { ti.focus(); ti.select(); ti.oninput = () => { b.p[ti.dataset.k] = ti.value; changed(true); }; ti.onkeydown = e => { if (e.key === 'Enter') closePopover(); }; }
  }
  function fmtNum(pd, v) { return (pd.zero && Number(v) === 0) ? pd.zero : String(v); }
  function closePopover() { $('popover').classList.add('hidden'); }

  function changed(keepPopover) {
    render();
    justDropped = null;
    if (onChange) onChange(program);
    if (!keepPopover) closePopover();
  }

  function init() {
    $('program').addEventListener('pointerdown', onDown);
    $('palette').addEventListener('pointerdown', onDown);
    $('program').addEventListener('click', onClick);
    document.addEventListener('pointerdown', e => {
      if (!e.target.closest('#popover') && !e.target.closest('[data-act="param"]')) closePopover();
    });
  }

  function easyList(r) {
    const base = r.type === 'gate' ? ['arm_open', 'arm_close'] : r.type === 'tank' ? ['go_fwd_for', 'go_back_for', 'turn_left', 'turn_right', 'drive_fwd', 'drive_back', 'stop'] : ['go_fwd_for', 'go_back_for', 'drive_fwd', 'drive_back', 'stop'];
    return [...base, 'wait_time', ...r.blocks.filter(t => /^wait_(dist|color|tilt)$/.test(t)), 'repeat', 'light', 'sound', 'display'];
  }
  function setRobot(r, easy) { robot = r; allowed = easy ? easyList(r) : r.blocks; catFilter = 'all'; renderPalette(); render(); }
  function load(serial) { program = (serial || []).map(b => newBlock(b.t, b.p, b)); render(); }
  function serialize(arr = program) { return arr.map(b => { const o = { t: b.t, p: Object.assign({}, b.p) }; if (b.port) o.port = b.port; if (b.c) o.c = serialize(b.c); return o; }); }
  function setActive(id) {
    document.querySelectorAll('#program .blk.running').forEach(e => e.classList.remove('running'));
    if (id) {
      const el = document.querySelector(`#program [data-id="${id}"]`);
      if (el) {
        el.classList.add('running');
        const cw = $('canvasWrap'), r = el.getBoundingClientRect(), cr = cw.getBoundingClientRect();
        if (r.right > cr.right - 20 || r.left < cr.left) cw.scrollLeft += r.left - cr.left - 120;
      }
    }
  }

  return {
    DEFS, init, setRobot, load, serialize, setActive, count: () => count(program),
    get program() { return program; },
    set onChange(f) { onChange = f; },
    set locked(v) { locked = v; },
    clear() { program = []; changed(); }
  };
})();
