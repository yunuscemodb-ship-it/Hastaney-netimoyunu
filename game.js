// game.js - Hastane Yönetimi Idle Motoru (v15.1 Tek Kasa + Holding Prestiji Sınıf Sekmesinde)

const SAVE_KEY = "hastane_yonetimi_idle_v15_1";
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
  ap: 15,
  activeResearch: null,
  completedResearches: [],
  repeatableLv: { rep_ap_lab: 0, rep_clinical_eff: 0, rep_lab_speed: 0 },
  microLv: {
    mu_sgk_pack: 0, mu_auto_billing: 0, mu_triage_pad: 0,
    mu_barcode: 0, mu_tea_corner: 0, mu_intern_ap: 0
  },
  leases: {},
  unlockedPerks: [],
  selectedChief: null,
  soundEnabled: true,
  revolvingFund: 35000 + prestigeCount * 45000,
  bankDeposit: 0,
  bankInterestRate: 0.16,
  debt: 0,
  creditScore: 25,
  satisfaction: 72,
  morale: 75,
  reputation: 42,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 105,
  investRatio: 65,
  branchLevels: { izmir: 1 },
  selectedCityId: "izmir",
  departments: { polyclinic: 1, emergency: 1, lab: 0, inpatient: 0, surgery: 0, icu: 0, physio: 0, checkup: 0 },
  deptCondition: { polyclinic: 100, emergency: 100, lab: 100, inpatient: 100, surgery: 100, icu: 100, physio: 100, checkup: 100 },
  deptSpec: {},
  staff: { doctor: 1, nurse: 2, support: 1, buyer: 0 },
  unlockedTechs: [],
  claimedMissions: [],
  selectedPolicies: {},
  claimedGrants: [],
  logs: ["v15.1 Başladı: Tek Kasa modeli, yeni şefler ve Sınıf sekmesinde Holding Prestiji aktif."],
  activeCrisis: null,
  lastTick: Date.now()
});

let state = loadState();
let idlePaused = false;
let gameSpeed = 1;
let activeCase = null;
let caseTimer = 15;
let rushTimer = 0;
let rushLabel = "🚑 AMBULANS KONVOYU! 1.7x Gelir";
let rushMultVal = 1.7;
let toastTimeout = null;
let audioCtx = null;

function playTone(freq, dur = 0.12, type = "sine") {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.07, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

function showToast(msg) {
  const el = document.getElementById("toast-bar");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.add("hidden"), 3200);
}

function formatMoney(num) { return Math.round(num).toLocaleString("tr-TR") + " ₺"; }
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
function saveState() { state.lastTick = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }

function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        raw = localStorage.getItem(k);
        if (raw) break;
      }
    }
    if (!raw) return defaultState();
    const p = JSON.parse(raw);
    return {
      ...defaultState(p.prestigeCount || 0), ...p,
      bankDeposit: typeof p.bankDeposit === "number" ? p.bankDeposit : 0,
      bankInterestRate: typeof p.bankInterestRate === "number" ? p.bankInterestRate : 0.16,
      energy: typeof p.energy === "number" ? p.energy : 100,
      ap: typeof p.ap === "number" ? p.ap : 15,
      completedResearches: p.completedResearches || [],
      repeatableLv: { ...defaultState().repeatableLv, ...(p.repeatableLv || {}) },
      microLv: { ...defaultState().microLv, ...(p.microLv || {}) },
      leases: p.leases || {},
      unlockedPerks: p.unlockedPerks || [],
      deptSpec: p.deptSpec || {},
      combo: p.combo || 0,
      maxCombo: p.maxCombo || 0,
      triageSolved: p.triageSolved || 0,
      totalClicks: p.totalClicks || 0,
      totalEarned: p.totalEarned || 0,
      debtFreeDays: p.debtFreeDays || 0,
      branchLevels: p.branchLevels || { izmir: 1 },
      selectedCityId: p.selectedCityId || "izmir",
      departments: { ...defaultState().departments, ...(p.departments || {}) },
      deptCondition: { ...defaultState().deptCondition, ...(p.deptCondition || {}) },
      staff: { ...defaultState().staff, ...(p.staff || {}) },
      unlockedTechs: p.unlockedTechs || [],
      claimedMissions: p.claimedMissions || []
    };
  } catch (e) { return defaultState(); }
}

