// game.js - Hastane Yönetimi Oyunu Motoru (v2)

const SAVE_KEY = "hastane_yonetimi_save_v2";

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
  investRatio: 60,
  departments: { polyclinic: 1, emergency: 1, lab: 1, surgery: 0, inpatient: 1 },
  staff: { doctor: 1, nurse: 2, support: 1 },
  claimedMissions: [],
  selectedPolicies: {},
  claimedGrants: [],
  logs: ["Başhekimlik görevine başladın. Önce Kadro sekmesinden birimlerini ve ekibini büyüt!"],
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
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      departments: { ...defaultState().departments, ...(parsed.departments || {}) },
      staff: { ...defaultState().staff, ...(parsed.staff || {}) },
      claimedMissions: parsed.claimedMissions || []
    };
  } catch (e) {
    return defaultState();
  }
}

function addLog(message) {
  state.logs.unshift(`Gün ${state.day}: ${message}`);
  if (state.logs.length > 30) state.logs.pop();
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

function getDeptCost(dept) {
  const lvl = state.departments[dept.id] || 0;
  return Math.round(dept.baseCost * Math.pow(dept.costGrowth, lvl));
}

function getHospitalStats() {
  const tier = getCurrentTier();
  let deptCap = 0;
  let deptRevBonus = 0;
  let deptDailyCost = 0;

  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    deptCap += lvl * d.capacityPerLevel;
    deptRevBonus += lvl * d.revPerLevel;
    deptDailyCost += lvl * d.dailyCostPerLevel;
  }

  let staffCap = 0;
  let staffRevBonus = 0;
  let staffDailyCost = 0;
  let staffMoraleEffect = 0;

  for (const s of GAME_DATA.staffTypes) {
    const count = state.staff[s.id] || 0;
    staffCap += count * s.capacityBonus;
    staffRevBonus += count * s.revBonus;
    staffDailyCost += count * s.dailySalary;
    staffMoraleEffect += count * s.moraleEffect;
  }

  // Efektif kapasite, birim ve personel kapasitesinin dar boğazına göre belirlenir
  const totalCapacity = Math.min(tier.dailyPatientsBase + deptCap, 15 + staffCap);

  return {
    totalCapacity,
    deptCap: tier.dailyPatientsBase + deptCap,
    staffCap: 15 + staffCap,
    revPerPatient: tier.baseRevenuePerPatient + deptRevBonus + staffRevBonus,
    extraDailyCost: deptDailyCost + staffDailyCost,
    staffMoraleEffect
  };
}

function getModifiers() {
  let revMult = 1;
  let costMult = 1;
  let patMult = 1;
  let dailyMorale = 0;
  let meritPerDay = 1;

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
  const hStats = getHospitalStats();

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("day-display").textContent = state.day;

  document.getElementById("stat-general-budget").textContent = formatMoney(state.generalBudget);
  const generalPct = clamp((state.generalBudget / tier.baseGeneralBudget) * 100, 0, 100);
  document.getElementById("bar-general").style.width = generalPct + "%";

  document.getElementById("stat-revolving").textContent = formatMoney(state.revolvingFund);
  document.getElementById("stat-credit-grade").textContent = `Kredi Notu: ${rating.grade} (${rating.label})`;

  document.getElementById("stat-satisfaction").textContent = `%${Math.round(state.satisfaction)}`;
  document.getElementById("bar-satisfaction").style.width = `${clamp(state.satisfaction, 0, 100)}%`;

  document.getElementById("stat-morale").textContent = `%${Math.round(state.morale)}`;
  document.getElementById("bar-morale").style.width = `${clamp(state.morale, 0, 100)}%`;

  document.getElementById("stat-reputation").textContent = Math.round(state.reputation);
  document.getElementById("stat-merit").textContent = Math.round(state.merit);
  document.getElementById("stat-capacity").textContent = hStats.totalCapacity;
  document.getElementById("stat-debt").textContent = formatMoney(state.debt);

  document.getElementById("revolving-slider").value = state.investRatio;
  document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
  document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;

  const logBox = document.getElementById("event-log");
  logBox.innerHTML = state.logs.map(msg => `<div class="log-item">${msg}</div>`).join("");

  renderMissions();
  renderDepartments();
  renderStaff();
  renderTierUpgrade();
  renderBank();
  renderGrants();
  renderPolicies();
  renderCrisisModal();
}

