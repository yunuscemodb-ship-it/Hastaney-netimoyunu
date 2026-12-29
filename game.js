Hepsini v10 olarak tek seferde, 4 sekmeli temiz v9 tasarımını bozmadan entegre ettim.
v10'a Eklenen Tüm Özellikler
 * 🚨 Ambulans Konvoyu (Rush Hour): Rastgele 15 saniyelik etkinlik; tüm triyaj ve tıklama gelirleri 2x olur, üstte canlı sayaç görünür.
 * 📋 Günlük Özet Şeridi (Toast): Her gün sonunda ekranın üstünde 3 saniyelik özet: "Gün 4 • Gelir: +12.400 ₺ | Gider: -3.200 ₺".
 * 🔊 Web Audio Ses Efektleri: Dosya gerektirmeyen tatlı sesler (ding doğru triyaj, bip yanlış, fanfare seviye/sınıf atlama). Üstteki 🔊/🔇 butonuyla aç/kapat.
 * 🏅 Başarımlar (Rozetler & Kalıcı Bonuslar): 10 Doğru Triyaj, 5 Gün Borçsuz, İlk Şube, Holding Kur gibi rozetler kalıcı mini bonuslar verir.
 * 👨‍⚕️ Klinik Şefi Seçimi (Hastane → Şef & Bakım): Acil Şefi (+4 sn triyaj süresi), Başhekim Yardımcısı (+%10 gelir) veya Mali Müşavir (-%12 gider).
 * 🔧 Ekipman Eskimesi & Bakım (Hastane → Bölümler): Bölümlerin kondisyonu zamanla düşer; tek tıkla Bakım Yap diyerek tekrar %100 verimliliğe çıkarırsın.
 * 🗺️ Canlı Harita Nabız Animasyonu: Aktif şubeler büyüdükçe haritada parlayan nabız animasyonu gösterir.
GitHub'daki 4 dosyanın (index.html, style.css, data.js, game.js) üzerine yapıştırıp Commit changes demen yeterli.
1. index.html (Güncel Tam Kod — v10)
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="theme-color" content="#090d16" />
  <title>Hastane Yönetimi Idle v10</title>
  <link rel="stylesheet" href="style.css" />
  <link rel="icon" type="image/png" href="icon-512.png" />
  <link rel="apple-touch-icon" href="icon-512.png" />
  <link rel="manifest" href="manifest.json" />
</head>
<body>
  <div id="floating-layer"></div>
  <!-- Günlük Özet Toast Şeridi -->
  <div id="toast-bar" class="toast-bar hidden"></div>

  <div class="app-container">
    <!-- Üst Başlık -->
    <header class="glass-card top-header">
      <div class="header-left">
        <span class="tier-badge" id="hospital-tier">Semt Kliniği / ASM</span>
        <h1 class="app-title">Başhekimlik Paneli</h1>
        <span class="sub-info" id="calendar-display">Pazartesi • İlkbahar • Gün 1</span>
      </div>
      <div class="header-right">
        <div class="day-counter">
          <span class="label">SANİYELİK</span>
          <span class="value text-emerald" id="stat-per-sec">+0 ₺</span>
        </div>
        <button class="icon-btn" id="btn-sound" title="Sesi Aç/Kapat">🔊</button>
        <button class="icon-btn" id="btn-reset" title="Oyunu Sıfırla">↺</button>
      </div>
    </header>

    <!-- Rush Hour (Ambulans Konvoyu) Bandı -->
    <div id="rush-banner" class="rush-banner hidden">
      <span>🚑 AMBULANS KONVOYU! 2x Gelir</span>
      <strong id="rush-timer">15s</strong>
    </div>

    <!-- 4 Ana Gösterge -->
    <section class="stats-grid">
      <div class="glass-card stat-card">
        <span class="stat-label">Genel Bütçe</span>
        <span class="stat-value text-blue" id="stat-general-budget">90.000 ₺</span>
        <div class="progress-bar"><div class="progress-fill bg-blue" id="bar-general" style="width: 100%"></div></div>
      </div>

      <div class="glass-card stat-card">
        <span class="stat-label">Döner Sermaye</span>
        <span class="stat-value text-emerald" id="stat-revolving">15.000 ₺</span>
        <div class="sub-info" id="stat-credit-grade">Kredi Notu: C</div>
      </div>

      <div class="glass-card stat-card">
        <span class="stat-label">Memnuniyet</span>
        <span class="stat-value text-amber" id="stat-satisfaction">%70</span>
        <div class="progress-bar"><div class="progress-fill bg-amber" id="bar-satisfaction" style="width: 70%"></div></div>
      </div>

      <div class="glass-card stat-card">
        <span class="stat-label">Moral</span>
        <span class="stat-value text-purple" id="stat-morale">%75</span>
        <div class="progress-bar"><div class="progress-fill bg-purple" id="bar-morale" style="width: 75%"></div></div>
      </div>
    </section>

    <!-- Mini Bilgi Şeridi -->
    <section class="glass-card mini-stats">
      <div>İtibar: <strong id="stat-reputation">40</strong></div>
      <div>Liyakat: <strong id="stat-merit">0</strong></div>
      <div>Combo: <strong class="text-amber" id="stat-combo">x0</strong></div>
      <div>Holding: <strong class="text-emerald" id="stat-prestige">x1.0</strong></div>
    </section>

    <!-- Kontrol Barı -->
    <section class="action-bar btn-row" style="margin-top:0;">
      <button class="btn-primary" id="btn-manual-treat" style="flex:2;">
        <span>⚡ Hasta Bak</span>
        <span class="btn-arrow" id="manual-earn-label">+120 ₺</span>
      </button>
      <button class="btn-secondary" id="btn-speed" style="flex:0.7;">1x</button>
      <button class="btn-outline" id="btn-toggle-idle" style="flex:0.7;">⏸</button>
    </section>

    <!-- Sekme İçerikleri (4 Sade Sekme) -->
    <main class="tab-content">
      <!-- 1. GENEL -->
      <section class="tab-pane active" id="tab-overview">
        <div class="glass-card section-card triage-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h2>🚨 Canlı Triyaj</h2>
            <span class="tier-badge" id="triage-combo-badge" style="margin:0;">Combo: 0</span>
          </div>
          <div id="triage-container"></div>
        </div>

        <div class="glass-card section-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <h2>Vardiya & Gün İlerlemesi</h2>
            <span class="sub-info" id="shift-status">Aktif</span>
          </div>
          <div class="progress-bar"><div class="progress-fill bg-blue" id="bar-day-progress" style="width: 0%"></div></div>
        </div>

        <div class="glass-card section-card">
          <h2>Sıradaki Hedefler (KPI)</h2>
          <div id="missions-list" class="card-list"></div>
        </div>

        <div class="glass-card section-card">
          <h2>Hastane Sınıfı</h2>
          <div id="tier-upgrade-container"></div>
        </div>
      </section>

      <!-- 2. HASTANE -->
      <section class="tab-pane" id="tab-hospital">
        <div class="glass-card sub-tabs">
          <button class="sub-tab-btn active" data-sub="sub-depts">Bölümler</button>
          <button class="sub-tab-btn" data-sub="sub-staff">Personel</button>
          <button class="sub-tab-btn" data-sub="sub-chief">Klinik Şefi</button>
        </div>

        <div class="sub-pane active" id="sub-depts">
          <div class="glass-card section-card">
            <h2>Bölüm Yükseltmeleri & Bakım</h2>
            <p class="muted">Kondisyonu düşen bölümlere bakım yaparak %100 verimlilik sağla.</p>
            <div id="departments-list" class="card-list"></div>
          </div>
        </div>

        <div class="sub-pane" id="sub-staff">
          <div class="glass-card section-card">
            <h2>Personel Kadrosu</h2>
            <p class="muted">Doktor ve hemşireler gelir ve morali destekler.</p>
            <div id="staff-list" class="card-list"></div>
          </div>
        </div>

        <div class="sub-pane" id="sub-chief">
          <div class="glass-card section-card">
            <h2>Nöbetçi Klinik Şefi</h2>
            <p class="muted">Hastanene özel kalıcı bonus verecek bir şef seç.</p>
            <div id="chiefs-list" class="card-list"></div>
          </div>
        </div>
      </section>

      <!-- 3. HARİTA -->
      <section class="tab-pane" id="tab-branches">
        <div class="glass-card section-card">
          <h2>Türkiye & Avrupa Şube Ağı</h2>
          <div id="branches-lock-msg"></div>
          <div id="branches-unlocked-area">
            <div id="branches-summary" class="item-card" style="margin-bottom:10px;"></div>
            <div class="map-wrapper">
              <svg id="turkey-map" viewBox="0 0 800 360" xmlns="http://www.w3.org/2000/svg">
                <path class="map-land" d="M 45,95 L 95,62 L 145,58 L 168,85 L 220,76 L 300,62 L 385,55 L 470,68 L 560,64 L 645,74 L 725,92 L 768,142 L 758,205 L 705,248 L 625,256 L 540,262 L 455,280 L 380,270 L 315,292 L 245,274 L 175,268 L 118,248 L 76,205 L 62,152 Z" />
                <path class="map-land-eu" d="M 18,32 L 72,22 L 86,58 L 32,68 Z" />
                <text x="52" y="49" class="map-eu-label">AVRUPA</text>
                <g id="map-links"></g>
                <g id="map-pins"></g>
              </svg>
            </div>
            <div id="selected-city-card" class="item-card" style="margin-top:10px; border-color: rgba(56,189,248,0.45);"></div>
          </div>
        </div>
      </section>

      <!-- 4. YÖNETİM -->
      <section class="tab-pane" id="tab-admin">
        <div class="glass-card sub-tabs">
          <button class="sub-tab-btn active" data-sub="sub-growth">PR & Tech</button>
          <button class="sub-tab-btn" data-sub="sub-finance">Finans</button>
          <button class="sub-tab-btn" data-sub="sub-strategy">Strateji</button>
        </div>

        <div class="sub-pane active" id="sub-growth">
          <div class="glass-card section-card">
            <h2>İtibar & PR Kampanyaları</h2>
            <div id="pr-list" class="card-list"></div>
          </div>
          <div class="glass-card section-card">
            <h2>Teknoloji & Akreditasyonlar</h2>
            <div id="techs-list" class="card-list"></div>
          </div>
          <div class="glass-card section-card">
            <h2>🏅 Başarımlar (Kalıcı Bonus)</h2>
            <div id="achievements-list" class="card-list"></div>
          </div>
        </div>

        <div class="sub-pane" id="sub-finance">
          <div class="glass-card section-card">
            <h2>Döner Sermaye Dağılımı</h2>
            <div class="slider-group">
              <div class="slider-labels">
                <span>Yatırım: <strong id="ratio-invest-label">%60</strong></span>
                <span>Teşvik (Moral): <strong id="ratio-bonus-label">%40</strong></span>
              </div>
              <input type="range" id="revolving-slider" min="20" max="90" value="60" />
            </div>
          </div>

          <div class="glass-card section-card">
            <h2>Tıbbi Sarf Stok</h2>
            <p class="muted" id="stock-market-info"></p>
            <div class="progress-bar" style="margin-bottom:10px;"><div class="progress-fill bg-emerald" id="bar-stock" style="width: 100%"></div></div>
            <div class="btn-row" style="margin-top:0;">
              <button class="btn-secondary" id="btn-buy-stock-25">+%25 Stok</button>
              <button class="btn-outline" id="btn-buy-stock-max">Doldur</button>
            </div>
          </div>

          <div class="glass-card section-card">
            <h2>Banka & Kredi</h2>
            <div id="bank-status"></div>
            <div class="btn-row">
              <button class="btn-secondary" id="btn-take-loan">Kredi (+25K)</button>
              <button class="btn-outline" id="btn-pay-loan">Öde (-25K)</button>
            </div>
          </div>
        </div>

        <div class="sub-pane" id="sub-strategy">
          <div class="glass-card section-card">
            <h2>Sağlık Holdingi (Prestij)</h2>
            <div id="prestige-container"></div>
          </div>
          <div class="glass-card section-card">
            <h2>CB / Bakanlık Hibeleri</h2>
            <div id="grants-list" class="card-list"></div>
          </div>
          <div class="glass-card section-card">
            <h2>Sağlık Politikaları</h2>
            <div id="policies-list" class="card-list"></div>
          </div>
          <div class="glass-card section-card">
            <h2>Bölge Sıralaması</h2>
            <div id="rivals-list" class="card-list"></div>
          </div>
          <div class="glass-card section-card">
            <h2>Olay Kaydı</h2>
            <div class="log-box" id="event-log"></div>
          </div>
        </div>
      </section>
    </main>

    <!-- 4 Sade Alt Sekme -->
    <nav class="glass-card bottom-nav">
      <button class="nav-btn active" data-tab="tab-overview">
        <span class="nav-icon">🏥</span>
        <span>Genel</span>
      </button>
      <button class="nav-btn" data-tab="tab-hospital">
        <span class="nav-icon">⬆️</span>
        <span>Hastane</span>
      </button>
      <button class="nav-btn" data-tab="tab-branches">
        <span class="nav-icon">🗺️</span>
        <span>Harita</span>
      </button>
      <button class="nav-btn" data-tab="tab-admin">
        <span class="nav-icon">⚙️</span>
        <span>Yönetim</span>
      </button>
    </nav>
  </div>

  <!-- Kriz Kartı Modalı -->
  <div class="modal-overlay hidden" id="crisis-modal">
    <div class="glass-card modal-box">
      <span class="crisis-badge" id="crisis-category">KRİZ</span>
      <h2 id="crisis-title">Kriz Başlığı</h2>
      <p id="crisis-text">Kriz açıklaması burada görünecek.</p>
      <div class="crisis-choices" id="crisis-choices"></div>
    </div>
  </div>

  <script src="data.js"></script>
  <script src="game.js"></script>
  <script>
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch((err) => console.log(err));
      });
    }
  </script>
