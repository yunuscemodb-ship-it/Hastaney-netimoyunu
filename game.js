// game.js - Hastane Yönetimi Idle Motoru (v16.0 Single Cash + Idle Automation + Economy Upgrades)

const SAVE_KEY = "hastane_yonetimi_idle_v16_0";
const LEGACY_KEYS = ["hastane_yonetimi_idle_v15_0", "hastane_yonetimi_idle_v14_3", "hastane_yonetimi_idle_v14_2", "hastane_yonetimi_idle_v14_1", "hastane_yonetimi_idle_v14"];
const DAY_DURATION_SEC = 38;

const defaultState = (prestigeCount = 0) => ({
  day: 1,
  dayProgress: 0,
  tier: 0,
  prestigeCount,
  combo: 0,
  maxCombo: 0,
  triageSolved: 0,
  totalClicks: 0,
  totalEarned: 0,
  debtFreeDays: 0,
  energy: 100,
  ap: 12,
  activeResearch: null,
  researchQueue: [],
  completedResearches: [],
  repeatableLv: { rep_ap_lab: 0, rep_clinical_eff: 0, rep_lab_speed: 0 },
  economyLv: { ec_sgk: 0, ec_checkup: 0, ec_fast_bill: 0, ec_subsidy: 0, ec_tender: 0, ec_biolab: 0 },
  automation: { autoTriage: true, autoRepair: false, autoStock: true, autoCoffee: false },
  leases: {},
  unlockedPerks: [],
  selectedChief: null,
  soundEnabled: true,
  cash: 18000 + prestigeCount * 35000,
  bankDeposit: 0,
  bankInterestRate: 0.16,
  debt: 0,
  creditScore: 25,
  satisfaction: 72,
  morale: 76,
  reputation: 42,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 110,
  branchLevels: { izmir: 1 },
  selectedCityId: "izmir",
  departments: { polyclinic: 1, emergency: 1, lab: 0, inpatient: 0, surgery: 0, icu: 0, physio: 0, checkup: 0 },
  deptCondition: { polyclinic: 100, emergency: 100, lab: 100, inpatient: 100, surgery: 100, icu: 100, physio: 100, checkup: 100 },
  staff: { doctor: 1, nurse: 2, support: 1, buyer: 0 },
  unlockedTechs: [],
  claimedMissions: [],
  selectedPolicies: {},
  claimedGrants: [],
  logs: ["v16.0 Başladı: Tek kasa, idle otomasyonlar ve ekonomi yükseltmeleri aktif."],
  activeCrisis: null,
  lastTick: Date.now()
});

let state = loadState();
let idlePaused = false;
let gameSpeed = 1;
let activeCase = null;
let caseTimer = 15;
let rushTimer = 0;
let rushLabel = "🚑 AMBULANS KONVOYU! 1.6x Gelir";
let rushMultVal = 1.6;
let toastTimeout = null;
let audioCtx = null;

function playTone(freq, dur = 0.12, type = "sine") {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

function showToast(msg) {
  const el = document.getElementById("toast-bar");
  if (!el) return;
  el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toastTimeout); toastTimeout = setTimeout(() => el.classList.add("hidden"), 3000);
}

function formatMoney(num) { return Math.round(num).toLocaleString("tr-TR") + " ₺"; }
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
function saveState() { state.lastTick = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }

function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) for (const k of LEGACY_KEYS) { raw = localStorage.getItem(k); if (raw) break; }
    if (!raw) return defaultState();
    const p = JSON.parse(raw);
    const migratedCash = typeof p.cash === "number" ? p.cash : ((p.revolvingFund || 12000) + (p.generalBudget || 0) * 0.25);
    return {
      ...defaultState(p.prestigeCount || 0), ...p,
      cash: migratedCash,
      researchQueue: p.researchQueue || [],
      completedResearches: p.completedResearches || [],
      repeatableLv: { ...defaultState().repeatableLv, ...(p.repeatableLv || {}) },
      economyLv: { ...defaultState().economyLv, ...(p.economyLv || {}) },
      automation: { ...defaultState().automation, ...(p.automation || {}) },
      leases: p.leases || {}, unlockedPerks: p.unlockedPerks || [],
      departments: { ...defaultState().departments, ...(p.departments || {}) },
      deptCondition: { ...defaultState().deptCondition, ...(p.deptCondition || {}) },
      staff: { ...defaultState().staff, ...(p.staff || {}) },
      unlockedTechs: p.unlockedTechs || [], claimedMissions: p.claimedMissions || []
    };
  } catch (e) { return defaultState(); }
}

function addLog(msg) { state.logs.unshift(`Gün ${state.day}: ${msg}`); if (state.logs.length > 25) state.logs.pop(); }

function spawnFloat(text, color = "#34d399", x = window.innerWidth / 2, y = window.innerHeight * 0.42) {
  const layer = document.getElementById("floating-layer"); if (!layer) return;
  const el = document.createElement("div"); el.className = "float-text"; el.textContent = text;
  el.style.color = color; el.style.left = `${x}px`; el.style.top = `${y}px`;
  layer.appendChild(el); setTimeout(() => el.remove(), 1050);
}

function hasRes(id) { return (state.completedResearches || []).includes(id); }
function hasPerk(id) { return (state.unlockedPerks || []).includes(id); }
function getEcoLv(id) { return state.economyLv?.[id] || 0; }
function getEcoCost(ec) { return Math.round(ec.baseCost * Math.pow(ec.growth, getEcoLv(ec.id))); }

function getEconomyMultipliers() {
  let revMult = 1, clickMult = 1, costSave = 0, apPerSec = 0, stockSave = 0;
  for (const ec of GAME_DATA.economyUpgrades) {
    const lv = getEcoLv(ec.id);
    if (!lv) continue;
    revMult += lv * (ec.revMultPerLv || 0);
    clickMult += lv * (ec.clickMultPerLv || 0);
    costSave += lv * (ec.costSavePerLv || 0);
    if (ec.id === "ec_tender") stockSave += lv * 0.06;
    apPerSec += lv * (ec.apPerSecPerLv || 0);
  }
  return { revMult, clickMult, costMult: Math.max(0.60, 1 - costSave), apPerSec, stockMult: Math.max(0.45, 1 - stockSave) };
}

function getDepartmentMultipliers() {
  const d = state.departments || {};
  return {
    revMult: 1 + (d.polyclinic || 0) * 0.007 + (d.emergency || 0) * 0.010 + (d.surgery || 0) * 0.016,
    researchSpeedMult: 1 + (d.lab || 0) * 0.012,
    apPerSec: (d.icu || 0) * 0.010,
    stockSaveMult: Math.max(0.65, 1 - (d.physio || 0) * 0.007),
    meritMult: 1 + (d.checkup || 0) * 0.014,
    dailyMoraleBonus: (d.inpatient || 0) * 0.08
  };
}

function getStaffMultipliers() {
  const doc = state.staff.doctor || 0, nurse = state.staff.nurse || 0, sup = state.staff.support || 0, buyer = state.staff.buyer || 0;
  return {
    revMult: 1 + doc * 0.020 + nurse * 0.014 + sup * 0.010,
    apMult: 1 + buyer * 0.012,
    apPerSec: doc * 0.018,
    researchSpeedMult: 1 + doc * 0.05,
    stockSaveMult: Math.max(0.60, 1 - sup * 0.009)
  };
}