function addLog(msg) {
  state.logs.unshift(`Gün ${state.day}: ${msg}`);
  if (state.logs.length > 25) state.logs.pop();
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

function hasRes(id) { return (state.completedResearches || []).includes(id); }
function hasPerk(id) { return (state.unlockedPerks || []).includes(id); }
function getMicroLv(id) { return state.microLv?.[id] || 0; }
function getMicroCost(mu) { return Math.round(mu.baseCost * Math.pow(mu.growth, getMicroLv(mu.id))); }

function getDepartmentMultipliers() {
  const d = state.departments || {};
  return {
    revMult: 1 + (d.polyclinic || 0) * 0.010 + (d.emergency || 0) * 0.013 + (d.surgery || 0) * 0.018 + (d.checkup || 0) * 0.016,
    researchSpeedMult: 1 + (d.lab || 0) * 0.014,
    apPerSec: (d.icu || 0) * 0.010,
    stockSaveMult: Math.max(0.65, 1 - (d.physio || 0) * 0.008),
    meritMult: 1 + (d.checkup || 0) * 0.016,
    dailyMoraleBonus: (d.inpatient || 0) * 0.1
  };
}

function getStaffMultipliers() {
  const doc = state.staff.doctor || 0;
  const nurse = state.staff.nurse || 0;
  const sup = state.staff.support || 0;
  const buyer = state.staff.buyer || 0;
  return {
    revMult: 1 + doc * 0.024 + nurse * 0.016 + sup * 0.012 + buyer * 0.015,
    apMult: 1 + buyer * 0.015,
    apPerSec: doc * 0.02,
    researchSpeedMult: 1 + doc * 0.06,
    stockSaveMult: Math.max(0.60, 1 - sup * 0.01)
  };
}

function getBankDailyInterest() { return (state.bankDeposit || 0) * (state.bankInterestRate || 0.16) / 30; }

function getRevolvingMoraleMult() {
  const incentivePct = 100 - (state.investRatio ?? 65);
  if (incentivePct >= 45) return 1.10;
  if (incentivePct >= 35) return 1.05;
  if (incentivePct <= 15) return 0.96;
  return 1.0;
}

function updateRevolvingLabels() {
  const slider = document.getElementById("revolving-slider");
  const invLbl = document.getElementById("ratio-invest-label");
  const bonLbl = document.getElementById("ratio-bonus-label");
  if (slider) slider.value = state.investRatio;
  if (invLbl) invLbl.textContent = `%${state.investRatio}`;
  if (bonLbl) bonLbl.textContent = `%${100 - state.investRatio}`;
}

function getMilestoneMult(lvl) {
  let m = 1;
  if (lvl >= 5) m *= 1.4;
  if (lvl >= 10) m *= 1.75;
  if (lvl >= 20) m *= 2.25;
  return m;
}

function getDeptStaffingRatio(dept) {
  const lvl = state.departments[dept.id] || 0;
  if (lvl <= 0 || !dept.staffKey) return 1;
  const needed = Math.max(1, Math.ceil(lvl * (dept.staffPerDeptLv || 0.5)));
  const have = state.staff[dept.staffKey] || 0;
  return clamp(0.60 + (have / needed) * 0.40, 0.60, 1.0);
}

function getOverallStaffingRatio() {
  let sum = 0, cnt = 0;
  for (const d of GAME_DATA.departments) {
    if ((state.departments[d.id] || 0) > 0) { sum += getDeptStaffingRatio(d); cnt++; }
  }
  return cnt ? sum / cnt : 1;
}

function getPassiveApPerSec() {
  const labLv = state.repeatableLv.rep_ap_lab || 0;
  const perkAp = hasPerk("perk_regional_sevk") ? 0.06 : 0;
  const chiefAp = state.selectedChief === "procurement_chief" ? 0.04 : 0;
  const staffM = getStaffMultipliers();
  const deptM = getDepartmentMultipliers();
  return (labLv * 0.08 + perkAp + chiefAp + getMicroLv("mu_intern_ap") * 0.03 + staffM.apPerSec + deptM.apPerSec) * staffM.apMult;
}

function getResearchSpeed() {
  const speedLv = state.repeatableLv.rep_lab_speed || 0;
  return getStaffMultipliers().researchSpeedMult * getDepartmentMultipliers().researchSpeedMult + speedLv * 0.10;
}

function getTriageDuration() { return (state.selectedChief === "emergency_chief" ? 19 : 15) + (hasRes("res_ai_triage") ? 3 : 0); }

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  activeCase = { ...pick, isVip: Math.random() < 0.16 };
  caseTimer = getTriageDuration();
  renderTriage();
}

function getAchievementBonuses() {
  let revBonus = 0, triageBonus = 0;
  for (const a of GAME_DATA.achievements) {
    if (a.check(state)) {
      if (a.bonusType === "rev") revBonus += a.bonusVal;
      if (a.bonusType === "triage") triageBonus += a.bonusVal;
    }
  }
  return { revBonus, triageBonus };
}

function getEnergyMult() { return state.energy >= 50 ? 1.05 : (state.energy >= 25 ? 0.88 : 0.70); }
function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.5; }
function getRushMult() { return rushTimer > 0 ? rushMultVal : 1; }
function getComboMult() { return Math.min(2.0, 1 + (state.combo || 0) * 0.08); }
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
  return Math.round(city.upgradeBase * Math.pow(1.60, Math.max(0, lvl - 1)));
}

function getBranchTotals() {
  let dailyNet = 0, meritPerDay = 0, count = 0;
  for (const c of GAME_DATA.cities) {
    const lvl = state.branchLevels[c.id] || 0;
    if (lvl <= 0) continue;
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
  return [
    { name: "Senin Sağlık Grubun", score: playerScore, isPlayer: true },
    ...GAME_DATA.rivals.map(r => ({ name: r.name, score: Math.round(r.baseScore + state.tier * 6 + Math.sin(state.day / 5) * 3), isPlayer: false }))
  ].sort((a, b) => b.score - a.score);
}

function getDeptCostAtLevel(dept, lvl) { return Math.round(dept.baseCost * Math.pow(dept.costGrowth, lvl)); }
function getDeptBulkCost(dept, count) {
  const cur = state.departments[dept.id] || 0;
  const target = Math.min(dept.maxLevel, cur + count);
  let total = 0;
  for (let i = cur; i < target; i++) total += getDeptCostAtLevel(dept, i);
  return { total, actualCount: target - cur };
}

function getHospitalStats() {
  const tier = getCurrentTier();
  let deptCap = 0, deptRev = 0, deptCost = 0;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (lvl <= 0) continue;
    const cond = (state.deptCondition[d.id] ?? 100) / 100;
    const eff = (0.68 + cond * 0.32) * getDeptStaffingRatio(d) * getMilestoneMult(lvl);
    let capMult = 1, revMult = 1;
    const specId = state.deptSpec[d.id];
    if (specId && GAME_DATA.specializations[d.id]) {
      const sp = GAME_DATA.specializations[d.id].find(x => x.id === specId);
      if (sp) { capMult = sp.capMult; revMult = sp.revMult; }
    }
    deptCap += lvl * d.capacityPerLevel * eff * capMult;
    deptRev += lvl * d.revPerLevel * eff * revMult;
    deptCost += lvl * d.dailyCostPerLevel;
  }
  let staffCap = 0, staffRev = 0, staffCost = 0, staffMorale = 0;
  for (const s of GAME_DATA.staffTypes) {
    const count = state.staff[s.id] || 0;
    staffCap += count * s.capacityBonus; staffRev += count * s.revBonus;
    staffCost += count * s.dailySalary; staffMorale += count * s.moraleEffect;
  }
  return {
    totalCapacity: tier.dailyPatientsBase + deptCap * 0.55 + staffCap * 0.65,
    revPerPatient: tier.baseRevenuePerPatient + deptRev * 0.65 + staffRev * 0.55,
    extraDailyCost: deptCost + staffCost, staffMorale
  };
}

