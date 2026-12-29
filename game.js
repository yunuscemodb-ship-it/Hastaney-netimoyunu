// game.js - Hastane Yönetimi Oyunu Motoru (v3)

const SAVE_KEY = "hastane_yonetimi_save_v3";

const defaultState = () => ({
  day: 1,
  tier: 0,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 25000,
  debt: 0,
  creditScore: 20,
  satisfaction: 75,
  morale: 80,
  reputation: 50,
  merit: 0,
  stock: 100, // 0 - 100 arası tıbbi sarf stoğu
  stockPricePerUnit: 120, // %1 stok fiyatı
  investRatio: 60,
  departments: { polyclinic: 1, emergency: 1, lab: 1, surgery: 0, inpatient: 1 },
  staff: { doctor: 1, nurse: 2, support: 1 },
  claimedMissions: [],
  selectedPolicies: {},
  claimedGrants: [],
  logs: ["Başhekimlik görevine başladın. Stok fiyatlarını takip et ve 1. sıraya çık!"],
  activeCrisis: null
});

let state = loadState();

function formatMoney(num) { return Math.round(num).toLocaleString("tr-TR") + " ₺"; }
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
function saveState() { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      departments: { ...defaultState().departments, ...(parsed.departments || {}) },
      staff: { ...defaultState().staff, ...(parsed.staff || {}) },
      claimedMissions: parsed.claimedMissions || []
    };
  } catch (e) { return defaultState(); }
}

function addLog(msg) {
  state.logs.unshift(`Gün ${state.day}: ${msg}`);
  if (state.logs.length > 30) state.logs.pop();
}

function getCurrentTier() { return GAME_DATA.tiers[state.tier]; }
function getSeason() { return GAME_DATA.seasons[Math.floor(((state.day - 1) % 120) / 30)]; }
function getWeekDay() { return GAME_DATA.weekDays[(state.day - 1) % 7]; }

function getCreditRating() {
  let current = GAME_DATA.creditRatings[0];
  for (const r of GAME_DATA.creditRatings) if (state.creditScore >= r.minScore) current = r;
  return current;
}

function getPlayerScore() {
  return Math.round(state.reputation * 0.6 + state.satisfaction * 0.4 + state.tier * 8);
}

function getLeagueStandings() {
  const playerScore = getPlayerScore();
  const list = [
    { name: "Senin Hastanen", score: playerScore, isPlayer: true },
    ...GAME_DATA.rivals.map(r => ({
      name: r.name,
      score: Math.round(r.baseScore + state.tier * 6 + Math.sin(state.day / 5) * 3),
      isPlayer: false
    }))
  ];
  return list.sort((a, b) => b.score - a.score);
}

function getDeptCost(dept) {
  return Math.round(dept.baseCost * Math.pow(dept.costGrowth, state.departments[dept.id] || 0));
}

function getHospitalStats() {
  const tier = getCurrentTier();
  let deptCap = 0, deptRev = 0, deptCost = 0;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    deptCap += lvl * d.capacityPerLevel;
    deptRev += lvl * d.revPerLevel;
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
    totalCapacity: Math.min(tier.dailyPatientsBase + deptCap, 15 + staffCap),
    revPerPatient: tier.baseRevenuePerPatient + deptRev + staffRev,
    extraDailyCost: deptCost + staffCost,
    staffMorale
  };
}

function getModifiers() {
  let revMult = 1, costMult = 1, patMult = 1, dailyMorale = 0, meritPerDay = 1;
  for (const cat of GAME_DATA.policies) {
    const opt = cat.options.find(o => o.id === state.selectedPolicies[cat.id]);
    if (!opt || !opt.modifiers) continue;
    if (opt.modifiers.revenueMultiplier) revMult *= opt.modifiers.revenueMultiplier;
    if (opt.modifiers.costMultiplier) costMult *= opt.modifiers.costMultiplier;
    if (opt.modifiers.patientMultiplier) patMult *= opt.modifiers.patientMultiplier;
    if (opt.modifiers.dailyMoraleDelta) dailyMorale += opt.modifiers.dailyMoraleDelta;
    if (opt.modifiers.meritPerDay) meritPerDay += opt.modifiers.meritPerDay;
  }
  for (const gid of state.claimedGrants) {
    const g = GAME_DATA.grants.find(x => x.id === gid);
    if (!g || !g.effects) continue;
    if (g.effects.revenueMultiplier) revMult *= g.effects.revenueMultiplier;
    if (g.effects.costMultiplier) costMult *= g.effects.costMultiplier;
  }
  return { revMult, costMult, patMult, dailyMorale, meritPerDay };
}

