// data.js - Hastane Yönetimi Idle Veri Mimarisi (v15.1 Tek Kasa + Ekonomi Odaklı)

const GAME_DATA = {
  weekDays: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
  seasons: [
    { name: "İlkbahar", patMult: 1.05, revMult: 1.08 },
    { name: "Yaz", patMult: 1.12, revMult: 1.14 },
    { name: "Sonbahar", patMult: 1.08, revMult: 1.10 },
    { name: "Kış", patMult: 1.20, revMult: 1.16 }
  ],

  researches: [
    { id: "res_auto_repair", name: "Otomatik Bakım Protokolü", branch: "Operasyon", desc: "Kondisyonu %60 altına düşen bölümler otomatik onarılır.", apCost: 18, meritCost: 25, durationSec: 90, rep: 3 },
    { id: "res_auto_coffee", name: "Akıllı Vardiya İstasyonu", branch: "Operasyon", desc: "Enerji %30'a inince otomatik mola verir.", apCost: 28, meritCost: 40, durationSec: 140, rep: 4 },
    { id: "res_ai_triage", name: "Akıllı Triyaj YZ", branch: "Klinik", desc: "Triyaj süresine +3 sn, ödüllere +%18.", apCost: 40, meritCost: 55, durationSec: 180, rep: 6 },
    { id: "res_bulk_buy", name: "Toplu İhale Ağı", branch: "Ekonomi", desc: "Stok alım maliyetleri -%20.", apCost: 50, meritCost: 70, durationSec: 220, rep: 5 },
    { id: "res_fast_track_pro", name: "Hızlı Tanı Protokolü", branch: "Gelir", desc: "Tüm gelirler +%16.", apCost: 75, meritCost: 100, durationSec: 260, rep: 8 },
    { id: "res_low_wear", name: "Önleyici Sensörler", branch: "Operasyon", desc: "Eskime hızı yarıya iner.", apCost: 95, meritCost: 130, durationSec: 300, rep: 8 }
  ],

  repeatableResearches: [
    { id: "rep_ap_lab", name: "Biyomedikal İnkübatör", desc: "Pasif AP üretimini +0.08/sn artırır.", baseAp: 22, growth: 1.44, maxLv: 25, apPerSec: 0.08, revBonus: 0, speedBonus: 0 },
    { id: "rep_clinical_eff", name: "Klinik Gelir Motoru", desc: "Tüm gelirleri seviye başına +%7 artırır.", baseAp: 28, growth: 1.46, maxLv: 25, apPerSec: 0, revBonus: 0.07, speedBonus: 0 },
    { id: "rep_lab_speed", name: "Ar-Ge Hızlandırma", desc: "Araştırma hızını seviye başına +%10 artırır.", baseAp: 34, growth: 1.50, maxLv: 25, apPerSec: 0, revBonus: 0, speedBonus: 0.10 }
  ],

  leases: [
    { id: "lease_xray", name: "Mobil Röntgen Filosu", desc: "Düşük ama istikrarlı filo geliri.", cost: 65000, dailyProfit: 2200 },
    { id: "lease_dialysis", name: "Diyaliz Ünitesi", desc: "Orta kademe kiralama geliri.", cost: 165000, dailyProfit: 5600 },
    { id: "lease_ambulance", name: "Bölgesel Ambulans Filosu", desc: "Yüksek kademe sevk filosu.", cost: 360000, dailyProfit: 12800 }
  ],

  microUpgrades: [
    { id: "mu_sgk_pack", name: "SGK & Özel Paket", desc: "Tüm gelirler +%7/lv.", baseCost: 3000, growth: 1.24, maxLv: 15, type: "rev", val: 0.07 },
    { id: "mu_auto_billing", name: "Otomatik Fatura", desc: "Manuel hasta bakma +%14/lv.", baseCost: 2800, growth: 1.22, maxLv: 15, type: "click", val: 0.14 },
    { id: "mu_triage_pad", name: "Hızlı Triyaj Defteri", desc: "Triyaj ödülü +%8/lv.", baseCost: 3200, growth: 1.24, maxLv: 15, type: "triage", val: 0.08 },
    { id: "mu_barcode", name: "Barkod Stok Okuyucu", desc: "Günlük stok tüketimi -%8/lv.", baseCost: 3600, growth: 1.25, maxLv: 12, type: "stock", val: 0.08 },
    { id: "mu_tea_corner", name: "Nöbetçi Çay Ocağı", desc: "Enerji kaybı -%6/lv.", baseCost: 4000, growth: 1.25, maxLv: 12, type: "energy", val: 0.06 },
    { id: "mu_intern_ap", name: "İntörn Veri Girişi", desc: "Pasif AP +0.03/sn/lv.", baseCost: 5500, growth: 1.28, maxLv: 12, type: "ap", val: 0.03 }
  ],

  adminPerks: [
    { id: "perk_night_shift", name: "Gece Nöbeti Teşviki", desc: "Enerji tüketimini %20 azaltır.", meritCost: 70, energyMult: 0.8, revMult: 1.05 },
    { id: "perk_fast_permit", name: "Hızlı Ruhsatlandırma", desc: "Tüm gelirleri +%10 artırır.", meritCost: 140, energyMult: 1.0, revMult: 1.10 },
    { id: "perk_regional_sevk", name: "Bölgesel Sevk Yetkisi", desc: "Gelir +%15, pasif AP +0.06/sn.", meritCost: 250, energyMult: 1.0, revMult: 1.15, apPerSec: 0.06 }
  ],

  chiefs: [
    { id: "emergency_chief", name: "Acil Servis Şefi", desc: "Triyaj süresine +4 sn, acil gelirine +%10 ekler.", bonusText: "+4 sn Triyaj" },
    { id: "finance_chief", name: "Mali Müşavir", desc: "Sabit ve bakım giderlerini %14 düşürür.", bonusText: "-%14 Gider" },
    { id: "deputy_chief", name: "Başhekim Yardımcısı", desc: "Tüm gelirleri %12 artırır.", bonusText: "+%12 Gelir" },
    { id: "billing_chief", name: "Finans & Tahsilat Şefi", desc: "Gelirleri +%16 artırır, sabit gideri -%8 düşürür.", bonusText: "+%16 Gelir / -%8 Gider" },
    { id: "procurement_chief", name: "İhale & Tedarik Şefi", desc: "Stok maliyetini -%22 düşürür, +0.04 AP/sn verir.", bonusText: "-%22 Stok / AP" }
  ],

  achievements: [
    { id: "a_triage10", name: "Hızlı Triyajcı", desc: "10 doğru triyaj. (+%8 Triyaj)", check: (s) => (s.triageSolved || 0) >= 10, bonusType: "triage", bonusVal: 0.08 },
    { id: "a_triage50", name: "Acil Servis Efsanesi", desc: "50 doğru triyaj. (+%16 Triyaj)", check: (s) => (s.triageSolved || 0) >= 50, bonusType: "triage", bonusVal: 0.16 },
    { id: "a_res2", name: "Bilimsel Öncü", desc: "2 Ar-Ge bitir. (+%10 Gelir)", check: (s) => (s.completedResearches || []).length >= 2, bonusType: "rev", bonusVal: 0.10 },
    { id: "a_debtfree5", name: "Mali Disiplin", desc: "5 gün borçsuz. (+%6 Gelir)", check: (s) => (s.debtFreeDays || 0) >= 5, bonusType: "rev", bonusVal: 0.06 },
    { id: "a_branch2", name: "Bölgesel Zincir", desc: "2 şehirde şube aç. (+%9 Gelir)", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, bonusType: "rev", bonusVal: 0.09 },
    { id: "a_prestige1", name: "Sağlık İmparatorluğu", desc: "İlk Holding'i kur. (+%15 Gelir)", check: (s) => (s.prestigeCount || 0) >= 1, bonusType: "rev", bonusVal: 0.15 }
  ],

  specializations: {
    polyclinic: [
      { id: "fast_track", name: "Hızlı Randevu", desc: "Kapasite +%18", capMult: 1.18, revMult: 1.05 },
      { id: "vip_poly", name: "VIP Muayene", desc: "Gelir +%22", capMult: 1.0, revMult: 1.22 }
    ],
    emergency: [
      { id: "trauma_center", name: "Travma Merkezi", desc: "Gelir +%24", capMult: 1.05, revMult: 1.24 },
      { id: "rapid_triage", name: "Hızlı Triyaj", desc: "Kapasite +%22", capMult: 1.22, revMult: 1.04 }
    ]
  },

  triageCases: [
    { title: "Göğüs Ağrısı & Nefes Darlığı", desc: "62 yaş erkek, terleme ve sol kola vuran ağrı.", correct: "red", reward: 420, rep: 1.2 },
    { title: "Trafik Kazası Yaralısı", desc: "Bilinç bulanıklığı ve aktif kanama mevcut.", correct: "red", reward: 490, rep: 1.5 },
    { title: "Alerjik Şok (Anafilaksi)", desc: "Arı sokması sonrası nefes darlığı.", correct: "red", reward: 450, rep: 1.2 },
    { title: "Yüksek Ateş & Boğaz Ağrısı", desc: "38.9°C ateş, genel durum stabil.", correct: "yellow", reward: 260, rep: 0.7 },
    { title: "Şiddetli Karın Ağrısı", desc: "Sağ alt kadranda hassasiyet, tahlil gerek.", correct: "yellow", reward: 295, rep: 0.7 },
    { title: "Ayak Bileği Burkulması", desc: "Şişlik var ama basabiliyor, röntgen istendi.", correct: "yellow", reward: 230, rep: 0.5 },
    { title: "Rutin İlaç Yazdırma", desc: "Tansiyon ilacı yenileme talebi.", correct: "green", reward: 150, rep: 0.4 },
    { title: "Hafif Soğuk Algınlığı", desc: "Burun akıntısı ve hafif öksürük.", correct: "green", reward: 130, rep: 0.4 },
    { title: "Sağlık Raporu Başvurusu", desc: "Spor salonu için genel muayene.", correct: "green", reward: 165, rep: 0.4 }
  ],

  rivals: [
    { id: "r1", name: "Merkez Şehir Hastanesi", baseScore: 76 },
    { id: "r2", name: "Özel Şifa Tıp Merkezi", baseScore: 63 },
    { id: "r3", name: "Kuzey Eğitim Araştırma", baseScore: 51 }
  ],

  cities: [
    { id: "izmir", name: "İzmir (Merkez)", region: "Ege", x: 112, y: 185, openCost: 0, dailyNet: 900, upgradeBase: 42000, meritPerDay: 1, repBonus: 0, perk: "Ana merkez kampüsün." },
    { id: "ankara", name: "Ankara", region: "İç Anadolu", x: 315, y: 128, openCost: 115000, dailyNet: 2400, upgradeBase: 68000, meritPerDay: 2, repBonus: 4, perk: "Bakanlık yakınlığı: +2 Liyakat/gün." },
    { id: "bursa", name: "Bursa", region: "Marmara", x: 190, y: 128, openCost: 155000, dailyNet: 3400, upgradeBase: 85000, meritPerDay: 2, repBonus: 3, perk: "Sanayi bölgesi." },
    { id: "konya", name: "Konya", region: "İç Anadolu", x: 335, y: 208, openCost: 195000, dailyNet: 4200, upgradeBase: 102000, meritPerDay: 2, repBonus: 3, perk: "Geniş hasta havuzu." },
    { id: "antalya", name: "Antalya", region: "Akdeniz", x: 255, y: 245, openCost: 245000, dailyNet: 5400, upgradeBase: 124000, meritPerDay: 2, repBonus: 6, perk: "Sağlık turizmi." },
    { id: "adana", name: "Adana", region: "Akdeniz", x: 445, y: 235, openCost: 295000, dailyNet: 6400, upgradeBase: 145000, meritPerDay: 2, repBonus: 4, perk: "Yüksek talep." },
    { id: "trabzon", name: "Trabzon", region: "Karadeniz", x: 585, y: 92, openCost: 360000, dailyNet: 7800, upgradeBase: 170000, meritPerDay: 3, repBonus: 5, perk: "Bölgesel merkez." },
    { id: "istanbul", name: "İstanbul", region: "Marmara", x: 175, y: 88, openCost: 540000, dailyNet: 12500, upgradeBase: 240000, meritPerDay: 4, repBonus: 10, perk: "En yüksek hacim." },
    { id: "germany", name: "Berlin", region: "Avrupa", x: 52, y: 45, openCost: 980000, dailyNet: 24000, upgradeBase: 410000, meritPerDay: 6, repBonus: 18, perk: "Avrupa zirvesi." }
  ],

  tiers: [
    { id: 0, name: "Semt Kliniği / ASM", minReputation: 0, minMerit: 0, dailyPatientsBase: 26, baseRevenuePerPatient: 95, dailyFixedCost: 1200, unlocks: "Temel Poliklinik ve Triyaj" },
    { id: 1, name: "İlçe Devlet Hastanesi", minReputation: 54, minMerit: 130, dailyPatientsBase: 60, baseRevenuePerPatient: 155, dailyFixedCost: 2900, unlocks: "Türkiye Haritası ve Hibeler" },
    { id: 2, name: "Bölge Eğitim ve Araştırma", minReputation: 70, minMerit: 360, dailyPatientsBase: 118, baseRevenuePerPatient: 245, dailyFixedCost: 6400, unlocks: "Holding & Yüksek Hibeler" },
    { id: 3, name: "Şehir / Referans Hastanesi", minReputation: 84, minMerit: 780, dailyPatientsBase: 210, baseRevenuePerPatient: 370, dailyFixedCost: 13500, unlocks: "Avrupa Zirvesi" }
  ],

  departments: [
    { id: "polyclinic", name: "Poliklinik Odaları", desc: "Kapasite ve gelir +%1.0/lv.", baseCost: 18000, costGrowth: 1.66, maxLevel: 30, capacityPerLevel: 10, revPerLevel: 12, dailyCostPerLevel: 220, staffKey: "doctor", staffPerDeptLv: 0.45 },
    { id: "emergency", name: "Acil Servis", desc: "Acil kapasite ve gelir +%1.3/lv.", baseCost: 29000, costGrowth: 1.68, maxLevel: 30, capacityPerLevel: 9, revPerLevel: 24, dailyCostPerLevel: 340, staffKey: "doctor", staffPerDeptLv: 0.5 },
    { id: "lab", name: "Laboratuvar & Radyoloji", desc: "Birim gelir ve Ar-Ge +%1.4/lv.", baseCost: 38000, costGrowth: 1.70, maxLevel: 30, capacityPerLevel: 6, revPerLevel: 38, dailyCostPerLevel: 420, staffKey: "nurse", staffPerDeptLv: 0.7 },
    { id: "inpatient", name: "Yataklı Servis", desc: "Yatak kapasitesi ve moral ivmesi.", baseCost: 34000, costGrowth: 1.68, maxLevel: 30, capacityPerLevel: 10, revPerLevel: 22, dailyCostPerLevel: 310, staffKey: "nurse", staffPerDeptLv: 0.8 },
    { id: "surgery", name: "Ameliyathane Bloğu", desc: "Yüksek gelir +%1.8/lv.", baseCost: 70000, costGrowth: 1.74, maxLevel: 25, capacityPerLevel: 5, revPerLevel: 78, dailyCostPerLevel: 690, staffKey: "doctor", staffPerDeptLv: 0.65 },
    { id: "icu", name: "Yoğun Bakım (YBÜ)", desc: "Pasif AP +0.01/sn/lv.", baseCost: 88000, costGrowth: 1.74, maxLevel: 25, capacityPerLevel: 4, revPerLevel: 92, dailyCostPerLevel: 820, staffKey: "nurse", staffPerDeptLv: 0.9 },
    { id: "physio", name: "Fizik Tedavi", desc: "Stok tüketimi -%0.8/lv.", baseCost: 46000, costGrowth: 1.68, maxLevel: 25, capacityPerLevel: 7, revPerLevel: 36, dailyCostPerLevel: 300, staffKey: "support", staffPerDeptLv: 1.0 },
    { id: "checkup", name: "Check-Up & Turizm", desc: "VIP gelir ve liyakat +%1.6/lv.", baseCost: 105000, costGrowth: 1.78, maxLevel: 20, capacityPerLevel: 6, revPerLevel: 120, dailyCostPerLevel: 650, staffKey: "support", staffPerDeptLv: 1.1 }
  ],

  prCampaigns: [
    { id: "pr_social", name: "Sosyal Medya Bilinci", cost: 16000, rep: 4, sat: 3, merit: 18, desc: "İtibar ve hasta artışı." },
    { id: "pr_free_check", name: "Sağlık Taraması", cost: 38000, rep: 7, sat: 5, merit: 40, desc: "Toplum güveni." },
    { id: "pr_tv", name: "Ulusal TV Röportajı", cost: 82000, rep: 12, sat: 5, merit: 75, desc: "Prestij sıçraması." }
  ],

  technologies: [
    { id: "tech_sms", name: "Randevu & SMS", cost: 42000, minTier: 0, revMult: 1.09, costMult: 0.96, rep: 3, desc: "Gelir +%9, gider -%4." },
    { id: "tech_steril", name: "Sterilizasyon", cost: 78000, minTier: 1, revMult: 1.08, costMult: 0.92, rep: 5, desc: "Gider -%8, itibar +5." },
    { id: "tech_ai_rad", name: "AI Görüntüleme", cost: 145000, minTier: 1, revMult: 1.16, costMult: 1.0, rep: 8, desc: "Gelir +%16." },
    { id: "tech_jci", name: "JCI Akreditasyon", cost: 265000, minTier: 2, revMult: 1.22, costMult: 0.95, rep: 14, desc: "Gelir +%22." },
    { id: "tech_heli", name: "Helikopter Pisti", cost: 470000, minTier: 2, revMult: 1.26, costMult: 1.0, rep: 18, desc: "Gelir +%26." }
  ],

  staffTypes: [
    { id: "doctor", name: "Uzman Doktor", desc: "Gelir +%2.4, AP +0.02/sn, Ar-Ge +%6/kişi.", hireCost: 16500, dailySalary: 680, capacityBonus: 8, revBonus: 16, moraleEffect: 0 },
    { id: "nurse", name: "Hemşire", desc: "Gelir +%1.6, moral ve kapasite desteği.", hireCost: 9000, dailySalary: 340, capacityBonus: 6, revBonus: 6, moraleEffect: 0.4 },
    { id: "support", name: "Destek Personeli", desc: "Gelir +%1.2, stok tüketimi -%1.0/kişi.", hireCost: 5800, dailySalary: 200, capacityBonus: 3, revBonus: 4, moraleEffect: 0.3 },
    { id: "buyer", name: "Satın Alma Uzmanı", desc: "Oto stok + AP çarpanı +%1.5/kişi.", hireCost: 13500, dailySalary: 310, capacityBonus: 0, revBonus: 5, moraleEffect: 0.1 }
  ],

  missions: [
    { id: "m_poly3", title: "Poliklinik Temeli", desc: "Poliklinik Odalarını Seviye 3 yap.", check: (s) => (s.departments.polyclinic || 1) >= 3, rewardRevolving: 26000, rewardMerit: 35 },
    { id: "m_staff3", title: "Kadro Dengesi", desc: "En az 3 Uzman Doktor istihdam et.", check: (s) => (s.staff.doctor || 1) >= 3, rewardRevolving: 36000, rewardMerit: 50 },
    { id: "m_res1", title: "İlk Bilimsel Çalışma", desc: "1 Ar-Ge araştırması tamamla.", check: (s) => (s.completedResearches || []).length >= 1, rewardRevolving: 52000, rewardMerit: 65 },
    { id: "m_tier1", title: "İlçe Hastanesi", desc: "Tier 1 sınıfına yüksel.", check: (s) => s.tier >= 1, rewardRevolving: 95000, rewardMerit: 120 },
    { id: "m_branch2", title: "İlk Şubeleşme", desc: "2. şehri aç.", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, rewardRevolving: 140000, rewardMerit: 155 }
  ],

  creditRatings: [
    { grade: "C", label: "Yüksek Riskli", minScore: 0, maxLoan: 75000, interestRate: 0.24 },
    { grade: "B", label: "Orta Seviye", minScore: 40, maxLoan: 200000, interestRate: 0.18 },
    { grade: "A", label: "Güvenilir", minScore: 70, maxLoan: 500000, interestRate: 0.12 },
    { grade: "AAA", label: "Üstün Güç", minScore: 90, maxLoan: 1200000, interestRate: 0.08 }
  ],

  grants: [
    { id: "ai_triage", title: "Yerli AI Triyaj", source: "Sağlık Bakanlığı", minTier: 1, requiredMerit: 120, requiredReputation: 52, totalCost: 190000, subsidyRatio: 0.60, effects: { revenueMultiplier: 1.12, satisfaction: 5 }, description: "Gelir ve memnuniyet." },
    { id: "green_hospital", title: "Güneş Enerjisi", source: "Çevre Fonu", minTier: 1, requiredMerit: 95, requiredReputation: 48, totalCost: 150000, subsidyRatio: 0.55, effects: { costMultiplier: 0.88, reputation: 4 }, description: "Gideri düşürür." },
    { id: "cancer_center", title: "Kanser Tanı Merkezi", source: "Sağlık Bakanlığı", minTier: 2, requiredMerit: 340, requiredReputation: 68, totalCost: 560000, subsidyRatio: 0.65, effects: { revenueMultiplier: 1.22, reputation: 8, meritBonus: 80 }, description: "Onkoloji geliri." },
    { id: "robotic_surgery", title: "Robotik Cerrahi", source: "CB Hibesi", minTier: 3, requiredMerit: 720, requiredReputation: 80, totalCost: 1200000, subsidyRatio: 0.70, effects: { revenueMultiplier: 1.32, reputation: 12, satisfaction: 8, meritBonus: 170 }, description: "Zirve geliri." }
  ],

  policies: [
    {
      category: "Yönetim Modeli", id: "management_model",
      options: [
        { id: "autonomous", name: "Özerk İşletme", summary: "Gelir +%14, liyakat +2; gider +%6.", modifiers: { revenueMultiplier: 1.14, costMultiplier: 1.06, meritPerDay: 2 } },
        { id: "centralized", name: "Merkezi Kontrol", summary: "Gider -%10, moral +4.", modifiers: { revenueMultiplier: 1.02, costMultiplier: 0.90, moraleBonus: 4 } }
      ]
    },
    {
      category: "Fiyatlandırma", id: "pricing_model",
      options: [
        { id: "medical_tourism", name: "Sağlık Turizmi", summary: "Gelir +%22; memnuniyet -3.", modifiers: { revenueMultiplier: 1.22, satisfactionDelta: -3, reputationDelta: 2 } },
        { id: "sgk_access", name: "Geniş Erişim", summary: "Hasta +%16, itibar +6; gelir +4%.", modifiers: { patientMultiplier: 1.16, revenueMultiplier: 1.04, reputationDelta: 6 } }
      ]
    }
  ],

  crisisCards: [
    {
      id: "mr_breakdown", category: "KRİZ • Operasyon", title: "MR Arızası", text: "Radyoloji MR cihazı durdu.",
      choices: [
        { label: "Acil Parça (-24.000 ₺)", effect: { revolving: -24000, satisfaction: 2, reputation: 2 }, result: "Cihaz onarıldı." },
        { label: "Dış Hizmet (-7.500 ₺)", effect: { revolving: -7500, satisfaction: -2 }, result: "Sevk yapıldı." }
      ]
    },
    {
      id: "tender_insurance", category: "İHALE", title: "Sigorta Anlaşması", text: "Özel sigorta teklifi geldi.",
      choices: [
        { label: "İmzala (+42.000 ₺, +18 Liyakat)", effect: { revolving: 42000, reputation: 2, satisfaction: -1, merit: 18 }, result: "Anlaşma imzalandı." },
        { label: "Reddet", effect: { morale: 2 }, result: "Reddedildi." }
      ]
    },
    {
      id: "patient_complaint", category: "ŞİKAYET", title: "Bekleme Şikayeti", text: "Kadro darboğazı şikayet doğurdu.",
      choices: [
        { label: "Özür (-3.500 ₺)", effect: { revolving: -3500, satisfaction: 3, reputation: 1 }, result: "Kapatıldı." },
        { label: "Görmezden Gel (-2 İtibar)", effect: { reputation: -2, satisfaction: -2 }, result: "İtibar düştü." }
      ]
    }
  ]
};