function getModifiers() {
  const ach = getAchievementBonuses();
  const effLv = state.repeatableLv.rep_clinical_eff || 0;
  const staffM = getStaffMultipliers();
  const deptM = getDepartmentMultipliers();
  const chiefRev =
    state.selectedChief === "deputy_chief" ? 1.12 :
    state.selectedChief === "billing_chief" ? 1.16 : 1.0;

  let revMult = getPrestigeMult() * staffM.revMult * deptM.revMult * (1 + ach.revBonus) * (1 + effLv * 0.07) * (1 + getMicroLv("mu_sgk_pack") * 0.07) * chiefRev * getEnergyMult();
  if (hasRes("res_fast_track_pro")) revMult *= 1.16;
  if (hasPerk("perk_fast_permit")) revMult *= 1.10;
  if (hasPerk("perk_regional_sevk")) revMult *= 1.15;

  let costMult = 1.0;
  if (state.selectedChief === "finance_chief") costMult *= 0.86;
  if (state.selectedChief === "billing_chief") costMult *= 0.92;

  let patMult = 1, dailyMorale = deptM.dailyMoraleBonus, meritPerDay = 1.5;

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
  return {
    revMult, costMult, patMult, dailyMorale, meritPerDay, meritMult: deptM.meritMult,
    triageBonus: ach.triageBonus + (hasRes("res_ai_triage") ? 0.18 : 0) + getMicroLv("mu_triage_pad") * 0.08
  };
}

function getStockDiscountMult() {
  let m = hasRes("res_bulk_buy") ? 0.80 : 1.0;
  if (state.selectedChief === "procurement_chief") m *= 0.78;
  return m;
}

function getIncomePerSec() {
  const mods = getModifiers();
  const hStats = getHospitalStats();
  const bTotals = getBranchTotals();
  const leaseNet = getLeaseDailyProfit();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirst = getLeagueStandings()[0].isPlayer;
  const dayMult = dayName === "Pazartesi" ? 1.18 : (dayName === "Cumartesi" || dayName === "Pazar" ? 0.92 : 1.0);
  const satFactor = 0.75 + (state.satisfaction / 100) * 0.55;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirst ? 1.15 : 1);
  const dailyGross = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult * getRevolvingMoraleMult();
  const dailyIncome = dailyGross * (state.investRatio / 100) + bTotals.dailyNet * 0.80 + leaseNet * 0.80 + getBankDailyInterest();
  const dailyFixedCost = (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult;
  const debtDailyInterest = state.debt > 0 ? (state.debt * getCreditRating().interestRate) / 365 : 0;
  const dailyExpense = dailyFixedCost + debtDailyInterest;

  return {
    incomePerSec: (dailyIncome / DAY_DURATION_SEC) * getRushMult(),
    expensePerSec: dailyExpense / DAY_DURATION_SEC,
    netPerSec: (dailyIncome / DAY_DURATION_SEC) * getRushMult() - (dailyExpense / DAY_DURATION_SEC),
    dailyPatients: Math.round(dailyPatients),
    dailyIncome: Math.round(dailyIncome),
    dailyExpense: Math.round(dailyExpense),
    dailyNet: Math.round(dailyIncome - dailyExpense)
  };
}

function getManualClickGain() {
  return Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult() * 0.85 * (1 + getMicroLv("mu_auto_billing") * 0.14));
}

function completeActiveResearch() {
  const r = GAME_DATA.researches.find(x => x.id === state.activeResearch.id);
  if (r && !hasRes(r.id)) {
    state.completedResearches.push(r.id);
    state.reputation = clamp(state.reputation + (r.rep || 0), 0, 100);
    playTone(820, 0.25, "triangle");
    addLog(`🔬 Ar-Ge Tamamlandı: ${r.name}!`);
    showToast(`🔬 Ar-Ge Bitti: ${r.name}`);
  }
  state.activeResearch = null;
}

function applyElapsedOffline(elapsedSec) {
  if (elapsedSec < 5) return;
  const clampedSec = Math.min(3600 * 12, elapsedSec);
  const inc = getIncomePerSec();
  const earned = Math.max(0, inc.netPerSec) * clampedSec * 0.55;
  const apGain = getPassiveApPerSec() * clampedSec * 0.55;
  if (state.activeResearch) { state.activeResearch.remainingSec -= clampedSec * getResearchSpeed(); if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); }
  if (earned > 5) { state.revolvingFund += earned; state.totalEarned += earned; }
  if (apGain > 0.2) state.ap += apGain;
  if (clampedSec >= 60 && earned > 10) {
    const mins = Math.floor(clampedSec / 60);
    const el = document.getElementById("offline-summary-text");
    if (el) { el.innerHTML = `<strong>${mins} dk</strong> boyunca Kasaya <strong>+${formatMoney(earned)}</strong> ve <strong>+${apGain.toFixed(1)} AP</strong> eklendi.`; document.getElementById("offline-modal").classList.remove("hidden"); }
  }
}