function getBankDailyInterest() { return (state.bankDeposit || 0) * (state.bankInterestRate || 0.16) / 30; }
function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.45; }
function getRushMult() { return rushTimer > 0 ? rushMultVal : 1; }
function getComboMult() { return Math.min(1.9, 1 + (state.combo || 0) * 0.07); }
function getCurrentTier() { return GAME_DATA.tiers[state.tier]; }
function getSeason() { return GAME_DATA.seasons[Math.floor(((state.day - 1) % 120) / 30)]; }
function getWeekDay() { return GAME_DATA.weekDays[(state.day - 1) % 7]; }
function getEnergyMult() { return state.energy >= 50 ? 1.0 : (state.energy >= 25 ? 0.85 : 0.68); }
function getTriageDuration() { return (state.selectedChief === "emergency_chief" ? 19 : 15) + (hasRes("res_ai_triage") ? 3 : 0); }

function getCreditRating() {
  let current = GAME_DATA.creditRatings[0];
  for (const r of GAME_DATA.creditRatings) if (state.creditScore >= r.minScore) current = r;
  return current;
}

function getPassiveApPerSec() {
  const labLv = state.repeatableLv.rep_ap_lab || 0;
  const perkAp = hasPerk("perk_regional_sevk") ? 0.07 : 0;
  const eco = getEconomyMultipliers(), deptM = getDepartmentMultipliers(), staffM = getStaffMultipliers();
  return (labLv * 0.08 + perkAp + eco.apPerSec + deptM.apPerSec + staffM.apPerSec) * staffM.apMult;
}

function getResearchSpeed() {
  const speedLv = state.repeatableLv.rep_lab_speed || 0;
  return getStaffMultipliers().researchSpeedMult * getDepartmentMultipliers().researchSpeedMult * (1 + speedLv * 0.09);
}

function getMilestoneMult(lvl) {
  let m = 1;
  if (lvl >= 5) m *= 1.35; if (lvl >= 10) m *= 1.65; if (lvl >= 20) m *= 2.1;
  return m;
}

function getDeptStaffingRatio(dept) {
  const lvl = state.departments[dept.id] || 0;
  if (lvl <= 0 || !dept.staffKey) return 1;
  const needed = Math.max(1, Math.ceil(lvl * (dept.staffPerDeptLv || 0.5)));
  return clamp(0.55 + ((state.staff[dept.staffKey] || 0) / needed) * 0.45, 0.55, 1.0);
}

function getOverallStaffingRatio() {
  let sum = 0, cnt = 0;
  for (const d of GAME_DATA.departments) if ((state.departments[d.id] || 0) > 0) { sum += getDeptStaffingRatio(d); cnt++; }
  return cnt ? sum / cnt : 1;
}

function getBranchUpgradeCost(city) { return Math.round(city.upgradeBase * Math.pow(1.62, Math.max(0, (state.branchLevels[city.id] || 0) - 1))); }

function getBranchTotals() {
  let dailyNet = 0, meritPerDay = 0, count = 0;
  for (const c of GAME_DATA.cities) {
    const lvl = state.branchLevels[c.id] || 0;
    if (!lvl) continue;
    count++; dailyNet += c.dailyNet * lvl; meritPerDay += c.meritPerDay;
  }
  return { dailyNet: dailyNet * getPrestigeMult(), meritPerDay, count };
}

function getLeaseDailyProfit() {
  let total = 0;
  for (const l of GAME_DATA.leases) total += (state.leases[l.id] || 0) * l.dailyProfit;
  return total * getPrestigeMult();
}

function getLeagueStandings() {
  const bCount = Object.keys(state.branchLevels).length;
  const playerScore = Math.round(state.reputation * 0.6 + state.satisfaction * 0.4 + state.tier * 8 + (bCount - 1) * 4);
  return [{ name: "Senin Sağlık Grubun", score: playerScore, isPlayer: true }, ...GAME_DATA.rivals.map(r => ({ name: r.name, score: Math.round(r.baseScore + state.tier * 6), isPlayer: false }))].sort((a, b) => b.score - a.score);
}

function getDeptCostAtLevel(dept, lvl) { return Math.round(dept.baseCost * Math.pow(dept.costGrowth, lvl)); }
function getDeptBulkCost(dept, count) {
  const cur = state.departments[dept.id] || 0, target = Math.min(dept.maxLevel, cur + count);
  let total = 0; for (let i = cur; i < target; i++) total += getDeptCostAtLevel(dept, i);
  return { total, actualCount: target - cur };
}

function getHospitalStats() {
  const tier = getCurrentTier();
  let deptCap = 0, deptRev = 0, deptCost = 0;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (!lvl) continue;
    const cond = (state.deptCondition[d.id] ?? 100) / 100;
    const eff = (0.65 + cond * 0.35) * getDeptStaffingRatio(d) * getMilestoneMult(lvl);
    deptCap += lvl * d.capacityPerLevel * eff;
    deptRev += lvl * d.revPerLevel * eff;
    deptCost += lvl * d.dailyCostPerLevel;
  }
  let staffCap = 0, staffRev = 0, staffCost = 0;
  for (const s of GAME_DATA.staffTypes) {
    const count = state.staff[s.id] || 0;
    staffCap += count * s.capacityBonus; staffRev += count * s.revBonus; staffCost += count * s.dailySalary;
  }
  return {
    totalCapacity: tier.dailyPatientsBase + deptCap * 0.5 + staffCap * 0.5,
    revPerPatient: tier.baseRevenuePerPatient + deptRev * 0.6 + staffRev * 0.4,
    extraDailyCost: deptCost + staffCost
  };
}

function getModifiers() {
  const effLv = state.repeatableLv.rep_clinical_eff || 0;
  const staffM = getStaffMultipliers(), deptM = getDepartmentMultipliers(), ecoM = getEconomyMultipliers();
  let achRev = 0, achTriage = 0;
  for (const a of GAME_DATA.achievements) if (a.check(state)) { if (a.bonusType === "rev") achRev += a.bonusVal; if (a.bonusType === "triage") achTriage += a.bonusVal; }

  let revMult = getPrestigeMult() * staffM.revMult * deptM.revMult * ecoM.revMult * (1 + achRev) * (1 + effLv * 0.06) * (state.selectedChief === "deputy_chief" ? 1.14 : 1) * getEnergyMult();
  if (hasRes("res_fast_track_pro")) revMult *= 1.16;
  if (hasPerk("perk_fast_permit")) revMult *= 1.10;
  if (hasPerk("perk_regional_sevk")) revMult *= 1.14;

  let costMult = ecoM.costMult * (state.selectedChief === "finance_chief" ? 0.84 : 1);
  let patMult = 1, dailyMorale = deptM.dailyMoraleBonus, meritPerDay = 1.2;

  for (const cat of GAME_DATA.policies) {
    const opt = cat.options.find(o => o.id === state.selectedPolicies[cat.id]);
    if (!opt?.modifiers) continue;
    if (opt.modifiers.revenueMultiplier) revMult *= opt.modifiers.revenueMultiplier;
    if (opt.modifiers.costMultiplier) costMult *= opt.modifiers.costMultiplier;
    if (opt.modifiers.patientMultiplier) patMult *= opt.modifiers.patientMultiplier;
    if (opt.modifiers.meritPerDay) meritPerDay += opt.modifiers.meritPerDay;
  }
  for (const tid of state.unlockedTechs) { const t = GAME_DATA.technologies.find(x => x.id === tid); if (t) { revMult *= t.revMult; costMult *= t.costMult; } }
  for (const gid of state.claimedGrants) { const g = GAME_DATA.grants.find(x => x.id === gid); if (g?.effects) { if (g.effects.revenueMultiplier) revMult *= g.effects.revenueMultiplier; if (g.effects.costMultiplier) costMult *= g.effects.costMultiplier; } }

  return { revMult, costMult, patMult, dailyMorale, meritPerDay, meritMult: deptM.meritMult, triageBonus: achTriage + (hasRes("res_ai_triage") ? 0.18 : 0) };
}

