/**
 * DFORCE Web Remake - 16-Channel General MIDI / OPL2 2-Op FM Synthesizer + WAV SFX Engine
 * Plays all 108 original VOC.BLK WAV SFX and 27 GM.LZS Standard MIDI BGM tracks with
 * Program Change FM patches, CC volume/pan, and white-noise + pitched drum percussion.
 */

function getGmPatch(program) {
  // Richer Roland SC-55 / OPL3-inspired General MIDI patches with chorus detune & filter cutoff
  if (program <= 7)   return { car: "triangle", modRatio: 2.0, modIdx: 1.9, atk: 0.006, dec: 0.36, sus: 0.30, rel: 0.16, gain: 0.14, detune: 3,  cutoff: 4400 }; // Piano/Harpsichord
  if (program <= 15)  return { car: "sine",     modRatio: 3.0, modIdx: 2.4, atk: 0.004, dec: 0.44, sus: 0.16, rel: 0.28, gain: 0.13, detune: 5,  cutoff: 6200 }; // Bells/Celesta
  if (program <= 23)  return { car: "sine",     modRatio: 2.0, modIdx: 1.4, atk: 0.014, dec: 0.10, sus: 0.80, rel: 0.10, gain: 0.12, detune: 7,  cutoff: 3800 }; // Organ
  if (program <= 31)  return { car: "sawtooth", modRatio: 1.0, modIdx: 1.5, atk: 0.005, dec: 0.30, sus: 0.24, rel: 0.14, gain: 0.11, detune: 4,  cutoff: 3400 }; // Guitar
  if (program <= 39)  return { car: "triangle", modRatio: 1.0, modIdx: 1.8, atk: 0.006, dec: 0.26, sus: 0.58, rel: 0.10, gain: 0.18, detune: 0,  cutoff: 1600 }; // Bass
  if (program <= 55)  return { car: "sawtooth", modRatio: 1.0, modIdx: 0.6, atk: 0.075, dec: 0.22, sus: 0.74, rel: 0.26, gain: 0.10, detune: 10, cutoff: 3200 }; // Strings / Choir (Lush Chorus)
  if (program <= 63)  return { car: "sawtooth", modRatio: 1.0, modIdx: 2.6, atk: 0.022, dec: 0.18, sus: 0.66, rel: 0.12, gain: 0.11, detune: 8,  cutoff: 3900 }; // Brass / Trumpet
  if (program <= 79)  return { car: "triangle", modRatio: 2.0, modIdx: 0.8, atk: 0.028, dec: 0.15, sus: 0.70, rel: 0.14, gain: 0.13, detune: 4,  cutoff: 4800 }; // Flute / Woodwind
  if (program <= 95)  return { car: "square",   modRatio: 2.0, modIdx: 1.6, atk: 0.014, dec: 0.20, sus: 0.62, rel: 0.16, gain: 0.09, detune: 9,  cutoff: 3600 }; // Synth Lead / Pad
  return { car: "triangle", modRatio: 1.5, modIdx: 1.2, atk: 0.012, dec: 0.28, sus: 0.40, rel: 0.14, gain: 0.12, detune: 4, cutoff: 4000 };
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.sfxCache = new Map();
    this.midiCache = new Map();
    this.currentBgmId = null;
    this.bgmTimer = null;
    this.bgmEvents = [];
    this.bgmIdx = 0;
    this.bgmStartTime = 0;
    this.bgmDuration = 0;
    this.activeVoices = new Map();
    this.chProgram = new Uint8Array(16);
    this.chVol = new Float32Array(16).fill(1.0);
    this.noiseBuf = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      // Warm master lowpass filter + Hall Reverb feedback bus (closer to Roland SC-55 / SB16)
      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = "lowpass";
      warmFilter.frequency.value = 5600;
      warmFilter.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.36;
      this.bgmGain.connect(warmFilter);

      // Subtle stereo-like room reverb send
      const revDelay = this.ctx.createDelay(0.5);
      revDelay.delayTime.value = 0.068;
      const revFb = this.ctx.createGain();
      revFb.gain.value = 0.26;
      const revFilt = this.ctx.createBiquadFilter();
      revFilt.type = "lowpass";
      revFilt.frequency.value = 2600;
      const revWet = this.ctx.createGain();
      revWet.gain.value = 0.22;
      this.bgmGain.connect(revDelay);
      revDelay.connect(revFilt);
      revFilt.connect(revFb);
      revFb.connect(revDelay);
      revFilt.connect(revWet);
      revWet.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;
      this.sfxGain.connect(this.masterGain);

      // Pre-generate 0.5s white noise buffer for Snare / Hi-Hat / Crash Cymbal
      const len = Math.floor(this.ctx.sampleRate * 0.5);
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
      try { v.car.stop(); if (v.car2) v.car2.stop(); if (v.mod) v.mod.stop(); } catch {}
    }
    this.activeVoices.clear();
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
    this.bgmTimer = setInterval(() => this._scheduleBgm(), 45);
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
      } else if (ev.type === "on") {
        this._noteOn(ev.ch, ev.note, ev.vel, t);
      } else if (ev.type === "off") {
        this._noteOff(ev.ch, ev.note, t);
      }
    }

    if (this.bgmIdx >= this.bgmEvents.length && now > this.bgmStartTime + this.bgmDuration + 0.35) {
      this.bgmIdx = 0;
      this.bgmStartTime = now + 0.05;
    }
  }

  _playDrum(note, vel, time) {
    const v = (vel / 127) * 0.28;
    if (note === 35 || note === 36) {
      // Kick
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.11);
      g.gain.setValueAtTime(v * 1.2, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      osc.connect(g); g.connect(this.bgmGain);
      osc.start(time); osc.stop(time + 0.13);
    } else if (note === 38 || note === 40 || note === 42 || note === 44 || note === 46 || note === 49) {
      // Snare / Hi-Hat / Crash via filtered noise
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      const isHat = note === 42 || note === 44;
      const isCrash = note === 46 || note === 49;
      flt.type = isHat ? "highpass" : "bandpass";
      flt.frequency.value = isHat ? 6500 : isCrash ? 3800 : 1800;
      const dur = isHat ? 0.045 : isCrash ? 0.32 : 0.12;
      g.gain.setValueAtTime(v * (isHat ? 0.55 : 0.85), time);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(flt); flt.connect(g); g.connect(this.bgmGain);
      src.start(time); src.stop(time + dur + 0.02);
    } else {
      // Toms / Woodblock
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      const f = 140 + (note % 16) * 28;
      osc.frequency.setValueAtTime(f, time);
      osc.frequency.exponentialRampToValueAtTime(f * 0.55, time + 0.08);
      g.gain.setValueAtTime(v * 0.7, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      osc.connect(g); g.connect(this.bgmGain);
      osc.start(time); osc.stop(time + 0.1);
    }
  }

  _noteOn(ch, note, vel, time) {
    if (ch === 9) { this._playDrum(note, vel, time); return; }
    const key = `${ch}_${note}`;
    this._noteOff(ch, note, time);

    const patch = getGmPatch(this.chProgram[ch] || 0);
    const freq = 440 * Math.pow(2, (note - 69) / 12);

    const car = this.ctx.createOscillator();
    car.type = patch.car;
    car.frequency.setValueAtTime(freq, time);

    // Optional detuned chorus 2nd carrier for lush Strings / Brass / Organ / Choir
    let car2 = null;
    if (patch.detune > 0) {
      car2 = this.ctx.createOscillator();
      car2.type = patch.car;
      car2.frequency.setValueAtTime(freq, time);
      car2.detune.setValueAtTime(patch.detune, time);
    }

    // 2-Operator FM Modulator
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    mod.type = "sine";
    mod.frequency.setValueAtTime(freq * patch.modRatio, time);
    modGain.gain.setValueAtTime(freq * patch.modIdx * 0.25, time);
    modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * patch.modIdx * 0.08), time + patch.dec);
    mod.connect(modGain);
    modGain.connect(car.frequency);

    // Velocity-sensitive per-voice Lowpass Filter
    const vFilt = this.ctx.createBiquadFilter();
    vFilt.type = "lowpass";
    const baseCut = Math.min(8000, (patch.cutoff || 4000) * (0.55 + (vel / 127) * 0.65));
    vFilt.frequency.setValueAtTime(baseCut, time);
    vFilt.frequency.exponentialRampToValueAtTime(Math.max(500, baseCut * 0.55), time + patch.atk + patch.dec);

    const env = this.ctx.createGain();
    const peak = Math.min(0.22, (vel / 127) * patch.gain * (this.chVol[ch] || 1) * (car2 ? 0.65 : 1.0));
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + patch.atk);
    env.gain.exponentialRampToValueAtTime(Math.max(0.002, peak * patch.sus), time + patch.atk + patch.dec);

    car.connect(vFilt);
    if (car2) car2.connect(vFilt);
    vFilt.connect(env);
    env.connect(this.bgmGain);
    mod.start(time);
    car.start(time);
    if (car2) car2.start(time);
    this.activeVoices.set(key, { car, car2, mod, env, rel: patch.rel });
  }

  _noteOff(ch, note, time) {
    const key = `${ch}_${note}`;
    const v = this.activeVoices.get(key);
    if (!v) return;
    this.activeVoices.delete(key);
    try {
      v.env.gain.cancelScheduledValues(time);
      v.env.gain.setValueAtTime(Math.max(0.0001, v.env.gain.value), time);
      v.env.gain.exponentialRampToValueAtTime(0.0001, time + v.rel);
      v.car.stop(time + v.rel + 0.02);
      if (v.car2) v.car2.stop(time + v.rel + 0.02);
      if (v.mod) v.mod.stop(time + v.rel + 0.02);
    } catch {}
  }

  _parseSmf(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const ppqn = dv.getUint16(12, false);
    let pos = 14;
    const events = [];
    let usPerQuarter = 500000;

    while (pos + 8 <= bytes.length) {
      const tag = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const len = dv.getUint32(pos + 4, false);
      pos += 8;
      const end = Math.min(bytes.length, pos + len);
      if (tag === "MTrk") {
        let p = pos, timeSec = 0, lastStatus = 0;
        while (p < end) {
          let dt = 0;
          while (p < end) { const b = bytes[p++]; dt = (dt << 7) | (b & 0x7f); if (!(b & 0x80)) break; }
          timeSec += (dt / ppqn) * (usPerQuarter / 1e6);
          if (p >= end) break;
          let st = bytes[p];
          if (st >= 0x80) { lastStatus = st; p++; } else { st = lastStatus; }
          const cmd = st & 0xf0, ch = st & 0x0f;
          if (cmd === 0x90) {
            const note = bytes[p++], vel = bytes[p++];
            events.push({ time: timeSec, type: vel > 0 ? "on" : "off", ch, note, vel });
          } else if (cmd === 0x80) {
            const note = bytes[p++]; p++;
            events.push({ time: timeSec, type: "off", ch, note, vel: 0 });
          } else if (cmd === 0xb0) {
            const cc = bytes[p++], val = bytes[p++];
            if (cc === 7 || cc === 11) events.push({ time: timeSec, type: "vol", ch, val });
          } else if (cmd === 0xc0) {
            const prog = bytes[p++];
            events.push({ time: timeSec, type: "prog", ch, val: prog });
          } else if (cmd === 0xa0 || cmd === 0xe0) {
            p += 2;
          } else if (cmd === 0xd0) {
            p += 1;
          } else if (st === 0xff) {
            const mtype = bytes[p++];
            let mlen = 0;
            while (p < end) { const b = bytes[p++]; mlen = (mlen << 7) | (b & 0x7f); if (!(b & 0x80)) break; }
            if (mtype === 0x51 && mlen === 3) usPerQuarter = (bytes[p] << 16) | (bytes[p + 1] << 8) | bytes[p + 2];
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