function renderTriage() {
  const el = document.getElementById("triage-container");
  const badge = document.getElementById("triage-combo-badge");
  if (badge) badge.textContent = `Combo: ${state.combo} (x${getComboMult().toFixed(2)})`;
  if (!el || !activeCase) return;
  const maxDur = getTriageDuration();
  const pct = clamp((caseTimer / maxDur) * 100, 0, 100);
  const barColor = pct > 50 ? "bg-emerald" : (pct > 25 ? "bg-amber" : "bg-red");
  const vipMult = activeCase.isVip ? 2.2 : 1;
  const reward = activeCase.reward * vipMult * (1 + state.tier * 0.45) * getPrestigeMult() * getComboMult() * (1 + getModifiers().triageBonus) * getRushMult();
  el.innerHTML = `
    <div class="triage-case" style="${activeCase.isVip ? "border-color: rgba(251,191,36,0.85);" : ""}">
      <div class="triage-header">
        <span class="triage-title">${activeCase.isVip ? "⭐ VIP • " : ""}${activeCase.title}</span>
        <span class="${activeCase.isVip ? "text-amber" : "text-emerald"}" style="font-size:0.82rem; font-weight:700;">+${formatMoney(reward)}</span>
      </div>
      <p class="triage-desc">${activeCase.desc}</p>
      <div class="progress-bar"><div class="progress-fill ${barColor}" style="width:${pct}%"></div></div>
      <div class="triage-btns">
        <button class="triage-btn triage-red" onclick="handleTriage('red', event)">🔴 Kırmızı</button>
        <button class="triage-btn triage-yellow" onclick="handleTriage('yellow', event)">🟡 Sarı</button>
        <button class="triage-btn triage-green" onclick="handleTriage('green', event)">🟢 Yeşil</button>
      </div>
    </div>`;
}

function renderMicroUpgrades() {
  const el = document.getElementById("micro-upgrades-list");
  if (!el) return;
  el.innerHTML = GAME_DATA.microUpgrades.map(mu => {
    const lv = getMicroLv(mu.id), cost = getMicroCost(mu), maxed = lv >= mu.maxLv, ok = !maxed && state.revolvingFund >= cost;
    return `<div class="item-card"><h3>${mu.name} <span class="text-emerald">(${lv}/${mu.maxLv})</span></h3><p>${mu.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyMicroUpgrade('${mu.id}')">${maxed ? "Maks" : `Al (${formatMoney(cost)})`}</button></div>`;
  }).join("");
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
  document.getElementById("research-list").innerHTML = GAME_DATA.researches.map(r => {
    const done = hasRes(r.id), running = state.activeResearch?.id === r.id, canStart = !done && !state.activeResearch && state.ap >= r.apCost && state.merit >= r.meritCost;
    return `<div class="item-card"><h3>${done ? "✅" : "🔬"} ${r.name}</h3><p>${r.desc}</p><p style="margin-top:4px;"><strong>${r.apCost} AP</strong> • <strong>${r.meritCost} Liyakat</strong> • ${r.durationSec} sn</p><button class="${done ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" ${canStart ? "" : "disabled"} onclick="startResearch('${r.id}')">${done ? "Tamamlandı" : (running ? "Sürüyor" : "Başlat")}</button></div>`;
  }).join("");
  document.getElementById("repeatable-research-list").innerHTML = GAME_DATA.repeatableResearches.map(r => {
    const lv = state.repeatableLv[r.id] || 0, cost = Math.round(r.baseAp * Math.pow(r.growth, lv)), ok = lv < r.maxLv && state.ap >= cost;
    return `<div class="item-card"><h3>${r.name} <span class="text-purple">(${lv}/${r.maxLv})</span></h3><p>${r.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="upgradeRepeatable('${r.id}')">${lv >= r.maxLv ? "Maks" : `Geliştir (${cost} AP)`}</button></div>`;
  }).join("");
}

function renderLeases() {
  document.getElementById("leases-list").innerHTML = GAME_DATA.leases.map(l => `<div class="item-card"><h3>${l.name} <span class="text-emerald">(${state.leases[l.id] || 0})</span></h3><p>${l.desc} • +${formatMoney((l.dailyProfit * 0.80) / DAY_DURATION_SEC)}/sn</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= l.cost ? "" : "disabled"} onclick="buyLease('${l.id}')">Kirala (${formatMoney(l.cost)})</button></div>`).join("");
}

function renderPerks() {
  document.getElementById("perks-list").innerHTML = GAME_DATA.adminPerks.map(p => {
    const owned = hasPerk(p.id), ok = !owned && state.merit >= p.meritCost;
    return `<div class="item-card"><h3>${p.name} ${owned ? "✅" : ""}</h3><p>${p.desc}</p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyPerk('${p.id}')">${owned ? "Aktif" : `Al (${p.meritCost})`}</button></div>`;
  }).join("");
}

