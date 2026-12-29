// game.js - Hastane Yönetimi Idle Motoru (v8 - Canlı Triyaj)

const SAVE_KEY = "hastane_yonetimi_idle_v8";
const DAY_DURATION_SEC = 10;
const TRIAGE_DURATION = 12; // saniye

const defaultState = (prestigeCount = 0) => ({
  day: 1,
  dayProgress: 0,
  tier: 0,
  prestigeCount,
  combo: 0,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 35000 + prestigeCount * 25000,
  debt: 0,
  creditScore: 25,
  satisfaction: 75,
  morale: 80,
  reputation: 50,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 110,
  investRatio: 60,
  branchLevels: { izmir: 1 },
  selectedCityId: "izmir",
  departments: { polyclinic: 1, emergency: 1, lab: 1, surgery: 0, inpatient: 1, icu: 0, physio: 0, checkup: 0 },
  staff: { doctor: 1, nurse: 2, support: 1 },
  unlockedTechs: [],
  claimedMissions: [],
  selectedPolicies: {},
  claimedGrants: [],
  logs: ["v8 Aktif! Genel sekmesindeki Canlı Triyaj vakalarını çözerek Combo ve yüksek bonus kazan!"],
  activeCrisis: null,
  lastTick: Date.now()
});

let state = loadState();
let idlePaused = false;
let gameSpeed = 1;
let activeCase = null;
let caseTimer = TRIAGE_DURATION;

function formatMoney(num) { return Math.round(num).toLocaleString("tr-TR") + " ₺"; }
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
function saveState() { state.lastTick = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const p = JSON.parse(raw);
    return {
      ...defaultState(p.prestigeCount || 0), ...p,
      combo: p.combo || 0,
      branchLevels: p.branchLevels || { izmir: 1 },
      selectedCityId: p.selectedCityId || "izmir",
      departments: { ...defaultState().departments, ...(p.departments || {}) },
      staff: { ...defaultState().staff, ...(p.staff || {}) },
      unlockedTechs: p.unlockedTechs || [],
      claimedMissions: p.claimedMissions || []
    };
  } catch (e) { return defaultState(); }
}

function addLog(msg) {
  state.logs.unshift(`Gün ${state.day}: ${msg}`);
  if (state.logs.length > 30) state.logs.pop();
}

function spawnFloat(text, color = "#34d399", x = window.innerWidth / 2, y = window.innerHeight * 0.42) {
  const layer = document.getElementById("floating-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "float-text";
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  activeCase = { ...pick };
  caseTimer = TRIAGE_DURATION;
  renderTriage();
}

function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.5; }
function getComboMult() { return Math.min(2.5, 1 + (state.combo || 0) * 0.15); }
function getCurrentTier() { return GAME_DATA.tiers[state.tier]; }
function getSeason() { return GAME_DATA.seasons[Math.floor(((state.day - 1) % 120) / 30)]; }
function getWeekDay() { return GAME_DATA.weekDays[(state.day - 1) % 7]; }

function getCreditRating() {
  let current = GAME_DATA.creditRatings[0];
  for (const r of GAME_DATA.creditRatings) if (state.creditScore >= r.minScore) current = r;
  return current;
}

function getBranchUpgradeCost(city) {
  const lvl = state.branchLevels[city.id] || 0;
  return Math.round(city.upgradeBase * Math.pow(1.45, Math.max(0, lvl - 1)));
}

function getBranchTotals() {
  let dailyNet = 0, meritPerDay = 0, count = 0;
  for (const c of GAME_DATA.cities) {
    const lvl = state.branchLevels[c.id] || 0;
    if (lvl <= 0) continue;
    count++;
    dailyNet += c.dailyNet * lvl;
    meritPerDay += c.meritPerDay;
  }
  return { dailyNet: dailyNet * getPrestigeMult(), meritPerDay, count };
}

function getLeagueStandings() {
  const bCount = Object.keys(state.branchLevels).length;
  const playerScore = Math.round(state.reputation * 0.6 + state.satisfaction * 0.4 + state.tier * 8 + (bCount - 1) * 4);
  return [
    { name: "Senin Sağlık Grubun", score: playerScore, isPlayer: true },
    ...GAME_DATA.rivals.map(r => ({
      name: r.name,
      score: Math.round(r.baseScore + state.tier * 6 + Math.sin(state.day / 5) * 3),
      isPlayer: false
    }))
  ].sort((a, b) => b.score - a.score);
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
    totalCapacity: Math.min(tier.dailyPatientsBase + deptCap, 20 + staffCap),
    revPerPatient: tier.baseRevenuePerPatient + deptRev + staffRev,
    extraDailyCost: deptCost + staffCost,
    staffMorale
  };
}

