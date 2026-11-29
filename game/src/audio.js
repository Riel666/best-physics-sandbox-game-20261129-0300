// audio.js — synthesized WebAudio sound, no audio files:
// clicks, placement thunks, snaps, booms and the level-clear chime.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol = 0.2, low = 400) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  click() { this.ensure(); this.blip(660, 0.06, 'square', 0.05); }
  place() { this.ensure(); this.blip(220, 0.09, 'triangle', 0.12, 140); }
  erase() { this.ensure(); this.blip(320, 0.12, 'sawtooth', 0.07, 120); }
  deny() { this.ensure(); this.blip(140, 0.15, 'square', 0.09, 90); }
  snap() { this.ensure(); this.noise(0.12, 0.16, 900); this.blip(180, 0.1, 'square', 0.08, 90); }
  thud(power = 600) { this.ensure(); this.noise(0.12, Math.min(0.25, power / 4000), 300); }
  boom() {
    this.ensure();
    this.noise(0.6, 0.4, 500);
    this.blip(90, 0.5, 'sine', 0.3, 30);
  }
  win() {
    this.ensure();
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.22, 'triangle', 0.14), i * 110);
    });
  }
}
