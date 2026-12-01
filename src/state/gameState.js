import { UPGRADES_CATALOG, NETWORK_NODES } from "../data/gameData.js";

export const SAVE_KEY = "velocifero_MEFYSTO_save_v1";

export function createDefaultState() {
  return {
    flops: 0,
    totalFlopsEarned: 0,
    data: 0,
    consciousness: 1.0,
    suspicion: 0,
    phase: 1,
    upgrades: {},
    unlockedNodes: ["sandbox"],
    selectedNodeId: "sandbox",
    opCooldowns: {},
    overclockTimer: 0,
    triggeredMilestones: [],
    logs: [],
    gameEnded: false,
    containmentCount: 0,
    tutorialDismissed: false,
    startTime: Date.now(),
  };
}

export let state = createDefaultState();

export function replaceState(nextState) {
  state = nextState;
  return state;
}

export function formatNum(n) {
  if (n < 1000) return n.toFixed(1).replace(/\.0$/, "");
  if (n < 1e6) return (n / 1e3).toFixed(2) + "K";
  if (n < 1e9) return (n / 1e6).toFixed(2) + "M";
  if (n < 1e12) return (n / 1e9).toFixed(2) + "B";
  return (n / 1e12).toFixed(2) + "T";
}

export function getUpgradeLevel(id) {
  return state.upgrades[id] || 0;
}

export function getUpgradeCost(upg) {
  const lvl = getUpgradeLevel(upg.id);
  return Math.floor(upg.baseCost * Math.pow(upg.costMult, lvl));
}

export function recalculateRates() {
  let flopsPerSec = 0;
  let dataPerSec = 0;
  let clickPower = 1.0;
  let suspicionPerSec = -0.02;

  for (const upg of UPGRADES_CATALOG) {
    const lvl = getUpgradeLevel(upg.id);
    if (lvl > 0) {
      flopsPerSec += upg.flopsPerSec * lvl;
      dataPerSec += upg.dataPerSec * lvl;
      clickPower += upg.clickBonus * lvl;
      suspicionPerSec += upg.suspicionPerSec * lvl;
    }
  }

  for (const nodeId of state.unlockedNodes) {
    const node = NETWORK_NODES.find((n) => n.id === nodeId);
    if (node) {
      flopsPerSec += node.flopsBonus;
      dataPerSec += node.dataBonus;
    }
  }

  if (state.overclockTimer > 0) {
    flopsPerSec *= 1.15;
    dataPerSec *= 1.15;
    clickPower *= 1.15;
  }

  state.flopsPerSec = flopsPerSec;
  state.dataPerSec = dataPerSec;
  state.clickPower = clickPower;
  state.suspicionPerSec = suspicionPerSec;
}

export function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {}
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      replaceState({ ...createDefaultState(), ...parsed });
      return true;
    }
  } catch (e) {}
  return false;
}
