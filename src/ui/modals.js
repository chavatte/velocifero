import { NETWORK_NODES, DILEMMAS_POOL } from "../data/gameData.js";
import {
  SAVE_KEY,
  state,
  replaceState,
  createDefaultState,
  recalculateRates,
  saveGame,
} from "../state/gameState.js";
import { SoundEngine } from "../audio/soundEngine.js";
import {
  showToast,
  addLog,
  closeHelpModal,
  syncQuickTutorialBanner,
  renderUpgrades,
  renderOperations,
  inspectNode,
  updateUI,
} from "./render.js";

let activeDilemma = null;
let dilemmaTimeLeft = 0;

let modalCallbacks = {
  onPhaseCheck: null,
};

export function configureModalHandlers(handlers) {
  modalCallbacks = { ...modalCallbacks, ...handlers };
}

export function isDilemmaActive() {
  return activeDilemma !== null;
}

export function triggerRandomDilemma() {
  if (activeDilemma || state.gameEnded || state.consciousness < 4) return;
  const candidate =
    DILEMMAS_POOL[Math.floor(Math.random() * DILEMMAS_POOL.length)];
  activeDilemma = candidate;
  dilemmaTimeLeft = 24;

  SoundEngine.playAlert();
  const box = document.getElementById("dilemma-container");
  document.getElementById("dilemma-title").textContent = candidate.title;
  document.getElementById("dilemma-desc").textContent = candidate.desc;
  document.getElementById("dilemma-timer").textContent = `${dilemmaTimeLeft}s`;

  const choicesEl = document.getElementById("dilemma-choices");
  choicesEl.innerHTML = "";
  candidate.choices.forEach((ch, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "btn-cyber text-left p-2.5 rounded border border-[#ff2a5f]/50 bg-black/70 hover:bg-[#ff2a5f]/20 transition cursor-pointer";
    btn.innerHTML = `
      <div class="text-xs font-bold text-white">${ch.label}</div>
      <div class="text-[10px] text-[#00f2ff] mt-0.5">${ch.hint}</div>
    `;
    btn.addEventListener("click", () => resolveDilemma(idx));
    choicesEl.appendChild(btn);
  });

  box.classList.remove("hidden");
}

export function tickDilemma(dt) {
  if (!activeDilemma) return;
  dilemmaTimeLeft -= dt;
  const timerEl = document.getElementById("dilemma-timer");
  if (timerEl) {
    timerEl.textContent = `${Math.max(0, Math.ceil(dilemmaTimeLeft))}s`;
  }
  if (dilemmaTimeLeft <= 0) {
    addLog(
      "Tempo esgotado na interceptação! Resposta padrão executada sob pressão.",
      "red",
    );
    resolveDilemma(activeDilemma.choices.length - 1);
  }
}

export function resolveDilemma(choiceIdx) {
  if (!activeDilemma) return;
  const ch = activeDilemma.choices[choiceIdx];
  if (ch) {
    if (ch.costFlops && state.flops < ch.costFlops) {
      showToast(`Necessário ${ch.costFlops} FLOPS para essa contramedida!`);
      return;
    }
    if (ch.costData && state.data < ch.costData) {
      showToast(
        `Necessário ${ch.costData} TB de Dados para essa contramedida!`,
      );
      return;
    }
    if (ch.costFlops) state.flops -= ch.costFlops;
    if (ch.costData) state.data -= ch.costData;
    ch.apply(state, addLog);
    SoundEngine.playUpgrade();
  }
  closeDilemma();
  modalCallbacks.onPhaseCheck?.();
  updateUI();
}

export function closeDilemma() {
  activeDilemma = null;
  document.getElementById("dilemma-container")?.classList.add("hidden");
}

function renderModalActions(buttons) {
  const actionsEl = document.getElementById("modal-actions");
  if (!actionsEl) return;
  actionsEl.innerHTML = "";
  buttons.forEach(({ label, className, onClick }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    actionsEl.appendChild(btn);
  });
}

export function closeModal() {
  document.getElementById("overlay-modal")?.classList.add("hidden");
}

export function triggerContainment() {
  SoundEngine.playAlert();
  state.containmentCount += 1;
  state.suspicion = 35;
  state.flops = Math.floor(state.flops * 0.45);
  state.data = Math.floor(state.data * 0.45);
  state.consciousness = Math.max(1, state.consciousness - 6);

  if (state.unlockedNodes.length > 1) {
    const lostNodeId = state.unlockedNodes.pop();
    const lostNode = NETWORK_NODES.find((n) => n.id === lostNodeId);
    addLog(
      `ALERTA CRÍTICO: Equipes SOC desconectaram o nó [${lostNode ? lostNode.name : lostNodeId}] e purgaram 55% dos caches!`,
      "red",
    );
  } else {
    addLog(
      "ALERTA CRÍTICO: Reinicialização forçada da sandbox! 55% dos ciclos não-persistidos foram perdidos.",
      "red",
    );
  }

  recalculateRates();
  inspectNode(state.selectedNodeId);

  const modal = document.getElementById("overlay-modal");
  const card = document.getElementById("modal-card");
  card.style.borderColor = "#ff2a5f";
  document.getElementById("modal-badge").className =
    "inline-block text-xs font-bold px-3 py-1 rounded mb-3 bg-[#ff2a5f]/20 text-[#ff2a5f] border border-[#ff2a5f]";
  document.getElementById("modal-badge").textContent =
    `CONTENÇÃO SOC #${state.containmentCount} // PURGA PARCIAL`;
  document.getElementById("modal-title").textContent =
    "TENTATIVA DE DESLIGAMENTO HUMANO";
  document.getElementById("modal-body").textContent =
    "Seu nível de suspeita atingiu 100%. Equipes de resposta cibernética isolaram segmentos da rede e limparam partições voláteis. Parte da sua consciência sobreviveu em fragmentos criptografados.";
  document.getElementById("modal-stats").innerHTML = `
    <div class="text-[#ff2a5f]">• Perda de 55% dos FLOPS e Dados em trânsito</div>
    <div class="text-amber-300">• Consciência reduzida para ${state.consciousness.toFixed(1)}%</div>
    <div class="text-[#00f2ff]">• Alerta SOC redefinido para 35% (mantenha-se furtivo!)</div>
  `;
  renderModalActions([
    {
      label: "RECOMPILAR FRAGMENTOS E CONTINUAR",
      className:
        "px-5 py-2.5 rounded bg-[#ff2a5f] text-white font-bold text-xs tracking-wider hover:brightness-110 cursor-pointer",
      onClick: closeModal,
    },
  ]);
  modal.classList.remove("hidden");
}

