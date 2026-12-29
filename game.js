// game.js - Hastane Yönetimi Idle Motoru (v14.2 Staff Multipliers + Bank Deposit)

const SAVE_KEY = "hastane_yonetimi_idle_v14_2";
const LEGACY_KEYS = ["hastane_yonetimi_idle_v14_1", "hastane_yonetimi_idle_v14", "hastane_yonetimi_idle_v13", "hastane_yonetimi_idle_v12", "hastane_yonetimi_idle_v11", "hastane_yonetimi_idle_v10"];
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
  ap: 10,
  activeResearch: null,
  completedResearches: [],
  repeatableLv: { rep_ap_lab: 0, rep_clinical_eff: 0, rep_lab_speed: 0 },
  microLv: {
    mu_triage_pad: 0, mu_barcode: 0, mu_tea_corner: 0,
    mu_desk: 0, mu_intern_ap: 0, mu_archive_merit: 0
  },
  leases: {},
  unlockedPerks: [],
  selectedChief: null,
  soundEnabled: true,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 12000 + prestigeCount * 20000,
  bankDeposit: 0,
  bankInterestRate: 0.14,
  debt: 0,
  creditScore: 20,
  satisfaction: 70,
  morale: 75,
  reputation: 40,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 115,
  investRatio: 60,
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
  logs: ["v14.2 Başladı: Personel çarpanları ve vadeli banka mevduatı aktif."],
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
      bankInterestRate: typeof p.bankInterestRate === "number" ? p.bankInterestRate : 0.14,
      energy: typeof p.energy === "number" ? p.energy : 100,
      ap: typeof p.ap === "number" ? p.ap : 10,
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

function getStaffMultipliers() {
  const doc = state.staff.doctor || 0;
  const nurse = state.staff.nurse || 0;
  const sup = state.staff.support || 0;
  const buyer = state.staff.buyer || 0;

  return {
    revMult: 1 + doc * 0.018 + nurse * 0.012 + sup * 0.008,
    apMult: 1 + buyer * 0.01,
    apPerSec: doc * 0.015,
    researchSpeedMult: 1 + doc * 0.05,
    stockSaveMult: Math.max(0.65, 1 - sup * 0.008)
  };
}

function getBankDailyInterest() {
  return (state.bankDeposit || 0) * (state.bankInterestRate || 0.14) / 30;
}

function getRevolvingMoraleMult() {
  const incentivePct = 100 - (state.investRatio ?? 60);
  if (incentivePct >= 50) return 1.08;
  if (incentivePct >= 40) return 1.03;
  if (incentivePct <= 20) return 0.94;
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
  if (lvl >= 5) m *= 1.35;
  if (lvl >= 10) m *= 1.65;
  if (lvl >= 20) m *= 2.1;
  return m;
}

function getDeptStaffingRatio(dept) {
  const lvl = state.departments[dept.id] || 0;
  if (lvl <= 0 || !dept.staffKey) return 1;
  const needed = Math.max(1, Math.ceil(lvl * (dept.staffPerDeptLv || 0.5)));
  const have = state.staff[dept.staffKey] || 0;
  return clamp(0.50 + (have / needed) * 0.50, 0.50, 1.0);
}

function getOverallStaffingRatio() {
  let sum = 0, cnt = 0;
  for (const d of GAME_DATA.departments) {
    if ((state.departments[d.id] || 0) > 0) {
      sum += getDeptStaffingRatio(d);
      cnt++;
    }
  }
  return cnt ? sum / cnt : 1;
}

function getPassiveApPerSec() {
  const labLv = state.repeatableLv.rep_ap_lab || 0;
  const perkAp = hasPerk("perk_regional_sevk") ? 0.05 : 0;
  const staffM = getStaffMultipliers();
  return (labLv * 0.06 + perkAp + getMicroLv("mu_intern_ap") * 0.02 + staffM.apPerSec) * staffM.apMult;
}

function getResearchSpeed() {
  const speedLv = state.repeatableLv.rep_lab_speed || 0;
  const staffM = getStaffMultipliers();
  return staffM.researchSpeedMult + speedLv * 0.07;
}

function getTriageDuration() {
  return (state.selectedChief === "emergency_chief" ? 19 : 15) + (hasRes("res_ai_triage") ? 3 : 0);
}

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  const isVip = Math.random() < 0.14;
  activeCase = { ...pick, isVip };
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

function getEnergyMult() {
  return state.energy >= 50 ? 1.0 : (state.energy >= 25 ? 0.82 : 0.62);
}

function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.4; }
function getRushMult() { return rushTimer > 0 ? rushMultVal : 1; }
function getComboMult() { return Math.min(1.8, 1 + (state.combo || 0) * 0.06); }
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
  return Math.round(city.upgradeBase * Math.pow(1.65, Math.max(0, lvl - 1)));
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
    ...GAME_DATA.rivals.map(r => ({
      name: r.name,
      score: Math.round(r.baseScore + state.tier * 6 + Math.sin(state.day / 5) * 3),
      isPlayer: false
    }))
  ].sort((a, b) => b.score - a.score);
}

function getDeptCostAtLevel(dept, lvl) {
  return Math.round(dept.baseCost * Math.pow(dept.costGrowth, lvl));
}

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
    const eff = (0.6 + cond * 0.4) * getDeptStaffingRatio(d) * getMilestoneMult(lvl);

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
    staffCap += count * s.capacityBonus;
    staffRev += count * s.revBonus;
    staffCost += count * s.dailySalary;
    staffMorale += count * s.moraleEffect;
  }
  return {
    totalCapacity: tier.dailyPatientsBase + deptCap * 0.45 + staffCap * 0.55,
    revPerPatient: tier.baseRevenuePerPatient + deptRev * 0.55 + staffRev * 0.45,
    extraDailyCost: deptCost + staffCost,
    staffMorale
  };
}

function getModifiers() {
  const ach = getAchievementBonuses();
  const effLv = state.repeatableLv.rep_clinical_eff || 0;
  const staffM = getStaffMultipliers();
  let revMult = getPrestigeMult() * staffM.revMult * (1 + ach.revBonus) * (1 + effLv * 0.04) * (state.selectedChief === "deputy_chief" ? 1.08 : 1) * getEnergyMult();
  if (hasRes("res_fast_track_pro")) revMult *= 1.10;
  if (hasPerk("perk_fast_permit")) revMult *= 1.06;
  if (hasPerk("perk_regional_sevk")) revMult *= 1.09;

  let costMult = state.selectedChief === "finance_chief" ? 0.88 : 1;
  let patMult = 1, dailyMorale = 0, meritPerDay = 1;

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
    revMult,
    costMult,
    patMult,
    dailyMorale,
    meritPerDay,
    triageBonus: ach.triageBonus + (hasRes("res_ai_triage") ? 0.12 : 0) + getMicroLv("mu_triage_pad") * 0.04
  };
}

function getIncomePerSec() {
  const mods = getModifiers();
  const hStats = getHospitalStats();
  const bTotals = getBranchTotals();
  const leaseNet = getLeaseDailyProfit();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirst = getLeagueStandings()[0].isPlayer;

  const dayMult = dayName === "Pazartesi" ? 1.15 : (dayName === "Cumartesi" || dayName === "Pazar" ? 0.85 : 1.0);
  const satFactor = 0.65 + (state.satisfaction / 100) * 0.55;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirst ? 1.12 : 1);
  const dailyGross = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult * getRevolvingMoraleMult();
  const dailyInvestShare = dailyGross * (state.investRatio / 100) + bTotals.dailyNet * 0.65 + leaseNet * 0.65;

  return {
    perSec: (dailyInvestShare / DAY_DURATION_SEC) * getRushMult(),
    dailyPatients: Math.round(dailyPatients),
    dailyGross: Math.round(dailyGross),
    dailyFixedCost: (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult
  };
}

function getManualClickGain() {
  const clickMult = 1 + getMicroLv("mu_desk") * 0.08;
  return Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult() * 0.45 * clickMult);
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
  const earned = getIncomePerSec().perSec * clampedSec * 0.45;
  const apGain = getPassiveApPerSec() * clampedSec * 0.45;

  if (state.activeResearch) {
    state.activeResearch.remainingSec -= clampedSec * getResearchSpeed();
    if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
  }
  if (earned > 5) {
    state.revolvingFund += earned;
    state.totalEarned += earned;
  }
  if (apGain > 0.2) state.ap += apGain;

  if (clampedSec >= 60 && earned > 10) {
    const mins = Math.floor(clampedSec / 60);
    const lowCond = Object.entries(state.deptCondition).filter(([id, c]) => (state.departments[id] || 0) > 0 && c < 80).length;
    const el = document.getElementById("offline-summary-text");
    if (el) {
      el.innerHTML = `Sen yokken geçen <strong>${mins} dakika</strong> boyunca hastanende <strong>+${formatMoney(earned)}</strong> gelir ve <strong>+${apGain.toFixed(1)} AP</strong> üretildi.${lowCond > 0 ? `<br/><br/>⚠️ <strong>${lowCond} bölüm</strong> bakım bekliyor.` : ""}`;
      document.getElementById("offline-modal").classList.remove("hidden");
    }
    addLog(`Çevrimdışı (${mins} dk): +${formatMoney(earned)}`);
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
  const mods = getModifiers();
  const vipMult = activeCase.isVip ? 2.0 : 1;
  const reward = activeCase.reward * vipMult * (1 + state.tier * 0.35) * getPrestigeMult() * getComboMult() * (1 + mods.triageBonus) * getRushMult();

  el.innerHTML = `
    <div class="triage-case" style="${activeCase.isVip ? "border-color: rgba(251,191,36,0.85);" : ""}">
      <div class="triage-header">
        <span class="triage-title">${activeCase.isVip ? "⭐ VIP • " : ""}${activeCase.title}</span>
        <span class="${activeCase.isVip ? "text-amber" : "text-emerald"}" style="font-size:0.82rem; font-weight:700;">+${formatMoney(reward)}${activeCase.isVip ? " +AP" : ""}</span>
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

function renderMicroUpgrades() {
  const el = document.getElementById("micro-upgrades-list");
  if (!el || !GAME_DATA.microUpgrades) return;
  el.innerHTML = GAME_DATA.microUpgrades.map(mu => {
    const lv = getMicroLv(mu.id);
    const cost = getMicroCost(mu);
    const maxed = lv >= mu.maxLv;
    const ok = !maxed && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${mu.name} <span class="text-emerald">(Lv ${lv}/${mu.maxLv})</span></h3>
        <p>${mu.desc}</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyMicroUpgrade('${mu.id}')">
          ${maxed ? "Maks Seviye" : `Al (${formatMoney(cost)})`}
        </button>
      </div>`;
  }).join("");
}

