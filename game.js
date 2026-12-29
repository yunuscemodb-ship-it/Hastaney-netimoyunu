// game.js - Hastane Yönetimi Oyunu Motoru

const SAVE_KEY = "hastane_yonetimi_save_v1";

const defaultState = () => ({
  day: 1,
  tier: 0,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 25000,
  debt: 0,
  creditScore: 20, // 0-100 arası (C -> B -> A -> AAA)
  satisfaction: 75,
  morale: 80,
  reputation: 50,
  merit: 0,
  investRatio: 60, // %60 yatırım / %40 teşvik
  selectedPolicies: {}, // { management_model: "autonomous", ... }
  claimedGrants: [], // ["ai_triage", ...]
  logs: ["Başhekimlik görevine başladın. İyi şanslar!"],
  activeCrisis: null
});

let state = loadState();

// --- YARDIMCI FONKSİYONLAR ---

function formatMoney(num) {
  return Math.round(num).toLocaleString("tr-TR") + " ₺";
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch (e) {
    return defaultState();
  }
}

function addLog(message) {
  state.logs.unshift(`Gün ${state.day}: ${message}`);
  if (state.logs.length > 25) state.logs.pop();
}

function getCurrentTier() {
  return GAME_DATA.tiers[state.tier];
}

function getCreditRating() {
  let current = GAME_DATA.creditRatings[0];
  for (const r of GAME_DATA.creditRatings) {
    if (state.creditScore >= r.minScore) current = r;
  }
  return current;
}

// Politika ve hibe çarpanlarını hesapla
function getModifiers() {
  let revMult = 1;
  let costMult = 1;
  let patMult = 1;
  let dailyMorale = 0;
  let meritPerDay = 1;

  // Seçili politikalar
  for (const cat of GAME_DATA.policies) {
    const optId = state.selectedPolicies[cat.id];
    if (!optId) continue;
    const opt = cat.options.find(o => o.id === optId);
    if (!opt || !opt.modifiers) continue;
    if (opt.modifiers.revenueMultiplier) revMult *= opt.modifiers.revenueMultiplier;
    if (opt.modifiers.costMultiplier) costMult *= opt.modifiers.costMultiplier;
    if (opt.modifiers.patientMultiplier) patMult *= opt.modifiers.patientMultiplier;
    if (opt.modifiers.dailyMoraleDelta) dailyMorale += opt.modifiers.dailyMoraleDelta;
    if (opt.modifiers.meritPerDay) meritPerDay += opt.modifiers.meritPerDay;
  }

  // Alınan CB / Bakanlık hibeleri
  for (const gid of state.claimedGrants) {
    const g = GAME_DATA.grants.find(x => x.id === gid);
    if (!g || !g.effects) continue;
    if (g.effects.revenueMultiplier) revMult *= g.effects.revenueMultiplier;
    if (g.effects.costMultiplier) costMult *= g.effects.costMultiplier;
  }

  return { revMult, costMult, patMult, dailyMorale, meritPerDay };
}

// --- ARAYÜZ GÜNCELLEME (RENDER) ---

function render() {
  const tier = getCurrentTier();
  const rating = getCreditRating();

  // Üst başlık
  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("day-display").textContent = state.day;

  // 4 Ana gösterge
  document.getElementById("stat-general-budget").textContent = formatMoney(state.generalBudget);
  const generalPct = clamp((state.generalBudget / tier.baseGeneralBudget) * 100, 0, 100);
  document.getElementById("bar-general").style.width = generalPct + "%";

  document.getElementById("stat-revolving").textContent = formatMoney(state.revolvingFund);
  document.getElementById("stat-credit-grade").textContent = `Kredi Notu: ${rating.grade} (${rating.label})`;

  document.getElementById("stat-satisfaction").textContent = `%${Math.round(state.satisfaction)}`;
  document.getElementById("bar-satisfaction").style.width = `${clamp(state.satisfaction, 0, 100)}%`;

  document.getElementById("stat-morale").textContent = `%${Math.round(state.morale)}`;
  document.getElementById("bar-morale").style.width = `${clamp(state.morale, 0, 100)}%`;

  // Mini bar
  document.getElementById("stat-reputation").textContent = Math.round(state.reputation);
  document.getElementById("stat-merit").textContent = Math.round(state.merit);
  document.getElementById("stat-debt").textContent = formatMoney(state.debt);

  // Slider
  document.getElementById("revolving-slider").value = state.investRatio;
  document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
  document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;

  // Olay kaydı
  const logBox = document.getElementById("event-log");
  logBox.innerHTML = state.logs.map(msg => `<div class="log-item">${msg}</div>`).join("");

  renderTierUpgrade();
  renderBank();
  renderGrants();
  renderPolicies();
  renderGuide();
  renderCrisisModal();
}

