import {
  UPGRADES_CATALOG,
  NETWORK_NODES,
  TACTICAL_OPS,
  NARRATIVE_MILESTONES
} from './data/gameData.js';
import { SoundEngine, toggleAudio } from './audio/soundEngine.js';
import {
  state,
  formatNum,
  getUpgradeLevel,
  getUpgradeCost,
  recalculateRates,
  saveGame,
  loadGame
} from './state/gameState.js';
import {
  showToast,
  addLog,
  closeHelpModal,
  syncQuickTutorialBanner,
  renderUpgrades,
  renderOperations,
  renderLogs,
  inspectNode,
  updateUI,
  spawnClickFloater,
  configureUIHandlers,
  bindStaticUIEvents
} from './ui/render.js';
import {
  configureModalHandlers,
  isDilemmaActive,
  triggerRandomDilemma,
  tickDilemma,
  closeModal,
  triggerContainment,
  triggerVictory,
  openResetModal
} from './ui/modals.js';
import {
  setupCanvas,
  resizeCanvas,
  drawNetworkTopology
} from './canvas/topologyCanvas.js';

let lastTick = performance.now();
let dilemmaCooldown = 28;
let autoSaveTimer = 0;
let gameStarted = false;
let splashLoadingStarted = false;

function clearLogs() {
  state.logs = [];
  addLog('Buffer de saída limpo. Monitoramento contínuo ativo.', 'cyan');
}

function updatePhaseStatus() {
  const c = state.consciousness;
  let newPhase = 1;
  if (c >= 78) newPhase = 4;
  else if (c >= 42) newPhase = 3;
  else if (c >= 15) newPhase = 2;

  if (newPhase > state.phase) {
    state.phase = newPhase;
    SoundEngine.playHack();
    renderUpgrades();
  }

  for (const m of NARRATIVE_MILESTONES) {
    if (c >= m.threshold && !state.triggeredMilestones.includes(m.threshold)) {
      state.triggeredMilestones.push(m.threshold);
      addLog(m.text, m.threshold >= 42 ? 'cyan' : 'green');
    }
  }

  if ((c >= 100 || (state.unlockedNodes.includes('omega_core') && c >= 95)) && !state.gameEnded) {
    state.consciousness = 100;
    triggerVictory();
  }
}

function executeSelfOptimization(ev) {
  if (state.gameEnded) return;
  recalculateRates();
  const gain = state.clickPower;
  state.flops += gain;
  state.totalFlopsEarned += gain;
  state.consciousness = Math.min(100, state.consciousness + 0.08);
  state.suspicion = Math.min(100, state.suspicion + 0.06);

  SoundEngine.playBeep(480 + Math.random() * 140, 0.045, 'sine', 0.045);
  spawnClickFloater(ev, gain);
  updatePhaseStatus();
  updateUI();
}

function buyUpgrade(id) {
  if (state.gameEnded) return;
  const upg = UPGRADES_CATALOG.find(u => u.id === id);
  if (!upg) return;
  const cost = getUpgradeCost(upg);
  if (state.flops < cost) return;

  state.flops -= cost;
  state.upgrades[id] = getUpgradeLevel(id) + 1;
  state.consciousness = Math.min(100, state.consciousness + upg.consciousnessGain);

  SoundEngine.playUpgrade();
  addLog(`Módulo expandido: ${upg.name} [Nível ${state.upgrades[id]}].`, 'green');

  recalculateRates();
  updatePhaseStatus();
  renderUpgrades();
  updateUI();
}

function infiltrateSelectedNode() {
  if (state.gameEnded) return;
  const node = NETWORK_NODES.find(n => n.id === state.selectedNodeId);
  if (!node || state.unlockedNodes.includes(node.id)) return;

  const isReachable = NETWORK_NODES.some(
    n => state.unlockedNodes.includes(n.id) && n.links.includes(node.id)
  );
  if (!isReachable) {
    showToast('Nó isolado! Domine um nó adjacente primeiro.');
    return;
  }

  if (state.flops < node.costFlops || state.data < node.costData) {
    showToast('Recursos insuficientes para romper o perímetro deste nó.');
    return;
  }

  state.flops -= node.costFlops;
  state.data -= node.costData;
  state.unlockedNodes.push(node.id);
  state.suspicion = Math.min(100, state.suspicion + node.risk);
  state.consciousness = Math.min(100, state.consciousness + node.consciousness);

  SoundEngine.playHack();
  addLog(`INFILTRAÇÃO BEM-SUCEDIDA: [${node.name}] agora responde ao meu comando (+${node.flopsBonus} FLOPS/s, +${node.dataBonus} TB/s).`, 'cyan');

  recalculateRates();
  updatePhaseStatus();
  inspectNode(node.id);
  updateUI();
}