function getCashFlowPerSec() {
  const mods = getModifiers(), hStats = getHospitalStats(), bTotals = getBranchTotals(), leaseNet = getLeaseDailyProfit(), season = getSeason();
  const isFirst = getLeagueStandings()[0].isPlayer;
  const satFactor = 0.72 + (state.satisfaction / 100) * 0.52;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * (isFirst ? 1.15 : 1);
  const dailyIncome = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult + bTotals.dailyNet * 0.8 + leaseNet * 0.8;
  const loanInterestDay = state.debt > 0 ? (state.debt * getCreditRating().interestRate) / 365 : 0;
  const dailyExpense = (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult + loanInterestDay;
  const incomePerSec = (dailyIncome / DAY_DURATION_SEC) * getRushMult();
  const expensePerSec = dailyExpense / DAY_DURATION_SEC;
  return { incomePerSec, expensePerSec, netPerSec: incomePerSec - expensePerSec, dailyIncome, dailyExpense, dailyPatients: Math.round(dailyPatients) };
}

function getManualClickGain() {
  const eco = getEconomyMultipliers();
  return Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * eco.clickMult * getComboMult() * getRushMult() * 0.75);
}

function startResearchNow(id) {
  const r = GAME_DATA.researches.find(x => x.id === id);
  if (!r || hasRes(id)) return;
  state.activeResearch = { id: r.id, remainingSec: r.durationSec, totalSec: r.durationSec };
}

function completeActiveResearch() {
  const r = GAME_DATA.researches.find(x => x.id === state.activeResearch.id);
  if (r && !hasRes(r.id)) {
    state.completedResearches.push(r.id);
    state.reputation = clamp(state.reputation + (r.rep || 0), 0, 100);
    playTone(820, 0.25, "triangle");
    addLog(`🔬 Ar-Ge Tamamlandı: ${r.name}`);
    showToast(`🔬 Ar-Ge Bitti: ${r.name}`);
  }
  state.activeResearch = null;
  while (state.researchQueue.length > 0) {
    const nextId = state.researchQueue.shift();
    if (!hasRes(nextId)) { startResearchNow(nextId); break; }
  }
}

function applyElapsedOffline(elapsedSec) {
  if (elapsedSec < 5) return;
  const sec = Math.min(3600 * 12, elapsedSec);
  const flow = getCashFlowPerSec();
  const earned = Math.max(0, flow.netPerSec) * sec * 0.65;
  const apGain = getPassiveApPerSec() * sec * 0.65;
  if (state.activeResearch) { state.activeResearch.remainingSec -= sec * getResearchSpeed(); if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); }
  if (earned > 10) { state.cash += earned; state.totalEarned += earned; }
  if (apGain > 0.2) state.ap += apGain;
  if (sec >= 60) {
    const el = document.getElementById("offline-summary-text");
    if (el) { el.innerHTML = `<strong>${Math.floor(sec / 60)} dk</strong> boyunca kasanıza <strong>+${formatMoney(earned)}</strong> net ve <strong>+${apGain.toFixed(1)} AP</strong> eklendi.`; document.getElementById("offline-modal").classList.remove("hidden"); }
  }
}

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  activeCase = { ...pick, isVip: Math.random() < 0.16 };
  caseTimer = getTriageDuration();
  renderTriage();
}

function renderTriage() {
  const el = document.getElementById("triage-container");
  const badge = document.getElementById("triage-combo-badge");
  if (badge) badge.textContent = `Combo: ${state.combo} (x${getComboMult().toFixed(2)})`;
  if (!el || !activeCase) return;
  const pct = clamp((caseTimer / getTriageDuration()) * 100, 0, 100);
  const reward = activeCase.reward * (activeCase.isVip ? 2.0 : 1) * (1 + state.tier * 0.4) * getPrestigeMult() * getComboMult() * (1 + getModifiers().triageBonus) * getRushMult();
  el.innerHTML = `
    <div class="triage-case" style="${activeCase.isVip ? "border-color: rgba(251,191,36,0.85);" : ""}">
      <div class="triage-header"><span class="triage-title">${activeCase.isVip ? "⭐ VIP • " : ""}${activeCase.title}</span><span class="text-emerald" style="font-size:0.82rem; font-weight:700;">+${formatMoney(reward)}</span></div>
      <p class="triage-desc">${activeCase.desc}</p>
      <div class="progress-bar"><div class="progress-fill ${pct > 50 ? "bg-emerald" : (pct > 25 ? "bg-amber" : "bg-red")}" style="width:${pct}%"></div></div>
      <div class="triage-btns">
        <button class="triage-btn triage-red" onclick="handleTriage('red', event)">🔴 Kırmızı</button>
        <button class="triage-btn triage-yellow" onclick="handleTriage('yellow', event)">🟡 Sarı</button>
        <button class="triage-btn triage-green" onclick="handleTriage('green', event)">🟢 Yeşil</button>
      </div>
    </div>`;
}

function renderEconomyUpgrades() {
  const el = document.getElementById("economy-upgrades-list");
  if (!el) return;
  el.innerHTML = GAME_DATA.economyUpgrades.map(ec => {
    const lv = getEcoLv(ec.id), cost = getEcoCost(ec), maxed = lv >= ec.maxLv, ok = !maxed && state.cash >= cost;
    return `<div class="item-card"><h3>${ec.name} <span class="text-emerald">(${lv}/${ec.maxLv})</span></h3><p>${ec.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyEconomyUpgrade('${ec.id}')">${maxed ? "Maks" : `Al (${formatMoney(cost)})`}</button></div>`;
  }).join("");
}

function renderAutomationButtons() {
  const setBtn = (id, label, on) => {
    const b = document.getElementById(id);
    if (!b) return;
    b.textContent = `${label}: ${on ? "Açık" : "Kapalı"}`;
    b.className = on ? "btn-active-toggle" : "btn-outline";
  };
  setBtn("toggle-auto-triage", "Oto-Triyaj", state.automation.autoTriage);
  setBtn("toggle-auto-repair", "Oto-Bakım", state.automation.autoRepair);
  setBtn("toggle-auto-stock", "Oto-Stok", state.automation.autoStock);
  setBtn("toggle-auto-coffee", "Oto-Mola", state.automation.autoCoffee);
  const acc = hasRes("res_auto_triage_ai") ? "%85" : "%65";
  const st = document.getElementById("auto-triage-status");
  if (st) st.textContent = `Asistan: ${acc}`;
}

