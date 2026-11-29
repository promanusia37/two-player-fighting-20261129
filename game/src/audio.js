// Sound effects, synthesized with WebAudio: no audio files, no network.
// The context is created on the first user gesture, so autoplay rules never
// block the page; in a headless screenshot run it simply stays silent.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 0.25;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type, volume, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + duration);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch { /* a failed blip never stops the fight */ }
  }

  noise(duration, volume, filterFreq, delay = 0) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t0);
      src.stop(t0 + duration + 0.02);
    } catch { /* silent on failure */ }
  }

  punch() { this.noise(0.09, 0.5, 900); this.tone(160, 60, 0.1, 'sine', 0.5); }
  kick() { this.noise(0.14, 0.6, 600); this.tone(120, 45, 0.16, 'sine', 0.6); }
  block() { this.tone(520, 380, 0.06, 'square', 0.18); this.noise(0.05, 0.2, 3000); }
  whiff() { this.noise(0.07, 0.14, 1800); }
  special() { this.tone(300, 900, 0.22, 'sawtooth', 0.22); this.noise(0.2, 0.25, 2400, 0.05); }
  ko() { this.noise(0.5, 0.7, 400); this.tone(90, 30, 0.5, 'sine', 0.7); }
  bell() { this.tone(880, 880, 0.35, 'triangle', 0.3); this.tone(1320, 1320, 0.4, 'triangle', 0.18, 0.02); }
  round() { this.tone(660, 660, 0.18, 'triangle', 0.3); this.tone(990, 990, 0.3, 'triangle', 0.25, 0.16); }
}