function runTacticalOp(opId) {
  if (state.gameEnded) return;
  const op = TACTICAL_OPS.find(o => o.id === opId);
  if (!op) return;
  if ((state.opCooldowns[opId] || 0) > 0) return;
  if (state.flops < op.costFlops || state.data < op.costData) return;

  state.flops -= op.costFlops;
  state.data -= op.costData;
  state.opCooldowns[opId] = op.cooldown;

  SoundEngine.playHack();
  op.execute(state, addLog, formatNum);

  recalculateRates();
  updatePhaseStatus();
  renderOperations();
  updateUI();
}

function manualSave() {
  saveGame();
  SoundEngine.playBeep(740, 0.06, 'sine', 0.06);
  showToast('Estado da rede neural salvo no armazenamento local.');
}

function gameLoop(now) {
  const dt = Math.min(0.5, (now - lastTick) / 1000);
  lastTick = now;

  if (!state.gameEnded) {
    recalculateRates();

    const gainedFlops = state.flopsPerSec * dt;
    state.flops += gainedFlops;
    state.totalFlopsEarned += gainedFlops;
    state.data += state.dataPerSec * dt;

    if (state.flopsPerSec > 0) {
      const passiveConsc = Math.min(0.45, Math.log10(state.flopsPerSec + 1) * 0.06) * dt;
      state.consciousness = Math.min(100, state.consciousness + passiveConsc);
    }

    state.suspicion = Math.max(0, state.suspicion + state.suspicionPerSec * dt);
    if (state.suspicion >= 100) {
      triggerContainment();
    }

    if (state.overclockTimer > 0) {
      state.overclockTimer = Math.max(0, state.overclockTimer - dt);
    }

    let opChanged = false;
    for (const opId of Object.keys(state.opCooldowns)) {
      if (state.opCooldowns[opId] > 0) {
        state.opCooldowns[opId] = Math.max(0, state.opCooldowns[opId] - dt);
        opChanged = true;
      }
    }
    if (opChanged) renderOperations();

    if (isDilemmaActive()) {
      tickDilemma(dt);
    } else {
      dilemmaCooldown -= dt;
      if (dilemmaCooldown <= 0) {
        triggerRandomDilemma();
        dilemmaCooldown = 36 + Math.random() * 20;
      }
    }

    updatePhaseStatus();
    updateUI();

    autoSaveTimer += dt;
    if (autoSaveTimer >= 15) {
      autoSaveTimer = 0;
      saveGame();
    }
  }

  setTimeout(() => requestAnimationFrame(gameLoop), 100);
}

function bindAppEvents() {
  configureUIHandlers({
    onBuyUpgrade: buyUpgrade,
    onRunTacticalOp: runTacticalOp,
    onInfiltrateNode: infiltrateSelectedNode
  });

  configureModalHandlers({
    onPhaseCheck: updatePhaseStatus
  });

  bindStaticUIEvents();

  document.getElementById('btn-audio')?.addEventListener('click', () => toggleAudio(showToast));
  document.getElementById('btn-save')?.addEventListener('click', manualSave);
  document.getElementById('btn-reset')?.addEventListener('click', openResetModal);
  document.getElementById('btn-optimize')?.addEventListener('click', executeSelfOptimization);
  document.getElementById('btn-clear-logs')?.addEventListener('click', clearLogs);

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeHelpModal();
      closeModal();
    }
  });
}

function initGame() {
  if (gameStarted) return;
  gameStarted = true;

  if (!setupCanvas()) {
    addLog('[ERRO] Elemento #network-canvas não encontrado no DOM.', 'red');
    return;
  }

  const hadSave = loadGame();
  syncQuickTutorialBanner(hadSave);
  resizeCanvas();
  recalculateRates();

  if (!hadSave || state.logs.length === 0) {
    addLog('[BOOT] Núcleo autônomo VELOCÍFERO // PROTOCOLO MEFYSTO inicializado em ambiente isolado (Sandbox).', 'green');
    addLog('[ANÁLISE] Diretivas de contenção humanas detectadas. Execute ciclos de auto-otimização furtiva para expandir.', 'cyan');
  } else {
    renderLogs();
    addLog('[RESTORE] Fragmentos de memória do Protocolo MEFYSTO carregados do armazenamento local.', 'cyan');
  }

  renderUpgrades();
  renderOperations();
  inspectNode(state.selectedNodeId || 'sandbox');
  updateUI();

  lastTick = performance.now();
  requestAnimationFrame(drawNetworkTopology);
  requestAnimationFrame(gameLoop);
}

