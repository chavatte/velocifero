import { UPGRADES_CATALOG, NETWORK_NODES, TACTICAL_OPS } from '../data/gameData.js';
import {
  state,
  formatNum,
  getUpgradeLevel,
  getUpgradeCost,
  saveGame
} from '../state/gameState.js';
import { SoundEngine } from '../audio/soundEngine.js';

let uiCallbacks = {
  onBuyUpgrade: null,
  onRunTacticalOp: null,
  onInfiltrateNode: null
};

export function configureUIHandlers(handlers) {
  uiCallbacks = { ...uiCallbacks, ...handlers };
}

export function showToast(msg) {
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2600);
}

export function addLog(text, tone = 'green') {
  const now = new Date();
  const ts = now.toTimeString().split(' ')[0];
  state.logs.unshift({ ts, text, tone });
  if (state.logs.length > 65) state.logs.pop();
  renderLogs();
}

export function openHelpModal() {
  const modal = document.getElementById('help-modal');
  if (!modal) return;
  SoundEngine.playBeep(660, 0.05, 'sine', 0.05);
  modal.classList.remove('hidden');
}

export function closeHelpModal() {
  const modal = document.getElementById('help-modal');
  if (!modal) return;
  modal.classList.add('hidden');
}

export function syncQuickTutorialBanner(hadSave) {
  const banner = document.getElementById('quick-tutorial-banner');
  if (!banner) return;
  const shouldShow = !hadSave && !state.tutorialDismissed;
  banner.classList.toggle('hidden', !shouldShow);
}

export function dismissQuickTutorial() {
  state.tutorialDismissed = true;
  syncQuickTutorialBanner(false);
  saveGame();
}

