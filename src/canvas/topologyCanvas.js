import { NETWORK_NODES } from "../data/gameData.js";
import { state } from "../state/gameState.js";
import { SoundEngine } from "../audio/soundEngine.js";
import { inspectNode } from "../ui/render.js";

let canvas = null;
let ctx = null;
let packets = [];

export function setupCanvas() {
  canvas = document.getElementById("network-canvas");
  if (!canvas) return false;
  ctx = canvas.getContext("2d");
  if (!ctx) return false;

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;

    for (const node of NETWORK_NODES) {
      const nx = node.x * w;
      const ny = node.y * h;
      if (Math.hypot(mx - nx, my - ny) <= 18) {
        SoundEngine.playBeep(620, 0.04, "sine", 0.04);
        inspectNode(node.id);
        return;
      }
    }
  });

  return true;
}

export function resizeCanvas() {
  const wrapper = document.getElementById("canvas-wrapper");
  if (!wrapper || !canvas || !ctx) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = wrapper.clientWidth * dpr;
  canvas.height = wrapper.clientHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function drawNetworkTopology(time) {
  if (!canvas || !ctx) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(0, 242, 255, 0.06)";
  ctx.lineWidth = 1;
  const step = 28;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  for (const node of NETWORK_NODES) {
    const x1 = node.x * w;
    const y1 = node.y * h;
    const srcOwned = state.unlockedNodes.includes(node.id);

    for (const targetId of node.links) {
      const target = NETWORK_NODES.find((n) => n.id === targetId);
      if (!target) continue;
      const x2 = target.x * w;
      const y2 = target.y * h;
      const dstOwned = state.unlockedNodes.includes(target.id);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);

      if (srcOwned && dstOwned) {
        ctx.strokeStyle = "rgba(0, 255, 65, 0.55)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([]);
      } else if (srcOwned || dstOwned) {
        ctx.strokeStyle = "rgba(0, 242, 255, 0.35)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
      } else {
        ctx.strokeStyle = "rgba(120, 140, 135, 0.16)";
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (
        srcOwned &&
        dstOwned &&
        Math.random() < 0.025 &&
        packets.length < 35
      ) {
        packets.push({
          x1,
          y1,
          x2,
          y2,
          t: 0,
          speed: 0.015 + Math.random() * 0.015,
        });
      }
    }
  }

  for (let i = packets.length - 1; i >= 0; i--) {
    const p = packets[i];
    p.t += p.speed;
    if (p.t >= 1) {
      packets.splice(i, 1);
      continue;
    }
    const px = p.x1 + (p.x2 - p.x1) * p.t;
    const py = p.y1 + (p.y2 - p.y1) * p.t;
    ctx.fillStyle = "#00ff41";
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const pulse = (Math.sin(time * 0.004) + 1) * 0.5;
  for (const node of NETWORK_NODES) {
    const nx = node.x * w;
    const ny = node.y * h;
    const owned = state.unlockedNodes.includes(node.id);
    const reachable =
      !owned &&
      NETWORK_NODES.some(
        (n) => state.unlockedNodes.includes(n.id) && n.links.includes(node.id),
      );
    const selected = state.selectedNodeId === node.id;

    if (selected) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(nx, ny, 12 + pulse * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (reachable) {
      ctx.strokeStyle = "rgba(0, 242, 255, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(nx, ny, 10 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(nx, ny, owned ? 6.5 : 5, 0, Math.PI * 2);
    if (owned) {
      ctx.fillStyle = node.id === "omega_core" ? "#ffffff" : "#00ff41";
      ctx.shadowColor = "#00ff41";
      ctx.shadowBlur = 10;
    } else if (reachable) {
      ctx.fillStyle = "#00f2ff";
      ctx.shadowColor = "#00f2ff";
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = "#293532";
      ctx.shadowBlur = 0;
    }
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = owned ? "#a7f3d0" : reachable ? "#67e8f9" : "#64748b";
    ctx.fillText(node.type, nx, ny - 10);
  }

  requestAnimationFrame(drawNetworkTopology);
}