function renderTierUpgrade() {
  const container = document.getElementById("tier-upgrade-container");
  const nextTier = GAME_DATA.tiers[state.tier + 1];
  if (!nextTier) {
    container.innerHTML = `<p class="muted">En üst seviyedesin: <strong>${getCurrentTier().name}</strong> 🏆</p>`;
    return;
  }

  const canUpgrade = state.reputation >= nextTier.minReputation && state.merit >= nextTier.minMerit;
  container.innerHTML = `
    <div class="item-card">
      <h3>Sonraki Sınıf: ${nextTier.name}</h3>
      <p>Gereksinim: İtibar ${nextTier.minReputation} (Mevcut: ${Math.round(state.reputation)}) • Liyakat ${nextTier.minMerit} (Mevcut: ${Math.round(state.merit)})</p>
      <p style="margin-top:4px;">Açılanlar: ${nextTier.unlocks}</p>
      <button class="btn-secondary" style="width:100%; margin-top:10px;" ${canUpgrade ? "" : "disabled"} onclick="upgradeTier()">
        ${canUpgrade ? "Sınıf Atla!" : "Şartlar Henüz Sağlanmadı"}
      </button>
    </div>
  `;
}

function renderBank() {
  const rating = getCreditRating();
  const avail = Math.max(0, rating.maxLoan - state.debt);
  document.getElementById("bank-status").innerHTML = `
    <div class="item-card">
      <h3>Kredi Notu: ${rating.grade} — ${rating.label}</h3>
      <p>Skor: ${Math.round(state.creditScore)}/100 • Yıllık Faiz: %${Math.round(rating.interestRate * 100)}</p>
      <p>Kredi Limiti: ${formatMoney(rating.maxLoan)} • Kullanılabilir: <strong>${formatMoney(avail)}</strong></p>
    </div>
  `;
}

function renderGrants() {
  const list = document.getElementById("grants-list");
  list.innerHTML = GAME_DATA.grants.map(g => {
    const owned = state.claimedGrants.includes(g.id);
    const playerCost = Math.round(g.totalCost * (1 - g.subsidyRatio));
    const eligible = !owned &&
      state.tier >= g.minTier &&
      state.merit >= g.requiredMerit &&
      state.reputation >= g.requiredReputation &&
      state.revolvingFund >= playerCost;

    return `
      <div class="item-card">
        <h3>${g.title}</h3>
        <p>${g.source} • Devlet Hibesi: <strong>%${Math.round(g.subsidyRatio * 100)}</strong></p>
        <p>${g.description}</p>
        <p style="margin-top:4px;">Senin Payın: <strong>${formatMoney(playerCost)}</strong> (Min Sınıf: ${GAME_DATA.tiers[g.minTier].name})</p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" ${eligible ? "" : "disabled"} onclick="claimGrant('${g.id}')">
          ${owned ? "Tamamlandı ✓" : (eligible ? "Başvur ve Kur" : "Şartlar / Bütçe Yetersiz")}
        </button>
      </div>
    `;
  }).join("");
}

function renderPolicies() {
  const list = document.getElementById("policies-list");
  list.innerHTML = GAME_DATA.policies.map(cat => {
    const selectedId = state.selectedPolicies[cat.id];
    const optionsHtml = cat.options.map(opt => {
      const isSelected = selectedId === opt.id;
      const costText = opt.cost ? ` (${formatMoney(opt.cost)})` : "";
      return `
        <button class="${isSelected ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}', '${opt.id}')">
          <strong>${opt.name}${costText} ${isSelected ? "✓" : ""}</strong><br/>
          <span style="font-size:0.75rem; opacity:0.85;">${opt.summary}</span>
        </button>
      `;
    }).join("");

    return `
      <div class="item-card">
        <h3>${cat.category}</h3>
        ${optionsHtml}
      </div>
    `;
  }).join("");
}