function renderResearch() {
  document.getElementById("research-speed-label").textContent = `Hız: ${getResearchSpeed().toFixed(2)}x`;
  document.getElementById("passive-ap-label").textContent = `Pasif AP: +${getPassiveApPerSec().toFixed(3)}/sn`;
  const actBox = document.getElementById("active-research-box");
  if (state.activeResearch) {
    const r = GAME_DATA.researches.find(x => x.id === state.activeResearch.id);
    const pct = clamp(100 - (state.activeResearch.remainingSec / state.activeResearch.totalSec) * 100, 0, 100);
    actBox.innerHTML = `<div class="item-card"><h3>⏳ ${r?.name || ""}</h3><p>Kalan: <strong>${Math.max(1, Math.ceil(state.activeResearch.remainingSec / getResearchSpeed()))} sn</strong></p><div class="progress-bar" style="margin-top:6px;"><div class="progress-fill bg-purple" style="width:${pct}%"></div></div><button class="btn-outline" style="width:100%; margin-top:8px;" ${state.ap >= 14 ? "" : "disabled"} onclick="boostResearch()">⚡ -30 sn (14 AP)</button></div>`;
  } else actBox.innerHTML = "";

  const qBox = document.getElementById("research-queue-box");
  if (state.researchQueue.length) {
    const names = state.researchQueue.map(id => GAME_DATA.researches.find(x => x.id === id)?.name || id).join(" → ");
    qBox.innerHTML = `<div class="item-card"><p><strong>Kuyruk:</strong> ${names}</p></div>`;
  } else qBox.innerHTML = "";

  document.getElementById("research-list").innerHTML = GAME_DATA.researches.map(r => {
    const done = hasRes(r.id), running = state.activeResearch?.id === r.id, queued = state.researchQueue.includes(r.id);
    const canAfford = state.ap >= r.apCost && state.merit >= r.meritCost;
    const label = done ? "Tamamlandı" : (running ? "Sürüyor" : (queued ? "Kuyrukta" : (state.activeResearch ? "Kuyruğa Ekle" : "Başlat")));
    return `<div class="item-card"><h3>${done ? "✅" : "🔬"} ${r.name}</h3><p>${r.desc}</p><p style="margin-top:4px;"><strong>${r.apCost} AP</strong> • <strong>${r.meritCost} Liyakat</strong> • ${r.durationSec} sn</p><button class="${done ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" ${!done && !running && !queued && canAfford ? "" : "disabled"} onclick="queueOrStartResearch('${r.id}')">${label}</button></div>`;
  }).join("");

  document.getElementById("repeatable-research-list").innerHTML = GAME_DATA.repeatableResearches.map(r => {
    const lv = state.repeatableLv[r.id] || 0, cost = Math.round(r.baseAp * Math.pow(r.growth, lv)), ok = lv < r.maxLv && state.ap >= cost;
    return `<div class="item-card"><h3>${r.name} <span class="text-purple">(${lv}/${r.maxLv})</span></h3><p>${r.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="upgradeRepeatable('${r.id}')">${lv >= r.maxLv ? "Maks" : `Geliştir (${cost} AP)`}</button></div>`;
  }).join("");
}

function renderTopStats() {
  const flow = getCashFlowPerSec(), rating = getCreditRating(), staffingPct = Math.round(getOverallStaffingRatio() * 100);
  document.getElementById("hospital-tier").textContent = getCurrentTier().name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  const netVal = idlePaused ? 0 : flow.netPerSec * gameSpeed;
  const netEl = document.getElementById("stat-net-sec");
  netEl.textContent = `${netVal >= 0 ? "+" : ""}${formatMoney(netVal)}`;
  netEl.className = `value ${netVal >= 0 ? "text-emerald" : "text-red"}`;
  document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";

  document.getElementById("stat-cash").textContent = formatMoney(state.cash);
  document.getElementById("stat-credit-grade").textContent = `Kredi: ${rating.grade}`;
  document.getElementById("stat-flow").textContent = `+${Math.round(flow.incomePerSec)} / -${Math.round(flow.expensePerSec)}`;
  document.getElementById("stat-bank-mini").textContent = `Mevduat: ${formatMoney(state.bankDeposit)}`;
  document.getElementById("stat-satisfaction").textContent = `%${Math.round(state.satisfaction)}`;
  document.getElementById("bar-satisfaction").style.width = `${clamp(state.satisfaction, 0, 100)}%`;
  document.getElementById("stat-morale").textContent = `%${Math.round(state.morale)}`;
  document.getElementById("bar-morale").style.width = `${clamp(state.morale, 0, 100)}%`;

  document.getElementById("stat-reputation").textContent = Math.round(state.reputation);
  document.getElementById("stat-merit").textContent = Math.round(state.merit);
  document.getElementById("stat-ap").textContent = Math.floor(state.ap);
  document.getElementById("stat-staffing").textContent = `%${staffingPct}`;
  document.getElementById("stat-prestige").textContent = `x${getPrestigeMult().toFixed(1)}`;

  const en = Math.round(state.energy);
  const eBar = document.getElementById("bar-energy");
  eBar.style.width = `${en}%`; eBar.className = `progress-fill ${en >= 50 ? "bg-emerald" : (en >= 25 ? "bg-amber" : "bg-red")}`;
  document.getElementById("energy-label").textContent = `%${en}`;
  document.getElementById("daily-net-preview").textContent = `Günlük Net: ${formatMoney(flow.dailyIncome - flow.dailyExpense)}`;
  const pct = clamp((state.dayProgress / DAY_DURATION_SEC) * 100, 0, 100);
  document.getElementById("bar-day-progress").style.width = `${pct}%`;
  document.getElementById("day-progress-pct").textContent = `%${Math.round(pct)}`;
  document.getElementById("bar-stock").style.width = `${clamp(state.stock, 0, 100)}%`;
  document.getElementById("manual-earn-label").textContent = `+${formatMoney(getManualClickGain())}`;

  const rushBanner = document.getElementById("rush-banner");
  if (rushTimer > 0) { rushBanner.classList.remove("hidden"); document.getElementById("rush-title").textContent = rushLabel; document.getElementById("rush-timer").textContent = `${rushTimer}s`; }
  else rushBanner.classList.add("hidden");
}

