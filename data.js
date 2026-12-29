// data.js - Hastane Yönetimi Idle Veri Mimarisi (v13)

const GAME_DATA = {
  weekDays: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
  seasons: [
    { name: "İlkbahar", patMult: 1.0, revMult: 1.0 },
    { name: "Yaz", patMult: 1.12, revMult: 1.08 },
    { name: "Sonbahar", patMult: 1.05, revMult: 1.0 },
    { name: "Kış", patMult: 1.2, revMult: 1.05 }
  ],

  researches: [
    { id: "res_auto_repair", name: "Otomatik Bakım Protokolü", branch: "Operasyon", desc: "Kondisyonu %60 altına düşen bölümler otomatik onarılır.", apCost: 15, meritCost: 20, durationSec: 45, rep: 3 },
    { id: "res_auto_coffee", name: "Akıllı Vardiya & Kahve İstasyonu", branch: "Operasyon", desc: "Ekip enerjisi %30'a indiğinde otomatik mola verir.", apCost: 25, meritCost: 35, durationSec: 60, rep: 4 },
    { id: "res_ai_triage", name: "Akıllı Triyaj Yapay Zekası", branch: "Klinik", desc: "Triyaj süresine +3 sn ekler, ödülleri +%15 artırır.", apCost: 35, meritCost: 45, durationSec: 90, rep: 6 },
    { id: "res_bulk_buy", name: "Toplu İhale & Lojistik Ağı", branch: "Ekonomi", desc: "Malzeme ve stok alım maliyetleri kalıcı -%15 düşer.", apCost: 40, meritCost: 50, durationSec: 120, rep: 5 },
    { id: "res_fast_track_pro", name: "Hızlı Tanı Protokolü", branch: "Klinik", desc: "Tüm hasta ve şube gelirlerini kalıcı +%12 artırır.", apCost: 60, meritCost: 80, durationSec: 150, rep: 10 },
    { id: "res_low_wear", name: "Önleyici Bakım Sensörleri", branch: "Operasyon", desc: "Bölümlerin günlük eskime hızı yarıya iner.", apCost: 75, meritCost: 100, durationSec: 180, rep: 8 }
  ],

  repeatableResearches: [
    { id: "rep_ap_lab", name: "Biyomedikal İnkübatör", desc: "Saniyelik pasif AP üretimini +0.15/sn artırır.", baseAp: 20, growth: 1.55, maxLv: 5, apPerSec: 0.15, revBonus: 0, speedBonus: 0 },
    { id: "rep_clinical_eff", name: "Klinik Verimlilik Protokolü", desc: "Tüm gelirleri seviye başına +%6 artırır.", baseAp: 25, growth: 1.6, maxLv: 5, apPerSec: 0, revBonus: 0.06, speedBonus: 0 },
    { id: "rep_lab_speed", name: "Hızlandırılmış Protokol", desc: "Ar-Ge hızını seviye başına +%10 artırır.", baseAp: 30, growth: 1.65, maxLv: 5, apPerSec: 0, revBonus: 0, speedBonus: 0.10 }
  ],

  leases: [
    { id: "lease_xray", name: "Mobil Röntgen Filosu", desc: "Günlük kiralama geliri sağlar.", cost: 45000, dailyProfit: 2200 },
    { id: "lease_dialysis", name: "Diyaliz Ünitesi Kiralama", desc: "Yüksek marjlı ek gelir.", cost: 110000, dailyProfit: 5800 },
    { id: "lease_ambulance", name: "Bölgesel Ambulans Filosu", desc: "Acil sevk ve filo kazancı.", cost: 240000, dailyProfit: 13500 }
  ],

  adminPerks: [
    { id: "perk_night_shift", name: "Gece Nöbeti Teşviki", desc: "Enerji tüketimini %20 azaltır.", meritCost: 60, energyMult: 0.8, revMult: 1.0 },
    { id: "perk_fast_permit", name: "Hızlı Ruhsatlandırma", desc: "Tüm gelirleri +%8 artırır.", meritCost: 120, energyMult: 1.0, revMult: 1.08 },
    { id: "perk_regional_ sevk", name: "Bölgesel Sevk Yetkisi", desc: "Tüm gelirleri +%12 ve AP üretimini +0.1/sn artırır.", meritCost: 220, energyMult: 1.0, revMult: 1.12, apPerSec: 0.1 }
  ],

  chiefs: [
    { id: "emergency_chief", name: "Acil Servis Şefi", desc: "Triyaj süresine +4 saniye ekler, hata riskini azaltır.", bonusText: "+4 sn Triyaj" },
    { id: "finance_chief", name: "Mali Müşavir / İdareci", desc: "Günlük sabit ve bakım giderlerini %12 düşürür.", bonusText: "-%12 Gider" },
    { id: "deputy_chief", name: "Başhekim Yardımcısı", desc: "Tüm hasta ve şube gelirlerini %10 artırır.", bonusText: "+%10 Gelir" }
  ],

  achievements: [
    { id: "a_triage10", name: "Hızlı Triyajcı", desc: "10 doğru triyaj vakası çöz. (+%8 Triyaj Geliri)", check: (s) => (s.triageSolved || 0) >= 10, bonusType: "triage", bonusVal: 0.08 },
    { id: "a_triage50", name: "Acil Servis Efsanesi", desc: "50 doğru triyaj vakası çöz. (+%15 Triyaj Geliri)", check: (s) => (s.triageSolved || 0) >= 50, bonusType: "triage", bonusVal: 0.15 },
    { id: "a_res2", name: "Bilimsel Öncü", desc: "2 Ar-Ge araştırmasını tamamla. (+%10 Gelir)", check: (s) => (s.completedResearches || []).length >= 2, bonusType: "rev", bonusVal: 0.10 },
    { id: "a_debtfree5", name: "Mali Disiplin", desc: "5 gün üst üste borçsuz işlet. (+%5 Gelir)", check: (s) => (s.debtFreeDays || 0) >= 5, bonusType: "rev", bonusVal: 0.05 },
    { id: "a_branch2", name: "Bölgesel Zincir", desc: "En az 2 şehirde şube sahibi ol. (+%8 Gelir)", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, bonusType: "rev", bonusVal: 0.08 },
    { id: "a_prestige1", name: "Sağlık İmparatorluğu", desc: "İlk Sağlık Holdingi'ni kur. (+%10 Gelir)", check: (s) => (s.prestigeCount || 0) >= 1, bonusType: "rev", bonusVal: 0.10 }
  ],

  specializations: {
    polyclinic: [
      { id: "fast_track", name: "Hızlı Randevu", desc: "Kapasite +%20", capMult: 1.2, revMult: 1.0 },
      { id: "vip_poly", name: "VIP Muayene", desc: "Gelir +%25", capMult: 1.0, revMult: 1.25 }
    ],
    emergency: [
      { id: "trauma_center", name: "Travma Merkezi", desc: "Gelir +%28", capMult: 1.0, revMult: 1.28 },
      { id: "rapid_triage", name: "Hızlı Triyaj", desc: "Kapasite +%22", capMult: 1.22, revMult: 1.0 }
    ],
    lab: [
      { id: "molecular_lab", name: "Moleküler Tanı", desc: "Gelir +%30", capMult: 1.0, revMult: 1.3 },
      { id: "auto_analyzer", name: "Otomatik Analiz", desc: "Kapasite +%25", capMult: 1.25, revMult: 1.0 }
    ],
    inpatient: [
      { id: "comfort_suite", name: "Konfor Süitleri", desc: "Gelir +%25", capMult: 1.0, revMult: 1.25 },
      { id: "high_bed", name: "Yüksek Yataklı", desc: "Kapasite +%25", capMult: 1.25, revMult: 1.0 }
    ],
    surgery: [
      { id: "micro_surgery", name: "Mikrocerrahi", desc: "Gelir +%30", capMult: 1.0, revMult: 1.3 },
      { id: "day_surgery", name: "Günübirlik Cerrahi", desc: "Kapasite +%22", capMult: 1.22, revMult: 1.0 }
    ]
  },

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
    { id: "polyclinic", name: "Poliklinik Odaları", desc: "Günlük hasta kapasitesini artırır.", baseCost: 18000, costGrowth: 1.62, maxLevel: 25, capacityPerLevel: 12, revPerLevel: 0, dailyCostPerLevel: 260 },
    { id: "emergency", name: "Acil Servis", desc: "Acil kapasite ve itibar kazandırır.", baseCost: 28000, costGrowth: 1.65, maxLevel: 25, capacityPerLevel: 10, revPerLevel: 18, dailyCostPerLevel: 400 },
    { id: "lab", name: "Laboratuvar & Radyoloji", desc: "Hasta başına birim geliri artırır.", baseCost: 36000, costGrowth: 1.68, maxLevel: 25, capacityPerLevel: 5, revPerLevel: 38, dailyCostPerLevel: 480 },
    { id: "inpatient", name: "Yataklı Servis & Konfor", desc: "Memnuniyet ve kapasite artırır.", baseCost: 32000, costGrowth: 1.65, maxLevel: 25, capacityPerLevel: 10, revPerLevel: 16, dailyCostPerLevel: 360 },
    { id: "surgery", name: "Ameliyathane Bloğu", desc: "Yüksek gelir ve prestij sağlar.", baseCost: 65000, costGrowth: 1.72, maxLevel: 25, capacityPerLevel: 4, revPerLevel: 75, dailyCostPerLevel: 850 },
    { id: "icu", name: "Yoğun Bakım Ünitesi (YBÜ)", desc: "Kritik vaka geliri ve itibar.", baseCost: 78000, costGrowth: 1.72, maxLevel: 20, capacityPerLevel: 3, revPerLevel: 90, dailyCostPerLevel: 980 },
    { id: "physio", name: "Fizik Tedavi & Rehabilitasyon", desc: "Düzenli hasta akışı ve ek gelir.", baseCost: 42000, costGrowth: 1.65, maxLevel: 20, capacityPerLevel: 7, revPerLevel: 32, dailyCostPerLevel: 340 },
    { id: "checkup", name: "Check-Up & Sağlık Turizmi", desc: "VIP hasta geliri sağlar.", baseCost: 95000, costGrowth: 1.78, maxLevel: 20, capacityPerLevel: 5, revPerLevel: 115, dailyCostPerLevel: 750 }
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
    { id: "doctor", name: "Uzman Doktor", desc: "+12 Kapasite, +15 ₺/hasta, +%5 Ar-Ge Hızı.", hireCost: 16000, dailySalary: 650, capacityBonus: 12, revBonus: 15, moraleEffect: 0 },
    { id: "nurse", name: "Hemşire", desc: "+7 Kapasite, morali korur.", hireCost: 8000, dailySalary: 320, capacityBonus: 7, revBonus: 0, moraleEffect: 0.4 },
    { id: "support", name: "Destek & Temizlik", desc: "Hijyen ve iş akışı desteği.", hireCost: 4500, dailySalary: 170, capacityBonus: 3, revBonus: 0, moraleEffect: 0.3 },
    { id: "buyer", name: "Satın Alma Uzmanı (Lojistik)", desc: "Stok %40 altına düşünce indirimli otomatik malzeme alır.", hireCost: 12000, dailySalary: 280, capacityBonus: 0, revBonus: 0, moraleEffect: 0.1 }
  ],

  missions: [
    { id: "m_poly2", title: "Poliklinik Genişlemesi", desc: "Poliklinik Odalarını Seviye 2 yap.", check: (s) => (s.departments.polyclinic || 1) >= 2, rewardRevolving: 15000, rewardMerit: 25 },
    { id: "m_staff2", title: "Kadro Güçlendirme", desc: "En az 2 Uzman Doktor istihdam et.", check: (s) => (s.staff.doctor || 1) >= 2, rewardRevolving: 18000, rewardMerit: 30 },
    { id: "m_res1", title: "İlk Bilimsel Çalışma", desc: "Yönetim → Ar-Ge sekmesinden 1 araştırma tamamla.", check: (s) => (s.completedResearches || []).length >= 1, rewardRevolving: 25000, rewardMerit: 35 },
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
      id: "mr_breakdown", category: "KRİZ • Operasyonel", title: "MR Cihazı Arızası", text: "Radyoloji servisindeki MR cihazı devre dışı kaldı.",
      choices: [
        { label: "Acil Parça Getirt (-28.000 ₺)", effect: { revolving: -28000, satisfaction: 2, reputation: 2 }, result: "Arıza 1 günde çözüldü." },
        { label: "Dışarıdan Hizmet Al (-8.000 ₺)", effect: { revolving: -8000, satisfaction: -2 }, result: "Hastalar yönlendirildi." }
      ]
    },
    {
      id: "tender_insurance", category: "İHALE • Teklif", title: "Özel Sigorta Anlaşması", text: "Büyük bir özel sigorta şirketi anlaşma teklif ediyor.",
      choices: [
        { label: "İmzala (+25.000 ₺, İtibar +3, Memnuniyet -2)", effect: { revolving: 25000, reputation: 3, satisfaction: -2, merit: 12 }, result: "Sigorta anlaşması imzalandı." },
        { label: "Reddet (Mevcut düzene devam)", effect: { morale: 2 }, result: "Teklif reddedildi." }
      ]
    },
    {
      id: "patient_complaint", category: "ŞİKAYET • Kalite", title: "Hasta Bekleme Şikayeti", text: "Yorgunluk veya stok eksikliği nedeniyle bir hasta şikayette bulundu.",
      choices: [
        { label: "Özür & Ücretsiz Kontrol (-3.500 ₺)", effect: { revolving: -3500, satisfaction: 3, reputation: 1 }, result: "Şikayet tatlıya bağlandı." },
        { label: "Görmezden Gel (-3 İtibar)", effect: { reputation: -3, satisfaction: -3 }, result: "Sosyal medyada tepki oluştu." }
      ]
    },
    {
      id: "tender_interns", category: "İHALE • Eğitim", title: "Üniversite Stajyer Programı", text: "Tıp fakültesi hastanene stajyer göndermek istiyor.",
      choices: [
        { label: "Kabul Et (+12.000 ₺, +15 Liyakat, +10 AP)", effect: { revolving: 12000, merit: 15, ap: 10, energy: -10 }, result: "Stajyerler göreve başladı." },
        { label: "Kadro Dolu De", effect: { satisfaction: 1 }, result: "Program ertelendi." }
      ]
    }
  ]
};