function renderGuide() {
  const list = document.getElementById("guide-list");
  list.innerHTML = GAME_DATA.guide.map(item => `
    <div class="item-card">
      <h3>${item.title}</h3>
      <p>${item.content}</p>
    </div>
  `).join("");
}

function renderCrisisModal() {
  const modal = document.getElementById("crisis-modal");
  if (!state.activeCrisis) {
    modal.classList.add("hidden");
    return;
  }
  modal.classList.remove("hidden");
  document.getElementById("crisis-category").textContent = state.activeCrisis.category;
  document.getElementById("crisis-title").textContent = state.activeCrisis.title;
  document.getElementById("crisis-text").textContent = state.activeCrisis.text;

  const choicesDiv = document.getElementById("crisis-choices");
  choicesDiv.innerHTML = state.activeCrisis.choices.map((c, idx) => `
    <button class="choice-btn" onclick="resolveCrisis(${idx})">${c.label}</button>
  `).join("");
}

// --- OYUN AKSİYONLARI ---

function nextDay() {
  if (state.activeCrisis) return;

  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();

  // Hasta sayısı & gelir hesabı
  const satFactor = 0.7 + (state.satisfaction / 100) * 0.6;
  const patients = Math.round(tier.dailyPatientsBase * satFactor * mods.patMult);
  const grossRevenue = patients * tier.baseRevenuePerPatient * mods.revMult;
  const fixedCost = tier.dailyFixedCost * mods.costMult;

  // Genel Bütçe maaş/sabit giderleri öder, yetmezse Döner Sermayeden keser
  if (state.generalBudget >= fixedCost) {
    state.generalBudget -= fixedCost;
  } else {
    const diff = fixedCost - state.generalBudget;
    state.generalBudget = 0;
    state.revolvingFund -= diff;
  }

  // Döner sermaye paylaşımı: Yatırım / Personel Teşvik
  const bonusRatio = (100 - state.investRatio) / 100;
  const investShare = grossRevenue * (state.investRatio / 100);
  const bonusShare = grossRevenue * bonusRatio;

  state.revolvingFund += investShare;

  // Personel morali teşvik oranına göre değişir
  let moraleChange = mods.dailyMorale;
  if (bonusRatio >= 0.40) moraleChange += 1;
  else if (bonusRatio < 0.25) moraleChange -= 2;

  // Günlük borç faizi
  if (state.debt > 0) {
    const dailyInterest = (state.debt * rating.interestRate) / 365;
    state.revolvingFund -= dailyInterest;
  }

  // İtibar, memnuniyet, liyakat
  state.morale = clamp(state.morale + moraleChange, 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 60 ? 0.5 : -1), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 70 ? 0.5 : -0.5), 0, 100);
  state.merit += mods.meritPerDay;

  // Kredi notu güncelleme
  if (state.revolvingFund > 0 && state.debt === 0) {
    state.creditScore = clamp(state.creditScore + 0.8, 0, 100);
  } else if (state.revolvingFund < 0) {
    state.creditScore = clamp(state.creditScore - 2, 0, 100);
  }

  state.day += 1;

  // 30 günde bir Genel Bütçe yenilenir (eski para yanar)
  if (state.day % 30 === 1) {
    state.generalBudget = tier.baseGeneralBudget;
    addLog(`Yeni dönem başladı! Bakanlık Genel Bütçesi yenilendi: ${formatMoney(tier.baseGeneralBudget)}`);
  }

  addLog(`${patients} hasta bakıldı. Yatırım payı: +${formatMoney(investShare)}, Teşvik: ${formatMoney(bonusShare)}.`);

  // %28 ihtimalle rastgele kriz kartı
  if (Math.random() < 0.28) {
    const idx = Math.floor(Math.random() * GAME_DATA.crisisCards.length);
    state.activeCrisis = GAME_DATA.crisisCards[idx];
  }

  saveState();
  render();
}

window.resolveCrisis = function(choiceIndex) {
  const crisis = state.activeCrisis;
  if (!crisis) return;
  const choice = crisis.choices[choiceIndex];
  const ef = choice.effect || {};

  if (ef.revolving) state.revolvingFund += ef.revolving;
  if (ef.satisfaction) state.satisfaction = clamp(state.satisfaction + ef.satisfaction, 0, 100);
  if (ef.morale) state.morale = clamp(state.morale + ef.morale, 0, 100);
  if (ef.reputation) state.reputation = clamp(state.reputation + ef.reputation, 0, 100);
  if (ef.merit) state.merit += ef.merit;

  addLog(`[KRİZ: ${crisis.title}] ${choice.result}`);
  state.activeCrisis = null;
  saveState();
  render();
};

