/* Uygulama: ekranlar, ilerleme kaydı, görev akışı */
RS.App = (function () {
  const $ = id => document.getElementById(id);
  const KEY = 'roboblok-atolyesi-v1';
  let prog = load();
  let robot = null, step = 'learn', slide = 0, missionIdx = 0, running = false, usedSolution = false;

  function load() {
    try { return Object.assign({ built: {}, learned: {}, stars: {}, programs: {}, unlockAll: false }, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return { built: {}, learned: {}, stars: {}, programs: {}, unlockAll: false }; }
  }
  const easy = () => prog.easy !== false;
  /* Görev bilgisi mod'a göre: kolay modda kolay ipucu/çözüm/hedef blok sayısı */
  function mInfo(m) {
    if (easy() && m.easy) return { par: m.easy.sol.length + countKids(m.easy.sol), hint: m.easy.hint, sol: m.easy.sol };
    return { par: m.par, hint: m.hint, sol: m.solution };
  }
  const countKids = arr => arr.reduce((n, b) => n + (b.c ? b.c.length + countKids(b.c) : 0), 0);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) { } }

  /* ---------- yardımcılar ---------- */
  let toastT;
  function toast(msg, kind = '') {
    const t = $('toast');
    t.textContent = msg; t.className = 'toast show ' + kind;
    clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast', 2600);
  }
  function confetti() {
    const box = $('confetti');
    const cols = ['#ef3e3e', '#ffc928', '#2f6bff', '#22b866', '#ec4c97', '#ff9a1f'];
    for (let i = 0; i < 90; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = cols[i % cols.length];
      c.style.animationDuration = (1.8 + Math.random() * 1.8) + 's';
      c.style.animationDelay = (Math.random() * 0.5) + 's';
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(c);
      setTimeout(() => c.remove(), 4500);
    }
  }
  function modal(html) { $('modalCard').innerHTML = html; $('modal').classList.remove('hidden'); }
  function closeModal() { $('modal').classList.add('hidden'); }

  const robotStars = r => r.missions.reduce((a, m, i) => a + (prog.stars[r.id + '-' + i] || 0), 0);
  const totalStars = () => RS.Robots.list.reduce((a, r) => a + robotStars(r), 0);
  function unlocked(r) {
    if (prog.unlockAll || r.no === 1) return true;
    const prev = RS.Robots.list[r.no - 2];
    return robotStars(prev) > 0;
  }

  /* ---------- ana sayfa ---------- */
  function showHome() {
    stopRun();
    RS.Sim.unload();
    robot = null;
    $('screen-robot').classList.remove('active');
    $('screen-home').classList.add('active');
    $('stepper').classList.add('hidden');
    $('starTotal').textContent = totalStars();
    $('unlockAll').checked = !!prog.unlockAll;
    const grid = $('robotGrid');
    grid.innerHTML = '';
    const ws = document.createElement('div');
    ws.className = 'rcard ws-card';
    const nDes = Object.keys(prog.designs || {}).length;
    ws.innerHTML = `
      <div class="rimg"><span class="big">🛠️</span></div>
      <div class="rbody">
        <span class="rconcept">✨ Yeni · Serbest Tasarım</span>
        <h3>Kendi Robotunu Yap!</h3>
        <div class="rdesc">Yüzlerce LEGO parçasıyla hayalindeki robotu tasarla: tuğlaları üst üste diz, motoru ve tekerlekleri tak, sensör ekle. Sonra kodla ve serbest alanda test et!${nDes ? `<br><b>📂 ${nDes} kayıtlı robotun var.</b>` : ''}</div>
        <span class="ws-go">🧱 Tasarlamaya Başla ▶</span>
      </div>`;
    ws.onclick = () => { RS.Audio.ui.click(); openCustom(); };
    grid.appendChild(ws);
    RS.Robots.list.forEach(r => {
      const st = robotStars(r), max = r.missions.length * 3;
      const lock = !unlocked(r);
      const card = document.createElement('div');
      card.className = 'rcard' + (lock ? ' locked' : '');
      card.innerHTML = `
        <div class="rimg" style="background:linear-gradient(160deg,${r.color}22,${r.color}55)">
          <span class="rno">#${r.no}</span><img src="${RS.Builder.robotThumb(r)}" alt="">
        </div>
        <div class="rbody">
          <span class="rconcept" style="background:${r.color}">${r.icon} ${r.concept}</span>
          <h3>${r.name}</h3>
          <div class="rdesc">${r.desc}</div>
          <div class="rfoot">
            <div class="stars">${starStr(Math.round(st / max * 3))}<small style="font-size:12px;color:var(--muted);margin-left:6px">${st}/${max}</small></div>
            <div class="rbadges">${prog.built[r.id] ? '<span class="rbadge ok">✓ İnşa edildi</span>' : '<span class="rbadge">' + r.steps.length + ' adım</span>'}</div>
          </div>
        </div>`;
      card.onclick = () => { if (lock) { RS.Audio.ui.wrong(); toast('Önce önceki robotun en az bir görevini tamamla! 🔒'); return; } RS.Audio.ui.click(); openRobot(r); };
      grid.appendChild(card);
    });
  }
  const starStr = n => [0, 1, 2].map(i => `<span class="${i < n ? '' : 'off'}">⭐</span>`).join('');

  /* ---------- robot ekranı ---------- */
  function openRobot(r) {
    robot = r;
    $('screen-home').classList.remove('active');
    $('screen-robot').classList.add('active');
    $('stepper').classList.remove('hidden');
    missionIdx = 0;
    setStep(prog.built[r.id] ? 'code' : 'learn');
  }

  /* ---------- kendi robotunu yap ---------- */
  function openCustom() {
    robot = { id: 'custom', custom: true, name: prog.wsName || 'Benim Robotum', missions: [], learn: [] };
    $('screen-home').classList.remove('active');
    $('screen-robot').classList.add('active');
    $('stepper').classList.remove('hidden');
    $('wsName').value = prog.wsName || '';
    missionIdx = 'free';
    setStep('build');
  }
  function fillDesignLists() {
    $('wsTemplates').innerHTML = '<option value="">📋 Hazır robottan başla…</option>' +
      RS.Robots.list.filter(r => !r.noStand).map(r => `<option value="${r.id}">${r.icon} ${r.name}</option>`).join('');
    const d = prog.designs || {};
    $('wsSaved').innerHTML = '<option value="">📂 Kayıtlı robotlarım…</option>' +
      Object.keys(d).map(n => `<option value="${n.replace(/"/g, '&quot;')}">${n} (${d[n].length} parça)</option>`).join('');
  }
  function startWorkshop() {
    fillDesignLists();
    RS.Workshop.start(prog.wsCurrent || [], { onChange: d => { prog.wsCurrent = d; save(); } });
  }
  function testCustom() {
    const a = RS.Workshop.analyze();
    const warn = [];
    if (!a.n) { RS.Audio.ui.wrong(); toast('Önce birkaç parça yerleştir! 🧱', 'bad'); return; }
    if (!a.hub) warn.push('🧠 <b>Akıllı Hub</b> yok: kodlar robota ulaşamaz! (Elektronik bölümünden ekle)');
    if (!a.motors) warn.push('⚙️ <b>Motor</b> yok: robot hareket edemez.');
    if (!a.wheels) warn.push('🛞 <b>Tekerlek</b> yok.');
    else if (!a.grounded) warn.push('🛞 Tekerlekler <b>yere değmiyor</b>: robot olduğu yerde kalır.');
    const go = () => {
      const name = ($('wsName').value || '').trim() || 'Benim Robotum';
      robot = RS.Workshop.exportRobot(name);
      prog.built.custom = true; save();
      missionIdx = 'free';
      setStep('code');
    };
    if (!a.hub) {
      RS.Audio.ui.wrong();
      modal(`<div class="big-emoji">🧠</div><h2>Robotun beyni eksik!</h2><p>${warn.join('<br>')}</p><div class="modal-btns"><button class="btn primary" id="wOk">Tamam, ekleyeceğim</button></div>`);
      bind('wOk', closeModal); return;
    }
    if (warn.length) {
      modal(`<div class="big-emoji">🔍</div><h2>Bir bakalım…</h2><p>${warn.join('<br>')}</p><p><small>Yine de deneyebilirsin; robotun nasıl davrandığını görmek de öğreticidir!</small></p>
        <div class="modal-btns"><button class="btn ghost" id="wFix">🔧 Düzelteyim</button><button class="btn primary" id="wGo">Yine de Test Et ▶</button></div>`);
      bind('wFix', closeModal); bind('wGo', () => { closeModal(); go(); }); return;
    }
    RS.Audio.ui.buildDone(); go();
  }

  function updateStepper() {
    const cu = robot && robot.custom;
    document.querySelector('#stepper [data-step="learn"]').style.display = cu ? 'none' : '';
    const bb = document.querySelector('#stepper [data-step="build"]');
    if (!bb.dataset.lbl) bb.dataset.lbl = bb.innerHTML;
    bb.innerHTML = cu ? '<i>1</i> 🛠️ Tasarla' : bb.dataset.lbl;
    const cb = document.querySelector('#stepper [data-step="code"]');
    if (!cb.dataset.lbl) cb.dataset.lbl = cb.innerHTML;
    cb.innerHTML = cu ? '<i>2</i> Test Et &amp; Kodla' : cb.dataset.lbl;
    document.querySelectorAll('#stepper button').forEach(b => {
      const s = b.dataset.step;
      b.classList.toggle('active', s === step);
      b.classList.toggle('done', (s === 'learn' && prog.learned[robot.id]) || (s === 'build' && prog.built[robot.id]) || (s === 'code' && robotStars(robot) > 0));
      b.disabled = s === 'code' && !cu && !prog.built[robot.id] && !prog.unlockAll;
    });
  }

  function setStep(s) {
    if (s !== 'code') { stopRun(); RS.Sim.unload(); }
    if (RS.Workshop) RS.Workshop.stop();
    if (s === 'code' && robot.custom && !robot.steps) { testCustom(); return; }
    step = s;
    const sc = $('screen-robot');
    sc.classList.remove('m-learn', 'm-build', 'm-code', 'm-workshop');
    sc.classList.add(s === 'build' && robot.custom ? 'm-workshop' : 'm-' + s);
    updateStepper();
    if (s === 'learn') { slide = 0; renderSlide(); }
    if (s === 'build' && robot.custom) { robot = { id: 'custom', custom: true, name: robot.name, missions: [], learn: [] }; startWorkshop(); }
    else if (s === 'build') RS.Builder.start(robot, () => { prog.built[robot.id] = true; save(); updateStepper(); });
    if (s === 'code') openMission(missionIdx);
  }

  function renderSlide() {
    const L = robot.learn[slide];
    $('learnImg').src = RS.Parts.thumb(L.img);
    $('learnTag').textContent = `Robot ${robot.no} · ${robot.concept}`;
    $('learnTag').style.background = robot.color;
    $('learnTitle').textContent = L.title;
    $('learnText').textContent = L.text;
    $('learnList').innerHTML = L.list.map(x => `<li>${x}</li>`).join('');
    $('learnDots').innerHTML = robot.learn.map((_, i) => `<b class="${i === slide ? 'on' : ''}"></b>`).join('');
    $('learnPrev').style.visibility = slide === 0 ? 'hidden' : 'visible';
    const last = slide === robot.learn.length - 1;
    $('learnNext').textContent = last ? 'Robotu İnşa Et 🔧' : 'İleri ▶';
  }

  /* ---------- görevler ---------- */
  function progKey(i) { return robot.id + '-' + (i === 'free' ? 'free' : i); }

  function openMission(i) {
    stopRun();
    missionIdx = i;
    usedSolution = false;
    const free = i === 'free';
    const m = free ? null : robot.missions[i];
    // sekmeler
    $('missionTabs').innerHTML = robot.missions.map((mm, k) => {
      const st = prog.stars[robot.id + '-' + k] || 0;
      return `<button class="mtab ${k === i ? 'on' : ''}" data-m="${k}">Görev ${k + 1} <span class="ms">${st ? '⭐'.repeat(st) : ''}</span></button>`;
    }).join('') + `<button class="mtab ${free ? 'on' : ''}" data-m="free">🎨 Serbest</button>`;
    $('missionTabs').querySelectorAll('button').forEach(b => b.onclick = () => { RS.Audio.ui.click(); openMission(b.dataset.m === 'free' ? 'free' : Number(b.dataset.m)); });
    if (robot.custom) {
      $('missionTabs').innerHTML = `<button class="mtab on">🛠️ ${robot.name}</button><button class="mtab" id="backDesign">🔧 Tasarıma dön</button>`;
      $('backDesign').onclick = () => { RS.Audio.ui.click(); setStep('build'); };
      $('missionTitle').textContent = '🛠️ ' + robot.name + ' test alanında!';
      $('missionDesc').textContent = robot.noDrive
        ? 'Robotun motoru tekerlekleri yere değecek şekilde sürmüyor, bu yüzden yerinden kıpırdayamaz. Işık, ses ve ekran bloklarını yine de deneyebilirsin. Sonra tasarıma dönüp düzelt!'
        : 'Kendi tasarladığın robotu kodla! Renkli bölgelere git, duvarlara yaklaş, sensörlerini dene. Robotun ağır ya da büyükse nasıl döndüğüne dikkat et.';
      $('missionMeta').innerHTML = `<span>${robot.type === 'tank' ? '🚜 2 motorlu' : '🚗 1 motorlu'}</span><span>${robot.sensors.length ? robot.sensors.map(x => ({ dist: '📡 Mesafe', color: '🎨 Renk', tilt: '📐 Eğim' })[x]).join(' ') : 'Sensör yok'}</span>`;
    } else if (free) {
      $('missionTitle').textContent = '🎨 Serbest Çalışma';
      $('missionDesc').textContent = 'Burada görev yok! Dilediğin gibi kodla, robotunu dene ve yeni şeyler keşfet. Engellere, renklere ve sensörlere göre kendi programını yaz.';
      $('missionMeta').innerHTML = `<span>🧱 Tüm bloklar</span><span>🔁 Sınırsız deneme</span>`;
    } else {
      $('missionTitle').textContent = `Görev ${i + 1}: ${m.title}`;
      $('missionDesc').textContent = m.desc;
      $('missionMeta').innerHTML = `<span>🎯 3 yıldız: en fazla ${mInfo(m).par} blok</span><span>⏱️ ${m.timeLimit} sn</span>`;
    }
    $('btnHint').style.display = $('btnSolution').style.display = free ? 'none' : '';
    $('hintBox').classList.add('hidden');
    RS.Sim.load(robot, m, free ? 'free' : 'mission');
    RS.Blocks.setRobot(robot, easy());
    updateModeUI();
    RS.Blocks.load(prog.programs[progKey(i)] || []);
    RS.Blocks.onChange = p => { prog.programs[progKey(missionIdx)] = RS.Blocks.serialize(); save(); };
    setRunUI(false);
  }

  function updateModeUI() {
    $('modeEasy').classList.toggle('on', easy());
    $('modePro').classList.toggle('on', !easy());
  }
  function setRunUI(on) {
    running = on;
    $('btnRun').classList.toggle('running', on);
    $('btnRun').innerHTML = on ? '<span>⏳</span> Çalışıyor…' : '<span>▶</span> Çalıştır';
    RS.Blocks.locked = on;
  }

  async function runProgram() {
    if (running) return;
    RS.Audio.unlock();
    closeModal();
    if (RS.Blocks.count() === 0) { toast('Önce paletten blok sürükle! 👇'); return; }
    setRunUI(true);
    RS.Sim.startRun();
    const result = await RS.Interp.run(RS.Blocks.program, RS.Sim.api, { onActive: id => RS.Blocks.setActive(id) });
    if (result === 'done') {
      RS.Sim.programEnded();
      if (missionIdx === 'free') { setRunUI(false); toast('Program bitti ✅'); }
    }
  }

  function stopRun() {
    RS.Interp.stop();
    RS.Sim.stopRun();
    RS.Blocks.setActive(null);
    setRunUI(false);
  }

  function onResult(ok, msg) {
    RS.Interp.stop();
    RS.Sim.stopRun();
    setRunUI(false);
    RS.Blocks.setActive(null);
    const m = robot.missions[missionIdx];
    if (ok) {
      const n = RS.Blocks.count();
      const par = mInfo(m).par;
      let stars = n <= par ? 3 : n <= par + 2 ? 2 : 1;
      if (usedSolution) stars = Math.min(stars, 2);
      const key = robot.id + '-' + missionIdx;
      const before = prog.stars[key] || 0;
      prog.stars[key] = Math.max(before, stars);
      save();
      $('starTotal').textContent = totalStars();
      RS.Audio.ui.success();
      confetti();
      const hasNext = missionIdx < robot.missions.length - 1;
      const nextRobot = RS.Robots.list[robot.no];
      const msgs = ['Süpersin!', 'Harika iş!', 'Muhteşem!', 'Tam bir mühendis!'];
      modal(`
        <div class="big-emoji">🏆</div>
        <h2>${msgs[Math.floor(Math.random() * msgs.length)]}</h2>
        <div class="mstars">${starStr(stars)}</div>
        <p>“${m.title}” görevini <b>${n} blok</b> ile tamamladın.${n > par ? `<br>3 yıldız için en fazla <b>${par}</b> blok kullanmayı dene!` : ''}${usedSolution ? '<br><small>Örnek çözüm kullanıldığı için en fazla 2 yıldız.</small>' : ''}</p>
        <div class="modal-btns">
          <button class="btn ghost" id="mAgain">↺ Tekrar</button>
          ${hasNext ? '<button class="btn primary" id="mNext">Sonraki Görev ▶</button>' : (nextRobot ? `<button class="btn primary" id="mRobot">Sonraki Robot: ${nextRobot.name} ▶</button>` : '<button class="btn primary" id="mHome">🏠 Ana Sayfa</button>')}
          ${!hasNext ? '<button class="btn yellow" id="mFree">🎨 Serbest Çalışma</button>' : ''}
        </div>`);
      bind('mAgain', () => { closeModal(); RS.Sim.resetPose(); });
      bind('mNext', () => { closeModal(); openMission(missionIdx + 1); });
      bind('mRobot', () => { closeModal(); openRobot(nextRobot); });
      bind('mHome', () => { closeModal(); showHome(); });
      bind('mFree', () => { closeModal(); openMission('free'); });
    } else {
      RS.Audio.ui.fail();
      modal(`
        <div class="big-emoji">🤔</div>
        <h2>Neredeyse!</h2>
        <p>${msg}</p>
        <div class="modal-btns">
          <button class="btn ghost" id="mHint">💡 İpucu</button>
          <button class="btn primary" id="mRetry">↺ Tekrar Dene</button>
        </div>`);
      bind('mRetry', () => { closeModal(); RS.Sim.resetPose(); });
      bind('mHint', () => { closeModal(); RS.Sim.resetPose(); showHint(); });
    }
  }
  function bind(id, fn) { const e = $(id); if (e) e.onclick = () => { RS.Audio.ui.click(); fn(); }; }

  function showHint() {
    if (missionIdx === 'free') return;
    $('hintBox').innerHTML = '💡 ' + mInfo(robot.missions[missionIdx]).hint;
    $('hintBox').classList.remove('hidden');
  }

  /* ---------- eğim kumandası ---------- */
  function setTilt(t) {
    RS.Sim.setTilt(t);
    document.querySelectorAll('#tiltPad button').forEach(b => b.classList.toggle('on', b.dataset.t === t && t !== 'yok'));
  }

  /* ---------- başlatma ---------- */
  function init() {
    RS.View.init();
    RS.Blocks.init();
    RS.Sim.onResult = onResult;

    $('brandHome').onclick = () => { RS.Audio.ui.click(); showHome(); };
    document.querySelectorAll('#stepper button').forEach(b => b.onclick = () => { if (!b.disabled) { RS.Audio.ui.click(); setStep(b.dataset.step); } });
    $('btnSound').onclick = () => { const on = RS.Audio.toggle(); $('btnSound').textContent = on ? '🔊' : '🔇'; };
    $('unlockAll').onchange = e => { prog.unlockAll = e.target.checked; save(); showHome(); };
    $('resetProgress').onclick = () => {
      modal(`<div class="big-emoji">⚠️</div><h2>Emin misin?</h2><p>Tüm yıldızlar, inşa edilen robotlar ve kodlar silinecek.</p>
        <div class="modal-btns"><button class="btn ghost" id="rNo">Vazgeç</button><button class="btn primary" id="rYes" style="background:var(--red);box-shadow:0 4px 0 #b52626">Evet, sıfırla</button></div>`);
      bind('rNo', closeModal);
      bind('rYes', () => { prog = { built: {}, learned: {}, stars: {}, programs: {}, unlockAll: false }; save(); closeModal(); showHome(); });
    };

    $('wsTest').onclick = () => { RS.Audio.ui.click(); testCustom(); };
    $('wsName').oninput = e => { prog.wsName = e.target.value; robot && (robot.name = e.target.value || 'Benim Robotum'); save(); };
    $('wsNew').onclick = () => {
      RS.Audio.ui.click();
      if (!RS.Workshop.analyze().n) return;
      modal(`<div class="big-emoji">🆕</div><h2>Yeni robot?</h2><p>Sahnedeki parçalar kaldırılacak. Kaydetmediysen önce 💾 Kaydet'e bas.</p>
        <div class="modal-btns"><button class="btn ghost" id="nNo">Vazgeç</button><button class="btn primary" id="nYes">Temizle</button></div>`);
      bind('nNo', closeModal);
      bind('nYes', () => { closeModal(); RS.Workshop.clear(); $('wsName').value = prog.wsName = ''; save(); RS.Audio.ui.trash(); });
    };
    $('wsSave').onclick = () => {
      const d = RS.Workshop.serialize();
      if (!d.length) { RS.Audio.ui.wrong(); toast('Kaydedecek parça yok! 🧱', 'bad'); return; }
      const name = ($('wsName').value || '').trim() || 'Robotum ' + (Object.keys(prog.designs || {}).length + 1);
      $('wsName').value = prog.wsName = name;
      prog.designs = prog.designs || {};
      prog.designs[name] = d; save();
      fillDesignLists(); RS.Audio.ui.snap();
      toast(`💾 “${name}” kaydedildi!`, 'good');
    };
    $('wsSaved').onchange = e => {
      const n = e.target.value; if (!n) return;
      RS.Workshop.load(prog.designs[n]); $('wsName').value = prog.wsName = n; save();
      RS.Audio.ui.pick(); toast(`📂 “${n}” yüklendi`); e.target.value = '';
    };
    $('wsTemplates').onchange = e => {
      const r = RS.Robots.list.find(x => x.id === e.target.value); if (!r) return;
      RS.Workshop.load(r.steps.map(st => ({ id: st.part, p: st.pos, r: st.rot || 0 })));
      $('wsName').value = prog.wsName = r.name + ' 2.0'; save();
      RS.Audio.ui.pick(); toast(`📋 ${r.name} yüklendi: şimdi değiştir, geliştir!`); e.target.value = '';
    };

    $('learnPrev').onclick = () => { if (slide > 0) { slide--; RS.Audio.ui.click(); renderSlide(); } };
    $('learnNext').onclick = () => {
      RS.Audio.ui.click();
      if (slide < robot.learn.length - 1) { slide++; renderSlide(); }
      else { prog.learned[robot.id] = true; save(); setStep('build'); }
    };

    $('btnFocus').onclick = () => RS.Builder.focus();
    $('btnBuildAuto').onclick = () => RS.Builder.skip();
    $('btnGoCode').onclick = () => { RS.Audio.ui.click(); missionIdx = 0; setStep('code'); };

    $('btnRun').onclick = runProgram;
    $('btnStop').onclick = () => { RS.Audio.ui.click(); stopRun(); };
    $('btnResetArena').onclick = () => { RS.Audio.ui.click(); stopRun(); RS.Sim.resetPose(); };
    $('btnClear').onclick = () => { if (running) return; RS.Audio.ui.trash(); RS.Blocks.clear(); };
    $('btnHint').onclick = () => { RS.Audio.ui.click(); showHint(); };
    $('btnSolution').onclick = () => {
      if (running) return;
      RS.Audio.ui.click();
      usedSolution = true;
      RS.Blocks.load(mInfo(robot.missions[missionIdx]).sol);
      prog.programs[progKey(missionIdx)] = RS.Blocks.serialize(); save();
      toast('Örnek çözüm yüklendi. Nasıl çalıştığını incele! 🧩');
    };
    const setMode = e => {
      if (running) return;
      prog.easy = e; save(); RS.Audio.ui.click();
      if (robot && step === 'code') openMission(missionIdx);
      toast(e ? '🧸 Kolay mod: basit bloklar' : '🚀 Uzman mod: motor gücü, yön ve portlar');
    };
    $('modeEasy').onclick = () => setMode(true);
    $('modePro').onclick = () => setMode(false);
    $('camFollow').onclick = () => { const on = RS.Sim.toggleFollow(); $('camFollow').classList.toggle('on', on); };
    $('camReset').onclick = () => { RS.Sim.camReset(); $('camFollow').classList.remove('on'); };
    $('beamToggle').onclick = () => { const on = RS.Sim.toggleBeams(); $('beamToggle').classList.toggle('on', on); };
    $('beamToggle').classList.add('on');

    document.querySelectorAll('#tiltPad button').forEach(b => {
      b.addEventListener('pointerdown', () => setTilt(b.dataset.t));
      if (b.dataset.t !== 'yok') { b.addEventListener('pointerup', () => setTilt('yok')); b.addEventListener('pointerleave', () => setTilt('yok')); }
    });
    const keyMap = { ArrowUp: 'ileri', ArrowDown: 'geri', ArrowLeft: 'sol', ArrowRight: 'sag' };
    window.addEventListener('keydown', e => {
      if (step !== 'code' || !keyMap[e.key] || e.target.tagName === 'INPUT') return;
      e.preventDefault(); setTilt(keyMap[e.key]);
    });
    window.addEventListener('keyup', e => { if (keyMap[e.key] && step === 'code') setTilt('yok'); });
    $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('pointerdown', () => RS.Audio.unlock(), { once: true });

    showHome();
    setTimeout(() => $('loading').classList.add('gone'), 150);
  }

  window.addEventListener('load', init);
  return { toast, confetti };
})();