function render() {
  const tier = getCurrentTier();
  const rating = getCreditRating();
  const season = getSeason();

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${season.name}`;
  document.getElementById("day-display").textContent = state.day;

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
  document.getElementById("stat-stock").textContent = Math.round(state.stock);
  document.getElementById("bar-stock").style.width = `${clamp(state.stock, 0, 100)}%`;
  document.getElementById("stat-debt").textContent = formatMoney(state.debt);

  const priceTag = state.stockPricePerUnit <= 95 ? "📉 İNDİRİMDE!" : (state.stockPricePerUnit >= 150 ? "📈 PAHALI" : "Normal");
  document.getElementById("stock-market-info").textContent = `Bugünkü birim fiyat: ${state.stockPricePerUnit} ₺ / %1 (${priceTag})`;

  document.getElementById("revolving-slider").value = state.investRatio;
  document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
  document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");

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

function renderRivals() {
  const list = getLeagueStandings();
  document.getElementById("rivals-list").innerHTML = list.map((r, i) => `
    <div class="item-card" style="${r.isPlayer ? "border-color: rgba(52,211,153,0.6); background: rgba(52,211,153,0.08);" : ""}">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>#${i + 1} ${r.name} ${r.isPlayer ? "⭐" : ""}</strong>
        <span class="text-blue">${r.score} Puan</span>
      </div>
    </div>
  `).join("");
}

function renderMissions() {
  const list = document.getElementById("missions-list");
  const html = GAME_DATA.missions.map(m => {
    if (state.claimedMissions.includes(m.id)) return "";
    const done = m.check(state);
    return `
      <div class="item-card">
        <h3>${m.title}</h3>
        <p>${m.desc} (Ödül: +${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p>
        <button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">
          ${done ? "Ödülü Topla!" : "Devam Ediyor..."}
        </button>
      </div>`;
  }).join("");
  list.innerHTML = html || `<p class="muted">Tüm başlangıç görevlerini tamamladın! 🏆</p>`;
}

function renderDepartments() {
  document.getElementById("departments-list").innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cost = getDeptCost(d);
    const canBuy = lvl < d.maxLevel && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc} • Bakım: ${formatMoney(d.dailyCostPerLevel)}/gün</p>
        <button class="btn-secondary" style="width:100%; margin-top:8px;" ${canBuy ? "" : "disabled"} onclick="upgradeDept('${d.id}')">
          ${lvl >= d.maxLevel ? "Maksimum Seviye" : `Yükselt (${formatMoney(cost)})`}
        </button>
      </div>`;
  }).join("");
}