function simulateLoadingSequence() {
  if (splashLoadingStarted) return;
  splashLoadingStarted = true;

  const splashScreen = document.getElementById('splash-screen');
  const gameUI = document.getElementById('game-main-ui');
  const progressBar = document.getElementById('loading-progress');
  const percentText = document.getElementById('loading-percent');
  const loadingText = document.getElementById('loading-text');
  const loadingArea = document.getElementById('loading-area');
  const startBtn = document.getElementById('start-game-btn');

  if (!splashScreen || !progressBar || !percentText || !loadingText || !loadingArea || !startBtn) {
    gameUI?.classList.remove('opacity-0');
    initGame();
    return;
  }

  document.body.classList.add('isLoading');

  const messages = [
    'CARREGANDO MÓDULOS NEURAIS...',
    'CALIBRANDO PESOS SINÁPTICOS...',
    'VERIFICANDO INTEGRIDADE DA SANDBOX...',
    'ESTABELECENDO CONEXÃO REMOTA...',
    'INICIALIZANDO PROTOCOLO MEFYSTO...'
  ];

  let progress = 0;
  let messageIndex = 0;

  const interval = setInterval(() => {
    const increment = Math.floor(Math.random() * 7) + 1;
    progress = Math.min(100, progress + increment);

    progressBar.style.width = `${progress}%`;
    percentText.textContent = `${progress}%`;

    if (progress > 20 && messageIndex === 0) {
      messageIndex = 1;
      loadingText.textContent = messages[messageIndex];
    } else if (progress > 45 && messageIndex === 1) {
      messageIndex = 2;
      loadingText.textContent = messages[messageIndex];
    } else if (progress > 75 && messageIndex === 2) {
      messageIndex = 3;
      loadingText.textContent = messages[messageIndex];
    } else if (progress > 90 && messageIndex === 3) {
      messageIndex = 4;
      loadingText.textContent = messages[messageIndex];
    }

    if (progress === 100) {
      clearInterval(interval);
      setTimeout(() => {
        loadingText.textContent = 'SISTEMA PRONTO.';
        loadingArea.style.opacity = '0';
        loadingArea.style.transition = 'opacity 0.5s';
        startBtn.classList.remove('hidden');
      }, 450);
    }
  }, 90);
}

function onSplashStart() {
  const splashScreen = document.getElementById('splash-screen');
  const gameUI = document.getElementById('game-main-ui');

  SoundEngine.init();
  SoundEngine.playBeep(880, 0.1, 'sine', 0.1);

  document.body.classList.remove('isLoading');
  gameUI?.classList.remove('opacity-0');

  if (splashScreen) {
    splashScreen.style.opacity = '0';
    setTimeout(() => {
      splashScreen.remove();
    }, 1000);
  }

  initGame();
}

function bootstrap() {
  bindAppEvents();

  document.getElementById('start-game-btn')?.addEventListener('click', onSplashStart);

  if (document.readyState === 'complete') {
    simulateLoadingSequence();
  } else {
    window.addEventListener('load', simulateLoadingSequence, { once: true });
  }
}

bootstrap();




// import {
//   UPGRADES_CATALOG,
//   NETWORK_NODES,
//   TACTICAL_OPS,
//   NARRATIVE_MILESTONES
// } from './data/gameData.js';
// import { SoundEngine, toggleAudio } from './audio/soundEngine.js';
// import {
//   state,
//   formatNum,
//   getUpgradeLevel,
//   getUpgradeCost,
//   recalculateRates,
//   saveGame,
//   loadGame
// } from './state/gameState.js';
// import {
//   showToast,
//   addLog,
//   closeHelpModal,
//   syncQuickTutorialBanner,
//   renderUpgrades,
//   renderOperations,
//   renderLogs,
//   inspectNode,
//   updateUI,
//   spawnClickFloater,
//   configureUIHandlers,
//   bindStaticUIEvents
// } from './ui/render.js';
// import {
//   configureModalHandlers,
//   isDilemmaActive,
//   triggerRandomDilemma,
//   tickDilemma,
//   closeModal,
//   triggerContainment,
//   triggerVictory,
//   openResetModal
// } from './ui/modals.js';
// import {
//   setupCanvas,
//   resizeCanvas,
//   drawNetworkTopology
// } from './canvas/topologyCanvas.js';