function renderMissions() {
  const list = document.getElementById("missions-list");
  list.innerHTML = GAME_DATA.missions.map(m => {
    const claimed = state.claimedMissions.includes(m.id);
    const done = m.check(state);
    if (claimed) return "";
    return `
      <div class="item-card">
        <h3>${m.title}</h3>
        <p>${m.desc}</p>
        <p style="margin-top:4px;">Ödül: <strong>+${formatMoney(m.rewardRevolving)}</strong> • <strong>+${m.rewardMerit} Liyakat</strong></p>
        <button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:8px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">
          ${done ? "Ödülü Topla!" : "Devam Ediyor..."}
        </button>
      </div>
    `;
  }).join("") || `<p class="muted">Tüm başlangıç görevlerini tamamladın! 🏆</p>`;
}

function renderDepartments() {
  const list = document.getElementById("departments-list");
  list.innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cost = getDeptCost(d);
    const isMax = lvl >= d.maxLevel;
    const canBuy = !isMax && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc}</p>
        <p style="margin-top:4px;">Etki: +${d.capacityPerLevel} Kapasite${d.revPerLevel ? `, +${d.revPerLevel} ₺/hasta` : ""} • Bakım: ${formatMoney(d.dailyCostPerLevel)}/gün</p>
        <button class="btn-secondary" style="width:100%; margin-top:8px;" ${canBuy ? "" : "disabled"} onclick="upgradeDept('${d.id}')">
          ${isMax ? "Maksimum Seviye" : `Yükselt (${formatMoney(cost)})`}
        </button>
      </div>
    `;
  }).join("");
}

function renderStaff() {
  const list = document.getElementById("staff-list");
  list.innerHTML = GAME_DATA.staffTypes.map(s => {
    const count = state.staff[s.id] || 0;
    const canHire = state.revolvingFund >= s.hireCost;
    return `
      <div class="item-card">
        <h3>${s.name} <span class="text-emerald">(${count} Kişi)</span></h3>
        <p>${s.desc}</p>
        <p style="margin-top:4px;">İşe Alım: <strong>${formatMoney(s.hireCost)}</strong> • Maaş: ${formatMoney(s.dailySalary)}/gün</p>
        <div class="btn-row">
          <button class="btn-secondary" ${canHire ? "" : "disabled"} onclick="hireStaff('${s.id}')">İşe Al</button>
          <button class="btn-outline" ${count > 0 ? "" : "disabled"} onclick="fireStaff('${s.id}')">Çıkar (-1)</button>
        </div>
      </div>
    `;
  }).join("");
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
    const eligible = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= playerCost;
    return `
      <div class="item-card">
        <h3>${g.title}</h3>
        <p>${g.source} • Devlet Hibesi: <strong>%${Math.round(g.subsidyRatio * 100)}</strong></p>
        <p>${g.description}</p>
        <p style="margin-top:4px;">Senin Payın: <strong>${formatMoney(playerCost)}</strong></p>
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
    return `<div class="item-card"><h3>${cat.category}</h3>${optionsHtml}</div>`;
  }).join("");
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
  document.getElementById("crisis-choices").innerHTML = state.activeCrisis.choices
    .map((c, idx) => `<button class="choice-btn" onclick="resolveCrisis(${idx})">${c.label}</button>`)
    .join("");
}

// --- OYUN AKSİYONLARI ---

function nextDay() {
  if (state.activeCrisis) return;

  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();
  const hStats = getHospitalStats();

  const satFactor = 0.7 + (state.satisfaction / 100) * 0.6;
  const patients = Math.round(hStats.totalCapacity * satFactor * mods.patMult);
  const grossRevenue = patients * hStats.revPerPatient * mods.revMult;
  const totalFixedCost = (tier.dailyFixedCost + hStats.extraDailyCost) * mods.costMult;

  if (state.generalBudget >= totalFixedCost) {
    state.generalBudget -= totalFixedCost;
  } else {
    const diff = totalFixedCost - state.generalBudget;
    state.generalBudget = 0;
    state.revolvingFund -= diff;
  }

  const bonusRatio = (100 - state.investRatio) / 100;
  const investShare = grossRevenue * (state.investRatio / 100);
  state.revolvingFund += investShare;

  let moraleChange = mods.dailyMorale + (hStats.staffMoraleEffect > 2 ? 0.5 : 0);
  if (bonusRatio >= 0.40) moraleChange += 1;
  else if (bonusRatio < 0.25) moraleChange -= 2;

  if (state.debt > 0) {
    state.revolvingFund -= (state.debt * rating.interestRate) / 365;
  }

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

  addLog(`${patients} hasta bakıldı. Yatırım payı: +${formatMoney(investShare)}.`);

  if (Math.random() < 0.26) {
    const idx = Math.floor(Math.random() * GAME_DATA.crisisCards.length);
    state.activeCrisis = GAME_DATA.crisisCards[idx];
  }

  saveState();
  render();
}