function renderResearch() {
  const spdLbl = document.getElementById("research-speed-label");
  if (spdLbl) spdLbl.textContent = `Hız: ${getResearchSpeed().toFixed(2)}x`;
  const apLbl = document.getElementById("passive-ap-label");
  if (apLbl) apLbl.textContent = `Pasif AP: +${getPassiveApPerSec().toFixed(3)}/sn • Kadro çarpanları aktif.`;

  const actBox = document.getElementById("active-research-box");
  if (state.activeResearch) {
    const r = GAME_DATA.researches.find(x => x.id === state.activeResearch.id);
    const pct = clamp(100 - (state.activeResearch.remainingSec / state.activeResearch.totalSec) * 100, 0, 100);
    actBox.innerHTML = `
      <div class="item-card" style="border-color: rgba(167,139,250,0.6);">
        <h3>⏳ ${r ? r.name : ""}</h3>
        <p>Kalan: <strong>${Math.max(1, Math.ceil(state.activeResearch.remainingSec / getResearchSpeed()))} sn</strong></p>
        <div class="progress-bar" style="margin-top:6px;"><div class="progress-fill bg-purple" style="width:${pct}%"></div></div>
        <button class="btn-outline" style="width:100%; margin-top:8px;" ${state.ap >= 14 ? "" : "disabled"} onclick="boostResearch()">⚡ -30 sn (14 AP)</button>
      </div>`;
  } else actBox.innerHTML = "";

  document.getElementById("research-list").innerHTML = GAME_DATA.researches.map(r => {
    const done = hasRes(r.id);
    const running = state.activeResearch && state.activeResearch.id === r.id;
    const canStart = !done && !state.activeResearch && state.ap >= r.apCost && state.merit >= r.meritCost;
    return `
      <div class="item-card" style="${done ? "border-color: rgba(52,211,153,0.5);" : ""}">
        <h3>${done ? "✅" : "🔬"} ${r.name} <span class="text-purple" style="font-size:0.74rem;">[${r.branch}]</span></h3>
        <p>${r.desc}</p>
        <p style="margin-top:4px;"><strong>${r.apCost} AP</strong> • <strong>${r.meritCost} Liyakat</strong> • ${r.durationSec} sn</p>
        <button class="${done ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" ${canStart ? "" : "disabled"} onclick="startResearch('${r.id}')">
          ${done ? "Tamamlandı" : (running ? "Sürüyor..." : "Başlat")}
        </button>
      </div>`;
  }).join("");

  document.getElementById("repeatable-research-list").innerHTML = GAME_DATA.repeatableResearches.map(r => {
    const lv = state.repeatableLv[r.id] || 0;
    const cost = Math.round(r.baseAp * Math.pow(r.growth, lv));
    const ok = lv < r.maxLv && state.ap >= cost;
    return `
      <div class="item-card">
        <h3>${r.name} <span class="text-purple">(Lv ${lv}/${r.maxLv})</span></h3>
        <p>${r.desc}</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="upgradeRepeatable('${r.id}')">${lv >= r.maxLv ? "Maks" : `Geliştir (${cost} AP)`}</button>
      </div>`;
  }).join("");
}

function renderLeases() {
  document.getElementById("leases-list").innerHTML = GAME_DATA.leases.map(l => {
    const count = state.leases[l.id] || 0;
    return `
      <div class="item-card">
        <h3>${l.name} <span class="text-emerald">(${count})</span></h3>
        <p>${l.desc} • +${formatMoney((l.dailyProfit * 0.65) / DAY_DURATION_SEC)}/sn</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= l.cost ? "" : "disabled"} onclick="buyLease('${l.id}')">Kirala (${formatMoney(l.cost)})</button>
      </div>`;
  }).join("");
}

function renderPerks() {
  document.getElementById("perks-list").innerHTML = GAME_DATA.adminPerks.map(p => {
    const owned = hasPerk(p.id);
    const ok = !owned && state.merit >= p.meritCost;
    return `
      <div class="item-card">
        <h3>${p.name} ${owned ? "✅" : ""}</h3>
        <p>${p.desc}</p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyPerk('${p.id}')">${owned ? "Aktif" : `Al (${p.meritCost} Liyakat)`}</button>
      </div>`;
  }).join("");
}

function renderTopStats() {
  const tier = getCurrentTier();
  const rating = getCreditRating();
  const inc = getIncomePerSec();
  const staffingPct = Math.round(getOverallStaffingRatio() * 100);

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  document.getElementById("stat-per-sec").textContent = `+${formatMoney(idlePaused ? 0 : inc.perSec * gameSpeed)}`;
  document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";

  const stEl = document.getElementById("stat-staffing");
  if (stEl) {
    stEl.textContent = `%${staffingPct}`;
    stEl.className = staffingPct >= 85 ? "text-emerald" : (staffingPct >= 60 ? "text-amber" : "text-red");
  }

  const eBar = document.getElementById("bar-energy");
  const eLbl = document.getElementById("energy-label");
  if (eBar && eLbl) {
    const en = Math.round(state.energy);
    eBar.style.width = `${en}%`;
    eBar.className = `progress-fill ${en >= 50 ? "bg-emerald" : (en >= 25 ? "bg-amber" : "bg-red")}`;
    eLbl.textContent = `%${en} • Kadro Verimi: %${staffingPct}`;
  }

  const buyerEl = document.getElementById("auto-buyer-status");
  if (buyerEl) buyerEl.textContent = (state.staff.buyer || 0) > 0 ? `Oto Stok: Aktif (${state.staff.buyer})` : "Oto Stok: Kapalı";

  const rushBanner = document.getElementById("rush-banner");
  if (rushTimer > 0) {
    rushBanner.classList.remove("hidden");
    document.getElementById("rush-title").textContent = rushLabel;
    document.getElementById("rush-timer").textContent = `${rushTimer}s`;
  } else rushBanner.classList.add("hidden");

  document.getElementById("stat-general-budget").textContent = formatMoney(state.generalBudget);
  document.getElementById("bar-general").style.width = `${clamp((state.generalBudget / tier.baseGeneralBudget) * 100, 0, 100)}%`;
  document.getElementById("stat-revolving").textContent = formatMoney(state.revolvingFund);
  document.getElementById("stat-credit-grade").textContent = `Kredi Notu: ${rating.grade}`;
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
  renderTopStats();
  renderTriage();
  renderMicroUpgrades();
  renderResearch();
  renderLeases();
  renderPerks();
  const priceTag = state.stockPricePerUnit <= 95 ? "📉 İNDİRİM" : (state.stockPricePerUnit >= 155 ? "📈 PAHALI" : "Normal");
  document.getElementById("stock-market-info").textContent = `Fiyat: ${state.stockPricePerUnit} ₺ (${priceTag}) • Stok: %${Math.round(state.stock)}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");

  const statBox = document.getElementById("stats-summary-box");
  if (statBox) {
    statBox.innerHTML = `<p>Toplam: <strong class="text-emerald">${formatMoney(state.totalEarned)}</strong> • Triyaj: <strong>${state.triageSolved}</strong> • Maks Combo: <strong class="text-amber">x${state.maxCombo}</strong></p>`;
  }

  renderPrestige();
  renderMapAndBranches();
  renderChiefs();
  renderAchievements();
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

function renderChiefs() {
  document.getElementById("chiefs-list").innerHTML = GAME_DATA.chiefs.map(c => {
    const sel = state.selectedChief === c.id;
    return `<div class="item-card" style="${sel ? "border-color: rgba(52,211,153,0.6);" : ""}"><h3>${c.name} ${sel ? "✅" : ""}</h3><p>${c.desc}</p><button class="${sel ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" onclick="selectChief('${c.id}')">${sel ? "Görevde" : `Ata (${c.bonusText})`}</button></div>`;
  }).join("");
}

function renderAchievements() {
  document.getElementById("achievements-list").innerHTML = GAME_DATA.achievements.map(a => {
    const ok = a.check(state);
    return `<div class="item-card" style="${ok ? "border-color: rgba(251,191,36,0.55);" : "opacity:0.65;"}"><h3>${ok ? "🏅" : "🔒"} ${a.name}</h3><p>${a.desc}</p></div>`;
  }).join("");
}

function renderPrestige() {
  const reqCash = 1200000 * (state.prestigeCount + 1);
  const reqMerit = 650 * (state.prestigeCount + 1);
  const canPrestige = state.tier >= 2 && state.revolvingFund >= reqCash && state.merit >= reqMerit;
  document.getElementById("prestige-container").innerHTML = `<div class="item-card"><h3>Holding Lv ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(1)})</span></h3><p>Şart: Tier 2, ${formatMoney(reqCash)}, ${reqMerit} Liyakat.</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${canPrestige ? "" : "disabled"} onclick="doPrestige()">${canPrestige ? "Holding Kur (+%40)" : "Kilitli"}</button></div>`;
}

function renderMapAndBranches() {
  const lockMsg = document.getElementById("branches-lock-msg");
  const area = document.getElementById("branches-unlocked-area");
  if (state.tier < 1) {
    lockMsg.innerHTML = `<div class="item-card"><p>🔒 Harita <strong>İlçe Devlet Hastanesi</strong> (Tier 1) ile açılır. (İtibar: ${Math.round(state.reputation)}/58 • Liyakat: ${Math.round(state.merit)}/160)</p></div>`;
    area.style.display = "none";
    return;
  }
  lockMsg.innerHTML = "";
  area.style.display = "block";
  const bTotals = getBranchTotals();
  document.getElementById("branches-summary").innerHTML = `<div style="display:flex; justify-content:space-between;"><div><strong>Şube:</strong> ${bTotals.count}/${GAME_DATA.cities.length}</div><div class="text-emerald"><strong>+${formatMoney((bTotals.dailyNet * 0.65) / DAY_DURATION_SEC)}</strong>/sn</div></div>`;

  const izmir = GAME_DATA.cities[0];
  let linksSvg = "", pinsSvg = "";
  for (const c of GAME_DATA.cities) {
    if (c.id !== "izmir" && (state.branchLevels[c.id] || 0) > 0) linksSvg += `<line class="map-link" x1="${izmir.x}" y1="${izmir.y}" x2="${c.x}" y2="${c.y}" />`;
    const lvl = state.branchLevels[c.id] || 0;
    const isSel = state.selectedCityId === c.id;
    pinsSvg += `<g class="map-pin" onclick="selectCity('${c.id}')">${lvl > 0 ? `<circle class="map-pulse" cx="${c.x}" cy="${c.y}" r="8" />` : ""}${isSel ? `<circle class="map-pin-ring" cx="${c.x}" cy="${c.y}" r="14" stroke="#38bdf8" />` : ""}<circle cx="${c.x}" cy="${c.y}" r="${lvl > 0 ? 8 : 6.5}" fill="${lvl > 0 ? "#34d399" : "#64748b"}" stroke="#0f172a" stroke-width="2" /><text class="map-pin-label" x="${c.x}" y="${c.y - 13}">${c.name.split(" ")[0]}${lvl > 0 ? " L" + lvl : ""}</text></g>`;
  }
  document.getElementById("map-links").innerHTML = linksSvg;
  document.getElementById("map-pins").innerHTML = pinsSvg;

  const selCity = GAME_DATA.cities.find(x => x.id === state.selectedCityId) || izmir;
  const selLvl = state.branchLevels[selCity.id] || 0;
  const upgCost = getBranchUpgradeCost(selCity);
  document.getElementById("selected-city-card").innerHTML = `<h3>📍 ${selCity.name} ${selLvl > 0 ? `— Lv ${selLvl}` : ""}</h3><p>${selCity.perk}</p>` +
    (selLvl === 0
      ? `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Aç (${formatMoney(selCity.openCost)})</button>`
      : `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Yükselt → Lv ${selLvl + 1} (${formatMoney(upgCost)})</button>`);
}

function renderPR() { document.getElementById("pr-list").innerHTML = GAME_DATA.prCampaigns.map(c => `<div class="item-card"><h3>${c.name}</h3><p>${c.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= c.cost ? "" : "disabled"} onclick="runPR('${c.id}')">${formatMoney(c.cost)}</button></div>`).join(""); }
function renderTechs() { document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => { const owned = state.unlockedTechs.includes(t.id); const ok = state.tier >= (t.minTier || 0); return `<div class="item-card"><h3>${t.name} ${owned ? "✅" : (!ok ? "🔒" : "")}</h3><p>${t.desc}</p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && ok && state.revolvingFund >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : formatMoney(t.cost)}</button></div>`; }).join(""); }
function renderRivals() { document.getElementById("rivals-list").innerHTML = getLeagueStandings().map((r, i) => `<div class="item-card" style="${r.isPlayer ? "border-color: rgba(52,211,153,0.6);" : ""}"><div style="display:flex; justify-content:space-between;"><strong>#${i + 1} ${r.name}</strong><span>${r.score}</span></div></div>`).join(""); }
function renderMissions() { const pending = GAME_DATA.missions.filter(m => !state.claimedMissions.includes(m.id)).slice(0, 1); document.getElementById("missions-list").innerHTML = pending.length ? pending.map(m => { const done = m.check(state); return `<div class="item-card"><h3>${m.title}</h3><p>${m.desc} (+${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p><button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">${done ? "Topla!" : "Sürüyor"}</button></div>`; }).join("") : `<p class="muted">Tamamlandı 🏆</p>`; }

