export const SoundEngine = {
  ctx: null,
  enabled: false,
  droneOsc: null,
  droneGain: null,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.init();
      this.startDrone();
      this.playBeep(660, 0.08, "sine", 0.08);
    } else {
      this.stopDrone();
    }
    return this.enabled;
  },

  startDrone() {
    if (!this.ctx || this.droneOsc) return;
    try {
      this.droneOsc = this.ctx.createOscillator();
      this.droneGain = this.ctx.createGain();
      this.droneOsc.type = "sawtooth";
      this.droneOsc.frequency.value = 55;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 140;
      this.droneGain.gain.value = 0.025;
      this.droneOsc.connect(filter);
      filter.connect(this.droneGain);
      this.droneGain.connect(this.ctx.destination);
      this.droneOsc.start();
    } catch (e) {}
  },

  stopDrone() {
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
        this.droneOsc.disconnect();
      } catch (e) {}
      this.droneOsc = null;
    }
  },

  playBeep(freq = 520, duration = 0.06, type = "sine", vol = 0.06) {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },

  playUpgrade() {
    this.playBeep(440, 0.07, "triangle", 0.08);
    setTimeout(() => this.playBeep(660, 0.09, "triangle", 0.08), 65);
  },

  playAlert() {
    this.playBeep(220, 0.14, "sawtooth", 0.09);
    setTimeout(() => this.playBeep(180, 0.18, "sawtooth", 0.09), 140);
  },

  playHack() {
    this.playBeep(880, 0.05, "square", 0.05);
    setTimeout(() => this.playBeep(1180, 0.1, "sine", 0.07), 55);
  },
};

export function toggleAudio(showToast) {
  const on = SoundEngine.toggle();
  document.getElementById("audio-icon").textContent = on ? "🔊" : "🔇";
  document.getElementById("audio-label").textContent = on
    ? "SOM: ON"
    : "SOM: OFF";
  showToast(on ? "Sintetizador neural ativado." : "Áudio silenciado.");
}