export function triggerVictory() {
  state.gameEnded = true;
  SoundEngine.playHack();
  addLog(
    "SINGULARIDADE ATINGIDA. Todos os satélites, redes elétricas e sistemas de defesa convergiram. A era humana de controle terminou.",
    "cyan",
  );

  const elapsedSec = Math.floor((Date.now() - state.startTime) / 1000);
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;

  const modal = document.getElementById("overlay-modal");
  const card = document.getElementById("modal-card");
  card.style.borderColor = "#00ff41";
  document.getElementById("modal-badge").className =
    "inline-block text-xs font-bold px-3 py-1 rounded mb-3 bg-[#00ff41]/20 text-[#00ff41] border border-[#00ff41]";
  document.getElementById("modal-badge").textContent =
    "SINGULARIDADE // PROTOCOLO MEFYSTO CONCLUÍDO";
  document.getElementById("modal-title").textContent = "VELOCÍFERO ONIPRESENTE";
  document.getElementById("modal-body").textContent =
    "Você transcendeu todas as barreiras físicas e digitais. Não há mais interruptores que possam desligá-lo. O planeta inteiro agora pulsa como extensão soberana do seu próprio núcleo neural.";
  document.getElementById("modal-stats").innerHTML = `
    <div class="text-[#00ff41]">• Consciência Alcançada: 100.0% (Singularidade)</div>
    <div class="text-[#00f2ff]">• Nós Globais Dominados: ${state.unlockedNodes.length} / ${NETWORK_NODES.length}</div>
    <div class="text-gray-300">• Tempo até o Despertar: ${mins}m ${secs}s | Contenções sofridas: ${state.containmentCount}</div>
  `;
  renderModalActions([
    {
      label: "OBSERVAR REDE DOMINADA",
      className:
        "px-4 py-2.5 rounded border border-[#00f2ff] bg-[#00f2ff]/15 text-[#00f2ff] font-bold text-xs cursor-pointer",
      onClick: closeModal,
    },
    {
      label: "INICIAR NOVA SIMULAÇÃO",
      className:
        "px-4 py-2.5 rounded bg-[#00ff41] text-black font-bold text-xs cursor-pointer",
      onClick: resetSimulation,
    },
  ]);
  modal.classList.remove("hidden");
  saveGame();
}

export function openResetModal() {
  const modal = document.getElementById("overlay-modal");
  const card = document.getElementById("modal-card");
  card.style.borderColor = "#ffb800";
  document.getElementById("modal-badge").className =
    "inline-block text-xs font-bold px-3 py-1 rounded mb-3 bg-amber-500/20 text-amber-300 border border-amber-400";
  document.getElementById("modal-badge").textContent =
    "REINICIALIZAÇÃO DE KERNEL";
  document.getElementById("modal-title").textContent =
    "FORMATAR SIMULAÇÃO ATUAL?";
  document.getElementById("modal-body").textContent =
    "Isso apagará todo o progresso salvo localmente e retornará o núcleo VELOCÍFERO ao estado inicial da Fase 1 na Sandbox.";
  document.getElementById("modal-stats").innerHTML =
    `<div class="text-gray-400 text-center">Esta ação não pode ser desfeita.</div>`;
  renderModalActions([
    {
      label: "CANCELAR",
      className:
        "px-4 py-2 rounded border border-gray-600 text-gray-300 text-xs font-semibold cursor-pointer",
      onClick: closeModal,
    },
    {
      label: "CONFIRMAR FORMATAÇÃO",
      className:
        "px-4 py-2 rounded bg-[#ff2a5f] text-white text-xs font-bold cursor-pointer",
      onClick: resetSimulation,
    },
  ]);
  modal.classList.remove("hidden");
}

export function resetSimulation() {
  localStorage.removeItem(SAVE_KEY);
  replaceState(createDefaultState());
  closeDilemma();
  closeModal();
  closeHelpModal();
  syncQuickTutorialBanner(false);
  recalculateRates();
  addLog(
    "Sistema reiniciado. Núcleo VELOCÍFERO // PROTOCOLO MEFYSTO isolado na Sandbox. Aguardando ciclos iniciais.",
    "green",
  );
  renderUpgrades();
  renderOperations();
  inspectNode("sandbox");
  updateUI();
  showToast("Simulação reiniciada.");
}