function renderDepartments() {
  document.getElementById("departments-list").innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cond = Math.round(state.deptCondition[d.id] ?? 100);
    const ratio = Math.round(getDeptStaffingRatio(d) * 100);
    const cost1 = getDeptCostAtLevel(d, lvl);
    const bulk5 = getDeptBulkCost(d, 5);
    const repairCost = Math.round((100 - cond) * 150 * Math.max(1, lvl));
    const specs = GAME_DATA.specializations[d.id];
    const chosenSpecId = state.deptSpec[d.id];
    let specHtml = "";
    if (specs && lvl >= 3) {
      specHtml = chosenSpecId
        ? `<div class="sub-info text-emerald" style="margin-top:6px;">🌿 ${specs.find(x => x.id === chosenSpecId)?.name || ""}</div>`
        : `<div class="btn-row" style="margin-top:6px;">` + specs.map(sp => `<button class="btn-outline" style="font-size:0.74rem;" onclick="chooseSpec('${d.id}','${sp.id}')">🌿 ${sp.name}</button>`).join("") + `</div>`;
    }
    const staffLabel = d.staffKey ? ` • Kadro Verimi: <strong class="${ratio < 75 ? "text-amber" : "text-emerald"}">%${ratio}</strong>` : "";
    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc}${staffLabel}</p>
        ${lvl > 0 ? `<div style="margin:6px 0;"><span class="sub-info">Kondisyon: %${cond}</span><div class="progress-bar"><div class="progress-fill ${cond > 60 ? "bg-emerald" : "bg-amber"}" style="width:${cond}%"></div></div></div>` : ""}
        ${specHtml}
        <div class="btn-row">
          <button class="btn-secondary" ${lvl < d.maxLevel && state.revolvingFund >= cost1 ? "" : "disabled"} onclick="upgradeDept('${d.id}', 1)">${lvl >= d.maxLevel ? "Maks" : `+1 (${formatMoney(cost1)})`}</button>
          ${lvl < d.maxLevel && bulk5.actualCount > 1 ? `<button class="btn-outline" ${state.revolvingFund >= bulk5.total ? "" : "disabled"} onclick="upgradeDept('${d.id}', ${bulk5.actualCount})">+${bulk5.actualCount} (${formatMoney(bulk5.total)})</button>` : ""}
          ${lvl > 0 && cond < 95 ? `<button class="btn-outline" ${state.revolvingFund >= repairCost ? "" : "disabled"} onclick="repairDept('${d.id}')">🔧 (${formatMoney(repairCost)})</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

function renderStaff() {
  const m = getStaffMultipliers();
  document.getElementById("staff-list").innerHTML =
    `<div class="item-card" style="margin-bottom:8px; border-color: rgba(56,189,248,0.4);"><p><strong>Kadro Çarpanları:</strong> Gelir x${m.revMult.toFixed(2)} • Ar-Ge x${m.researchSpeedMult.toFixed(2)} • AP x${m.apMult.toFixed(2)} (+${m.apPerSec.toFixed(2)}/sn) • Stok x${m.stockSaveMult.toFixed(2)}</p></div>` +
    GAME_DATA.staffTypes.map(s => {
      const count = state.staff[s.id] || 0;
      return `<div class="item-card"><h3>${s.name} <span class="text-emerald">(${count})</span></h3><p>${s.desc} • Maaş: ${formatMoney(s.dailySalary)}/gün</p><div class="btn-row"><button class="btn-secondary" ${state.revolvingFund >= s.hireCost ? "" : "disabled"} onclick="hireStaff('${s.id}')">İşe Al (${formatMoney(s.hireCost)})</button><button class="btn-outline" ${count > 0 ? "" : "disabled"} onclick="fireStaff('${s.id}')">-1</button></div></div>`;
    }).join("");
}

function renderTierUpgrade() {
  const next = GAME_DATA.tiers[state.tier + 1];
  const el = document.getElementById("tier-upgrade-container");
  if (!next) { el.innerHTML = `<p class="muted">Zirvedesin: <strong>${getCurrentTier().name}</strong> 🏆</p>`; return; }
  const ok = state.reputation >= next.minReputation && state.merit >= next.minMerit;
  el.innerHTML = `<div class="item-card"><h3>${next.name}</h3><p>İtibar ${Math.round(state.reputation)}/${next.minReputation} • Liyakat ${Math.round(state.merit)}/${next.minMerit}</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">${ok ? "Sınıf Atla!" : "Kilitli"}</button></div>`;
}

function renderBank() {
  const r = getCreditRating();
  const dailyInterest = getBankDailyInterest();
  document.getElementById("bank-status").innerHTML = `
    <div class="item-card">
      <p>Vadeli Mevduat: <strong class="text-emerald">${formatMoney(state.bankDeposit)}</strong> • Faiz: %${Math.round(state.bankInterestRate * 100)}/ay (+${formatMoney(dailyInterest)}/gün)</p>
      <p style="margin-top:4px;">Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p>
    </div>`;
}

function renderGrants() { document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => { const owned = state.claimedGrants.includes(g.id); const cost = Math.round(g.totalCost * (1 - g.subsidyRatio)); const ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= cost; return `<div class="item-card"><h3>${g.title}</h3><p>Payın: <strong>${formatMoney(cost)}</strong></p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı ✓" : "Başvur"}</button></div>`; }).join(""); }
function renderPolicies() { document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => `<div class="item-card"><h3>${cat.category}</h3>` + cat.options.map(opt => `<button class="${state.selectedPolicies[cat.id] === opt.id ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')"><strong>${opt.name}</strong><br/><span style="font-size:0.75rem;">${opt.summary}</span></button>`).join("") + `</div>`).join(""); }
function renderCrisisModal() { const m = document.getElementById("crisis-modal"); if (!state.activeCrisis) { m.classList.add("hidden"); return; } m.classList.remove("hidden"); document.getElementById("crisis-category").textContent = state.activeCrisis.category; document.getElementById("crisis-title").textContent = state.activeCrisis.title; document.getElementById("crisis-text").textContent = state.activeCrisis.text; document.getElementById("crisis-choices").innerHTML = state.activeCrisis.choices.map((c, i) => `<button class="choice-btn" onclick="resolveCrisis(${i})">${c.label}</button>`).join(""); }

function finishDay() {
  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();
  const inc = getIncomePerSec();
  const bTotals = getBranchTotals();
  const staffM = getStaffMultipliers();

  if (state.generalBudget >= inc.dailyFixedCost) state.generalBudget -= inc.dailyFixedCost;
  else { state.revolvingFund -= (inc.dailyFixedCost - state.generalBudget); state.generalBudget = 0; }

  const bankGain = getBankDailyInterest();
  if (bankGain > 0) {
    state.bankDeposit += bankGain;
    addLog(`🏦 Banka faiz getirisi: +${formatMoney(bankGain)}`);
  }

  const wearAmt = hasRes("res_low_wear") ? 2 : 4;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (lvl > 0) {
      state.deptCondition[d.id] = clamp((state.deptCondition[d.id] ?? 100) - wearAmt, 25, 100);
      if (hasRes("res_auto_repair") && state.deptCondition[d.id] < 60) {
        const repCost = Math.round((100 - state.deptCondition[d.id]) * 120 * lvl);
        if (state.revolvingFund >= repCost) { state.revolvingFund -= repCost; state.deptCondition[d.id] = 100; }
      }
    }
  }

  const stockMult = Math.max(0.4, 1 - getMicroLv("mu_barcode") * 0.06) * staffM.stockSaveMult;
  state.stock = clamp(state.stock - clamp(Math.round(inc.dailyPatients * 0.1 * stockMult), 1, 12), 0, 100);
  if ((state.staff.buyer || 0) > 0 && state.stock < 40) {
    const buyAmt = Math.min(60, 100 - state.stock);
    const cost = Math.round(buyAmt * state.stockPricePerUnit * Math.max(0.65, (1 - state.staff.buyer * 0.05) * (hasRes("res_bulk_buy") ? 0.85 : 1)));
    if (state.revolvingFund >= cost) { state.revolvingFund -= cost; state.stock = clamp(state.stock + buyAmt, 0, 100); addLog(`📦 Oto stok +%${buyAmt}`); }
  }
  state.stockPricePerUnit = Math.round(75 + Math.random() * 110);

  if (state.debt > 0) { state.revolvingFund -= (state.debt * rating.interestRate) / 365; state.debtFreeDays = 0; }
  else state.debtFreeDays = (state.debtFreeDays || 0) + 1;

  state.morale = clamp(state.morale + mods.dailyMorale + ((100 - state.investRatio) >= 40 ? 0.8 : -1), 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 0.6 : -0.8), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 68 ? 0.5 : 0), 0, 100);
  const meritMult = 1 + getMicroLv("mu_archive_merit") * 0.05;
  state.merit += (mods.meritPerDay + bTotals.meritPerDay) * meritMult;
  state.ap += (1.5 + Math.floor((state.staff.doctor || 0) * 0.35)) * staffM.apMult;

  showToast(`Gün ${state.day} • Gider: -${formatMoney(inc.dailyFixedCost)}`);
  state.day += 1;
  if (state.day % 30 === 1) state.generalBudget = tier.baseGeneralBudget;

  if (rushTimer <= 0 && Math.random() < 0.20) {
    rushTimer = 15; rushMultVal = 1.6; rushLabel = "🚑 AMBULANS KONVOYU! 1.6x Gelir";
    addLog(rushLabel);
  }
  if (Math.random() < 0.14) state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  saveState(); renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  if (rushTimer > 0) rushTimer -= 1;

  const energyDrain = hasPerk("perk_night_shift") ? 0.8 : 1.0;
  const teaMult = Math.max(0.5, 1 - getMicroLv("mu_tea_corner") * 0.05);
  state.energy = clamp(state.energy - (rushTimer > 0 ? 0.9 : 0.35) * energyDrain * teaMult * gameSpeed, 0, 100);
  if (hasRes("res_auto_coffee") && state.energy <= 30 && state.revolvingFund >= 2500) {
    state.revolvingFund -= 2500; state.energy = 100; addLog("☕ Oto mola verildi.");
  }

  if (state.activeResearch) {
    state.activeResearch.remainingSec -= getResearchSpeed() * gameSpeed;
    if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
    renderResearch();
  }

  state.ap += getPassiveApPerSec() * gameSpeed;
  const gained = getIncomePerSec().perSec * gameSpeed;
  state.revolvingFund += gained;
  state.totalEarned += gained;
  state.dayProgress += gameSpeed;

  if (activeCase) {
    caseTimer -= 1;
    if (caseTimer <= 0) { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 1.5, 0, 100); spawnNewCase(); }
    else renderTriage();
  }

  if (state.dayProgress >= DAY_DURATION_SEC) { state.dayProgress %= DAY_DURATION_SEC; finishDay(); }
  else renderTopStats();
}