</body>
</html>

2. style.css (Güncel Tam Kod — v10 Efektler & Animasyonlar)
:root {
  --bg-dark: #090d16;
  --glass-bg: rgba(20, 29, 48, 0.72);
  --glass-border: rgba(255, 255, 255, 0.09);
  --text-main: #f1f5f9;
  --text-muted: #94a3b8;
  --blue: #38bdf8;
  --emerald: #34d399;
  --amber: #fbbf24;
  --purple: #a78bfa;
  --red: #f87171;
  --radius: 16px;
}

* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
  background: radial-gradient(circle at top left, #172554 0%, var(--bg-dark) 45%, #06090f 100%);
  color: var(--text-main);
  min-height: 100vh;
  padding-bottom: 92px;
  overflow-x: hidden;
}

#floating-layer { position: fixed; inset: 0; pointer-events: none; z-index: 999; }

.float-text {
  position: fixed;
  font-size: 0.95rem;
  font-weight: 800;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
  animation: floatUp 1.05s ease-out forwards;
  transform: translate(-50%, 0);
}

@keyframes floatUp {
  0% { opacity: 1; transform: translate(-50%, 0) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -60px) scale(1.1); }
}

/* Günlük Özet Toast */
.toast-bar {
  position: fixed;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid rgba(52, 211, 153, 0.55);
  color: #f8fafc;
  padding: 9px 16px;
  border-radius: 99px;
  font-size: 0.8rem;
  font-weight: 700;
  z-index: 300;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.45);
  white-space: nowrap;
}
.toast-bar.hidden { display: none; }

/* Rush Hour (Ambulans Konvoyu) */
.rush-banner {
  background: linear-gradient(90deg, rgba(239, 68, 68, 0.85), rgba(245, 158, 11, 0.85));
  color: #fff;
  padding: 9px 14px;
  border-radius: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.84rem;
  font-weight: 800;
  animation: pulseBanner 1.2s infinite alternate;
}
.rush-banner.hidden { display: none; }

@keyframes pulseBanner {
  from { box-shadow: 0 0 8px rgba(239, 68, 68, 0.4); }
  to { box-shadow: 0 0 18px rgba(251, 191, 36, 0.75); }
}

.app-container { max-width: 680px; margin: 0 auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; }

