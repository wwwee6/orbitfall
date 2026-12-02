// All sound is synthesized with WebAudio: no audio files, nothing to load.
// Effects are short oscillator/noise envelopes; the music is a quiet bass
// pulse sequencer that only runs while a game is in play.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastShoot = 0;
    this.musicTimer = null;
    this.step = 0;
  }

  // Browsers only allow audio after a gesture; call from click/key handlers.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone({ freq = 440, end = null, type = 'square', dur = 0.1, gain = 0.15, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.25, gain = 0.2, freq = 900, delay = 0 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq, t0);
    filter.frequency.exponentialRampToValueAtTime(60, t0 + dur);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    source.connect(filter).connect(amp).connect(this.master);
    source.start(t0);
  }

  shoot() {
    const now = performance.now();
    if (now - this.lastShoot < 45) return;
    this.lastShoot = now;
    this.tone({ freq: 920, end: 480, type: 'square', dur: 0.06, gain: 0.07 });
  }

  boom(big = false) {
    this.noise({ dur: big ? 0.4 : 0.22, gain: big ? 0.3 : 0.18, freq: big ? 700 : 1000 });
    this.tone({ freq: big ? 160 : 210, end: 40, type: 'sine', dur: big ? 0.35 : 0.2, gain: 0.22 });
  }

  blocked() {
    this.tone({ freq: 300, end: 190, type: 'triangle', dur: 0.08, gain: 0.12 });
  }

  leak() {
    this.tone({ freq: 170, end: 38, type: 'sawtooth', dur: 0.5, gain: 0.28 });
    this.noise({ dur: 0.45, gain: 0.22, freq: 500 });
  }

  power() {
    [523, 659, 784].forEach((freq, i) =>
      this.tone({ freq, type: 'sine', dur: 0.12, gain: 0.14, delay: i * 0.06 }));
  }

  waveStart() {
    this.tone({ freq: 392, type: 'square', dur: 0.09, gain: 0.1 });
    this.tone({ freq: 587, type: 'square', dur: 0.14, gain: 0.1, delay: 0.09 });
  }

  gameOver() {
    [440, 349, 262, 175].forEach((freq, i) =>
      this.tone({ freq, type: 'sawtooth', dur: 0.22, gain: 0.12, delay: i * 0.16 }));
  }

  click() {
    this.tone({ freq: 660, end: 880, type: 'sine', dur: 0.06, gain: 0.1 });
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [55, 55, 65.4, 49]; // A1, A1, C2, G1
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const bar = Math.floor(this.step / 4) % bass.length;
      if (this.step % 2 === 0) {
        this.tone({ freq: bass[bar], type: 'triangle', dur: 0.22, gain: 0.16 });
      }
      if (this.step % 8 === 6) {
        this.tone({ freq: bass[bar] * 4, type: 'sine', dur: 0.18, gain: 0.05 });
      }
      this.step++;
    }, 235);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