window.buyMicroUpgrade = function(id) {
  const mu = GAME_DATA.microUpgrades?.find(x => x.id === id);
  if (!mu) return;
  const lv = getMicroLv(id);
  if (lv >= mu.maxLv) return;
  const cost = getMicroCost(mu);
  if (state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.microLv[id] = lv + 1;
  playTone(620, 0.09, "triangle");
  spawnFloat(`🧩 ${mu.name} +1`, "#34d399");
  saveState(); renderAll();
};

window.startResearch = function(id) { const r = GAME_DATA.researches.find(x => x.id === id); if (!r || hasRes(id) || state.activeResearch || state.ap < r.apCost || state.merit < r.meritCost) return; state.ap -= r.apCost; state.merit -= r.meritCost; state.activeResearch = { id: r.id, remainingSec: r.durationSec, totalSec: r.durationSec }; saveState(); renderAll(); };
window.boostResearch = function() { if (!state.activeResearch || state.ap < 14) return; state.ap -= 14; state.activeResearch.remainingSec = Math.max(0, state.activeResearch.remainingSec - 30); if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); saveState(); renderAll(); };
window.upgradeRepeatable = function(id) { const r = GAME_DATA.repeatableResearches.find(x => x.id === id); const lv = state.repeatableLv[id] || 0; if (!r || lv >= r.maxLv) return; const cost = Math.round(r.baseAp * Math.pow(r.growth, lv)); if (state.ap < cost) return; state.ap -= cost; state.repeatableLv[id] = lv + 1; saveState(); renderAll(); };
window.buyLease = function(id) { const l = GAME_DATA.leases.find(x => x.id === id); if (!l || state.revolvingFund < l.cost) return; state.revolvingFund -= l.cost; state.leases[id] = (state.leases[id] || 0) + 1; saveState(); renderAll(); };
window.buyPerk = function(id) { const p = GAME_DATA.adminPerks.find(x => x.id === id); if (!p || hasPerk(id) || state.merit < p.meritCost) return; state.merit -= p.meritCost; state.unlockedPerks.push(id); saveState(); renderAll(); };
window.chooseSpec = function(deptId, specId) { state.deptSpec[deptId] = specId; saveState(); renderAll(); };
window.handleTriage = function(choice, ev) {
  if (!activeCase) return;
  const x = ev?.clientX || window.innerWidth / 2, y = ev?.clientY || window.innerHeight * 0.4;
  if (choice === activeCase.correct) {
    state.combo += 1; state.maxCombo = Math.max(state.maxCombo, state.combo); state.triageSolved += 1;
    const reward = activeCase.reward * (activeCase.isVip ? 2.0 : 1) * (1 + state.tier * 0.35) * getPrestigeMult() * getComboMult() * (1 + getModifiers().triageBonus) * getRushMult();
    state.revolvingFund += reward; state.totalEarned += reward; state.ap += activeCase.isVip ? 3 : 0.8;
    state.reputation = clamp(state.reputation + activeCase.rep, 0, 100); state.merit += activeCase.isVip ? 5 : 2;
    spawnFloat(`+${formatMoney(reward)}`, activeCase.isVip ? "#fbbf24" : "#34d399", x, y);
  } else { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 2, 0, 100); spawnFloat("Yanlış!", "#f87171", x, y); }
  saveState(); renderTopStats(); spawnNewCase();
};
window.selectChief = function(id) { state.selectedChief = id; saveState(); renderAll(); };
window.repairDept = function(id) { const lvl = state.departments[id] || 0; const cond = state.deptCondition[id] ?? 100; const cost = Math.round((100 - cond) * 150 * Math.max(1, lvl)); if (state.revolvingFund < cost) return; state.revolvingFund -= cost; state.deptCondition[id] = 100; saveState(); renderAll(); };
window.selectCity = function(id) { state.selectedCityId = id; renderMapAndBranches(); };
window.openBranch = function(id) { const c = GAME_DATA.cities.find(x => x.id === id); if (!c || (state.branchLevels[id] || 0) > 0 || state.revolvingFund < c.openCost) return; state.revolvingFund -= c.openCost; state.branchLevels[id] = 1; state.reputation = clamp(state.reputation + c.repBonus, 0, 100); saveState(); renderAll(); };
window.upgradeBranch = function(id) { const c = GAME_DATA.cities.find(x => x.id === id); const lvl = state.branchLevels[id] || 0; const cost = getBranchUpgradeCost(c); if (!c || lvl <= 0 || state.revolvingFund < cost) return; state.revolvingFund -= cost; state.branchLevels[id] = lvl + 1; saveState(); renderAll(); };
window.doPrestige = function() { const reqCash = 1200000 * (state.prestigeCount + 1); const reqMerit = 650 * (state.prestigeCount + 1); if (state.tier < 2 || state.revolvingFund < reqCash || state.merit < reqMerit || !confirm("Holding kurulsun mu?")) return; state = defaultState(state.prestigeCount + 1); saveState(); renderAll(); };
window.runPR = function(id) { const c = GAME_DATA.prCampaigns.find(x => x.id === id); if (!c || state.revolvingFund < c.cost) return; state.revolvingFund -= c.cost; state.reputation = clamp(state.reputation + c.rep, 0, 100); state.satisfaction = clamp(state.satisfaction + c.sat, 0, 100); state.merit += c.merit; saveState(); renderAll(); };
window.buyTech = function(id) { const t = GAME_DATA.technologies.find(x => x.id === id); if (!t || state.unlockedTechs.includes(id) || state.revolvingFund < t.cost || state.tier < (t.minTier || 0)) return; state.revolvingFund -= t.cost; state.unlockedTechs.push(id); state.reputation = clamp(state.reputation + (t.rep || 0), 0, 100); saveState(); renderAll(); };
window.buyStock = function(amount) { const needed = Math.min(amount, 100 - state.stock); if (needed <= 0) return; const cost = Math.round(needed * state.stockPricePerUnit * (hasRes("res_bulk_buy") ? 0.85 : 1)); if (state.revolvingFund < cost) return; state.revolvingFund -= cost; state.stock = clamp(state.stock + needed, 0, 100); saveState(); renderAll(); };
window.upgradeDept = function(id, count = 1) { const d = GAME_DATA.departments.find(x => x.id === id); const bulk = getDeptBulkCost(d, count); if (bulk.actualCount <= 0 || state.revolvingFund < bulk.total) return; state.revolvingFund -= bulk.total; state.departments[id] = (state.departments[id] || 0) + bulk.actualCount; state.deptCondition[id] = 100; saveState(); renderAll(); };
window.hireStaff = function(id) { const s = GAME_DATA.staffTypes.find(x => x.id === id); if (state.revolvingFund < s.hireCost) return; state.revolvingFund -= s.hireCost; state.staff[id] = (state.staff[id] || 0) + 1; saveState(); renderAll(); };
window.fireStaff = function(id) { if ((state.staff[id] || 0) <= 0) return; state.staff[id] -= 1; saveState(); renderAll(); };
window.claimMission = function(id) { const m = GAME_DATA.missions.find(x => x.id === id); if (!m || state.claimedMissions.includes(id) || !m.check(state)) return; state.claimedMissions.push(id); state.revolvingFund += m.rewardRevolving; state.merit += m.rewardMerit; saveState(); renderAll(); };
window.resolveCrisis = function(idx) { const ef = state.activeCrisis.choices[idx].effect || {}; if (ef.revolving) state.revolvingFund += ef.revolving; if (ef.satisfaction) state.satisfaction = clamp(state.satisfaction + ef.satisfaction, 0, 100); if (ef.morale) state.morale = clamp(state.morale + ef.morale, 0, 100); if (ef.reputation) state.reputation = clamp(state.reputation + ef.reputation, 0, 100); if (ef.merit) state.merit += ef.merit; if (ef.ap) state.ap += ef.ap; state.activeCrisis = null; saveState(); renderAll(); };
window.upgradeTier = function() { const next = GAME_DATA.tiers[state.tier + 1]; if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return; state.tier += 1; state.generalBudget = next.baseGeneralBudget; saveState(); renderAll(); };
window.claimGrant = function(id) { const g = GAME_DATA.grants.find(x => x.id === id); const cost = Math.round(g.totalCost * (1 - g.subsidyRatio)); if (state.claimedGrants.includes(id) || state.revolvingFund < cost) return; state.revolvingFund -= cost; state.claimedGrants.push(id); if (g.effects.meritBonus) state.merit += g.effects.meritBonus; saveState(); renderAll(); };
window.selectPolicy = function(catId, optId) { state.selectedPolicies[catId] = optId; saveState(); renderAll(); };

document.addEventListener("DOMContentLoaded", () => {
  applyElapsedOffline(Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000));
  spawnNewCase(); renderAll();
  setInterval(gameTick, 1000); setInterval(saveState, 10000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { applyElapsedOffline(Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000)); saveState(); renderAll(); }
    else saveState();
  });

  document.getElementById("btn-close-offline")?.addEventListener("click", () => document.getElementById("offline-modal").classList.add("hidden"));
  document.getElementById("btn-export-save")?.addEventListener("click", () => navigator.clipboard?.writeText(btoa(unescape(encodeURIComponent(JSON.stringify(state))))).then(() => showToast("💾 Kopyalandı!")));
  document.getElementById("btn-download-save")?.addEventListener("click", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })); a.download = `hastane-v14.2-gun-${state.day}.json`; a.click(); });
  document.getElementById("btn-import-save")?.addEventListener("click", () => { const raw = prompt("Yedek:"); if (!raw) return; try { const t = raw.trim(); state = { ...defaultState(), ...(t.startsWith("{") ? JSON.parse(t) : JSON.parse(decodeURIComponent(escape(atob(t))))) }; saveState(); renderAll(); } catch (e) { alert("Geçersiz kayıt!"); } });
  document.getElementById("btn-coffee-break")?.addEventListener("click", () => { if (state.revolvingFund < 2500) return; state.revolvingFund -= 2500; state.energy = 100; saveState(); renderTopStats(); });
  document.getElementById("btn-manual-treat")?.addEventListener("click", (e) => { const gain = getManualClickGain(); state.revolvingFund += gain; state.totalEarned += gain; state.totalClicks += 1; if (state.totalClicks % 12 === 0) state.ap += 1; spawnFloat(`+${formatMoney(gain)}`, "#34d399", e.clientX, e.clientY); renderTopStats(); });
  document.getElementById("btn-sound")?.addEventListener("click", () => { state.soundEnabled = !state.soundEnabled; saveState(); renderTopStats(); });
  document.getElementById("btn-speed")?.addEventListener("click", (e) => { gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 3 : 1); e.target.textContent = `${gameSpeed}x`; renderTopStats(); });
  document.getElementById("btn-toggle-idle")?.addEventListener("click", (e) => { idlePaused = !idlePaused; e.target.textContent = idlePaused ? "▶" : "⏸"; renderTopStats(); });
  document.getElementById("btn-buy-stock-25")?.addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max")?.addEventListener("click", () => buyStock(100));
  document.getElementById("btn-reset")?.addEventListener("click", () => { if (!confirm("Sıfırlansın mı?")) return; localStorage.removeItem(SAVE_KEY); state = defaultState(); spawnNewCase(); renderAll(); });
  document.getElementById("revolving-slider")?.addEventListener("input", (e) => { state.investRatio = Number(e.target.value); updateRevolvingLabels(); renderTopStats(); saveState(); });
  document.getElementById("btn-deposit-bank")?.addEventListener("click", () => { const amt = Math.min(25000, state.revolvingFund); if (amt <= 0) return; state.revolvingFund -= amt; state.bankDeposit += amt; addLog(`🏦 Bankaya yatırıldı: ${formatMoney(amt)}`); saveState(); renderAll(); });
  document.getElementById("btn-withdraw-bank")?.addEventListener("click", () => { const amt = Math.min(25000, state.bankDeposit); if (amt <= 0) return; state.bankDeposit -= amt; state.revolvingFund += amt; addLog(`🏦 Bankadan çekildi: ${formatMoney(amt)}`); saveState(); renderAll(); });
  document.getElementById("btn-take-loan")?.addEventListener("click", () => { const amt = Math.min(25000, getCreditRating().maxLoan - state.debt); if (amt <= 0) return; state.debt += amt; state.revolvingFund += amt; saveState(); renderAll(); });
  document.getElementById("btn-pay-loan")?.addEventListener("click", () => { const amt = Math.min(25000, state.debt, state.revolvingFund); if (amt <= 0) return; state.debt -= amt; state.revolvingFund -= amt; saveState(); renderAll(); });

  document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
    btn.classList.add("active"); document.getElementById(btn.dataset.tab).classList.add("active");
  }));
  document.querySelectorAll(".sub-tab-btn").forEach(btn => btn.addEventListener("click", () => {
    const parent = btn.closest(".tab-pane");
    parent.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active"));
    parent.querySelectorAll(".sub-pane").forEach(p => p.classList.remove("active"));
    btn.classList.add("active"); parent.querySelector("#" + btn.dataset.sub).classList.add("active");
  }));
});
// game.js - Hastane Yönetimi Idle Motoru (v14.1 Balanced + Micro + Live Slider)