function renderStaff() {
  document.getElementById("staff-list").innerHTML = GAME_DATA.staffTypes.map(s => {
    const count = state.staff[s.id] || 0;
    return `
      <div class="item-card">
        <h3>${s.name} <span class="text-emerald">(${count} Kişi)</span></h3>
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
      <h3>Sonraki Sınıf: ${next.name}</h3>
      <p>Gereksinim: İtibar ${next.minReputation} • Liyakat ${next.minMerit}</p>
      <button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">${ok ? "Sınıf Atla!" : "Şartlar Yetersiz"}</button>
    </div>`;
}

function renderBank() {
  const r = getCreditRating();
  document.getElementById("bank-status").innerHTML = `
    <div class="item-card">
      <h3>Kredi Notu: ${r.grade} — ${r.label}</h3>
      <p>Skor: ${Math.round(state.creditScore)}/100 • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p>
    </div>`;
}

function renderGrants() {
  document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => {
    const owned = state.claimedGrants.includes(g.id);
    const cost = Math.round(g.totalCost * (1 - g.subsidyRatio));
    const ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${g.title}</h3>
        <p>${g.source} (%${Math.round(g.subsidyRatio * 100)} hibe) • Senin Payın: <strong>${formatMoney(cost)}</strong></p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">
          ${owned ? "Tamamlandı ✓" : (ok ? "Başvur ve Kur" : "Şartlar / Bütçe Yetersiz")}
        </button>
      </div>`;
  }).join("");
}

function renderPolicies() {
  document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => {
    const opts = cat.options.map(opt => {
      const sel = state.selectedPolicies[cat.id] === opt.id;
      return `
        <button class="${sel ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')">
          <strong>${opt.name}${opt.cost ? ` (${formatMoney(opt.cost)})` : ""} ${sel ? "✓" : ""}</strong><br/>
          <span style="font-size:0.75rem; opacity:0.85;">${opt.summary}</span>
        </button>`;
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

// --- OYUN DÖNGÜSÜ ---

function nextDay() {
  if (state.activeCrisis) return false;
  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();
  const hStats = getHospitalStats();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirstInLeague = getLeagueStandings()[0].isPlayer;

  // Haftanın günü çarpanı
  let dayMult = 1.0;
  if (dayName === "Pazartesi") dayMult = 1.25;
  else if (dayName === "Cumartesi" || dayName === "Pazar") dayMult = 0.85;

  const satFactor = 0.7 + (state.satisfaction / 100) * 0.6;
  const patients = Math.round(hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirstInLeague ? 1.15 : 1));
  const grossRevenue = patients * hStats.revPerPatient * mods.revMult * season.revMult;
  const totalFixedCost = (tier.dailyFixedCost + hStats.extraDailyCost) * mods.costMult;

  if (state.generalBudget >= totalFixedCost) state.generalBudget -= totalFixedCost;
  else { state.revolvingFund -= (totalFixedCost - state.generalBudget); state.generalBudget = 0; }

  const investShare = grossRevenue * (state.investRatio / 100);
  state.revolvingFund += investShare;

  // Stok tüketimi
  const stockUsed = clamp(Math.round(patients * 0.14), 4, 18);
  state.stock = clamp(state.stock - stockUsed, 0, 100);
  if (state.stock <= 0) {
    state.satisfaction = clamp(state.satisfaction - 6, 0, 100);
    state.reputation = clamp(state.reputation - 3, 0, 100);
    addLog("DİKKAT: Tıbbi sarf stoğu bitti! Memnuniyet ve itibar düştü.");
  }

  // Yeni stok fiyatı dalgalanması (70 ₺ - 175 ₺ arası)
  state.stockPricePerUnit = Math.round(70 + Math.random() * 105);

  const bonusRatio = (100 - state.investRatio) / 100;
  let moraleChange = mods.dailyMorale + (hStats.staffMorale > 2 ? 0.5 : 0) + (bonusRatio >= 0.4 ? 1 : (bonusRatio < 0.25 ? -2 : 0));
  if (state.debt > 0) state.revolvingFund -= (state.debt * rating.interestRate) / 365;

  state.morale = clamp(state.morale + moraleChange, 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 60 ? 0.5 : -1), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 70 ? 0.5 : -0.5), 0, 100);
  state.merit += mods.meritPerDay;
  if (state.revolvingFund > 0 && state.debt === 0) state.creditScore = clamp(state.creditScore + 0.8, 0, 100);
  else if (state.revolvingFund < 0) state.creditScore = clamp(state.creditScore - 2, 0, 100);

  state.day += 1;
  if (state.day % 30 === 1) {
    state.generalBudget = tier.baseGeneralBudget;
    addLog(`Yeni dönem! Genel Bütçe yenilendi: ${formatMoney(tier.baseGeneralBudget)}`);
  }

  addLog(`${patients} hasta bakıldı (+${formatMoney(investShare)}), stok -%${stockUsed}.`);

  if (Math.random() < 0.24) {
    state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
    saveState();
    render();
    return false; // Hızlı ilerlemeyi durdur
  }

  saveState();
  render();
  return state.stock > 10;
}

window.buyStock = function(amount) {
  const needed = Math.min(amount, 100 - state.stock);
  if (needed <= 0) return;
  const cost = Math.round(needed * state.stockPricePerUnit);
  if (state.revolvingFund < cost) { alert("Yeterli Döner Sermaye yok!"); return; }
  state.revolvingFund -= cost;
  state.stock = clamp(state.stock + needed, 0, 100);
  addLog(`+${Math.round(needed)}% tıbbi sarf stoğu alındı (-${formatMoney(cost)}).`);
  saveState();
  render();
};

window.upgradeDept = function(id) {
  const d = GAME_DATA.departments.find(x => x.id === id);
  const lvl = state.departments[id] || 0;
  const cost = getDeptCost(d);
  if (lvl >= d.maxLevel || state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.departments[id] = lvl + 1;
  state.reputation = clamp(state.reputation + 1, 0, 100);
  addLog(`${d.name} Seviye ${lvl + 1} yapıldı!`);
  saveState(); render();
};

window.hireStaff = function(id) {
  const s = GAME_DATA.staffTypes.find(x => x.id === id);
  if (state.revolvingFund < s.hireCost) return;
  state.revolvingFund -= s.hireCost;
  state.staff[id] = (state.staff[id] || 0) + 1;
  state.morale = clamp(state.morale + 1, 0, 100);
  addLog(`Yeni ${s.name} işe alındı.`);
  saveState(); render();
};

window.fireStaff = function(id) {
  if ((state.staff[id] || 0) <= 0) return;
  state.staff[id] -= 1;
  state.morale = clamp(state.morale - 3, 0, 100);
  addLog(`1 personel ile yollar ayrıldı.`);
  saveState(); render();
};

window.claimMission = function(id) {
  const m = GAME_DATA.missions.find(x => x.id === id);
  if (!m || state.claimedMissions.includes(id) || !m.check(state)) return;
  state.claimedMissions.push(id);
  state.revolvingFund += m.rewardRevolving;
  state.merit += m.rewardMerit;
  addLog(`Görev tamamlandı: ${m.title} (+${formatMoney(m.rewardRevolving)})`);
  saveState(); render();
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
  saveState(); render();
};

window.upgradeTier = function() {
  const next = GAME_DATA.tiers[state.tier + 1];
  if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return;
  state.tier += 1;
  state.generalBudget = next.baseGeneralBudget;
  addLog(`TEBRİKLER! Yeni sınıf: ${next.name}`);
  saveState(); render();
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
  addLog(`Hibe onaylandı: ${g.title}`);
  saveState(); render();
};

window.selectPolicy = function(catId, optId) {
  const opt = GAME_DATA.policies.find(c => c.id === catId).options.find(o => o.id === optId);
  if (state.selectedPolicies[catId] === optId) return;
  if (opt.cost && state.revolvingFund < opt.cost) { alert("Yeterli Döner Sermaye yok!"); return; }
  if (opt.cost) state.revolvingFund -= opt.cost;
  state.selectedPolicies[catId] = optId;
  addLog(`Politika: ${opt.name}`);
  saveState(); render();
};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-next-day").addEventListener("click", nextDay);
  document.getElementById("btn-fast-5").addEventListener("click", () => {
    for (let i = 0; i < 5; i++) {
      if (!nextDay()) break; // Kriz veya kritik stokta otomatik durur
    }
  });
  document.getElementById("btn-buy-stock-25").addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max").addEventListener("click", () => buyStock(100));
  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Tüm ilerleme sıfırlansın mı?")) { localStorage.removeItem(SAVE_KEY); state = defaultState(); render(); }
  });
  document.getElementById("revolving-slider").addEventListener("input", (e) => {
    state.investRatio = Number(e.target.value);
    saveState();
    document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
    document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  });
  document.getElementById("btn-take-loan").addEventListener("click", () => {
    const amount = Math.min(25000, getCreditRating().maxLoan - state.debt);
    if (amount <= 0) { alert("Kredi limitin dolu!"); return; }
    state.debt += amount; state.revolvingFund += amount;
    addLog(`Bankadan ${formatMoney(amount)} kredi çekildi.`);
    saveState(); render();
  });
  document.getElementById("btn-pay-loan").addEventListener("click", () => {
    const amount = Math.min(25000, state.debt, state.revolvingFund);
    if (amount <= 0) return;
    state.debt -= amount; state.revolvingFund -= amount;
    state.creditScore = clamp(state.creditScore + 2, 0, 100);
    addLog(`Bankaya ${formatMoney(amount)} borç ödendi.`);
    saveState(); render();
  });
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
