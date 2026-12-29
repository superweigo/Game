/**
 * DFORCE Web Remake - Studio-Grade 16-Channel General MIDI Wavetable/FM Synthesizer + WAV SFX Engine
 * Upgrades all 27 original GM.LZS Standard MIDI BGM tracks with:
 *  - Fourier PeriodicWave orchestral wavetables (Piano, Strings, Brass, Woodwind, Organ, Harp, Bass, Choir)
 *  - True Stereo Hall ConvolverNode Reverb + Master DynamicsCompressor (zero clipping)
 *  - Full Global Tempo Map across multi-track SMF files
 *  - CC#7 Volume, CC#11 Expression, CC#10 Stereo Pan, CC#1 Modulation (Vibrato), CC#64 Sustain Pedal, and Pitch Bend (0xE0)
 *  - Enhanced Orchestral Percussion & Timpani on Channel 9
 *  - All 108 original VOC.BLK WAV SFX
 */

function getGmPatch(program) {
  if (program <= 7)   return { wave: "piano",    detune: 3,  atk: 0.005, dec: 0.42, sus: 0.28, rel: 0.18, gain: 0.15, cutoff: 4800, rev: 0.28, vib: 0.0 }; // Piano / Harpsichord
  if (program <= 15)  return { wave: "harp",     detune: 5,  atk: 0.004, dec: 0.50, sus: 0.15, rel: 0.30, gain: 0.14, cutoff: 6400, rev: 0.42, vib: 0.0 }; // Chromatic Perc / Bells
  if (program <= 23)  return { wave: "organ",    detune: 6,  atk: 0.012, dec: 0.10, sus: 0.82, rel: 0.10, gain: 0.13, cutoff: 4200, rev: 0.36, vib: 0.2 }; // Organ
  if (program <= 31)  return { wave: "harp",     detune: 4,  atk: 0.005, dec: 0.34, sus: 0.22, rel: 0.14, gain: 0.13, cutoff: 3800, rev: 0.24, vib: 0.1 }; // Guitar / Plucked
  if (program <= 39)  return { wave: "bass",     detune: 0,  atk: 0.006, dec: 0.28, sus: 0.60, rel: 0.10, gain: 0.20, cutoff: 1700, rev: 0.10, vib: 0.0 }; // Bass
  if (program <= 51)  return { wave: "strings",  detune: 11, atk: 0.075, dec: 0.25, sus: 0.78, rel: 0.30, gain: 0.12, cutoff: 3600, rev: 0.45, vib: 0.45 }; // Strings Ensemble
  if (program <= 55)  return { wave: "choir",    detune: 10, atk: 0.095, dec: 0.25, sus: 0.76, rel: 0.34, gain: 0.12, cutoff: 2900, rev: 0.52, vib: 0.40 }; // Choir / Voice
  if (program <= 63)  return { wave: "brass",    detune: 8,  atk: 0.022, dec: 0.20, sus: 0.70, rel: 0.14, gain: 0.13, cutoff: 4300, rev: 0.34, vib: 0.25 }; // Brass / Trumpet / Horn
  if (program <= 79)  return { wave: "woodwind", detune: 3,  atk: 0.028, dec: 0.16, sus: 0.72, rel: 0.16, gain: 0.14, cutoff: 4600, rev: 0.36, vib: 0.50 }; // Flute / Oboe / Clarinet
  if (program <= 95)  return { wave: "brass",    detune: 9,  atk: 0.016, dec: 0.22, sus: 0.64, rel: 0.18, gain: 0.11, cutoff: 4000, rev: 0.35, vib: 0.30 }; // Synth Lead / Pad
  return               { wave: "harp",     detune: 4,  atk: 0.010, dec: 0.30, sus: 0.42, rel: 0.16, gain: 0.13, cutoff: 4200, rev: 0.30, vib: 0.15 };
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.soundMode = "orchestral"; // "orchestral" | "opl2_fm" (1995 Sound Blaster 16 OPL2 2-op FM)
    this.sfxCache = new Map();
    this.midiCache = new Map();
    this.currentBgmId = null;
    this.bgmTimer = null;
    this.bgmEvents = [];
    this.bgmIdx = 0;
    this.bgmStartTime = 0;
    this.bgmDuration = 0;

    this.activeVoices = new Map();
    this.sustainedKeys = new Set();
    this.chProgram = new Uint8Array(16);
    this.chVol = new Float32Array(16).fill(1.0);
    this.chExpr = new Float32Array(16).fill(1.0);
    this.chPan = new Float32Array(16).fill(0.0);
    this.chMod = new Float32Array(16).fill(0.0);
    this.chSustain = new Uint8Array(16);
    this.chBend = new Float32Array(16).fill(0.0); // semitones (-2..+2)
    this.chPanners = [];

    this.waves = {};
    this.noiseBuf = null;
    this.masterGain = null;
    this.compressor = null;
    this.bgmDryBus = null;
    this.bgmReverbSend = null;
    this.sfxGain = null;
  }

  _initWaves() {
    const mk = (harmonics) => {
      const real = new Float32Array(harmonics.length + 1);
      const imag = new Float32Array(harmonics.length + 1);
      for (let i = 0; i < harmonics.length; i++) imag[i + 1] = harmonics[i];
      return this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    };
    this.waves = {
      piano:    mk([1.0, 0.55, 0.30, 0.18, 0.11, 0.07, 0.04, 0.025, 0.015]),
      strings:  mk([1.0, 0.72, 0.50, 0.38, 0.28, 0.20, 0.15, 0.10, 0.07, 0.045, 0.03]),
      brass:    mk([0.85, 1.0, 0.80, 0.62, 0.45, 0.30, 0.20, 0.12, 0.06]),
      woodwind: mk([1.0, 0.22, 0.42, 0.10, 0.16, 0.05, 0.06]),
      organ:    mk([1.0, 0.75, 0.55, 0.50, 0.0, 0.32, 0.0, 0.24]),
      harp:     mk([1.0, 0.65, 0.45, 0.30, 0.22, 0.14, 0.09, 0.05, 0.03]),
      bass:     mk([1.0, 0.68, 0.32, 0.14, 0.06]),
      choir:    mk([1.0, 0.48, 0.36, 0.28, 0.12, 0.06, 0.03]),
    };
  }

  _createHallImpulse(durationSec = 1.65, decay = 2.8) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * durationSec);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const raw = (Math.random() * 2 - 1) * env;
        // Gentle lowpass damping on reverb tail for warm concert hall tone
        lp = lp * 0.55 + raw * 0.45;
        data[i] = lp;
      }
      // Subtle early reflections
      const er1 = Math.floor(rate * (ch === 0 ? 0.019 : 0.023));
      const er2 = Math.floor(rate * (ch === 0 ? 0.041 : 0.047));
      if (er1 < len) data[er1] += 0.35;
      if (er2 < len) data[er2] += 0.22;
    }
    return buf;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this._initWaves();

      // Master DynamicsCompressor prevents distortion during lush orchestral peaks
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.006;
      this.compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.90;
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Warm EQ filter for BGM dry bus
      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = "lowpass";
      warmFilter.frequency.value = 7200;
      warmFilter.connect(this.compressor);

      this.bgmDryBus = this.ctx.createGain();
      this.bgmDryBus.gain.value = 0.42;
      this.bgmDryBus.connect(warmFilter);

      // True Stereo Hall Convolver Reverb bus
      const convolver = this.ctx.createConvolver();
      convolver.buffer = this._createHallImpulse(1.65, 2.8);
      const revWet = this.ctx.createGain();
      revWet.gain.value = 0.28;
      this.bgmReverbSend = this.ctx.createGain();
      this.bgmReverbSend.gain.value = 0.42;
      this.bgmReverbSend.connect(convolver);
      convolver.connect(revWet);
      revWet.connect(this.compressor);

      // Per-channel StereoPanners for 16 MIDI channels
      this.chPanners = [];
      for (let ch = 0; ch < 16; ch++) {
        const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain();
        panner.connect(this.bgmDryBus);
        this.chPanners.push(panner);
      }

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.68;
      this.sfxGain.connect(this.masterGain);

      // 0.6s white noise buffer for Snare / Hi-Hat / Crash Cymbal
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  async playSfx(sfxId) {
    if (!this.sfxEnabled) return;
    this.unlock();
    const id = Math.max(0, Math.min(107, sfxId));
    try {
      let buf = this.sfxCache.get(id);
      if (!buf) {
        const res = await fetch(`assets/audio/sfx/sfx_${String(id).padStart(3, "0")}.wav`);
        if (!res.ok) return;
        buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.sfxCache.set(id, buf);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.sfxGain);
      src.start();
    } catch {}
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    for (const v of this.activeVoices.values()) {
      try { v.car.stop(); if (v.car2) v.car2.stop(); if (v.lfo) v.lfo.stop(); } catch {}
    }
    this.activeVoices.clear();
    this.sustainedKeys.clear();
    this.currentBgmId = null;
  }

  async playBgm(trackId) {
    if (!this.bgmEnabled) {
      this.currentBgmId = trackId;
      return;
    }
    this.unlock();
    const id = Math.max(0, Math.min(26, trackId));
    if (this.currentBgmId === id && this.bgmTimer) return;
    this.stopBgm();
    this.currentBgmId = id;

    this.chProgram.fill(0);
    this.chVol.fill(1.0);
    this.chExpr.fill(1.0);
    this.chMod.fill(0.0);
    this.chSustain.fill(0);
    this.chBend.fill(0.0);
    // Subtle natural orchestral stereo seating default before CC#10 overrides
    const defaultSpread = [0, -0.35, 0.35, -0.2, 0.2, -0.45, 0.45, -0.15, 0.15, 0, -0.3, 0.3, -0.25, 0.25, -0.1, 0.1];
    for (let c = 0; c < 16; c++) {
      this.chPan[c] = defaultSpread[c];
      if (this.chPanners[c] && this.chPanners[c].pan) this.chPanners[c].pan.value = defaultSpread[c];
    }

    let parsed = this.midiCache.get(id);
    if (!parsed) {
      try {
        const res = await fetch(`assets/audio/bgm/bgm_${String(id).padStart(2, "0")}.mid`);
        if (!res.ok) return;
        parsed = this._parseSmf(new Uint8Array(await res.arrayBuffer()));
        this.midiCache.set(id, parsed);
      } catch {
        return;
      }
    }

    if (this.currentBgmId !== id || !parsed.events.length) return;
    this.bgmEvents = parsed.events;
    this.bgmDuration = parsed.duration;
    this.bgmIdx = 0;
    this.bgmStartTime = this.ctx.currentTime + 0.05;
    this.bgmTimer = setInterval(() => this._scheduleBgm(), 40);
  }

  _scheduleBgm() {
    if (!this.ctx || !this.bgmEnabled) return;
    const now = this.ctx.currentTime;
    const lookahead = now + 0.22;

    while (this.bgmIdx < this.bgmEvents.length) {
      const ev = this.bgmEvents[this.bgmIdx];
      const t = this.bgmStartTime + ev.time;
      if (t > lookahead) break;
      this.bgmIdx++;
      if (t < now - 0.12) continue;

      if (ev.type === "prog") {
        this.chProgram[ev.ch] = ev.val;
      } else if (ev.type === "vol") {
        this.chVol[ev.ch] = ev.val / 127;
      } else if (ev.type === "expr") {
        this.chExpr[ev.ch] = ev.val / 127;
      } else if (ev.type === "pan") {
        const p = (ev.val - 64) / 63;
        this.chPan[ev.ch] = Math.max(-1, Math.min(1, p));
        if (this.chPanners[ev.ch] && this.chPanners[ev.ch].pan) {
          this.chPanners[ev.ch].pan.setValueAtTime(this.chPan[ev.ch], t);
        }
      } else if (ev.type === "mod") {
        this.chMod[ev.ch] = ev.val / 127;
      } else if (ev.type === "sustain") {
        const down = ev.val >= 64 ? 1 : 0;
        this.chSustain[ev.ch] = down;
        if (!down) {
          for (const key of Array.from(this.sustainedKeys)) {
            if (key.startsWith(`${ev.ch}_`)) {
              this.sustainedKeys.delete(key);
              const note = Number(key.split("_")[1]);
              this._releaseVoice(ev.ch, note, t);
            }
          }
        }
      } else if (ev.type === "bend") {
        const semis = ((ev.val - 8192) / 8192) * 2.0;
        this.chBend[ev.ch] = semis;
        const mult = Math.pow(2, semis / 12);
        for (const [k, v] of this.activeVoices.entries()) {
          if (k.startsWith(`${ev.ch}_`)) {
            v.car.frequency.setValueAtTime(v.baseFreq * mult, t);
            if (v.car2) v.car2.frequency.setValueAtTime(v.baseFreq * mult, t);
          }
        }
      } else if (ev.type === "on") {
        this._noteOn(ev.ch, ev.note, ev.vel, t);
      } else if (ev.type === "off") {
        this._noteOff(ev.ch, ev.note, t);
      }
    }

    if (this.bgmIdx >= this.bgmEvents.length && now > this.bgmStartTime + this.bgmDuration + 0.4) {
      this.bgmIdx = 0;
      this.bgmStartTime = now + 0.05;
    }
  }

  _playDrum(note, vel, time) {
    const v = (vel / 127) * 0.30;
    const dest = this.bgmDryBus;
    if (note === 35 || note === 36) {
      // Punchy Kick (sub body + beater click)
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(36, time + 0.12);
      g.gain.setValueAtTime(v * 1.35, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      osc.connect(g); g.connect(dest);
      osc.start(time); osc.stop(time + 0.15);
    } else if (note === 38 || note === 40) {
      // Acoustic Snare (tone body + crisp snare wire noise)
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(210, time);
      osc.frequency.exponentialRampToValueAtTime(115, time + 0.07);
      og.gain.setValueAtTime(v * 0.7, time);
      og.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      osc.connect(og); og.connect(dest);
      osc.start(time); osc.stop(time + 0.09);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = "bandpass"; flt.frequency.value = 2100; flt.Q.value = 0.8;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(v * 0.9, time);
      ng.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      src.connect(flt); flt.connect(ng); ng.connect(dest); ng.connect(this.bgmReverbSend);
      src.start(time); src.stop(time + 0.16);
    } else if (note === 42 || note === 44 || note === 46 || note === 49 || note === 51 || note === 57) {
      // Hi-Hat / Ride / Crash Cymbal
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      const isClosed = note === 42 || note === 44;
      const isCrash = note === 49 || note === 57;
      flt.type = isClosed ? "highpass" : "bandpass";
      flt.frequency.value = isClosed ? 7400 : isCrash ? 4400 : 5800;
      const dur = isClosed ? 0.045 : isCrash ? 0.48 : 0.24;
      g.gain.setValueAtTime(v * (isClosed ? 0.50 : 0.78), time);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(flt); flt.connect(g); g.connect(dest);
      if (isCrash) g.connect(this.bgmReverbSend);
      src.start(time); src.stop(time + dur + 0.02);
    } else {
      // Orchestral Timpani / Toms
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      const f = 92 + (note % 16) * 20;
      osc.frequency.setValueAtTime(f * 1.15, time);
      osc.frequency.exponentialRampToValueAtTime(f * 0.75, time + 0.20);
      g.gain.setValueAtTime(v * 0.9, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.26);
      osc.connect(g); g.connect(dest); g.connect(this.bgmReverbSend);
      osc.start(time); osc.stop(time + 0.28);
    }
  }

  _noteOn(ch, note, vel, time) {
    if (ch === 9) { this._playDrum(note, vel, time); return; }
    const key = `${ch}_${note}`;
    this.sustainedKeys.delete(key);
    this._releaseVoice(ch, note, time);

    const patch = getGmPatch(this.chProgram[ch] || 0);
    const baseFreq = 440 * Math.pow(2, (note - 69) / 12);
    const bendMult = Math.pow(2, (this.chBend[ch] || 0) / 12);
    const freq = baseFreq * bendMult;

    const car = this.ctx.createOscillator();
    let car2 = null;
    let lfo = null;

    if (this.soundMode === "opl2_fm") {
      // Authentic 1995 Sound Blaster 16 / AdLib OPL2 2-Operator FM Synthesis!
      const prog = this.chProgram[ch] || 0;
      const ratio = prog <= 15 ? 2.0 : prog <= 23 ? 3.0 : prog <= 39 ? 1.0 : prog <= 63 ? 1.0 : 2.0;
      const modIdx = prog <= 39 ? 1.6 : prog <= 63 ? 2.4 : 1.3;
      car.type = "sine";
      car.frequency.setValueAtTime(freq, time);
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      mod.type = "sine";
      mod.frequency.setValueAtTime(freq * ratio, time);
      modGain.gain.setValueAtTime(freq * modIdx, time);
      modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * modIdx * 0.22), time + 0.28);
      mod.connect(modGain);
      modGain.connect(car.frequency);
      mod.start(time);
      car2 = mod; // tracked for clean stop on noteOff/stopBgm
    } else {
      if (this.waves[patch.wave]) car.setPeriodicWave(this.waves[patch.wave]);
      else car.type = "triangle";
      car.frequency.setValueAtTime(freq, time);

      // Dual-oscillator stereo chorus for orchestral fullness
      if (patch.detune > 0) {
        car2 = this.ctx.createOscillator();
        if (this.waves[patch.wave]) car2.setPeriodicWave(this.waves[patch.wave]);
        else car2.type = "triangle";
        car2.frequency.setValueAtTime(freq, time);
        car2.detune.setValueAtTime(patch.detune, time);
      }

      // Expressive Vibrato LFO (driven by patch musical vibrato + MIDI CC#1 Modulation)
      const vibAmt = (patch.vib || 0) * 6 + (this.chMod[ch] || 0) * 24;
      if (vibAmt > 0.5) {
        lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.4, time);
        lfoGain.gain.setValueAtTime(0.001, time);
        lfoGain.gain.linearRampToValueAtTime(vibAmt, time + 0.22);
        lfo.connect(lfoGain);
        lfoGain.connect(car.detune);
        if (car2) lfoGain.connect(car2.detune);
        lfo.start(time);
      }
    }

    // Velocity-sensitive Lowpass Filter Envelope
    const vFilt = this.ctx.createBiquadFilter();
    vFilt.type = "lowpass";
    const peakCut = Math.min(9500, patch.cutoff * (0.55 + (vel / 127) * 0.65));
    vFilt.frequency.setValueAtTime(peakCut, time);
    vFilt.frequency.exponentialRampToValueAtTime(Math.max(450, peakCut * 0.52), time + patch.atk + patch.dec);

    const env = this.ctx.createGain();
    const volScale = (this.chVol[ch] || 1) * (this.chExpr[ch] || 1);
    const peak = Math.min(0.24, (vel / 127) * patch.gain * volScale * (car2 ? 0.66 : 1.0));
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + patch.atk);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0015, peak * patch.sus), time + patch.atk + patch.dec);

    car.connect(vFilt);
    if (car2) car2.connect(vFilt);
    vFilt.connect(env);

    // Route to channel StereoPanner + proportional Hall Reverb send
    env.connect(this.chPanners[ch] || this.bgmDryBus);
    if (patch.rev > 0 && this.bgmReverbSend) {
      const sendG = this.ctx.createGain();
      sendG.gain.value = patch.rev;
      env.connect(sendG);
      sendG.connect(this.bgmReverbSend);
    }

    car.start(time);
    if (car2) car2.start(time);
    this.activeVoices.set(key, { car, car2, lfo, env, rel: patch.rel, baseFreq });
  }

  _noteOff(ch, note, time) {
    const key = `${ch}_${note}`;
    if (this.chSustain[ch]) {
      if (this.activeVoices.has(key)) this.sustainedKeys.add(key);
      return;
    }
    this._releaseVoice(ch, note, time);
  }

  _releaseVoice(ch, note, time) {
    const key = `${ch}_${note}`;
    const v = this.activeVoices.get(key);
    if (!v) return;
    this.activeVoices.delete(key);
    try {
      v.env.gain.cancelScheduledValues(time);
      v.env.gain.setValueAtTime(Math.max(0.0001, v.env.gain.value), time);
      v.env.gain.exponentialRampToValueAtTime(0.0001, time + v.rel);
      v.car.stop(time + v.rel + 0.03);
      if (v.car2) v.car2.stop(time + v.rel + 0.03);
      if (v.lfo) v.lfo.stop(time + v.rel + 0.03);
    } catch {}
  }

  /**
   * Standard MIDI File parser with proper Global Tempo Map across all tracks
   * plus CC#1 Mod, CC#7 Vol, CC#10 Pan, CC#11 Expr, CC#64 Sustain, and Pitch Bend.
   */
  _parseSmf(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const ppqn = dv.getUint16(12, false) || 480;
    let pos = 14;
    const rawEvents = [];
    const tempoEvents = [{ tick: 0, usPerQuarter: 500000 }];

    while (pos + 8 <= bytes.length) {
      const tag = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const len = dv.getUint32(pos + 4, false);
      pos += 8;
      const end = Math.min(bytes.length, pos + len);
      if (tag === "MTrk") {
        let p = pos, tick = 0, lastStatus = 0;
        while (p < end) {
          let dt = 0;
          while (p < end) { const b = bytes[p++]; dt = (dt << 7) | (b & 0x7f); if (!(b & 0x80)) break; }
          tick += dt;
          if (p >= end) break;
          let st = bytes[p];
          if (st >= 0x80) { lastStatus = st; p++; } else { st = lastStatus; }
          const cmd = st & 0xf0, ch = st & 0x0f;
          if (cmd === 0x90) {
            const note = bytes[p++], vel = bytes[p++];
            rawEvents.push({ tick, type: vel > 0 ? "on" : "off", ch, note, vel });
          } else if (cmd === 0x80) {
            const note = bytes[p++]; p++;
            rawEvents.push({ tick, type: "off", ch, note, vel: 0 });
          } else if (cmd === 0xb0) {
            const cc = bytes[p++], val = bytes[p++];
            if (cc === 1) rawEvents.push({ tick, type: "mod", ch, val });
            else if (cc === 7) rawEvents.push({ tick, type: "vol", ch, val });
            else if (cc === 10) rawEvents.push({ tick, type: "pan", ch, val });
            else if (cc === 11) rawEvents.push({ tick, type: "expr", ch, val });
            else if (cc === 64) rawEvents.push({ tick, type: "sustain", ch, val });
          } else if (cmd === 0xc0) {
            const prog = bytes[p++];
            rawEvents.push({ tick, type: "prog", ch, val: prog });
          } else if (cmd === 0xe0) {
            const lsb = bytes[p++], msb = bytes[p++];
            rawEvents.push({ tick, type: "bend", ch, val: (msb << 7) | lsb });
          } else if (cmd === 0xa0) {
            p += 2;
          } else if (cmd === 0xd0) {
            p += 1;
          } else if (st === 0xff) {
            const mtype = bytes[p++];
            let mlen = 0;
            while (p < end) { const b = bytes[p++]; mlen = (mlen << 7) | (b & 0x7f); if (!(b & 0x80)) break; }
            if (mtype === 0x51 && mlen === 3) {
              const us = (bytes[p] << 16) | (bytes[p + 1] << 8) | bytes[p + 2];
              tempoEvents.push({ tick, usPerQuarter: us });
            }
            p += mlen;
          } else if (st === 0xf0 || st === 0xf7) {
            let slen = 0;
            while (p < end) { const b = bytes[p++]; slen = (slen << 7) | (b & 0x7f); if (!(b & 0x80)) break; }
            p += slen;
          }
        }
      }
      pos = end;
    }

    // Build global tick -> seconds tempo map
    tempoEvents.sort((a, b) => a.tick - b.tick);
    const segments = [];
    let curSec = 0, curTick = 0, curUs = 500000;
    for (const te of tempoEvents) {
      if (te.tick > curTick) {
        curSec += ((te.tick - curTick) / ppqn) * (curUs / 1e6);
        curTick = te.tick;
      }
      curUs = te.usPerQuarter;
      segments.push({ tick: curTick, sec: curSec, usPerQuarter: curUs });
    }
    const tickToSec = (tk) => {
      let seg = segments[0];
      for (let i = 1; i < segments.length; i++) {
        if (segments[i].tick <= tk) seg = segments[i];
        else break;
      }
      return seg.sec + ((tk - seg.tick) / ppqn) * (seg.usPerQuarter / 1e6);
    };

    rawEvents.sort((a, b) => a.tick - b.tick);
    const events = rawEvents.map((e) => ({ ...e, time: tickToSec(e.tick) }));
    return { events, duration: events.length ? events[events.length - 1].time : 0 };
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (!this.bgmEnabled) {
      const saved = this.currentBgmId;
      this.stopBgm();
      this.currentBgmId = saved;
    } else if (this.currentBgmId !== null) {
      const id = this.currentBgmId;
      this.currentBgmId = null;
      this.playBgm(id);
    }
    return this.bgmEnabled;
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }
}