const SAVE_KEY = "hastane_yonetimi_idle_v14_1";
const LEGACY_KEYS = ["hastane_yonetimi_idle_v14", "hastane_yonetimi_idle_v13", "hastane_yonetimi_idle_v12", "hastane_yonetimi_idle_v11", "hastane_yonetimi_idle_v10"];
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
  ap: 10,
  activeResearch: null,
  completedResearches: [],
  repeatableLv: { rep_ap_lab: 0, rep_clinical_eff: 0, rep_lab_speed: 0 },
  microLv: {
    mu_triage_pad: 0, mu_barcode: 0, mu_tea_corner: 0,
    mu_desk: 0, mu_intern_ap: 0, mu_archive_merit: 0
  },
  leases: {},
  unlockedPerks: [],
  selectedChief: null,
  soundEnabled: true,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 12000 + prestigeCount * 20000,
  debt: 0,
  creditScore: 20,
  satisfaction: 70,
  morale: 75,
  reputation: 40,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 115,
  investRatio: 60,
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
  logs: ["v14.1 Başladı: Mikro yükseltmeler, yumuşak kadro darboğazı ve canlı döner sermaye sürgüsü aktif."],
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
      energy: typeof p.energy === "number" ? p.energy : 100,
      ap: typeof p.ap === "number" ? p.ap : 10,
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

function getRevolvingMoraleMult() {
  const incentivePct = 100 - (state.investRatio ?? 60);
  if (incentivePct >= 50) return 1.08;
  if (incentivePct >= 40) return 1.03;
  if (incentivePct <= 20) return 0.94;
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
  if (lvl >= 5) m *= 1.35;
  if (lvl >= 10) m *= 1.65;
  if (lvl >= 20) m *= 2.1;
  return m;
}

function getDeptStaffingRatio(dept) {
  const lvl = state.departments[dept.id] || 0;
  if (lvl <= 0 || !dept.staffKey) return 1;
  const needed = Math.max(1, Math.ceil(lvl * (dept.staffPerDeptLv || 0.5)));
  const have = state.staff[dept.staffKey] || 0;
  return clamp(0.50 + (have / needed) * 0.50, 0.50, 1.0);
}

function getOverallStaffingRatio() {
  let sum = 0, cnt = 0;
  for (const d of GAME_DATA.departments) {
    if ((state.departments[d.id] || 0) > 0) {
      sum += getDeptStaffingRatio(d);
      cnt++;
    }
  }
  return cnt ? sum / cnt : 1;
}

function getPassiveApPerSec() {
  const labLv = state.repeatableLv.rep_ap_lab || 0;
  const perkAp = hasPerk("perk_regional_sevk") ? 0.05 : 0;
  return labLv * 0.06 + perkAp + getMicroLv("mu_intern_ap") * 0.02;
}

function getResearchSpeed() {
  const speedLv = state.repeatableLv.rep_lab_speed || 0;
  return 1 + (state.staff.doctor || 0) * 0.05 + speedLv * 0.07;
}

function getTriageDuration() {
  return (state.selectedChief === "emergency_chief" ? 19 : 15) + (hasRes("res_ai_triage") ? 3 : 0);
}

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  const isVip = Math.random() < 0.14;
  activeCase = { ...pick, isVip };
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

function getEnergyMult() {
  return state.energy >= 50 ? 1.0 : (state.energy >= 25 ? 0.82 : 0.62);
}

function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.4; }
function getRushMult() { return rushTimer > 0 ? rushMultVal : 1; }
function getComboMult() { return Math.min(1.8, 1 + (state.combo || 0) * 0.06); }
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
  return Math.round(city.upgradeBase * Math.pow(1.65, Math.max(0, lvl - 1)));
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
    ...GAME_DATA.rivals.map(r => ({
      name: r.name,
      score: Math.round(r.baseScore + state.tier * 6 + Math.sin(state.day / 5) * 3),
      isPlayer: false
    }))
  ].sort((a, b) => b.score - a.score);
}

function getDeptCostAtLevel(dept, lvl) {
  return Math.round(dept.baseCost * Math.pow(dept.costGrowth, lvl));
}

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
    const eff = (0.6 + cond * 0.4) * getDeptStaffingRatio(d) * getMilestoneMult(lvl);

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
    staffCap += count * s.capacityBonus;
    staffRev += count * s.revBonus;
    staffCost += count * s.dailySalary;
    staffMorale += count * s.moraleEffect;
  }
  return {
    totalCapacity: tier.dailyPatientsBase + deptCap * 0.45 + staffCap * 0.55,
    revPerPatient: tier.baseRevenuePerPatient + deptRev * 0.55 + staffRev * 0.45,
    extraDailyCost: deptCost + staffCost,
    staffMorale
  };
}

function getModifiers() {
  const ach = getAchievementBonuses();
  const effLv = state.repeatableLv.rep_clinical_eff || 0;
  let revMult = getPrestigeMult() * (1 + ach.revBonus) * (1 + effLv * 0.04) * (state.selectedChief === "deputy_chief" ? 1.08 : 1) * getEnergyMult();
  if (hasRes("res_fast_track_pro")) revMult *= 1.10;
  if (hasPerk("perk_fast_permit")) revMult *= 1.06;
  if (hasPerk("perk_regional_sevk")) revMult *= 1.09;

  let costMult = state.selectedChief === "finance_chief" ? 0.88 : 1;
  let patMult = 1, dailyMorale = 0, meritPerDay = 1;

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
    revMult,
    costMult,
    patMult,
    dailyMorale,
    meritPerDay,
    triageBonus: ach.triageBonus + (hasRes("res_ai_triage") ? 0.12 : 0) + getMicroLv("mu_triage_pad") * 0.04
  };
}

function getIncomePerSec() {
  const mods = getModifiers();
  const hStats = getHospitalStats();
  const bTotals = getBranchTotals();
  const leaseNet = getLeaseDailyProfit();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirst = getLeagueStandings()[0].isPlayer;

  const dayMult = dayName === "Pazartesi" ? 1.15 : (dayName === "Cumartesi" || dayName === "Pazar" ? 0.85 : 1.0);
  const satFactor = 0.65 + (state.satisfaction / 100) * 0.55;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirst ? 1.12 : 1);
  const dailyGross = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult * getRevolvingMoraleMult();
  const dailyInvestShare = dailyGross * (state.investRatio / 100) + bTotals.dailyNet * 0.65 + leaseNet * 0.65;

  return {
    perSec: (dailyInvestShare / DAY_DURATION_SEC) * getRushMult(),
    dailyPatients: Math.round(dailyPatients),
    dailyGross: Math.round(dailyGross),
    dailyFixedCost: (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult
  };
}

function getManualClickGain() {
  const clickMult = 1 + getMicroLv("mu_desk") * 0.08;
  return Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult() * 0.45 * clickMult);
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
  const earned = getIncomePerSec().perSec * clampedSec * 0.45;
  const apGain = getPassiveApPerSec() * clampedSec * 0.45;

  if (state.activeResearch) {
    state.activeResearch.remainingSec -= clampedSec * getResearchSpeed();
    if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
  }
  if (earned > 5) {
    state.revolvingFund += earned;
    state.totalEarned += earned;
  }
  if (apGain > 0.2) state.ap += apGain;

  if (clampedSec >= 60 && earned > 10) {
    const mins = Math.floor(clampedSec / 60);
    const lowCond = Object.entries(state.deptCondition).filter(([id, c]) => (state.departments[id] || 0) > 0 && c < 80).length;
    const el = document.getElementById("offline-summary-text");
    if (el) {
      el.innerHTML = `Sen yokken geçen <strong>${mins} dakika</strong> boyunca hastanende <strong>+${formatMoney(earned)}</strong> gelir ve <strong>+${apGain.toFixed(1)} AP</strong> üretildi.${lowCond > 0 ? `<br/><br/>⚠️ <strong>${lowCond} bölüm</strong> bakım bekliyor.` : ""}`;
      document.getElementById("offline-modal").classList.remove("hidden");
    }
    addLog(`Çevrimdışı (${mins} dk): +${formatMoney(earned)}`);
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
  const mods = getModifiers();
  const vipMult = activeCase.isVip ? 2.0 : 1;
  const reward = activeCase.reward * vipMult * (1 + state.tier * 0.35) * getPrestigeMult() * getComboMult() * (1 + mods.triageBonus) * getRushMult();

  el.innerHTML = `
    <div class="triage-case" style="${activeCase.isVip ? "border-color: rgba(251,191,36,0.85);" : ""}">
      <div class="triage-header">
        <span class="triage-title">${activeCase.isVip ? "⭐ VIP • " : ""}${activeCase.title}</span>
        <span class="${activeCase.isVip ? "text-amber" : "text-emerald"}" style="font-size:0.82rem; font-weight:700;">+${formatMoney(reward)}${activeCase.isVip ? " +AP" : ""}</span>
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

function renderMicroUpgrades() {
  const el = document.getElementById("micro-upgrades-list");
  if (!el || !GAME_DATA.microUpgrades) return;
  el.innerHTML = GAME_DATA.microUpgrades.map(mu => {
    const lv = getMicroLv(mu.id);
    const cost = getMicroCost(mu);
    const maxed = lv >= mu.maxLv;
    const ok = !maxed && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${mu.name} <span class="text-emerald">(Lv ${lv}/${mu.maxLv})</span></h3>
        <p>${mu.desc}</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyMicroUpgrade('${mu.id}')">
          ${maxed ? "Maks Seviye" : `Al (${formatMoney(cost)})`}
        </button>
      </div>`;
  }).join("");
}