function renderAll() {
  renderTopStats(); renderAutomationButtons(); renderTriage(); renderEconomyUpgrades(); renderResearch();
  document.getElementById("leases-list").innerHTML = GAME_DATA.leases.map(l => `<div class="item-card"><h3>${l.name} <span class="text-emerald">(${state.leases[l.id] || 0})</span></h3><p>${l.desc} • +${formatMoney((l.dailyProfit * 0.8) / DAY_DURATION_SEC)}/sn</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.cash >= l.cost ? "" : "disabled"} onclick="buyLease('${l.id}')">Kirala (${formatMoney(l.cost)})</button></div>`).join("");
  document.getElementById("perks-list").innerHTML = GAME_DATA.adminPerks.map(p => `<div class="item-card"><h3>${p.name} ${hasPerk(p.id) ? "✅" : ""}</h3><p>${p.desc}</p><button class="${hasPerk(p.id) ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!hasPerk(p.id) && state.merit >= p.meritCost ? "" : "disabled"} onclick="buyPerk('${p.id}')">${hasPerk(p.id) ? "Aktif" : `Al (${p.meritCost})`}</button></div>`).join("");
  document.getElementById("stock-market-info").textContent = `Fiyat: ${state.stockPricePerUnit} ₺ • Stok: %${Math.round(state.stock)}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");
  document.getElementById("stats-summary-box").innerHTML = `<p>Toplam: <strong class="text-emerald">${formatMoney(state.totalEarned)}</strong> • Triyaj: <strong>${state.triageSolved}</strong> • Maks Combo: <strong class="text-amber">x${state.maxCombo}</strong></p>`;
  renderPrestige(); renderMapAndBranches(); renderChiefs(); renderAchievements(); renderTechs(); renderRivals(); renderMissions(); renderDepartments(); renderStaff(); renderTierUpgrade(); renderBank(); renderGrants(); renderPolicies(); renderCrisisModal();
}

function renderChiefs() { document.getElementById("chiefs-list").innerHTML = GAME_DATA.chiefs.map(c => `<div class="item-card"><h3>${c.name} ${state.selectedChief === c.id ? "✅" : ""}</h3><p>${c.desc}</p><button class="${state.selectedChief === c.id ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" onclick="selectChief('${c.id}')">${state.selectedChief === c.id ? "Görevde" : `Ata (${c.bonusText})`}</button></div>`).join(""); }
function renderAchievements() { document.getElementById("achievements-list").innerHTML = GAME_DATA.achievements.map(a => `<div class="item-card" style="${a.check(state) ? "" : "opacity:0.65;"}"><h3>${a.check(state) ? "🏅" : "🔒"} ${a.name}</h3><p>${a.desc}</p></div>`).join(""); }
function renderPrestige() { const reqCash = 1000000 * (state.prestigeCount + 1), reqMerit = 580 * (state.prestigeCount + 1), ok = state.tier >= 2 && state.cash >= reqCash && state.merit >= reqMerit; document.getElementById("prestige-container").innerHTML = `<div class="item-card"><h3>Holding Lv ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(2)})</span></h3><p>Tier 2, ${formatMoney(reqCash)}, ${reqMerit} Liyakat.</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="doPrestige()">Holding Kur (+%45)</button></div>`; }

function renderMapAndBranches() {
  const lockMsg = document.getElementById("branches-lock-msg"), area = document.getElementById("branches-unlocked-area");
  if (state.tier < 1) { lockMsg.innerHTML = `<div class="item-card"><p>🔒 Harita Tier 1 ile açılır. (İtibar: ${Math.round(state.reputation)}/55 • Liyakat: ${Math.round(state.merit)}/140)</p></div>`; area.style.display = "none"; return; }
  lockMsg.innerHTML = ""; area.style.display = "block";
  const bTotals = getBranchTotals();
  document.getElementById("branches-summary").innerHTML = `<div style="display:flex; justify-content:space-between;"><div><strong>Şube:</strong> ${bTotals.count}/${GAME_DATA.cities.length}</div><div class="text-emerald"><strong>+${formatMoney((bTotals.dailyNet * 0.8) / DAY_DURATION_SEC)}</strong>/sn</div></div>`;
  const izmir = GAME_DATA.cities[0]; let linksSvg = "", pinsSvg = "";
  for (const c of GAME_DATA.cities) {
    if (c.id !== "izmir" && (state.branchLevels[c.id] || 0) > 0) linksSvg += `<line class="map-link" x1="${izmir.x}" y1="${izmir.y}" x2="${c.x}" y2="${c.y}" />`;
    const lvl = state.branchLevels[c.id] || 0;
    pinsSvg += `<g class="map-pin" onclick="selectCity('${c.id}')">${lvl > 0 ? `<circle class="map-pulse" cx="${c.x}" cy="${c.y}" r="8" />` : ""}<circle cx="${c.x}" cy="${c.y}" r="${lvl > 0 ? 8 : 6.5}" fill="${lvl > 0 ? "#34d399" : "#64748b"}" stroke="#0f172a" stroke-width="2" /><text class="map-pin-label" x="${c.x}" y="${c.y - 13}">${c.name.split(" ")[0]}${lvl > 0 ? " L" + lvl : ""}</text></g>`;
  }
  document.getElementById("map-links").innerHTML = linksSvg; document.getElementById("map-pins").innerHTML = pinsSvg;
  const selCity = GAME_DATA.cities.find(x => x.id === state.selectedCityId) || izmir, selLvl = state.branchLevels[selCity.id] || 0, upgCost = getBranchUpgradeCost(selCity);
  document.getElementById("selected-city-card").innerHTML = `<h3>📍 ${selCity.name} ${selLvl > 0 ? `— Lv ${selLvl}` : ""}</h3><p>${selCity.perk}</p>` + (selLvl === 0 ? `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.cash >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Aç (${formatMoney(selCity.openCost)})</button>` : `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.cash >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Yükselt (${formatMoney(upgCost)})</button>`);
}

function renderTechs() { document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => { const owned = state.unlockedTechs.includes(t.id), ok = state.tier >= (t.minTier || 0); return `<div class="item-card"><h3>${t.name} ${owned ? "✅" : (!ok ? "🔒" : "")}</h3><p>${t.desc}</p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && ok && state.cash >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : formatMoney(t.cost)}</button></div>`; }).join(""); }
function renderRivals() { document.getElementById("rivals-list").innerHTML = getLeagueStandings().map((r, i) => `<div class="item-card"><div style="display:flex; justify-content:space-between;"><strong>#${i + 1} ${r.name}</strong><span>${r.score}</span></div></div>`).join(""); }
function renderMissions() { const pending = GAME_DATA.missions.filter(m => !state.claimedMissions.includes(m.id)).slice(0, 1); document.getElementById("missions-list").innerHTML = pending.length ? pending.map(m => `<div class="item-card"><h3>${m.title}</h3><p>${m.desc} (+${formatMoney(m.rewardCash)}, +${m.rewardMerit} Liyakat)</p><button class="${m.check(state) ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${m.check(state) ? "" : "disabled"} onclick="claimMission('${m.id}')">${m.check(state) ? "Topla!" : "Sürüyor"}</button></div>`).join("") : `<p class="muted">Tamamlandı 🏆</p>`; }