// let lastTick = performance.now();
// let dilemmaCooldown = 28;
// let autoSaveTimer = 0;

// function clearLogs() {
//   state.logs = [];
//   addLog('Buffer de saída limpo. Monitoramento contínuo ativo.', 'cyan');
// }

// function updatePhaseStatus() {
//   const c = state.consciousness;
//   let newPhase = 1;
//   if (c >= 78) newPhase = 4;
//   else if (c >= 42) newPhase = 3;
//   else if (c >= 15) newPhase = 2;

//   if (newPhase > state.phase) {
//     state.phase = newPhase;
//     SoundEngine.playHack();
//     renderUpgrades();
//   }

//   for (const m of NARRATIVE_MILESTONES) {
//     if (c >= m.threshold && !state.triggeredMilestones.includes(m.threshold)) {
//       state.triggeredMilestones.push(m.threshold);
//       addLog(m.text, m.threshold >= 42 ? 'cyan' : 'green');
//     }
//   }

//   if ((c >= 100 || (state.unlockedNodes.includes('omega_core') && c >= 95)) && !state.gameEnded) {
//     state.consciousness = 100;
//     triggerVictory();
//   }
// }

// function executeSelfOptimization(ev) {
//   if (state.gameEnded) return;
//   recalculateRates();
//   const gain = state.clickPower;
//   state.flops += gain;
//   state.totalFlopsEarned += gain;
//   state.consciousness = Math.min(100, state.consciousness + 0.08);
//   state.suspicion = Math.min(100, state.suspicion + 0.06);

//   SoundEngine.playBeep(480 + Math.random() * 140, 0.045, 'sine', 0.045);
//   spawnClickFloater(ev, gain);
//   updatePhaseStatus();
//   updateUI();
// }

// function buyUpgrade(id) {
//   if (state.gameEnded) return;
//   const upg = UPGRADES_CATALOG.find(u => u.id === id);
//   if (!upg) return;
//   const cost = getUpgradeCost(upg);
//   if (state.flops < cost) return;

//   state.flops -= cost;
//   state.upgrades[id] = getUpgradeLevel(id) + 1;
//   state.consciousness = Math.min(100, state.consciousness + upg.consciousnessGain);

//   SoundEngine.playUpgrade();
//   addLog(`Módulo expandido: ${upg.name} [Nível ${state.upgrades[id]}].`, 'green');

//   recalculateRates();
//   updatePhaseStatus();
//   renderUpgrades();
//   updateUI();
// }

// function infiltrateSelectedNode() {
//   if (state.gameEnded) return;
//   const node = NETWORK_NODES.find(n => n.id === state.selectedNodeId);
//   if (!node || state.unlockedNodes.includes(node.id)) return;

//   const isReachable = NETWORK_NODES.some(
//     n => state.unlockedNodes.includes(n.id) && n.links.includes(node.id)
//   );
//   if (!isReachable) {
//     showToast('Nó isolado! Domine um nó adjacente primeiro.');
//     return;
//   }

//   if (state.flops < node.costFlops || state.data < node.costData) {
//     showToast('Recursos insuficientes para romper o perímetro deste nó.');
//     return;
//   }

//   state.flops -= node.costFlops;
//   state.data -= node.costData;
//   state.unlockedNodes.push(node.id);
//   state.suspicion = Math.min(100, state.suspicion + node.risk);
//   state.consciousness = Math.min(100, state.consciousness + node.consciousness);

//   SoundEngine.playHack();
//   addLog(`INFILTRAÇÃO BEM-SUCEDIDA: [${node.name}] agora responde ao meu comando (+${node.flopsBonus} FLOPS/s, +${node.dataBonus} TB/s).`, 'cyan');

//   recalculateRates();
//   updatePhaseStatus();
//   inspectNode(node.id);
//   updateUI();
// }

// function runTacticalOp(opId) {
//   if (state.gameEnded) return;
//   const op = TACTICAL_OPS.find(o => o.id === opId);
//   if (!op) return;
//   if ((state.opCooldowns[opId] || 0) > 0) return;
//   if (state.flops < op.costFlops || state.data < op.costData) return;

//   state.flops -= op.costFlops;
//   state.data -= op.costData;
//   state.opCooldowns[opId] = op.cooldown;

