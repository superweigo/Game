/**
 * DFORCE Web Remake - Web Audio SFX & Polyphonic MIDI Synthesizer
 * Plays all 108 original VOC.BLK WAV sound effects and 27 GM.LZS Standard MIDI BGM tracks
 * with zero external dependencies.
 */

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
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.28;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  async playSfx(sfxId) {
    if (!this.sfxEnabled) return;
    this.unlock();
    const id = Math.max(0, Math.min(107, sfxId));
    const url = `assets/audio/sfx/sfx_${String(id).padStart(3, "0")}.wav`;
    try {
      let buf = this.sfxCache.get(id);
      if (!buf) {
        const res = await fetch(url);
        if (!res.ok) return;
        const ab = await res.arrayBuffer();
        buf = await this.ctx.decodeAudioData(ab);
        this.sfxCache.set(id, buf);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.sfxGain);
      src.start();
    } catch {
      // Ignore audio decode/autoplay errors
    }
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    for (const v of this.activeVoices.values()) {
      try {
        v.osc.stop();
      } catch {}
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

    let parsed = this.midiCache.get(id);
    if (!parsed) {
      try {
        const res = await fetch(`assets/audio/bgm/bgm_${String(id).padStart(2, "0")}.mid`);
        if (!res.ok) return;
        const ab = await res.arrayBuffer();
        parsed = this._parseSmf(new Uint8Array(ab));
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

    // Lookahead scheduler every 50ms
    this.bgmTimer = setInterval(() => this._scheduleBgm(), 50);
  }

  _scheduleBgm() {
    if (!this.ctx || !this.bgmEnabled) return;
    const now = this.ctx.currentTime;
    const lookahead = now + 0.2;

    while (this.bgmIdx < this.bgmEvents.length) {
      const ev = this.bgmEvents[this.bgmIdx];
      const t = this.bgmStartTime + ev.time;
      if (t > lookahead) break;
      this.bgmIdx++;
      if (t < now - 0.1) continue; // skip stale events

      if (ev.type === "on") {
        this._noteOn(ev.ch, ev.note, ev.vel, t);
      } else if (ev.type === "off") {
        this._noteOff(ev.ch, ev.note, t);
      }
    }

    // Loop smoothly
    if (this.bgmIdx >= this.bgmEvents.length && now > this.bgmStartTime + this.bgmDuration + 0.3) {
      this.bgmIdx = 0;
      this.bgmStartTime = now + 0.05;
    }
  }

  _noteOn(ch, note, vel, time) {
    const key = `${ch}_${note}`;
    this._noteOff(ch, note, time);

    if (ch === 9) {
      // Percussion channel: short filtered noise/click burst
      const dur = note === 36 || note === 35 ? 0.09 : 0.05;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = note === 36 || note === 35 ? "sine" : "triangle";
      const freq = note === 36 || note === 35 ? 110 : 280 + (note % 12) * 45;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(40, time + dur);
      g.gain.setValueAtTime((vel / 127) * 0.25, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(time);
      osc.stop(time + dur + 0.01);
      return;
    }

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    // Classic FM/retro JRPG timbre blend by channel
    const waves = ["triangle", "square", "sawtooth", "triangle", "square", "triangle"];
    osc.type = waves[ch % waves.length];
    osc.frequency.setValueAtTime(440 * Math.pow(2, (note - 69) / 12), time);

    const amp = Math.min(0.18, (vel / 127) * (osc.type === "sawtooth" ? 0.09 : 0.14));
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.015);
    g.gain.exponentialRampToValueAtTime(Math.max(0.005, amp * 0.65), time + 0.25);

    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    this.activeVoices.set(key, { osc, gain: g });
  }

  _noteOff(ch, note, time) {
    const key = `${ch}_${note}`;
    const v = this.activeVoices.get(key);
    if (!v) return;
    this.activeVoices.delete(key);
    try {
      v.gain.gain.cancelScheduledValues(time);
      v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value), time);
      v.gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
      v.osc.stop(time + 0.09);
    } catch {}
  }

  _parseSmf(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 0;
    // MThd
    const ppqn = dv.getUint16(12, false);
    pos = 14;
    const events = [];
    let usPerQuarter = 500000;

    while (pos + 8 <= bytes.length) {
      const tag = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const len = dv.getUint32(pos + 4, false);
      pos += 8;
      const end = Math.min(bytes.length, pos + len);
      if (tag === "MTrk") {
        let p = pos;
        let tick = 0;
        let timeSec = 0;
        let lastStatus = 0;
        while (p < end) {
          let dt = 0;
          while (p < end) {
            const b = bytes[p++];
            dt = (dt << 7) | (b & 0x7f);
            if (!(b & 0x80)) break;
          }
          tick += dt;
          timeSec += (dt / ppqn) * (usPerQuarter / 1e6);
          if (p >= end) break;
          let st = bytes[p];
          if (st >= 0x80) {
            lastStatus = st;
            p++;
          } else {
            st = lastStatus;
          }
          const cmd = st & 0xf0;
          const ch = st & 0x0f;
          if (cmd === 0x90) {
            const note = bytes[p++];
            const vel = bytes[p++];
            events.push({ time: timeSec, type: vel > 0 ? "on" : "off", ch, note, vel });
          } else if (cmd === 0x80) {
            const note = bytes[p++];
            p++;
            events.push({ time: timeSec, type: "off", ch, note, vel: 0 });
          } else if (cmd === 0xa0 || cmd === 0xb0 || cmd === 0xe0) {
            p += 2;
          } else if (cmd === 0xc0 || cmd === 0xd0) {
            p += 1;
          } else if (st === 0xff) {
            const mtype = bytes[p++];
            let mlen = 0;
            while (p < end) {
              const b = bytes[p++];
              mlen = (mlen << 7) | (b & 0x7f);
              if (!(b & 0x80)) break;
            }
            if (mtype === 0x51 && mlen === 3) {
              usPerQuarter = (bytes[p] << 16) | (bytes[p + 1] << 8) | bytes[p + 2];
            }
            p += mlen;
          } else if (st === 0xf0 || st === 0xf7) {
            let slen = 0;
            while (p < end) {
              const b = bytes[p++];
              slen = (slen << 7) | (b & 0x7f);
              if (!(b & 0x80)) break;
            }
            p += slen;
          }
        }
      }
      pos = end;
    }

    const duration = events.length ? events[events.length - 1].time : 0;
    return { events, duration };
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