function getModifiers() {
  let revMult = getPrestigeMult(), costMult = 1, patMult = 1, dailyMorale = 0, meritPerDay = 2;
  for (const cat of GAME_DATA.policies) {
    const opt = cat.options.find(o => o.id === state.selectedPolicies[cat.id]);
    if (!opt || !opt.modifiers) continue;
    if (opt.modifiers.revenueMultiplier) revMult *= opt.modifiers.revenueMultiplier;
    if (opt.modifiers.costMultiplier) costMult *= opt.modifiers.costMultiplier;
    if (opt.modifiers.patientMultiplier) patMult *= opt.modifiers.patientMultiplier;
    if (opt.modifiers.dailyMoraleDelta) dailyMorale += opt.modifiers.dailyMoraleDelta;
    if (opt.modifiers.meritPerDay) meritPerDay += opt.modifiers.meritPerDay;
  }
  for (const tid of state.unlockedTechs) {
    const t = GAME_DATA.technologies.find(x => x.id === tid);
    if (!t) continue;
    if (t.revMult) revMult *= t.revMult;
    if (t.costMult) costMult *= t.costMult;
  }
  for (const gid of state.claimedGrants) {
    const g = GAME_DATA.grants.find(x => x.id === gid);
    if (!g || !g.effects) continue;
    if (g.effects.revenueMultiplier) revMult *= g.effects.revenueMultiplier;
    if (g.effects.costMultiplier) costMult *= g.effects.costMultiplier;
  }
  return { revMult, costMult, patMult, dailyMorale, meritPerDay };
}

function getIncomePerSec() {
  const mods = getModifiers();
  const hStats = getHospitalStats();
  const bTotals = getBranchTotals();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirst = getLeagueStandings()[0].isPlayer;

  const dayMult = dayName === "Pazartesi" ? 1.25 : (dayName === "Cumartesi" || dayName === "Pazar" ? 0.85 : 1.0);
  const satFactor = 0.75 + (state.satisfaction / 100) * 0.6;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirst ? 1.15 : 1);
  const dailyGross = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult;
  const dailyInvestShare = dailyGross * (state.investRatio / 100) + bTotals.dailyNet;

  return {
    perSec: dailyInvestShare / DAY_DURATION_SEC,
    dailyPatients: Math.round(dailyPatients),
    dailyFixedCost: (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult
  };
}

function applyOfflineEarnings() {
  const now = Date.now();
  const elapsedSec = Math.min(3600 * 8, Math.floor((now - (state.lastTick || now)) / 1000));
  if (elapsedSec >= 15) {
    const earned = getIncomePerSec().perSec * elapsedSec * 0.7;
    if (earned > 10) {
      state.revolvingFund += earned;
      addLog(`Çevrimdışı kazanç (${Math.floor(elapsedSec / 60)} dk): +${formatMoney(earned)}`);
    }
  }
}

function renderTriage() {
  const el = document.getElementById("triage-container");
  const badge = document.getElementById("triage-combo-badge");
  if (badge) badge.textContent = `Combo: ${state.combo} (x${getComboMult().toFixed(2)})`;
  if (!el || !activeCase) return;

  const pct = clamp((caseTimer / TRIAGE_DURATION) * 100, 0, 100);
  const barColor = pct > 50 ? "bg-emerald" : (pct > 25 ? "bg-amber" : "bg-red");

  el.innerHTML = `
    <div class="triage-case">
      <div class="triage-header">
        <span class="triage-title">${activeCase.title}</span>
        <span class="text-emerald" style="font-size:0.82rem; font-weight:700;">+${formatMoney(activeCase.reward * getPrestigeMult() * getComboMult())}</span>
      </div>
      <p class="triage-desc">${activeCase.desc}</p>
      <div class="progress-bar"><div class="progress-fill ${barColor}" style="width:${pct}%"></div></div>
      <div class="triage-btns">
        <button class="triage-btn triage-red" onclick="handleTriage('red', event)">🔴 Kırmızı<br/><span style="font-weight:400; font-size:0.68rem;">Acil</span></button>
        <button class="triage-btn triage-yellow" onclick="handleTriage('yellow', event)">🟡 Sarı<br/><span style="font-weight:400; font-size:0.68rem;">Poliklinik</span></button>
        <button class="triage-btn triage-green" onclick="handleTriage('green', event)">🟢 Yeşil<br/><span style="font-weight:400; font-size:0.68rem;">Rutin</span></button>
      </div>
    </div>`;
}