function renderResearch() {
  const spdLbl = document.getElementById("research-speed-label");
  if (spdLbl) spdLbl.textContent = `Hız: ${getResearchSpeed().toFixed(2)}x`;
  const apLbl = document.getElementById("passive-ap-label");
  if (apLbl) apLbl.textContent = `Pasif AP: +${getPassiveApPerSec().toFixed(2)}/sn • Doktorlar Ar-Ge hızını +%5 artırır.`;

  const actBox = document.getElementById("active-research-box");
  if (state.activeResearch) {
    const r = GAME_DATA.researches.find(x => x.id === state.activeResearch.id);
    const pct = clamp(100 - (state.activeResearch.remainingSec / state.activeResearch.totalSec) * 100, 0, 100);
    actBox.innerHTML = `
      <div class="item-card" style="border-color: rgba(167,139,250,0.6);">
        <h3>⏳ ${r ? r.name : ""}</h3>
        <p>Kalan: <strong>${Math.max(1, Math.ceil(state.activeResearch.remainingSec / getResearchSpeed()))} sn</strong></p>
        <div class="progress-bar" style="margin-top:6px;"><div class="progress-fill bg-purple" style="width:${pct}%"></div></div>
        <button class="btn-outline" style="width:100%; margin-top:8px;" ${state.ap >= 14 ? "" : "disabled"} onclick="boostResearch()">⚡ -30 sn (14 AP)</button>
      </div>`;
  } else actBox.innerHTML = "";

  document.getElementById("research-list").innerHTML = GAME_DATA.researches.map(r => {
    const done = hasRes(r.id);
    const running = state.activeResearch && state.activeResearch.id === r.id;
    const canStart = !done && !state.activeResearch && state.ap >= r.apCost && state.merit >= r.meritCost;
    return `
      <div class="item-card" style="${done ? "border-color: rgba(52,211,153,0.5);" : ""}">
        <h3>${done ? "✅" : "🔬"} ${r.name} <span class="text-purple" style="font-size:0.74rem;">[${r.branch}]</span></h3>
        <p>${r.desc}</p>
        <p style="margin-top:4px;"><strong>${r.apCost} AP</strong> • <strong>${r.meritCost} Liyakat</strong> • ${r.durationSec} sn</p>
        <button class="${done ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" ${canStart ? "" : "disabled"} onclick="startResearch('${r.id}')">
          ${done ? "Tamamlandı" : (running ? "Sürüyor..." : "Başlat")}
        </button>
      </div>`;
  }).join("");

  document.getElementById("repeatable-research-list").innerHTML = GAME_DATA.repeatableResearches.map(r => {
    const lv = state.repeatableLv[r.id] || 0;
    const cost = Math.round(r.baseAp * Math.pow(r.growth, lv));
    const ok = lv < r.maxLv && state.ap >= cost;
    return `
      <div class="item-card">
        <h3>${r.name} <span class="text-purple">(Lv ${lv}/${r.maxLv})</span></h3>
        <p>${r.desc}</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="upgradeRepeatable('${r.id}')">${lv >= r.maxLv ? "Maks" : `Geliştir (${cost} AP)`}</button>
      </div>`;
  }).join("");
}

function renderLeases() {
  document.getElementById("leases-list").innerHTML = GAME_DATA.leases.map(l => {
    const count = state.leases[l.id] || 0;
    return `
      <div class="item-card">
        <h3>${l.name} <span class="text-emerald">(${count})</span></h3>
        <p>${l.desc} • +${formatMoney((l.dailyProfit * 0.65) / DAY_DURATION_SEC)}/sn</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= l.cost ? "" : "disabled"} onclick="buyLease('${l.id}')">Kirala (${formatMoney(l.cost)})</button>
      </div>`;
  }).join("");
}

function renderPerks() {
  document.getElementById("perks-list").innerHTML = GAME_DATA.adminPerks.map(p => {
    const owned = hasPerk(p.id);
    const ok = !owned && state.merit >= p.meritCost;
    return `
      <div class="item-card">
        <h3>${p.name} ${owned ? "✅" : ""}</h3>
        <p>${p.desc}</p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyPerk('${p.id}')">${owned ? "Aktif" : `Al (${p.meritCost} Liyakat)`}</button>
      </div>`;
  }).join("");
}

function renderTopStats() {
  const tier = getCurrentTier();
  const rating = getCreditRating();
  const inc = getIncomePerSec();
  const staffingPct = Math.round(getOverallStaffingRatio() * 100);

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  document.getElementById("stat-per-sec").textContent = `+${formatMoney(idlePaused ? 0 : inc.perSec * gameSpeed)}`;
  document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";

  const stEl = document.getElementById("stat-staffing");
  if (stEl) {
    stEl.textContent = `%${staffingPct}`;
    stEl.className = staffingPct >= 85 ? "text-emerald" : (staffingPct >= 60 ? "text-amber" : "text-red");
  }

  const eBar = document.getElementById("bar-energy");
  const eLbl = document.getElementById("energy-label");
  if (eBar && eLbl) {
    const en = Math.round(state.energy);
    eBar.style.width = `${en}%`;
    eBar.className = `progress-fill ${en >= 50 ? "bg-emerald" : (en >= 25 ? "bg-amber" : "bg-red")}`;
    eLbl.textContent = `%${en} • Kadro Verimi: %${staffingPct}`;
  }

  const buyerEl = document.getElementById("auto-buyer-status");
  if (buyerEl) buyerEl.textContent = (state.staff.buyer || 0) > 0 ? `Oto Stok: Aktif (${state.staff.buyer})` : "Oto Stok: Kapalı";

  const rushBanner = document.getElementById("rush-banner");
  if (rushTimer > 0) {
    rushBanner.classList.remove("hidden");
    document.getElementById("rush-title").textContent = rushLabel;
    document.getElementById("rush-timer").textContent = `${rushTimer}s`;
  } else rushBanner.classList.add("hidden");

  document.getElementById("stat-general-budget").textContent = formatMoney(state.generalBudget);
  document.getElementById("bar-general").style.width = `${clamp((state.generalBudget / tier.baseGeneralBudget) * 100, 0, 100)}%`;
  document.getElementById("stat-revolving").textContent = formatMoney(state.revolvingFund);
  document.getElementById("stat-credit-grade").textContent = `Kredi Notu: ${rating.grade}`;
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
  renderTopStats();
  renderTriage();
  renderMicroUpgrades();
  renderResearch();
  renderLeases();
  renderPerks();
  const priceTag = state.stockPricePerUnit <= 95 ? "📉 İNDİRİM" : (state.stockPricePerUnit >= 155 ? "📈 PAHALI" : "Normal");
  document.getElementById("stock-market-info").textContent = `Fiyat: ${state.stockPricePerUnit} ₺ (${priceTag}) • Stok: %${Math.round(state.stock)}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");

  const statBox = document.getElementById("stats-summary-box");
  if (statBox) {
    statBox.innerHTML = `<p>Toplam: <strong class="text-emerald">${formatMoney(state.totalEarned)}</strong> • Triyaj: <strong>${state.triageSolved}</strong> • Maks Combo: <strong class="text-amber">x${state.maxCombo}</strong></p>`;
  }

  renderPrestige();
  renderMapAndBranches();
  renderChiefs();
  renderAchievements();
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

function renderChiefs() {
  document.getElementById("chiefs-list").innerHTML = GAME_DATA.chiefs.map(c => {
    const sel = state.selectedChief === c.id;
    return `<div class="item-card" style="${sel ? "border-color: rgba(52,211,153,0.6);" : ""}"><h3>${c.name} ${sel ? "✅" : ""}</h3><p>${c.desc}</p><button class="${sel ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" onclick="selectChief('${c.id}')">${sel ? "Görevde" : `Ata (${c.bonusText})`}</button></div>`;
  }).join("");
}

function renderAchievements() {
  document.getElementById("achievements-list").innerHTML = GAME_DATA.achievements.map(a => {
    const ok = a.check(state);
    return `<div class="item-card" style="${ok ? "border-color: rgba(251,191,36,0.55);" : "opacity:0.65;"}"><h3>${ok ? "🏅" : "🔒"} ${a.name}</h3><p>${a.desc}</p></div>`;
  }).join("");
}

function renderPrestige() {
  const reqCash = 1200000 * (state.prestigeCount + 1);
  const reqMerit = 650 * (state.prestigeCount + 1);
  const canPrestige = state.tier >= 2 && state.revolvingFund >= reqCash && state.merit >= reqMerit;
  document.getElementById("prestige-container").innerHTML = `<div class="item-card"><h3>Holding Lv ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(1)})</span></h3><p>Şart: Tier 2, ${formatMoney(reqCash)}, ${reqMerit} Liyakat.</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${canPrestige ? "" : "disabled"} onclick="doPrestige()">${canPrestige ? "Holding Kur (+%40)" : "Kilitli"}</button></div>`;
}

function renderMapAndBranches() {
  const lockMsg = document.getElementById("branches-lock-msg");
  const area = document.getElementById("branches-unlocked-area");
  if (state.tier < 1) {
    lockMsg.innerHTML = `<div class="item-card"><p>🔒 Harita <strong>İlçe Devlet Hastanesi</strong> (Tier 1) ile açılır. (İtibar: ${Math.round(state.reputation)}/58 • Liyakat: ${Math.round(state.merit)}/160)</p></div>`;
    area.style.display = "none";
    return;
  }
  lockMsg.innerHTML = "";
  area.style.display = "block";
  const bTotals = getBranchTotals();
  document.getElementById("branches-summary").innerHTML = `<div style="display:flex; justify-content:space-between;"><div><strong>Şube:</strong> ${bTotals.count}/${GAME_DATA.cities.length}</div><div class="text-emerald"><strong>+${formatMoney((bTotals.dailyNet * 0.65) / DAY_DURATION_SEC)}</strong>/sn</div></div>`;

  const izmir = GAME_DATA.cities[0];
  let linksSvg = "", pinsSvg = "";
  for (const c of GAME_DATA.cities) {
    if (c.id !== "izmir" && (state.branchLevels[c.id] || 0) > 0) linksSvg += `<line class="map-link" x1="${izmir.x}" y1="${izmir.y}" x2="${c.x}" y2="${c.y}" />`;
    const lvl = state.branchLevels[c.id] || 0;
    const isSel = state.selectedCityId === c.id;
    pinsSvg += `<g class="map-pin" onclick="selectCity('${c.id}')">${lvl > 0 ? `<circle class="map-pulse" cx="${c.x}" cy="${c.y}" r="8" />` : ""}${isSel ? `<circle class="map-pin-ring" cx="${c.x}" cy="${c.y}" r="14" stroke="#38bdf8" />` : ""}<circle cx="${c.x}" cy="${c.y}" r="${lvl > 0 ? 8 : 6.5}" fill="${lvl > 0 ? "#34d399" : "#64748b"}" stroke="#0f172a" stroke-width="2" /><text class="map-pin-label" x="${c.x}" y="${c.y - 13}">${c.name.split(" ")[0]}${lvl > 0 ? " L" + lvl : ""}</text></g>`;
  }
  document.getElementById("map-links").innerHTML = linksSvg;
  document.getElementById("map-pins").innerHTML = pinsSvg;

  const selCity = GAME_DATA.cities.find(x => x.id === state.selectedCityId) || izmir;
  const selLvl = state.branchLevels[selCity.id] || 0;
  const upgCost = getBranchUpgradeCost(selCity);
  document.getElementById("selected-city-card").innerHTML = `<h3>📍 ${selCity.name} ${selLvl > 0 ? `— Lv ${selLvl}` : ""}</h3><p>${selCity.perk}</p>` +
    (selLvl === 0
      ? `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Aç (${formatMoney(selCity.openCost)})</button>`
      : `<button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Yükselt → Lv ${selLvl + 1} (${formatMoney(upgCost)})</button>`);
}

