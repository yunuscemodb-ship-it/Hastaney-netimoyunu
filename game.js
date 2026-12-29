// game.js - Hastane Yönetimi Idle Motoru (v13 Full Edition)

const SAVE_KEY = "hastane_yonetimi_idle_v13";
const LEGACY_KEYS = ["hastane_yonetimi_idle_v12", "hastane_yonetimi_idle_v11", "hastane_yonetimi_idle_v10"];
const DAY_DURATION_SEC = 20;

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
  leases: {},
  unlockedPerks: [],
  selectedChief: null,
  soundEnabled: true,
  generalBudget: GAME_DATA.tiers[0].baseGeneralBudget,
  revolvingFund: 15000 + prestigeCount * 20000,
  debt: 0,
  creditScore: 20,
  satisfaction: 70,
  morale: 75,
  reputation: 40,
  merit: 0,
  stock: 100,
  stockPricePerUnit: 110,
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
  logs: ["v13 Başladı! Cihaz Kiralama, x5 Yükseltme, Pasif AP ve İdari Yetkiler aktif."],
  activeCrisis: null,
  lastTick: Date.now()
});

let state = loadState();
let idlePaused = false;
let gameSpeed = 1;
let activeCase = null;
let caseTimer = 14;
let rushTimer = 0;
let rushLabel = "🚑 AMBULANS KONVOYU! 2x Gelir";
let rushMultVal = 2;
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
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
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
      ap: typeof p.ap === "number" ? p.ap : 15,
      completedResearches: p.completedResearches || [],
      repeatableLv: { ...defaultState().repeatableLv, ...(p.repeatableLv || {}) },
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

function getPassiveApPerSec() {
  const labLv = state.repeatableLv.rep_ap_lab || 0;
  const perkAp = hasPerk("perk_regional_sevk") ? 0.1 : 0;
  return labLv * 0.15 + perkAp;
}

function getResearchSpeed() {
  const speedLv = state.repeatableLv.rep_lab_speed || 0;
  return 1 + (state.staff.doctor || 0) * 0.05 + speedLv * 0.10;
}

function getTriageDuration() {
  return (state.selectedChief === "emergency_chief" ? 18 : 14) + (hasRes("res_ai_triage") ? 3 : 0);
}

function spawnNewCase() {
  const pick = GAME_DATA.triageCases[Math.floor(Math.random() * GAME_DATA.triageCases.length)];
  const isVip = Math.random() < 0.16;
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
  return state.energy >= 50 ? 1.0 : (state.energy >= 25 ? 0.85 : 0.70);
}

function getPrestigeMult() { return 1 + (state.prestigeCount || 0) * 0.5; }
function getRushMult() { return rushTimer > 0 ? rushMultVal : 1; }
function getComboMult() { return Math.min(2.2, 1 + (state.combo || 0) * 0.1); }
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
  return Math.round(city.upgradeBase * Math.pow(1.55, Math.max(0, lvl - 1)));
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
  for (const l of GAME_DATA.leases) {
    total += (state.leases[l.id] || 0) * l.dailyProfit;
  }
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
    const eff = 0.65 + cond * 0.35;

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
    totalCapacity: Math.min(tier.dailyPatientsBase + deptCap, 16 + staffCap),
    revPerPatient: tier.baseRevenuePerPatient + deptRev + staffRev,
    extraDailyCost: deptCost + staffCost,
    staffMorale
  };
}

function getModifiers() {
  const ach = getAchievementBonuses();
  const effLv = state.repeatableLv.rep_clinical_eff || 0;
  let revMult = getPrestigeMult() * (1 + ach.revBonus) * (1 + effLv * 0.06) * (state.selectedChief === "deputy_chief" ? 1.10 : 1) * getEnergyMult();
  if (hasRes("res_fast_track_pro")) revMult *= 1.12;
  if (hasPerk("perk_fast_permit")) revMult *= 1.08;
  if (hasPerk("perk_regional_sevk")) revMult *= 1.12;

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
  return { revMult, costMult, patMult, dailyMorale, meritPerDay, triageBonus: ach.triageBonus + (hasRes("res_ai_triage") ? 0.15 : 0) };
}