function renderTopStats() {
  const tier = getCurrentTier();
  const rating = getCreditRating();
  const inc = getIncomePerSec();

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  document.getElementById("stat-per-sec").textContent = `+${formatMoney(idlePaused ? 0 : inc.perSec * gameSpeed)}`;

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
  document.getElementById("stat-combo").textContent = `x${state.combo}`;
  document.getElementById("stat-prestige").textContent = `x${getPrestigeMult().toFixed(1)}`;
  document.getElementById("bar-stock").style.width = `${clamp(state.stock, 0, 100)}%`;
  document.getElementById("bar-day-progress").style.width = `${clamp((state.dayProgress / DAY_DURATION_SEC) * 100, 0, 100)}%`;

  const clickGain = Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult());
  document.getElementById("manual-earn-label").textContent = `+${formatMoney(clickGain)}`;
}

function renderAll() {
  renderTopStats();
  renderTriage();
  const priceTag = state.stockPricePerUnit <= 95 ? "📉 İNDİRİMDE!" : (state.stockPricePerUnit >= 150 ? "📈 PAHALI" : "Normal");
  document.getElementById("stock-market-info").textContent = `Birim fiyat: ${state.stockPricePerUnit} ₺ / %1 (${priceTag}) • Mevcut Stok: %${Math.round(state.stock)}`;
  document.getElementById("revolving-slider").value = state.investRatio;
  document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
  document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");

  renderPrestige();
  renderMapAndBranches();
  renderPR();
  renderTechs();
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

function renderPrestige() {
  const reqCash = 500000 * (state.prestigeCount + 1);
  const reqMerit = 300 * (state.prestigeCount + 1);
  const canPrestige = state.revolvingFund >= reqCash && state.merit >= reqMerit;
  document.getElementById("prestige-container").innerHTML = `
    <div class="item-card">
      <h3>Holding Seviyesi: ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(1)} Gelir)</span></h3>
      <p>Yeniden yapılanma ile tüm şube ve birimleri sıfırlayıp kalıcı <strong>+%50 Gelir Çarpanı</strong> kazan!</p>
      <p style="margin-top:4px;">Gereksinim: ${formatMoney(reqCash)} • ${reqMerit} Liyakat</p>
      <button class="btn-secondary" style="width:100%; margin-top:8px;" ${canPrestige ? "" : "disabled"} onclick="doPrestige()">
        ${canPrestige ? "Holding Kur (+%50 Kalıcı Bonus)" : "Henüz Yeterli Değil"}
      </button>
    </div>`;
}

function renderMapAndBranches() {
  const bTotals = getBranchTotals();
  document.getElementById("branches-summary").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div><strong>Aktif Şube:</strong> ${bTotals.count} / ${GAME_DATA.cities.length}</div>
      <div class="text-emerald"><strong>+${formatMoney(bTotals.dailyNet / DAY_DURATION_SEC)}</strong> / sn</div>
    </div>`;

  const izmir = GAME_DATA.cities[0];
  let linksSvg = "";
  for (const c of GAME_DATA.cities) {
    if (c.id === "izmir") continue;
    if ((state.branchLevels[c.id] || 0) > 0) {
      linksSvg += `<line class="map-link" x1="${izmir.x}" y1="${izmir.y}" x2="${c.x}" y2="${c.y}" />`;
    }
  }
  document.getElementById("map-links").innerHTML = linksSvg;

  let pinsSvg = "";
  for (const c of GAME_DATA.cities) {
    const lvl = state.branchLevels[c.id] || 0;
    const isSel = state.selectedCityId === c.id;
    const fill = lvl > 0 ? "#34d399" : "#64748b";
    pinsSvg += `
      <g class="map-pin" onclick="selectCity('${c.id}')">
        ${isSel ? `<circle class="map-pin-ring" cx="${c.x}" cy="${c.y}" r="14" stroke="#38bdf8" />` : ""}
        <circle cx="${c.x}" cy="${c.y}" r="${lvl > 0 ? 8 : 6.5}" fill="${fill}" stroke="#0f172a" stroke-width="2" />
        <text class="map-pin-label" x="${c.x}" y="${c.y - 13}">${c.name.split(" ")[0]}${lvl > 0 ? " L" + lvl : ""}</text>
      </g>`;
  }
  document.getElementById("map-pins").innerHTML = pinsSvg;

  const selCity = GAME_DATA.cities.find(x => x.id === state.selectedCityId) || izmir;
  const selLvl = state.branchLevels[selCity.id] || 0;
  const upgCost = getBranchUpgradeCost(selCity);
  document.getElementById("selected-city-card").innerHTML = `
    <h3>📍 ${selCity.name} <span class="text-blue">(${selCity.region})</span> ${selLvl > 0 ? `— Lv ${selLvl}` : ""}</h3>
    <p>${selCity.perk}</p>
    ${selLvl === 0
      ? `<p style="margin-top:4px;">Açılış Geliri: <strong>+${formatMoney((selCity.dailyNet * getPrestigeMult()) / DAY_DURATION_SEC)}/sn</strong> • İtibar: +${selCity.repBonus}</p>
         <button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Şube Aç (${formatMoney(selCity.openCost)})</button>`
      : `<p style="margin-top:4px;">Mevcut Gelir: <strong>+${formatMoney((selCity.dailyNet * selLvl * getPrestigeMult()) / DAY_DURATION_SEC)}/sn</strong></p>
         <button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Seviye Yükselt → Lv ${selLvl + 1} (${formatMoney(upgCost)})</button>`
    }`;

  document.getElementById("branches-list").innerHTML = GAME_DATA.cities.map(c => {
    const lvl = state.branchLevels[c.id] || 0;
    return `
      <div class="item-card" style="cursor:pointer; ${state.selectedCityId === c.id ? "border-color:#38bdf8;" : ""}" onclick="selectCity('${c.id}')">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${c.name} ${lvl > 0 ? `<span class="text-emerald">Lv ${lvl}</span>` : ""}</strong>
          <span class="${lvl > 0 ? "text-emerald" : "muted"}">${lvl > 0 ? `+${formatMoney((c.dailyNet * lvl * getPrestigeMult()) / DAY_DURATION_SEC)}/sn` : formatMoney(c.openCost)}</span>
        </div>
      </div>`;
  }).join("");
}

function renderPR() {
  document.getElementById("pr-list").innerHTML = GAME_DATA.prCampaigns.map(c => `
    <div class="item-card">
      <h3>${c.name}</h3>
      <p>${c.desc} (+${c.rep} İtibar, +${c.sat} Memnuniyet, +${c.merit} Liyakat)</p>
      <button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= c.cost ? "" : "disabled"} onclick="runPR('${c.id}')">Başlat (${formatMoney(c.cost)})</button>
    </div>`).join("");
}

function renderTechs() {
  document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => {
    const owned = state.unlockedTechs.includes(t.id);
    return `
      <div class="item-card">
        <h3>${t.name} ${owned ? "✅" : ""}</h3>
        <p>${t.desc}</p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && state.revolvingFund >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : `Satın Al (${formatMoney(t.cost)})`}</button>
      </div>`;
  }).join("");
}

function renderRivals() {
  document.getElementById("rivals-list").innerHTML = getLeagueStandings().map((r, i) => `
    <div class="item-card" style="${r.isPlayer ? "border-color: rgba(52,211,153,0.6); background: rgba(52,211,153,0.08);" : ""}">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>#${i + 1} ${r.name} ${r.isPlayer ? "⭐" : ""}</strong>
        <span class="text-blue">${r.score} Puan</span>
      </div>
    </div>`).join("");
}

function renderMissions() {
  const html = GAME_DATA.missions.map(m => {
    if (state.claimedMissions.includes(m.id)) return "";
    const done = m.check(state);
    return `
      <div class="item-card">
        <h3>${m.title}</h3>
        <p>${m.desc} (Ödül: +${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p>
        <button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">${done ? "Ödülü Topla!" : "Devam Ediyor..."}</button>
      </div>`;
  }).join("");
  document.getElementById("missions-list").innerHTML = html || `<p class="muted">Tüm başlangıç görevleri tamamlandı! Holding kurarak yeni döngüye geçebilirsin. 🏆</p>`;
}

function renderDepartments() {
  document.getElementById("departments-list").innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cost = getDeptCost(d);
    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc} • Bakım: ${formatMoney(d.dailyCostPerLevel)}/gün</p>
        <button class="btn-secondary" style="width:100%; margin-top:8px;" ${lvl < d.maxLevel && state.revolvingFund >= cost ? "" : "disabled"} onclick="upgradeDept('${d.id}')">${lvl >= d.maxLevel ? "Maksimum Seviye" : `Yükselt (${formatMoney(cost)})`}</button>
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
  document.getElementById("bank-status").innerHTML = `<div class="item-card"><h3>Kredi Notu: ${r.grade} — ${r.label}</h3><p>Skor: ${Math.round(state.creditScore)}/100 • Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p></div>`;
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
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı ✓" : (ok ? "Başvur ve Kur" : "Şartlar / Bütçe Yetersiz")}</button>
      </div>`;
  }).join("");
}

