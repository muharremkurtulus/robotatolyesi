/* Blok programını simülasyon zamanında adım adım çalıştıran yorumlayıcı */
RS.Interp = (function () {
  let token = null;

  class Stop extends Error {}

  async function run(program, api, hooks = {}) {
    const my = { cancelled: false };
    token = my;
    const check = ok => { if (my.cancelled || ok === false) throw new Stop(); };
    const active = id => hooks.onActive && hooks.onActive(id);

    async function exec(list) {
      for (const b of list) {
        check();
        active(b.id);
        const p = b.p;
        switch (b.t) {
          case 'motor_on': api.motors(b.port).forEach(m => m.on = true); break;
          case 'motor_off': api.motors(b.port).forEach(m => m.on = false); break;
          case 'motor_for': {
            const ms = api.motors(b.port);
            ms.forEach(m => m.on = true);
            check(await api.waitTime(Number(p.s)));
            ms.forEach(m => m.on = false);
            break;
          }
          case 'motor_power': api.motors(b.port).forEach(m => m.power = Number(p.v)); break;
          case 'motor_dir': api.motors(b.port).forEach(m => m.dir = p.d === 'geri' ? -1 : 1); break;
          case 'wait_time': check(await api.waitTime(Number(p.s))); break;
          case 'wait_dist': {
            const v = Number(p.v);
            check(await api.waitUntil(() => p.op === '<' ? api.dist < v : api.dist > v));
            break;
          }
          case 'wait_color': check(await api.waitUntil(() => api.color === p.c)); break;
          case 'wait_tilt': check(await api.waitUntil(() => api.tilt === p.d)); break;
          case 'light': api.setLight(p.c); break;
          case 'sound': api.sound(p.s); check(await api.waitTime(0.35)); break;
          case 'display': api.display(p.txt); break;
          /* ---- Kolay mod ---- */
          case 'drive_fwd': case 'drive_back':
            api.motors('AB').forEach(m => { m.dir = b.t === 'drive_back' ? -1 : 1; m.on = true; }); break;
          case 'stop': api.motors('AB').forEach(m => m.on = false); break;
          case 'go_fwd_for': case 'go_back_for': {
            const ms = api.motors('AB');
            ms.forEach(m => { m.dir = b.t === 'go_back_for' ? -1 : 1; m.on = true; });
            check(await api.waitTime(Number(p.s)));
            ms.forEach(m => { m.on = false; m.dir = 1; });
            break;
          }
          case 'turn_left': case 'turn_right': {
            const [A, Bm] = api.motors('AB');
            if (!Bm) break;
            const left = b.t === 'turn_left';
            A.dir = left ? -1 : 1; Bm.dir = left ? 1 : -1; A.on = Bm.on = true;
            check(await api.waitTime(api.turnTime(Number(p.a))));
            A.on = Bm.on = false; A.dir = Bm.dir = 1;
            break;
          }
          case 'arm_open': case 'arm_close': {
            const ms = api.motors('A');
            ms.forEach(m => { m.dir = b.t === 'arm_close' ? -1 : 1; m.on = true; });
            check(await api.waitTime(1));
            ms.forEach(m => { m.on = false; m.dir = 1; });
            break;
          }
          case 'repeat': {
            const n = Number(p.n);
            for (let i = 0; n === 0 || i < n; i++) {
              await exec(b.c || []);
              check(await api.waitFrame()); // sonsuz döngünün donmasını engelle
            }
            break;
          }
        }
        // her bloktan sonra kısa bir kare: vurgulama görünür olsun
        check(await api.waitFrame());
      }
    }

    try {
      await exec(program);
      active(null);
      return 'done';
    } catch (e) {
      active(null);
      if (e instanceof Stop) return 'stopped';
      console.error(e);
      return 'error';
    }
  }

  function stop() { if (token) token.cancelled = true; }

  return { run, stop };
})();