function renderDepartments() {
  const dm = getDepartmentMultipliers();
  document.getElementById("departments-list").innerHTML =
    `<div class="item-card" style="grid-column:1/-1;"><p><strong>Bölüm Çarpanları:</strong> Gelir x${dm.revMult.toFixed(2)} • Ar-Ge x${dm.researchSpeedMult.toFixed(2)} • AP +${dm.apPerSec.toFixed(3)}/sn • Liyakat x${dm.meritMult.toFixed(2)} • Stok x${dm.stockSaveMult.toFixed(2)}</p></div>` +
    GAME_DATA.departments.map(d => {
      const lvl = state.departments[d.id] || 0, cond = Math.round(state.deptCondition[d.id] ?? 100), ratio = Math.round(getDeptStaffingRatio(d) * 100), cost1 = getDeptCostAtLevel(d, lvl), bulk5 = getDeptBulkCost(d, 5), repairCost = Math.round((100 - cond) * 120 * Math.max(1, lvl));
      return `<div class="item-card"><h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3><p>${d.desc} • Kadro: %${ratio}</p>${lvl > 0 ? `<div style="margin:6px 0;"><div class="progress-bar"><div class="progress-fill ${cond > 60 ? "bg-emerald" : "bg-amber"}" style="width:${cond}%"></div></div></div>` : ""}<div class="btn-row"><button class="btn-secondary" ${lvl < d.maxLevel && state.cash >= cost1 ? "" : "disabled"} onclick="upgradeDept('${d.id}', 1)">${lvl >= d.maxLevel ? "Maks" : `+1 (${formatMoney(cost1)})`}</button>${lvl < d.maxLevel && bulk5.actualCount > 1 ? `<button class="btn-outline" ${state.cash >= bulk5.total ? "" : "disabled"} onclick="upgradeDept('${d.id}', ${bulk5.actualCount})">+${bulk5.actualCount}</button>` : ""}${lvl > 0 && cond < 95 ? `<button class="btn-outline" ${state.cash >= repairCost ? "" : "disabled"} onclick="repairDept('${d.id}')">🔧</button>` : ""}</div></div>`;
    }).join("");
}

function renderStaff() {
  const m = getStaffMultipliers();
  document.getElementById("staff-list").innerHTML =
    `<div class="item-card" style="grid-column:1/-1;"><p><strong>Kadro Çarpanları:</strong> Gelir x${m.revMult.toFixed(2)} • Ar-Ge x${m.researchSpeedMult.toFixed(2)} • AP x${m.apMult.toFixed(2)} (+${m.apPerSec.toFixed(2)}/sn) • Stok x${m.stockSaveMult.toFixed(2)}</p></div>` +
    GAME_DATA.staffTypes.map(s => `<div class="item-card"><h3>${s.name} <span class="text-emerald">(${state.staff[s.id] || 0})</span></h3><p>${s.desc} • ${formatMoney(s.dailySalary)}/gün</p><div class="btn-row"><button class="btn-secondary" ${state.cash >= s.hireCost ? "" : "disabled"} onclick="hireStaff('${s.id}')">Al (${formatMoney(s.hireCost)})</button><button class="btn-outline" ${(state.staff[s.id] || 0) > 0 ? "" : "disabled"} onclick="fireStaff('${s.id}')">-1</button></div></div>`).join("");
}

function renderTierUpgrade() {
  const next = GAME_DATA.tiers[state.tier + 1], el = document.getElementById("tier-upgrade-container");
  if (!next) { el.innerHTML = `<p class="muted">Zirvedesin: <strong>${getCurrentTier().name}</strong> 🏆</p>`; return; }
  const ok = state.reputation >= next.minReputation && state.merit >= next.minMerit;
  el.innerHTML = `<div class="item-card"><h3>${next.name}</h3><p>İtibar ${Math.round(state.reputation)}/${next.minReputation} • Liyakat ${Math.round(state.merit)}/${next.minMerit}</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">Sınıf Atla</button></div>`;
}

function renderBank() {
  const r = getCreditRating();
  document.getElementById("bank-status").innerHTML = `<div class="item-card"><p>Vadeli Mevduat: <strong class="text-emerald">${formatMoney(state.bankDeposit)}</strong> (+${formatMoney(getBankDailyInterest())}/gün)</p><p style="margin-top:4px;">Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p></div>`;
}

function renderGrants() { document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => { const owned = state.claimedGrants.includes(g.id), cost = Math.round(g.totalCost * (1 - g.subsidyRatio)), ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.cash >= cost; return `<div class="item-card"><h3>${g.title}</h3><p>Payın: <strong>${formatMoney(cost)}</strong></p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı" : "Başvur"}</button></div>`; }).join(""); }
function renderPolicies() { document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => `<div class="item-card"><h3>${cat.category}</h3>` + cat.options.map(opt => `<button class="${state.selectedPolicies[cat.id] === opt.id ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')"><strong>${opt.name}</strong><br/><span style="font-size:0.75rem;">${opt.summary}</span></button>`).join("") + `</div>`).join(""); }
function renderCrisisModal() { const m = document.getElementById("crisis-modal"); if (!state.activeCrisis) { m.classList.add("hidden"); return; } m.classList.remove("hidden"); document.getElementById("crisis-category").textContent = state.activeCrisis.category; document.getElementById("crisis-title").textContent = state.activeCrisis.title; document.getElementById("crisis-text").textContent = state.activeCrisis.text; document.getElementById("crisis-choices").innerHTML = state.activeCrisis.choices.map((c, i) => `<button class="choice-btn" onclick="resolveCrisis(${i})">${c.label}</button>`).join(""); }

function runIdleAutomations() {
  if (state.automation.autoRepair) {
    const repMult = hasRes("res_auto_repair") ? 0.75 : 1.0;
    for (const d of GAME_DATA.departments) {
      const lvl = state.departments[d.id] || 0, cond = state.deptCondition[d.id] ?? 100;
      if (lvl > 0 && cond < 55) {
        const cost = Math.round((100 - cond) * 120 * lvl * repMult);
        if (state.cash >= cost * 2) { state.cash -= cost; state.deptCondition[d.id] = 100; }
      }
    }
  }
  if (state.automation.autoStock && state.stock < 35) {
    const needed = Math.min(50, 100 - state.stock), cost = Math.round(needed * state.stockPricePerUnit * (hasRes("res_bulk_buy") ? 0.80 : 1));
    if (state.cash >= cost * 1.5) { state.cash -= cost; state.stock = clamp(state.stock + needed, 0, 100); }
  }
  if (state.automation.autoCoffee && state.energy <= 28 && state.cash >= 6000) {
    state.cash -= 2500; state.energy = 100;
  }
  if (state.automation.autoTriage && activeCase && caseTimer <= 4) {
    const acc = hasRes("res_auto_triage_ai") ? 0.85 : 0.65;
    const pick = Math.random() < acc ? activeCase.correct : ["red", "yellow", "green"][Math.floor(Math.random() * 3)];
    window.handleTriage(pick);
  }
}