function renderPR() { document.getElementById("pr-list").innerHTML = GAME_DATA.prCampaigns.map(c => `<div class="item-card"><h3>${c.name}</h3><p>${c.desc}</p><button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= c.cost ? "" : "disabled"} onclick="runPR('${c.id}')">${formatMoney(c.cost)}</button></div>`).join(""); }
function renderTechs() { document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => { const owned = state.unlockedTechs.includes(t.id); const ok = state.tier >= (t.minTier || 0); return `<div class="item-card"><h3>${t.name} ${owned ? "✅" : (!ok ? "🔒" : "")}</h3><p>${t.desc}</p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && ok && state.revolvingFund >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : formatMoney(t.cost)}</button></div>`; }).join(""); }
function renderRivals() { document.getElementById("rivals-list").innerHTML = getLeagueStandings().map((r, i) => `<div class="item-card" style="${r.isPlayer ? "border-color: rgba(52,211,153,0.6);" : ""}"><div style="display:flex; justify-content:space-between;"><strong>#${i + 1} ${r.name}</strong><span>${r.score}</span></div></div>`).join(""); }
function renderMissions() { const pending = GAME_DATA.missions.filter(m => !state.claimedMissions.includes(m.id)).slice(0, 1); document.getElementById("missions-list").innerHTML = pending.length ? pending.map(m => { const done = m.check(state); return `<div class="item-card"><h3>${m.title}</h3><p>${m.desc} (+${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p><button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">${done ? "Topla!" : "Sürüyor"}</button></div>`; }).join("") : `<p class="muted">Tamamlandı 🏆</p>`; }

function renderDepartments() {
  document.getElementById("departments-list").innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cond = Math.round(state.deptCondition[d.id] ?? 100);
    const ratio = Math.round(getDeptStaffingRatio(d) * 100);
    const cost1 = getDeptCostAtLevel(d, lvl);
    const bulk5 = getDeptBulkCost(d, 5);
    const repairCost = Math.round((100 - cond) * 150 * Math.max(1, lvl));
    const specs = GAME_DATA.specializations[d.id];
    const chosenSpecId = state.deptSpec[d.id];
    let specHtml = "";
    if (specs && lvl >= 3) {
      specHtml = chosenSpecId
        ? `<div class="sub-info text-emerald" style="margin-top:6px;">🌿 ${specs.find(x => x.id === chosenSpecId)?.name || ""}</div>`
        : `<div class="btn-row" style="margin-top:6px;">` + specs.map(sp => `<button class="btn-outline" style="font-size:0.74rem;" onclick="chooseSpec('${d.id}','${sp.id}')">🌿 ${sp.name}</button>`).join("") + `</div>`;
    }
    const staffLabel = d.staffKey ? ` • Kadro Verimi: <strong class="${ratio < 75 ? "text-amber" : "text-emerald"}">%${ratio}</strong>` : "";
    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc}${staffLabel}</p>
        ${lvl > 0 ? `<div style="margin:6px 0;"><span class="sub-info">Kondisyon: %${cond}</span><div class="progress-bar"><div class="progress-fill ${cond > 60 ? "bg-emerald" : "bg-amber"}" style="width:${cond}%"></div></div></div>` : ""}
        ${specHtml}
        <div class="btn-row">
          <button class="btn-secondary" ${lvl < d.maxLevel && state.revolvingFund >= cost1 ? "" : "disabled"} onclick="upgradeDept('${d.id}', 1)">${lvl >= d.maxLevel ? "Maks" : `+1 (${formatMoney(cost1)})`}</button>
          ${lvl < d.maxLevel && bulk5.actualCount > 1 ? `<button class="btn-outline" ${state.revolvingFund >= bulk5.total ? "" : "disabled"} onclick="upgradeDept('${d.id}', ${bulk5.actualCount})">+${bulk5.actualCount} (${formatMoney(bulk5.total)})</button>` : ""}
          ${lvl > 0 && cond < 95 ? `<button class="btn-outline" ${state.revolvingFund >= repairCost ? "" : "disabled"} onclick="repairDept('${d.id}')">🔧 (${formatMoney(repairCost)})</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

function renderStaff() {
  document.getElementById("staff-list").innerHTML = GAME_DATA.staffTypes.map(s => {
    const count = state.staff[s.id] || 0;
    return `<div class="item-card"><h3>${s.name} <span class="text-emerald">(${count})</span></h3><p>${s.desc} • Maaş: ${formatMoney(s.dailySalary)}/gün</p><div class="btn-row"><button class="btn-secondary" ${state.revolvingFund >= s.hireCost ? "" : "disabled"} onclick="hireStaff('${s.id}')">İşe Al (${formatMoney(s.hireCost)})</button><button class="btn-outline" ${count > 0 ? "" : "disabled"} onclick="fireStaff('${s.id}')">-1</button></div></div>`;
  }).join("");
}

function renderTierUpgrade() {
  const next = GAME_DATA.tiers[state.tier + 1];
  const el = document.getElementById("tier-upgrade-container");
  if (!next) { el.innerHTML = `<p class="muted">Zirvedesin: <strong>${getCurrentTier().name}</strong> 🏆</p>`; return; }
  const ok = state.reputation >= next.minReputation && state.merit >= next.minMerit;
  el.innerHTML = `<div class="item-card"><h3>${next.name}</h3><p>İtibar ${Math.round(state.reputation)}/${next.minReputation} • Liyakat ${Math.round(state.merit)}/${next.minMerit}</p><button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">${ok ? "Sınıf Atla!" : "Kilitli"}</button></div>`;
}

function renderBank() { const r = getCreditRating(); document.getElementById("bank-status").innerHTML = `<div class="item-card"><p>Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p></div>`; }
function renderGrants() { document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => { const owned = state.claimedGrants.includes(g.id); const cost = Math.round(g.totalCost * (1 - g.subsidyRatio)); const ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= cost; return `<div class="item-card"><h3>${g.title}</h3><p>Payın: <strong>${formatMoney(cost)}</strong></p><button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı ✓" : "Başvur"}</button></div>`; }).join(""); }
function renderPolicies() { document.getElementById("policies-list").innerHTML = GAME_DATA.policies.map(cat => `<div class="item-card"><h3>${cat.category}</h3>` + cat.options.map(opt => `<button class="${state.selectedPolicies[cat.id] === opt.id ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px; text-align:left;" onclick="selectPolicy('${cat.id}','${opt.id}')"><strong>${opt.name}</strong><br/><span style="font-size:0.75rem;">${opt.summary}</span></button>`).join("") + `</div>`).join(""); }
function renderCrisisModal() { const m = document.getElementById("crisis-modal"); if (!state.activeCrisis) { m.classList.add("hidden"); return; } m.classList.remove("hidden"); document.getElementById("crisis-category").textContent = state.activeCrisis.category; document.getElementById("crisis-title").textContent = state.activeCrisis.title; document.getElementById("crisis-text").textContent = state.activeCrisis.text; document.getElementById("crisis-choices").innerHTML = state.activeCrisis.choices.map((c, i) => `<button class="choice-btn" onclick="resolveCrisis(${i})">${c.label}</button>`).join(""); }

function finishDay() {
  const tier = getCurrentTier();
  const mods = getModifiers();
  const rating = getCreditRating();
  const inc = getIncomePerSec();
  const bTotals = getBranchTotals();

  if (state.generalBudget >= inc.dailyFixedCost) state.generalBudget -= inc.dailyFixedCost;
  else { state.revolvingFund -= (inc.dailyFixedCost - state.generalBudget); state.generalBudget = 0; }

  const wearAmt = hasRes("res_low_wear") ? 2 : 4;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (lvl > 0) {
      state.deptCondition[d.id] = clamp((state.deptCondition[d.id] ?? 100) - wearAmt, 25, 100);
      if (hasRes("res_auto_repair") && state.deptCondition[d.id] < 60) {
        const repCost = Math.round((100 - state.deptCondition[d.id]) * 120 * lvl);
        if (state.revolvingFund >= repCost) { state.revolvingFund -= repCost; state.deptCondition[d.id] = 100; }
      }
    }
  }

  const stockMult = Math.max(0.4, 1 - getMicroLv("mu_barcode") * 0.06);
  state.stock = clamp(state.stock - clamp(Math.round(inc.dailyPatients * 0.1 * stockMult), 1, 12), 0, 100);
  if ((state.staff.buyer || 0) > 0 && state.stock < 40) {
    const buyAmt = Math.min(60, 100 - state.stock);
    const cost = Math.round(buyAmt * state.stockPricePerUnit * Math.max(0.65, (1 - state.staff.buyer * 0.05) * (hasRes("res_bulk_buy") ? 0.85 : 1)));
    if (state.revolvingFund >= cost) { state.revolvingFund -= cost; state.stock = clamp(state.stock + buyAmt, 0, 100); addLog(`📦 Oto stok +%${buyAmt}`); }
  }
  state.stockPricePerUnit = Math.round(75 + Math.random() * 110);

  if (state.debt > 0) { state.revolvingFund -= (state.debt * rating.interestRate) / 365; state.debtFreeDays = 0; }
  else state.debtFreeDays = (state.debtFreeDays || 0) + 1;

  state.morale = clamp(state.morale + mods.dailyMorale + ((100 - state.investRatio) >= 40 ? 0.8 : -1), 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 0.6 : -0.8), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 68 ? 0.5 : 0), 0, 100);
  const meritMult = 1 + getMicroLv("mu_archive_merit") * 0.05;
  state.merit += (mods.meritPerDay + bTotals.meritPerDay) * meritMult;
  state.ap += 1.5 + Math.floor((state.staff.doctor || 0) * 0.35);

  showToast(`Gün ${state.day} • Gider: -${formatMoney(inc.dailyFixedCost)}`);
  state.day += 1;
  if (state.day % 30 === 1) state.generalBudget = tier.baseGeneralBudget;

  if (rushTimer <= 0 && Math.random() < 0.20) {
    rushTimer = 15; rushMultVal = 1.6; rushLabel = "🚑 AMBULANS KONVOYU! 1.6x Gelir";
    addLog(rushLabel);
  }
  if (Math.random() < 0.14) state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  saveState(); renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  if (rushTimer > 0) rushTimer -= 1;

  const energyDrain = hasPerk("perk_night_shift") ? 0.8 : 1.0;
  const teaMult = Math.max(0.5, 1 - getMicroLv("mu_tea_corner") * 0.05);
  state.energy = clamp(state.energy - (rushTimer > 0 ? 0.9 : 0.35) * energyDrain * teaMult * gameSpeed, 0, 100);
  if (hasRes("res_auto_coffee") && state.energy <= 30 && state.revolvingFund >= 2500) {
    state.revolvingFund -= 2500; state.energy = 100; addLog("☕ Oto mola verildi.");
  }

  if (state.activeResearch) {
    state.activeResearch.remainingSec -= getResearchSpeed() * gameSpeed;
    if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
    renderResearch();
  }

  state.ap += getPassiveApPerSec() * gameSpeed;
  const gained = getIncomePerSec().perSec * gameSpeed;
  state.revolvingFund += gained;
  state.totalEarned += gained;
  state.dayProgress += gameSpeed;

  if (activeCase) {
    caseTimer -= 1;
    if (caseTimer <= 0) { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 1.5, 0, 100); spawnNewCase(); }
    else renderTriage();
  }

  if (state.dayProgress >= DAY_DURATION_SEC) { state.dayProgress %= DAY_DURATION_SEC; finishDay(); }
  else renderTopStats();
}