function renderTopStats() {
  const rating = getCreditRating(), inc = getIncomePerSec(), staffingPct = Math.round(getOverallStaffingRatio() * 100);
  document.getElementById("hospital-tier").textContent = getCurrentTier().name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  const netShown = idlePaused ? 0 : inc.netPerSec * gameSpeed;
  const netEl = document.getElementById("stat-net-sec");
  netEl.textContent = `${netShown >= 0 ? "+" : ""}${formatMoney(netShown)}`;
  netEl.className = `value ${netShown >= 0 ? "text-emerald" : "text-red"}`;
  document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";

  const stEl = document.getElementById("stat-staffing");
  if (stEl) { stEl.textContent = `%${staffingPct}`; stEl.className = staffingPct >= 85 ? "text-emerald" : (staffingPct >= 60 ? "text-amber" : "text-red"); }

  const en = Math.round(state.energy);
  const eBar = document.getElementById("bar-energy");
  eBar.style.width = `${en}%`;
  eBar.className = `progress-fill ${en >= 50 ? "bg-emerald" : (en >= 25 ? "bg-amber" : "bg-red")}`;
  document.getElementById("energy-label").textContent = `%${en} • Kadro: %${staffingPct}`;
  document.getElementById("auto-buyer-status").textContent = (state.staff.buyer || 0) > 0 ? `Oto Stok: Aktif (${state.staff.buyer})` : "Oto Stok: Kapalı";

  const netPreview = document.getElementById("daily-net-preview");
  if (netPreview) netPreview.textContent = `Net: ${inc.dailyNet >= 0 ? "+" : ""}${formatMoney(inc.dailyNet)}/gün`;

  const rushBanner = document.getElementById("rush-banner");
  if (rushTimer > 0) { rushBanner.classList.remove("hidden"); document.getElementById("rush-title").textContent = rushLabel; document.getElementById("rush-timer").textContent = `${rushTimer}s`; }
  else rushBanner.classList.add("hidden");

  const cashEl = document.getElementById("stat-cash");
  cashEl.textContent = formatMoney(state.revolvingFund);
  cashEl.className = `stat-value ${state.revolvingFund >= 0 ? "text-emerald" : "text-red"}`;
  document.getElementById("stat-credit-grade").textContent = `Kredi: ${rating.grade}`;
  document.getElementById("stat-flow").textContent = `+${Math.round(inc.incomePerSec)} / -${Math.round(inc.expensePerSec)}`;
  document.getElementById("stat-daily-net").textContent = `Günlük Net: ${inc.dailyNet >= 0 ? "+" : ""}${formatMoney(inc.dailyNet)}`;

  document.getElementById("stat-satisfaction").textContent = `%${Math.round(state.satisfaction)}`;
  document.getElementById("bar-satisfaction").style.width = `${clamp(state.satisfaction, 0, 100)}%`;
  document.getElementById("stat-morale").textContent = `%${Math.round(state.morale)}`;
  document.getElementById("bar-morale").style.width = `${clamp(state.morale, 0, 100)}%`;

  document.getElementById("stat-reputation").textContent = Math.round(state.reputation);
  document.getElementById("stat-merit").textContent = Math.round(state.merit);
  document.getElementById("stat-ap").textContent = Math.floor(state.ap);
  document.getElementById("stat-prestige").textContent = `x${getPrestigeMult().toFixed(1)}`;
  document.getElementById("bar-stock").style.width = `${clamp(state.stock, 0, 100)}%`;
  document.getElementById("bar-day-progress").style.width = `${clamp((state.dayProgress / DAY_DURATION_SEC) * 100, 0, 100)}%`;
  document.getElementById("manual-earn-label").textContent = `+${formatMoney(getManualClickGain())}`;
  updateRevolvingLabels();
}

