// data.js - Hastane Yönetimi Idle Veri Mimarisi (v8)

const GAME_DATA = {
  weekDays: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
  seasons: [
    { name: "İlkbahar", patMult: 1.0, revMult: 1.0 },
    { name: "Yaz", patMult: 1.15, revMult: 1.1 },
    { name: "Sonbahar", patMult: 1.05, revMult: 1.0 },
    { name: "Kış", patMult: 1.25, revMult: 1.05 }
  ],

  // YENİ: Canlı Triyaj Vakaları
  triageCases: [
    { title: "Göğüs Ağrısı & Nefes Darlığı", desc: "62 yaş erkek, terleme ve sol kola vuran ağrı ile geldi.", correct: "red", reward: 950, rep: 2 },
    { title: "Trafik Kazası Yaralısı", desc: "Bilinç bulanıklığı ve aktif kanama mevcut.", correct: "red", reward: 1200, rep: 3 },
    { title: "Alerjik Şok (Anafilaksi)", desc: "Arı sokması sonrası dudaklarda şişme ve nefes darlığı.", correct: "red", reward: 1100, rep: 2 },
    { title: "Yüksek Ateş & Boğaz Ağrısı", desc: "38.9°C ateş, genel durum stabil.", correct: "yellow", reward: 550, rep: 1 },
    { title: "Şiddetli Karın Ağrısı", desc: "Sağ alt kadranda hassasiyet, acil tahlil gerek.", correct: "yellow", reward: 650, rep: 1 },
    { title: "Ayak Bileği Burkulması", desc: "Şişlik var ama basabiliyor, röntgen istendi.", correct: "yellow", reward: 500, rep: 1 },
    { title: "Rutin İlaç Yazdırma", desc: "Tansiyon ilacı yenileme talebi.", correct: "green", reward: 320, rep: 1 },
    { title: "Hafif Soğuk Algınlığı", desc: "Burun akıntısı ve hafif öksürük.", correct: "green", reward: 280, rep: 1 },
    { title: "Sağlık Raporu Başvurusu", desc: "Spor salonu için genel muayene.", correct: "green", reward: 350, rep: 1 }
  ],

  rivals: [
    { id: "r1", name: "Merkez Şehir Hastanesi", baseScore: 76 },
    { id: "r2", name: "Özel Şifa Tıp Merkezi", baseScore: 62 },
    { id: "r3", name: "Kuzey Eğitim Araştırma", baseScore: 50 }
  ],

  cities: [
    { id: "izmir", name: "İzmir (Merkez)", region: "Ege", x: 112, y: 185, openCost: 0, dailyNet: 1500, upgradeBase: 18000, meritPerDay: 1, repBonus: 0, perk: "Ana merkez kampüsün." },
    { id: "istanbul", name: "İstanbul", region: "Marmara", x: 175, y: 88, openCost: 180000, dailyNet: 16500, upgradeBase: 85000, meritPerDay: 5, repBonus: 10, perk: "En yüksek döner sermaye potansiyeli." },
    { id: "bursa", name: "Bursa", region: "Marmara", x: 190, y: 128, openCost: 60000, dailyNet: 4800, upgradeBase: 32000, meritPerDay: 2, repBonus: 3, perk: "Sanayi bölgesi: Düzenli yüksek gelir." },
    { id: "antalya", name: "Antalya", region: "Akdeniz", x: 255, y: 245, openCost: 85000, dailyNet: 7200, upgradeBase: 45000, meritPerDay: 2, repBonus: 6, perk: "Sağlık turizmi merkezi." },
    { id: "ankara", name: "Ankara", region: "İç Anadolu", x: 315, y: 128, openCost: 45000, dailyNet: 3200, upgradeBase: 26000, meritPerDay: 3, repBonus: 4, perk: "Bakanlık yakınlığı: +3 Liyakat/gün." },
    { id: "konya", name: "Konya", region: "İç Anadolu", x: 335, y: 208, openCost: 70000, dailyNet: 5400, upgradeBase: 36000, meritPerDay: 3, repBonus: 3, perk: "Geniş hasta havuzu ve teşvik." },
    { id: "adana", name: "Adana", region: "Akdeniz", x: 445, y: 235, openCost: 90000, dailyNet: 6800, upgradeBase: 48000, meritPerDay: 2, repBonus: 4, perk: "Bölgesel talep yüksek." },
    { id: "trabzon", name: "Trabzon", region: "Karadeniz", x: 585, y: 92, openCost: 110000, dailyNet: 8500, upgradeBase: 55000, meritPerDay: 4, repBonus: 5, perk: "Doğu Karadeniz referans merkezi." },
    { id: "germany", name: "Berlin", region: "Avrupa", x: 52, y: 45, openCost: 320000, dailyNet: 32000, upgradeBase: 140000, meritPerDay: 8, repBonus: 18, perk: "Uluslararası sağlık zinciri zirvesi!" }
  ],

  tiers: [
    { id: 0, name: "Semt Kliniği / ASM", minReputation: 0, minMerit: 0, dailyPatientsBase: 35, baseGeneralBudget: 120000, baseRevenuePerPatient: 190, dailyFixedCost: 2200, unlocks: "Temel Poliklinik ve Döner Sermaye" },
    { id: 1, name: "İlçe Devlet Hastanesi", minReputation: 58, minMerit: 80, dailyPatientsBase: 85, baseGeneralBudget: 280000, baseRevenuePerPatient: 270, dailyFixedCost: 5200, unlocks: "Banka Kredileri ve Gelişmiş Birimler" },
    { id: 2, name: "Bölge Eğitim ve Araştırma Hastanesi", minReputation: 72, minMerit: 240, dailyPatientsBase: 160, baseGeneralBudget: 600000, baseRevenuePerPatient: 400, dailyFixedCost: 11000, unlocks: "Bakanlık Hibeleri ve Politikalar" },
    { id: 3, name: "Şehir / Referans Hastanesi", minReputation: 85, minMerit: 500, dailyPatientsBase: 280, baseGeneralBudget: 1200000, baseRevenuePerPatient: 560, dailyFixedCost: 22000, unlocks: "CB Özel Ödenekleri & AAA Kredi" }
  ],

  departments: [
    { id: "polyclinic", name: "Poliklinik Odaları", desc: "Günlük hasta kapasitesini artırır.", baseCost: 12000, costGrowth: 1.48, maxLevel: 15, capacityPerLevel: 16, revPerLevel: 0, dailyCostPerLevel: 220 },
    { id: "emergency", name: "Acil Servis", desc: "Acil kapasite ve itibar kazandırır.", baseCost: 18000, costGrowth: 1.52, maxLevel: 15, capacityPerLevel: 14, revPerLevel: 25, dailyCostPerLevel: 350 },
    { id: "lab", name: "Laboratuvar & Radyoloji", desc: "Hasta başına birim geliri artırır.", baseCost: 24000, costGrowth: 1.55, maxLevel: 15, capacityPerLevel: 6, revPerLevel: 50, dailyCostPerLevel: 420 },
    { id: "surgery", name: "Ameliyathane Bloğu", desc: "Yüksek gelir ve prestij sağlar.", baseCost: 45000, costGrowth: 1.65, maxLevel: 15, capacityPerLevel: 5, revPerLevel: 95, dailyCostPerLevel: 800 },
    { id: "inpatient", name: "Yataklı Servis & Konfor", desc: "Hasta memnuniyeti ve kapasiteyi artırır.", baseCost: 22000, costGrowth: 1.52, maxLevel: 15, capacityPerLevel: 12, revPerLevel: 20, dailyCostPerLevel: 320 },
    { id: "icu", name: "Yoğun Bakım Ünitesi (YBÜ)", desc: "Kritik vaka geliri ve yüksek itibar.", baseCost: 52000, costGrowth: 1.65, maxLevel: 12, capacityPerLevel: 4, revPerLevel: 110, dailyCostPerLevel: 950 },
    { id: "physio", name: "Fizik Tedavi & Rehabilitasyon", desc: "Düzenli hasta akışı ve ek gelir.", baseCost: 28000, costGrowth: 1.55, maxLevel: 12, capacityPerLevel: 8, revPerLevel: 40, dailyCostPerLevel: 300 },
    { id: "checkup", name: "Check-Up & Sağlık Turizmi", desc: "Yabancı ve VIP hasta geliri sağlar.", baseCost: 60000, costGrowth: 1.7, maxLevel: 10, capacityPerLevel: 6, revPerLevel: 140, dailyCostPerLevel: 700 }
  ],

  prCampaigns: [
    { id: "pr_social", name: "Sosyal Medya & Sağlık Bilinci", cost: 8000, rep: 3, sat: 2, merit: 10, desc: "Hızlı ve uygun maliyetli itibar artışı." },
    { id: "pr_free_check", name: "Ücretsiz Halk Sağlığı Taraması", cost: 18000, rep: 6, sat: 5, merit: 25, desc: "Toplumda güçlü güven ve yüksek itibar." },
    { id: "pr_tv", name: "Ulusal TV & Basın Röportajı", cost: 35000, rep: 12, sat: 4, merit: 45, desc: "Bölge genelinde prestij sıçraması." }
  ],

  technologies: [
    { id: "tech_sms", name: "Otomatik Randevu & SMS Sistemi", cost: 20000, revMult: 1.06, costMult: 0.96, rep: 3, desc: "Gelir +%6, gider -%4." },
    { id: "tech_steril", name: "Otomatik Sterilizasyon Hattı", cost: 35000, revMult: 1.05, costMult: 0.93, rep: 5, desc: "Gider -%7, itibar +5." },
    { id: "tech_ai_rad", name: "Yapay Zeka Görüntüleme Desteği", cost: 65000, revMult: 1.14, costMult: 1.0, rep: 8, desc: "Tanı gelirleri +%14." },
    { id: "tech_jci", name: "JCI Uluslararası Akreditasyon", cost: 110000, revMult: 1.18, costMult: 0.95, rep: 15, desc: "Gelir +%18, İtibar +15." },
    { id: "tech_heli", name: "Acil Helikopter Pisti", cost: 180000, revMult: 1.22, costMult: 1.0, rep: 20, desc: "Gelir +%22, İtibar +20." }
  ],

  staffTypes: [
    { id: "doctor", name: "Uzman Doktor", desc: "+14 Kapasite, +20 ₺/hasta gelir.", hireCost: 11000, dailySalary: 600, capacityBonus: 14, revBonus: 20, moraleEffect: 0 },
    { id: "nurse", name: "Hemşire", desc: "+8 Kapasite, morali korur.", hireCost: 5500, dailySalary: 300, capacityBonus: 8, revBonus: 0, moraleEffect: 0.4 },
    { id: "support", name: "Destek & Temizlik Personeli", desc: "Hijyen ve iş akışını hızlandırır.", hireCost: 3000, dailySalary: 160, capacityBonus: 3, revBonus: 0, moraleEffect: 0.3 }
  ],

  missions: [
    { id: "m_poly2", title: "Poliklinik Genişlemesi", desc: "Poliklinik Odalarını Seviye 2 yap.", check: (s) => (s.departments.polyclinic || 1) >= 2, rewardRevolving: 18000, rewardMerit: 25 },
    { id: "m_branch2", title: "İlk Şubeleşme", desc: "Haritadan 1 yeni şehirde şube aç.", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, rewardRevolving: 25000, rewardMerit: 45 },
    { id: "m_pr1", title: "Halkla İlişkiler Adımı", desc: "İtibar puanını 60 üzerine çıkar.", check: (s) => s.reputation >= 60, rewardRevolving: 25000, rewardMerit: 40 },
    { id: "m_tech1", title: "Dijital Sağlık Hamlesi", desc: "En az 1 Teknoloji / Akreditasyon aç.", check: (s) => (s.unlockedTechs || []).length >= 1, rewardRevolving: 30000, rewardMerit: 50 },
    { id: "m_tier1", title: "İlçe Hastanesi Statüsü", desc: "İlçe Devlet Hastanesi sınıfına yüksel.", check: (s) => s.tier >= 1, rewardRevolving: 50000, rewardMerit: 80 }
  ],

  creditRatings: [
    { grade: "C", label: "Yüksek Riskli", minScore: 0, maxLoan: 50000, interestRate: 0.28 },
    { grade: "B", label: "Orta Seviye", minScore: 40, maxLoan: 150000, interestRate: 0.20 },
    { grade: "A", label: "Güvenilir", minScore: 70, maxLoan: 400000, interestRate: 0.14 },
    { grade: "AAA", label: "Üstün Finansal Güç", minScore: 90, maxLoan: 1000000, interestRate: 0.09 }
  ],

  grants: [
    { id: "ai_triage", title: "Yerli Yapay Zeka Triyaj Sistemi", source: "Sağlık Bakanlığı", minTier: 1, requiredMerit: 60, requiredReputation: 50, totalCost: 110000, subsidyRatio: 0.60, effects: { revenueMultiplier: 1.08, satisfaction: 6 }, description: "Bekleme sürelerini kısaltır." },
    { id: "cancer_center", title: "Bölgesel Kanser Tanı Merkezi", source: "Sağlık Bakanlığı", minTier: 2, requiredMerit: 200, requiredReputation: 68, totalCost: 320000, subsidyRatio: 0.65, effects: { revenueMultiplier: 1.18, reputation: 10, meritBonus: 50 }, description: "Yüksek DÜS getirili onkoloji işlemleri." },
    { id: "robotic_surgery", title: "Robotik Cerrahi ve Hibrit Ameliyathane", source: "CB Özel Ödeneği", minTier: 3, requiredMerit: 450, requiredReputation: 80, totalCost: 800000, subsidyRatio: 0.70, effects: { revenueMultiplier: 1.30, reputation: 15, satisfaction: 10, meritBonus: 120 }, description: "Gelirleri maksimuma çıkarır." },
    { id: "green_hospital", title: "Sıfır Atık & Güneş Enerjisi", source: "Çevre & Sağlık Fonu", minTier: 1, requiredMerit: 50, requiredReputation: 45, totalCost: 85000, subsidyRatio: 0.50, effects: { costMultiplier: 0.88, reputation: 5 }, description: "Enerji maliyetlerini düşürür." }
  ],

  policies: [
    {
      category: "Yönetim Modeli", id: "management_model",
      options: [
        { id: "autonomous", name: "Özerk İşletme / KÖİ", summary: "Kâr +%15, günlük liyakat +2; gider +%10.", modifiers: { revenueMultiplier: 1.15, costMultiplier: 1.10, meritPerDay: 2 } },
        { id: "centralized", name: "Merkezi Kontrol & Tam Kadro", summary: "Gider -%8, moral +5.", modifiers: { revenueMultiplier: 0.96, costMultiplier: 0.92, moraleBonus: 5 } }
      ]
    },
    {
      category: "Hizmet Fiyatlandırma", id: "pricing_model",
      options: [
        { id: "medical_tourism", name: "Sağlık Turizmi & VIP Kat", summary: "Birim gelir +%25; memnuniyet -5.", modifiers: { revenueMultiplier: 1.25, satisfactionDelta: -5, reputationDelta: 2 } },
        { id: "sgk_access", name: "Geniş Erişim & SGK Odaklılık", summary: "Hasta +%20, itibar +8; marj -%8.", modifiers: { patientMultiplier: 1.20, revenueMultiplier: 0.92, reputationDelta: 8 } }
      ]
    },
    {
      category: "Çalışma Düzeni", id: "shift_model",
      options: [
        { id: "performance_shift", name: "Esnek Performans Vardiya", summary: "Hacim +%15; günlük moral -1.", modifiers: { patientMultiplier: 1.15, dailyMoraleDelta: -1 } },
        { id: "protective_shift", name: "Koruyucu Mesai & Sabit Ekip", summary: "Günlük moral +1; gelir -%5.", modifiers: { revenueMultiplier: 0.95, dailyMoraleDelta: 1 } }
      ]
    }
  ],

  crisisCards: [
    {
      id: "mr_breakdown", category: "Operasyonel", title: "MR Cihazı Arızası", text: "Radyoloji servisindeki MR cihazı devre dışı kaldı.",
      choices: [
        { label: "Acil Parça Getirt (-30.000 ₺)", effect: { revolving: -30000, satisfaction: 2, reputation: 2 }, result: "Arıza 1 günde çözüldü." },
        { label: "Dışarıdan Hizmet Al (-8.000 ₺)", effect: { revolving: -8000, satisfaction: -2 }, result: "Hastalar yönlendirildi." }
      ]
    },
    {
      id: "nurse_resign", category: "İnsan Kaynakları", title: "Hemşirelerde Zam Talebi", text: "Acil servis hemşireleri ek nöbet ücreti talep ediyor.",
      choices: [
        { label: "Teşvik Ödemesi Yap (-20.000 ₺)", effect: { revolving: -20000, morale: 15, reputation: 2 }, result: "Ekip morali yükseldi." },
        { label: "Esnek İzin Sözü Ver", effect: { morale: 4, satisfaction: -2 }, result: "Talep kısmen karşılandı." }
      ]
    },
    {
      id: "flu_wave", category: "Yoğunluk", title: "Mevsimsel Grip Dalgası", text: "Poliklinik ve acil hasta sayısı %60 arttı.",
      choices: [
        { label: "Ek Vardiya Aç (-18.000 ₺)", effect: { revolving: 28000, morale: -4, satisfaction: 4, merit: 15 }, result: "Yüksek hasta girişi sayesinde net kâr edildi!" },
        { label: "Sadece Acil Vakaları Al", effect: { satisfaction: -6, reputation: -2 }, result: "Yoğunluk kontrol altında tutuldu." }
      ]
    },
    {
      id: "ministry_audit", category: "Denetim", title: "Bakanlık Kalite Denetimi", text: "Müfettişler sterilizasyon ve kayıtları inceliyor.",
      choices: [
        { label: "Hızlı Düzeltme & Ceza (-15.000 ₺)", effect: { revolving: -15000, merit: 5 }, result: "Denetim sorunsuz kapatıldı." },
        { label: "Ekibi Seferber Et (-5.000 ₺)", effect: { revolving: -5000, morale: -6, reputation: 3 }, result: "Eksikler anında giderildi." }
      ]
    }
  ]
};