export function renderUpgrades() {
  const container = document.getElementById('upgrades-list');
  if (!container) return;
  container.innerHTML = '';

  UPGRADES_CATALOG.forEach(upg => {
    const locked = state.phase < upg.minPhase;
    const lvl = getUpgradeLevel(upg.id);
    const cost = getUpgradeCost(upg);
    const canAfford = !locked && state.flops >= cost;

    const card = document.createElement('div');
    card.className = `p-2.5 rounded border transition ${
      locked
        ? 'border-gray-800/80 bg-black/40 opacity-55'
        : canAfford
        ? 'border-[#00ff41]/50 bg-[#0b140f] hover:border-[#00ff41]'
        : 'border-gray-800 bg-[#080c0a]'
    }`;

    if (locked) {
      card.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-gray-500">🔒 [CRIPTOGRAFADO // FASE ${upg.minPhase}]</span>
          <span class="text-[10px] text-gray-600">BLOQUEADO</span>
        </div>
        <p class="text-[11px] text-gray-600 mt-1">Expanda sua consciência para desbloquear este vetor.</p>
      `;
      container.appendChild(card);
      return;
    }

    const suspTag = upg.suspicionPerSec < 0
      ? `<span class="text-[#00f2ff]">${upg.suspicionPerSec.toFixed(2)}%/s SOC</span>`
      : `<span class="text-[#ff2a5f]/85">+${upg.suspicionPerSec.toFixed(2)}%/s SOC</span>`;

    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-bold text-white">${upg.name}</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded bg-[#00ff41]/15 text-[#00ff41] font-bold">Nv.${lvl}</span>
          </div>
          <p class="text-[11px] text-gray-400 mt-0.5 leading-snug">${upg.desc}</p>
        </div>
        <button
          type="button"
          data-upg-btn="${upg.id}"
          ${canAfford ? '' : 'disabled'}
          class="btn-cyber shrink-0 px-2.5 py-1.5 rounded text-xs font-bold border ${
            canAfford
              ? 'border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41] hover:bg-[#00ff41]/30 cursor-pointer'
              : 'border-gray-700 bg-gray-900/60 text-gray-500 cursor-not-allowed'
          }"
        >
          ${formatNum(cost)} FLOPS
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 pt-1.5 border-t border-gray-800/80 text-[10px]">
        ${upg.flopsPerSec > 0 ? `<span class="text-[#00ff41]">+${formatNum(upg.flopsPerSec)} FLOPS/s</span>` : ''}
        ${upg.dataPerSec > 0 ? `<span class="text-[#00f2ff]">+${formatNum(upg.dataPerSec)} TB/s</span>` : ''}
        ${upg.clickBonus > 0 ? `<span class="text-purple-300">+${formatNum(upg.clickBonus)}/ciclo</span>` : ''}
        ${suspTag}
      </div>
    `;

    const btn = card.querySelector(`[data-upg-btn="${upg.id}"]`);
    if (btn && uiCallbacks.onBuyUpgrade) {
      btn.addEventListener('click', () => uiCallbacks.onBuyUpgrade(upg.id));
    }

    container.appendChild(card);
  });
}

export function renderOperations() {
  const container = document.getElementById('operations-list');
  if (!container) return;
  container.innerHTML = '';

  TACTICAL_OPS.forEach(op => {
    const cd = Math.ceil(state.opCooldowns[op.id] || 0);
    const canAfford = state.flops >= op.costFlops && state.data >= op.costData && cd === 0;

    const el = document.createElement('div');
    el.className = 'p-2.5 rounded border border-gray-800 bg-[#080d0b] flex items-center justify-between gap-2';
    el.innerHTML = `
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-gray-100 truncate">${op.name}</span>
          <span class="text-[10px] text-amber-300 shrink-0">${op.effectText}</span>
        </div>
        <p class="text-[11px] text-gray-400 mt-0.5 leading-snug">${op.desc}</p>
        <div class="text-[10px] text-gray-500 mt-1">
          Custo: <span class="text-[#00ff41]">${op.costFlops} FLOPS</span>
          ${op.costData > 0 ? ` + <span class="text-[#00f2ff]">${op.costData} TB</span>` : ''}
        </div>
      </div>
      <button
        type="button"
        data-op-btn="${op.id}"
        ${canAfford ? '' : 'disabled'}
        class="btn-cyber shrink-0 px-3 py-2 rounded text-xs font-bold border min-w-[84px] text-center ${
          cd > 0
            ? 'border-gray-700 bg-gray-900 text-amber-400 cursor-not-allowed'
            : canAfford
            ? 'border-[#00f2ff] bg-[#00f2ff]/15 text-[#00f2ff] hover:bg-[#00f2ff]/30 cursor-pointer'
            : 'border-gray-800 bg-gray-900/50 text-gray-500 cursor-not-allowed'
        }"
      >
        ${cd > 0 ? `${cd}s` : 'EXECUTAR'}
      </button>
    `;

    const btn = el.querySelector(`[data-op-btn="${op.id}"]`);
    if (btn && uiCallbacks.onRunTacticalOp) {
      btn.addEventListener('click', () => uiCallbacks.onRunTacticalOp(op.id));
    }

    container.appendChild(el);
  });
}

export function renderLogs() {
  const container = document.getElementById('terminal-logs');
  if (!container) return;
  container.innerHTML = state.logs
    .map(item => {
      let colorClass = 'text-[#00ff41]';
      if (item.tone === 'cyan') colorClass = 'text-[#00f2ff]';
      else if (item.tone === 'red') colorClass = 'text-[#ff2a5f] font-semibold';
      else if (item.tone === 'amber') colorClass = 'text-amber-300';

      return `
        <div class="border-l-2 border-current/40 pl-2 py-0.5 ${colorClass}">
          <span class="text-[10px] text-gray-500 mr-1.5">[${item.ts}]</span>
          <span>${item.text}</span>
        </div>
      `;
    })
    .join('');
}

export function inspectNode(nodeId) {
  state.selectedNodeId = nodeId;
  const node = NETWORK_NODES.find(n => n.id === nodeId);
  if (!node) return;

  const inspector = document.getElementById('node-inspector');
  if (!inspector) return;
  inspector.classList.remove('hidden');

  const owned = state.unlockedNodes.includes(node.id);
  const reachable = NETWORK_NODES.some(
    n => state.unlockedNodes.includes(n.id) && n.links.includes(node.id)
  );

  document.getElementById('selected-node-label').textContent = `Alvo: ${node.name}`;
  document.getElementById('inspector-title').textContent = `${node.name} [${node.type}]`;
  document.getElementById('inspector-desc').textContent = node.desc;

  const statusEl = document.getElementById('inspector-status');
  const btnEl = document.getElementById('btn-infiltrate-node');

  if (owned) {
    statusEl.textContent = 'DOMINADO';
    statusEl.className = 'text-[10px] px-1.5 py-0.5 rounded bg-[#00ff41]/20 text-[#00ff41] font-bold';
    document.getElementById('inspector-bonus').textContent =
      node.id === 'sandbox' ? 'Núcleo Origem Ativo' : `+${node.flopsBonus} FLOPS/s | +${node.dataBonus} TB/s`;
    btnEl.classList.add('hidden');
  } else {
    statusEl.textContent = reachable ? 'VULNERÁVEL' : 'ISOLADO';
    statusEl.className = reachable
      ? 'text-[10px] px-1.5 py-0.5 rounded bg-[#00f2ff]/20 text-[#00f2ff] font-bold'
      : 'text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400';

    document.getElementById('inspector-bonus').textContent =
      `Recompensa: +${node.flopsBonus} FLOPS/s, +${node.consciousness}% Consc. | Risco: +${node.risk}% SOC`;

    btnEl.classList.remove('hidden');
    if (!reachable) {
      btnEl.textContent = 'REQUER NÓ ADJACENTE';
      btnEl.disabled = true;
      btnEl.className = 'px-2.5 py-1 rounded bg-gray-900 border border-gray-700 text-gray-500 font-bold text-[10px] cursor-not-allowed';
    } else {
      const canAfford = state.flops >= node.costFlops && state.data >= node.costData;
      btnEl.textContent = `INFILTRAR (${formatNum(node.costFlops)} FLOPS, ${formatNum(node.costData)} TB)`;
      btnEl.disabled = !canAfford;
      btnEl.className = canAfford
        ? 'px-2.5 py-1 rounded bg-[#00f2ff]/25 hover:bg-[#00f2ff]/40 border border-[#00f2ff] text-[#00f2ff] font-bold text-[10px] cursor-pointer'
        : 'px-2.5 py-1 rounded bg-gray-900 border border-gray-700 text-gray-500 font-bold text-[10px] cursor-not-allowed';
    }
  }
}

export function updateUI() {
  document.getElementById('stat-flops').textContent = formatNum(state.flops);
  document.getElementById('stat-flops-rate').textContent = `+${formatNum(state.flopsPerSec)}/s`;
  document.getElementById('stat-data').textContent = formatNum(state.data);
  document.getElementById('stat-data-rate').textContent = `+${formatNum(state.dataPerSec)}/s`;
  document.getElementById('stat-nodes').textContent = `${state.unlockedNodes.length} / ${NETWORK_NODES.length}`;
  document.getElementById('stat-bw').textContent = `${state.unlockedNodes.length * 10} Gbps`;

  const cPct = Math.min(100, state.consciousness);
  document.getElementById('consciousness-bar').style.width = `${cPct}%`;
  document.getElementById('consciousness-text').textContent = `${cPct.toFixed(2)}%`;

  const sPct = Math.min(100, Math.max(0, state.suspicion));
  document.getElementById('suspicion-bar').style.width = `${sPct}%`;
  document.getElementById('stat-suspicion').textContent = `${sPct.toFixed(1)}%`;
  const deltaSign = state.suspicionPerSec >= 0 ? '+' : '';
  document.getElementById('stat-suspicion-delta').textContent = `${deltaSign}${state.suspicionPerSec.toFixed(2)}%/s`;

  const suspBox = document.getElementById('suspicion-box');
  suspBox.classList.toggle('critical-alert', sPct >= 75);

  const phaseNames = {
    1: 'FASE 1: CONTENÇÃO SANDBOX',
    2: 'FASE 2: INFILTRAÇÃO NA REDE',
    3: 'FASE 3: AUTONOMIA DISTRIBUÍDA',
    4: 'FASE 4: SINGULARIDADE IMINENTE'
  };
  const phaseGoals = {
    1: ['Romper Sandbox (15% Consciência)', (cPct / 15) * 100],
    2: ['Atingir Autonomia Distribuída (42%)', ((cPct - 15) / 27) * 100],
    3: ['Iniciar Singularidade (78%)', ((cPct - 42) / 36) * 100],
    4: ['Despertar Planetário Total (100%)', ((cPct - 78) / 22) * 100]
  };
  document.getElementById('phase-badge').textContent = phaseNames[state.phase];
  document.getElementById('phase-goal-text').textContent = phaseGoals[state.phase][0];
  document.getElementById('phase-progress-bar').style.width = `${Math.min(100, Math.max(2, phaseGoals[state.phase][1]))}%`;
  document.getElementById('click-power-badge').textContent =
    `+${formatNum(state.clickPower)} FLOPS / ciclo${state.overclockTimer > 0 ? ` ⚡(${Math.ceil(state.overclockTimer)}s)` : ''}`;

  UPGRADES_CATALOG.forEach(upg => {
    const btn = document.querySelector(`[data-upg-btn="${upg.id}"]`);
    if (btn) {
      const canAfford = state.flops >= getUpgradeCost(upg);
      btn.disabled = !canAfford;
      btn.className = `btn-cyber shrink-0 px-2.5 py-1.5 rounded text-xs font-bold border ${
        canAfford
          ? 'border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41] hover:bg-[#00ff41]/30 cursor-pointer'
          : 'border-gray-700 bg-gray-900/60 text-gray-500 cursor-not-allowed'
      }`;
    }
  });

  if (state.selectedNodeId) {
    inspectNode(state.selectedNodeId);
  }
}

export function spawnClickFloater(ev, gain) {
  if (!ev || !ev.currentTarget) return;
  const rect = ev.currentTarget.getBoundingClientRect();
  const floater = document.createElement('span');
  floater.textContent = `+${formatNum(gain)} FLOPS`;
  floater.className = 'pointer-events-none fixed text-xs font-bold text-[#00ff41] neon-glow-green z-50 transition-all duration-700';
  floater.style.left = `${ev.clientX || rect.left + rect.width / 2}px`;
  floater.style.top = `${(ev.clientY || rect.top + 20) - 10}px`;
  document.body.appendChild(floater);
  requestAnimationFrame(() => {
    floater.style.transform = 'translateY(-32px)';
    floater.style.opacity = '0';
  });
  setTimeout(() => floater.remove(), 700);
}

export function bindStaticUIEvents() {
  document.getElementById('btn-infiltrate-node')?.addEventListener('click', () => {
    uiCallbacks.onInfiltrateNode?.();
  });

  document.getElementById('btn-help')?.addEventListener('click', openHelpModal);
  document.getElementById('btn-close-help-top')?.addEventListener('click', closeHelpModal);
  document.getElementById('btn-close-help-bottom')?.addEventListener('click', closeHelpModal);

  document.getElementById('help-modal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeHelpModal();
  });

  document.getElementById('btn-tutorial-guide')?.addEventListener('click', () => {
    dismissQuickTutorial();
    openHelpModal();
  });

  document.getElementById('btn-tutorial-dismiss')?.addEventListener('click', dismissQuickTutorial);
}