function renderAll() {
  renderTopStats(); renderTriage(); renderMicroUpgrades(); renderResearch(); renderLeases(); renderPerks();
  const disc = Math.round((1 - getStockDiscountMult()) * 100);
  document.getElementById("stock-market-info").textContent = `Fiyat: ${state.stockPricePerUnit} ₺ (-%${disc} indirim) • Stok: %${Math.round(state.stock)}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");
  document.getElementById("stats-summary-box").innerHTML = `<p>Toplam: <strong class="text-emerald">${formatMoney(state.totalEarned)}</strong> • Triyaj: <strong>${state.triageSolved}</strong> • Maks Combo: <strong class="text-amber">x${state.maxCombo}</strong></p>`;
  renderPrestige(); renderMapAndBranches(); renderChiefs(); renderAchievements(); renderPR(); renderTechs(); renderRivals(); renderMissions(); renderDepartments(); renderStaff(); renderTierUpgrade(); renderBank(); renderGrants(); renderPolicies(); renderCrisisModal();
}

function renderChiefs() { document.getElementById("chiefs-list").innerHTML = GAME_DATA.chiefs.map(c => `<div class="item-card"><h3>${c.name} ${state.selectedChief === c.id ? "✅" : ""}</h3><p>${c.desc}</p><button class="${state.selectedChief === c.id ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" onclick="selectChief('${c.id}')">${state.selectedChief === c.id ? "Görevde" : `Ata (${c.bonusText})`}</button></div>`).join(""); }
function renderAchievements() { document.getElementById("achievements-list").innerHTML = GAME_DATA.achievements.map(a => `<div class="item-card" style="${a.check(state) ? "" : "opacity:0.65;"}"><h3>${a.check(state) ? "🏅" : "🔒"} ${a.name}</h3><p>${a.desc}</p></div>`).join(""); }
function renderPrestige() {
  const reqCash = 850000 * (state.prestigeCount + 1);
  const reqMerit = 450 * (state.prestigeCount + 1);
  const ok = state.tier >= 2 && state.revolvingFund >= reqCash && state.merit >= reqMerit;
  document.getElementById("prestige-container").innerHTML = `<div class="item-card"><h3>Holding Lv ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(1)})</span></h3><p>Gereken: Tier 2 • Kasa: ${formatMoney(reqCash)} • Liyakat: ${reqMerit} (Her Holding +50% Gelir ve +45.000 ₺ başlangıç kasası)</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="doPrestige()">Holding Kur (+%50)</button></div>`;
}

function renderMapAndBranches() {
  const lockMsg = document.getElementById("branches-lock-msg"), area = document.getElementById("branches-unlocked-area");
  if (state.tier < 1) { lockMsg.innerHTML = `<div class="item-card"><p>🔒 Harita Tier 1 ile açılır. (İtibar: ${Math.round(state.reputation)}/54 • Liyakat: ${Math.round(state.merit)}/130)</p></div>`; area.style.display = "none"; return; }
  lockMsg.innerHTML = ""; area.style.display = "block";
  const bTotals = getBranchTotals();
  document.getElementById("branches-summary").innerHTML = `<div style="display:flex; justify-content:space-between;"><div><strong>Şube:</strong> ${bTotals.count}/${GAME_DATA.cities.length}</div><div class="text-emerald"><strong>+${formatMoney((bTotals.dailyNet * 0.80) / DAY_DURATION_SEC)}</strong>/sn</div></div>`;
  const izmir = GAME_DATA.cities[0];
  let linksSvg = "", pinsSvg = "";
  for (const c of GAME_DATA.cities) {
    if (c.id !== "izmir" && (state.branchLevels[c.id] || 0) > 0) linksSvg += `<line class="map-link" x1="${izmir.x}" y1="${izmir.y}" x2="${c.x}" y2="${c.y}" />`;
    const lvl = state.branchLevels[c.id] || 0;
    pinsSvg += `<g class="map-pin" onclick="selectCity('${c.id}')">${lvl > 0 ? `<circle class="map-pulse" cx="${c.x}" cy="${c.y}" r="8" />` : ""}<circle cx="${c.x}" cy="${c.y}" r="${lvl > 0 ? 8 : 6.5}" fill="${lvl > 0 ? "#34d399" : "#64748b"}" stroke="#0f172a" stroke-width="2" /><text class="map-pin-label" x="${c.x}" y="${c.y - 13}">${c.name.split(" ")[0]}${lvl > 0 ? " L" + lvl : ""}</text></g>`;
  }
  document.getElementById("map-links").innerHTML = linksSvg; document.getElementById("map-pins").innerHTML = pinsSvg;
  const selCity = GAME_DATA.cities.find(x => x.id === state.selectedCityId) || izmir, selLvl = state.branchLevels[selCity.id] || 0, upgCost = getBranchUpgradeCost(selCity);
  document.getElementById("selected-city-card").innerHTML = `<h3>📍 ${selCity.name} ${selLvl > 0 ? `— Lv ${selLvl}` : ""}</h3><p>${selCity.perk}</p>` + (selLvl === 0 ? `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Aç (${formatMoney(selCity.openCost)})</button>` : `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Yükselt (${formatMoney(upgCost)})</button>`);
}

function renderPR() { document.getElementById("pr-list").innerHTML = GAME_DATA.prCampaigns.map(c => `<div class="item-card"><h3>${c.name}</h3><p>${c.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= c.cost ? "" : "disabled"} onclick="runPR('${c.id}')">${formatMoney(c.cost)}</button></div>`).join(""); }
function renderTechs() { document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => { const owned = state.unlockedTechs.includes(t.id), ok = state.tier >= (t.minTier || 0); return `<div class="item-card"><h3>${t.name} ${owned ? "✅" : (!ok ? "🔒" : "")}</h3><p>${t.desc}</p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && ok && state.revolvingFund >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : formatMoney(t.cost)}</button></div>`; }).join(""); }
function renderRivals() { document.getElementById("rivals-list").innerHTML = getLeagueStandings().map((r, i) => `<div class="item-card"><div style="display:flex; justify-content:space-between;"><strong>#${i + 1} ${r.name}</strong><span>${r.score}</span></div></div>`).join(""); }
function renderMissions() { const pending = GAME_DATA.missions.filter(m => !state.claimedMissions.includes(m.id)).slice(0, 1); document.getElementById("missions-list").innerHTML = pending.length ? pending.map(m => `<div class="item-card"><h3>${m.title}</h3><p>${m.desc} (+${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p><button class="${m.check(state) ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${m.check(state) ? "" : "disabled"} onclick="claimMission('${m.id}')">${m.check(state) ? "Topla!" : "Sürüyor"}</button></div>`).join("") : `<p class="muted">Tamamlandı 🏆</p>`; }

function renderDepartments() {
  const dm = getDepartmentMultipliers();
  document.getElementById("departments-list").innerHTML =
    `<div class="item-card" style="grid-column:1/-1;"><p><strong>Bölüm Çarpanları:</strong> Gelir x${dm.revMult.toFixed(2)} • Ar-Ge x${dm.researchSpeedMult.toFixed(2)} • AP +${dm.apPerSec.toFixed(3)}/sn • Liyakat x${dm.meritMult.toFixed(2)} • Stok x${dm.stockSaveMult.toFixed(2)}</p></div>` +
    GAME_DATA.departments.map(d => {
      const lvl = state.departments[d.id] || 0, cond = Math.round(state.deptCondition[d.id] ?? 100), ratio = Math.round(getDeptStaffingRatio(d) * 100), cost1 = getDeptCostAtLevel(d, lvl), bulk5 = getDeptBulkCost(d, 5), repairCost = Math.round((100 - cond) * 120 * Math.max(1, lvl));
      return `<div class="item-card"><h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3><p>${d.desc} • Kadro: %${ratio}</p>${lvl > 0 ? `<div style="margin:6px 0;"><div class="progress-bar"><div class="progress-fill ${cond > 60 ? "bg-emerald" : "bg-amber"}" style="width:${cond}%"></div></div></div>` : ""}<div class="btn-row"><button class="btn-secondary" ${lvl < d.maxLevel && state.revolvingFund >= cost1 ? "" : "disabled"} onclick="upgradeDept('${d.id}', 1)">${lvl >= d.maxLevel ? "Maks" : `+1 (${formatMoney(cost1)})`}</button>${lvl < d.maxLevel && bulk5.actualCount > 1 ? `<button class="btn-outline" ${state.revolvingFund >= bulk5.total ? "" : "disabled"} onclick="upgradeDept('${d.id}', ${bulk5.actualCount})">+${bulk5.actualCount}</button>` : ""}${lvl > 0 && cond < 95 ? `<button class="btn-outline" ${state.revolvingFund >= repairCost ? "" : "disabled"} onclick="repairDept('${d.id}')">🔧</button>` : ""}</div></div>`;
    }).join("");
}