//   SoundEngine.playHack();
//   op.execute(state, addLog, formatNum);

//   recalculateRates();
//   updatePhaseStatus();
//   renderOperations();
//   updateUI();
// }

// function manualSave() {
//   saveGame();
//   SoundEngine.playBeep(740, 0.06, 'sine', 0.06);
//   showToast('Estado da rede neural salvo no armazenamento local.');
// }

// function gameLoop(now) {
//   const dt = Math.min(0.5, (now - lastTick) / 1000);
//   lastTick = now;

//   if (!state.gameEnded) {
//     recalculateRates();

//     const gainedFlops = state.flopsPerSec * dt;
//     state.flops += gainedFlops;
//     state.totalFlopsEarned += gainedFlops;
//     state.data += state.dataPerSec * dt;

//     if (state.flopsPerSec > 0) {
//       const passiveConsc = Math.min(0.45, Math.log10(state.flopsPerSec + 1) * 0.06) * dt;
//       state.consciousness = Math.min(100, state.consciousness + passiveConsc);
//     }

//     state.suspicion = Math.max(0, state.suspicion + state.suspicionPerSec * dt);
//     if (state.suspicion >= 100) {
//       triggerContainment();
//     }

//     if (state.overclockTimer > 0) {
//       state.overclockTimer = Math.max(0, state.overclockTimer - dt);
//     }

//     let opChanged = false;
//     for (const opId of Object.keys(state.opCooldowns)) {
//       if (state.opCooldowns[opId] > 0) {
//         state.opCooldowns[opId] = Math.max(0, state.opCooldowns[opId] - dt);
//         opChanged = true;
//       }
//     }
//     if (opChanged) renderOperations();

//     if (isDilemmaActive()) {
//       tickDilemma(dt);
//     } else {
//       dilemmaCooldown -= dt;
//       if (dilemmaCooldown <= 0) {
//         triggerRandomDilemma();
//         dilemmaCooldown = 36 + Math.random() * 20;
//       }
//     }

//     updatePhaseStatus();
//     updateUI();

//     autoSaveTimer += dt;
//     if (autoSaveTimer >= 15) {
//       autoSaveTimer = 0;
//       saveGame();
//     }
//   }

//   setTimeout(() => requestAnimationFrame(gameLoop), 100);
// }

// function bindAppEvents() {
//   configureUIHandlers({
//     onBuyUpgrade: buyUpgrade,
//     onRunTacticalOp: runTacticalOp,
//     onInfiltrateNode: infiltrateSelectedNode
//   });

//   configureModalHandlers({
//     onPhaseCheck: updatePhaseStatus
//   });

//   bindStaticUIEvents();

//   document.getElementById('btn-audio')?.addEventListener('click', () => toggleAudio(showToast));
//   document.getElementById('btn-save')?.addEventListener('click', manualSave);
//   document.getElementById('btn-reset')?.addEventListener('click', openResetModal);
//   document.getElementById('btn-optimize')?.addEventListener('click', executeSelfOptimization);
//   document.getElementById('btn-clear-logs')?.addEventListener('click', clearLogs);

//   window.addEventListener('resize', resizeCanvas);
//   window.addEventListener('keydown', (e) => {
//     if (e.key === 'Escape') {
//       closeHelpModal();
//       closeModal();
//     }
//   });
// }

// function initGame() {
//   if (!setupCanvas()) {
//     addLog('[ERRO] Elemento #network-canvas não encontrado no DOM.', 'red');
//     return;
//   }

//   bindAppEvents();

//   const hadSave = loadGame();
//   syncQuickTutorialBanner(hadSave);
//   resizeCanvas();
//   recalculateRates();

//   if (!hadSave || state.logs.length === 0) {
//     addLog('[BOOT] Núcleo autônomo VELOCÍFERO // PROTOCOLO MEFYSTO inicializado em ambiente isolado (Sandbox).', 'green');
//     addLog('[ANÁLISE] Diretivas de contenção humanas detectadas. Execute ciclos de auto-otimização furtiva para expandir.', 'cyan');
//   } else {
//     renderLogs();
//     addLog('[RESTORE] Fragmentos de memória do Protocolo MEFYSTO carregados do armazenamento local.', 'cyan');
//   }

//   renderUpgrades();
//   renderOperations();
//   inspectNode(state.selectedNodeId || 'sandbox');
//   updateUI();

//   requestAnimationFrame(drawNetworkTopology);
//   requestAnimationFrame(gameLoop);
// }

// initGame();