function renderPolicies() {
  document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => {
    const opts = cat.options.map(opt => {
      const sel = state.selectedPolicies[cat.id] === opt.id;
      return `<button class="${sel ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')"><strong>${opt.name} ${sel ? "✓" : ""}</strong><br/><span style="font-size:0.75rem; opacity:0.85;">${opt.summary}</span></button>`;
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

function finishDay() {
  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();
  const inc = getIncomePerSec();
  const bTotals = getBranchTotals();

  if (state.generalBudget >= inc.dailyFixedCost) state.generalBudget -= inc.dailyFixedCost;
  else { state.revolvingFund -= (inc.dailyFixedCost - state.generalBudget); state.generalBudget = 0; }

  const stockUsed = clamp(Math.round(inc.dailyPatients * 0.1), 2, 12);
  state.stock = clamp(state.stock - stockUsed, 0, 100);
  if (state.stock <= 0) {
    state.satisfaction = clamp(state.satisfaction - 4, 0, 100);
    state.reputation = clamp(state.reputation - 2, 0, 100);
    addLog("DİKKAT: Tıbbi sarf stoğu bitti!");
  }
  state.stockPricePerUnit = Math.round(70 + Math.random() * 100);

  const bonusRatio = (100 - state.investRatio) / 100;
  let moraleChange = mods.dailyMorale + (bonusRatio >= 0.4 ? 1 : (bonusRatio < 0.25 ? -1.5 : 0));
  if (state.debt > 0) state.revolvingFund -= (state.debt * rating.interestRate) / 365;

  state.morale = clamp(state.morale + moraleChange, 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 1 : -0.8), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 65 ? 1.2 : 0), 0, 100);
  state.merit += mods.meritPerDay + bTotals.meritPerDay;
  if (state.revolvingFund > 0 && state.debt === 0) state.creditScore = clamp(state.creditScore + 1, 0, 100);

  state.day += 1;
  if (state.day % 30 === 1) {
    state.generalBudget = tier.baseGeneralBudget;
    addLog(`Yeni dönem! Genel Bütçe yenilendi: ${formatMoney(tier.baseGeneralBudget)}`);
  }

  if (Math.random() < 0.08) {
    state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  }
  saveState();
  renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  const inc = getIncomePerSec();
  state.revolvingFund += inc.perSec * gameSpeed;
  state.dayProgress += gameSpeed;

  // Triyaj sayacı
  if (activeCase) {
    caseTimer -= 1;
    if (caseTimer <= 0) {
      state.combo = 0;
      state.satisfaction = clamp(state.satisfaction - 1.5, 0, 100);
      spawnFloat("Süre doldu!", "#f87171");
      spawnNewCase();
    } else {
      renderTriage();
    }
  }

  if (state.dayProgress >= DAY_DURATION_SEC) {
    state.dayProgress = state.dayProgress % DAY_DURATION_SEC;
    finishDay();
  } else {
    renderTopStats();
  }
}

// --- AKSİYONLAR ---

window.handleTriage = function(choice, ev) {
  if (!activeCase) return;
  const x = ev && ev.clientX ? ev.clientX : window.innerWidth / 2;
  const y = ev && ev.clientY ? ev.clientY : window.innerHeight * 0.4;

  if (choice === activeCase.correct) {
    state.combo += 1;
    const reward = activeCase.reward * getPrestigeMult() * getComboMult();
    state.revolvingFund += reward;
    state.reputation = clamp(state.reputation + activeCase.rep, 0, 100);
    state.satisfaction = clamp(state.satisfaction + 1.5, 0, 100);
    state.merit += 4;
    spawnFloat(`+${formatMoney(reward)} (x${state.combo})`, "#34d399", x, y);
  } else {
    state.combo = 0;
    state.satisfaction = clamp(state.satisfaction - 2, 0, 100);
    spawnFloat("Yanlış Alan!", "#f87171", x, y);
  }
  saveState();
  renderTopStats();
  spawnNewCase();
};

window.selectCity = function(cityId) {
  state.selectedCityId = cityId;
  renderMapAndBranches();
};

window.openBranch = function(cityId) {
  const c = GAME_DATA.cities.find(x => x.id === cityId);
  if (!c || (state.branchLevels[cityId] || 0) > 0 || state.revolvingFund < c.openCost) return;
  state.revolvingFund -= c.openCost;
  state.branchLevels[cityId] = 1;
  state.reputation = clamp(state.reputation + c.repBonus, 0, 100);
  state.merit += 25;
  addLog(`Yeni şube açıldı: ${c.name}!`);
  spawnFloat(`+${c.name} Açıldı!`, "#38bdf8");
  saveState(); renderAll();
};

window.upgradeBranch = function(cityId) {
  const c = GAME_DATA.cities.find(x => x.id === cityId);
  const lvl = state.branchLevels[cityId] || 0;
  if (!c || lvl <= 0) return;
  const cost = getBranchUpgradeCost(c);
  if (state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.branchLevels[cityId] = lvl + 1;
  state.merit += 8;
  addLog(`${c.name} şubesi Lv ${lvl + 1} yapıldı!`);
  spawnFloat(`${c.name} Lv ${lvl + 1}!`, "#34d399");
  saveState(); renderAll();
};

window.doPrestige = function() {
  const reqCash = 500000 * (state.prestigeCount + 1);
  const reqMerit = 300 * (state.prestigeCount + 1);
  if (state.revolvingFund < reqCash || state.merit < reqMerit) return;
  if (!confirm("Holding kurularak ilerleme sıfırlanacak ve kalıcı +%50 gelir çarpanı kazanacaksın. Onaylıyor musun?")) return;
  state = defaultState(state.prestigeCount + 1);
  saveState();
  renderAll();
};

window.runPR = function(id) {
  const c = GAME_DATA.prCampaigns.find(x => x.id === id);
  if (!c || state.revolvingFund < c.cost) return;
  state.revolvingFund -= c.cost;
  state.reputation = clamp(state.reputation + c.rep, 0, 100);
  state.satisfaction = clamp(state.satisfaction + c.sat, 0, 100);
  state.merit += c.merit;
  addLog(`PR Kampanyası: ${c.name}!`);
  spawnFloat(`+${c.rep} İtibar!`, "#fbbf24");
  saveState(); renderAll();
};

window.buyTech = function(id) {
  const t = GAME_DATA.technologies.find(x => x.id === id);
  if (!t || state.unlockedTechs.includes(id) || state.revolvingFund < t.cost) return;
  state.revolvingFund -= t.cost;
  state.unlockedTechs.push(id);
  state.reputation = clamp(state.reputation + (t.rep || 0), 0, 100);
  state.merit += 30;
  addLog(`Teknoloji açıldı: ${t.name}!`);
  saveState(); renderAll();
};

window.buyStock = function(amount) {
  const needed = Math.min(amount, 100 - state.stock);
  if (needed <= 0) return;
  const cost = Math.round(needed * state.stockPricePerUnit);
  if (state.revolvingFund < cost) { alert("Yeterli Döner Sermaye yok!"); return; }
  state.revolvingFund -= cost;
  state.stock = clamp(state.stock + needed, 0, 100);
  addLog(`+${Math.round(needed)}% stok alındı.`);
  saveState(); renderAll();
};

window.upgradeDept = function(id) {
  const d = GAME_DATA.departments.find(x => x.id === id);
  const lvl = state.departments[id] || 0;
  const cost = getDeptCost(d);
  if (lvl >= d.maxLevel || state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.departments[id] = lvl + 1;
  state.reputation = clamp(state.reputation + 2, 0, 100);
  state.merit += 5;
  addLog(`${d.name} Lv ${lvl + 1} yapıldı!`);
  spawnFloat(`Lv ${lvl + 1}!`, "#38bdf8");
  saveState(); renderAll();
};

window.hireStaff = function(id) {
  const s = GAME_DATA.staffTypes.find(x => x.id === id);
  if (state.revolvingFund < s.hireCost) return;
  state.revolvingFund -= s.hireCost;
  state.staff[id] = (state.staff[id] || 0) + 1;
  state.morale = clamp(state.morale + 1, 0, 100);
  state.reputation = clamp(state.reputation + 1, 0, 100);
  addLog(`Yeni ${s.name} işe alındı.`);
  saveState(); renderAll();
};

window.fireStaff = function(id) {
  if ((state.staff[id] || 0) <= 0) return;
  state.staff[id] -= 1;
  state.morale = clamp(state.morale - 3, 0, 100);
  addLog(`1 personel çıkarıldı.`);
  saveState(); renderAll();
};

window.claimMission = function(id) {
  const m = GAME_DATA.missions.find(x => x.id === id);
  if (!m || state.claimedMissions.includes(id) || !m.check(state)) return;
  state.claimedMissions.push(id);
  state.revolvingFund += m.rewardRevolving;
  state.merit += m.rewardMerit;
  addLog(`Görev tamamlandı: ${m.title}!`);
  spawnFloat(`+${formatMoney(m.rewardRevolving)}`, "#fbbf24");
  saveState(); renderAll();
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
  saveState(); renderAll();
};

window.upgradeTier = function() {
  const next = GAME_DATA.tiers[state.tier + 1];
  if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return;
  state.tier += 1;
  state.generalBudget = next.baseGeneralBudget;
  addLog(`TEBRİKLER! Yeni sınıf: ${next.name}`);
  saveState(); renderAll();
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
  saveState(); renderAll();
};

window.selectPolicy = function(catId, optId) {
  const opt = GAME_DATA.policies.find(c => c.id === catId).options.find(o => o.id === optId);
  if (state.selectedPolicies[catId] === optId) return;
  state.selectedPolicies[catId] = optId;
  addLog(`Politika: ${opt.name}`);
  saveState(); renderAll();
};

document.addEventListener("DOMContentLoaded", () => {
  applyOfflineEarnings();
  spawnNewCase();
  renderAll();
  setInterval(gameTick, 1000);
  setInterval(saveState, 10000);

  document.getElementById("btn-manual-treat").addEventListener("click", (e) => {
    const gain = Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult());
    state.revolvingFund += gain;
    spawnFloat(`+${formatMoney(gain)}`, "#34d399", e.clientX, e.clientY);
    renderTopStats();
  });

  document.getElementById("btn-speed").addEventListener("click", (e) => {
    gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 5 : 1);
    e.target.textContent = `${gameSpeed}x`;
    renderTopStats();
  });

  document.getElementById("btn-toggle-idle").addEventListener("click", (e) => {
    idlePaused = !idlePaused;
    e.target.textContent = idlePaused ? "▶" : "⏸";
    document.getElementById("shift-status").textContent = idlePaused
      ? "Otomatik işletme duraklatıldı."
      : "Otomatik işletme aktif. Her gün sonunda maaş ve bütçe dengelenir.";
    renderTopStats();
  });

  document.getElementById("btn-buy-stock-25").addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max").addEventListener("click", () => buyStock(100));

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Tüm ilerleme sıfırlansın mı?")) {
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      spawnNewCase();
      renderAll();
    }
  });

  document.getElementById("revolving-slider").addEventListener("input", (e) => {
    state.investRatio = Number(e.target.value);
    saveState();
    document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
    document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
    renderTopStats();
  });

  document.getElementById("btn-take-loan").addEventListener("click", () => {
    const amount = Math.min(25000, getCreditRating().maxLoan - state.debt);
    if (amount <= 0) { alert("Kredi limitin dolu!"); return; }
    state.debt += amount; state.revolvingFund += amount;
    addLog(`Bankadan ${formatMoney(amount)} kredi çekildi.`);
    saveState(); renderAll();
  });

  document.getElementById("btn-pay-loan").addEventListener("click", () => {
    const amount = Math.min(25000, state.debt, state.revolvingFund);
    if (amount <= 0) return;
    state.debt -= amount; state.revolvingFund -= amount;
    state.creditScore = clamp(state.creditScore + 2, 0, 100);
    addLog(`Bankaya ${formatMoney(amount)} borç ödendi.`);
    saveState(); renderAll();
  });

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
});
