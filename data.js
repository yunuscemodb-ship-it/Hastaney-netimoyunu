// data.js - Hastane Yönetimi Oyunu Veri Mimarisi (v2)

const GAME_DATA = {
  tiers: [
    {
      id: 0,
      name: "Semt Kliniği / ASM",
      minReputation: 0,
      minMerit: 0,
      dailyPatientsBase: 35,
      baseGeneralBudget: 120000,
      baseRevenuePerPatient: 180,
      dailyFixedCost: 2200,
      unlocks: "Genel Bütçe, Temel Poliklinik ve Döner Sermaye"
    },
    {
      id: 1,
      name: "İlçe Devlet Hastanesi",
      minReputation: 60,
      minMerit: 100,
      dailyPatientsBase: 85,
      baseGeneralBudget: 280000,
      baseRevenuePerPatient: 260,
      dailyFixedCost: 5500,
      unlocks: "Banka Kredileri, Laboratuvar ve Acil Servis"
    },
    {
      id: 2,
      name: "Bölge Eğitim ve Araştırma Hastanesi",
      minReputation: 75,
      minMerit: 300,
      dailyPatientsBase: 160,
      baseGeneralBudget: 600000,
      baseRevenuePerPatient: 390,
      dailyFixedCost: 12000,
      unlocks: "Bakanlık Proje Hibeleri ve Sağlık Politikaları Ağacı"
    },
    {
      id: 3,
      name: "Şehir / Referans Hastanesi",
      minReputation: 88,
      minMerit: 650,
      dailyPatientsBase: 280,
      baseGeneralBudget: 1200000,
      baseRevenuePerPatient: 550,
      dailyFixedCost: 24000,
      unlocks: "CB Özel Ödenekleri, Uluslararası Sağlık Turizmi, AAA Kredi"
    }
  ],

  // YENİ: Bölüm & Ekipman Yükseltmeleri (Lv 1 -> Lv 10)
  departments: [
    {
      id: "polyclinic",
      name: "Poliklinik Odaları",
      desc: "Günlük hasta kapasitesini artırır.",
      baseCost: 15000,
      costGrowth: 1.55,
      maxLevel: 10,
      capacityPerLevel: 15,
      revPerLevel: 0,
      dailyCostPerLevel: 250
    },
    {
      id: "emergency",
      name: "Acil Servis",
      desc: "Acil kapasite ve itibar kazandırır.",
      baseCost: 22000,
      costGrowth: 1.6,
      maxLevel: 10,
      capacityPerLevel: 12,
      revPerLevel: 20,
      dailyCostPerLevel: 400
    },
    {
      id: "lab",
      name: "Laboratuvar & Radyoloji",
      desc: "Hasta başına birim geliri (DÜS) artırır.",
      baseCost: 30000,
      costGrowth: 1.65,
      maxLevel: 10,
      capacityPerLevel: 5,
      revPerLevel: 45,
      dailyCostPerLevel: 500
    },
    {
      id: "surgery",
      name: "Ameliyathane Bloğu",
      desc: "Yüksek gelir ve prestij sağlar.",
      baseCost: 55000,
      costGrowth: 1.75,
      maxLevel: 10,
      capacityPerLevel: 4,
      revPerLevel: 90,
      dailyCostPerLevel: 900
    },
    {
      id: "inpatient",
      name: "Yataklı Servis & Konfor",
      desc: "Hasta memnuniyeti ve kapasiteyi artırır.",
      baseCost: 26000,
      costGrowth: 1.58,
      maxLevel: 10,
      capacityPerLevel: 10,
      revPerLevel: 15,
      dailyCostPerLevel: 350
    }
  ],

  // YENİ: Personel İşe Alımı
  staffTypes: [
    {
      id: "doctor",
      name: "Uzman Doktor",
      desc: "Günlük +14 hasta kapasitesi, +18 ₺/hasta gelir.",
      hireCost: 12000,
      dailySalary: 650,
      capacityBonus: 14,
      revBonus: 18,
      moraleEffect: 0
    },
    {
      id: "nurse",
      name: "Hemşire",
      desc: "Günlük +8 hasta kapasitesi, personel moralini korur.",
      hireCost: 6000,
      dailySalary: 320,
      capacityBonus: 8,
      revBonus: 0,
      moraleEffect: 0.4
    },
    {
      id: "support",
      name: "Destek & Temizlik Personeli",
      desc: "Hijyen, memnuniyet ve genel iş akışını hızlandırır.",
      hireCost: 3500,
      dailySalary: 180,
      capacityBonus: 3,
      revBonus: 0,
      moraleEffect: 0.3
    }
  ],

  // YENİ: Bakanlık / Başhekimlik Görevleri (KPI)
  missions: [
    {
      id: "m_poly2",
      title: "Poliklinik Genişlemesi",
      desc: "Poliklinik Odalarını Seviye 2 yap.",
      check: (s) => (s.departments.polyclinic || 1) >= 2,
      rewardRevolving: 15000,
      rewardMerit: 25
    },
    {
      id: "m_staff5",
      title: "İlk Çekirdek Kadro",
      desc: "Toplam en az 2 Uzman Doktor ve 3 Hemşireye ulaş.",
      check: (s) => (s.staff.doctor || 1) >= 2 && (s.staff.nurse || 2) >= 3,
      rewardRevolving: 20000,
      rewardMerit: 35
    },
    {
      id: "m_cash75",
      title: "Güçlü Döner Sermaye",
      desc: "Döner Sermaye kasasında 75.000 ₺ biriktir.",
      check: (s) => s.revolvingFund >= 75000,
      rewardRevolving: 12000,
      rewardMerit: 40
    },
    {
      id: "m_rep70",
      title: "Bölgenin Güvenilen Hastanesi",
      desc: "İtibar puanını 70 veya üzerine çıkar.",
      check: (s) => s.reputation >= 70,
      rewardRevolving: 35000,
      rewardMerit: 60
    },
    {
      id: "m_tier1",
      title: "İlçe Hastanesi Statüsü",
      desc: "Hastaneni İlçe Devlet Hastanesi sınıfına yükselt.",
      check: (s) => s.tier >= 1,
      rewardRevolving: 50000,
      rewardMerit: 80
    }
  ],

  creditRatings: [
    { grade: "C", label: "Yüksek Riskli", minScore: 0, maxLoan: 50000, interestRate: 0.28 },
    { grade: "B", label: "Orta Seviye", minScore: 40, maxLoan: 150000, interestRate: 0.20 },
    { grade: "A", label: "Güvenilir", minScore: 70, maxLoan: 400000, interestRate: 0.14 },
    { grade: "AAA", label: "Üstün Finansal Güç", minScore: 90, maxLoan: 1000000, interestRate: 0.09 }
  ],

  grants: [
    {
      id: "ai_triage",
      title: "Yerli Yapay Zeka Triyaj Sistemi",
      source: "Sağlık Bakanlığı",
      minTier: 1,
      requiredMerit: 80,
      requiredReputation: 55,
      totalCost: 120000,
      subsidyRatio: 0.60,
      effects: { revenueMultiplier: 1.08, satisfaction: 6 },
      description: "Acil ve poliklinik bekleme sürelerini kısaltır, günlük hasta kapasitesini artırır."
    },
    {
      id: "cancer_center",
      title: "Bölgesel Kanser Tanı Merkezi",
      source: "Sağlık Bakanlığı",
      minTier: 2,
      requiredMerit: 220,
      requiredReputation: 70,
      totalCost: 350000,
      subsidyRatio: 0.65,
      effects: { revenueMultiplier: 1.18, reputation: 10, meritBonus: 50 },
      description: "Yüksek DÜS/DÜM getirili onkoloji tanı işlemlerini açar."
    },
    {
      id: "robotic_surgery",
      title: "Robotik Cerrahi ve Hibrit Ameliyathane",
      source: "Cumhurbaşkanlığı Özel Ödeneği",
      minTier: 3,
      requiredMerit: 500,
      requiredReputation: 82,
      totalCost: 850000,
      subsidyRatio: 0.70,
      effects: { revenueMultiplier: 1.30, reputation: 15, satisfaction: 10, meritBonus: 120 },
      description: "Sağlık turizmi hastalarını çeker ve ameliyathane gelirlerini maksimuma çıkarır."
    },
    {
      id: "green_hospital",
      title: "Sıfır Atık & Güneş Enerjili Hastane",
      source: "Çevre & Sağlık Ortak Fonu",
      minTier: 1,
      requiredMerit: 60,
      requiredReputation: 50,
      totalCost: 90000,
      subsidyRatio: 0.50,
      effects: { costMultiplier: 0.88, reputation: 5 },
      description: "Enerji ve atık yönetimi maliyetlerini kalıcı olarak düşürür."
    }
  ],

  policies: [
    {
      category: "Yönetim Modeli",
      id: "management_model",
      options: [
        {
          id: "autonomous",
          name: "Özerk İşletme / KÖİ",
          summary: "Döner sermaye kârı +%15, günlük liyakat +2; sabit gider +%10.",
          modifiers: { revenueMultiplier: 1.15, costMultiplier: 1.10, meritPerDay: 2 }
        },
        {
          id: "centralized",
          name: "Merkezi Kontrol & Tam Kadro",
          summary: "Sabit gider -%8, moral +5; büyüme biraz yavaşlar.",
          modifiers: { revenueMultiplier: 0.96, costMultiplier: 0.92, moraleBonus: 5 }
        }
      ]
    },
    {
      category: "Hizmet Fiyatlandırma",
      id: "pricing_model",
      options: [
        {
          id: "medical_tourism",
          name: "Sağlık Turizmi & VIP Kat",
          summary: "Birim hasta geliri +%25; yerli memnuniyeti -5.",
          modifiers: { revenueMultiplier: 1.25, satisfactionDelta: -5, reputationDelta: 2 }
        },
        {
          id: "sgk_access",
          name: "Geniş Erişim & SGK Odaklılık",
          summary: "Hasta sayısı +%20, itibar +8; birim kâr marjı -%8.",
          modifiers: { patientMultiplier: 1.20, revenueMultiplier: 0.92, reputationDelta: 8 }
        }
      ]
    },
    {
      category: "Çalışma Düzeni",
      id: "shift_model",
      options: [
        {
          id: "performance_shift",
          name: "Esnek & Performansa Dayalı Vardiya",
          summary: "İşlem hacmi +%15; günlük moral -1.",
          modifiers: { patientMultiplier: 1.15, dailyMoraleDelta: -1 }
        },
        {
          id: "protective_shift",
          name: "Koruyucu Mesai & Sabit Ekip",
          summary: "Günlük moral +1; pik saatlerde gelir -%5.",
          modifiers: { revenueMultiplier: 0.95, dailyMoraleDelta: 1 }
        }
      ]
    },
    {
      category: "Teknoloji & Veri",
      id: "tech_model",
      options: [
        {
          id: "full_digital",
          name: "Tam Dijitalleşme (Kağıtsız Hastane)",
          summary: "İlk yatırım 40.000 ₺. Sabit gider -%15, memnuniyet +6.",
          cost: 40000,
          modifiers: { costMultiplier: 0.85, satisfactionDelta: 6 }
        },
        {
          id: "gradual_classic",
          name: "Klasik Kademeli Geçiş",
          summary: "Ücretsiz. Evrak gideri +%5.",
          cost: 0,
          modifiers: { costMultiplier: 1.05 }
        }
      ]
    }
  ],

  crisisCards: [
    {
      id: "mr_breakdown",
      category: "Operasyonel",
      title: "MR Cihazı Ana Kart Arızası",
      text: "Radyoloji servisindeki tek MR cihazı yoğun kullanım sonrası devre dışı kaldı. Tamir ekibi parça için 3 gün süre veriyor.",
      choices: [
        { label: "Acil İthal Parça + Kurye (-45.000 ₺)", effect: { revolving: -45000, satisfaction: 2, reputation: 2 }, result: "Arıza 1 günde çözüldü, randevular aksamadı." },
        { label: "Dış Kurumdan Hizmet Alımı (-8.000 ₺)", effect: { revolving: -8000, satisfaction: -3 }, result: "Hastalar anlaşmalı merkeze yönlendirildi, kâr marjı düştü." },
        { label: "Randevuları 3 Gün Ertele (Ücretsiz)", effect: { satisfaction: -12, reputation: -5 }, result: "Ücret ödemedin ama hasta şikayetleri ve itibar kaybı arttı." }
      ]
    },
    {
      id: "generator_fault",
      category: "Altyapı",
      title: "Ameliyathane Jeneratör Arızası",
      text: "Şehir şebekesinde planlı olmayan kesinti yaşandı, yedek jeneratörlerden biri devreye girmedi.",
      choices: [
        { label: "Mobil Jeneratör Kirala (-25.000 ₺)", effect: { revolving: -25000, reputation: 3, merit: 10 }, result: "Operasyonlar kesintisiz sürdü." },
        { label: "Acil Dışı Ameliyatları Durdur (Ücretsiz)", effect: { revolving: -12000, satisfaction: -10, reputation: -4 }, result: "Günlük ameliyat geliri düştü." }
      ]
    },
    {
      id: "hbys_crash",
      category: "Teknoloji",
      title: "HBYS & Laboratuvar Çökmesi",
      text: "Hastane Bilgi Yönetim Sistemi'ne bağlı laboratuvar modülü çöktü.",
      choices: [
        { label: "Acil Yazılım Desteği (-18.000 ₺)", effect: { revolving: -18000, morale: -2 }, result: "Sistem 4 saat içinde ayağa kaldırıldı." },
        { label: "Manuel Süreç ve Mesai (Ücretsiz)", effect: { morale: -15, satisfaction: -8 }, result: "İşlem hızı yarı yarıya düştü, personel yıprandı." }
      ]
    },
    {
      id: "supply_shortage",
      category: "Tedarik",
      title: "Tıbbi Sarf Malzeme Kıtlığı",
      text: "Eldiven ve enjektör stokları kritik seviyede.",
      choices: [
        { label: "Spot Piyasadan Al (-30.000 ₺)", effect: { revolving: -30000, reputation: 1 }, result: "Kalite ve hijyen korundu." },
        { label: "Sıkı Kota Uygula (Ücretsiz)", effect: { morale: -10, satisfaction: -5 }, result: "Stok idare etti ama gerginlik yarattı." }
      ]
    },
    {
      id: "nurse_resign",
      category: "İnsan Kaynakları",
      title: "Hemşirelerde Toplu İstifa Tehdidi",
      text: "Yoğun nöbetler nedeniyle 6 kıdemli hemşire istifa etmek üzere.",
      choices: [
        { label: "Nöbet Ücretlerine %25 Zam (-35.000 ₺)", effect: { revolving: -35000, morale: 18 }, result: "İstifalar iptal edildi." },
        { label: "Esnek Vardiya Sözü Ver", effect: { morale: 5, satisfaction: -4 }, result: "2 hemşire yine de ayrıldı." },
        { label: "Yeni İlan Aç (-15.000 ₺)", effect: { revolving: -15000, morale: -15, reputation: -4 }, result: "Yeni ekibin adaptasyonu aksamalara yol açtı." }
      ]
    },
    {
      id: "flu_wave",
      category: "Yoğunluk",
      title: "Mevsimsel Grip Salgını Dalgası",
      text: "Acil ve göğüs hastalıkları polikliniğine gelen hasta sayısı %70 arttı.",
      choices: [
        { label: "Ek Çadır & Döner Vardiya (-28.000 ₺)", effect: { revolving: 27000, morale: -8, satisfaction: 4, merit: 15 }, result: "Yoğun hasta girişi sayesinde net kâr edildi." },
        { label: "Hafif Vakaları Geri Çevir", effect: { satisfaction: -12, reputation: -6 }, result: "Kapasite korundu ancak memnuniyet sert düştü." }
      ]
    },
    {
      id: "ministry_audit",
      category: "Denetim",
      title: "Sağlık Bakanlığı Habersiz Denetimi",
      text: "Müfettişler atık yönetimi ve sterilizasyon kayıtlarını inceliyor.",
      choices: [
        { label: "Ceza Öde (-22.000 ₺)", effect: { revolving: -22000, reputation: -3 }, result: "Düzeltici faaliyet planı teslim edildi." },
        { label: "İdari Ekibi Seferber Et (-10.000 ₺)", effect: { revolving: -10000, morale: -10, merit: 5 }, result: "Büyük ceza önlendi." }
      ]
    },
    {
      id: "viral_video",
      category: "İtibar",
      title: "Sosyal Medyada Viral Olan Video",
      text: "Bekleme salonundaki kuyruk videosu 100 bin izlenmeyi geçti.",
      choices: [
        { label: "Şeffaf Özür & PR (-18.000 ₺)", effect: { revolving: -18000, reputation: -2, satisfaction: 3 }, result: "Kriz şeffaflıkla yumuşatıldı." },
        { label: "Sessiz Kal", effect: { reputation: -12 }, result: "İtibar ciddi zarar gördü." }
      ]
    }
  ]
};