function renderStaff() {
  const m = getStaffMultipliers();
  document.getElementById("staff-list").innerHTML =
    `<div class="item-card" style="grid-column:1/-1;"><p><strong>Kadro Çarpanları:</strong> Gelir x${m.revMult.toFixed(2)} • Ar-Ge x${m.researchSpeedMult.toFixed(2)} • AP x${m.apMult.toFixed(2)} (+${m.apPerSec.toFixed(2)}/sn) • Stok x${m.stockSaveMult.toFixed(2)}</p></div>` +
    GAME_DATA.staffTypes.map(s => `<div class="item-card"><h3>${s.name} <span class="text-emerald">(${state.staff[s.id] || 0})</span></h3><p>${s.desc} • ${formatMoney(s.dailySalary)}/gün</p><div class="btn-row"><button class="btn-secondary" ${state.revolvingFund >= s.hireCost ? "" : "disabled"} onclick="hireStaff('${s.id}')">Al (${formatMoney(s.hireCost)})</button><button class="btn-outline" ${(state.staff[s.id] || 0) > 0 ? "" : "disabled"} onclick="fireStaff('${s.id}')">-1</button></div></div>`).join("");
}

function renderTierUpgrade() {
  const next = GAME_DATA.tiers[state.tier + 1], el = document.getElementById("tier-upgrade-container");
  if (!next) { el.innerHTML = `<p class="muted">Zirvedesin: <strong>${getCurrentTier().name}</strong> 🏆</p>`; return; }
  const ok = state.reputation >= next.minReputation && state.merit >= next.minMerit;
  el.innerHTML = `<div class="item-card"><h3>${next.name}</h3><p>İtibar ${Math.round(state.reputation)}/${next.minReputation} • Liyakat ${Math.round(state.merit)}/${next.minMerit} • ${next.unlocks}</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">Sınıf Atla</button></div>`;
}

function renderBank() {
  const r = getCreditRating();
  document.getElementById("bank-status").innerHTML = `<div class="item-card"><p>Vadeli Mevduat: <strong class="text-emerald">${formatMoney(state.bankDeposit)}</strong> (+${formatMoney(getBankDailyInterest())}/gün)</p><p style="margin-top:4px;">Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p></div>`;
}

function renderGrants() { document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => { const owned = state.claimedGrants.includes(g.id), cost = Math.round(g.totalCost * (1 - g.subsidyRatio)), ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= cost; return `<div class="item-card"><h3>${g.title}</h3><p>Payın: <strong>${formatMoney(cost)}</strong></p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı" : "Başvur"}</button></div>`; }).join(""); }
function renderPolicies() { document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => `<div class="item-card"><h3>${cat.category}</h3>` + cat.options.map(opt => `<button class="${state.selectedPolicies[cat.id] === opt.id ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')"><strong>${opt.name}</strong><br/><span style="font-size:0.75rem;">${opt.summary}</span></button>`).join("") + `</div>`).join(""); }
function renderCrisisModal() { const m = document.getElementById("crisis-modal"); if (!state.activeCrisis) { m.classList.add("hidden"); return; } m.classList.remove("hidden"); document.getElementById("crisis-category").textContent = state.activeCrisis.category; document.getElementById("crisis-title").textContent = state.activeCrisis.title; document.getElementById("crisis-text").textContent = state.activeCrisis.text; document.getElementById("crisis-choices").innerHTML = state.activeCrisis.choices.map((c, i) => `<button class="choice-btn" onclick="resolveCrisis(${i})">${c.label}</button>`).join(""); }