.glass-card {
  background: var(--glass-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius);
  padding: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

.sub-tabs { display: flex; gap: 6px; padding: 6px; }
.sub-tab-btn { flex: 1; background: transparent; border: none; color: var(--text-muted); font-size: 0.8rem; font-weight: 700; padding: 9px 4px; border-radius: 10px; cursor: pointer; }
.sub-tab-btn.active { background: rgba(56, 189, 248, 0.2); color: var(--blue); }
.sub-pane { display: none; flex-direction: column; gap: 12px; }
.sub-pane.active { display: flex; }

.triage-card { border-color: rgba(56, 189, 248, 0.35); }
.triage-case { background: rgba(15, 23, 42, 0.72); border: 1px solid var(--glass-border); border-radius: 12px; padding: 12px; }
.triage-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.triage-title { font-size: 0.94rem; font-weight: 700; }
.triage-desc { font-size: 0.8rem; color: var(--text-muted); margin-bottom: 10px; line-height: 1.38; }
.triage-btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
.triage-btn { padding: 10px 6px; border-radius: 10px; border: 1px solid transparent; font-size: 0.78rem; font-weight: 700; cursor: pointer; color: #fff; }
.triage-btn:active { transform: scale(0.95); }
.triage-red { background: rgba(239, 68, 68, 0.25); border-color: rgba(248, 113, 113, 0.6); color: #fecaca; }
.triage-yellow { background: rgba(245, 158, 11, 0.25); border-color: rgba(251, 191, 36, 0.6); color: #fde68a; }
.triage-green { background: rgba(16, 185, 129, 0.25); border-color: rgba(52, 211, 153, 0.6); color: #a7f3d0; }

.top-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.tier-badge { display: inline-block; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--emerald); background: rgba(52, 211, 153, 0.12); padding: 3px 8px; border-radius: 99px; margin-bottom: 4px; }
.app-title { font-size: 1.12rem; font-weight: 700; }
.header-right { display: flex; align-items: center; gap: 6px; }
.day-counter { text-align: right; display: flex; flex-direction: column; margin-right: 2px; }
.day-counter .label { font-size: 0.58rem; color: var(--text-muted); font-weight: 600; }
.day-counter .value { font-size: 0.98rem; font-weight: 800; }

.icon-btn { background: rgba(255, 255, 255, 0.06); border: 1px solid var(--glass-border); color: var(--text-main); width: 34px; height: 34px; border-radius: 10px; font-size: 1rem; cursor: pointer; }

.stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.stat-card { display: flex; flex-direction: column; gap: 6px; padding: 12px; }
.stat-label { font-size: 0.74rem; color: var(--text-muted); }
.stat-value { font-size: 1.1rem; font-weight: 700; }
.sub-info { font-size: 0.72rem; color: var(--text-muted); }

.progress-bar { width: 100%; height: 6px; background: rgba(255, 255, 255, 0.08); border-radius: 99px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 99px; transition: width 0.2s linear; }

.text-blue { color: var(--blue); } .bg-blue { background: var(--blue); }
.text-emerald { color: var(--emerald); } .bg-emerald { background: var(--emerald); }
.text-amber { color: var(--amber); } .bg-amber { background: var(--amber); }
.text-purple { color: var(--purple); } .bg-purple { background: var(--purple); }
.text-red { color: var(--red); } .bg-red { background: var(--red); }

.mini-stats { display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); padding: 10px 14px; }
.mini-stats strong { color: var(--text-main); }

.btn-primary {
  width: 100%; display: flex; justify-content: center; align-items: center; gap: 8px;
  padding: 13px; border: none; border-radius: var(--radius);
  background: linear-gradient(135deg, #0284c7, #10b981); color: #fff;
  font-size: 0.94rem; font-weight: 700; cursor: pointer;
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.28);
}
.btn-primary:active { transform: scale(0.97); }

.btn-secondary, .btn-outline { flex: 1; padding: 9px 8px; border-radius: 12px; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
.btn-secondary { background: rgba(56, 189, 248, 0.2); border: 1px solid rgba(56, 189, 248, 0.4); color: var(--blue); }
.btn-outline { background: rgba(255, 255, 255, 0.05); border: 1px solid var(--glass-border); color: var(--text-main); }
.btn-secondary:disabled, .btn-outline:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-row { display: flex; gap: 8px; margin-top: 8px; }

.tab-pane { display: none; flex-direction: column; gap: 12px; }
.tab-pane.active { display: flex; }

.section-card h2 { font-size: 0.96rem; margin-bottom: 6px; }
.muted { font-size: 0.79rem; color: var(--text-muted); margin-bottom: 10px; line-height: 1.4; }

.map-wrapper { background: radial-gradient(circle at center, rgba(14, 165, 233, 0.12), rgba(2, 6, 23, 0.65)); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 14px; padding: 8px; overflow: hidden; }
#turkey-map { width: 100%; height: auto; display: block; }
.map-land { fill: rgba(30, 41, 59, 0.9); stroke: rgba(56, 189, 248, 0.45); stroke-width: 2; }
.map-land-eu { fill: rgba(51, 65, 85, 0.85); stroke: rgba(167, 139, 250, 0.55); stroke-width: 1.8; }
.map-eu-label { fill: #c4b5fd; font-size: 10px; font-weight: 700; text-anchor: middle; }
.map-link { stroke: rgba(52, 211, 153, 0.45); stroke-width: 2; stroke-dasharray: 4 4; }
.map-pin { cursor: pointer; }
.map-pin-label { fill: #e2e8f0; font-size: 12px; font-weight: 700; text-anchor: middle; pointer-events: none; }
.map-pin-ring { fill: none; stroke-width: 2.5; }
.map-pulse { fill: none; stroke: #34d399; stroke-width: 2; opacity: 0.7; animation: mapPulse 2s infinite; transform-origin: center; }

@keyframes mapPulse {
  0% { r: 8; opacity: 0.8; }
  100% { r: 19; opacity: 0; }
}

.slider-group { display: flex; flex-direction: column; gap: 8px; }
.slider-labels { display: flex; justify-content: space-between; font-size: 0.84rem; }
input[type="range"] { width: 100%; accent-color: var(--emerald); cursor: pointer; }

.log-box { max-height: 140px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem; }
.log-item { padding: 7px 10px; background: rgba(255, 255, 255, 0.04); border-left: 3px solid var(--blue); border-radius: 6px; line-height: 1.35; }

.card-list { display: flex; flex-direction: column; gap: 10px; }
.item-card { background: rgba(255, 255, 255, 0.04); border: 1px solid var(--glass-border); border-radius: 12px; padding: 12px; }
.item-card h3 { font-size: 0.9rem; margin-bottom: 4px; }
.item-card p { font-size: 0.78rem; color: var(--text-muted); line-height: 1.38; }

.bottom-nav {
  position: fixed;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  width: calc(100% - 24px);
  max-width: 656px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 6px;
  gap: 4px;
  z-index: 100;
}
.nav-btn { background: transparent; border: none; color: var(--text-muted); display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 7px 2px; border-radius: 10px; font-size: 0.72rem; font-weight: 600; cursor: pointer; }
.nav-btn.active { background: rgba(56, 189, 248, 0.16); color: var(--blue); }
.nav-icon { font-size: 1.15rem; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.74); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 200; }
.modal-overlay.hidden { display: none; }
.modal-box { width: 100%; max-width: 440px; border: 1px solid rgba(248, 113, 113, 0.4); }
.crisis-badge { display: inline-block; font-size: 0.68rem; font-weight: 700; color: var(--red); background: rgba(248, 113, 113, 0.15); padding: 3px 8px; border-radius: 99px; margin-bottom: 8px; }
.modal-box h2 { font-size: 1.1rem; margin-bottom: 8px; }
.modal-box p { font-size: 0.85rem; color: var(--text-muted); line-height: 1.45; margin-bottom: 14px; }
.crisis-choices { display: flex; flex-direction: column; gap: 8px; }
.choice-btn { text-align: left; padding: 11px; background: rgba(255, 255, 255, 0.06); border: 1px solid var(--glass-border); border-radius: 10px; color: var(--text-main); font-size: 0.84rem; font-weight: 600; cursor: pointer; }

3. data.js (Güncel Tam Kod — v10 Klinik Şefi & Başarımlar Dahil)
// data.js - Hastane Yönetimi Idle Veri Mimarisi (v10)

const GAME_DATA = {
  weekDays: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
  seasons: [
    { name: "İlkbahar", patMult: 1.0, revMult: 1.0 },
    { name: "Yaz", patMult: 1.12, revMult: 1.08 },
    { name: "Sonbahar", patMult: 1.05, revMult: 1.0 },
    { name: "Kış", patMult: 1.2, revMult: 1.05 }
  ],

  chiefs: [
    { id: "emergency_chief", name: "Acil Servis Şefi", desc: "Triyaj süresine +4 saniye ekler, hata riskini azaltır.", bonusText: "+4 sn Triyaj" },
    { id: "finance_chief", name: "Mali Müşavir / İdareci", desc: "Günlük sabit ve bakım giderlerini %12 düşürür.", bonusText: "-%12 Gider" },
    { id: "deputy_chief", name: "Başhekim Yardımcısı", desc: "Tüm hasta ve şube gelirlerini %10 artırır.", bonusText: "+%10 Gelir" }
  ],

  achievements: [
    { id: "a_triage10", name: "Hızlı Triyajcı", desc: "10 doğru triyaj vakası çöz. (+%8 Triyaj Geliri)", check: (s) => (s.triageSolved || 0) >= 10, bonusType: "triage", bonusVal: 0.08 },
    { id: "a_triage50", name: "Acil Servis Efsanesi", desc: "50 doğru triyaj vakası çöz. (+%15 Triyaj Geliri)", check: (s) => (s.triageSolved || 0) >= 50, bonusType: "triage", bonusVal: 0.15 },
    { id: "a_debtfree5", name: "Mali Disiplin", desc: "5 gün üst üste borçsuz işlet. (+%5 Gelir)", check: (s) => (s.debtFreeDays || 0) >= 5, bonusType: "rev", bonusVal: 0.05 },
    { id: "a_branch2", name: "Bölgesel Zincir", desc: "En az 2 şehirde şube sahibi ol. (+%8 Gelir)", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, bonusType: "rev", bonusVal: 0.08 },
    { id: "a_prestige1", name: "Sağlık İmparatorluğu", desc: "İlk Sağlık Holdingi'ni kur. (+%10 Gelir)", check: (s) => (s.prestigeCount || 0) >= 1, bonusType: "rev", bonusVal: 0.10 }
  ],

  triageCases: [
    { title: "Göğüs Ağrısı & Nefes Darlığı", desc: "62 yaş erkek, terleme ve sol kola vuran ağrı.", correct: "red", reward: 480, rep: 1.5 },
    { title: "Trafik Kazası Yaralısı", desc: "Bilinç bulanıklığı ve aktif kanama mevcut.", correct: "red", reward: 600, rep: 2 },
    { title: "Alerjik Şok (Anafilaksi)", desc: "Arı sokması sonrası nefes darlığı.", correct: "red", reward: 550, rep: 1.5 },
    { title: "Yüksek Ateş & Boğaz Ağrısı", desc: "38.9°C ateş, genel durum stabil.", correct: "yellow", reward: 290, rep: 0.8 },
    { title: "Şiddetli Karın Ağrısı", desc: "Sağ alt kadranda hassasiyet, tahlil gerek.", correct: "yellow", reward: 340, rep: 0.8 },
    { title: "Ayak Bileği Burkulması", desc: "Şişlik var ama basabiliyor, röntgen istendi.", correct: "yellow", reward: 260, rep: 0.6 },
    { title: "Rutin İlaç Yazdırma", desc: "Tansiyon ilacı yenileme talebi.", correct: "green", reward: 160, rep: 0.5 },
    { title: "Hafif Soğuk Algınlığı", desc: "Burun akıntısı ve hafif öksürük.", correct: "green", reward: 140, rep: 0.5 },
    { title: "Sağlık Raporu Başvurusu", desc: "Spor salonu için genel muayene.", correct: "green", reward: 180, rep: 0.5 }
  ],

  rivals: [
    { id: "r1", name: "Merkez Şehir Hastanesi", baseScore: 76 },
    { id: "r2", name: "Özel Şifa Tıp Merkezi", baseScore: 62 },
    { id: "r3", name: "Kuzey Eğitim Araştırma", baseScore: 50 }
  ],

  cities: [
    { id: "izmir", name: "İzmir (Merkez)", region: "Ege", x: 112, y: 185, openCost: 0, dailyNet: 800, upgradeBase: 28000, meritPerDay: 1, repBonus: 0, perk: "Ana merkez kampüsün." },
    { id: "ankara", name: "Ankara", region: "İç Anadolu", x: 315, y: 128, openCost: 75000, dailyNet: 2600, upgradeBase: 42000, meritPerDay: 2, repBonus: 4, perk: "Bakanlık yakınlığı: +2 Liyakat/gün." },
    { id: "bursa", name: "Bursa", region: "Marmara", x: 190, y: 128, openCost: 95000, dailyNet: 3800, upgradeBase: 52000, meritPerDay: 2, repBonus: 3, perk: "Sanayi bölgesi: Düzenli gelir." },
    { id: "konya", name: "Konya", region: "İç Anadolu", x: 335, y: 208, openCost: 115000, dailyNet: 4500, upgradeBase: 60000, meritPerDay: 2, repBonus: 3, perk: "Geniş hasta havuzu." },
    { id: "antalya", name: "Antalya", region: "Akdeniz", x: 255, y: 245, openCost: 140000, dailyNet: 6000, upgradeBase: 72000, meritPerDay: 2, repBonus: 6, perk: "Sağlık turizmi merkezi." },
    { id: "adana", name: "Adana", region: "Akdeniz", x: 445, y: 235, openCost: 165000, dailyNet: 6400, upgradeBase: 82000, meritPerDay: 2, repBonus: 4, perk: "Yüksek bölgesel talep." },
    { id: "trabzon", name: "Trabzon", region: "Karadeniz", x: 585, y: 92, openCost: 195000, dailyNet: 7800, upgradeBase: 95000, meritPerDay: 3, repBonus: 5, perk: "Doğu Karadeniz referans merkezi." },
    { id: "istanbul", name: "İstanbul", region: "Marmara", x: 175, y: 88, openCost: 300000, dailyNet: 14000, upgradeBase: 140000, meritPerDay: 4, repBonus: 10, perk: "En yüksek döner sermaye potansiyeli." },
    { id: "germany", name: "Berlin", region: "Avrupa", x: 52, y: 45, openCost: 550000, dailyNet: 26000, upgradeBase: 240000, meritPerDay: 6, repBonus: 18, perk: "Uluslararası sağlık zinciri zirvesi!" }
  ],

  tiers: [
    { id: 0, name: "Semt Kliniği / ASM", minReputation: 0, minMerit: 0, dailyPatientsBase: 25, baseGeneralBudget: 90000, baseRevenuePerPatient: 120, dailyFixedCost: 2200, unlocks: "Temel Poliklinik ve Triyaj" },
    { id: 1, name: "İlçe Devlet Hastanesi", minReputation: 55, minMerit: 100, dailyPatientsBase: 65, baseGeneralBudget: 240000, baseRevenuePerPatient: 190, dailyFixedCost: 5000, unlocks: "Türkiye Haritası, Hibeler ve Teknoloji" },
    { id: 2, name: "Bölge Eğitim ve Araştırma", minReputation: 72, minMerit: 300, dailyPatientsBase: 130, baseGeneralBudget: 520000, baseRevenuePerPatient: 310, dailyFixedCost: 10500, unlocks: "Gelişmiş Politikalar & Yüksek Hibe" },
    { id: 3, name: "Şehir / Referans Hastanesi", minReputation: 86, minMerit: 650, dailyPatientsBase: 240, baseGeneralBudget: 1100000, baseRevenuePerPatient: 460, dailyFixedCost: 21000, unlocks: "Holding & Avrupa Zirvesi" }
  ],

  departments: [
    { id: "polyclinic", name: "Poliklinik Odaları", desc: "Günlük hasta kapasitesini artırır.", baseCost: 18000, costGrowth: 1.62, maxLevel: 15, capacityPerLevel: 12, revPerLevel: 0, dailyCostPerLevel: 260 },
    { id: "emergency", name: "Acil Servis", desc: "Acil kapasite ve itibar kazandırır.", baseCost: 28000, costGrowth: 1.65, maxLevel: 15, capacityPerLevel: 10, revPerLevel: 18, dailyCostPerLevel: 400 },
    { id: "lab", name: "Laboratuvar & Radyoloji", desc: "Hasta başına birim geliri artırır.", baseCost: 36000, costGrowth: 1.68, maxLevel: 15, capacityPerLevel: 5, revPerLevel: 38, dailyCostPerLevel: 480 },
    { id: "inpatient", name: "Yataklı Servis & Konfor", desc: "Memnuniyet ve kapasite artırır.", baseCost: 32000, costGrowth: 1.65, maxLevel: 15, capacityPerLevel: 10, revPerLevel: 16, dailyCostPerLevel: 360 },
    { id: "surgery", name: "Ameliyathane Bloğu", desc: "Yüksek gelir ve prestij sağlar.", baseCost: 65000, costGrowth: 1.72, maxLevel: 15, capacityPerLevel: 4, revPerLevel: 75, dailyCostPerLevel: 850 },
    { id: "icu", name: "Yoğun Bakım Ünitesi (YBÜ)", desc: "Kritik vaka geliri ve itibar.", baseCost: 78000, costGrowth: 1.72, maxLevel: 12, capacityPerLevel: 3, revPerLevel: 90, dailyCostPerLevel: 980 },
    { id: "physio", name: "Fizik Tedavi & Rehabilitasyon", desc: "Düzenli hasta akışı ve ek gelir.", baseCost: 42000, costGrowth: 1.65, maxLevel: 12, capacityPerLevel: 7, revPerLevel: 32, dailyCostPerLevel: 340 },
    { id: "checkup", name: "Check-Up & Sağlık Turizmi", desc: "VIP hasta geliri sağlar.", baseCost: 95000, costGrowth: 1.78, maxLevel: 10, capacityPerLevel: 5, revPerLevel: 115, dailyCostPerLevel: 750 }
  ],

  prCampaigns: [
    { id: "pr_social", name: "Sosyal Medya Bilinci", cost: 14000, rep: 3, sat: 2, merit: 12, desc: "Uygun maliyetli itibar artışı." },
    { id: "pr_free_check", name: "Ücretsiz Sağlık Taraması", cost: 32000, rep: 6, sat: 5, merit: 28, desc: "Toplumda güçlü güven." },
    { id: "pr_tv", name: "Ulusal TV Röportajı", cost: 65000, rep: 12, sat: 4, merit: 50, desc: "Bölge genelinde prestij sıçraması." }
  ],

  technologies: [
    { id: "tech_sms", name: "Otomatik Randevu & SMS", cost: 38000, minTier: 0, revMult: 1.07, costMult: 0.96, rep: 3, desc: "Gelir +%7, gider -%4." },
    { id: "tech_steril", name: "Otomatik Sterilizasyon", cost: 65000, minTier: 1, revMult: 1.06, costMult: 0.92, rep: 5, desc: "Gider -%8, itibar +5." },
    { id: "tech_ai_rad", name: "Yapay Zeka Görüntüleme", cost: 120000, minTier: 1, revMult: 1.15, costMult: 1.0, rep: 8, desc: "Tanı gelirleri +%15." },
    { id: "tech_jci", name: "JCI Uluslararası Akreditasyon", cost: 220000, minTier: 2, revMult: 1.2, costMult: 0.95, rep: 15, desc: "Gelir +%20, İtibar +15." },
    { id: "tech_heli", name: "Acil Helikopter Pisti", cost: 380000, minTier: 2, revMult: 1.25, costMult: 1.0, rep: 20, desc: "Gelir +%25, İtibar +20." }
  ],

  staffTypes: [
    { id: "doctor", name: "Uzman Doktor", desc: "+12 Kapasite, +15 ₺/hasta.", hireCost: 16000, dailySalary: 650, capacityBonus: 12, revBonus: 15, moraleEffect: 0 },
    { id: "nurse", name: "Hemşire", desc: "+7 Kapasite, morali korur.", hireCost: 8000, dailySalary: 320, capacityBonus: 7, revBonus: 0, moraleEffect: 0.4 },
    { id: "support", name: "Destek & Temizlik", desc: "Hijyen ve iş akışı desteği.", hireCost: 4500, dailySalary: 170, capacityBonus: 3, revBonus: 0, moraleEffect: 0.3 }
  ],

  missions: [
    { id: "m_poly2", title: "Poliklinik Genişlemesi", desc: "Poliklinik Odalarını Seviye 2 yap.", check: (s) => (s.departments.polyclinic || 1) >= 2, rewardRevolving: 15000, rewardMerit: 25 },
    { id: "m_staff2", title: "Kadro Güçlendirme", desc: "En az 2 Uzman Doktor istihdam et.", check: (s) => (s.staff.doctor || 1) >= 2, rewardRevolving: 18000, rewardMerit: 30 },
    { id: "m_pr1", title: "İlk İtibar Hedefi", desc: "İtibar puanını 55 üzerine çıkar.", check: (s) => s.reputation >= 55, rewardRevolving: 22000, rewardMerit: 35 },
    { id: "m_tier1", title: "İlçe Hastanesi Statüsü", desc: "İlçe Devlet Hastanesi sınıfına yüksel (Harita açılır).", check: (s) => s.tier >= 1, rewardRevolving: 45000, rewardMerit: 75 },
    { id: "m_branch2", title: "İlk Şubeleşme", desc: "Haritadan 1 yeni şehirde şube aç.", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, rewardRevolving: 60000, rewardMerit: 90 }
  ],

  creditRatings: [
    { grade: "C", label: "Yüksek Riskli", minScore: 0, maxLoan: 50000, interestRate: 0.28 },
    { grade: "B", label: "Orta Seviye", minScore: 40, maxLoan: 150000, interestRate: 0.20 },
    { grade: "A", label: "Güvenilir", minScore: 70, maxLoan: 400000, interestRate: 0.14 },
    { grade: "AAA", label: "Üstün Finansal Güç", minScore: 90, maxLoan: 1000000, interestRate: 0.09 }
  ],

  grants: [
    { id: "ai_triage", title: "Yerli Yapay Zeka Triyaj", source: "Sağlık Bakanlığı", minTier: 1, requiredMerit: 80, requiredReputation: 50, totalCost: 140000, subsidyRatio: 0.60, effects: { revenueMultiplier: 1.08, satisfaction: 6 }, description: "Bekleme sürelerini kısaltır." },
    { id: "green_hospital", title: "Sıfır Atık & Güneş Enerjisi", source: "Çevre Fonu", minTier: 1, requiredMerit: 60, requiredReputation: 45, totalCost: 110000, subsidyRatio: 0.50, effects: { costMultiplier: 0.88, reputation: 5 }, description: "Enerji maliyetlerini düşürür." },
    { id: "cancer_center", title: "Bölgesel Kanser Tanı Merkezi", source: "Sağlık Bakanlığı", minTier: 2, requiredMerit: 260, requiredReputation: 68, totalCost: 420000, subsidyRatio: 0.65, effects: { revenueMultiplier: 1.18, reputation: 10, meritBonus: 60 }, description: "Yüksek gelirli onkoloji." },
    { id: "robotic_surgery", title: "Robotik Cerrahi Bloğu", source: "CB Özel Ödeneği", minTier: 3, requiredMerit: 600, requiredReputation: 82, totalCost: 950000, subsidyRatio: 0.70, effects: { revenueMultiplier: 1.30, reputation: 15, satisfaction: 10, meritBonus: 140 }, description: "Gelirleri zirveye taşır." }
  ],

  policies: [
    {
      category: "Yönetim Modeli", id: "management_model",
      options: [
        { id: "autonomous", name: "Özerk İşletme / KÖİ", summary: "Kâr +%12, günlük liyakat +2; gider +%10.", modifiers: { revenueMultiplier: 1.12, costMultiplier: 1.10, meritPerDay: 2 } },
        { id: "centralized", name: "Merkezi Kontrol", summary: "Gider -%8, moral +5.", modifiers: { revenueMultiplier: 0.96, costMultiplier: 0.92, moraleBonus: 5 } }
      ]
    },
    {
      category: "Hizmet Fiyatlandırma", id: "pricing_model",
      options: [
        { id: "medical_tourism", name: "Sağlık Turizmi & VIP", summary: "Birim gelir +%22; memnuniyet -5.", modifiers: { revenueMultiplier: 1.22, satisfactionDelta: -5, reputationDelta: 2 } },
        { id: "sgk_access", name: "Geniş Erişim & SGK", summary: "Hasta +%18, itibar +8; marj -%8.", modifiers: { patientMultiplier: 1.18, revenueMultiplier: 0.92, reputationDelta: 8 } }
      ]
    }
  ],

  crisisCards: [
    {
      id: "mr_breakdown", category: "Operasyonel", title: "MR Cihazı Arızası", text: "Radyoloji servisindeki MR cihazı devre dışı kaldı.",
      choices: [
        { label: "Acil Parça Getirt (-28.000 ₺)", effect: { revolving: -28000, satisfaction: 2, reputation: 2 }, result: "Arıza 1 günde çözüldü." },
        { label: "Dışarıdan Hizmet Al (-8.000 ₺)", effect: { revolving: -8000, satisfaction: -2 }, result: "Hastalar yönlendirildi." }
      ]
    },
    {
      id: "nurse_resign", category: "İnsan Kaynakları", title: "Hemşirelerde Zam Talebi", text: "Acil servis hemşireleri ek nöbet ücreti talep ediyor.",
      choices: [
        { label: "Teşvik Ödemesi Yap (-18.000 ₺)", effect: { revolving: -18000, morale: 14, reputation: 2 }, result: "Ekip morali yükseldi." },
        { label: "Esnek İzin Sözü Ver", effect: { morale: 4, satisfaction: -2 }, result: "Talep kısmen karşılandı." }
      ]
    },
    {
      id: "ministry_audit", category: "Denetim", title: "Bakanlık Kalite Denetimi", text: "Müfettişler sterilizasyon ve kayıtları inceliyor.",
      choices: [
        { label: "Hızlı Düzeltme & Ceza (-14.000 ₺)", effect: { revolving: -14000, merit: 5 }, result: "Denetim sorunsuz kapatıldı." },
        { label: "Ekibi Seferber Et (-5.000 ₺)", effect: { revolving: -5000, morale: -6, reputation: 3 }, result: "Eksikler anında giderildi." }
      ]
    }
  ]
};

4. game.js (Güncel Tam Kod — v10 Tüm Sistemler Entegre)
// game.js - Hastane Yönetimi Idle Motoru (v10 Full Edition)

const SAVE_KEY = "hastane_yonetimi_idle_v10";
const DAY_DURATION_SEC = 20;

const defaultState = (prestigeCount = 0) => ({
  day: 1,
  dayProgress: 0,
  tier: 0,
  prestigeCount,
  combo: 0,
  triageSolved: 0,
  debtFreeDays: 0,
  selectedChief: null,
  soundEnabled: true,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 15000 + prestigeCount * 20000,
  debt: 0,
  creditScore: 20,
  satisfaction: 70,
  morale: 75,
  reputation: 40,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 110,
  investRatio: 60,
  branchLevels: { izmir: 1 },
  selectedCityId: "izmir",
  departments: { polyclinic: 1, emergency: 1, lab: 0, inpatient: 0, surgery: 0, icu: 0, physio: 0, checkup: 0 },
  deptCondition: { polyclinic: 100, emergency: 100, lab: 100, inpatient: 100, surgery: 100, icu: 100, physio: 100, checkup: 100 },
  staff: { doctor: 1, nurse: 2, support: 1 },
  unlockedTechs: [],
  claimedMissions: [],
  selectedPolicies: {},
  claimedGrants: [],
  logs: ["v10 Başladı! Ambulans Konvoyu, Klinik Şefi, Bakım ve Ses Efektleri aktif."],
  activeCrisis: null,
  lastTick: Date.now()
});

let state = loadState();
let idlePaused = false;
let gameSpeed = 1;
let activeCase = null;
let caseTimer = 14;
let rushTimer = 0; // Ambulans konvoyu sayacı
let toastTimeout = null;
let audioCtx = null;

function playTone(freq, dur = 0.12, type = "sine") {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

function showToast(msg) {
  const el = document.getElementById("toast-bar");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add("hidden"), 3200);
}

function formatMoney(num) { return Math.round(num).toLocaleString("tr-TR") + " ₺"; }
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
function saveState() { state.lastTick = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const p = JSON.parse(raw);
    return {
      ...defaultState(p.prestigeCount || 0), ...p,
      combo: p.combo || 0,
      triageSolved: p.triageSolved || 0,
      debtFreeDays: p.debtFreeDays || 0,
      branchLevels: p.branchLevels || { izmir: 1 },
      selectedCityId: p.selectedCityId || "izmir",
      departments: { ...defaultState().departments, ...(p.departments || {}) },
      deptCondition: { ...defaultState().deptCondition, ...(p.deptCondition || {}) },
      staff: { ...defaultState().staff, ...(p.staff || {}) },
      unlockedTechs: p.unlockedTechs || [],
      claimedMissions: p.claimedMissions || []
    };
  } catch (e) { return defaultState(); }
}

function addLog(msg) {
  state.logs.unshift(`Gün ${state.day}: ${msg}`);
  if (state.logs.length > 25) state.logs.pop();
}

function spawnFloat(text, color = "#34d399", x = window.innerWidth / 2, y = window.innerHeight * 0.42) {
  const layer = document.getElementById("floating-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "float-text";
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function getTriageDuration() {
  return state.selectedChief === "emergency_chief" ? 18 : 14;
}

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  activeCase = { ...pick };
  caseTimer = getTriageDuration();
  renderTriage();
}

function getAchievementBonuses() {
  let revBonus = 0, triageBonus = 0;
  for (const a of GAME_DATA.achievements) {
    if (a.check(state)) {
      if (a.bonusType === "rev") revBonus += a.bonusVal;
      if (a.bonusType === "triage") triageBonus += a.bonusVal;
    }
  }
  return { revBonus, triageBonus };
}

function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.5; }
function getRushMult() { return rushTimer > 0 ? 2 : 1; }
function getComboMult() { return Math.min(2.2, 1 + (state.combo || 0) * 0.1); }
function getCurrentTier() { return GAME_DATA.tiers[state.tier]; }
function getSeason() { return GAME_DATA.seasons[Math.floor(((state.day - 1) % 120) / 30)]; }
function getWeekDay() { return GAME_DATA.weekDays[(state.day - 1) % 7]; }

function getCreditRating() {
  let current = GAME_DATA.creditRatings[0];
  for (const r of GAME_DATA.creditRatings) if (state.creditScore >= r.minScore) current = r;
  return current;
}

function getBranchUpgradeCost(city) {
  const lvl = state.branchLevels[city.id] || 0;
  return Math.round(city.upgradeBase * Math.pow(1.55, Math.max(0, lvl - 1)));
}

function getBranchTotals() {
  let dailyNet = 0, meritPerDay = 0, count = 0;
  for (const c of GAME_DATA.cities) {
    const lvl = state.branchLevels[c.id] || 0;
    if (lvl <= 0) continue;
    count++;
    dailyNet += c.dailyNet * lvl;
    meritPerDay += c.meritPerDay;
  }
  return { dailyNet: dailyNet * getPrestigeMult(), meritPerDay, count };
}

function getLeagueStandings() {
  const bCount = Object.keys(state.branchLevels).length;
  const playerScore = Math.round(state.reputation * 0.6 + state.satisfaction * 0.4 + state.tier * 8 + (bCount - 1) * 4);
  return [
    { name: "Senin Sağlık Grubun", score: playerScore, isPlayer: true },
    ...GAME_DATA.rivals.map(r => ({
      name: r.name,
      score: Math.round(r.baseScore + state.tier * 6 + Math.sin(state.day / 5) * 3),
      isPlayer: false
    }))
  ].sort((a, b) => b.score - a.score);
}

function getDeptCost(dept) {
  return Math.round(dept.baseCost * Math.pow(dept.costGrowth, state.departments[dept.id] || 0));
}

function getHospitalStats() {
  const tier = getCurrentTier();
  let deptCap = 0, deptRev = 0, deptCost = 0;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (lvl <= 0) continue;
    const cond = (state.deptCondition[d.id] ?? 100) / 100;
    const eff = 0.65 + cond * 0.35;
    deptCap += lvl * d.capacityPerLevel * eff;
    deptRev += lvl * d.revPerLevel * eff;
    deptCost += lvl * d.dailyCostPerLevel;
  }
  let staffCap = 0, staffRev = 0, staffCost = 0, staffMorale = 0;
  for (const s of GAME_DATA.staffTypes) {
    const count = state.staff[s.id] || 0;
    staffCap += count * s.capacityBonus;
    staffRev += count * s.revBonus;
    staffCost += count * s.dailySalary;
    staffMorale += count * s.moraleEffect;
  }
  return {
    totalCapacity: Math.min(tier.dailyPatientsBase + deptCap, 16 + staffCap),
    revPerPatient: tier.baseRevenuePerPatient + deptRev + staffRev,
    extraDailyCost: deptCost + staffCost,
    staffMorale
  };
}

function getModifiers() {
  const ach = getAchievementBonuses();
  let revMult = getPrestigeMult() * (1 + ach.revBonus) * (state.selectedChief === "deputy_chief" ? 1.10 : 1);
  let costMult = state.selectedChief === "finance_chief" ? 0.88 : 1;
  let patMult = 1, dailyMorale = 0, meritPerDay = 1;

  for (const cat of GAME_DATA.policies) {
    const opt = cat.options.find(o => o.id === state.selectedPolicies[cat.id]);
    if (!opt || !opt.modifiers) continue;
    if (opt.modifiers.revenueMultiplier) revMult *= opt.modifiers.revenueMultiplier;
    if (opt.modifiers.costMultiplier) costMult *= opt.modifiers.costMultiplier;
    if (opt.modifiers.patientMultiplier) patMult *= opt.modifiers.patientMultiplier;
    if (opt.modifiers.dailyMoraleDelta) dailyMorale += opt.modifiers.dailyMoraleDelta;
    if (opt.modifiers.meritPerDay) meritPerDay += opt.modifiers.meritPerDay;
  }
  for (const tid of state.unlockedTechs) {
    const t = GAME_DATA.technologies.find(x => x.id === tid);
    if (!t) continue;
    if (t.revMult) revMult *= t.revMult;
    if (t.costMult) costMult *= t.costMult;
  }
  for (const gid of state.claimedGrants) {
    const g = GAME_DATA.grants.find(x => x.id === gid);
    if (!g || !g.effects) continue;
    if (g.effects.revenueMultiplier) revMult *= g.effects.revenueMultiplier;
    if (g.effects.costMultiplier) costMult *= g.effects.costMultiplier;
  }
  return { revMult, costMult, patMult, dailyMorale, meritPerDay, triageBonus: ach.triageBonus };
}

function getIncomePerSec() {
  const mods = getModifiers();
  const hStats = getHospitalStats();
  const bTotals = getBranchTotals();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirst = getLeagueStandings()[0].isPlayer;

  const dayMult = dayName === "Pazartesi" ? 1.2 : (dayName === "Cumartesi" || dayName === "Pazar" ? 0.85 : 1.0);
  const satFactor = 0.7 + (state.satisfaction / 100) * 0.5;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirst ? 1.15 : 1);
  const dailyGross = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult;
  const dailyInvestShare = dailyGross * (state.investRatio / 100) + bTotals.dailyNet;

  return {
    perSec: (dailyInvestShare / DAY_DURATION_SEC) * getRushMult(),
    dailyPatients: Math.round(dailyPatients),
    dailyGross: Math.round(dailyGross),
    dailyFixedCost: (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult
  };
}

function applyOfflineEarnings() {
  const now = Date.now();
  const elapsedSec = Math.min(3600 * 6, Math.floor((now - (state.lastTick || now)) / 1000));
  if (elapsedSec >= 30) {
    const earned = getIncomePerSec().perSec * elapsedSec * 0.5;
    if (earned > 10) {
      state.revolvingFund += earned;
      addLog(`Çevrimdışı kazanç (${Math.floor(elapsedSec / 60)} dk): +${formatMoney(earned)}`);
    }
  }
}

function renderTriage() {
  const el = document.getElementById("triage-container");
  const badge = document.getElementById("triage-combo-badge");
  if (badge) badge.textContent = `Combo: ${state.combo} (x${getComboMult().toFixed(2)})`;
  if (!el || !activeCase) return;

  const maxDur = getTriageDuration();
  const pct = clamp((caseTimer / maxDur) * 100, 0, 100);
  const barColor = pct > 50 ? "bg-emerald" : (pct > 25 ? "bg-amber" : "bg-red");
  const mods = getModifiers();
  const reward = activeCase.reward * (1 + state.tier * 0.5) * getPrestigeMult() * getComboMult() * (1 + mods.triageBonus) * getRushMult();

  el.innerHTML = `
    <div class="triage-case">
      <div class="triage-header">
        <span class="triage-title">${activeCase.title}</span>
        <span class="text-emerald" style="font-size:0.82rem; font-weight:700;">+${formatMoney(reward)}</span>
      </div>
      <p class="triage-desc">${activeCase.desc}</p>
      <div class="progress-bar"><div class="progress-fill ${barColor}" style="width:${pct}%"></div></div>
      <div class="triage-btns">
        <button class="triage-btn triage-red" onclick="handleTriage('red', event)">🔴 Kırmızı<br/><span style="font-weight:400; font-size:0.68rem;">Acil</span></button>
        <button class="triage-btn triage-yellow" onclick="handleTriage('yellow', event)">🟡 Sarı<br/><span style="font-weight:400; font-size:0.68rem;">Poliklinik</span></button>
        <button class="triage-btn triage-green" onclick="handleTriage('green', event)">🟢 Yeşil<br/><span style="font-weight:400; font-size:0.68rem;">Rutin</span></button>
      </div>
    </div>`;
}

function renderTopStats() {
  const tier = getCurrentTier();
  const rating = getCreditRating();
  const inc = getIncomePerSec();

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  document.getElementById("stat-per-sec").textContent = `+${formatMoney(idlePaused ? 0 : inc.perSec * gameSpeed)}`;
  document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";

  const rushBanner = document.getElementById("rush-banner");
  if (rushTimer > 0) {
    rushBanner.classList.remove("hidden");
    document.getElementById("rush-timer").textContent = `${rushTimer}s`;
  } else {
    rushBanner.classList.add("hidden");
  }

  document.getElementById("stat-general-budget").textContent = formatMoney(state.generalBudget);
  document.getElementById("bar-general").style.width = `${clamp((state.generalBudget / tier.baseGeneralBudget) * 100, 0, 100)}%`;
  document.getElementById("stat-revolving").textContent = formatMoney(state.revolvingFund);
  document.getElementById("stat-credit-grade").textContent = `Kredi Notu: ${rating.grade} (${rating.label})`;
  document.getElementById("stat-satisfaction").textContent = `%${Math.round(state.satisfaction)}`;
  document.getElementById("bar-satisfaction").style.width = `${clamp(state.satisfaction, 0, 100)}%`;
  document.getElementById("stat-morale").textContent = `%${Math.round(state.morale)}`;
  document.getElementById("bar-morale").style.width = `${clamp(state.morale, 0, 100)}%`;

  document.getElementById("stat-reputation").textContent = Math.round(state.reputation);
  document.getElementById("stat-merit").textContent = Math.round(state.merit);
  document.getElementById("stat-combo").textContent = `x${state.combo}`;
  document.getElementById("stat-prestige").textContent = `x${getPrestigeMult().toFixed(1)}`;
  document.getElementById("bar-stock").style.width = `${clamp(state.stock, 0, 100)}%`;
  document.getElementById("bar-day-progress").style.width = `${clamp((state.dayProgress / DAY_DURATION_SEC) * 100, 0, 100)}%`;

  const clickGain = Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult());
  document.getElementById("manual-earn-label").textContent = `+${formatMoney(clickGain)}`;
}

function renderAll() {
  renderTopStats();
  renderTriage();
  const priceTag = state.stockPricePerUnit <= 95 ? "📉 İNDİRİMDE!" : (state.stockPricePerUnit >= 150 ? "📈 PAHALI" : "Normal");
  document.getElementById("stock-market-info").textContent = `Fiyat: ${state.stockPricePerUnit} ₺ / %1 (${priceTag}) • Stok: %${Math.round(state.stock)}`;
  document.getElementById("revolving-slider").value = state.investRatio;
  document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
  document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");

  renderPrestige();
  renderMapAndBranches();
  renderChiefs();
  renderAchievements();
  renderPR();
  renderTechs();
  renderRivals();
  renderMissions();
  renderDepartments();
  renderStaff();
  renderTierUpgrade();
  renderBank();
  renderGrants();
  renderPolicies();
  renderCrisisModal();
}

function renderChiefs() {
  document.getElementById("chiefs-list").innerHTML = GAME_DATA.chiefs.map(c => {
    const sel = state.selectedChief === c.id;
    return `
      <div class="item-card" style="${sel ? "border-color: rgba(52,211,153,0.6); background: rgba(52,211,153,0.08);" : ""}">
        <h3>${c.name} ${sel ? "✅" : ""}</h3>
        <p>${c.desc}</p>
        <button class="${sel ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" onclick="selectChief('${c.id}')">${sel ? "Görevde" : `Ata (${c.bonusText})`}</button>
      </div>`;
  }).join("");
}

function renderAchievements() {
  document.getElementById("achievements-list").innerHTML = GAME_DATA.achievements.map(a => {
    const ok = a.check(state);
    return `
      <div class="item-card" style="${ok ? "border-color: rgba(251,191,36,0.55);" : "opacity:0.65;"}">
        <h3>${ok ? "🏅" : "🔒"} ${a.name}</h3>
        <p>${a.desc}</p>
      </div>`;
  }).join("");
}

function renderPrestige() {
  const reqCash = 750000 * (state.prestigeCount + 1);
  const reqMerit = 400 * (state.prestigeCount + 1);
  const canPrestige = state.tier >= 2 && state.revolvingFund >= reqCash && state.merit >= reqMerit;
  document.getElementById("prestige-container").innerHTML = `
    <div class="item-card">
      <h3>Holding Seviyesi: ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(1)})</span></h3>
      <p>Şart: Bölge Hastanesi (Tier 2), ${formatMoney(reqCash)} ve ${reqMerit} Liyakat.</p>
      <button class="btn-secondary" style="width:100%; margin-top:8px;" ${canPrestige ? "" : "disabled"} onclick="doPrestige()">
        ${canPrestige ? "Holding Kur (+%50 Kalıcı)" : "Kilitli"}
      </button>
    </div>`;
}

function renderMapAndBranches() {
  const lockMsg = document.getElementById("branches-lock-msg");
  const area = document.getElementById("branches-unlocked-area");
  if (state.tier < 1) {
    lockMsg.innerHTML = `<div class="item-card"><p>🔒 <strong>Harita & Şubeleşme</strong>, <strong>İlçe Devlet Hastanesi</strong> (Tier 1) sınıfına ulaştığında açılır. (İtibar: ${Math.round(state.reputation)}/55 • Liyakat: ${Math.round(state.merit)}/100)</p></div>`;
    area.style.display = "none";
    return;
  }
  lockMsg.innerHTML = "";
  area.style.display = "block";

  const bTotals = getBranchTotals();
  document.getElementById("branches-summary").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div><strong>Aktif Şube:</strong> ${bTotals.count} / ${GAME_DATA.cities.length}</div>
      <div class="text-emerald"><strong>+${formatMoney(bTotals.dailyNet / DAY_DURATION_SEC)}</strong> / sn</div>
    </div>`;

  const izmir = GAME_DATA.cities[0];
  let linksSvg = "";
  for (const c of GAME_DATA.cities) {
    if (c.id === "izmir") continue;
    if ((state.branchLevels[c.id] || 0) > 0) {
      linksSvg += `<line class="map-link" x1="${izmir.x}" y1="${izmir.y}" x2="${c.x}" y2="${c.y}" />`;
    }
  }
  document.getElementById("map-links").innerHTML = linksSvg;

  let pinsSvg = "";
  for (const c of GAME_DATA.cities) {
    const lvl = state.branchLevels[c.id] || 0;
    const isSel = state.selectedCityId === c.id;
    const fill = lvl > 0 ? "#34d399" : "#64748b";
    pinsSvg += `
      <g class="map-pin" onclick="selectCity('${c.id}')">
        ${lvl > 0 ? `<circle class="map-pulse" cx="${c.x}" cy="${c.y}" r="8" />` : ""}
        ${isSel ? `<circle class="map-pin-ring" cx="${c.x}" cy="${c.y}" r="14" stroke="#38bdf8" />` : ""}
        <circle cx="${c.x}" cy="${c.y}" r="${lvl > 0 ? 8 : 6.5}" fill="${fill}" stroke="#0f172a" stroke-width="2" />
        <text class="map-pin-label" x="${c.x}" y="${c.y - 13}">${c.name.split(" ")[0]}${lvl > 0 ? " L" + lvl : ""}</text>
      </g>`;
  }
  document.getElementById("map-pins").innerHTML = pinsSvg;

  const selCity = GAME_DATA.cities.find(x => x.id === state.selectedCityId) || izmir;
  const selLvl = state.branchLevels[selCity.id] || 0;
  const upgCost = getBranchUpgradeCost(selCity);
  document.getElementById("selected-city-card").innerHTML = `
    <h3>📍 ${selCity.name} <span class="text-blue">(${selCity.region})</span> ${selLvl > 0 ? `— Lv ${selLvl}` : ""}</h3>
    <p>${selCity.perk}</p>
    ${selLvl === 0
      ? `<p style="margin-top:4px;">Gelir: <strong>+${formatMoney((selCity.dailyNet * getPrestigeMult()) / DAY_DURATION_SEC)}/sn</strong> • İtibar: +${selCity.repBonus}</p>
         <button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Şube Aç (${formatMoney(selCity.openCost)})</button>`
      : `<p style="margin-top:4px;">Gelir: <strong>+${formatMoney((selCity.dailyNet * selLvl * getPrestigeMult()) / DAY_DURATION_SEC)}/sn</strong></p>
         <button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Yükselt → Lv ${selLvl + 1} (${formatMoney(upgCost)})</button>`
    }`;
}

function renderPR() {
  document.getElementById("pr-list").innerHTML = GAME_DATA.prCampaigns.map(c => `
    <div class="item-card">
      <h3>${c.name}</h3>
      <p>${c.desc} (+${c.rep} İtibar, +${c.merit} Liyakat)</p>
      <button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= c.cost ? "" : "disabled"} onclick="runPR('${c.id}')">Başlat (${formatMoney(c.cost)})</button>
    </div>`).join("");
}

function renderTechs() {
  document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => {
    const owned = state.unlockedTechs.includes(t.id);
    const unlocked = state.tier >= (t.minTier || 0);
    return `
      <div class="item-card">
        <h3>${t.name} ${owned ? "✅" : (!unlocked ? "🔒" : "")}</h3>
        <p>${t.desc} ${!unlocked ? `(Tier ${t.minTier} gerekir)` : ""}</p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && unlocked && state.revolvingFund >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : (!unlocked ? "Kilitli" : `Satın Al (${formatMoney(t.cost)})`)}</button>
      </div>`;
  }).join("");
}

function renderRivals() {
  document.getElementById("rivals-list").innerHTML = getLeagueStandings().map((r, i) => `
    <div class="item-card" style="${r.isPlayer ? "border-color: rgba(52,211,153,0.6); background: rgba(52,211,153,0.08);" : ""}">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>#${i + 1} ${r.name} ${r.isPlayer ? "⭐" : ""}</strong>
        <span class="text-blue">${r.score} Puan</span>
      </div>
    </div>`).join("");
}

function renderMissions() {
  const pending = GAME_DATA.missions.filter(m => !state.claimedMissions.includes(m.id)).slice(0, 2);
  document.getElementById("missions-list").innerHTML = pending.length
    ? pending.map(m => {
        const done = m.check(state);
        return `
          <div class="item-card">
            <h3>${m.title}</h3>
            <p>${m.desc} (Ödül: +${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p>
            <button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">${done ? "Ödülü Topla!" : "Devam Ediyor..."}</button>
          </div>`;
      }).join("")
    : `<p class="muted">Tüm ana hedefler tamamlandı! 🏆</p>`;
}

function renderDepartments() {
  document.getElementById("departments-list").innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cond = Math.round(state.deptCondition[d.id] ?? 100);
    const cost = getDeptCost(d);
    const repairCost = Math.round((100 - cond) * 120 * Math.max(1, lvl));
    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc}</p>
        ${lvl > 0 ? `<div style="margin:6px 0;"><span class="sub-info">Kondisyon: %${cond}</span><div class="progress-bar"><div class="progress-fill ${cond > 60 ? "bg-emerald" : "bg-amber"}" style="width:${cond}%"></div></div></div>` : ""}
        <div class="btn-row">
          <button class="btn-secondary" ${lvl < d.maxLevel && state.revolvingFund >= cost ? "" : "disabled"} onclick="upgradeDept('${d.id}')">${lvl >= d.maxLevel ? "Maks" : `Yükselt (${formatMoney(cost)})`}</button>
          ${lvl > 0 && cond < 95 ? `<button class="btn-outline" ${state.revolvingFund >= repairCost ? "" : "disabled"} onclick="repairDept('${d.id}')">🔧 Bakım (${formatMoney(repairCost)})</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

function renderStaff() {
  document.getElementById("staff-list").innerHTML = GAME_DATA.staffTypes.map(s => {
    const count = state.staff[s.id] || 0;
    return `
      <div class="item-card">
        <h3>${s.name} <span class="text-emerald">(${count})</span></h3>
        <p>${s.desc} • Maaş: ${formatMoney(s.dailySalary)}/gün</p>
        <div class="btn-row">
          <button class="btn-secondary" ${state.revolvingFund >= s.hireCost ? "" : "disabled"} onclick="hireStaff('${s.id}')">İşe Al (${formatMoney(s.hireCost)})</button>
          <button class="btn-outline" ${count > 0 ? "" : "disabled"} onclick="fireStaff('${s.id}')">Çıkar (-1)</button>
        </div>
      </div>`;
  }).join("");
}

function renderTierUpgrade() {
  const next = GAME_DATA.tiers[state.tier + 1];
  const el = document.getElementById("tier-upgrade-container");
  if (!next) { el.innerHTML = `<p class="muted">En üst seviyedesin: <strong>${getCurrentTier().name}</strong> 🏆</p>`; return; }
  const ok = state.reputation >= next.minReputation && state.merit >= next.minMerit;
  el.innerHTML = `
    <div class="item-card">
      <h3>${next.name}</h3>
      <p>İtibar ${Math.round(state.reputation)}/${next.minReputation} • Liyakat ${Math.round(state.merit)}/${next.minMerit}</p>
      <p style="margin-top:3px; color:var(--blue);">Açılacak: ${next.unlocks}</p>
      <button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">${ok ? "Sınıf Atla!" : "Şartlar Yetersiz"}</button>
    </div>`;
}

function renderBank() {
  const r = getCreditRating();
  document.getElementById("bank-status").innerHTML = `<div class="item-card"><h3>Not: ${r.grade} — ${r.label}</h3><p>Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p></div>`;
}

function renderGrants() {
  document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => {
    const owned = state.claimedGrants.includes(g.id);
    const cost = Math.round(g.totalCost * (1 - g.subsidyRatio));
    const ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${g.title}</h3>
        <p>${g.source} (%${Math.round(g.subsidyRatio * 100)} hibe) • Payın: <strong>${formatMoney(cost)}</strong></p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı ✓" : (ok ? "Başvur" : "Kilitli / Bütçe Yetersiz")}</button>
      </div>`;
  }).join("");
}

function renderPolicies() {
  document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => {
    const opts = cat.options.map(opt => {
      const sel = state.selectedPolicies[cat.id] === opt.id;
      return `<button class="${sel ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')"><strong>${opt.name} ${sel ? "✓" : ""}</strong><br/><span style="font-size:0.75rem; opacity:0.85;">${opt.summary}</span></button>`;
    }).join("");
    return `<div class="item-card"><h3>${cat.category}</h3>${opts}</div>`;
  }).join("");
}

function renderCrisisModal() {
  const modal = document.getElementById("crisis-modal");
  if (!state.activeCrisis) { modal.classList.add("hidden"); return; }
  modal.classList.remove("hidden");
  document.getElementById("crisis-category").textContent = state.activeCrisis.category;
  document.getElementById("crisis-title").textContent = state.activeCrisis.title;
  document.getElementById("crisis-text").textContent = state.activeCrisis.text;
  document.getElementById("crisis-choices").innerHTML = state.activeCrisis.choices.map((c, i) => `<button class="choice-btn" onclick="resolveCrisis(${i})">${c.label}</button>`).join("");
}

function finishDay() {
  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();
  const inc = getIncomePerSec();
  const bTotals = getBranchTotals();

  if (state.generalBudget >= inc.dailyFixedCost) state.generalBudget -= inc.dailyFixedCost;
  else { state.revolvingFund -= (inc.dailyFixedCost - state.generalBudget); state.generalBudget = 0; }

  // Ekipman eskimesi
  for (const d of GAME_DATA.departments) {
    if ((state.departments[d.id] || 0) > 0) {
      state.deptCondition[d.id] = clamp((state.deptCondition[d.id] ?? 100) - 4, 25, 100);
    }
  }

  const stockUsed = clamp(Math.round(inc.dailyPatients * 0.1), 2, 12);
  state.stock = clamp(state.stock - stockUsed, 0, 100);
  if (state.stock <= 0) {
    state.satisfaction = clamp(state.satisfaction - 4, 0, 100);
    state.reputation = clamp(state.reputation - 2, 0, 100);
    addLog("DİKKAT: Stok bitti!");
  }
  state.stockPricePerUnit = Math.round(70 + Math.random() * 100);

  const bonusRatio = (100 - state.investRatio) / 100;
  let moraleChange = mods.dailyMorale + (bonusRatio >= 0.4 ? 1 : (bonusRatio < 0.25 ? -1.5 : 0));
  if (state.debt > 0) {
    state.revolvingFund -= (state.debt * rating.interestRate) / 365;
    state.debtFreeDays = 0;
  } else {
    state.debtFreeDays = (state.debtFreeDays || 0) + 1;
  }

  state.morale = clamp(state.morale + moraleChange, 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 0.8 : -0.8), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 68 ? 0.6 : 0), 0, 100);
  state.merit += mods.meritPerDay + bTotals.meritPerDay;
  if (state.revolvingFund > 0 && state.debt === 0) state.creditScore = clamp(state.creditScore + 1, 0, 100);

  showToast(`Gün ${state.day} Özet • Brüt: +${formatMoney(inc.dailyGross)} | Gider: -${formatMoney(inc.dailyFixedCost)}`);
  state.day += 1;

  if (state.day % 30 === 1) {
    state.generalBudget = tier.baseGeneralBudget;
    addLog(`Yeni dönem! Genel Bütçe yenilendi.`);
  }

  // Rastgele Ambulans Konvoyu (Rush Hour)
  if (rushTimer <= 0 && Math.random() < 0.22) {
    rushTimer = 15;
    playTone(660, 0.2, "triangle");
    addLog("🚑 AMBULANS KONVOYU! 15 saniye boyunca 2x gelir!");
  }

  if (Math.random() < 0.08) {
    state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  }
  saveState();
  renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  if (rushTimer > 0) rushTimer -= 1;

  const inc = getIncomePerSec();
  state.revolvingFund += inc.perSec * gameSpeed;
  state.dayProgress += gameSpeed;

  if (activeCase) {
    caseTimer -= 1;
    if (caseTimer <= 0) {
      state.combo = 0;
      state.satisfaction = clamp(state.satisfaction - 1.5, 0, 100);
      playTone(200, 0.16, "sawtooth");
      spawnFloat("Süre doldu!", "#f87171");
      spawnNewCase();
    } else {
      renderTriage();
    }
  }

  if (state.dayProgress >= DAY_DURATION_SEC) {
    state.dayProgress = state.dayProgress % DAY_DURATION_SEC;
    finishDay();
  } else {
    renderTopStats();
  }
}

// --- AKSİYONLAR ---

window.handleTriage = function(choice, ev) {
  if (!activeCase) return;
  const x = ev && ev.clientX ? ev.clientX : window.innerWidth / 2;
  const y = ev && ev.clientY ? ev.clientY : window.innerHeight * 0.4;
  const mods = getModifiers();

  if (choice === activeCase.correct) {
    state.combo += 1;
    state.triageSolved = (state.triageSolved || 0) + 1;
    const reward = activeCase.reward * (1 + state.tier * 0.5) * getPrestigeMult() * getComboMult() * (1 + mods.triageBonus) * getRushMult();
    state.revolvingFund += reward;
    state.reputation = clamp(state.reputation + activeCase.rep, 0, 100);
    state.satisfaction = clamp(state.satisfaction + 1, 0, 100);
    state.merit += 3;
    playTone(580 + Math.min(300, state.combo * 30), 0.11, "sine");
    spawnFloat(`+${formatMoney(reward)} (x${state.combo})`, "#34d399", x, y);
  } else {
    state.combo = 0;
    state.satisfaction = clamp(state.satisfaction - 2, 0, 100);
    playTone(180, 0.18, "sawtooth");
    spawnFloat("Yanlış Alan!", "#f87171", x, y);
  }
  saveState();
  renderTopStats();
  renderAchievements();
  spawnNewCase();
};

window.selectChief = function(chiefId) {
  state.selectedChief = chiefId;
  playTone(520, 0.12);
  addLog(`Yeni Klinik Şefi atandı.`);
  saveState(); renderAll();
};

window.repairDept = function(id) {
  const lvl = state.departments[id] || 0;
  const cond = Math.round(state.deptCondition[id] ?? 100);
  const cost = Math.round((100 - cond) * 120 * Math.max(1, lvl));
  if (state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.deptCondition[id] = 100;
  playTone(620, 0.1);
  spawnFloat("🔧 %100 Bakım!", "#34d399");
  saveState(); renderAll();
};

window.selectCity = function(cityId) { state.selectedCityId = cityId; renderMapAndBranches(); };

window.openBranch = function(cityId) {
  const c = GAME_DATA.cities.find(x => x.id === cityId);
  if (!c || (state.branchLevels[cityId] || 0) > 0 || state.revolvingFund < c.openCost) return;
  state.revolvingFund -= c.openCost;
  state.branchLevels[cityId] = 1;
  state.reputation = clamp(state.reputation + c.repBonus, 0, 100);
  state.merit += 25;
  playTone(720, 0.18, "triangle");
  addLog(`Yeni şube: ${c.name}!`);
  spawnFloat(`+${c.name}!`, "#38bdf8");
  saveState(); renderAll();
};

window.upgradeBranch = function(cityId) {
  const c = GAME_DATA.cities.find(x => x.id === cityId);
  const lvl = state.branchLevels[cityId] || 0;
  if (!c || lvl <= 0) return;
  const cost = getBranchUpgradeCost(c);
  if (state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.branchLevels[cityId] = lvl + 1;
  state.merit += 8;
  playTone(640, 0.12);
  addLog(`${c.name} Lv ${lvl + 1}!`);
  spawnFloat(`${c.name} Lv ${lvl + 1}`, "#34d399");
  saveState(); renderAll();
};

window.doPrestige = function() {
  const reqCash = 750000 * (state.prestigeCount + 1);
  const reqMerit = 400 * (state.prestigeCount + 1);
  if (state.tier < 2 || state.revolvingFund < reqCash || state.merit < reqMerit) return;
  if (!confirm("Holding kurulsun mu? İlerleme sıfırlanır, kalıcı +%50 gelir kazanırsın.")) return;
  playTone(800, 0.25, "triangle");
  state = defaultState(state.prestigeCount + 1);
  saveState(); renderAll();
};

window.runPR = function(id) {
  const c = GAME_DATA.prCampaigns.find(x => x.id === id);
  if (!c || state.revolvingFund < c.cost) return;
  state.revolvingFund -= c.cost;
  state.reputation = clamp(state.reputation + c.rep, 0, 100);
  state.satisfaction = clamp(state.satisfaction + c.sat, 0, 100);
  state.merit += c.merit;
  playTone(540, 0.12);
  addLog(`PR: ${c.name}`);
  spawnFloat(`+${c.rep} İtibar`, "#fbbf24");
  saveState(); renderAll();
};

window.buyTech = function(id) {
  const t = GAME_DATA.technologies.find(x => x.id === id);
  if (!t || state.unlockedTechs.includes(id) || state.revolvingFund < t.cost || state.tier < (t.minTier || 0)) return;
  state.revolvingFund -= t.cost;
  state.unlockedTechs.push(id);
  state.reputation = clamp(state.reputation + (t.rep || 0), 0, 100);
  state.merit += 30;
  playTone(700, 0.15, "triangle");
  addLog(`Teknoloji: ${t.name}`);
  saveState(); renderAll();
};

window.buyStock = function(amount) {
  const needed = Math.min(amount, 100 - state.stock);
  if (needed <= 0) return;
  const cost = Math.round(needed * state.stockPricePerUnit);
  if (state.revolvingFund < cost) { alert("Yetersiz Döner Sermaye!"); return; }
  state.revolvingFund -= cost;
  state.stock = clamp(state.stock + needed, 0, 100);
  saveState(); renderAll();
};

window.upgradeDept = function(id) {
  const d = GAME_DATA.departments.find(x => x.id === id);
  const lvl = state.departments[id] || 0;
  const cost = getDeptCost(d);
  if (lvl >= d.maxLevel || state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.departments[id] = lvl + 1;
  state.deptCondition[id] = 100;
  state.reputation = clamp(state.reputation + 1.5, 0, 100);
  state.merit += 5;
  playTone(600, 0.12);
  addLog(`${d.name} Lv ${lvl + 1}`);
  spawnFloat(`Lv ${lvl + 1}!`, "#38bdf8");
  saveState(); renderAll();
};

window.hireStaff = function(id) {
  const s = GAME_DATA.staffTypes.find(x => x.id === id);
  if (state.revolvingFund < s.hireCost) return;
  state.revolvingFund -= s.hireCost;
  state.staff[id] = (state.staff[id] || 0) + 1;
  state.morale = clamp(state.morale + 1, 0, 100);
  state.reputation = clamp(state.reputation + 0.8, 0, 100);
  playTone(500, 0.1);
  saveState(); renderAll();
};

window.fireStaff = function(id) {
  if ((state.staff[id] || 0) <= 0) return;
  state.staff[id] -= 1;
  state.morale = clamp(state.morale - 3, 0, 100);
  saveState(); renderAll();
};

window.claimMission = function(id) {
  const m = GAME_DATA.missions.find(x => x.id === id);
  if (!m || state.claimedMissions.includes(id) || !m.check(state)) return;
  state.claimedMissions.push(id);
  state.revolvingFund += m.rewardRevolving;
  state.merit += m.rewardMerit;
  playTone(760, 0.18, "triangle");
  addLog(`Görev: ${m.title}`);
  spawnFloat(`+${formatMoney(m.rewardRevolving)}`, "#fbbf24");
  saveState(); renderAll();
};

window.resolveCrisis = function(idx) {
  const c = state.activeCrisis.choices[idx];
  const ef = c.effect || {};
  if (ef.revolving) state.revolvingFund += ef.revolving;
  if (ef.satisfaction) state.satisfaction = clamp(state.satisfaction + ef.satisfaction, 0, 100);
  if (ef.morale) state.morale = clamp(state.morale + ef.morale, 0, 100);
  if (ef.reputation) state.reputation = clamp(state.reputation + ef.reputation, 0, 100);
  if (ef.merit) state.merit += ef.merit;
  addLog(`[KRİZ] ${c.result}`);
  state.activeCrisis = null;
  saveState(); renderAll();
};

window.upgradeTier = function() {
  const next = GAME_DATA.tiers[state.tier + 1];
  if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return;
  state.tier += 1;
  state.generalBudget = next.baseGeneralBudget;
  playTone(880, 0.25, "triangle");
  addLog(`Sınıf atladın: ${next.name}!`);
  spawnFloat(`🎉 ${next.name}!`, "#34d399");
  saveState(); renderAll();
};

window.claimGrant = function(id) {
  const g = GAME_DATA.grants.find(x => x.id === id);
  const cost = Math.round(g.totalCost * (1 - g.subsidyRatio));
  if (state.claimedGrants.includes(id) || state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.claimedGrants.push(id);
  if (g.effects.satisfaction) state.satisfaction = clamp(state.satisfaction + g.effects.satisfaction, 0, 100);
  if (g.effects.reputation) state.reputation = clamp(state.reputation + g.effects.reputation, 0, 100);
  if (g.effects.meritBonus) state.merit += g.effects.meritBonus;
  addLog(`Hibe: ${g.title}`);
  saveState(); renderAll();
};

window.selectPolicy = function(catId, optId) {
  const opt = GAME_DATA.policies.find(c => c.id === catId).options.find(o => o.id === optId);
  if (state.selectedPolicies[catId] === optId) return;
  state.selectedPolicies[catId] = optId;
  addLog(`Politika: ${opt.name}`);
  saveState(); renderAll();
};

document.addEventListener("DOMContentLoaded", () => {
  applyOfflineEarnings();
  spawnNewCase();
  renderAll();
  setInterval(gameTick, 1000);
  setInterval(saveState, 10000);

  document.getElementById("btn-manual-treat").addEventListener("click", (e) => {
    const gain = Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult());
    state.revolvingFund += gain;
    playTone(460, 0.06, "sine");
    spawnFloat(`+${formatMoney(gain)}`, "#34d399", e.clientX, e.clientY);
    renderTopStats();
  });

  document.getElementById("btn-sound").addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    saveState();
    renderTopStats();
  });

  document.getElementById("btn-speed").addEventListener("click", (e) => {
    gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 3 : 1);
    e.target.textContent = `${gameSpeed}x`;
    renderTopStats();
  });

  document.getElementById("btn-toggle-idle").addEventListener("click", (e) => {
    idlePaused = !idlePaused;
    e.target.textContent = idlePaused ? "▶" : "⏸";
    document.getElementById("shift-status").textContent = idlePaused ? "Duraklatıldı" : "Aktif";
    renderTopStats();
  });

  document.getElementById("btn-buy-stock-25").addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max").addEventListener("click", () => buyStock(100));

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Tüm ilerleme sıfırlansın mı?")) {
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      rushTimer = 0;
      spawnNewCase();
      renderAll();
    }
  });

  document.getElementById("revolving-slider").addEventListener("input", (e) => {
    state.investRatio = Number(e.target.value);
    saveState();
    document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
    document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
    renderTopStats();
  });

  document.getElementById("btn-take-loan").addEventListener("click", () => {
    const amount = Math.min(25000, getCreditRating().maxLoan - state.debt);
    if (amount <= 0) { alert("Kredi limitin dolu!"); return; }
    state.debt += amount; state.revolvingFund += amount;
    saveState(); renderAll();
  });

  document.getElementById("btn-pay-loan").addEventListener("click", () => {
    const amount = Math.min(25000, state.debt, state.revolvingFund);
    if (amount <= 0) return;
    state.debt -= amount; state.revolvingFund -= amount;
    state.creditScore = clamp(state.creditScore + 2, 0, 100);
    saveState(); renderAll();
  });

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  document.querySelectorAll(".sub-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const parent = btn.closest(".tab-pane");
      parent.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active"));
      parent.querySelectorAll(".sub-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      parent.querySelector("#" + btn.dataset.sub).classList.add("active");
    });
  });
});