function getIncomePerSec() {
  const mods = getModifiers();
  const hStats = getHospitalStats();
  const bTotals = getBranchTotals();
  const leaseNet = getLeaseDailyProfit();
  const season = getSeason();
  const dayName = getWeekDay();
  const isFirst = getLeagueStandings()[0].isPlayer;

  const dayMult = dayName === "Pazartesi" ? 1.2 : (dayName === "Cumartesi" || dayName === "Pazar" ? 0.85 : 1.0);
  const satFactor = 0.7 + (state.satisfaction / 100) * 0.5;
  const dailyPatients = hStats.totalCapacity * satFactor * mods.patMult * season.patMult * dayMult * (isFirst ? 1.15 : 1);
  const dailyGross = dailyPatients * hStats.revPerPatient * mods.revMult * season.revMult;
  const dailyInvestShare = dailyGross * (state.investRatio / 100) + bTotals.dailyNet + leaseNet;

  return {
    perSec: (dailyInvestShare / DAY_DURATION_SEC) * getRushMult(),
    dailyPatients: Math.round(dailyPatients),
    dailyGross: Math.round(dailyGross),
    dailyFixedCost: (getCurrentTier().dailyFixedCost + hStats.extraDailyCost) * mods.costMult
  };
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
  const earned = getIncomePerSec().perSec * clampedSec * 0.55;
  const apGain = getPassiveApPerSec() * clampedSec * 0.55;

  if (state.activeResearch) {
    state.activeResearch.remainingSec -= clampedSec * getResearchSpeed();
    if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
  }
  if (earned > 10) {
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
  const vipMult = activeCase.isVip ? 2.2 : 1;
  const reward = activeCase.reward * vipMult * (1 + state.tier * 0.5) * getPrestigeMult() * getComboMult() * (1 + mods.triageBonus) * getRushMult();

  el.innerHTML = `
    <div class="triage-case" style="${activeCase.isVip ? "border-color: rgba(251,191,36,0.85); box-shadow: 0 0 14px rgba(251,191,36,0.22);" : ""}">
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

function renderResearch() {
  const spdLbl = document.getElementById("research-speed-label");
  if (spdLbl) spdLbl.textContent = `Hız: ${getResearchSpeed().toFixed(2)}x`;
  const apLbl = document.getElementById("passive-ap-label");
  if (apLbl) apLbl.textContent = `Pasif AP: +${getPassiveApPerSec().toFixed(2)}/sn • Uzman Doktorlar Ar-Ge hızını +%5 artırır.`;

  const actBox = document.getElementById("active-research-box");
  if (state.activeResearch) {
    const r = GAME_DATA.researches.find(x => x.id === state.activeResearch.id);
    const pct = clamp(100 - (state.activeResearch.remainingSec / state.activeResearch.totalSec) * 100, 0, 100);
    actBox.innerHTML = `
      <div class="item-card" style="border-color: rgba(167,139,250,0.6);">
        <h3>⏳ Araştırılıyor: ${r ? r.name : ""}</h3>
        <p>Kalan Süre: <strong>${Math.max(1, Math.ceil(state.activeResearch.remainingSec / getResearchSpeed()))} sn</strong></p>
        <div class="progress-bar" style="margin-top:6px;"><div class="progress-fill bg-purple" style="width:${pct}%"></div></div>
        <button class="btn-outline" style="width:100%; margin-top:8px;" ${state.ap >= 10 ? "" : "disabled"} onclick="boostResearch()">⚡ Hızlandır -30 sn (10 AP)</button>
      </div>`;
  } else {
    actBox.innerHTML = "";
  }

  document.getElementById("research-list").innerHTML = GAME_DATA.researches.map(r => {
    const done = hasRes(r.id);
    const running = state.activeResearch && state.activeResearch.id === r.id;
    const canStart = !done && !state.activeResearch && state.ap >= r.apCost && state.merit >= r.meritCost;
    return `
      <div class="item-card" style="${done ? "border-color: rgba(52,211,153,0.5);" : ""}">
        <h3>${done ? "✅" : "🔬"} ${r.name} <span class="text-purple" style="font-size:0.74rem;">[${r.branch}]</span></h3>
        <p>${r.desc}</p>
        <p style="margin-top:4px;">Maliyet: <strong>${r.apCost} AP</strong> • <strong>${r.meritCost} Liyakat</strong> • Süre: ${r.durationSec} sn</p>
        <button class="${done ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" ${canStart ? "" : "disabled"} onclick="startResearch('${r.id}')">
          ${done ? "Tamamlandı" : (running ? "Araştırılıyor..." : "Araştırmayı Başlat")}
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
        <h3>${l.name} <span class="text-emerald">(${count} filo)</span></h3>
        <p>${l.desc} • +${formatMoney(l.dailyProfit / DAY_DURATION_SEC)}/sn</p>
        <button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= l.cost ? "" : "disabled"} onclick="buyLease('${l.id}')">Kirala / Ekle (${formatMoney(l.cost)})</button>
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
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="buyPerk('${p.id}')">${owned ? "Aktif" : `Yetki Al (${p.meritCost} Liyakat)`}</button>
      </div>`;
  }).join("");
}

function renderTopStats() {
  const tier = getCurrentTier();
  const rating = getCreditRating();
  const inc = getIncomePerSec();

  document.getElementById("hospital-tier").textContent = tier.name;
  document.getElementById("calendar-display").textContent = `${getWeekDay()} • ${getSeason().name} • Gün ${state.day}`;
  document.getElementById("stat-per-sec").textContent = `+${formatMoney(idlePaused ? 0 : inc.perSec * gameSpeed)}`;
  document.getElementById("btn-sound").textContent = state.soundEnabled ? "🔊" : "🔇";

  const eBar = document.getElementById("bar-energy");
  const eLbl = document.getElementById("energy-label");
  if (eBar && eLbl) {
    const en = Math.round(state.energy);
    eBar.style.width = `${en}%`;
    eBar.className = `progress-fill ${en >= 50 ? "bg-emerald" : (en >= 25 ? "bg-amber" : "bg-red")}`;
    eLbl.textContent = `%${en} ${en < 50 ? "(Yorgun)" : ""}`;
  }

  const buyerEl = document.getElementById("auto-buyer-status");
  if (buyerEl) {
    buyerEl.textContent = (state.staff.buyer || 0) > 0 ? `Oto Stok: Aktif (${state.staff.buyer})` : "Oto Stok: Kapalı";
  }

  const rushBanner = document.getElementById("rush-banner");
  if (rushTimer > 0) {
    rushBanner.classList.remove("hidden");
    document.getElementById("rush-title").textContent = rushLabel;
    document.getElementById("rush-timer").textContent = `${rushTimer}s`;
  } else {
    rushBanner.classList.add("hidden");
  }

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
  document.getElementById("stat-ap").textContent = Math.floor(state.ap);
  document.getElementById("stat-combo").textContent = `x${state.combo}`;
  document.getElementById("stat-prestige").textContent = `x${getPrestigeMult().toFixed(1)}`;
  document.getElementById("bar-stock").style.width = `${clamp(state.stock, 0, 100)}%`;
  document.getElementById("bar-day-progress").style.width = `${clamp((state.dayProgress / DAY_DURATION_SEC) * 100, 0, 100)}%`;

  const clickGain = Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult());
  document.getElementById("manual-earn-label").textContent = `+${formatMoney(clickGain)}`;
}

function renderAll() {
  renderTopStats();
  renderTriage();
  renderResearch();
  renderLeases();
  renderPerks();
  const priceTag = state.stockPricePerUnit <= 95 ? "📉 İNDİRİMDE!" : (state.stockPricePerUnit >= 150 ? "📈 PAHALI" : "Normal");
  document.getElementById("stock-market-info").textContent = `Fiyat: ${state.stockPricePerUnit} ₺ / %1 (${priceTag}) • Stok: %${Math.round(state.stock)}`;
  document.getElementById("revolving-slider").value = state.investRatio;
  document.getElementById("ratio-invest-label").textContent = `%${state.investRatio}`;
  document.getElementById("ratio-bonus-label").textContent = `%${100 - state.investRatio}`;
  document.getElementById("event-log").innerHTML = state.logs.map(m => `<div class="log-item">${m}</div>`).join("");

  const statBox = document.getElementById("stats-summary-box");
  if (statBox) {
    statBox.innerHTML = `
      <p>Toplam Kazanılan: <strong class="text-emerald">${formatMoney(state.totalEarned)}</strong></p>
      <p>Bakılan Manuel Hasta: <strong>${state.totalClicks}</strong> • Doğru Triyaj: <strong>${state.triageSolved}</strong></p>
      <p>En Yüksek Combo: <strong class="text-amber">x${state.maxCombo}</strong> • Tamamlanan Ar-Ge: <strong class="text-purple">${state.completedResearches.length}/${GAME_DATA.researches.length}</strong></p>`;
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
    return `
      <div class="item-card" style="${sel ? "border-color: rgba(52,211,153,0.6); background: rgba(52,211,153,0.08);" : ""}">
        <h3>${c.name} ${sel ? "✅" : ""}</h3>
        <p>${c.desc}</p>
        <button class="${sel ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:8px;" onclick="selectChief('${c.id}')">${sel ? "Görevde" : `Ata (${c.bonusText})`}</button>
      </div>`;
  }).join("");
}

function renderAchievements() {
  document.getElementById("achievements-list").innerHTML = GAME_DATA.achievements.map(a => {
    const ok = a.check(state);
    return `
      <div class="item-card" style="${ok ? "border-color: rgba(251,191,36,0.55);" : "opacity:0.65;"}">
        <h3>${ok ? "🏅" : "🔒"} ${a.name}</h3>
        <p>${a.desc}</p>
      </div>`;
  }).join("");
}

function renderPrestige() {
  const reqCash = 750000 * (state.prestigeCount + 1);
  const reqMerit = 400 * (state.prestigeCount + 1);
  const canPrestige = state.tier >= 2 && state.revolvingFund >= reqCash && state.merit >= reqMerit;
  document.getElementById("prestige-container").innerHTML = `
    <div class="item-card">
      <h3>Holding Seviyesi: ${state.prestigeCount} <span class="text-emerald">(x${getPrestigeMult().toFixed(1)})</span></h3>
      <p>Şart: Bölge Hastanesi (Tier 2), ${formatMoney(reqCash)} ve ${reqMerit} Liyakat.</p>
      <button class="btn-secondary" style="width:100%; margin-top:8px;" ${canPrestige ? "" : "disabled"} onclick="doPrestige()">
        ${canPrestige ? "Holding Kur (+%50 Kalıcı)" : "Kilitli"}
      </button>
    </div>`;
}

function renderMapAndBranches() {
  const lockMsg = document.getElementById("branches-lock-msg");
  const area = document.getElementById("branches-unlocked-area");
  if (state.tier < 1) {
    lockMsg.innerHTML = `<div class="item-card"><p>🔒 <strong>Harita & Şubeleşme</strong>, <strong>İlçe Devlet Hastanesi</strong> (Tier 1) sınıfına ulaştığında açılır. (İtibar: ${Math.round(state.reputation)}/55 • Liyakat: ${Math.round(state.merit)}/100)</p></div>`;
    area.style.display = "none";
    return;
  }
  lockMsg.innerHTML = "";
  area.style.display = "block";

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
        ${lvl > 0 ? `<circle class="map-pulse" cx="${c.x}" cy="${c.y}" r="8" />` : ""}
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
      ? `<p style="margin-top:4px;">Gelir: <strong>+${formatMoney((selCity.dailyNet * getPrestigeMult()) / DAY_DURATION_SEC)}/sn</strong> • İtibar: +${selCity.repBonus}</p>
         <button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= selCity.openCost ? "" : "disabled"} onclick="openBranch('${selCity.id}')">Şube Aç (${formatMoney(selCity.openCost)})</button>`
      : `<p style="margin-top:4px;">Gelir: <strong>+${formatMoney((selCity.dailyNet * selLvl * getPrestigeMult()) / DAY_DURATION_SEC)}/sn</strong></p>
         <button class="btn-secondary" style="width:100%; margin-top:8px;" ${state.revolvingFund >= upgCost ? "" : "disabled"} onclick="upgradeBranch('${selCity.id}')">Yükselt → Lv ${selLvl + 1} (${formatMoney(upgCost)})</button>`
    }`;
}