window.upgradeDept = function(deptId) {
  const d = GAME_DATA.departments.find(x => x.id === deptId);
  if (!d) return;
  const lvl = state.departments[deptId] || 0;
  const cost = getDeptCost(d);
  if (lvl >= d.maxLevel || state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.departments[deptId] = lvl + 1;
  state.reputation = clamp(state.reputation + 1, 0, 100);
  addLog(`${d.name} Seviye ${lvl + 1} yapıldı!`);
  saveState();
  render();
};

window.hireStaff = function(staffId) {
  const s = GAME_DATA.staffTypes.find(x => x.id === staffId);
  if (!s || state.revolvingFund < s.hireCost) return;
  state.revolvingFund -= s.hireCost;
  state.staff[staffId] = (state.staff[staffId] || 0) + 1;
  state.morale = clamp(state.morale + 1, 0, 100);
  addLog(`Yeni ${s.name} işe alındı.`);
  saveState();
  render();
};

window.fireStaff = function(staffId) {
  const s = GAME_DATA.staffTypes.find(x => x.id === staffId);
  if (!s || (state.staff[staffId] || 0) <= 0) return;
  state.staff[staffId] -= 1;
  state.morale = clamp(state.morale - 3, 0, 100);
  addLog(`1 ${s.name} ile yollar ayrıldı.`);
  saveState();
  render();
};

window.claimMission = function(missionId) {
  const m = GAME_DATA.missions.find(x => x.id === missionId);
  if (!m || state.claimedMissions.includes(missionId) || !m.check(state)) return;
  state.claimedMissions.push(missionId);
  state.revolvingFund += m.rewardRevolving;
  state.merit += m.rewardMerit;
  addLog(`Görev tamamlandı: ${m.title} (+${formatMoney(m.rewardRevolving)})`);
  saveState();
  render();
};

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
  if (!nextTier || state.reputation < nextTier.minReputation || state.merit < nextTier.minMerit) return;
  state.tier += 1;
  state.generalBudget = nextTier.baseGeneralBudget;
  addLog(`TEBRİKLER! Yeni sınıf: ${nextTier.name}`);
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
  addLog(`Hibe onaylandı: ${g.title}`);
  saveState();
  render();
};

window.selectPolicy = function(catId, optId) {
  const cat = GAME_DATA.policies.find(c => c.id === catId);
  const opt = cat.options.find(o => o.id === optId);
  if (!opt || state.selectedPolicies[catId] === optId) return;
  if (opt.cost && state.revolvingFund < opt.cost) {
    alert("Yeterli Döner Sermaye yok!");
    return;
  }
  if (opt.cost) state.revolvingFund -= opt.cost;
  state.selectedPolicies[catId] = optId;
  if (opt.modifiers?.satisfactionDelta) state.satisfaction = clamp(state.satisfaction + opt.modifiers.satisfactionDelta, 0, 100);
  if (opt.modifiers?.reputationDelta) state.reputation = clamp(state.reputation + opt.modifiers.reputationDelta, 0, 100);
  if (opt.modifiers?.moraleBonus) state.morale = clamp(state.morale + opt.modifiers.moraleBonus, 0, 100);
  addLog(`Politika: ${cat.category} → ${opt.name}`);
  saveState();
  render();
};

// --- OLAY DİNLEYİCİLERİ ---

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-next-day").addEventListener("click", nextDay);

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Tüm ilerleme sıfırlansın mı?")) {
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      render();
    }
  });

  document.getElementById("revolving-slider").addEventListener("input", (e) => {
    state.investRatio = Number(e.target.value);
    saveState();
    document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
    document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  });

  document.getElementById("btn-take-loan").addEventListener("click", () => {
    const rating = getCreditRating();
    const amount = Math.min(25000, rating.maxLoan - state.debt);
    if (amount <= 0) {
      alert("Kredi limitin dolu!");
      return;
    }
    state.debt += amount;
    state.revolvingFund += amount;
    addLog(`Bankadan ${formatMoney(amount)} kredi çekildi.`);
    saveState();
    render();
  });

  document.getElementById("btn-pay-loan").addEventListener("click", () => {
    if (state.debt <= 0) return;
    const amount = Math.min(25000, state.debt, state.revolvingFund);
    if (amount <= 0) {
      alert("Yeterli Döner Sermaye yok!");
      return;
    }
    state.debt -= amount;
    state.revolvingFund -= amount;
    state.creditScore = clamp(state.creditScore + 2, 0, 100);
    addLog(`Bankaya ${formatMoney(amount)} borç ödendi.`);
    saveState();
    render();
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
