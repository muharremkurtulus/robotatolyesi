/* 6 robot: öğrenme kartları, inşa talimatları, görevler ve örnek çözümler.
   Robot koordinatı: ileri = +x, sol = -z, yukarı = +y. */
RS.Robots = (function () {
  const D = Math.PI / 180;

  /* Ortak araba şasesi: şase sehpaya konur, delikli kirişler altına takılır,
     akslar kirişlerin deliklerinden geçer. Motor ön aksın üstüne oturur;
     motor milindeki dişli, aks üzerindeki dişliyi döndürür (önden çekiş). */
  function carBase(plateId, opts = {}) {
    const px = opts.plateX || 0;
    return [
      { part: plateId, pos: [px, 1.88, 0], title: 'Şaseyi sarı sehpanın üstüne koy' },
      { part: 'beam_8_siyah', pos: [0, 1.4, -1.5], title: 'Sol delikli kirişi şasenin altına tak' },
      { part: 'beam_8_siyah', pos: [0, 1.4, 1.5], title: 'Sağ delikli kirişi şasenin altına tak' },
      { part: 'axle_8', pos: [2.5, 1.4, 0], title: 'Ön aksı kirişlerin deliklerinden geçir' },
      { part: 'axle_8', pos: [-2.5, 1.4, 0], title: 'Arka aksı kirişlerin deliklerinden geçir' },
      { part: 'gearS', pos: [2.5, 1.4, 2.4], group: 'wr', title: 'Küçük dişliyi ön aksın sağ ucuna tak' },
      { part: 'wheel', pos: [2.5, 1.4, 3.2], group: 'wr', title: 'Sağ ön tekerleği aksın ucuna tak' },
      { part: 'wheel', pos: [2.5, 1.4, -3.2], group: 'wl', title: 'Sol ön tekerleği aksın ucuna tak' },
      { part: 'wheel', pos: [-2.5, 1.4, 3.2], group: 'wr', title: 'Sağ arka tekerleği tak' },
      { part: 'wheel', pos: [-2.5, 1.4, -3.2], group: 'wl', title: 'Sol arka tekerleği tak' },
      { part: 'motor', pos: [2.5, 2.28, 0], rot: -90, title: 'Motoru ön aksın tam üstüne tak (mili sağa baksın)' },
      { part: 'gearS', pos: [2.5, 3.08, 2.4], group: 'mg', title: 'İkinci dişliyi motorun miline tak: iki dişli birbirine geçmeli!' }
    ];
  }

  const ALL_FX = ['light', 'sound', 'display'];
  const MOTOR = ['motor_on', 'motor_off', 'motor_for', 'motor_power', 'motor_dir'];
  const FLOW = ['wait_time', 'repeat'];

  const B = (t, p = {}, extra = {}) => Object.assign({ t, p }, extra);

  const list = [
    /* =============== 1. MOTOR =============== */
    {
      id: 'r1', no: 1, name: 'Hızlı Rover', concept: 'Motor', color: '#2f7bff', icon: '⚙️',
      desc: 'İlk robotun! Motorun nasıl çalıştığını öğren: güç, yön ve süre.',
      type: 'car', motors: 1, sensors: [], radius: 4.4,
      blocks: [...MOTOR, ...FLOW, ...ALL_FX],
      learn: [
        { title: 'Akıllı Hub: Robotun Beyni', img: 'hub', text: 'Akıllı Hub, robotun beynidir. İçinde pil vardır ve yazdığın kodu çalıştırır. Motorları ve sensörleri A ve B bağlantı noktalarına takarız.', list: ['🔌 A ve B olmak üzere 2 bağlantı noktası', '💡 Rengi değişen ışığı var', '📶 Bilgisayarla kablosuz konuşur'] },
        { title: 'Motor Nedir?', img: 'motor', text: 'Motor, elektrik enerjisini dönme hareketine çevirir. Motorun miline bir dişli takarız. Bu dişli aksın üstündeki dişliyi döndürür, aks da tekerlekleri döndürür. Böylece robot hareket eder!', list: ['⚡ Güç: 1 ile 10 arası (10 en hızlısı)', '🔄 Yön: ileri ya da geri dönebilir', '⏱️ Süre: kaç saniye çalışacağını sen seçersin'] },
        { title: 'Dişliler Hareketi Taşır', img: 'gearS', text: 'İki dişli birbirine geçince biri dönerken öteki de döner, ama ters yöne! Robotunda motor dişlisi aks dişlisini çevirecek. Kodlarken dişlilerin döndüğünü izle.', list: ['⚙️ Motor → dişli', '⚙️ Dişli → aks', '🛞 Aks → tekerlek'] },
        { title: 'Motor Blokları', img: 'wheel', text: 'Kodlarken motoru bloklarla yönetiriz. Önce gücü ve yönü ayarla, sonra motoru çalıştır.', list: ['⚙️ Motor Aç: durdurana kadar döner', '⏳ Motor … sn: belirli süre döner, sonra durur', '⏹️ Motor Dur: motoru durdurur'] }
      ],
      steps: [
        ...carBase('plate_8x4_koyugri'),
        { part: 'hub', pos: [-1.5, 2.28, 0], title: 'Akıllı Hub’ı motorun arkasına yerleştir' },
        { part: 'eyes', pos: [3, 3.86, 0], title: 'Gözleri motorun üstüne tak' },
        { part: 'antenna_kirmizi', pos: [-3.5, 4.68, 1.5], title: 'Anteni hub’ın üstüne tak' }
      ],
      extras: ['plate_8x4_mavi', 'beam_8_kirmizi', 'plate_6x6_koyugri', 'axle_8', 'dsensor', 'antenna_mavi', 'brick_2x2_sari', 'slope_kirmizi', 'gear', 'round_yesil'],
      missions: [
        {
          title: 'İlk Sürüş', desc: 'Rover’ı yeşil bitiş bölgesine sür ve orada dursun. Motorun kaç saniye çalışması gerekiyor?',
          hint: '“Motor … sn” bloğunu sürükle. Süreyi değiştirmek için bloğun altındaki sayıya tıkla. 1 saniye yetmez, daha fazlasını dene!',
          par: 1, timeLimit: 30,
          arena: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: 5, z: 0, w: 6, d: 8, color: 'yesil', label: 'BİTİŞ', target: true }], flags: [{ x: 8.5, z: 4.5 }] },
          check: S => (S.ended && S.stopped && S.inZone(S.zones[0])) ? 'success' : null,
          endFail: 'Rover bitiş bölgesinde durmadı. Süreyi değiştirip tekrar dene!',
          solution: [B('motor_for', { s: 5 })],
          easy: { hint: '“İleri git” bloğunu Başla’nın yanına sürükle, yapboz gibi takılsın. Sonra altındaki sayıya tıklayıp süreyi değiştir. 2 saniye yetmez, daha fazlasını dene!', sol: [B('go_fwd_for', { s: 5 })] }
        },
        {
          title: 'Geri Vites', desc: 'Rover’ı geri geri sürerek mavi garaja park et. Arka duvara çarpma!',
          hint: 'Önce “Yön” bloğunu geri (↺) olarak ayarla, sonra motoru birkaç saniye çalıştır.',
          par: 2, timeLimit: 30,
          arena: {
            start: { x: 2, z: 0, yaw: 0 },
            zones: [{ x: -11, z: 0, w: 7, d: 9, color: 'mavi', label: 'GARAJ', target: true }],
            walls: [{ x: -15.5, z: 0, w: 1, d: 11, h: 3, color: 'kirmizi' }, { x: -11, z: 5.3, w: 9, d: 1, h: 2, color: 'beyaz' }, { x: -11, z: -5.3, w: 9, d: 1, h: 2, color: 'beyaz' }]
          },
          check: S => (S.ended && S.stopped && S.inZone(S.zones[0])) ? 'success' : null,
          endFail: 'Garaja park edemedin. Yönü ve süreyi kontrol et!',
          solution: [B('motor_dir', { d: 'geri' }), B('motor_for', { s: 3 })],
          easy: { hint: 'Bu sefer “Geri git” bloğunu kullan. Kaç saniye geri gitmeli? 2, 3, 4 deneyebilirsin.', sol: [B('go_back_for', { s: 3 })] }
        },
        {
          title: 'Tam İsabet', desc: 'Sarı bölge çok dar! Gücü ve süreyi ayarlayarak tam sarı bölgede dur.',
          hint: '“Güç” bloğu ile motoru yavaşlatabilirsin. Güç 8 iken robot saniyede yaklaşık 4 birim gider. Hedef yaklaşık 26 birim uzakta.',
          par: 2, timeLimit: 40,
          arena: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: 11.5, z: 0, w: 3, d: 8, color: 'sari', label: 'HEDEF', target: true }], flags: [{ x: 13, z: 4.5 }] },
          check: S => (S.ended && S.stopped && S.inZone(S.zones[0])) ? 'success' : null,
          endFail: 'Sarı bölgede durmadın. Gücü ya da süreyi biraz değiştir.',
          solution: [B('motor_power', { v: 8 }), B('motor_for', { s: 6.5 })],
          easy: { hint: 'Robot 1 saniyede yaklaşık 4 kare gider. Sarı bölge 26 kare uzakta. Süreyi yarım saniyelik adımlarla ayarla!', sol: [B('go_fwd_for', { s: 6.5 })] }
        }
      ],
      free: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: 6, z: -6, w: 5, d: 5, color: 'yesil' }, { x: 10, z: 7, w: 5, d: 5, color: 'sari' }, { x: -4, z: 9, w: 6, d: 3, color: 'mavi' }], walls: [{ x: 18, z: 0, w: 1, d: 20, h: 2, color: 'kirmizi' }] }
    },

    /* =============== 2. MESAFE SENSÖRÜ =============== */
    {
      id: 'r2', no: 2, name: 'Engel Avcısı', concept: 'Mesafe Sensörü', color: '#13b39a', icon: '📡',
      desc: 'Mesafe sensörü ile önündeki engeli gör ve çarpmadan dur!',
      type: 'car', motors: 1, sensors: ['dist'], radius: 4.4, distFront: 3.7,
      blocks: [...MOTOR, 'wait_time', 'wait_dist', 'repeat', ...ALL_FX],
      learn: [
        { title: 'Mesafe Sensörü', img: 'dsensor', text: 'Mesafe sensörü (hareket sensörü), önündeki cisme ne kadar uzak olduğunu ölçer. Görünmez bir ışın gönderir ve yansıyan ışını yakalar.', list: ['📏 0 = çok yakın, 10 = uzak', '👀 Sadece önüne bakar', '🚧 Engelleri fark etmek için harika'] },
        { title: '“Bekle” Bloğu ile Sensör', img: 'dsensor', text: '“Mesafe … olana kadar bekle” bloğu, sensör o değeri görene kadar programı bekletir. Motor bu sırada çalışmaya devam eder!', list: ['1️⃣ Motoru aç', '2️⃣ Mesafe < 3 olana kadar bekle', '3️⃣ Motoru durdur'] },
        { title: 'Gerçek Hayatta', img: 'hub', text: 'Arabaların park sensörleri, otomatik kapılar ve robot süpürgeler mesafe sensörü kullanır. Sen de robotuna bu yeteneği kazandıracaksın!', list: ['🚗 Park sensörü “bip bip” yapar', '🚪 Otomatik kapı sen yaklaşınca açılır', '🤖 Robot süpürge duvara çarpmaz'] }
      ],
      steps: [
        ...carBase('plate_8x4_mavi'),
        { part: 'hub', pos: [-1.5, 2.28, 0], title: 'Akıllı Hub’ı motorun arkasına yerleştir' },
        { part: 'dsensor', pos: [2.5, 3.86, 0], title: 'Mesafe sensörünü motorun üstüne, öne bakacak şekilde tak' },
        { part: 'slope_mavi', pos: [-3, 4.68, 1], title: 'Sağ kanadı hub’ın üstüne tak' },
        { part: 'slope_mavi', pos: [-3, 4.68, -1], title: 'Sol kanadı hub’ın üstüne tak' }
      ],
      extras: ['plate_8x4_koyugri', 'csensor', 'tsensor', 'slope_kirmizi', 'brick_2x4_mavi', 'axle_8', 'eyes', 'light_sari', 'plate_2x4_mavi', 'beam_7_kirmizi'],
      missions: [
        {
          title: 'Duvara Çarpma!', desc: 'Robot ileri gitsin ve duvara yaklaşınca dursun. Asla çarpmasın!',
          hint: 'Motor Aç → Mesafe < 3 olana kadar bekle → Motor Dur. Mesafe sensörü yeşil ışın olarak görünüyor.',
          par: 3, timeLimit: 30,
          arena: { start: { x: -14, z: 0, yaw: 0 }, walls: [{ x: 9, z: 0, w: 2, d: 14, h: 3, color: 'kirmizi' }] },
          check: S => (S.ended && S.stopped && !S.collided && S.dist <= 4) ? 'success' : null,
          endFail: 'Robot duvarın yakınında durmadı. Mesafe bloğunu kullan!',
          solution: [B('motor_on'), B('wait_dist', { op: '<', v: 3 }), B('motor_off')],
          easy: { hint: 'İleri sür → Mesafe < 3 olana kadar bekle → Dur. Robot duvarı görene kadar gider!', sol: [B('drive_fwd'), B('wait_dist', { op: '<', v: 3 }), B('stop')] }
        },
        {
          title: 'Dur ve Uyar', desc: 'Engeli görünce dur, hub ışığını kırmızı yap ve bir uyarı sesi çal.',
          hint: 'Önceki çözüme ışık (💡) ve ses (🔊) bloklarını ekle. Işığın rengini kırmızı seç.',
          par: 5, timeLimit: 30,
          arena: { start: { x: -14, z: 0, yaw: 0 }, walls: [{ x: 7, z: 0, w: 2, d: 14, h: 3, color: 'sari' }] },
          check: S => (S.ended && S.stopped && !S.collided && S.dist <= 4 && S.light === 'kirmizi' && S.sounds > 0) ? 'success' : null,
          endFail: 'Durdun mu, ışık kırmızı mı, ses çaldı mı? Hepsini kontrol et.',
          solution: [B('motor_on'), B('wait_dist', { op: '<', v: 3 }), B('motor_off'), B('light', { c: 'kirmizi' }), B('sound', { s: 'alarm' })],
          easy: { hint: 'Önceki çözüme 💡 Işık (kırmızı) ve 🔊 Ses bloklarını ekle.', sol: [B('drive_fwd'), B('wait_dist', { op: '<', v: 3 }), B('stop'), B('light', { c: 'kirmizi' }), B('sound', { s: 'alarm' })] }
        },
        {
          title: 'Gizemli Engel', desc: 'Engel her seferinde farklı yerde! Süre ile değil, sensörle çöz.',
          hint: 'Sabit bir süre işe yaramaz çünkü engel yer değiştiriyor. Sensör beklemesi her durumda çalışır. Birkaç kez çalıştırıp dene!',
          par: 3, timeLimit: 30,
          arena: {
            start: { x: -14, z: 0, yaw: 0 }, walls: [{ x: 6, z: 0, w: 2, d: 10, h: 3, color: 'mor' }],
            randomize: A => { A.walls[0].x = -2 + Math.random() * 16; }
          },
          check: S => (S.ended && S.stopped && !S.collided && S.dist <= 4) ? 'success' : null,
          endFail: 'Engelin önünde durmadın. Mesafe sensörünü kullan!',
          solution: [B('motor_on'), B('wait_dist', { op: '<', v: 3 }), B('motor_off')],
          easy: { hint: 'Engel her seferinde yer değiştiriyor. “İleri git … sn” yerine sensörü kullan: İleri sür → Mesafe bekle → Dur.', sol: [B('drive_fwd'), B('wait_dist', { op: '<', v: 3 }), B('stop')] }
        }
      ],
      free: { start: { x: -14, z: 0, yaw: 0 }, walls: [{ x: 10, z: 0, w: 2, d: 10, h: 3, color: 'kirmizi' }, { x: -2, z: 10, w: 8, d: 2, h: 2, color: 'sari' }, { x: 2, z: -11, w: 6, d: 2, h: 2, color: 'mavi' }] }
    },

    /* =============== 3. RENK SENSÖRÜ =============== */
    {
      id: 'r3', no: 3, name: 'Renk Kâşifi', concept: 'Renk Sensörü', color: '#ec4c97', icon: '🎨',
      desc: 'Zemindeki renkleri oku, doğru renkte dur ve ışığını değiştir.',
      type: 'car', motors: 1, sensors: ['color'], radius: 4.6, colorFront: 5,
      blocks: [...MOTOR, 'wait_time', 'wait_color', 'repeat', ...ALL_FX],
      learn: [
        { title: 'Renk Sensörü', img: 'csensor', text: 'Renk sensörü, altındaki yüzeyin rengini okur. Küçük bir ışık yakar ve yüzeyden dönen ışığın rengini ölçer.', list: ['🔴 Kırmızı  🟡 Sarı  🟢 Yeşil  🔵 Mavi', '⬇️ Yere yakın ve aşağı bakmalı', '🎯 Çizgi ve bölge bulmak için süper'] },
        { title: '“Renk Bekle” Bloğu', img: 'csensor', text: '“Renk … olana kadar bekle” bloğu, sensör seçtiğin rengi görene kadar bekler. Robot o sırada ilerlemeye devam edebilir.', list: ['1️⃣ Motoru aç', '2️⃣ Kırmızı görene kadar bekle', '3️⃣ Motoru durdur'] },
        { title: 'Gerçek Hayatta', img: 'hub', text: 'Fabrikalarda robotlar ürünleri renklerine göre ayırır. Çizgi izleyen robotlar yerdeki çizgiyi renk sensörüyle takip eder.', list: ['🏭 Geri dönüşüm ayırma robotları', '🛣️ Çizgi izleyen robotlar', '🍎 Meyve olgunluğu kontrolü'] }
      ],
      steps: [
        ...carBase('plate_10x4_yesil', { plateX: 1 }),
        { part: 'csensor', pos: [5, 0.68, 0], title: 'Renk sensörünü öne, aşağı bakacak şekilde tak' },
        { part: 'hub', pos: [-1.5, 2.28, 0], title: 'Akıllı Hub’ı motorun arkasına yerleştir' },
        { part: 'eyes', pos: [5.5, 2.28, 0], title: 'Gözleri tak' },
        { part: 'light_sari', pos: [4.5, 2.28, 1.5], title: 'Sağ farı tak' },
        { part: 'light_sari', pos: [4.5, 2.28, -1.5], title: 'Sol farı tak' }
      ],
      extras: ['plate_8x4_yesil', 'plate_10x4_mavi', 'dsensor', 'tsensor', 'light_kirmizi', 'brick_1x2_yesil', 'cone_turuncu', 'antenna_sari', 'gear', 'round_kirmizi'],
      missions: [
        {
          title: 'Kırmızıda Dur', desc: 'İleri git ve kırmızı çizgiyi görünce hemen dur.',
          hint: 'Motor Aç → Renk = kırmızı olana kadar bekle → Motor Dur.',
          par: 3, timeLimit: 30,
          arena: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: 7, z: 0, w: 2, d: 14, color: 'kirmizi' }] },
          check: S => (S.ended && S.stopped && S.color === 'kirmizi') ? 'success' : null,
          endFail: 'Sensör kırmızının üstünde değil. Renk bekle bloğunu kullan!',
          solution: [B('motor_on'), B('wait_color', { c: 'kirmizi' }), B('motor_off')],
          easy: { hint: 'İleri sür → Renk = kırmızı bekle → Dur.', sol: [B('drive_fwd'), B('wait_color', { c: 'kirmizi' }), B('stop')] }
        },
        {
          title: 'Renk Işığı', desc: 'Sarı çizgiyi görünce ışığı sarı yap. Mavi çizgiye gelince dur ve ışığı mavi yap.',
          hint: 'Motor Aç → Sarı bekle → Işık sarı → Mavi bekle → Motor Dur → Işık mavi.',
          par: 6, timeLimit: 30,
          arena: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: -3, z: 0, w: 2, d: 14, color: 'sari' }, { x: 8, z: 0, w: 2, d: 14, color: 'mavi' }] },
          check: S => (S.ended && S.stopped && S.color === 'mavi' && S.light === 'mavi' && S.lightHistory.includes('sari')) ? 'success' : null,
          endFail: 'Mavide durup ışığı mavi yaptın mı? Sarıda ışık sarı oldu mu?',
          solution: [B('motor_on'), B('wait_color', { c: 'sari' }), B('light', { c: 'sari' }), B('wait_color', { c: 'mavi' }), B('motor_off'), B('light', { c: 'mavi' })],
          easy: { hint: 'İleri sür → Sarı bekle → Işık sarı → Mavi bekle → Dur → Işık mavi.', sol: [B('drive_fwd'), B('wait_color', { c: 'sari' }), B('light', { c: 'sari' }), B('wait_color', { c: 'mavi' }), B('stop'), B('light', { c: 'mavi' })] }
        },
        {
          title: 'Yeşil Hazine', desc: 'Renkli çizgilerin sırası her seferinde değişiyor. Yeşil çizgiyi bul ve orada dur!',
          hint: 'Robot diğer renklerin üstünden geçip gidebilir. Sadece yeşili bekle.',
          par: 3, timeLimit: 30,
          arena: {
            start: { x: -14, z: 0, yaw: 0 },
            zones: [{ x: -4, z: 0, w: 2, d: 14, color: 'kirmizi' }, { x: 1, z: 0, w: 2, d: 14, color: 'mavi' }, { x: 6, z: 0, w: 2, d: 14, color: 'yesil' }, { x: 11, z: 0, w: 2, d: 14, color: 'sari' }],
            randomize: A => {
              const xs = [-4, 1, 6, 11].sort(() => Math.random() - 0.5);
              A.zones.forEach((z, i) => z.x = xs[i]);
            }
          },
          check: S => (S.ended && S.stopped && S.color === 'yesil') ? 'success' : null,
          endFail: 'Yeşilin üstünde durmadın. Renk bekle bloğunda yeşili seç.',
          solution: [B('motor_on'), B('wait_color', { c: 'yesil' }), B('motor_off')],
          easy: { hint: 'Robot öteki renklerin üstünden geçebilir. Sadece yeşili bekle: İleri sür → Yeşil bekle → Dur.', sol: [B('drive_fwd'), B('wait_color', { c: 'yesil' }), B('stop')] }
        }
      ],
      free: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: -5, z: 0, w: 2, d: 14, color: 'kirmizi' }, { x: 0, z: 0, w: 2, d: 14, color: 'sari' }, { x: 5, z: 0, w: 2, d: 14, color: 'yesil' }, { x: 10, z: 0, w: 2, d: 14, color: 'mavi' }], walls: [{ x: 18, z: 0, w: 1, d: 16, h: 2, color: 'beyaz' }] }
    },

    /* =============== 4. EĞİM SENSÖRÜ =============== */
    {
      id: 'r4', no: 4, name: 'Eğim Pilotu', concept: 'Eğim Sensörü', color: '#ff9a1f', icon: '📐',
      desc: 'Eğim sensörünü kumanda gibi kullan: eğdiğin yöne göre robot hareket etsin!',
      type: 'car', motors: 1, sensors: ['tilt'], radius: 4.4,
      blocks: [...MOTOR, 'wait_time', 'wait_tilt', 'repeat', ...ALL_FX],
      learn: [
        { title: 'Eğim Sensörü', img: 'tsensor', text: 'Eğim sensörü hangi yöne eğildiğini algılar: ileri, geri, sola, sağa ya da düz (eğim yok).', list: ['⬆️ İleri   ⬇️ Geri', '⬅️ Sol   ➡️ Sağ', '⏺️ Düz: eğim yok'] },
        { title: 'Sonsuz Döngü', img: 'tsensor', text: 'Robotun eğimi sürekli kontrol etmesi için “Tekrarla ∞” bloğunu kullanırız. İçindeki bloklar sonsuza kadar tekrar eder.', list: ['🔁 Döngü içine blokları bırak', '📐 Eğim ileri olana kadar bekle → motor aç', '⏺️ Eğim yok olana kadar bekle → motor dur'] },
        { title: 'Sen Kumandansın!', img: 'hub', text: 'Bu robotta eğim sensörünü SEN eğeceksin. Sağ paneldeki yön tuşlarını ya da klavyedeki ok tuşlarını kullan.', list: ['🎮 Ok tuşlarına basılı tut', '🧭 Bırakınca sensör düz olur', '✈️ Uçak kumandaları da eğim kullanır'] }
      ],
      steps: [
        ...carBase('plate_8x4_turuncu'),
        { part: 'hub', pos: [-1.5, 2.28, 0], title: 'Akıllı Hub’ı motorun arkasına yerleştir' },
        { part: 'tsensor', pos: [-2.5, 4.68, 0], group: 'tilt', title: 'Eğim sensörünü hub’ın üstüne tak' },
        { part: 'slope_turuncu', pos: [2.5, 3.86, 1], title: 'Sağ burun parçasını motorun üstüne tak' },
        { part: 'slope_turuncu', pos: [2.5, 3.86, -1], title: 'Sol burun parçasını motorun üstüne tak' }
      ],
      extras: ['plate_8x4_kirmizi', 'csensor', 'dsensor', 'slope_mavi', 'brick_2x4_turuncu', 'cone_turuncu', 'antenna_yesil', 'axle_8', 'round_sari', 'brick_1x4_beyaz'],
      missions: [
        {
          title: 'Eğ ve Sür', desc: 'Sensörü ileri eğince robot gitsin, düz bırakınca dursun. Robotu yeşil bayrağa götür ve orada durdur.',
          hint: 'Tekrarla ∞ içine: Eğim ileri bekle → Motor Aç → Eğim yok bekle → Motor Dur. Sonra Çalıştır’a basıp ▲ tuşunu basılı tut!',
          par: 6, timeLimit: 60,
          arena: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: 9, z: 0, w: 6, d: 8, color: 'yesil', label: 'BAYRAK', target: true }], flags: [{ x: 12, z: 4.5 }] },
          check: S => (S.t > 0.5 && S.stopped && S.inZone(S.zones[0])) ? 'success' : null,
          endFail: 'Robot bayrakta durmadı.',
          solution: [B('repeat', { n: 0 }, { c: [B('wait_tilt', { d: 'ileri' }), B('motor_dir', { d: 'ileri' }), B('motor_on'), B('wait_tilt', { d: 'yok' }), B('motor_off')] })],
          easy: { hint: 'Tekrarla ∞ bloğunun içine: Eğim ▲ bekle → İleri sür → Eğim ● bekle → Dur. Çalıştır’a bas, sonra ▲ tuşuna basılı tut!', sol: [B('repeat', { n: 0 }, { c: [B('wait_tilt', { d: 'ileri' }), B('drive_fwd'), B('wait_tilt', { d: 'yok' }), B('stop')] })] }
        },
        {
          title: 'Git ve Dön', desc: 'Önce sarı bölgeye git, sonra geri geri gelerek mavi bölgede dur. ▲ ileri, ▼ geri!',
          hint: 'Döngüye ikinci bir parça ekle: Eğim geri bekle → Yön geri → Motor Aç → Eğim yok bekle → Motor Dur. İleri kısmına da “Yön ileri” eklemeyi unutma.',
          par: 11, timeLimit: 90,
          arena: { start: { x: -6, z: 0, yaw: 0 }, zones: [{ x: 10, z: 0, w: 5, d: 8, color: 'sari', label: '1', target: true }, { x: -14, z: 0, w: 5, d: 8, color: 'mavi', label: '2', target: true }] },
          check: S => {
            if (S.inZone(S.zones[0])) S.vars.visited = true;
            return (S.vars.visited && S.stopped && S.inZone(S.zones[1])) ? 'success' : null;
          },
          endFail: 'Önce sarıya, sonra maviye git.',
          solution: [B('repeat', { n: 0 }, { c: [B('wait_tilt', { d: 'ileri' }), B('motor_dir', { d: 'ileri' }), B('motor_on'), B('wait_tilt', { d: 'yok' }), B('motor_off'), B('wait_tilt', { d: 'geri' }), B('motor_dir', { d: 'geri' }), B('motor_on'), B('wait_tilt', { d: 'yok' }), B('motor_off')] })],
          easy: { hint: 'Döngünün içine geri gitmeyi de ekle: Eğim ▼ bekle → Geri sür → Eğim ● bekle → Dur.', sol: [B('repeat', { n: 0 }, { c: [B('wait_tilt', { d: 'ileri' }), B('drive_fwd'), B('wait_tilt', { d: 'yok' }), B('stop'), B('wait_tilt', { d: 'geri' }), B('drive_back'), B('wait_tilt', { d: 'yok' }), B('stop')] })] }
        },
        {
          title: 'Gizli Mesaj', desc: 'Sensörü sola eğince ışık kırmızı olsun ve bip sesi çalsın. Sağa eğince ekranda “Merhaba” yazsın.',
          hint: 'Eğim sol bekle → Işık kırmızı → Ses bip → Eğim sağ bekle → Ekrana “Merhaba” yaz. Çalıştırdıktan sonra ◀ ve ▶ tuşlarını dene.',
          par: 5, timeLimit: 60,
          arena: { start: { x: -2, z: 0, yaw: 0 } },
          check: S => (S.lightHistory.includes('kirmizi') && S.sounds > 0 && S.displays.length > 0) ? 'success' : null,
          endFail: 'Işık, ses ve ekran mesajının hepsi gerekli.',
          solution: [B('wait_tilt', { d: 'sol' }), B('light', { c: 'kirmizi' }), B('sound', { s: 'bip' }), B('wait_tilt', { d: 'sag' }), B('display', { txt: 'Merhaba' })],
          easy: { hint: 'Eğim ◀ bekle → Işık kırmızı → Ses → Eğim ▶ bekle → Ekrana yaz. Çalıştırdıktan sonra ◀ ve ▶ tuşlarını dene.', sol: [B('wait_tilt', { d: 'sol' }), B('light', { c: 'kirmizi' }), B('sound', { s: 'bip' }), B('wait_tilt', { d: 'sag' }), B('display', { txt: 'Merhaba' })] }
        }
      ],
      free: { start: { x: -14, z: 0, yaw: 0 }, zones: [{ x: 10, z: 0, w: 5, d: 8, color: 'yesil' }, { x: -2, z: 9, w: 5, d: 4, color: 'mavi' }], walls: [{ x: 18, z: 0, w: 1, d: 16, h: 2, color: 'turuncu' }] }
    },

    /* =============== 5. AKILLI BARİYER =============== */
    {
      id: 'r5', no: 5, name: 'Akıllı Bariyer', concept: 'Motor + Mesafe', color: '#8752d6', icon: '🚧',
      desc: 'Araba yaklaşınca kendiliğinden açılan otopark bariyeri yap!',
      type: 'gate', motors: 1, sensors: ['dist'], radius: 4, noStand: true,
      pivot: [2.9, 3.6, -1],
      blocks: [...MOTOR, 'wait_time', 'wait_dist', 'repeat', ...ALL_FX],
      learn: [
        { title: 'Otomatik Bariyer', img: 'beam_12_kirmizi', text: 'Otoparklarda araba yaklaşınca bariyer kendiliğinden açılır. Bunu bir motor ve bir mesafe sensörü ile yapabiliriz!', list: ['📡 Sensör arabayı görür', '⚙️ Motor kolu kaldırır', '⏱️ Bir süre bekler ve kolu indirir'] },
        { title: 'Motor ile Döndürmek', img: 'gear', text: 'Bu sefer motor tekerlek değil, bir kol döndürecek. Yön ileri: kol yukarı kalkar. Yön geri: kol aşağı iner. Kol en fazla 90° kalkar.', list: ['↻ İleri = AÇ', '↺ Geri = KAPAT', '⏳ 1 saniye yeterli'] },
        { title: 'Tekrar Tekrar', img: 'dsensor', text: 'Birden çok araba gelecek! Her araba için aynı şeyi yapmak üzere bütün adımları “Tekrarla ∞” içine koy.', list: ['🔁 Sonsuz döngü', '🚗 Her araba için: bekle → aç → bekle → kapat', '🚦 Işıkla trafik lambası yap'] }
      ],
      steps: [
        { part: 'plate_6x8_koyugri', pos: [0, 0, 0.5], title: 'Taban plakasını yerleştir' },
        { part: 'brick_2x2_sari', pos: [1.5, 0.4, -1], title: 'Kule tuğlası 1' },
        { part: 'brick_2x2_sari', pos: [1.5, 1.6, -1], title: 'Kule tuğlası 2' },
        { part: 'motor', pos: [0.5, 2.8, -1], title: 'Motoru kulenin üstüne tak' },
        { part: 'gear', pos: [3.0, 3.6, -1], rot: 90, group: 'arm', title: 'Dişliyi motora tak' },
        { part: 'beam_12_kirmizi', pos: [2.9, 3.6, -6.5], rot: 90, group: 'arm', title: 'Bariyer kolunu tak' },
        { part: 'plate_1x2_beyaz', pos: [2.9, 4.08, -5], group: 'arm', title: 'Beyaz şerit 1' },
        { part: 'plate_1x2_beyaz', pos: [2.9, 4.08, -9], group: 'arm', title: 'Beyaz şerit 2' },
        { part: 'hub', pos: [0, 0.4, 2], title: 'Akıllı Hub’ı yerleştir' },
        { part: 'dsensor', pos: [-1.8, 0.4, -1.5], rot: 180, title: 'Mesafe sensörünü yola bakacak şekilde tak' },
        { part: 'cone_turuncu', pos: [-2.5, 0.4, 4], title: 'Uyarı konisi' }
      ],
      extras: ['plate_6x6_koyugri', 'brick_2x2_kirmizi', 'beam_7_kirmizi', 'beam_12_mavi', 'csensor', 'wheel', 'plate_1x2_kirmizi', 'tsensor', 'brick_2x4_sari', 'antenna_kirmizi'],
      missions: [
        {
          title: 'Kapıyı Aç', desc: 'Araba bariyere yaklaşınca kolu kaldır. 3 arabanın da geçmesini sağla!',
          hint: 'Mesafe < 5 olana kadar bekle → Motor 1 sn. Kol açık kalırsa bütün arabalar geçer.',
          par: 2, timeLimit: 60, cars: [1, 8, 15], carsGoal: 3,
          arena: { start: { x: 0, z: 6, yaw: 0 }, road: true },
          check: S => (S.carsPassed >= 3) ? 'success' : null,
          endFail: 'Arabalar geçemedi. Bariyeri açtın mı?',
          solution: [B('wait_dist', { op: '<', v: 5 }), B('motor_for', { s: 1 })],
          easy: { hint: 'Mesafe < 5 bekle → Kolu aç. Kol açık kalırsa bütün arabalar geçer!', sol: [B('wait_dist', { op: '<', v: 5 }), B('arm_open')] }
        },
        {
          title: 'Aç ve Kapat', desc: 'Her araba için: yaklaşınca aç, 2 saniye bekle, sonra kapat. 3 araba geçsin ve bariyer en sonda kapalı olsun.',
          hint: 'Tekrarla ∞ içine: Mesafe < 5 bekle → Yön ileri → Motor 1 sn → Bekle 2 sn → Yön geri → Motor 1 sn.',
          par: 7, timeLimit: 70, cars: [1, 9, 17], carsGoal: 3,
          arena: { start: { x: 0, z: 6, yaw: 0 }, road: true },
          check: S => (S.carsPassed >= 3 && S.gateCloses >= 3 && S.arm < 10) ? 'success' : null,
          endFail: 'Her arabadan sonra bariyeri kapatmalısın.',
          solution: [B('repeat', { n: 0 }, { c: [B('wait_dist', { op: '<', v: 5 }), B('motor_dir', { d: 'ileri' }), B('motor_for', { s: 1 }), B('wait_time', { s: 2 }), B('motor_dir', { d: 'geri' }), B('motor_for', { s: 1 })] })],
          easy: { hint: 'Tekrarla ∞ içine: Mesafe < 5 bekle → Kolu aç → 2 sn bekle → Kolu kapat.', sol: [B('repeat', { n: 0 }, { c: [B('wait_dist', { op: '<', v: 5 }), B('arm_open'), B('wait_time', { s: 2 }), B('arm_close')] })] }
        },
        {
          title: 'Trafik Lambası', desc: 'Bariyer açıkken ışık yeşil, kapalıyken kırmızı olsun. 3 araba geçsin, sonunda bariyer kapalı ve ışık kırmızı olsun.',
          hint: 'Önceki çözümde açmadan önce “Işık yeşil”, kapattıktan sonra “Işık kırmızı” ekle.',
          par: 9, timeLimit: 70, cars: [1, 9, 17], carsGoal: 3,
          arena: { start: { x: 0, z: 6, yaw: 0 }, road: true },
          check: S => (S.carsPassed >= 3 && S.gateCloses >= 3 && S.arm < 10 && S.light === 'kirmizi' && S.lightHistory.includes('yesil')) ? 'success' : null,
          endFail: 'Işık açıkken yeşil, kapalıyken kırmızı olmalı.',
          solution: [B('repeat', { n: 0 }, { c: [B('wait_dist', { op: '<', v: 5 }), B('light', { c: 'yesil' }), B('motor_dir', { d: 'ileri' }), B('motor_for', { s: 1 }), B('wait_time', { s: 2 }), B('motor_dir', { d: 'geri' }), B('motor_for', { s: 1 }), B('light', { c: 'kirmizi' })] })],
          easy: { hint: 'Önceki çözüme ekle: açmadan önce Işık yeşil, kapattıktan sonra Işık kırmızı.', sol: [B('repeat', { n: 0 }, { c: [B('wait_dist', { op: '<', v: 5 }), B('light', { c: 'yesil' }), B('arm_open'), B('wait_time', { s: 2 }), B('arm_close'), B('light', { c: 'kirmizi' })] })] }
        }
      ],
      free: { start: { x: 0, z: 6, yaw: 0 }, road: true, carsEvery: 7 }
    },

    /* =============== 6. SÜPER KEŞİF ROBOTU =============== */
    {
      id: 'r6', no: 6, name: 'Süper Kâşif', concept: '2 Motor + Sensörler', color: '#ef3e3e', icon: '🚀',
      desc: 'İki motorlu paletli robot! Dönmeyi öğren, engellerden kaç, hedefi bul.',
      type: 'tank', motors: 2, sensors: ['dist', 'color'], radius: 5.4, distFront: 4.2, colorFront: 1, track: 9.6, stand: { x: -0.6, w: 1.0, h: 2.18 },
      blocks: [...MOTOR, 'wait_time', 'wait_dist', 'wait_color', 'repeat', ...ALL_FX],
      learn: [
        { title: 'İki Motor = Dönebilmek', img: 'motor', text: 'Bu robotun iki motoru var: A sol tekerlekleri, B sağ tekerlekleri döndürür. İkisi aynı yöne dönerse robot düz gider.', list: ['A ➜ sol tekerlekler', 'B ➜ sağ tekerlekler', 'AB ➜ ikisi birden'] },
        { title: 'Nasıl Döner?', img: 'wheel', text: 'Bir motor ileri, diğeri geri dönerse robot olduğu yerde döner! Tanklar ve robot süpürgeler böyle döner.', list: ['↩️ Sola dön: A geri, B ileri', '↪️ Sağa dön: A ileri, B geri', '🎯 Dönüş süresini dene-ölç'] },
        { title: 'Hepsi Bir Arada', img: 'hub', text: 'Bu son robotta öğrendiğin her şeyi kullanacaksın: motorlar, mesafe sensörü ve renk sensörü. Gerçek bir kâşif gibi!', list: ['📡 Mesafe: engelleri gör', '🎨 Renk: hedefi bul', '🧠 Hepsini birleştiren kod'] }
      ],
      steps: [
        { part: 'plate_8x6_acikmavi', pos: [0, 2.18, 0], title: 'Geniş şaseyi sarı sehpanın üstüne koy' },
        { part: 'motor', pos: [-2.5, 0.6, -2.1], rot: 90, title: 'Sol motoru şasenin altına tak, mili sola baksın (A portu)' },
        { part: 'motor', pos: [-2.5, 0.6, 2.1], rot: -90, title: 'Sağ motoru şasenin altına tak, mili sağa baksın (B portu)' },
        { part: 'wheel', pos: [-2.5, 1.4, -4.8], group: 'wl', title: 'Sol arka tekerleği doğrudan A motorunun miline tak' },
        { part: 'wheel', pos: [-2.5, 1.4, 4.8], group: 'wr', title: 'Sağ arka tekerleği doğrudan B motorunun miline tak' },
        { part: 'tbrick_3_siyah', pos: [2.5, 0.62, -2.5], title: 'Sol delikli tuğlayı şasenin ön altına tak' },
        { part: 'tbrick_3_siyah', pos: [2.5, 0.62, 2.5], title: 'Sağ delikli tuğlayı şasenin ön altına tak' },
        { part: 'axle_10', pos: [2.5, 1.4, 0], title: 'Ön aksı delikli tuğlalardan geçir (serbest döner)' },
        { part: 'wheel', pos: [2.5, 1.4, -4.8], group: 'wl', title: 'Sol ön tekerleği aksa tak' },
        { part: 'wheel', pos: [2.5, 1.4, 4.8], group: 'wr', title: 'Sağ ön tekerleği aksa tak' },
        { part: 'csensor', pos: [1, 0.98, 0], title: 'Renk sensörünü şasenin altına, yere bakacak şekilde tak' },
        { part: 'hub', pos: [-1, 2.58, 0], title: 'Akıllı Hub’ı şasenin üstüne tak' },
        { part: 'dsensor', pos: [3, 2.58, 0], title: 'Mesafe sensörünü şasenin önüne tak' },
        { part: 'eyes', pos: [-2, 4.98, 0], title: 'Gözleri hub’ın üstüne tak' },
        { part: 'antenna_sari', pos: [-3.5, 4.98, 1.5], title: 'Anteni tak' }
      ],
      extras: ['plate_8x4_acikmavi', 'axle_8', 'tbrick_3_kirmizi', 'gearS', 'tsensor', 'slope_kirmizi', 'brick_2x4_acikmavi', 'antenna_kirmizi', 'light_sari', 'gear', 'beam_7_kirmizi', 'round_mavi'],
      missions: [
        {
          title: 'Viraj Ustası', desc: 'Düz git, duvara gelmeden sola dön ve yeşil bölgeye gir. Dönmek için motorları ters çevir!',
          hint: 'Motor AB 4 sn → A’nın yönünü geri yap → Motor AB ~1.9 sn (dönüş) → A’nın yönünü ileri yap → Motor AB 3.5 sn.',
          par: 5, timeLimit: 40,
          arena: {
            start: { x: -14, z: 8, yaw: 0 },
            zones: [{ x: 3, z: -8, w: 8, d: 7, color: 'yesil', label: 'HEDEF', target: true }],
            walls: [{ x: 12, z: 6, w: 2, d: 16, h: 3, color: 'kirmizi' }, { x: -9, z: 0, w: 8, d: 2, h: 2, color: 'beyaz' }]
          },
          check: S => (S.ended && S.stopped && !S.collided && S.inZone(S.zones[0])) ? 'success' : null,
          endFail: 'Yeşil bölgede durmadın. Dönüş süresini ayarla!',
          solution: [B('motor_for', { s: 4.25 }, { port: 'AB' }), B('motor_dir', { d: 'geri' }, { port: 'A' }), B('motor_for', { s: 1.9 }, { port: 'AB' }), B('motor_dir', { d: 'ileri' }, { port: 'A' }), B('motor_for', { s: 3.5 }, { port: 'AB' })],
          easy: { hint: 'İleri git (4 sn) → Sola dön 90° → İleri git. Son sürede kaç saniye gerekir, dene!', sol: [B('go_fwd_for', { s: 4 }), B('turn_left', { a: 90 }), B('go_fwd_for', { s: 3.5 })] }
        },
        {
          title: 'Engelden Kaç', desc: 'İleri git, duvarı görünce dur, sola dön ve mavi bölgeye ulaş. Çarpma yok!',
          hint: 'Motor Aç → Mesafe < 3 bekle → Motor Dur → A geri → Motor 1.9 sn → A ileri → Motor 3 sn.',
          par: 7, timeLimit: 40,
          arena: {
            start: { x: -14, z: 7, yaw: 0 },
            zones: [{ x: -4, z: -9, w: 8, d: 7, color: 'mavi', label: 'HEDEF', target: true }],
            walls: [{ x: 3, z: 4, w: 2, d: 22, h: 3, color: 'sari' }],
            randomize: A => { const x = -1 + Math.random() * 5; A.walls[0].x = x; A.zones[0].x = x - 7; }
          },
          check: S => (S.ended && S.stopped && !S.collided && S.inZone(S.zones[0])) ? 'success' : null,
          endFail: 'Mavi bölgede durmadın. Önce mesafe sensörü ile dur, sonra dön.',
          solution: [B('motor_on', {}, { port: 'AB' }), B('wait_dist', { op: '<', v: 3 }), B('motor_off', {}, { port: 'AB' }), B('motor_dir', { d: 'geri' }, { port: 'A' }), B('motor_for', { s: 1.9 }, { port: 'AB' }), B('motor_dir', { d: 'ileri' }, { port: 'A' }), B('motor_for', { s: 3.5 }, { port: 'AB' })],
          easy: { hint: 'İleri sür → Mesafe < 3 bekle → Dur → Sola dön 90° → İleri git 3.5 sn.', sol: [B('drive_fwd'), B('wait_dist', { op: '<', v: 3 }), B('stop'), B('turn_left', { a: 90 }), B('go_fwd_for', { s: 3.5 })] }
        },
        {
          title: 'Hazine Avı', desc: 'Duvara kadar git, sola dön, sonra yeşil hazineyi bulana kadar ilerle. Hazinede dur ve ışığı yeşil yap!',
          hint: 'Engelden Kaç çözümünü kullan ama son motoru “Motor Aç → Renk yeşil bekle → Motor Dur → Işık yeşil” ile değiştir.',
          par: 10, timeLimit: 45,
          arena: {
            start: { x: -14, z: 7, yaw: 0 },
            zones: [{ x: -4, z: -2, w: 8, d: 2, color: 'kirmizi' }, { x: -4, z: -8, w: 8, d: 3, color: 'yesil', label: 'HAZİNE' }],
            walls: [{ x: 3, z: 4, w: 2, d: 22, h: 3, color: 'mor' }],
            randomize: A => { A.zones[1].z = -6 - Math.random() * 6; }
          },
          check: S => (S.ended && S.stopped && !S.collided && S.color === 'yesil' && S.light === 'yesil') ? 'success' : null,
          endFail: 'Renk sensörü yeşilin üstünde olmalı ve ışık yeşil yanmalı.',
          solution: [B('motor_on', {}, { port: 'AB' }), B('wait_dist', { op: '<', v: 3 }), B('motor_off', {}, { port: 'AB' }), B('motor_dir', { d: 'geri' }, { port: 'A' }), B('motor_for', { s: 1.9 }, { port: 'AB' }), B('motor_dir', { d: 'ileri' }, { port: 'A' }), B('motor_on', {}, { port: 'AB' }), B('wait_color', { c: 'yesil' }), B('motor_off', {}, { port: 'AB' }), B('light', { c: 'yesil' })],
          easy: { hint: 'İleri sür → Mesafe < 3 bekle → Dur → Sola dön 90° → İleri sür → Yeşil bekle → Dur → Işık yeşil.', sol: [B('drive_fwd'), B('wait_dist', { op: '<', v: 3 }), B('stop'), B('turn_left', { a: 90 }), B('drive_fwd'), B('wait_color', { c: 'yesil' }), B('stop'), B('light', { c: 'yesil' })] }
        }
      ],
      free: { start: { x: -14, z: 8, yaw: 0 }, zones: [{ x: 8, z: -8, w: 5, d: 5, color: 'yesil' }, { x: -6, z: -9, w: 4, d: 4, color: 'kirmizi' }, { x: 12, z: 9, w: 4, d: 4, color: 'mavi' }], walls: [{ x: 2, z: 2, w: 2, d: 12, h: 3, color: 'sari' }, { x: 14, z: -2, w: 8, d: 2, h: 2, color: 'kirmizi' }] }
    }
  ];

  return { list, byId: id => list.find(r => r.id === id), D };
})();