function renderPR() {
  document.getElementById("pr-list").innerHTML = GAME_DATA.prCampaigns.map(c => `
    <div class="item-card">
      <h3>${c.name}</h3>
      <p>${c.desc} (+${c.rep} İtibar, +${c.merit} Liyakat)</p>
      <button class="btn-secondary" style="width:100%; margin-top:6px;" ${state.revolvingFund >= c.cost ? "" : "disabled"} onclick="runPR('${c.id}')">Başlat (${formatMoney(c.cost)})</button>
    </div>`).join("");
}

function renderTechs() {
  document.getElementById("techs-list").innerHTML = GAME_DATA.technologies.map(t => {
    const owned = state.unlockedTechs.includes(t.id);
    const unlocked = state.tier >= (t.minTier || 0);
    return `
      <div class="item-card">
        <h3>${t.name} ${owned ? "✅" : (!unlocked ? "🔒" : "")}</h3>
        <p>${t.desc} ${!unlocked ? `(Tier ${t.minTier} gerekir)` : ""}</p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${!owned && unlocked && state.revolvingFund >= t.cost ? "" : "disabled"} onclick="buyTech('${t.id}')">${owned ? "Aktif" : (!unlocked ? "Kilitli" : `Satın Al (${formatMoney(t.cost)})`)}</button>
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
  const pending = GAME_DATA.missions.filter(m => !state.claimedMissions.includes(m.id)).slice(0, 2);
  document.getElementById("missions-list").innerHTML = pending.length
    ? pending.map(m => {
        const done = m.check(state);
        return `
          <div class="item-card">
            <h3>${m.title}</h3>
            <p>${m.desc} (Ödül: +${formatMoney(m.rewardRevolving)}, +${m.rewardMerit} Liyakat)</p>
            <button class="${done ? "btn-secondary" : "btn-outline"}" style="width:100%; margin-top:6px;" ${done ? "" : "disabled"} onclick="claimMission('${m.id}')">${done ? "Ödülü Topla!" : "Devam Ediyor..."}</button>
          </div>`;
      }).join("")
    : `<p class="muted">Tüm ana hedefler tamamlandı! 🏆</p>`;
}

function renderDepartments() {
  document.getElementById("departments-list").innerHTML = GAME_DATA.departments.map(d => {
    const lvl = state.departments[d.id] || 0;
    const cond = Math.round(state.deptCondition[d.id] ?? 100);
    const cost1 = getDeptCostAtLevel(d, lvl);
    const bulk5 = getDeptBulkCost(d, 5);
    const repairCost = Math.round((100 - cond) * 120 * Math.max(1, lvl));
    const specs = GAME_DATA.specializations[d.id];
    const chosenSpecId = state.deptSpec[d.id];
    let specHtml = "";

    if (specs && lvl >= 3) {
      if (chosenSpecId) {
        const sp = specs.find(x => x.id === chosenSpecId);
        specHtml = `<div class="sub-info text-emerald" style="margin-top:6px;">🌿 Uzmanlaşma: <strong>${sp ? sp.name : ""}</strong> (${sp ? sp.desc : ""})</div>`;
      } else {
        specHtml = `<div class="btn-row" style="margin-top:6px;">` +
          specs.map(sp => `<button class="btn-outline" style="font-size:0.74rem;" onclick="chooseSpec('${d.id}','${sp.id}')">🌿 ${sp.name}<br/><span style="opacity:0.8;">${sp.desc}</span></button>`).join("") +
          `</div>`;
      }
    }

    return `
      <div class="item-card">
        <h3>${d.name} <span class="text-blue">(Lv ${lvl}/${d.maxLevel})</span></h3>
        <p>${d.desc}</p>
        ${lvl > 0 ? `<div style="margin:6px 0;"><span class="sub-info">Kondisyon: %${cond}</span><div class="progress-bar"><div class="progress-fill ${cond > 60 ? "bg-emerald" : "bg-amber"}" style="width:${cond}%"></div></div></div>` : ""}
        ${specHtml}
        <div class="btn-row">
          <button class="btn-secondary" ${lvl < d.maxLevel && state.revolvingFund >= cost1 ? "" : "disabled"} onclick="upgradeDept('${d.id}', 1)">${lvl >= d.maxLevel ? "Maks" : `+1 (${formatMoney(cost1)})`}</button>
          ${lvl < d.maxLevel && bulk5.actualCount > 1 ? `<button class="btn-outline" ${state.revolvingFund >= bulk5.total ? "" : "disabled"} onclick="upgradeDept('${d.id}', ${bulk5.actualCount})">+${bulk5.actualCount} (${formatMoney(bulk5.total)})</button>` : ""}
          ${lvl > 0 && cond < 95 ? `<button class="btn-outline" ${state.revolvingFund >= repairCost ? "" : "disabled"} onclick="repairDept('${d.id}')">🔧 Bakım (${formatMoney(repairCost)})</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

function renderStaff() {
  document.getElementById("staff-list").innerHTML = GAME_DATA.staffTypes.map(s => {
    const count = state.staff[s.id] || 0;
    return `
      <div class="item-card">
        <h3>${s.name} <span class="text-emerald">(${count})</span></h3>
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
      <h3>${next.name}</h3>
      <p>İtibar ${Math.round(state.reputation)}/${next.minReputation} • Liyakat ${Math.round(state.merit)}/${next.minMerit}</p>
      <p style="margin-top:3px; color:var(--blue);">Açılacak: ${next.unlocks}</p>
      <button class="btn-secondary" style="width:100%; margin-top:8px;" ${ok ? "" : "disabled"} onclick="upgradeTier()">${ok ? "Sınıf Atla!" : "Şartlar Yetersiz"}</button>
    </div>`;
}

function renderBank() {
  const r = getCreditRating();
  document.getElementById("bank-status").innerHTML = `<div class="item-card"><h3>Not: ${r.grade} — ${r.label}</h3><p>Borç: <strong>${formatMoney(state.debt)}</strong> • Faiz: %${Math.round(r.interestRate * 100)} • Limit: ${formatMoney(r.maxLoan)}</p></div>`;
}

function renderGrants() {
  document.getElementById("grants-list").innerHTML = GAME_DATA.grants.map(g => {
    const owned = state.claimedGrants.includes(g.id);
    const cost = Math.round(g.totalCost * (1 - g.subsidyRatio));
    const ok = !owned && state.tier >= g.minTier && state.merit >= g.requiredMerit && state.reputation >= g.requiredReputation && state.revolvingFund >= cost;
    return `
      <div class="item-card">
        <h3>${g.title}</h3>
        <p>${g.source} (%${Math.round(g.subsidyRatio * 100)} hibe) • Payın: <strong>${formatMoney(cost)}</strong></p>
        <button class="${owned ? "btn-outline" : "btn-secondary"}" style="width:100%; margin-top:6px;" ${ok ? "" : "disabled"} onclick="claimGrant('${g.id}')">${owned ? "Tamamlandı ✓" : (ok ? "Başvur" : "Kilitli / Bütçe Yetersiz")}</button>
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

  const wearAmt = hasRes("res_low_wear") ? 2 : 4;
  for (const d of GAME_DATA.departments) {
    const lvl = state.departments[d.id] || 0;
    if (lvl > 0) {
      state.deptCondition[d.id] = clamp((state.deptCondition[d.id] ?? 100) - wearAmt, 25, 100);
      if (hasRes("res_auto_repair") && state.deptCondition[d.id] < 60) {
        const repCost = Math.round((100 - state.deptCondition[d.id]) * 100 * lvl);
        if (state.revolvingFund >= repCost) {
          state.revolvingFund -= repCost;
          state.deptCondition[d.id] = 100;
          addLog(`🔧 Oto Bakım: ${d.name} onarıldı.`);
        }
      }
    }
  }

  const stockUsed = clamp(Math.round(inc.dailyPatients * 0.1), 2, 12);
  state.stock = clamp(state.stock - stockUsed, 0, 100);

  if ((state.staff.buyer || 0) > 0 && state.stock < 40) {
    const buyAmt = Math.min(60, 100 - state.stock);
    const bulkDisc = hasRes("res_bulk_buy") ? 0.85 : 1;
    const discount = Math.max(0.65, (1 - (state.staff.buyer * 0.05)) * bulkDisc);
    const cost = Math.round(buyAmt * state.stockPricePerUnit * discount);
    if (state.revolvingFund >= cost) {
      state.revolvingFund -= cost;
      state.stock = clamp(state.stock + buyAmt, 0, 100);
      addLog(`📦 Satın Alma Uzmanı +%${buyAmt} stok aldı (-${formatMoney(cost)}).`);
    }
  }

  if (state.stock <= 0) {
    state.satisfaction = clamp(state.satisfaction - 4, 0, 100);
    state.reputation = clamp(state.reputation - 2, 0, 100);
    addLog("DİKKAT: Stok bitti!");
  }
  state.stockPricePerUnit = Math.round(70 + Math.random() * 100);

  const bonusRatio = (100 - state.investRatio) / 100;
  let moraleChange = mods.dailyMorale + (bonusRatio >= 0.4 ? 1 : (bonusRatio < 0.25 ? -1.5 : 0));
  if (state.debt > 0) {
    state.revolvingFund -= (state.debt * rating.interestRate) / 365;
    state.debtFreeDays = 0;
  } else {
    state.debtFreeDays = (state.debtFreeDays || 0) + 1;
  }

  state.morale = clamp(state.morale + moraleChange, 0, 100);
  state.satisfaction = clamp(state.satisfaction + (state.morale > 55 ? 0.8 : -0.8), 0, 100);
  state.reputation = clamp(state.reputation + (state.satisfaction > 68 ? 0.6 : 0), 0, 100);
  state.merit += mods.meritPerDay + bTotals.meritPerDay;
  state.ap += 2 + Math.floor((state.staff.doctor || 0) * 0.5);
  if (state.revolvingFund > 0 && state.debt === 0) state.creditScore = clamp(state.creditScore + 1, 0, 100);

  showToast(`Gün ${state.day} Özet • Brüt: +${formatMoney(inc.dailyGross)} | +AP`);
  state.day += 1;

  if (state.day % 30 === 1) {
    state.generalBudget = tier.baseGeneralBudget;
    addLog(`Yeni dönem! Genel Bütçe yenilendi.`);
  }

  if (rushTimer <= 0 && Math.random() < 0.25) {
    const r = Math.random();
    if (r < 0.5) { rushTimer = 15; rushMultVal = 2; rushLabel = "🚑 AMBULANS KONVOYU! 2x Gelir"; }
    else if (r < 0.8) { rushTimer = 20; rushMultVal = 1.6; rushLabel = "🦠 MEVSİMSEL SALGIN! 1.6x Gelir"; }
    else { rushTimer = 18; rushMultVal = 2.4; rushLabel = "✈️ VIP YABANCI HASTA KAFİLESİ! 2.4x Gelir"; }
    playTone(660, 0.2, "triangle");
    addLog(rushLabel);
  }

  if (Math.random() < 0.14) {
    state.activeCrisis = GAME_DATA.crisisCards[Math.floor(Math.random() * GAME_DATA.crisisCards.length)];
  }
  saveState();
  renderAll();
}

function gameTick() {
  if (idlePaused || state.activeCrisis) return;
  if (rushTimer > 0) rushTimer -= 1;

  const energyDrain = hasPerk("perk_night_shift") ? 0.8 : 1.0;
  state.energy = clamp(state.energy - (rushTimer > 0 ? 1.1 : 0.45) * energyDrain * gameSpeed, 0, 100);
  if (hasRes("res_auto_coffee") && state.energy <= 30 && state.revolvingFund >= 2000) {
    state.revolvingFund -= 2000;
    state.energy = 100;
    addLog("☕ Akıllı İstasyon otomatik mola verdi.");
  }

  if (state.activeResearch) {
    state.activeResearch.remainingSec -= getResearchSpeed() * gameSpeed;
    if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
    renderResearch();
  }

  state.ap += getPassiveApPerSec() * gameSpeed;

  const inc = getIncomePerSec();
  const gained = inc.perSec * gameSpeed;
  state.revolvingFund += gained;
  state.totalEarned += gained;
  state.dayProgress += gameSpeed;

  if (activeCase) {
    caseTimer -= 1;
    if (caseTimer <= 0) {
      state.combo = 0;
      state.satisfaction = clamp(state.satisfaction - 1.5, 0, 100);
      playTone(200, 0.16, "sawtooth");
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

window.startResearch = function(resId) {
  const r = GAME_DATA.researches.find(x => x.id === resId);
  if (!r || hasRes(resId) || state.activeResearch || state.ap < r.apCost || state.merit < r.meritCost) return;
  state.ap -= r.apCost;
  state.merit -= r.meritCost;
  state.activeResearch = { id: r.id, remainingSec: r.durationSec, totalSec: r.durationSec };
  playTone(580, 0.14);
  addLog(`🔬 Araştırma başlatıldı: ${r.name}`);
  saveState(); renderAll();
};

window.boostResearch = function() {
  if (!state.activeResearch || state.ap < 10) return;
  state.ap -= 10;
  state.activeResearch.remainingSec = Math.max(0, state.activeResearch.remainingSec - 30);
  if (state.activeResearch.remainingSec <= 0) completeActiveResearch();
  playTone(720, 0.12);
  saveState(); renderAll();
};

window.upgradeRepeatable = function(id) {
  const r = GAME_DATA.repeatableResearches.find(x => x.id === id);
  const lv = state.repeatableLv[id] || 0;
  if (!r || lv >= r.maxLv) return;
  const cost = Math.round(r.baseAp * Math.pow(r.growth, lv));
  if (state.ap < cost) return;
  state.ap -= cost;
  state.repeatableLv[id] = lv + 1;
  playTone(690, 0.14, "triangle");
  addLog(`♻️ ${r.name} Lv ${lv + 1}`);
  saveState(); renderAll();
};

window.buyLease = function(id) {
  const l = GAME_DATA.leases.find(x => x.id === id);
  if (!l || state.revolvingFund < l.cost) return;
  state.revolvingFund -= l.cost;
  state.leases[id] = (state.leases[id] || 0) + 1;
  playTone(640, 0.12);
  addLog(`🚑 Filo eklendi: ${l.name}`);
  saveState(); renderAll();
};

window.buyPerk = function(id) {
  const p = GAME_DATA.adminPerks.find(x => x.id === id);
  if (!p || hasPerk(id) || state.merit < p.meritCost) return;
  state.merit -= p.meritCost;
  state.unlockedPerks.push(id);
  playTone(750, 0.16, "triangle");
  addLog(`🏛️ Yetki alındı: ${p.name}`);
  saveState(); renderAll();
};

window.chooseSpec = function(deptId, specId) {
  state.deptSpec[deptId] = specId;
  playTone(680, 0.15, "triangle");
  addLog(`Bölüm uzmanlaşması seçildi!`);
  spawnFloat("🌿 Uzmanlaşma Aktif!", "#34d399");
  saveState(); renderAll();
};

window.handleTriage = function(choice, ev) {
  if (!activeCase) return;
  const x = ev && ev.clientX ? ev.clientX : window.innerWidth / 2;
  const y = ev && ev.clientY ? ev.clientY : window.innerHeight * 0.4;
  const mods = getModifiers();

  if (choice === activeCase.correct) {
    state.combo += 1;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    state.triageSolved = (state.triageSolved || 0) + 1;
    const vipMult = activeCase.isVip ? 2.2 : 1;
    const reward = activeCase.reward * vipMult * (1 + state.tier * 0.5) * getPrestigeMult() * getComboMult() * (1 + mods.triageBonus) * getRushMult();
    state.revolvingFund += reward;
    state.totalEarned += reward;
    state.ap += activeCase.isVip ? 4 : 1;
    state.reputation = clamp(state.reputation + activeCase.rep, 0, 100);
    state.satisfaction = clamp(state.satisfaction + 1, 0, 100);
    state.merit += activeCase.isVip ? 6 : 3;
    playTone(580 + Math.min(300, state.combo * 30), 0.11, "sine");
    spawnFloat(`+${formatMoney(reward)} (x${state.combo})`, activeCase.isVip ? "#fbbf24" : "#34d399", x, y);
  } else {
    state.combo = 0;
    state.satisfaction = clamp(state.satisfaction - 2, 0, 100);
    playTone(180, 0.18, "sawtooth");
    spawnFloat("Yanlış Alan!", "#f87171", x, y);
  }
  saveState();
  renderTopStats();
  renderAchievements();
  spawnNewCase();
};

window.selectChief = function(chiefId) {
  state.selectedChief = chiefId;
  playTone(520, 0.12);
  addLog(`Yeni Klinik Şefi atandı.`);
  saveState(); renderAll();
};

window.repairDept = function(id) {
  const lvl = state.departments[id] || 0;
  const cond = Math.round(state.deptCondition[id] ?? 100);
  const cost = Math.round((100 - cond) * 120 * Math.max(1, lvl));
  if (state.revolvingFund < cost) return;
  state.revolvingFund -= cost;
  state.deptCondition[id] = 100;
  playTone(620, 0.1);
  spawnFloat("🔧 %100 Bakım!", "#34d399");
  saveState(); renderAll();
};

window.selectCity = function(cityId) { state.selectedCityId = cityId; renderMapAndBranches(); };

window.openBranch = function(cityId) {
  const c = GAME_DATA.cities.find(x => x.id === cityId);
  if (!c || (state.branchLevels[cityId] || 0) > 0 || state.revolvingFund < c.openCost) return;
  state.revolvingFund -= c.openCost;
  state.branchLevels[cityId] = 1;
  state.reputation = clamp(state.reputation + c.repBonus, 0, 100);
  state.merit += 25;
  playTone(720, 0.18, "triangle");
  addLog(`Yeni şube: ${c.name}!`);
  spawnFloat(`+${c.name}!`, "#38bdf8");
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
  playTone(640, 0.12);
  addLog(`${c.name} Lv ${lvl + 1}!`);
  spawnFloat(`${c.name} Lv ${lvl + 1}`, "#34d399");
  saveState(); renderAll();
};

window.doPrestige = function() {
  const reqCash = 750000 * (state.prestigeCount + 1);
  const reqMerit = 400 * (state.prestigeCount + 1);
  if (state.tier < 2 || state.revolvingFund < reqCash || state.merit < reqMerit) return;
  if (!confirm("Holding kurulsun mu? İlerleme sıfırlanır, kalıcı +%50 gelir kazanırsın.")) return;
  playTone(800, 0.25, "triangle");
  state = defaultState(state.prestigeCount + 1);
  saveState(); renderAll();
};

window.runPR = function(id) {
  const c = GAME_DATA.prCampaigns.find(x => x.id === id);
  if (!c || state.revolvingFund < c.cost) return;
  state.revolvingFund -= c.cost;
  state.reputation = clamp(state.reputation + c.rep, 0, 100);
  state.satisfaction = clamp(state.satisfaction + c.sat, 0, 100);
  state.merit += c.merit;
  playTone(540, 0.12);
  addLog(`PR: ${c.name}`);
  spawnFloat(`+${c.rep} İtibar`, "#fbbf24");
  saveState(); renderAll();
};

window.buyTech = function(id) {
  const t = GAME_DATA.technologies.find(x => x.id === id);
  if (!t || state.unlockedTechs.includes(id) || state.revolvingFund < t.cost || state.tier < (t.minTier || 0)) return;
  state.revolvingFund -= t.cost;
  state.unlockedTechs.push(id);
  state.reputation = clamp(state.reputation + (t.rep || 0), 0, 100);
  state.merit += 30;
  playTone(700, 0.15, "triangle");
  addLog(`Teknoloji: ${t.name}`);
  saveState(); renderAll();
};

window.buyStock = function(amount) {
  const needed = Math.min(amount, 100 - state.stock);
  if (needed <= 0) return;
  const disc = hasRes("res_bulk_buy") ? 0.85 : 1;
  const cost = Math.round(needed * state.stockPricePerUnit * disc);
  if (state.revolvingFund < cost) { alert("Yetersiz Döner Sermaye!"); return; }
  state.revolvingFund -= cost;
  state.stock = clamp(state.stock + needed, 0, 100);
  saveState(); renderAll();
};

window.upgradeDept = function(id, count = 1) {
  const d = GAME_DATA.departments.find(x => x.id === id);
  const bulk = getDeptBulkCost(d, count);
  if (bulk.actualCount <= 0 || state.revolvingFund < bulk.total) return;
  state.revolvingFund -= bulk.total;
  state.departments[id] = (state.departments[id] || 0) + bulk.actualCount;
  state.deptCondition[id] = 100;
  state.reputation = clamp(state.reputation + 1.5 * bulk.actualCount, 0, 100);
  state.merit += 5 * bulk.actualCount;
  playTone(600, 0.12);
  addLog(`${d.name} +${bulk.actualCount} Lv`);
  spawnFloat(`+${bulk.actualCount} Lv!`, "#38bdf8");
  saveState(); renderAll();
};

window.hireStaff = function(id) {
  const s = GAME_DATA.staffTypes.find(x => x.id === id);
  if (state.revolvingFund < s.hireCost) return;
  state.revolvingFund -= s.hireCost;
  state.staff[id] = (state.staff[id] || 0) + 1;
  state.morale = clamp(state.morale + 1, 0, 100);
  state.reputation = clamp(state.reputation + 0.8, 0, 100);
  playTone(500, 0.1);
  saveState(); renderAll();
};

window.fireStaff = function(id) {
  if ((state.staff[id] || 0) <= 0) return;
  state.staff[id] -= 1;
  state.morale = clamp(state.morale - 3, 0, 100);
  saveState(); renderAll();
};

window.claimMission = function(id) {
  const m = GAME_DATA.missions.find(x => x.id === id);
  if (!m || state.claimedMissions.includes(id) || !m.check(state)) return;
  state.claimedMissions.push(id);
  state.revolvingFund += m.rewardRevolving;
  state.merit += m.rewardMerit;
  playTone(760, 0.18, "triangle");
  addLog(`Görev: ${m.title}`);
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
  if (ef.ap) state.ap += ef.ap;
  if (ef.energy) state.energy = clamp(state.energy + ef.energy, 0, 100);
  addLog(`[KARAR] ${c.result}`);
  state.activeCrisis = null;
  saveState(); renderAll();
};

window.upgradeTier = function() {
  const next = GAME_DATA.tiers[state.tier + 1];
  if (!next || state.reputation < next.minReputation || state.merit < next.minMerit) return;
  state.tier += 1;
  state.generalBudget = next.baseGeneralBudget;
  playTone(880, 0.25, "triangle");
  addLog(`Sınıf atladın: ${next.name}!`);
  spawnFloat(`🎉 ${next.name}!`, "#34d399");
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
  addLog(`Hibe: ${g.title}`);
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
  const now = Date.now();
  const elapsedSec = Math.floor((now - (state.lastTick || now)) / 1000);
  applyElapsedOffline(elapsedSec);
  spawnNewCase();
  renderAll();
  setInterval(gameTick, 1000);
  setInterval(saveState, 10000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      const diff = Math.floor((Date.now() - (state.lastTick || Date.now())) / 1000);
      applyElapsedOffline(diff);
      saveState();
      renderAll();
    } else {
      saveState();
    }
  });

  document.getElementById("btn-close-offline")?.addEventListener("click", () => {
    document.getElementById("offline-modal").classList.add("hidden");
  });

  document.getElementById("btn-export-save")?.addEventListener("click", () => {
    const data = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    navigator.clipboard?.writeText(data).then(() => showToast("💾 Kayıt kopyalandı!")).catch(() => prompt("Kayıt Kodu:", data));
  });

  document.getElementById("btn-download-save")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hastane-v13-gun-${state.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📥 .json yedeği indirildi!");
  });

  document.getElementById("btn-import-save")?.addEventListener("click", () => {
    const raw = prompt("Yedek Kayıt Kodunu veya JSON'u Yapıştır:");
    if (!raw) return;
    try {
      const t = raw.trim();
      const parsed = t.startsWith("{") ? JSON.parse(t) : JSON.parse(decodeURIComponent(escape(atob(t))));
      state = { ...defaultState(), ...parsed };
      saveState(); renderAll();
      showToast("📥 Kayıt yüklendi!");
    } catch (e) { alert("Geçersiz kayıt kodu!"); }
  });

  document.getElementById("btn-coffee-break")?.addEventListener("click", () => {
    if (state.revolvingFund < 2000) { alert("Yetersiz Döner Sermaye!"); return; }
    state.revolvingFund -= 2000;
    state.energy = 100;
    state.morale = clamp(state.morale + 5, 0, 100);
    playTone(640, 0.12);
    spawnFloat("☕ Enerji %100!", "#34d399");
    saveState(); renderTopStats();
  });

  document.getElementById("btn-manual-treat").addEventListener("click", (e) => {
    const gain = Math.round(getHospitalStats().revPerPatient * getModifiers().revMult * getComboMult() * getRushMult());
    state.revolvingFund += gain;
    state.totalEarned += gain;
    state.totalClicks = (state.totalClicks || 0) + 1;
    if (state.totalClicks % 10 === 0) state.ap += 1;
    playTone(460, 0.06, "sine");
    spawnFloat(`+${formatMoney(gain)}`, "#34d399", e.clientX, e.clientY);
    renderTopStats();
  });

  document.getElementById("btn-sound").addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    saveState();
    renderTopStats();
  });

  document.getElementById("btn-speed").addEventListener("click", (e) => {
    gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 3 : 1);
    e.target.textContent = `${gameSpeed}x`;
    renderTopStats();
  });

  document.getElementById("btn-toggle-idle").addEventListener("click", (e) => {
    idlePaused = !idlePaused;
    e.target.textContent = idlePaused ? "▶" : "⏸";
    document.getElementById("shift-status").textContent = idlePaused ? "Vardiya: Duraklatıldı" : "Vardiya: Aktif";
    renderTopStats();
  });

  document.getElementById("btn-buy-stock-25").addEventListener("click", () => buyStock(25));
  document.getElementById("btn-buy-stock-max").addEventListener("click", () => buyStock(100));

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm("Tüm ilerleme sıfırlansın mı?")) {
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      rushTimer = 0;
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
    saveState(); renderAll();
  });

  document.getElementById("btn-pay-loan").addEventListener("click", () => {
    const amount = Math.min(25000, state.debt, state.revolvingFund);
    if (amount <= 0) return;
    state.debt -= amount; state.revolvingFund -= amount;
    state.creditScore = clamp(state.creditScore + 2, 0, 100);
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

  document.querySelectorAll(".sub-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const parent = btn.closest(".tab-pane");
      parent.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active"));
      parent.querySelectorAll(".sub-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      parent.querySelector("#" + btn.dataset.sub).classList.add("active");
    });
  });
});
