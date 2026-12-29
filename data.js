// data.js - Hastane Yönetimi Idle Veri Mimarisi (v16.0 Tek Kasa + Ekonomi Yükseltmeleri)

const GAME_DATA = {
  weekDays: ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"],
  seasons: [
    { name: "İlkbahar", patMult: 1.05, revMult: 1.05 },
    { name: "Yaz", patMult: 1.12, revMult: 1.10 },
    { name: "Sonbahar", patMult: 1.06, revMult: 1.06 },
    { name: "Kış", patMult: 1.18, revMult: 1.12 }
  ],

  economyUpgrades: [
    { id: "ec_sgk", name: "SGK & Özel Sigorta Ağı", desc: "Gelir +%6/lv ve sabit tahsilat.", baseCost: 6000, growth: 1.32, maxLv: 15, revMultPerLv: 0.06, clickMultPerLv: 0, costSavePerLv: 0, apPerSecPerLv: 0 },
    { id: "ec_checkup", name: "Özel Check-Up Paketi", desc: "Gelir +%9/lv, tıklama +%10/lv.", baseCost: 11000, growth: 1.36, maxLv: 15, revMultPerLv: 0.09, clickMultPerLv: 0.10, costSavePerLv: 0, apPerSecPerLv: 0 },
    { id: "ec_fast_bill", name: "Hızlı Taburcu & Fatura", desc: "Tıklama +%18/lv, gelir +%4/lv.", baseCost: 7500, growth: 1.30, maxLv: 15, revMultPerLv: 0.04, clickMultPerLv: 0.18, costSavePerLv: 0, apPerSecPerLv: 0 },
    { id: "ec_subsidy", name: "Bakanlık Teşvik Primi", desc: "Sabit gider -%4/lv (max %40).", baseCost: 14000, growth: 1.38, maxLv: 10, revMultPerLv: 0, clickMultPerLv: 0, costSavePerLv: 0.04, apPerSecPerLv: 0 },
    { id: "ec_tender", name: "Akıllı İhale & Stok", desc: "Stok tüketimi -%6/lv, gelir +%3/lv.", baseCost: 9500, growth: 1.32, maxLv: 12, revMultPerLv: 0.03, clickMultPerLv: 0, costSavePerLv: 0.02, apPerSecPerLv: 0 },
    { id: "ec_biolab", name: "Klinik Araştırma Fonu", desc: "Pasif AP +0.035/sn/lv.", baseCost: 16000, growth: 1.40, maxLv: 10, revMultPerLv: 0.02, clickMultPerLv: 0, costSavePerLv: 0, apPerSecPerLv: 0.035 }
  ],

  researches: [
    { id: "res_auto_triage_ai", name: "Nöbetçi Triyaj Asistanı", branch: "Otomasyon", desc: "Oto-Triyaj doğruluğunu %85'e çıkarır.", apCost: 24, meritCost: 25, durationSec: 90, rep: 4 },
    { id: "res_auto_repair", name: "Otomatik Bakım Protokolü", branch: "Operasyon", desc: "Bakım maliyetini -%25 düşürür.", apCost: 28, meritCost: 30, durationSec: 110, rep: 3 },
    { id: "res_ai_triage", name: "Akıllı Triyaj YZ", branch: "Klinik", desc: "Triyaj ödülü +%18, süre +3 sn.", apCost: 45, meritCost: 60, durationSec: 180, rep: 6 },
    { id: "res_bulk_buy", name: "Toplu İhale Ağı", branch: "Ekonomi", desc: "Stok alım maliyeti -%20.", apCost: 60, meritCost: 80, durationSec: 220, rep: 5 },
    { id: "res_fast_track_pro", name: "Hızlı Tanı Protokolü", branch: "Klinik", desc: "Tüm gelirler +%16.", apCost: 85, meritCost: 110, durationSec: 260, rep: 8 },
    { id: "res_low_wear", name: "Önleyici Sensörler", branch: "Operasyon", desc: "Eskime hızı yarıya iner.", apCost: 110, meritCost: 140, durationSec: 300, rep: 8 }
  ],

  repeatableResearches: [
    { id: "rep_ap_lab", name: "Biyomedikal İnkübatör", desc: "Pasif AP +0.08/sn/lv.", baseAp: 24, growth: 1.44, maxLv: 25 },
    { id: "rep_clinical_eff", name: "Klinik Verimlilik", desc: "Tüm gelirler +%6/lv.", baseAp: 30, growth: 1.46, maxLv: 25 },
    { id: "rep_lab_speed", name: "Ar-Ge Hızlandırma", desc: "Araştırma hızı +%9/lv.", baseAp: 36, growth: 1.48, maxLv: 25 }
  ],

  leases: [
    { id: "lease_xray", name: "Mobil Röntgen Filosu", desc: "Sabit filo nakit akışı.", cost: 70000, dailyProfit: 2200 },
    { id: "lease_dialysis", name: "Diyaliz Ünitesi", desc: "Orta kademe filo geliri.", cost: 175000, dailyProfit: 5600 },
    { id: "lease_ambulance", name: "Bölgesel Ambulans Filosu", desc: "Yüksek kademe sevk filosu.", cost: 410000, dailyProfit: 13200 }
  ],

  adminPerks: [
    { id: "perk_night_shift", name: "Gece Nöbeti Teşviki", desc: "Enerji kaybı -%20, gelir +%5.", meritCost: 75 },
    { id: "perk_fast_permit", name: "Hızlı Ruhsatlandırma", desc: "Tüm gelirler +%10.", meritCost: 150 },
    { id: "perk_regional_sevk", name: "Bölgesel Sevk Yetkisi", desc: "Gelir +%14, pasif AP +0.07/sn.", meritCost: 270 }
  ],

  chiefs: [
    { id: "emergency_chief", name: "Acil Servis Şefi", desc: "Triyaj süresine +4 sn ekler.", bonusText: "+4 sn Triyaj" },
    { id: "finance_chief", name: "Mali Müşavir", desc: "Giderleri %16 düşürür.", bonusText: "-%16 Gider" },
    { id: "deputy_chief", name: "Başhekim Yardımcısı", desc: "Tüm gelirleri %14 artırır.", bonusText: "+%14 Gelir" }
  ],

  achievements: [
    { id: "a_triage10", name: "Hızlı Triyajcı", desc: "10 doğru triyaj. (+%8 Triyaj)", check: (s) => (s.triageSolved || 0) >= 10, bonusType: "triage", bonusVal: 0.08 },
    { id: "a_triage50", name: "Acil Servis Efsanesi", desc: "50 doğru triyaj. (+%15 Triyaj)", check: (s) => (s.triageSolved || 0) >= 50, bonusType: "triage", bonusVal: 0.15 },
    { id: "a_res2", name: "Bilimsel Öncü", desc: "2 Ar-Ge bitir. (+%10 Gelir)", check: (s) => (s.completedResearches || []).length >= 2, bonusType: "rev", bonusVal: 0.10 },
    { id: "a_debtfree5", name: "Mali Disiplin", desc: "5 gün borçsuz. (+%6 Gelir)", check: (s) => (s.debtFreeDays || 0) >= 5, bonusType: "rev", bonusVal: 0.06 },
    { id: "a_branch2", name: "Bölgesel Zincir", desc: "2 şube aç. (+%8 Gelir)", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, bonusType: "rev", bonusVal: 0.08 },
    { id: "a_prestige1", name: "Sağlık İmparatorluğu", desc: "İlk Holding. (+%12 Gelir)", check: (s) => (s.prestigeCount || 0) >= 1, bonusType: "rev", bonusVal: 0.12 }
  ],

  triageCases: [
    { title: "Göğüs Ağrısı & Nefes Darlığı", desc: "62 yaş erkek, terleme ve sol kola vuran ağrı.", correct: "red", reward: 340, rep: 1.2 },
    { title: "Trafik Kazası Yaralısı", desc: "Bilinç bulanıklığı ve aktif kanama mevcut.", correct: "red", reward: 400, rep: 1.5 },
    { title: "Alerjik Şok (Anafilaksi)", desc: "Arı sokması sonrası nefes darlığı.", correct: "red", reward: 360, rep: 1.2 },
    { title: "Yüksek Ateş & Boğaz Ağrısı", desc: "38.9°C ateş, genel durum stabil.", correct: "yellow", reward: 220, rep: 0.7 },
    { title: "Şiddetli Karın Ağrısı", desc: "Sağ alt kadranda hassasiyet, tahlil gerek.", correct: "yellow", reward: 250, rep: 0.7 },
    { title: "Ayak Bileği Burkulması", desc: "Şişlik var ama basabiliyor, röntgen istendi.", correct: "yellow", reward: 195, rep: 0.5 },
    { title: "Rutin İlaç Yazdırma", desc: "Tansiyon ilacı yenileme talebi.", correct: "green", reward: 130, rep: 0.4 },
    { title: "Hafif Soğuk Algınlığı", desc: "Burun akıntısı ve hafif öksürük.", correct: "green", reward: 115, rep: 0.4 },
    { title: "Sağlık Raporu Başvurusu", desc: "Spor salonu için genel muayene.", correct: "green", reward: 145, rep: 0.4 }
  ],

  rivals: [
    { id: "r1", name: "Merkez Şehir Hastanesi", baseScore: 78 },
    { id: "r2", name: "Özel Şifa Tıp Merkezi", baseScore: 64 },
    { id: "r3", name: "Kuzey Eğitim Araştırma", baseScore: 52 }
  ],

  cities: [
    { id: "izmir", name: "İzmir (Merkez)", region: "Ege", x: 112, y: 185, openCost: 0, dailyNet: 900, upgradeBase: 45000, meritPerDay: 1, repBonus: 0, perk: "Ana merkez kampüsün." },
    { id: "ankara", name: "Ankara", region: "İç Anadolu", x: 315, y: 128, openCost: 125000, dailyNet: 2600, upgradeBase: 72000, meritPerDay: 2, repBonus: 4, perk: "Bakanlık yakınlığı: +2 Liyakat/gün." },
    { id: "bursa", name: "Bursa", region: "Marmara", x: 190, y: 128, openCost: 165000, dailyNet: 3600, upgradeBase: 90000, meritPerDay: 2, repBonus: 3, perk: "Sanayi bölgesi." },
    { id: "konya", name: "Konya", region: "İç Anadolu", x: 335, y: 208, openCost: 210000, dailyNet: 4600, upgradeBase: 110000, meritPerDay: 2, repBonus: 3, perk: "Geniş hasta havuzu." },
    { id: "antalya", name: "Antalya", region: "Akdeniz", x: 255, y: 245, openCost: 265000, dailyNet: 5800, upgradeBase: 132000, meritPerDay: 2, repBonus: 6, perk: "Sağlık turizmi." },
    { id: "adana", name: "Adana", region: "Akdeniz", x: 445, y: 235, openCost: 320000, dailyNet: 6900, upgradeBase: 155000, meritPerDay: 2, repBonus: 4, perk: "Yüksek talep." },
    { id: "trabzon", name: "Trabzon", region: "Karadeniz", x: 585, y: 92, openCost: 390000, dailyNet: 8400, upgradeBase: 180000, meritPerDay: 3, repBonus: 5, perk: "Bölgesel merkez." },
    { id: "istanbul", name: "İstanbul", region: "Marmara", x: 175, y: 88, openCost: 620000, dailyNet: 14500, upgradeBase: 260000, meritPerDay: 4, repBonus: 10, perk: "En yüksek hacim." },
    { id: "germany", name: "Berlin", region: "Avrupa", x: 52, y: 45, openCost: 1150000, dailyNet: 26000, upgradeBase: 440000, meritPerDay: 6, repBonus: 18, perk: "Avrupa zirvesi." }
  ],

  tiers: [
    { id: 0, name: "Semt Kliniği / ASM", minReputation: 0, minMerit: 0, dailyPatientsBase: 28, baseRevenuePerPatient: 78, dailyFixedCost: 1300 },
    { id: 1, name: "İlçe Devlet Hastanesi", minReputation: 55, minMerit: 140, dailyPatientsBase: 68, baseRevenuePerPatient: 128, dailyFixedCost: 3100 },
    { id: 2, name: "Bölge Eğitim ve Araştırma", minReputation: 72, minMerit: 400, dailyPatientsBase: 135, baseRevenuePerPatient: 210, dailyFixedCost: 6800 },
    { id: 3, name: "Şehir / Referans Hastanesi", minReputation: 86, minMerit: 880, dailyPatientsBase: 240, baseRevenuePerPatient: 325, dailyFixedCost: 14200 }
  ],

  departments: [
    { id: "polyclinic", name: "Poliklinik Odaları", desc: "Kapasite ve gelir +%0.7/lv.", baseCost: 21000, costGrowth: 1.68, maxLevel: 30, capacityPerLevel: 10, revPerLevel: 4, dailyCostPerLevel: 240, staffKey: "doctor", staffPerDeptLv: 0.45 },
    { id: "emergency", name: "Acil Servis", desc: "Acil kapasite ve gelir +%1.0/lv.", baseCost: 34000, costGrowth: 1.72, maxLevel: 30, capacityPerLevel: 9, revPerLevel: 14, dailyCostPerLevel: 360, staffKey: "doctor", staffPerDeptLv: 0.5 },
    { id: "lab", name: "Laboratuvar & Radyoloji", desc: "Birim gelir ve Ar-Ge +%1.2/lv.", baseCost: 45000, costGrowth: 1.74, maxLevel: 30, capacityPerLevel: 5, revPerLevel: 26, dailyCostPerLevel: 440, staffKey: "nurse", staffPerDeptLv: 0.7 },
    { id: "inpatient", name: "Yataklı Servis", desc: "Yatak kapasitesi ve moral.", baseCost: 39000, costGrowth: 1.72, maxLevel: 30, capacityPerLevel: 10, revPerLevel: 12, dailyCostPerLevel: 340, staffKey: "nurse", staffPerDeptLv: 0.8 },
    { id: "surgery", name: "Ameliyathane Bloğu", desc: "Yüksek gelir +%1.6/lv.", baseCost: 82000, costGrowth: 1.78, maxLevel: 25, capacityPerLevel: 4, revPerLevel: 52, dailyCostPerLevel: 760, staffKey: "doctor", staffPerDeptLv: 0.65 },
    { id: "icu", name: "Yoğun Bakım (YBÜ)", desc: "Pasif AP +0.01/sn/lv.", baseCost: 102000, costGrowth: 1.78, maxLevel: 25, capacityPerLevel: 3, revPerLevel: 64, dailyCostPerLevel: 880, staffKey: "nurse", staffPerDeptLv: 0.9 },
    { id: "physio", name: "Fizik Tedavi", desc: "Stok tüketimi -%0.7/lv.", baseCost: 54000, costGrowth: 1.70, maxLevel: 25, capacityPerLevel: 6, revPerLevel: 24, dailyCostPerLevel: 320, staffKey: "support", staffPerDeptLv: 1.0 },
    { id: "checkup", name: "Check-Up & Turizm", desc: "VIP gelir ve liyakat +%1.4/lv.", baseCost: 125000, costGrowth: 1.82, maxLevel: 20, capacityPerLevel: 5, revPerLevel: 85, dailyCostPerLevel: 720, staffKey: "support", staffPerDeptLv: 1.1 }
  ],

  technologies: [
    { id: "tech_sms", name: "Randevu & SMS", cost: 50000, minTier: 0, revMult: 1.08, costMult: 0.96, rep: 3, desc: "Gelir +%8, gider -%4." },
    { id: "tech_steril", name: "Sterilizasyon", cost: 92000, minTier: 1, revMult: 1.08, costMult: 0.92, rep: 5, desc: "Gelir +%8, gider -%8." },
    { id: "tech_ai_rad", name: "AI Görüntüleme", cost: 170000, minTier: 1, revMult: 1.15, costMult: 1.0, rep: 8, desc: "Gelir +%15." },
    { id: "tech_jci", name: "JCI Akreditasyon", cost: 310000, minTier: 2, revMult: 1.20, costMult: 0.95, rep: 14, desc: "Gelir +%20." },
    { id: "tech_heli", name: "Helikopter Pisti", cost: 550000, minTier: 2, revMult: 1.24, costMult: 1.0, rep: 18, desc: "Gelir +%24." }
  ],

  staffTypes: [
    { id: "doctor", name: "Uzman Doktor", desc: "Gelir +%2.0, AP +0.018/sn, Ar-Ge +%5.", hireCost: 20000, dailySalary: 780, capacityBonus: 7, revBonus: 11, moraleEffect: 0 },
    { id: "nurse", name: "Hemşire", desc: "Gelir +%1.4, moral ve kapasite.", hireCost: 11000, dailySalary: 380, capacityBonus: 5, revBonus: 2, moraleEffect: 0.4 },
    { id: "support", name: "Destek Personeli", desc: "Gelir +%1.0, stok -%0.9/kişi.", hireCost: 6800, dailySalary: 220, capacityBonus: 3, revBonus: 0, moraleEffect: 0.3 },
    { id: "buyer", name: "Satın Alma Uzmanı", desc: "Oto stok + AP çarpanı +%1.2.", hireCost: 16500, dailySalary: 340, capacityBonus: 0, revBonus: 0, moraleEffect: 0.1 }
  ],

  missions: [
    { id: "m_poly3", title: "Poliklinik Temeli", desc: "Poliklinik Odalarını Seviye 3 yap.", check: (s) => (s.departments.polyclinic || 1) >= 3, rewardCash: 22000, rewardMerit: 30 },
    { id: "m_staff3", title: "Kadro Dengesi", desc: "En az 3 Uzman Doktor istihdam et.", check: (s) => (s.staff.doctor || 1) >= 3, rewardCash: 28000, rewardMerit: 45 },
    { id: "m_res1", title: "İlk Bilimsel Çalışma", desc: "1 Ar-Ge araştırması tamamla.", check: (s) => (s.completedResearches || []).length >= 1, rewardCash: 42000, rewardMerit: 55 },
    { id: "m_tier1", title: "İlçe Hastanesi", desc: "Tier 1 sınıfına yüksel.", check: (s) => s.tier >= 1, rewardCash: 75000, rewardMerit: 110 },
    { id: "m_branch2", title: "İlk Şubeleşme", desc: "2. şehri aç.", check: (s) => Object.keys(s.branchLevels || { izmir: 1 }).length >= 2, rewardCash: 110000, rewardMerit: 140 }
  ],

  creditRatings: [
    { grade: "C", label: "Yüksek Riskli", minScore: 0, maxLoan: 60000, interestRate: 0.24 },
    { grade: "B", label: "Orta Seviye", minScore: 40, maxLoan: 180000, interestRate: 0.18 },
    { grade: "A", label: "Güvenilir", minScore: 70, maxLoan: 450000, interestRate: 0.12 },
    { grade: "AAA", label: "Üstün Güç", minScore: 90, maxLoan: 1200000, interestRate: 0.08 }
  ],

  grants: [
    { id: "ai_triage", title: "Yerli AI Triyaj", minTier: 1, requiredMerit: 120, requiredReputation: 52, totalCost: 200000, subsidyRatio: 0.55, effects: { revenueMultiplier: 1.10, satisfaction: 5 } },
    { id: "green_hospital", title: "Güneş Enerjisi", minTier: 1, requiredMerit: 100, requiredReputation: 48, totalCost: 160000, subsidyRatio: 0.50, effects: { costMultiplier: 0.88, reputation: 4 } },
    { id: "cancer_center", title: "Kanser Tanı Merkezi", minTier: 2, requiredMerit: 380, requiredReputation: 70, totalCost: 620000, subsidyRatio: 0.60, effects: { revenueMultiplier: 1.18, reputation: 8, meritBonus: 70 } },
    { id: "robotic_surgery", title: "Robotik Cerrahi", minTier: 3, requiredMerit: 820, requiredReputation: 82, totalCost: 1400000, subsidyRatio: 0.65, effects: { revenueMultiplier: 1.26, reputation: 12, satisfaction: 8, meritBonus: 150 } }
  ],

  policies: [
    {
      category: "Yönetim Modeli", id: "management_model",
      options: [
        { id: "autonomous", name: "Özerk İşletme", summary: "Gelir +%12, liyakat +2; gider +%6.", modifiers: { revenueMultiplier: 1.12, costMultiplier: 1.06, meritPerDay: 2 } },
        { id: "centralized", name: "Merkezi Kontrol", summary: "Gider -%10, moral +4.", modifiers: { revenueMultiplier: 0.99, costMultiplier: 0.90, moraleBonus: 4 } }
      ]
    },
    {
      category: "Fiyatlandırma", id: "pricing_model",
      options: [
        { id: "medical_tourism", name: "Sağlık Turizmi", summary: "Gelir +%18; memnuniyet -3.", modifiers: { revenueMultiplier: 1.18, satisfactionDelta: -3, reputationDelta: 2 } },
        { id: "sgk_access", name: "Geniş Erişim", summary: "Hasta +%14, itibar +6.", modifiers: { patientMultiplier: 1.14, revenueMultiplier: 0.98, reputationDelta: 6 } }
      ]
    }
  ],

  crisisCards: [
    {
      id: "mr_breakdown", category: "KRİZ • Operasyon", title: "MR Arızası", text: "Radyoloji MR cihazı durdu.",
      choices: [
        { label: "Acil Parça (-26.000 ₺)", effect: { cash: -26000, satisfaction: 2, reputation: 2 } },
        { label: "Dış Hizmet (-8.000 ₺)", effect: { cash: -8000, satisfaction: -2 } }
      ]
    },
    {
      id: "tender_insurance", category: "İHALE", title: "Sigorta Anlaşması", text: "Özel sigorta teklifi geldi.",
      choices: [
        { label: "İmzala (+38.000 ₺, +16 Liyakat)", effect: { cash: 38000, reputation: 2, satisfaction: -2, merit: 16 } },
        { label: "Reddet", effect: { morale: 2 } }
      ]
    }
  ]
};