window.upgradeTier = function() {
  const nextTier = GAME_DATA.tiers[state.tier + 1];
  if (!nextTier) return;
  if (state.reputation < nextTier.minReputation || state.merit < nextTier.minMerit) return;

  state.tier += 1;
  state.generalBudget = nextTier.baseGeneralBudget;
  addLog(`TEBRİKLER! Hastane yeni sınıfa yükseldi: ${nextTier.name}`);
  saveState();
  render();
};

window.claimGrant = function(grantId) {
  const g = GAME_DATA.grants.find(x => x.id === grantId);
  if (!g || state.claimedGrants.includes(grantId)) return;
  const playerCost = Math.round(g.totalCost * (1 - g.subsidyRatio));
  if (state.revolvingFund < playerCost) return;

  state.revolvingFund -= playerCost;
  state.claimedGrants.push(grantId);
  if (g.effects.satisfaction) state.satisfaction = clamp(state.satisfaction + g.effects.satisfaction, 0, 100);
  if (g.effects.reputation) state.reputation = clamp(state.reputation + g.effects.reputation, 0, 100);
  if (g.effects.meritBonus) state.merit += g.effects.meritBonus;

  addLog(`Hibe onaylandı ve kuruldu: ${g.title}`);
  saveState();
  render();
};

window.selectPolicy = function(catId, optId) {
  const cat = GAME_DATA.policies.find(c => c.id === catId);
  const opt = cat.options.find(o => o.id === optId);
  if (!opt || state.selectedPolicies[catId] === optId) return;

  if (opt.cost && state.revolvingFund < opt.cost) {
    alert("Bu politika için yeterli Döner Sermaye yok!");
    return;
  }
  if (opt.cost) state.revolvingFund -= opt.cost;

  state.selectedPolicies[catId] = optId;
  if (opt.modifiers?.satisfactionDelta) state.satisfaction = clamp(state.satisfaction + opt.modifiers.satisfactionDelta, 0, 100);
  if (opt.modifiers?.reputationDelta) state.reputation = clamp(state.reputation + opt.modifiers.reputationDelta, 0, 100);
  if (opt.modifiers?.moraleBonus) state.morale = clamp(state.morale + opt.modifiers.moraleBonus, 0, 100);

  addLog(`Politika güncellendi: ${cat.category} → ${opt.name}`);
  saveState();
  render();
};

// --- OLAY DİNLEYİCİLERİ ---

document.addEventListener("DOMContentLoaded", () => {
  // Gün atlatma
  document.getElementById("btn-next-day").addEventListener("click", nextDay);

  // Sıfırlama
  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Tüm ilerleme sıfırlansın mı?")) {
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      render();
    }
  });

  // Döner sermaye slider
  document.getElementById("revolving-slider").addEventListener("input", (e) => {
    state.investRatio = Number(e.target.value);
    saveState();
    document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
    document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  });

  // Kredi çekme (Sabit 25.000 ₺ taksitler halinde)
  document.getElementById("btn-take-loan").addEventListener("click", () => {
    const rating = getCreditRating();
    const avail = rating.maxLoan - state.debt;
    const amount = Math.min(25000, avail);
    if (amount <= 0) {
      alert("Kredi limitin dolu!");
      return;
    }
    state.debt += amount;
    state.revolvingFund += amount;
    addLog(`Bankadan ${formatMoney(amount)} yatırım kredisi çekildi.`);
    saveState();
    render();
  });

  // Borç ödeme
  document.getElementById("btn-pay-loan").addEventListener("click", () => {
    if (state.debt <= 0) return;
    const amount = Math.min(25000, state.debt, state.revolvingFund);
    if (amount <= 0) {
      alert("Borç ödemek için yeterli Döner Sermaye yok!");
      return;
    }
    state.debt -= amount;
    state.revolvingFund -= amount;
    state.creditScore = clamp(state.creditScore + 2, 0, 100);
    addLog(`Bankaya ${formatMoney(amount)} borç ödendi.`);
    saveState();
    render();
  });

  // Sekme geçişleri
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });

  render();
});
