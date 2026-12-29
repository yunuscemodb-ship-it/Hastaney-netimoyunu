// data.js - Hastane Yönetimi Idle Veri Mimarisi (v15.0)

const GAME_DATA = {
  weekDays: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
  seasons: [
    { name: "İlkbahar", patMult: 1.0, revMult: 1.0 },
    { name: "Yaz", patMult: 1.08, revMult: 1.05 },
    { name: "Sonbahar", patMult: 1.03, revMult: 1.0 },
    { name: "Kış", patMult: 1.14, revMult: 1.04 }
  ],

  researches: [
    { id: "res_auto_repair", name: "Otomatik Bakım Protokolü", branch: "Operasyon", desc: "Kondisyonu %60 altına düşen bölümler otomatik onarılır.", apCost: 22, meritCost: 30, durationSec: 120, rep: 3 },
    { id: "res_auto_coffee", name: "Akıllı Vardiya İstasyonu", branch: "Operasyon", desc: "Enerji %30'a inince otomatik mola verir.", apCost: 35, meritCost: 50, durationSec: 180, rep: 4 },
    { id: "res_ai_triage", name: "Akıllı Triyaj YZ", branch: "Klinik", desc: "Triyaj süresine +3 sn, ödüllere +%12.", apCost: 50, meritCost: 70, durationSec: 240, rep: 6 },
    { id: "res_bulk_buy", name: "Toplu İhale Ağı", branch: "Ekonomi", desc: "Stok alım maliyetleri -%15.", apCost: 65, meritCost: 90, durationSec: 300, rep: 5 },
    { id: "res_fast_track_pro", name: "Hızlı Tanı Protokolü", branch: "Klinik", desc: "Tüm gelirler +%10.", apCost: 95, meritCost: 130, durationSec: 360, rep: 8 },
    { id: "res_low_wear", name: "Önleyici Sensörler", branch: "Operasyon", desc: "Eskime hızı yarıya iner.", apCost: 120, meritCost: 160, durationSec: 420, rep: 8 }
  ],

  repeatableResearches: [
    { id: "rep_ap_lab", name: "Biyomedikal İnkübatör", desc: "Pasif AP üretimini +0.06/sn artırır.", baseAp: 28, growth: 1.48, maxLv: 25, apPerSec: 0.06, revBonus: 0, speedBonus: 0 },
    { id: "rep_clinical_eff", name: "Klinik Verimlilik", desc: "Tüm gelirleri seviye başına +%4 artırır.", baseAp: 35, growth: 1.52, maxLv: 25, apPerSec: 0, revBonus: 0.04, speedBonus: 0 },
    { id: "rep_lab_speed", name: "Ar-Ge Hızlandırma", desc: "Araştırma hızını seviye başına +%7 artırır.", baseAp: 40, growth: 1.55, maxLv: 25, apPerSec: 0, revBonus: 0, speedBonus: 0.07 }
  ],

  leases: [
    { id: "lease_xray", name: "Mobil Röntgen Filosu", desc: "Düşük ama istikrarlı filo geliri.", cost: 85000, dailyProfit: 1100 },
    { id: "lease_dialysis", name: "Diyaliz Ünitesi", desc: "Orta kademe kiralama geliri.", cost: 210000, dailyProfit: 2900 },
    { id: "lease_ambulance", name: "Bölgesel Ambulans Filosu", desc: "Yüksek kademe sevk filosu.", cost: 480000, dailyProfit: 6800 }
  ],

  microUpgrades: [
    { id: "mu_triage_pad", name: "Hızlı Triyaj Defteri", desc: "Triyaj ödülü +%4/lv.", baseCost: 3500, growth: 1.28, maxLv: 10, type: "triage", val: 0.04 },
    { id: "mu_barcode", name: "Barkod Stok Okuyucu", desc: "Günlük stok tüketimi -%6/lv.", baseCost: 4200, growth: 1.28, maxLv: 10, type: "stock", val: 0.06 },
    { id: "mu_tea_corner", name: "Nöbetçi Çay Ocağı", desc: "Enerji kaybı -%5/lv.", baseCost: 4800, growth: 1.28, maxLv: 10, type: "energy", val: 0.05 },
    { id: "mu_desk", name: "Ek Muayene Masası", desc: "Manuel hasta bakma +%8/lv.", baseCost: 3800, growth: 1.26, maxLv: 10, type: "click", val: 0.08 },
    { id: "mu_intern_ap", name: "İntörn Veri Girişi", desc: "Pasif AP +0.02/sn/lv.", baseCost: 6500, growth: 1.30, maxLv: 10, type: "ap", val: 0.02 },
    { id: "mu_archive_merit", name: "Dijital Arşiv", desc: "Günlük liyakat +%5/lv.", baseCost: 7500, growth: 1.30, maxLv: 10, type: "merit", val: 0.05 }
  ],

  adminPerks: [
    { id: "perk_night_shift", name: "Gece Nöbeti Teşviki", desc: "Enerji tüketimini %20 azaltır.", meritCost: 90, energyMult: 0.8, revMult: 1.0 },
    { id: "perk_fast_permit", name: "Hızlı Ruhsatlandırma", desc: "Tüm gelirleri +%6 artırır.", meritCost: 180, energyMult: 1.0, revMult: 1.06 },
    { id: "perk_regional_sevk", name: "Bölgesel Sevk Yetkisi", desc: "Gelir +%9, pasif AP +0.05/sn.", meritCost: 320, energyMult: 1.0, revMult: 1.09, apPerSec: 0.05 }
  ],

  chiefs: [
    { id: "emergency_chief", name: "Acil Servis Şefi", desc: "Triyaj süresine +4 sn ekler.", bonusText: "+4 sn Triyaj" },
    { id: "finance_chief", name: "Mali Müşavir", desc: "Sabit ve bakım giderlerini %12 düşürür.", bonusText: "-%12 Gider" },
    { id: "deputy_chief", name: "Başhekim Yardımcısı", desc: "Tüm gelirleri %8 artırır.", bonusText: "+%8 Gelir" }
  ],

  achievements: [
    { id: "a_triage10", name: "Hızlı Triyajcı", desc: "10 doğru triyaj. (+%6 Triyaj)", check: (s) => (s.triageSolved || 0) >= 10, bonusType: "triage", bonusVal: 0.06 },
    { id: "a_triage50", name: "Acil Servis Efsanesi", desc: "50 doğru triyaj. (+%12 Triyaj)", check: (s) => (s.triageSolved || 0) >= 50, bonusType: "triage", bonusVal: 0.12 },
    { id: "a_res2", name: "Bilimsel Öncü", desc: "2 Ar-Ge bitir. (+%7 Gelir)", check: (s) => (s.completedResearches || []).length >= 2, bonusType: "rev", bonusVal: 0.07 },
    { id: "a_debtfree5", name: "Mali Disiplin", desc: "5 gün borçsuz. (+%4 Gelir)", check: (s) => (s.debtFreeDays || 0) >= 5, bonusType: "rev", bonusVal: 0.04 },
    { id: "a_branch2", name: "Bölgesel Zincir", desc: "2 şehirde şube aç. (+%6 Gelir)", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, bonusType: "rev", bonusVal: 0.06 },
    { id: "a_prestige1", name: "Sağlık İmparatorluğu", desc: "İlk Holding'i kur. (+%10 Gelir)", check: (s) => (s.prestigeCount || 0) >= 1, bonusType: "rev", bonusVal: 0.10 }
  ],

  specializations: {
    polyclinic: [
      { id: "fast_track", name: "Hızlı Randevu", desc: "Kapasite +%16", capMult: 1.16, revMult: 1.0 },
      { id: "vip_poly", name: "VIP Muayene", desc: "Gelir +%18", capMult: 1.0, revMult: 1.18 }
    ],
    emergency: [
      { id: "trauma_center", name: "Travma Merkezi", desc: "Gelir +%20", capMult: 1.0, revMult: 1.20 },
      { id: "rapid_triage", name: "Hızlı Triyaj", desc: "Kapasite +%18", capMult: 1.18, revMult: 1.0 }
    ],
    lab: [
      { id: "molecular_lab", name: "Moleküler Tanı", desc: "Gelir +%22", capMult: 1.0, revMult: 1.22 },
      { id: "auto_analyzer", name: "Otomatik Analiz", desc: "Kapasite +%18", capMult: 1.18, revMult: 1.0 }
    ],
    inpatient: [
      { id: "comfort_suite", name: "Konfor Süitleri", desc: "Gelir +%18", capMult: 1.0, revMult: 1.18 },
      { id: "high_bed", name: "Yüksek Yataklı", desc: "Kapasite +%18", capMult: 1.18, revMult: 1.0 }
    ],
    surgery: [
      { id: "micro_surgery", name: "Mikrocerrahi", desc: "Gelir +%22", capMult: 1.0, revMult: 1.22 },
      { id: "day_surgery", name: "Günübirlik Cerrahi", desc: "Kapasite +%16", capMult: 1.16, revMult: 1.0 }
    ]
  },

  triageCases: [
    { title: "Göğüs Ağrısı & Nefes Darlığı", desc: "62 yaş erkek, terleme ve sol kola vuran ağrı.", correct: "red", reward: 220, rep: 1.2 },
    { title: "Trafik Kazası Yaralısı", desc: "Bilinç bulanıklığı ve aktif kanama mevcut.", correct: "red", reward: 260, rep: 1.5 },
    { title: "Alerjik Şok (Anafilaksi)", desc: "Arı sokması sonrası nefes darlığı.", correct: "red", reward: 240, rep: 1.2 },
    { title: "Yüksek Ateş & Boğaz Ağrısı", desc: "38.9°C ateş, genel durum stabil.", correct: "yellow", reward: 135, rep: 0.7 },
    { title: "Şiddetli Karın Ağrısı", desc: "Sağ alt kadranda hassasiyet, tahlil gerek.", correct: "yellow", reward: 155, rep: 0.7 },
    { title: "Ayak Bileği Burkulması", desc: "Şişlik var ama basabiliyor, röntgen istendi.", correct: "yellow", reward: 120, rep: 0.5 },
    { title: "Rutin İlaç Yazdırma", desc: "Tansiyon ilacı yenileme talebi.", correct: "green", reward: 75, rep: 0.4 },
    { title: "Hafif Soğuk Algınlığı", desc: "Burun akıntısı ve hafif öksürük.", correct: "green", reward: 65, rep: 0.4 },
    { title: "Sağlık Raporu Başvurusu", desc: "Spor salonu için genel muayene.", correct: "green", reward: 85, rep: 0.4 }
  ],

  rivals: [
    { id: "r1", name: "Merkez Şehir Hastanesi", baseScore: 78 },
    { id: "r2", name: "Özel Şifa Tıp Merkezi", baseScore: 64 },
    { id: "r3", name: "Kuzey Eğitim Araştırma", baseScore: 52 }
  ],

  cities: [
    { id: "izmir", name: "İzmir (Merkez)", region: "Ege", x: 112, y: 185, openCost: 0, dailyNet: 320, upgradeBase: 48000, meritPerDay: 1, repBonus: 0, perk: "Ana merkez kampüsün." },
    { id: "ankara", name: "Ankara", region: "İç Anadolu", x: 315, y: 128, openCost: 140000, dailyNet: 1100, upgradeBase: 78000, meritPerDay: 2, repBonus: 4, perk: "Bakanlık yakınlığı: +2 Liyakat/gün." },
    { id: "bursa", name: "Bursa", region: "Marmara", x: 190, y: 128, openCost: 185000, dailyNet: 1650, upgradeBase: 98000, meritPerDay: 2, repBonus: 3, perk: "Sanayi bölgesi." },
    { id: "konya", name: "Konya", region: "İç Anadolu", x: 335, y: 208, openCost: 230000, dailyNet: 2050, upgradeBase: 118000, meritPerDay: 2, repBonus: 3, perk: "Geniş hasta havuzu." },
    { id: "antalya", name: "Antalya", region: "Akdeniz", x: 255, y: 245, openCost: 290000, dailyNet: 2700, upgradeBase: 142000, meritPerDay: 2, repBonus: 6, perk: "Sağlık turizmi." },
    { id: "adana", name: "Adana", region: "Akdeniz", x: 445, y: 235, openCost: 350000, dailyNet: 3100, upgradeBase: 168000, meritPerDay: 2, repBonus: 4, perk: "Yüksek talep." },
    { id: "trabzon", name: "Trabzon", region: "Karadeniz", x: 585, y: 92, openCost: 430000, dailyNet: 3800, upgradeBase: 195000, meritPerDay: 3, repBonus: 5, perk: "Bölgesel merkez." },
    { id: "istanbul", name: "İstanbul", region: "Marmara", x: 175, y: 88, openCost: 680000, dailyNet: 6500, upgradeBase: 280000, meritPerDay: 4, repBonus: 10, perk: "En yüksek hacim." },
    { id: "germany", name: "Berlin", region: "Avrupa", x: 52, y: 45, openCost: 1250000, dailyNet: 12500, upgradeBase: 480000, meritPerDay: 6, repBonus: 18, perk: "Avrupa zirvesi." }
  ],

  tiers: [
    { id: 0, name: "Semt Kliniği / ASM", minReputation: 0, minMerit: 0, dailyPatientsBase: 18, baseGeneralBudget: 90000, baseRevenuePerPatient: 48, dailyFixedCost: 1800, unlocks: "Temel Poliklinik ve Triyaj" },
    { id: 1, name: "İlçe Devlet Hastanesi", minReputation: 58, minMerit: 160, dailyPatientsBase: 45, baseGeneralBudget: 240000, baseRevenuePerPatient: 78, dailyFixedCost: 4200, unlocks: "Türkiye Haritası ve Hibeler" },
    { id: 2, name: "Bölge Eğitim ve Araştırma", minReputation: 74, minMerit: 450, dailyPatientsBase: 90, baseGeneralBudget: 520000, baseRevenuePerPatient: 128, dailyFixedCost: 9200, unlocks: "Holding & Yüksek Hibeler" },
    { id: 3, name: "Şehir / Referans Hastanesi", minReputation: 88, minMerit: 950, dailyPatientsBase: 165, baseGeneralBudget: 1100000, baseRevenuePerPatient: 195, dailyFixedCost: 19000, unlocks: "Avrupa Zirvesi" }
  ],

  departments: [
    { id: "polyclinic", name: "Poliklinik Odaları", desc: "Kapasite ve gelir +%0.6/lv.", baseCost: 24000, costGrowth: 1.72, maxLevel: 30, capacityPerLevel: 8, revPerLevel: 0, dailyCostPerLevel: 320, staffKey: "doctor", staffPerDeptLv: 0.45 },
    { id: "emergency", name: "Acil Servis", desc: "Acil kapasite ve gelir +%0.9/lv.", baseCost: 38000, costGrowth: 1.75, maxLevel: 30, capacityPerLevel: 7, revPerLevel: 9, dailyCostPerLevel: 480, staffKey: "doctor", staffPerDeptLv: 0.5 },
    { id: "lab", name: "Laboratuvar & Radyoloji", desc: "Birim gelir ve Ar-Ge +%1.0/lv.", baseCost: 50000, costGrowth: 1.78, maxLevel: 30, capacityPerLevel: 4, revPerLevel: 18, dailyCostPerLevel: 580, staffKey: "nurse", staffPerDeptLv: 0.7 },
    { id: "inpatient", name: "Yataklı Servis", desc: "Yatak kapasitesi ve moral ivmesi.", baseCost: 44000, costGrowth: 1.75, maxLevel: 30, capacityPerLevel: 8, revPerLevel: 8, dailyCostPerLevel: 440, staffKey: "nurse", staffPerDeptLv: 0.8 },
    { id: "surgery", name: "Ameliyathane Bloğu", desc: "Yüksek gelir +%1.4/lv.", baseCost: 92000, costGrowth: 1.82, maxLevel: 25, capacityPerLevel: 3, revPerLevel: 36, dailyCostPerLevel: 980, staffKey: "doctor", staffPerDeptLv: 0.65 },
    { id: "icu", name: "Yoğun Bakım (YBÜ)", desc: "Pasif AP +0.008/sn/lv.", baseCost: 115000, costGrowth: 1.82, maxLevel: 25, capacityPerLevel: 2, revPerLevel: 44, dailyCostPerLevel: 1150, staffKey: "nurse", staffPerDeptLv: 0.9 },
    { id: "physio", name: "Fizik Tedavi", desc: "Stok tüketimi -%0.6/lv.", baseCost: 60000, costGrowth: 1.74, maxLevel: 25, capacityPerLevel: 5, revPerLevel: 16, dailyCostPerLevel: 420, staffKey: "support", staffPerDeptLv: 1.0 },
    { id: "checkup", name: "Check-Up & Turizm", desc: "VIP gelir ve liyakat +%1.2/lv.", baseCost: 140000, costGrowth: 1.86, maxLevel: 20, capacityPerLevel: 4, revPerLevel: 58, dailyCostPerLevel: 920, staffKey: "support", staffPerDeptLv: 1.1 }
  ],

  prCampaigns: [
    { id: "pr_social", name: "Sosyal Medya Bilinci", cost: 22000, rep: 3, sat: 2, merit: 14, desc: "İtibar artışı." },
    { id: "pr_free_check", name: "Sağlık Taraması", cost: 52000, rep: 6, sat: 4, merit: 32, desc: "Toplum güveni." },
    { id: "pr_tv", name: "Ulusal TV Röportajı", cost: 110000, rep: 11, sat: 4, merit: 60, desc: "Prestij sıçraması." }
  ],

  technologies: [
    { id: "tech_sms", name: "Randevu & SMS", cost: 58000, minTier: 0, revMult: 1.05, costMult: 0.97, rep: 3, desc: "Gelir +%5, gider -%3." },
    { id: "tech_steril", name: "Sterilizasyon", cost: 105000, minTier: 1, revMult: 1.05, costMult: 0.94, rep: 5, desc: "Gider -%6, itibar +5." },
    { id: "tech_ai_rad", name: "AI Görüntüleme", cost: 195000, minTier: 1, revMult: 1.11, costMult: 1.0, rep: 8, desc: "Gelir +%11." },
    { id: "tech_jci", name: "JCI Akreditasyon", cost: 360000, minTier: 2, revMult: 1.15, costMult: 0.96, rep: 14, desc: "Gelir +%15." },
    { id: "tech_heli", name: "Helikopter Pisti", cost: 640000, minTier: 2, revMult: 1.18, costMult: 1.0, rep: 18, desc: "Gelir +%18." }
  ],

  staffTypes: [
    { id: "doctor", name: "Uzman Doktor", desc: "Gelir +%1.8, AP +0.015/sn, Ar-Ge +%5/kişi.", hireCost: 22000, dailySalary: 950, capacityBonus: 6, revBonus: 7, moraleEffect: 0 },
    { id: "nurse", name: "Hemşire", desc: "Gelir +%1.2, moral ve kapasite desteği.", hireCost: 12000, dailySalary: 480, capacityBonus: 4, revBonus: 0, moraleEffect: 0.4 },
    { id: "support", name: "Destek Personeli", desc: "Gelir +%0.8, stok tüketimi -%0.8/kişi.", hireCost: 7500, dailySalary: 280, capacityBonus: 2, revBonus: 0, moraleEffect: 0.3 },
    { id: "buyer", name: "Satın Alma Uzmanı", desc: "Oto stok + AP çarpanı +%1.0/kişi.", hireCost: 18000, dailySalary: 420, capacityBonus: 0, revBonus: 0, moraleEffect: 0.1 }
  ],

  missions: [
    { id: "m_poly3", title: "Poliklinik Temeli", desc: "Poliklinik Odalarını Seviye 3 yap.", check: (s) => (s.departments.polyclinic || 1) >= 3, rewardRevolving: 18000, rewardMerit: 30 },
    { id: "m_staff3", title: "Kadro Dengesi", desc: "En az 3 Uzman Doktor istihdam et.", check: (s) => (s.staff.doctor || 1) >= 3, rewardRevolving: 24000, rewardMerit: 45 },
    { id: "m_res1", title: "İlk Bilimsel Çalışma", desc: "1 Ar-Ge araştırması tamamla.", check: (s) => (s.completedResearches || []).length >= 1, rewardRevolving: 35000, rewardMerit: 55 },
    { id: "m_tier1", title: "İlçe Hastanesi", desc: "Tier 1 sınıfına yüksel.", check: (s) => s.tier >= 1, rewardRevolving: 65000, rewardMerit: 110 },
    { id: "m_branch2", title: "İlk Şubeleşme", desc: "2. şehri aç.", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, rewardRevolving: 95000, rewardMerit: 140 }
  ],

  creditRatings: [
    { grade: "C", label: "Yüksek Riskli", minScore: 0, maxLoan: 50000, interestRate: 0.28 },
    { grade: "B", label: "Orta Seviye", minScore: 40, maxLoan: 150000, interestRate: 0.20 },
    { grade: "A", label: "Güvenilir", minScore: 70, maxLoan: 400000, interestRate: 0.14 },
    { grade: "AAA", label: "Üstün Güç", minScore: 90, maxLoan: 1000000, interestRate: 0.09 }
  ],

  grants: [
    { id: "ai_triage", title: "Yerli AI Triyaj", source: "Sağlık Bakanlığı", minTier: 1, requiredMerit: 140, requiredReputation: 55, totalCost: 220000, subsidyRatio: 0.55, effects: { revenueMultiplier: 1.07, satisfaction: 5 }, description: "Beklemeyi azaltır." },
    { id: "green_hospital", title: "Güneş Enerjisi", source: "Çevre Fonu", minTier: 1, requiredMerit: 110, requiredReputation: 50, totalCost: 180000, subsidyRatio: 0.50, effects: { costMultiplier: 0.90, reputation: 4 }, description: "Gideri düşürür." },
    { id: "cancer_center", title: "Kanser Tanı Merkezi", source: "Sağlık Bakanlığı", minTier: 2, requiredMerit: 420, requiredReputation: 72, totalCost: 680000, subsidyRatio: 0.60, effects: { revenueMultiplier: 1.14, reputation: 8, meritBonus: 70 }, description: "Onkoloji geliri." },
    { id: "robotic_surgery", title: "Robotik Cerrahi", source: "CB Hibesi", minTier: 3, requiredMerit: 900, requiredReputation: 84, totalCost: 1500000, subsidyRatio: 0.65, effects: { revenueMultiplier: 1.22, reputation: 12, satisfaction: 8, meritBonus: 150 }, description: "Zirve geliri." }
  ],

  policies: [
    {
      category: "Yönetim Modeli", id: "management_model",
      options: [
        { id: "autonomous", name: "Özerk İşletme", summary: "Gelir +%8, liyakat +2; gider +%8.", modifiers: { revenueMultiplier: 1.08, costMultiplier: 1.08, meritPerDay: 2 } },
        { id: "centralized", name: "Merkezi Kontrol", summary: "Gider -%7, moral +4.", modifiers: { revenueMultiplier: 0.97, costMultiplier: 0.93, moraleBonus: 4 } }
      ]
    },
    {
      category: "Fiyatlandırma", id: "pricing_model",
      options: [
        { id: "medical_tourism", name: "Sağlık Turizmi", summary: "Gelir +%15; memnuniyet -4.", modifiers: { revenueMultiplier: 1.15, satisfactionDelta: -4, reputationDelta: 2 } },
        { id: "sgk_access", name: "Geniş Erişim", summary: "Hasta +%12, itibar +6; gelir -%6.", modifiers: { patientMultiplier: 1.12, revenueMultiplier: 0.94, reputationDelta: 6 } }
      ]
    }
  ],

  crisisCards: [
    {
      id: "mr_breakdown", category: "KRİZ • Operasyon", title: "MR Arızası", text: "Radyoloji MR cihazı durdu.",
      choices: [
        { label: "Acil Parça (-32.000 ₺)", effect: { revolving: -32000, satisfaction: 2, reputation: 2 }, result: "Cihaz onarıldı." },
        { label: "Dış Hizmet (-10.000 ₺)", effect: { revolving: -10000, satisfaction: -2 }, result: "Sevk yapıldı." }
      ]
    },
    {
      id: "tender_insurance", category: "İHALE", title: "Sigorta Anlaşması", text: "Özel sigorta teklifi geldi.",
      choices: [
        { label: "İmzala (+28.000 ₺, +14 Liyakat)", effect: { revolving: 28000, reputation: 2, satisfaction: -2, merit: 14 }, result: "Anlaşma imzalandı." },
        { label: "Reddet", effect: { morale: 2 }, result: "Reddedildi." }
      ]
    },
    {
      id: "patient_complaint", category: "ŞİKAYET", title: "Bekleme Şikayeti", text: "Kadro darboğazı şikayet doğurdu.",
      choices: [
        { label: "Özür (-4.500 ₺)", effect: { revolving: -4500, satisfaction: 3, reputation: 1 }, result: "Kapatıldı." },
        { label: "Görmezden Gel (-3 İtibar)", effect: { reputation: -3, satisfaction: -3 }, result: "İtibar düştü." }
      ]
    }
  ]
};
