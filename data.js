// data.js - Hastane Yönetimi Oyunu Veri Mimarisi

const GAME_DATA = {
  // 1. HASTANE SINIFLARI VE SEVİYE ATLAMA (PROGRESSION)
  tiers: [
    {
      id: 0,
      name: "Semt Kliniği / ASM",
      minReputation: 0,
      minMerit: 0,
      dailyPatientsBase: 35,
      baseGeneralBudget: 120000, // Dönemlik (30 gün)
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

  // 2. BANKA VE KREDİ NOTU SEVİYELERİ
  creditRatings: [
    {
      grade: "C",
      label: "Yüksek Riskli",
      minScore: 0,
      maxLoan: 50000,
      interestRate: 0.28, // %28
      depositRate: 0.08
    },
    {
      grade: "B",
      label: "Orta Seviye",
      minScore: 40,
      maxLoan: 150000,
      interestRate: 0.20,
      depositRate: 0.12
    },
    {
      grade: "A",
      label: "Güvenilir",
      minScore: 70,
      maxLoan: 400000,
      interestRate: 0.14,
      depositRate: 0.16
    },
    {
      grade: "AAA",
      label: "Üstün Finansal Güç",
      minScore: 90,
      maxLoan: 1000000,
      interestRate: 0.09,
      depositRate: 0.20
    }
  ],

  // 3. CB / BAKANLIK EKSTRA YATIRIM VE HİBE PROGRAMLARI
  grants: [
    {
      id: "ai_triage",
      title: "Yerli Yapay Zeka Triyaj Sistemi",
      source: "Sağlık Bakanlığı",
      minTier: 1,
      requiredMerit: 80,
      requiredReputation: 55,
      totalCost: 120000,
      subsidyRatio: 0.60, // Devlet %60 karşılar
      effects: {
        revenueMultiplier: 1.08,
        satisfaction: 6,
        capacityBonus: 15
      },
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
      effects: {
        revenueMultiplier: 1.18,
        reputation: 10,
        meritBonus: 50
      },
      description: "Yüksek DÜS/DÜM getirili onkoloji tanı işlemlerini açar ve hastane itibarını sıçratır."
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
      effects: {
        revenueMultiplier: 1.30,
        reputation: 15,
        satisfaction: 10,
        meritBonus: 120
      },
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
      effects: {
        costMultiplier: 0.88, // Günlük sabit gider %12 azalır
        reputation: 5
      },
      description: "Enerji ve atık yönetimi maliyetlerini kalıcı olarak düşürür."
    }
  ],

  // 4. SAĞLIK POLİTİKALARI AĞACI
  policies: [
    {
      category: "Yönetim Modeli",
      id: "management_model",
      options: [
        {
          id: "autonomous",
          name: "Özerk İşletme / KÖİ",
          summary: "Döner sermaye kârı +%15, hizmet alımı ucuzlar; sabit gider +%10.",
          modifiers: { revenueMultiplier: 1.15, costMultiplier: 1.10, meritPerDay: 2 }
        },
        {
          id: "centralized",
          name: "Merkezi Kontrol & Tam Kadro",
          summary: "Sabit gider -%8, krizlerde bakanlık desteği kolaylaşır; büyüme yavaşlar.",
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
          summary: "Birim hasta geliri +%25; yerli memnuniyeti hafif düşer (-5).",
          modifiers: { revenueMultiplier: 1.25, satisfactionDelta: -5, reputationDelta: 2 }
        },
        {
          id: "sgk_access",
          name: "Geniş Erişim & SGK Odaklılık",
          summary: "Hasta sayısı +%20, itibar +8; birim kâr marjı daralır (-%8).",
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
          summary: "İşlem hacmi +%15; personel yorgunluğu artar (günlük moral -1).",
          modifiers: { patientMultiplier: 1.15, dailyMoraleDelta: -1 }
        },
        {
          id: "protective_shift",
          name: "Koruyucu Mesai & Sabit Ekip",
          summary: "Günlük moral +1, hata riski azalır; pik saatlerde gelir -%5.",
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
          summary: "İlk yatırım 40.000 ₺. Sarf israfı ve sabit gider -%15, memnuniyet +6.",
          cost: 40000,
          modifiers: { costMultiplier: 0.85, satisfactionDelta: 6 }
        },
        {
          id: "gradual_classic",
          name: "Klasik Kademeli Geçiş",
          summary: "Ücretsiz. Siber saldırı riski düşük, evrak gideri +%5.",
          cost: 0,
          modifiers: { costMultiplier: 1.05 }
        }
      ]
    }
  ],

  // 5. 15 GERÇEKÇİ HASTANE YÖNETİMİ KRİZ KARTI
  crisisCards: [
    {
      id: "mr_breakdown",
      category: "Operasyonel",
      title: "MR Cihazı Ana Kart Arızası",
      text: "Radyoloji servisindeki tek MR cihazı yoğun kullanım sonrası devre dışı kaldı. Tamir ekibi parça için 3 gün süre veriyor.",
      choices: [
        {
          label: "Acil İthal Parça + Kurye (-45.000 ₺)",
          effect: { revolving: -45000, satisfaction: 2, reputation: 2 },
          result: "Arıza 1 günde çözüldü, randevular aksamadı."
        },
        {
          label: "Dış Kurumdan Hizmet Alımı (-8.000 ₺)",
          effect: { revolving: -8000, satisfaction: -3 },
          result: "Hastalar anlaşmalı merkeze yönlendirildi, kâr marjı düştü."
        },
        {
          label: "Randevuları 3 Gün Ertele (Ücretsiz)",
          effect: { satisfaction: -12, reputation: -5 },
          result: "Ücret ödemedin ama hasta şikayetleri ve itibar kaybı arttı."
        }
      ]
    },
    {
      id: "generator_fault",
      category: "Altyapı",
      title: "Ameliyathane Jeneratör Arızası",
      text: "Şehir şebekesinde planlı olmayan kesinti yaşandı, yedek jeneratörlerden biri devreye girmedi. Acil vakalar risk altında.",
      choices: [
        {
          label: "Mobil Jeneratör Kirala (-25.000 ₺)",
          effect: { revolving: -25000, reputation: 3, merit: 10 },
          result: "Operasyonlar kesintisiz sürdü, kriz başarıyla yönetildi."
        },
        {
          label: "Acil Dışı Ameliyatları Durdur (Ücretsiz)",
          effect: { revolving: -12000, satisfaction: -10, reputation: -4 },
          result: "Sadece hayati vakalar alındı, günlük ameliyat geliri düştü."
        }
      ]
    },
    {
      id: "hbys_crash",
      category: "Teknoloji",
      title: "Laboratuvar Otomasyon ve HBYS Çökmesi",
      text: "Hastane Bilgi Yönetim Sistemi'ne bağlı laboratuvar modülü çöktü. Sonuçlar manuel girilmek zorunda.",
      choices: [
        {
          label: "Dışarıdan Acil Yazılım Desteği (-18.000 ₺)",
          effect: { revolving: -18000, morale: -2 },
          result: "Sistem 4 saat içinde ayağa kaldırıldı."
        },
        {
          label: "Manuel Süreç ve Fazla Mesai (Ücretsiz)",
          effect: { morale: -15, satisfaction: -8 },
          result: "İşlem hızı yarı yarıya düştü, personel oldukça yıprandı."
        }
      ]
    },
    {
      id: "supply_shortage",
      category: "Tedarik",
      title: "Tıbbi Sarf Malzeme Kıtlığı",
      text: "Tedarikçi firma lojistik krizi nedeniyle teslimatı 1 hafta geciktirdi. Eldiven ve enjektör stokları kritik seviyede.",
      choices: [
        {
          label: "Spot Piyasadan Yüksek Fiyata Al (-30.000 ₺)",
          effect: { revolving: -30000, reputation: 1 },
          result: "Kalite ve hijyen korundu ancak yüksek maliyet oluştu."
        },
        {
          label: "Sıkı Kota ve Rasyonlama Uygula (Ücretsiz)",
          effect: { morale: -10, satisfaction: -5 },
          result: "Stok idare etti ama personelde gerginlik yarattı."
        }
      ]
    },
    {
      id: "nurse_resign",
      category: "İnsan Kaynakları",
      title: "Acil Servis Hemşirelerinde Toplu İstifa Tehdidi",
      text: "Son dönemdeki yoğun nöbetler ve ücret erimesi nedeniyle 6 kıdemli hemşire yarın istifa dilekçesi vereceğini bildirdi.",
      choices: [
        {
          label: "Nöbet Ücretlerine %25 Zam Yap (-35.000 ₺)",
          effect: { revolving: -35000, morale: 18 },
          result: "İstifalar iptal edildi, ekip morali tavan yaptı."
        },
        {
          label: "Esnek Vardiya ve İzin Takası Sözü Ver",
          effect: { morale: 5, satisfaction: -4 },
          result: "Kısa vadeli maliyet yok ama 2 hemşire yine de ayrıldı."
        },
        {
          label: "Yeni İlan Aç ve İstifayı Kabul Et (-15.000 ₺)",
          effect: { revolving: -15000, morale: -15, reputation: -4 },
          result: "Yeni ekibin adaptasyonu hastanede aksamalara yol açtı."
        }
      ]
    },
    {
      id: "surgeon_transfer",
      category: "İnsan Kaynakları",
      title: "Kıdemli Cerraha Transfer Teklifi",
      text: "Hastanenin en yüksek gelir (DÜS) getiren ortopedi cerrahına rakip bir şehir hastanesinden yüksek teklif geldi.",
      choices: [
        {
          label: "Sözleşmeyi İyileştir ve Prim Ver (-25.000 ₺)",
          effect: { revolving: -25000, morale: 3, reputation: 4 },
          result: "Cerrahi gelir ve hastane prestiji korundu."
        },
        {
          label: "Veda Et, Kıdemsiz Uzman Al (+12.000 ₺)",
          effect: { revolving: 12000, reputation: -6, satisfaction: -5 },
          result: "Maaş tasarrufu sağlandı ama ameliyathane itibarı düştü."
        }
      ]
    },
    {
      id: "union_strike",
      category: "İnsan Kaynakları",
      title: "İş Bırakma / Yavaşlatma Eylemi",
      text: "Destek hizmetleri (temizlik ve hasta taşıma) personeli çalışma koşulları gerekçesiyle 1 günlük iş yavaşlatma kararı aldı.",
      choices: [
        {
          label: "Sendika ile Masaya Otur (-20.000 ₺)",
          effect: { revolving: -20000, morale: 12, reputation: 2 },
          result: "İş barışı hızlıca sağlandı."
        },
        {
          label: "Geçici Taşeron Ekip Çağır (-15.000 ₺)",
          effect: { revolving: -15000, morale: -20, reputation: -5 },
          result: "Hizmet aksamadı ama kadrolu personelde büyük tepki oluştu."
        }
      ]
    },
    {
      id: "flu_wave",
      category: "Yoğunluk",
      title: "Mevsimsel Grip Salgını Dalgası",
      text: "Bölgede vaka sayıları patladı. Acil ve göğüs hastalıkları polikliniğine gelen hasta sayısı 4 gün boyunca %70 arttı.",
      choices: [
        {
          label: "Ek Çadır/Alan ve Döner Vardiya (-28.000 ₺)",
          effect: { revolving: 27000, morale: -8, satisfaction: 4, merit: 15 },
          result: "Yüksek maliyet çıktı ama yoğun hasta girişi sayesinde net kâr edildi."
        },
        {
          label: "Hafif Vakaları Geri Çevir (Ücretsiz)",
          effect: { satisfaction: -12, reputation: -6 },
          result: "Kapasite korundu ancak hasta memnuniyeti sert düştü."
        }
      ]
    },
    {
      id: "monday_lock",
      category: "Yoğunluk",
      title: "Pazartesi Sabahı Poliklinik Kilitlenmesi",
      text: "Haftanın ilk günü randevusuz hastaların da yığılmasıyla bekleme salonunda izdiham ve tartışmalar çıktı.",
      choices: [
        {
          label: "Öğle Arası Esnetme + Ek Sekreter (-6.000 ₺)",
          effect: { revolving: -6000, morale: -5, satisfaction: 5 },
          result: "Bekleme süresi hızla eridi, salon sakinleşti."
        },
        {
          label: "Güvenlikle Sırayı Korut (Ücretsiz)",
          effect: { satisfaction: -10, reputation: -3 },
          result: "Olay büyümedi ama hastalar oldukça öfkeli."
        }
      ]
    },
    {
      id: "traffic_accident",
      category: "Acil Durum",
      title: "Zincirleme Trafik Kazası",
      text: "Aynı anda 14 travma vakası acile yönlendirildi. Yataklı servis ve ameliyathaneler doluluk sınırında.",
      choices: [
        {
          label: "Planlı Yatışları Ertele, Tüm Ekibi Seferber Et",
          effect: { revolving: -15000, reputation: 12, merit: 25, morale: -6 },
          result: "Hayatlar kurtarıldı, hastane bölgede kahraman ilan edildi."
        },
        {
          label: "6 Vakayı Çevre Hastanelere Sevk Et (-5.000 ₺)",
          effect: { revolving: -5000, reputation: 2 },
          result: "Kapasite korundu ve sevkler güvenli şekilde yapıldı."
        }
      ]
    },
    {
      id: "ministry_audit",
      category: "Denetim",
      title: "Sağlık Bakanlığı Habersiz Denetimi",
      text: "Müfettişler sabah erken saatte hastaneye girdi. Atık yönetimi ve bazı sterilizasyon kayıtlarında eksikler tespit edilmek üzere.",
      choices: [
        {
          label: "Eksikleri Kabul Et ve Ceza Öde (-22.000 ₺)",
          effect: { revolving: -22000, reputation: -3 },
          result: "Ceza ödendi, düzeltici faaliyet planı teslim edildi."
        },
        {
          label: "Tüm İdari Ekibi Seferber Et (-10.000 ₺)",
          effect: { revolving: -10000, morale: -10, merit: 5 },
          result: "Eksikler anlık olarak giderildi, büyük ceza önlendi."
        }
      ]
    },
    {
      id: "viral_video",
      category: "İtibar",
      title: "Sosyal Medyada Viral Olan Video",
      text: "Bir hasta yakını bekleme salonundaki uzun kuyruğu ve tartışmayı çekip paylaştı. Video 100 bin izlenmeyi geçti.",
      choices: [
        {
          label: "Şeffaf Özür ve PR Kampanyası (-18.000 ₺)",
          effect: { revolving: -18000, reputation: -2, satisfaction: 3 },
          result: "Kriz şeffaflıkla yumuşatıldı."
        },
        {
          label: "Resmi Basın Açıklamasıyla Savun (Ücretsiz)",
          effect: { reputation: -8, satisfaction: -4 },
          result: "Kamuoyu ikiye bölündü, itibar kısmen zedelendi."
        },
        {
          label: "Sessiz Kal (Ücretsiz)",
          effect: { reputation: -12 },
          result: "Olay kendi kendine soğudu ama iz bıraktı."
        }
      ]
    },
    {
      id: "sgk_cut",
      category: "Finans",
      title: "SGK Fatura Kesintisi (Örneklem Hatası)",
      text: "Geçen aya ait epikriz ve kodlama hataları nedeniyle SGK toplam hakedişin bir kısmına bloke koydu.",
      choices: [
        {
          label: "Tıbbi Kodlama Danışmanı Tut ve İtiraz Et (-12.000 ₺)",
          effect: { revolving: 8000, merit: 10 },
          result: "Blokenin büyük kısmı geri alındı, net kâr korundu."
        },
        {
          label: "Kesintiyi Kabullen ve Personeli Eğit (-25.000 ₺)",
          effect: { revolving: -25000, merit: 5 },
          result: "Anlık nakit kaybı yaşandı ama ekip hatalardan ders çıkardı."
        }
      ]
    },
    {
      id: "ransomware",
      category: "Güvenlik",
      title: "Siber Saldırı / Fidye Yazılımı Teşebbüsü",
      text: "Hasta verilerinin şifrelenmesiyle tehdit ediliyorsunuz. Sistemler yavaşladı.",
      choices: [
        {
          label: "Fidyeyi Reddet, Yedekten Dön (-35.000 ₺)",
          effect: { revolving: -35000, reputation: 5, merit: 15 },
          result: "Veriler kurtarıldı, kurumsal duruş takdir topladı."
        },
        {
          label: "Acil Siber Güvenlik Altyapısı Kur (-50.000 ₺)",
          effect: { revolving: -50000, reputation: 8, merit: 20 },
          result: "Veri kaybı yaşanmadı ve sistem zırh gibi güçlendirildi."
        }
      ]
    },
    {
      id: "insurance_cancel",
      category: "Finans",
      title: "Özel Sigorta Şirketi Fesih Tehdidi",
      text: "Özel sağlık sigortası firması birim maliyet yüksekliğini gerekçe göstererek sözleşmeyi yenilemeyeceğini bildirdi.",
      choices: [
        {
          label: "Toplu İşlemlerde %15 İndirim Yap",
          effect: { revolving: -10000, satisfaction: 4 },
          result: "Kâr marjı düştü ama hasta hacmi korundu."
        },
        {
          label: "Sağlık Turizmi / Nakit Hastaya Yönel (-25.000 ₺)",
          effect: { revolving: -25000, reputation: 6, merit: 15 },
          result: "İlk yatırım maliyetli oldu ama uzun vadeli prestij ve nakit akışı arttı."
        }
      ]
    }
  ],

  // 6. BAŞLANGIÇ REHBERİ (OYUN İÇİ REHBER SEKMESİ İÇİN)
  guide: [
    {
      title: "1. Dört Ana Gösterge",
      content: "Genel Bütçe maaş ve sabit giderleri öder (dönem sonunda sıfırlanır). Döner Sermaye ise muayene/ameliyatlardan kazandığın esnek paradır; yatırım ve personel teşvikleri buradan yapılır. Memnuniyet düşerse hasta azalır, Moral %40 altına düşerse istifalar başlar."
    },
    {
      title: "2. Döner Sermaye Dengesi (Altın Kural)",
      content: "Kazanılan döner sermayeyi tamamen cihaza yatırma. İdeal denge %60 Yatırım / %40 Personel Teşvik (Ek Ödeme) oranıdır. Mutlu personel daha verimli çalışır ve krizleri ucuz atlatmanı sağlar."
    },
    {
      title: "3. Kredi Notu ve Banka Yükselmesi",
      content: "Başlangıçta C notuyla başlarsın. Borçsuz ve kârlı geçirdiğin her dönem kredi notunu B, A ve AAA seviyesine taşır. Yüksek not, düşük faizli yatırım kredilerinin kapısını açar. Asla maaş ödemek için kredi çekme."
    },
    {
      title: "4. CB / Bakanlık Hibeleri ve Sınıf Atlama",
      content: "Her gün ve başarılı kriz/hedef tamamladıkça Liyakat Puanı kazanırsın. Yeterli İtibar ve Liyakat ile İlçe, Bölge ve Şehir Hastanesi sınıflarına yükselerek devletin %50-%70 arası hibe desteklerinden yararlanabilirsin."
    }
  ]
};