window.buyMicroUpgrade = function(id) {
  const mu = GAME_DATA.microUpgrades?.find(x => x.id === id);
  if (!mu) return;
  const lv = getMicroLv(id);
  if (lv >= mu.maxLv) return;
  const cost = getMicroCost(mu);
  if (state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.microLv[id] = lv + 1;
  playTone(620, 0.09, "triangle");
  spawnFloat(`🧩 ${mu.name} +1`, "#34d399");
  saveState(); renderAll();
};

window.startResearch = function(id) { const r = GAME_DATA.researches.find(x => x.id === id); if (!r || hasRes(id) || state.activeResearch || state.ap < r.apCost || state.merit < r.meritCost) return; state.ap -= r.apCost; state.merit -= r.meritCost; state.activeResearch = { id: r.id, remainingSec: r.durationSec, totalSec: r.durationSec }; saveState(); renderAll(); };
window.boostResearch = function() { if (!state.activeResearch || state.ap < 14) return; state.ap -= 14; state.activeResearch.remainingSec = Math.max(0, state.activeResearch.remainingSec - 30); if (state.activeResearch.remainingSec <= 0) completeActiveResearch(); saveState(); renderAll(); };
window.upgradeRepeatable = function(id) { const r = GAME_DATA.repeatableResearches.find(x => x.id === id); const lv = state.repeatableLv[id] || 0; if (!r || lv >= r.maxLv) return; const cost = Math.round(r.baseAp * Math.pow(r.growth, lv)); if (state.ap < cost) return; state.ap -= cost; state.repeatableLv[id] = lv + 1; saveState(); renderAll(); };
window.buyLease = function(id) { const l = GAME_DATA.leases.find(x => x.id === id); if (!l || state.revolvingFund < l.cost) return; state.revolvingFund -= l.cost; state.leases[id] = (state.leases[id] || 0) + 1; saveState(); renderAll(); };
window.buyPerk = function(id) { const p = GAME_DATA.adminPerks.find(x => x.id === id); if (!p || hasPerk(id) || state.merit < p.meritCost) return; state.merit -= p.meritCost; state.unlockedPerks.push(id); saveState(); renderAll(); };
window.chooseSpec = function(deptId, specId) { state.deptSpec[deptId] = specId; saveState(); renderAll(); };
window.handleTriage = function(choice, ev) {
  if (!activeCase) return;
  const x = ev?.clientX || window.innerWidth / 2, y = ev?.clientY || window.innerHeight * 0.4;
  if (choice === activeCase.correct) {
    state.combo += 1; state.maxCombo = Math.max(state.maxCombo, state.combo); state.triageSolved += 1;
    const reward = activeCase.reward * (activeCase.isVip ? 2.0 : 1) * (1 + state.tier * 0.35) * getPrestigeMult() * getComboMult() * (1 + getModifiers().triageBonus) * getRushMult();
    state.revolvingFund += reward; state.totalEarned += reward; state.ap += activeCase.isVip ? 3 : 0.8;
    state.reputation = clamp(state.reputation + activeCase.rep, 0, 100); state.merit += activeCase.isVip ? 5 : 2;
    spawnFloat(`+${formatMoney(reward)}`, activeCase.isVip ? "#fbbf24" : "#34d399", x, y);
  } else { state.combo = 0; state.satisfaction = clamp(state.satisfaction - 2, 0, 100); spawnFloat("Yanlış!", "#f87171", x, y); }
  saveState(); renderTopStats(); spawnNewCase();
};
window.selectChief = function(id) { state.selectedChief = id; saveState(); renderAll(); };
window.repairDept = function(id) { const lvl = state.departments[id] || 0; const cond = state.deptCondition[id] ?? 100; const cost = Math.round((100 - cond) * 150 * Math.max(1, lvl)); if (state.revolvingFund < cost) return; state.revolvingFund -= cost; state.deptCondition[id] = 100; saveState(); renderAll(); };
window.selectCity = function(id) { state.selectedCityId = id; renderMapAndBranches(); };
window.openBranch = function(id) { const c = GAME_DATA.cities.find(x => x.id === id); if (!c || (state.branchLevels[id] || 0) > 0 || state.revolvingFund < c.openCost) return; state.revolvingFund -= c.openCost; state.branchLevels[id] = 1; state.reputation = clamp(state.reputation + c.repBonus, 0, 100); saveState(); renderAll(); };
window.upgradeBranch = function(id) { const c = GAME_DATA.cities.find(x => x.id === id); const lvl = state.branchLevels[id] || 0; const cost = getBranchUpgradeCost(c); if (!c || lvl <= 0 || state.revolvingFund < cost) return; state.revolvingFund -= cost; state.branchLevels[id] = lvl + 1; saveState(); renderAll(); };
window.doPrestige = function() { const reqCash = 1200000 * (state.prestigeCount + 1); const reqMerit = 650 * (state.prestigeCount + 1); if (state.tier < 2 || state.revolvingFund < reqCash || state.merit < reqMerit || !confirm("Holding kurulsun mu?")) return; state = defaultState(state.prestigeCount + 1); saveState(); renderAll(); };
window.runPR = function(id) { const c = GAME_DATA.prCampaigns.find(x => x.id === id); if (!c || state.revolvingFund < c.cost) return; state.revolvingFund -= c.cost; state.reputation = clamp(state.reputation + c.rep, 0, 100); state.satisfaction = clamp(state.satisfaction + c.sat, 0, 100); state.merit += c.merit; saveState(); renderAll(); };
window.buyTech = function(id) { const t = GAME_DATA.technologies.find(x => x.id === id); if (!t || state.unlockedTechs.includes(id) || state.revolvingFund < t.cost || state.tier < (t.minTier || 0)) return; state.revolvingFund -= t.cost; state.unlockedTechs.push(id); state.reputation = clamp(state.reputation + (t.rep || 0), 0, 100); saveState(); renderAll(); };
window.buyStock = function(amount) { const needed = Math.min(amount, 100 - state.stock); if (needed <= 0) return; const cost = Math.round(needed * state.stockPricePerUnit * (hasRes("res_bulk_buy") ? 0.85 : 1)); if (state.revolvingFund < cost) return; state.revolvingFund -= cost; state.stock = clamp(state.stock + needed, 0, 100); saveState(); renderAll(); };
window.upgradeDept = function(id, count = 1) { const d = GAME_DATA.departments.find(x => x.id === id); const bulk = getDeptBulkCost(d, count); if (bulk.actualCount <= 0 || state.revolvingFund < bulk.total) return; state.revolvingFund -= bulk.total; state.departments[id] = (state.departments[id] || 0) + bulk.actualCount; state.deptCondition[id] = 100; saveState(); renderAll(); };
window.hireStaff = function(id) { const s = GAME_DATA.staffTypes.find(x => x.id === id); if (state.revolvingFund < s.hireCost) return; state.revolvingFund -= s.hireCost; state.staff[id] = (state.staff[id] || 0) + 1; saveState(); renderAll(); };
window.fireStaff = function(id) { if ((state.staff[id] || 0) <= 0) return; state.staff[id] -= 1; saveState(); renderAll(); };
window.claimMission = function(id) { const m = GAME_DATA.missions.find(x => x.id === id); if (!m || state.claimedMissions.includes(id) || !m.check(state)) return; state.claimedMissions.push(id); state.revolvingFund += m.rewardRevolving; state.merit += m.rewardMerit; saveState(); renderAll(); };
window.resolveCrisis = function(idx) { const ef = state.activeCrisis.choices[idx].effect || {}; if (ef.revolving) state.revolvingFund += ef.revolving; if (ef.satisfaction) state.satisfaction = clamp(state.satisfaction + ef.satisfaction, 0, 100); if (ef.morale) state.morale = clamp(state.morale + ef.morale, 0, 100); if (ef.reputation) state.reputation = clamp(state.reputation + ef.reputation, 0, 100); if (ef.merit) state.merit += ef.merit; if (ef.ap) state.ap += ef.ap; state.activeCrisis = null; saveState(); renderAll(); };
window.upgradeTier = function() { const next = GAME_DATA.tiers[state.tier + 1]; if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return; state.tier += 1; state.generalBudget = next.baseGeneralBudget; saveState(); renderAll(); };
window.claimGrant = function(id) { const g = GAME_DATA.grants.find(x => x.id === id); const cost = Math.round(g.totalCost * (1 - g.subsidyRatio)); if (state.claimedGrants.includes(id) || state.revolvingFund < cost) return; state.revolvingFund -= cost; state.claimedGrants.push(id); if (g.effects.meritBonus) state.merit += g.effects.meritBonus; saveState(); renderAll(); };
window.selectPolicy = function(catId, optId) { state.selectedPolicies[catId] = optId; saveState(); renderAll(); };

document.addEventListener("DOMContentLoaded", () => {
  applyElapsedOffline(Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000));
  spawnNewCase(); renderAll();
  setInterval(gameTick, 1000); setInterval(saveState, 10000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { applyElapsedOffline(Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000)); saveState(); renderAll(); }
    else saveState();
  });

  document.getElementById("btn-close-offline")?.addEventListener("click", () => document.getElementById("offline-modal").classList.add("hidden"));
  document.getElementById("btn-export-save")?.addEventListener("click", () => navigator.clipboard?.writeText(btoa(unescape(encodeURIComponent(JSON.stringify(state))))).then(() => showToast("💾 Kopyalandı!")));
  document.getElementById("btn-download-save")?.addEventListener("click", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })); a.download = `hastane-v14.1-gun-${state.day}.json`; a.click(); });
  document.getElementById("btn-import-save")?.addEventListener("click", () => { const raw = prompt("Yedek:"); if (!raw) return; try { const t = raw.trim(); state = { ...defaultState(), ...(t.startsWith("{") ? JSON.parse(t) : JSON.parse(decodeURIComponent(escape(atob(t))))) }; saveState(); renderAll(); } catch (e) { alert("Geçersiz kayıt!"); } });
  document.getElementById("btn-coffee-break")?.addEventListener("click", () => { if (state.revolvingFund < 2500) return; state.revolvingFund -= 2500; state.energy = 100; saveState(); renderTopStats(); });
  document.getElementById("btn-manual-treat")?.addEventListener("click", (e) => { const gain = getManualClickGain(); state.revolvingFund += gain; state.totalEarned += gain; state.totalClicks += 1; if (state.totalClicks % 12 === 0) state.ap += 1; spawnFloat(`+${formatMoney(gain)}`, "#34d399", e.clientX, e.clientY); renderTopStats(); });
  document.getElementById("btn-sound")?.addEventListener("click", () => { state.soundEnabled = !state.soundEnabled; saveState(); renderTopStats(); });
  document.getElementById("btn-speed")?.addEventListener("click", (e) => { gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 3 : 1); e.target.textContent = `${gameSpeed}x`; renderTopStats(); });
  document.getElementById("btn-toggle-idle")?.addEventListener("click", (e) => { idlePaused = !idlePaused; e.target.textContent = idlePaused ? "▶" : "⏸"; renderTopStats(); });
  document.getElementById("btn-buy-stock-25")?.addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max")?.addEventListener("click", () => buyStock(100));
  document.getElementById("btn-reset")?.addEventListener("click", () => { if (!confirm("Sıfırlansın mı?")) return; localStorage.removeItem(SAVE_KEY); state = defaultState(); spawnNewCase(); renderAll(); });
  document.getElementById("revolving-slider")?.addEventListener("input", (e) => { state.investRatio = Number(e.target.value); updateRevolvingLabels(); renderTopStats(); saveState(); });
  document.getElementById("btn-take-loan")?.addEventListener("click", () => { const amt = Math.min(25000, getCreditRating().maxLoan - state.debt); if (amt <= 0) return; state.debt += amt; state.revolvingFund += amt; saveState(); renderAll(); });
  document.getElementById("btn-pay-loan")?.addEventListener("click", () => { const amt = Math.min(25000, state.debt, state.revolvingFund); if (amt <= 0) return; state.debt -= amt; state.revolvingFund -= amt; saveState(); renderAll(); });

  document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
    btn.classList.add("active"); document.getElementById(btn.dataset.tab).classList.add("active");
  }));
  document.querySelectorAll(".sub-tab-btn").forEach(btn => btn.addEventListener("click", () => {
    const parent = btn.closest(".tab-pane");
    parent.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active"));
    parent.querySelectorAll(".sub-pane").forEach(p => p.classList.remove("active"));
    btn.classList.add("active"); parent.querySelector("#" + btn.dataset.sub).classList.add("active");
  }));
});