function finishDay() {
  const mods = getModifiers(), inc = getIncomePerSec(), bTotals = getBranchTotals(), staffM = getStaffMultipliers(), deptM = getDepartmentMultipliers();
  state.revolvingFund -= inc.dailyExpense;
  const bankGain = getBankDailyInterest();
  if (bankGain > 0) { state.bankDeposit += bankGain; addLog(`🏦 Faiz: +${formatMoney(bankGain)}`); }
  const wearAmt = hasRes("res_low_wear") ? 2 : 4;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (lvl > 0) {
      state.deptCondition[d.id] = clamp((state.deptCondition[d.id] ?? 100) - wearAmt, 25, 100);
      if (hasRes("res_auto_repair") && state.deptCondition[d.id] < 60) {
        const repCost = Math.round((100 - state.deptCondition[d.id]) * 100 * lvl);
        if (state.revolvingFund >= repCost) { state.revolvingFund -= repCost; state.deptCondition[d.id] = 100; }
      }
    }
  }
  const stockMult = Math.max(0.35, 1 - getMicroLv("mu_barcode") * 0.08) * staffM.stockSaveMult * deptM.stockSaveMult;
  state.stock = clamp(state.stock - clamp(Math.round(inc.dailyPatients * 0.08 * stockMult), 1, 10), 0, 100);
  if ((state.staff.buyer || 0) > 0 && state.stock < 40) {
    const buyAmt = Math.min(60, 100 - state.stock), cost = Math.round(buyAmt * state.stockPricePerUnit * Math.max(0.55, (1 - state.staff.buyer * 0.05) * getStockDiscountMult()));
    if (state.revolvingFund >= cost) { state.revolvingFund -= cost; state.stock = clamp(state.stock + buyAmt, 0, 100); }
  }
  state.stockPricePerUnit = Math.round(70 + Math.random() * 100);
  if (state.debt <= 0) state.debtFreeDays = (state.debtFreeDays || 0) + 1;
  else state.debtFreeDays = 0;
  state.morale = clamp(state.morale + mods.dailyMorale + ((100 - state.investRatio) >= 35 ? 1.0 : -0.6), 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 0.8 : -0.6), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 65 ? 0.7 : 0), 0, 100);
  state.merit += (mods.meritPerDay + bTotals.meritPerDay) * mods.meritMult;
  state.ap += (2.0 + Math.floor((state.staff.doctor || 0) * 0.45)) * staffM.apMult;
  showToast(`Gün ${state.day} • Net: ${inc.dailyNet >= 0 ? "+" : ""}${formatMoney(inc.dailyNet)}`);
  state.day += 1;
  if (rushTimer <= 0 && Math.random() < 0.24) { rushTimer = 15; rushMultVal = 1.7; rushLabel = "🚑 AMBULANS KONVOYU! 1.7x Gelir"; addLog(rushLabel); }
  if (Math.random() < 0.12) state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  saveState(); renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  if (rushTimer > 0) rushTimer -= 1;
  const energyDrain = hasPerk("perk_night_shift") ? 0.8 : 1.0, teaMult = Math.max(0.45, 1 - getMicroLv("mu_tea_corner") * 0.06);
  state.energy = clamp(state.energy - (rushTimer > 0 ? 0.85 : 0.30) * energyDrain * teaMult * gameSpeed, 0, 100);
  if (hasRes("res_auto_coffee") && state.energy <= 30 && state.revolvingFund >= 2500) { state.revolvingFund -= 2500; state.energy = 100; }
  if (state.activeResearch) { state.activeResearch.remainingSec -= getResearchSpeed() * gameSpeed; if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); renderResearch(); }
  state.ap += getPassiveApPerSec() * gameSpeed;
  const inc = getIncomePerSec();
  const gained = inc.incomePerSec * gameSpeed;
  const spent = inc.expensePerSec * gameSpeed;
  state.revolvingFund += (gained - spent);
  state.totalEarned += gained;
  state.dayProgress += gameSpeed;
  if (activeCase) { caseTimer -= 1; if (caseTimer <= 0) { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 1.2, 0, 100); spawnNewCase(); } else renderTriage(); }
  if (state.dayProgress >= DAY_DURATION_SEC) { state.dayProgress %= DAY_DURATION_SEC; finishDay(); } else renderTopStats();
}

window.buyMicroUpgrade = function(id) { const mu = GAME_DATA.microUpgrades?.find(x => x.id === id); if (!mu) return; const lv = getMicroLv(id), cost = getMicroCost(mu); if (lv >= mu.maxLv || state.revolvingFund < cost) return; state.revolvingFund -= cost; state.microLv[id] = lv + 1; playTone(620, 0.09, "triangle"); spawnFloat(`💰 ${mu.name} +1`, "#34d399"); saveState(); renderAll(); };
window.startResearch = function(id) { const r = GAME_DATA.researches.find(x => x.id === id); if (!r || hasRes(id) || state.activeResearch || state.ap < r.apCost || state.merit < r.meritCost) return; state.ap -= r.apCost; state.merit -= r.meritCost; state.activeResearch = { id: r.id, remainingSec: r.durationSec, totalSec: r.durationSec }; saveState(); renderAll(); };
window.boostResearch = function() { if (!state.activeResearch || state.ap < 14) return; state.ap -= 14; state.activeResearch.remainingSec = Math.max(0, state.activeResearch.remainingSec - 30); if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); saveState(); renderAll(); };
window.upgradeRepeatable = function(id) { const r = GAME_DATA.repeatableResearches.find(x => x.id === id), lv = state.repeatableLv[id] || 0; if (!r || lv >= r.maxLv) return; const cost = Math.round(r.baseAp * Math.pow(r.growth, lv)); if (state.ap < cost) return; state.ap -= cost; state.repeatableLv[id] = lv + 1; saveState(); renderAll(); };
window.buyLease = function(id) { const l = GAME_DATA.leases.find(x => x.id === id); if (!l || state.revolvingFund < l.cost) return; state.revolvingFund -= l.cost; state.leases[id] = (state.leases[id] || 0) + 1; saveState(); renderAll(); };
window.buyPerk = function(id) { const p = GAME_DATA.adminPerks.find(x => x.id === id); if (!p || hasPerk(id) || state.merit < p.meritCost) return; state.merit -= p.meritCost; state.unlockedPerks.push(id); saveState(); renderAll(); };
window.handleTriage = function(choice, ev) { if (!activeCase) return; const x = ev?.clientX || window.innerWidth / 2, y = ev?.clientY || window.innerHeight * 0.4; if (choice === activeCase.correct) { state.combo += 1; state.maxCombo = Math.max(state.maxCombo, state.combo); state.triageSolved += 1; const reward = activeCase.reward * (activeCase.isVip ? 2.2 : 1) * (1 + state.tier * 0.45) * getPrestigeMult() * getComboMult() * (1 + getModifiers().triageBonus) * getRushMult(); state.revolvingFund += reward; state.totalEarned += reward; state.ap += activeCase.isVip ? 3.5 : 1.0; state.reputation = clamp(state.reputation + activeCase.rep, 0, 100); state.merit += activeCase.isVip ? 6 : 2
