/**
 * Rich Multi-Voice Chinese Orchestral + Warm Retro FM Web Audio Engine for REKO3.
 * Features: Stereo Hall Delay/Reverb bus, Vibrato Erhu/Dizi lead, Guzheng/Pipa pluck,
 * Orchestral String Pad, Taiko War Drums, and 32-step A/B section arrangements.
 */
export class Reko3Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverbSend = null;
    this.muted = false;
    this.bgmMuted = false;
    this.currentBgm = null; // 'camp' | 'battle' | 'duel' | null
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.originalSongs = null; // Loaded from music_tracks.json (20 original MUSIC.R3 songs)
    this.opEdSongs = null;     // Loaded from op_ed_music.json (OPMUSIC.R3 & EDMUSIC.R3)
  }

  setOriginalSongs(songs) {
    this.originalSongs = songs;
  }

  setOpEdSongs(opEd) {
    this.opEdSongs = opEd;
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master bus + gentle dynamics compressor to prevent clipping
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      comp.connect(this.ctx.destination);

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(comp);

      // Lightweight stereo hall reverb via dual feedback delay + warm lowpass
      const delayL = this.ctx.createDelay(0.5);
      const delayR = this.ctx.createDelay(0.5);
      delayL.delayTime.value = 0.14;
      delayR.delayTime.value = 0.21;

      const fbL = this.ctx.createGain();
      const fbR = this.ctx.createGain();
      fbL.gain.value = 0.34;
      fbR.gain.value = 0.30;

      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 1800;

      const wet = this.ctx.createGain();
      wet.gain.value = 0.32;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.55;

      this.reverbSend.connect(damp);
      damp.connect(delayL);
      damp.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(wet);
      delayR.connect(wet);
      wet.connect(this.master);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Expressive Erhu / Dizi Lead (dual detuned oscillators + LFO vibrato + warm lowpass).
   */
  playLead(freq, duration, vol = 0.085, bright = 2200, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !freq) return;
    const now = ctx.currentTime + delay;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.003, now); // gentle chorus detune

    // Natural 5.2 Hz vibrato kicking in after attack
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, now);
    lfoGain.gain.setValueAtTime(0.0, now);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.012, now + Math.min(0.18, duration * 0.4));
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright, now);
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.045);
    gain.gain.setValueAtTime(vol * 0.85, now + Math.max(0.06, duration * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
    lfo.stop(now + duration + 0.04);
  }

  /**
   * Guzheng / Pipa Plucked String (crisp FM attack + decaying lowpass shimmer).
   */
  playPluck(freq, duration = 0.45, vol = 0.065, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !freq) return;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 3, now);
    modGain.gain.setValueAtTime(freq * 0.65, now);
    modGain.gain.exponentialRampToValueAtTime(1, now + 0.09);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3600, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    mod.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend);

    osc.start(now);
    mod.start(now);
    osc.stop(now + duration + 0.03);
    mod.stop(now + duration + 0.03);
  }

  /**
   * Warm Orchestral String Pad (soft chord cushion).
   */
  playStringPad(freqs, duration, vol = 0.032, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !freqs || freqs.length === 0) return;
    const now = ctx.currentTime + delay;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.22, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    }
  }

  /**
   * Taiko War Drum (deep pitch-swept body thump).
   */
  playWarDrum(vol = 0.16, pitchStart = 128, pitchEnd = 42, duration = 0.24, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchStart, now);
    osc.frequency.exponentialRampToValueAtTime(pitchEnd, now + duration * 0.7);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, vol = 0.10, filterFreq = 900, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // === Enriched REKO3 Sound Effects ===
  sfxSelect() {
    this.playPluck(659.25, 0.12, 0.08);
    this.playPluck(880.0, 0.16, 0.08, 0.045);
  }

  sfxCancel() {
    this.playPluck(440.0, 0.10, 0.07);
    this.playPluck(329.63, 0.14, 0.07, 0.05);
  }

  sfxStep() {
    this.playWarDrum(0.055, 95, 55, 0.06);
    this.playNoise(0.035, 0.035, 500);
  }

  sfxHit() {
    this.playWarDrum(0.18, 150, 45, 0.16);
    this.playNoise(0.15, 0.16, 850);
    this.playPluck(220, 0.14, 0.10, 0.03);
  }

  sfxSlash() {
    this.playWarDrum(0.16, 165, 48, 0.15);
    this.playNoise(0.16, 0.17, 1650);
    this.playLead(880.0, 0.09, 0.08, 2800);
  }

  sfxDuelSlash() {
    this.playWarDrum(0.22, 180, 40, 0.22);
    this.playNoise(0.24, 0.22, 2200);
    this.playLead(1046.5, 0.14, 0.11, 3400);
  }

  sfxFire() {
    this.playNoise(0.45, 0.18, 520);
    this.playWarDrum(0.16, 110, 38, 0.30);
    this.playPluck(329.63, 0.22, 0.09, 0.05);
    this.playPluck(440.0, 0.25, 0.09, 0.12);
  }

  sfxHeal() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playPluck(f, 0.35, 0.085, i * 0.07);
    });
    this.playStringPad([261.63, 329.63, 392.0], 0.55, 0.04);
  }

  sfxConfuse() {
    [493.88, 392.0, 466.16, 349.23].forEach((f, i) => {
      this.playLead(f, 0.14, 0.08, 1400, i * 0.065);
    });
  }

  sfxGold() {
    this.playPluck(987.77, 0.18, 0.09);
    this.playPluck(1318.51, 0.30, 0.10, 0.07);
  }

  sfxLevelUp() {
    [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playLead(f, i === 4 ? 0.50 : 0.14, 0.10, 2600, i * 0.09);
    });
    this.playStringPad([261.63, 329.63, 392.0, 523.25], 0.85, 0.045, 0.36);
  }

  sfxVictory() {
    this.stopBgm();
    const melody = [
      [392.0, 0.18], [523.25, 0.18], [659.25, 0.18], [783.99, 0.32],
      [659.25, 0.16], [783.99, 0.22], [1046.5, 0.65],
    ];
    let t = 0;
    for (const [f, d] of melody) {
      this.playLead(f, d, 0.11, 2800, t);
      this.playPluck(f * 0.5, d * 1.1, 0.06, t);
      t += d * 0.92;
    }
    this.playStringPad([261.63, 329.63, 392.0, 523.25], 1.2, 0.05, 0.85);
    this.playWarDrum(0.20, 120, 42, 0.35, 0.85);
  }

  // === Rich Multi-Track Playback (Original MUSIC.R3 melodies through Chinese Orchestral Synth) ===
  startBgm(track) {
    if (this.currentBgm === track && this.bgmTimer) return;
    this.stopBgm();
    this.currentBgm = track;
    if (this.muted || this.bgmMuted) return;

    // Resolve song from OPMUSIC.R3 / EDMUSIC.R3 / MUSIC.R3
    let song = null;
    if (track === 'title' && this.opEdSongs?.opening?.length) {
      song = this.opEdSongs.opening[0];
    } else if (track === 'ending' && this.opEdSongs?.ending?.length) {
      song = this.opEdSongs.ending[0];
    } else if (this.originalSongs && this.originalSongs.length >= 20) {
      const songIdx = track === 'camp' ? 2 : track === 'duel' ? 19 : 0;
      song = this.originalSongs[songIdx];
    }
    if (song) {
      const tickStep = 6; // 6 ticks per scheduler slice
      const msPerTick = (60000 / (song.tempo || 120)) / 24;
      const sliceMs = Math.max(35, Math.round(msPerTick * tickStep));
      const loopLen = Math.max(192, song.lengthTicks || 1536);

      // Pre-index notes by quantized slice for O(1) playback
      const bySlice = new Map();
      song.tracks.forEach((tr, ti) => {
        for (const [t, midi, dur] of tr) {
          const s = Math.floor((t % loopLen) / tickStep);
          if (!bySlice.has(s)) bySlice.set(s, []);
          bySlice.get(s).push([ti, midi, dur]);
        }
      });
      const totalSlices = Math.max(1, Math.floor(loopLen / tickStep));
      this.bgmStep = 0;

      this.bgmTimer = setInterval(() => {
        if (this.muted || this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;
        const s = this.bgmStep % totalSlices;
        const events = bySlice.get(s);
        if (events) {
          for (const [ti, midi, dur] of events) {
            const freq = this.midiToFreq(midi);
            const durSec = Math.min(1.6, Math.max(0.09, (dur * msPerTick) / 1000));
            if (ti === 0) {
              // Track 0: Expressive Erhu / Dizi Lead with vibrato
              this.playLead(freq * (midi < 55 ? 2 : 1), durSec * 1.15, track === 'camp' ? 0.055 : 0.062, track === 'camp' ? 2000 : 2600);
            } else if (ti === 1) {
              // Track 1: Guzheng / Pipa plucked counterpoint
              this.playPluck(freq * (midi < 52 ? 2 : 1), Math.max(0.28, durSec), 0.042);
            } else if (ti === 2) {
              // Track 2: Warm Orchestral String harmony
              this.playStringPad([freq, freq * 1.5], Math.max(0.35, durSec * 1.4), 0.020);
            } else {
              // Track 3: Deep Bass + subtle pluck
              this.playPluck(freq * 0.5, Math.max(0.30, durSec), 0.045);
            }
          }
        }
        // Subtle Taiko war drum pulse during battle & duel
        if (track !== 'camp' && s % 8 === 0) {
          this.playWarDrum(track === 'duel' ? 0.10 : 0.075, 122, 42, 0.18);
        }
        this.bgmStep += 1;
      }, sliceMs);
      return;
    }

    // Fallback pentatonic arrangement if music_tracks.json not loaded yet

    // 1. Camp / Chenliu Town (D Major Pentatonic — D E F# A B, 32 steps, flowing Guzheng + Dizi + Strings)
    const campLead = [
      587.33, 0, 659.25, 739.99, 880.0, 0, 739.99, 659.25,
      587.33, 0, 440.0, 493.88, 587.33, 0, 0, 0,
      739.99, 0, 880.0, 987.77, 1174.66, 0, 987.77, 880.0,
      739.99, 659.25, 587.33, 493.88, 440.0, 0, 0, 0,
    ];
    const campGuzheng = [
      293.66, 440.0, 587.33, 440.0, 369.99, 440.0, 587.33, 440.0,
      246.94, 369.99, 493.88, 369.99, 293.66, 440.0, 587.33, 440.0,
      369.99, 493.88, 739.99, 493.88, 440.0, 587.33, 880.0, 587.33,
      329.63, 440.0, 659.25, 440.0, 220.0, 329.63, 440.0, 329.63,
    ];
    const campChords = {
      0: [146.83, 220.0, 293.66],
      8: [123.47, 185.0, 246.94],
      16: [185.0, 246.94, 369.99],
      24: [164.81, 220.0, 329.63],
    };

    // 2. Battle March (E Minor Pentatonic — E G A B D, 32 steps, Erhu + Pipa + War Drums + Strings)
    const battleLead = [
      659.25, 0, 659.25, 783.99, 880.0, 0, 987.77, 880.0,
      783.99, 659.25, 587.33, 659.25, 783.99, 0, 0, 0,
      987.77, 0, 1174.66, 987.77, 880.0, 783.99, 659.25, 783.99,
      880.0, 783.99, 659.25, 587.33, 659.25, 0, 0, 0,
    ];
    const battlePipa = [
      329.63, 493.88, 329.63, 392.0, 440.0, 329.63, 493.88, 440.0,
      392.0, 293.66, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66,
      493.88, 392.0, 587.33, 493.88, 440.0, 392.0, 329.63, 392.0,
      440.0, 392.0, 329.63, 293.66, 329.63, 246.94, 329.63, 246.94,
    ];
    const battleChords = {
      0: [164.81, 246.94, 329.63],
      8: [146.83, 220.0, 293.66],
      16: [196.0, 246.94, 392.0],
      24: [146.83, 196.0, 293.66],
    };

    // 3. Duel Showdown (Intense fast D Minor Pentatonic — 16 steps)
    const duelLead = [
      587.33, 698.46, 880.0, 880.0, 1046.5, 880.0, 783.99, 698.46,
      587.33, 698.46, 783.99, 880.0, 1174.66, 1046.5, 880.0, 0,
    ];
    const duelPipa = [
      293.66, 440.0, 293.66, 440.0, 349.23, 523.25, 349.23, 523.25,
      261.63, 392.0, 261.63, 392.0, 293.66, 440.0, 587.33, 440.0,
    ];

    const stepMs = track === 'camp' ? 320 : track === 'duel' ? 165 : 225;
    this.bgmStep = 0;

    this.bgmTimer = setInterval(() => {
      if (this.muted || this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;

      if (track === 'camp') {
        const i = this.bgmStep % 32;
        if (campLead[i]) this.playLead(campLead[i], (stepMs / 1000) * 1.8, 0.055, 1900);
        if (campGuzheng[i]) this.playPluck(campGuzheng[i], 0.55, 0.042);
        if (campChords[i]) this.playStringPad(campChords[i], (stepMs / 1000) * 7.8, 0.024);
      } else if (track === 'duel') {
        const i = this.bgmStep % 16;
        if (duelLead[i]) this.playLead(duelLead[i], (stepMs / 1000) * 1.2, 0.07, 2900);
        if (duelPipa[i]) this.playPluck(duelPipa[i], 0.24, 0.05);
        if (i % 2 === 0) this.playWarDrum(0.11, 130, 44, 0.16);
        if (i % 4 === 2) this.playNoise(0.05, 0.05, 1600);
      } else {
        const i = this.bgmStep % 32;
        if (battleLead[i]) this.playLead(battleLead[i], (stepMs / 1000) * 1.6, 0.06, 2400);
        if (battlePipa[i]) this.playPluck(battlePipa[i], 0.34, 0.038);
        if (battleChords[i]) this.playStringPad(battleChords[i], (stepMs / 1000) * 7.6, 0.024);
        if (i % 4 === 0) this.playWarDrum(0.10, 120, 42, 0.20);
        if (i % 4 === 2) this.playNoise(0.045, 0.03, 1200);
      }

      this.bgmStep += 1;
    }, stepMs);
  }

  /**
   * Hidden Music Mode (密技 d): Play any of the 20 MUSIC.R3 + 2 OPMUSIC + 3 EDMUSIC original songs!
   */
  playSongByIndex(index) {
    this.stopBgm();
    this.currentBgm = `jukebox_${index}`;
    // Exact 20 MAIN.EXE (0x39652..0x396d3) original BGM track names!
    const MAIN_BGM_TITLES = [
      '事件序言', '村中', '武將死亡', '部隊移動', '戰鬥失敗',
      '個人移動', '加入我方', '戰鬥勝利', '尾聲', '曹操軍',
      '曹丕', '敵襲', '出戰', '袁紹', '孫權',
      '城中', '呂布軍', '通用', '單挑', '強盜',
    ];
    const all = [];
    if (this.originalSongs) {
      this.originalSongs.forEach((s, i) => all.push({ name: MAIN_BGM_TITLES[i] || `MUSIC #${String(i + 1).padStart(2, '0')}`, song: s }));
    }
    if (this.opEdSongs?.opening) {
      this.opEdSongs.opening.forEach((s, i) => all.push({ name: `片頭曲 #${i + 1}`, song: s }));
    }
    if (this.opEdSongs?.ending) {
      this.opEdSongs.ending.forEach((s, i) => all.push({ name: `結局曲 #${i + 1}`, song: s }));
    }
    if (all.length === 0) return '（音源未載入）';
    const picked = all[((index % all.length) + all.length) % all.length];
    const song = picked.song;
    const tickStep = 6;
    const msPerTick = (60000 / (song.tempo || 120)) / 24;
    const sliceMs = Math.max(35, Math.round(msPerTick * tickStep));
    const loopLen = Math.max(192, song.lengthTicks || 1536);
    const bySlice = new Map();
    song.tracks.forEach((tr, ti) => {
      for (const [t, midi, dur] of tr) {
        const s = Math.floor((t % loopLen) / tickStep);
        if (!bySlice.has(s)) bySlice.set(s, []);
        bySlice.get(s).push([ti, midi, dur]);
      }
    });
    const totalSlices = Math.max(1, Math.floor(loopLen / tickStep));
    this.bgmStep = 0;
    this.bgmTimer = setInterval(() => {
      if (this.muted || this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;
      const s = this.bgmStep % totalSlices;
      const events = bySlice.get(s);
      if (events) {
        for (const [ti, midi, dur] of events) {
          const freq = this.midiToFreq(midi);
          const durSec = Math.min(1.6, Math.max(0.09, (dur * msPerTick) / 1000));
          if (ti === 0) this.playLead(freq * (midi < 55 ? 2 : 1), durSec * 1.15, 0.06, 2300);
          else if (ti === 1) this.playPluck(freq * (midi < 52 ? 2 : 1), Math.max(0.28, durSec), 0.042);
          else if (ti === 2) this.playStringPad([freq, freq * 1.5], Math.max(0.35, durSec * 1.4), 0.02);
          else this.playPluck(freq * 0.5, Math.max(0.3, durSec), 0.045);
        }
      }
      this.bgmStep += 1;
    }, sliceMs);
    return `${picked.name} (${((index % all.length) + all.length) % all.length + 1}/${all.length})`;
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  toggleBgm() {
    this.bgmMuted = !this.bgmMuted;
    if (this.bgmMuted) {
      this.stopBgm();
    } else if (this.currentBgm) {
      const t = this.currentBgm;
      this.currentBgm = null;
      this.startBgm(t);
    }
    return !this.bgmMuted;
  }
}