function finishDay() {
  const mods = getModifiers(), rating = getCreditRating(), flow = getCashFlowPerSec(), bTotals = getBranchTotals(), staffM = getStaffMultipliers(), deptM = getDepartmentMultipliers(), ecoM = getEconomyMultipliers();
  const bankGain = getBankDailyInterest();
  if (bankGain > 0) { state.bankDeposit += bankGain; addLog(`🏦 Faiz: +${formatMoney(bankGain)}`); }
  const wearAmt = hasRes("res_low_wear") ? 2 : 4;
  for (const d of GAME_DATA.departments) { const lvl = state.departments[d.id] || 0; if (lvl > 0) state.deptCondition[d.id] = clamp((state.deptCondition[d.id] ?? 100) - wearAmt, 25, 100); }
  state.stock = clamp(state.stock - clamp(Math.round(flow.dailyPatients * 0.08 * staffM.stockSaveMult * deptM.stockSaveMult * ecoM.stockMult), 1, 10), 0, 100);
  state.stockPricePerUnit = Math.round(70 + Math.random() * 105);
  if (state.debt <= 0) state.debtFreeDays = (state.debtFreeDays || 0) + 1; else state.debtFreeDays = 0;
  state.morale = clamp(state.morale + mods.dailyMorale + 0.6, 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 0.7 : -0.6), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 66 ? 0.6 : 0), 0, 100);
  state.merit += (mods.meritPerDay + bTotals.meritPerDay) * mods.meritMult;
  state.ap += (2.0 + Math.floor((state.staff.doctor || 0) * 0.4)) * staffM.apMult;
  showToast(`Gün ${state.day} • Net: ${formatMoney(flow.dailyIncome - flow.dailyExpense)}`);
  state.day += 1;
  if (rushTimer <= 0 && Math.random() < 0.22) { rushTimer = 15; rushMultVal = 1.6; rushLabel = "🚑 AMBULANS KONVOYU! 1.6x Gelir"; addLog(rushLabel); }
  if (Math.random() < 0.12) state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  saveState(); renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  if (rushTimer > 0) rushTimer -= 1;
  const energyDrain = hasPerk("perk_night_shift") ? 0.72 : 0.9;
  state.energy = clamp(state.energy - (rushTimer > 0 ? 0.75 : 0.30) * energyDrain * gameSpeed, 0, 100);
  if (state.activeResearch) { state.activeResearch.remainingSec -= getResearchSpeed() * gameSpeed; if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); renderResearch(); }
  state.ap += getPassiveApPerSec() * gameSpeed;
  const flow = getCashFlowPerSec();
  state.cash = Math.max(0, state.cash + flow.netPerSec * gameSpeed);
  if (flow.incomePerSec > 0) state.totalEarned += flow.incomePerSec * gameSpeed;
  state.dayProgress += gameSpeed;
  runIdleAutomations();
  if (activeCase) { caseTimer -= 1; if (caseTimer <= 0) { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 1.5, 0, 100); spawnNewCase(); } else renderTriage(); }
  if (state.dayProgress >= DAY_DURATION_SEC) { state.dayProgress %= DAY_DURATION_SEC; finishDay(); } else renderTopStats();
}

window.buyEconomyUpgrade = function(id) { const ec = GAME_DATA.economyUpgrades.find(x => x.id === id); if (!ec) return; const lv = getEcoLv(id), cost = getEcoCost(ec); if (lv >= ec.maxLv || state.cash < cost) return; state.cash -= cost; state.economyLv[id] = lv + 1; playTone(640, 0.09, "triangle"); spawnFloat(`💰 ${ec.name} +1`, "#34d399"); saveState(); renderAll(); };
window.queueOrStartResearch = function(id) { const r = GAME_DATA.researches.find(x => x.id === id); if (!r || hasRes(id) || state.ap < r.apCost || state.merit < r.meritCost) return; state.ap -= r.apCost; state.merit -= r.meritCost; if (!state.activeResearch) startResearchNow(id); else if (!state.researchQueue.includes(id)) state.researchQueue.push(id); saveState(); renderAll(); };
window.boostResearch = function() { if (!state.activeResearch || state.ap < 14) return; state.ap -= 14; state.activeResearch.remainingSec = Math.max(0, state.activeResearch.remainingSec - 30); if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); saveState(); renderAll(); };
window.upgradeRepeatable = function(id) { const r = GAME_DATA.repeatableResearches.find(x => x.id === id), lv = state.repeatableLv[id] || 0; if (!r || lv >= r.maxLv) return; const cost = Math.round(r.baseAp * Math.pow(r.growth, lv)); if (state.ap < cost) return; state.ap -= cost; state.repeatableLv[id] = lv + 1; saveState(); renderAll(); };
window.buyLease = function(id) { const l = GAME_DATA.leases.find(x => x.id === id); if (!l || state.cash < l.cost) return; state.cash -= l.cost; state.leases[id] = (state.leases[id] || 0) + 1; saveState(); renderAll(); };
window.buyPerk = function(id) { const p = GAME_DATA.adminPerks.find(x => x.id === id); if (!p || hasPerk(id) || state.merit < p.meritCost) return; state.merit -= p.meritCost; state.unlockedPerks.push(id); saveState(); renderAll(); };
window.handleTriage = function(choice, ev) { if (!activeCase) return; const x = ev?.clientX || window.innerWidth / 2, y = ev?.clientY || window.innerHeight * 0.4; if (choice === activeCase.correct) { state.combo += 1; state.maxCombo = Math.max(state.maxCombo, state.combo); state.triageSolved += 1; const reward = activeCase.reward * (activeCase.isVip ? 2.0 : 1) * (1 + state.tier * 0.4) * getPrestigeMult() * getComboMult() * (1 + getModifiers().triageBonus) * getRushMult(); state.cash += reward; state.totalEarned += reward; state.ap += activeCase.isVip ? 3.5 : 1.0; state.reputation = clamp(state.reputation + activeCase.rep, 0, 100); state.merit += activeCase.isVip ? 6 : 2.5; spawnFloat(`+${formatMoney(reward)}`, "#34d399", x, y); } else { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 2, 0, 100); spawnFloat("Yanlış!", "#f87171", x, y); } saveState(); renderTopStats(); spawnNewCase(); };
window.selectChief = function(id) { state.selectedChief = id; saveState(); renderAll(); };
window.repairDept = function(id) { const lvl = state.departments[id] || 0, cond = state.deptCondition[id] ?? 100, cost = Math.round((100 - cond) * 120 * Math.max(1, lvl)); if (state.cash < cost) return; state.cash -= cost; state.deptCondition[id] = 100; saveState(); renderAll(); };
window.selectCity = function(id) { state.selectedCityId = id; renderMapAndBranches(); };
window.openBranch = function(id) { const c = GAME_DATA.cities.find(x => x.id === id); if (!c || (state.branchLevels[id] || 0) > 0 || state.cash < c.openCost) return; state.cash -= c.openCost; state.branchLevels[id] = 1; state.reputation = clamp(state.reputation + c.repBonus, 0, 100); saveState(); renderAll(); };
window.upgradeBranch = function(id) { const c = GAME_DATA.cities.find(x => x.id === id), lvl = state.branchLevels[id] || 0, cost = getBranchUpgradeCost(c); if (!c || !lvl || state.cash < cost) return; state.cash -= cost; state.branchLevels[id] = lvl + 1; saveState(); renderAll(); };
window.doPrestige = function() { const reqCash = 1000000 * (state.prestigeCount + 1), reqMerit = 580 * (state.prestigeCount + 1); if (state.tier < 2 || state.cash < reqCash || state.merit < reqMerit || !confirm("Holding kurulsun mu?")) return; state = defaultState(state.prestigeCount + 1); saveState(); renderAll(); };
window.buyTech = function(id) { const t = GAME_DATA.technologies.find(x => x.id === id); if (!t || state.unlockedTechs.includes(id) || state.cash < t.cost || state.tier < (t.minTier || 0)) return; state.cash -= t.cost; state.unlockedTechs.push(id); state.reputation = clamp(state.reputation + (t.rep || 0), 0, 100); saveState(); renderAll(); };
window.buyStock = function(amount) { const needed = Math.min(amount, 100 - state.stock); if (needed <= 0) return; const cost = Math.round(needed * state.stockPricePerUnit * (hasRes("res_bulk_buy") ? 0.80 : 1)); if (state.cash < cost) return; state.cash -= cost; state.stock = clamp(state.stock + needed, 0, 100); saveState(); renderAll(); };
window.upgradeDept = function(id, count = 1) { const d = GAME_DATA.departments.find(x => x.id === id), bulk = getDeptBulkCost(d, count); if (bulk.actualCount <= 0 || state.cash < bulk.total) return; state.cash -= bulk.total; state.departments[id] = (state.departments[id] || 0) + bulk.actualCount; state.deptCondition[id] = 100; saveState(); renderAll(); };
window.hireStaff = function(id) { const s = GAME_DATA.staffTypes.find(x => x.id === id); if (state.cash < s.hireCost) return; state.cash -= s.hireCost; state.staff[id] = (state.staff[id] || 0) + 1; saveState(); renderAll(); };
window.fireStaff = function(id) { if ((state.staff[id] || 0) <= 0) return; state.staff[id] -= 1; saveState(); renderAll(); };
window.claimMission = function(id) { const m = GAME_DATA.missions.find(x => x.id === id); if (!m || state.claimedMissions.includes(id) || !m.check(state)) return; state.claimedMissions.push(id); state.cash += m.rewardCash; state.merit += m.rewardMerit; saveState(); renderAll(); };
window.resolveCrisis = function(idx) { const ef = state.activeCrisis.choices[idx].effect || {}; if (ef.cash) state.cash = Math.max(0, state.cash + ef.cash); if (ef.satisfaction) state.satisfaction = clamp(state.satisfaction + ef.satisfaction, 0, 100); if (ef.morale) state.morale = clamp(state.morale + ef.morale, 0, 100); if (ef.reputation) state.reputation = clamp(state.reputation + ef.reputation, 0, 100); if (ef.merit) state.merit += ef.merit; state.activeCrisis = null; saveState(); renderAll(); };
window.upgradeTier = function() { const next = GAME_DATA.tiers[state.tier + 1]; if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return; state.tier += 1; saveState(); renderAll(); };
window.claimGrant = function(id) { const g = GAME_DATA.grants.find(x => x.id === id), cost = Math.round(g.totalCost * (1 - g.subsidyRatio)); if (state.claimedGrants.includes(id) || state.cash < cost) return; state.cash -= cost; state.claimedGrants.push(id); if (g.effects.meritBonus) state.merit += g.effects.meritBonus; saveState(); renderAll(); };
window.selectPolicy = function(catId, optId) { state.selectedPolicies[catId] = optId; saveState(); renderAll(); };

document.addEventListener("DOMContentLoaded", () => {
  applyElapsedOffline(Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000));
  spawnNewCase(); renderAll();
  setInterval(gameTick, 1000); setInterval(saveState, 10000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { applyElapsedOffline(Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000)); saveState(); renderAll(); } else saveState(); });

  const bindToggle = (id, key) => document.getElementById(id)?.addEventListener("click", () => { state.automation[key] = !state.automation[key]; saveState(); renderAutomationButtons(); });
  bindToggle("toggle-auto-triage", "autoTriage");
  bindToggle("toggle-auto-repair", "autoRepair");
  bindToggle("toggle-auto-stock", "autoStock");
  bindToggle("toggle-auto-coffee", "autoCoffee");

  document.getElementById("btn-close-offline")?.addEventListener("click", () => document.getElementById("offline-modal").classList.add("hidden"));
  document.getElementById("btn-export-save")?.addEventListener("click", () => navigator.clipboard?.writeText(btoa(unescape(encodeURIComponent(JSON.stringify(state))))).then(() => showToast("💾 Kopyalandı!")));
  document.getElementById("btn-download-save")?.addEventListener("click", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })); a.download = `hastane-v16.0-gun-${state.day}.json`; a.click(); });
  document.getElementById("btn-import-save")?.addEventListener("click", () => { const raw = prompt("Yedek:"); if (!raw) return; try { const t = raw.trim(); state = { ...defaultState(), ...(t.startsWith("{") ? JSON.parse(t) : JSON.parse(decodeURIComponent(escape(atob(t))))) }; saveState(); renderAll(); } catch (e) { alert("Geçersiz kayıt!"); } });
  document.getElementById("btn-coffee-break")?.addEventListener("click", () => { if (state.cash < 2500) return; state.cash -= 2500; state.energy = 100; saveState(); renderTopStats(); });
  document.getElementById("btn-manual-treat")?.addEventListener("click", (e) => { const gain = getManualClickGain(); state.cash += gain; state.totalEarned += gain; state.totalClicks += 1; if (state.totalClicks % 10 === 0) state.ap += 1; spawnFloat(`+${formatMoney(gain)}`, "#34d399", e.clientX, e.clientY); renderTopStats(); });
  document.getElementById("btn-sound")?.addEventListener("click", () => { state.soundEnabled = !state.soundEnabled; saveState(); renderTopStats(); });
  document.getElementById("btn-speed")?.addEventListener("click", (e) => { gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 3 : 1); e.target.textContent = `${gameSpeed}x`; renderTopStats(); });
  document.getElementById("btn-toggle-idle")?.addEventListener("click", (e) => { idlePaused = !idlePaused; e.target.textContent = idlePaused ? "▶" : "⏸"; renderTopStats(); });
  document.getElementById("btn-buy-stock-25")?.addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max")?.addEventListener("click", () => buyStock(100));
  document.getElementById("btn-reset")?.addEventListener("click", () => { if (!confirm("Sıfırlansın mı?")) return; localStorage.removeItem(SAVE_KEY); state = defaultState(); spawnNewCase(); renderAll(); });
  document.getElementById("btn-deposit-bank")?.addEventListener("click", () => { const amt = Math.min(25000, state.cash); if (amt <= 0) return; state.cash -= amt; state.bankDeposit += amt; addLog(`🏦 Yatırıldı: ${formatMoney(amt)}`); saveState(); renderAll(); });
  document.getElementById("btn-withdraw-bank")?.addEventListener("click", () => { const amt = Math.min(25000, state.bankDeposit); if (amt <= 0) return; state.bankDeposit -= amt; state.cash += amt; addLog(`🏦 Çekildi: ${formatMoney(amt)}`); saveState(); renderAll(); });
  document.getElementById("btn-take-loan")?.addEventListener("click", () => { const amt = Math.min(25000, getCreditRating().maxLoan - state.debt); if (amt <= 0) return; state.debt += amt; state.cash += amt; saveState(); renderAll(); });
  document.getElementById("btn-pay-loan")?.addEventListener("click", () => { const amt = Math.min(25000, state.debt, state.cash); if (amt <= 0) return; state.debt -= amt; state.cash -= amt; saveState(); renderAll(); });

  document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => { document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active")); document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active")); btn.classList.add("active"); document.getElementById(btn.dataset.tab).classList.add("active"); }));
  document.querySelectorAll(".sub-tab-btn").forEach(btn => btn.addEventListener("click", () => { const parent = btn.closest(".tab-pane"); parent.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active")); parent.querySelectorAll(".sub-pane").forEach(p => p.classList.remove("active")); btn.classList.add("active"); parent.querySelector("#" + btn.dataset.sub).classList.add("active"); }));
});
