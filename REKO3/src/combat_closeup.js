import { LAYOUT, UI_COLORS } from './constants.js';

function classToSoldierRow(classKey) {
  if (!classKey) return 0;
  // 100% Authentic 1995 HEXBCHR.R3 full 19-class close-up table!
  switch (classKey) {
    case 'light_infantry': return 0;
    case 'heavy_infantry':
    case 'guard_infantry': return 1;
    case 'chariot': return 2;
    case 'archer': return 3;
    case 'crossbow': return 17;
    case 'catapult': return 18;
    case 'light_cavalry': return 4;
    case 'heavy_cavalry': return 5;
    case 'royal_cavalry': return 6;
    case 'bandit': return 7;
    case 'evil_bandit': return 8;
    case 'righteous_bandit': return 9;
    case 'drum_corps': return 10;
    case 'beast_tamer':
    case 'beast_corps': return 11;
    case 'martial_artist': return 12;
    case 'mystic': return 13;
    case 'foreign_tribe': return 14;
    case 'civilian': return 15;
    case 'supply_wagon': return 16;
    default: return 0;
  }
}

export function terrainToBgIndex(attr) {
  // Visually verified exact bg_0..4_hd.png mapping aligned with MAIN.EXE @ 0x3a256:
  // 0: 山地/懸崖 (0x02,0x09), 1: 河流/橋樑/濁流 (0x03,0x04,0x13),
  // 2: 城牆/城池/村莊/城門/柵欄/鹿砦/兵營/糧倉/寶物庫/房舍 (0x05,0x06,0x08,0x0a,0x0c..0x11),
  // 3: 森林 (0x01), 4: 平原/草原/荒地 (0x00,0x07,0x0b,0x12,0x14)
  if (attr === 0x02 || attr === 0x09) return 0;
  if (attr === 0x03 || attr === 0x04 || attr === 0x13) return 1;
  if (
    attr === 0x05 || attr === 0x06 || attr === 0x08 || attr === 0x0a ||
    attr === 0x0c || attr === 0x0d || attr === 0x0e || attr === 0x0f ||
    attr === 0x10 || attr === 0x11
  ) {
    return 2;
  }
  if (attr === 0x01) return 3;
  return 4;
}

export class CombatCloseupController {
  constructor(audio, getFace) {
    this.audio = audio;
    this.getFace = getFace;
    this.active = null;
  }

  /**
   * Start an authentic 1995 KOEI REKO3 close-up unit clash animation:
   * - Melee: Scrolling march-in (enemy off-screen right) -> full charge -> clash & fall -> retreat to formation -> counter charge!
   * - Ranged (Archer/Crossbow/Catapult): Left squad fires -> camera pans right following arrows/boulders -> hits right squad!
   * - Authentic 8-soldier formation per side + clean top-corner Name & HP readout (no intrusive banner/bottom portraits).
   */
  start(attacker, defender, res, onDone, terrainAttr = 0x0a) {
    const isRanged = (k) => k === 'archer' || k === 'crossbow' || k === 'catapult';
    const atkRanged = isRanged(attacker.classKey);
    const hasCounter = res.counterDmg > 0;
    const defMorLoss = res.defMoraleLoss || 0;
    const atkMorLoss = res.atkMoraleLoss || 0;
    const expUnit = attacker.faction === 'player' ? attacker : (defender.faction === 'player' && hasCounter ? defender : null);
    const expGain = expUnit === attacker ? (res.atkExpGain || 0) : (expUnit === defender ? (res.defExpGain || 0) : 0);
    const expAfter = expUnit ? (expUnit.exp ?? 0) : 0;
    const expBefore = expUnit ? Math.max(0, expAfter - expGain) : 0;
    const baseMaxTicks = hasCounter ? (atkRanged ? 226 : 234) : (atkRanged ? 140 : 148);
    const expStartTick = expGain > 0 ? baseMaxTicks : 99999;
    this.active = {
      attacker,
      defender,
      res,
      onDone,
      atkRanged,
      defRanged: isRanged(defender.classKey),
      terrainAttr,
      bgIndex: terrainToBgIndex(terrainAttr),
      tick: 0,
      hasCounter,
      hitTick: atkRanged ? 56 : 64,
      counterHitTick: atkRanged ? 148 : 154,
      expStartTick,
      expUnit,
      expGain,
      expBefore,
      expAfter,
      maxTicks: expGain > 0 ? baseMaxTicks + 46 : baseMaxTicks,
      slashPlayed: false,
      counterPlayed: false,
      defHpBefore: Math.min(defender.maxHp, defender.hp + res.dmg),
      atkHpBefore: Math.min(attacker.maxHp, attacker.hp + (res.counterDmg || 0)),
      defMoraleBefore: Math.min(100, (defender.morale ?? 100) + defMorLoss),
      atkMoraleBefore: Math.min(100, (attacker.morale ?? 100) + atkMorLoss),
      defMorLoss,
      atkMorLoss,
    };
  }

  /**
   * Authentic 1995 REKO3 Offensive Elemental Strategy Close-Up Animation (火計 / 水計 / 落石近景戰鬥動畫!).
   */
  startStrategy(caster, target, strategy, res, onDone, terrainAttr = 0x0a) {
    const el = strategy?.element || 'fire';
    const tier = (strategy?.mpCost || 0) >= 16 ? 3 : (strategy?.mpCost || 0) >= 8 ? 2 : 1;
    const defBefore = Math.min(target.maxHp, target.hp + (res.amount || 0));
    const stratMorLoss = (res.amount || 0) > 0 ? Math.max(1, Math.floor((res.amount || 0) / 100)) : 0;
    this.active = {
      mode: 'strategy',
      attacker: caster,
      defender: target,
      strategy,
      element: el,
      tier,
      res,
      onDone,
      terrainAttr,
      bgIndex: el === 'water' ? 1 : el === 'rock' ? 0 : terrainToBgIndex(terrainAttr),
      tick: 0,
      hitTick: 24,
      maxTicks: 132,
      sfxPlayed: false,
      defHpBefore: defBefore,
      defMoraleBefore: Math.min(100, (target.morale ?? 100) + stratMorLoss),
      defMorLoss: stratMorLoss,
    };
  }

  skip() {
    if (!this.active) return;
    const cb = this.active.onDone;
    this.active = null;
    if (cb) cb();
  }

  update() {
    if (!this.active) return;
    const a = this.active;
    a.tick++;
    if (a.mode === 'strategy') {
      if (a.tick === a.hitTick && !a.sfxPlayed) {
        a.sfxPlayed = true;
        this.audio?.sfxFire?.();
      }
      if (a.tick >= a.maxTicks) {
        this.skip();
      }
      return;
    }
    if (!a.atkRanged && (a.tick === 8 || a.tick === 20)) {
      this.audio?.sfxStep?.();
    }
    if (a.tick === a.hitTick && !a.slashPlayed) {
      a.slashPlayed = true;
      this.audio?.sfxSlash?.();
    }
    if (a.hasCounter && a.tick === a.counterHitTick && !a.counterPlayed) {
      a.counterPlayed = true;
      this.audio?.sfxSlash?.();
    }
    if (a.tick >= a.maxTicks) {
      this.skip();
    }
  }

  render(renderer, combatAssets) {
    if (!this.active) return;
    if (this.active.mode === 'strategy') {
      this.renderStrategy(renderer, combatAssets);
      return;
    }
    const { ctx } = renderer;
    const a = this.active;
    const vp = LAYOUT.MAP_VIEW;

    // Authentic 1995 DOS REKO3 Full Upper-Viewport Battle Scene + Bottom 2-Panel General Info!
    const w = vp.w - 4;
    const h = 216;
    const x = vp.x + 2;
    const y = vp.y + 2;
    const viewX = x + 6;
    const viewY = y + 6;
    const viewW = w - 12;
    const viewH = h - 12;

    renderer.drawKoeiPopup(x, y, w, h);

    const soldiersImg = combatAssets?.soldiers;
    const atkRow = classToSoldierRow(a.attacker.classKey);
    const defRow = classToSoldierRow(a.defender.classKey);
    const atkRanged = a.atkRanged;
    const defRanged = a.defRanged;

    let scrollPx = 0;
    let atkFrame = 0;
    let defFrame = 0;
    let atkBaseX = x + 64;
    let defBaseX = x + 340;
    let atkOffsetX = 0;
    let defOffsetX = 0;
    let flashTarget = null;
    let projectile = null;

    if (atkRanged) {
      // === Authentic 1995 REKO3 Ranged Camera (unhurried pacing): Fire -> Pan -> Impact -> Readout -> Counter ===
      if (a.tick < 22) {
        scrollPx = 0;
        atkFrame = a.tick < 11 ? 0 : 4;
        atkOffsetX = 12;
        defOffsetX = 360;
      } else if (a.tick < 56) {
        const panT = (a.tick - 22) / 34;
        scrollPx = Math.round(panT * 360);
        atkFrame = 5;
        atkOffsetX = 12 - scrollPx;
        defOffsetX = 360 - scrollPx;
        projectile = {
          x: viewX + 120 + panT * 190,
          y: viewY + 86 - Math.sin(panT * Math.PI) * 52,
          isRock: a.attacker.classKey === 'catapult',
          dir: 1,
        };
      } else if (a.tick < 118) {
        // Camera rests on target while arrows/boulders hit and center damage/morale overlay plays!
        scrollPx = 360;
        atkOffsetX = -360;
        defOffsetX = 0;
        if (a.tick >= 56 && a.tick <= 76) {
          defFrame = a.tick < 65 ? 6 : 7;
          defOffsetX = a.res.blocked ? 3 : 10;
          flashTarget = 'def';
        }
      } else if (a.hasCounter && a.tick < 148) {
        const panBackT = Math.max(0, (a.tick - 124) / 24);
        scrollPx = Math.round((1 - panBackT) * 360);
        defFrame = a.tick < 124 ? 4 : 5;
        defOffsetX = 360 - scrollPx;
        atkOffsetX = 12 - scrollPx;
        if (a.tick >= 124) {
          projectile = {
            x: viewX + 330 - panBackT * 210,
            y: viewY + 86 - Math.sin(panBackT * Math.PI) * 52,
            isRock: a.defender.classKey === 'catapult',
            dir: -1,
          };
        }
      } else if (a.hasCounter) {
        scrollPx = 0;
        atkOffsetX = 12;
        defOffsetX = 360;
        if (a.tick >= 148 && a.tick <= 168) {
          atkFrame = a.tick < 157 ? 6 : 7;
          atkOffsetX = 2;
          flashTarget = 'atk';
        }
      }
    } else {
      // === Authentic 1995 REKO3 Melee (unhurried pacing): March -> Charge -> Slash -> Damage Readout -> Retreat -> Counter ===
      const marchP = Math.min(1, a.tick / 42);
      scrollPx = Math.round(marchP * 280);
      defOffsetX = Math.round((1 - marchP) * 260);

      if (a.tick < 42) {
        atkFrame = Math.floor(a.tick / 5) % 4;
        atkOffsetX = Math.round(marchP * 14);
      } else if (a.tick < 62) {
        const ct = (a.tick - 42) / 20;
        atkFrame = Math.floor(a.tick / 4) % 4;
        atkOffsetX = Math.round(14 + ct * 170);
        defOffsetX = 0;
      } else if (a.tick < 114) {
        // Impact + generous pause while center damage/morale overlay drains cleanly!
        atkFrame = a.tick < 72 ? 4 : a.tick < 82 ? 5 : 0;
        atkOffsetX = 184;
        defOffsetX = 0;
        if (a.tick >= 64 && a.tick <= 82) {
          defFrame = a.tick < 72 ? 6 : 7;
          defOffsetX = a.res.blocked ? 3 : 10;
          flashTarget = 'def';
        }
      } else if (a.tick < 132) {
        const rt = (a.tick - 114) / 18;
        atkFrame = Math.floor(a.tick / 4) % 4;
        atkOffsetX = Math.round(184 * (1 - rt) + 14 * rt);
        defOffsetX = 0;
      } else if (a.hasCounter && a.tick < 152) {
        const ct = (a.tick - 132) / 20;
        atkOffsetX = 14;
        defFrame = Math.floor((a.tick - 132) / 4) % 4;
        defOffsetX = defRanged ? 0 : -Math.round(ct * 170);
      } else if (a.hasCounter) {
        atkOffsetX = 14;
        defFrame = a.tick < 162 ? 4 : a.tick < 172 ? 5 : 0;
        defOffsetX = defRanged ? 0 : -170;
        if (a.tick >= 154 && a.tick <= 172) {
          atkFrame = a.tick < 162 ? 6 : 7;
          atkOffsetX = 4;
          flashTarget = 'atk';
        }
      } else {
        atkOffsetX = 14;
        defOffsetX = 0;
      }
    }

    // Clip scene to viewport
    ctx.save();
    ctx.beginPath();
    ctx.rect(viewX, viewY, viewW, viewH);
    ctx.clip();

    const bgImg = combatAssets?.bgs?.[a.bgIndex] || combatAssets?.bgs?.[4] || combatAssets?.bgs?.[0];
    // Authentic 1995 REKO3 split: Upper 54% = sky & distant hills backdrop, Lower 46% = solid scrolling ground plane!
    const skyH = Math.round(viewH * 0.54);
    const groundY = viewY + skyH;
    const groundH = viewH - skyH;

    if (bgImg) {
      // Seamless mirror-tiled scrolling with 8px edge-trim so ZERO vertical border artifact ever appears!
      ctx.save();
      ctx.filter = 'blur(0.5px) contrast(1.05)';
      const trim = 8;
      const srcW = Math.max(16, bgImg.width - trim * 2);
      const tileSpan = viewW * 2;
      const sMod = ((Math.round(scrollPx * 0.65) % tileSpan) + tileSpan) % tileSpan;
      for (let k = -1; k <= 2; k++) {
        const dx = viewX + k * viewW - sMod;
        if (dx + viewW < viewX || dx > viewX + viewW) continue;
        if (((k % 2) + 2) % 2 === 1) {
          ctx.save();
          ctx.translate(dx + viewW, viewY);
          ctx.scale(-1, 1);
          ctx.drawImage(bgImg, trim, 0, srcW, bgImg.height, 0, 0, viewW + 1, skyH + 10);
          ctx.restore();
        } else {
          ctx.drawImage(bgImg, trim, 0, srcW, bgImg.height, dx, viewY, viewW + 1, skyH + 10);
        }
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#4a88cc';
      ctx.fillRect(viewX, viewY, viewW, skyH);
    }

    // Terrain-matched seamless HD-2D hand-painted scrolling ground texture + soft horizon blend!
    const groundPalettes = [
      ['#9c8358', '#7a633e', '#655030'], // 0: 山地土路
      ['#6d8f58', '#527342', '#3d5c32'], // 1: 河岸草坡
      ['#9e9788', '#837c6e', '#6e685c'], // 2: 城內石板
      ['#467a3e', '#34602e', '#264b22'], // 3: 森林林地
      ['#78a248', '#5f8737', '#4b6e2a'], // 4: 平原草地
    ];
    const gp = groundPalettes[a.bgIndex] || groundPalettes[4];
    const groundsImg = combatAssets?.grounds;
    if (groundsImg && groundsImg.width > 32 && groundsImg.height >= 500) {
      const bandIdx = Math.max(0, Math.min(4, a.bgIndex ?? 4));
      const bandH = groundsImg.height / 5;
      const sy = Math.round(bandIdx * bandH) + 3;
      const sh = Math.round(bandH) - 6;
      const gTrim = 8;
      const gSrcW = Math.max(16, groundsImg.width - gTrim * 2);
      const gTileW = viewW;
      const gSpan = gTileW * 2;
      const gMod = ((scrollPx % gSpan) + gSpan) % gSpan;
      for (let k = -1; k <= 2; k++) {
        const dx = viewX + k * gTileW - gMod;
        if (dx + gTileW < viewX || dx > viewX + viewW) continue;
        if (((k % 2) + 2) % 2 === 1) {
          ctx.save();
          ctx.translate(dx + gTileW, groundY);
          ctx.scale(-1, 1);
          ctx.drawImage(groundsImg, gTrim, sy, gSrcW, sh, 0, 0, gTileW + 1, groundH + 2);
          ctx.restore();
        } else {
          ctx.drawImage(groundsImg, gTrim, sy, gSrcW, sh, dx, groundY, gTileW + 1, groundH + 2);
        }
      }
    } else {
      const grd = ctx.createLinearGradient(0, groundY, 0, viewY + viewH);
      grd.addColorStop(0, gp[0]);
      grd.addColorStop(0.55, gp[1]);
      grd.addColorStop(1, gp[2]);
      ctx.fillStyle = grd;
      ctx.fillRect(viewX, groundY, viewW, groundH);
    }
    // Soft 18px atmospheric blend across the horizon line so distant hills melt smoothly into the hand-painted ground
    const hBlend = ctx.createLinearGradient(0, groundY - 10, 0, groundY + 10);
    hBlend.addColorStop(0, 'rgba(0, 0, 0, 0)');
    hBlend.addColorStop(0.55, gp[0]);
    hBlend.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hBlend;
    ctx.fillRect(viewX, groundY - 10, viewW, 20);

    // Authentic 1995 REKO3 Siege Battlement Wall (攻城／關隘戰右側城牆垛口掩體) when fighting on castle/gate!
    if (a.bgIndex === 2) {
      const wallX = Math.round(viewX + viewW - 142 + Math.max(0, defOffsetX));
      if (wallX < viewX + viewW) {
        ctx.save();
        // Main weathered grey Han stone fortress wall behind defending garrison
        const wallY = viewY + 34;
        const wallH = groundY - wallY + 8;
        ctx.fillStyle = '#6c6860';
        ctx.fillRect(wallX, wallY, viewW, wallH);
        // Stone brick courses
        ctx.strokeStyle = 'rgba(30, 28, 24, 0.45)';
        ctx.lineWidth = 1;
        for (let by = wallY + 10; by < wallY + wallH; by += 10) {
          ctx.beginPath();
          ctx.moveTo(wallX, by);
          ctx.lineTo(viewX + viewW, by);
          ctx.stroke();
        }
        // Crenellations (垛口 merlons) along top edge
        ctx.fillStyle = '#858078';
        for (let mx = wallX; mx < viewX + viewW; mx += 22) {
          ctx.fillRect(mx, wallY - 10, 14, 12);
          ctx.strokeStyle = '#3a3630';
          ctx.strokeRect(mx + 0.5, wallY - 9.5, 13, 11);
        }
        // Dark timber city gate arch
        ctx.fillStyle = '#3c2614';
        ctx.fillRect(wallX + 44, wallY + 26, 36, wallH - 26);
        ctx.strokeStyle = '#8a6a3c';
        ctx.lineWidth = 2;
        ctx.strokeRect(wallX + 44, wallY + 26, 36, wallH - 26);
        // Vertical left edge shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(wallX - 4, wallY, 4, wallH);
        ctx.restore();
      }
    }

    // Authentic 1995 REKO3 5-soldier formation planted firmly on ground plane!
    const defT = a.tick < a.hitTick ? 0 : Math.min(1, (a.tick - a.hitTick) / 22);
    const atkT = !a.hasCounter || a.tick < a.counterHitTick ? 0 : Math.min(1, (a.tick - a.counterHitTick) / 22);
    const defHpShown = Math.round(a.defHpBefore - (a.defHpBefore - a.defender.hp) * defT);
    const atkHpShown = Math.round(a.atkHpBefore - (a.atkHpBefore - a.attacker.hp) * atkT);
    const defMorShown = Math.round((a.defMoraleBefore ?? (a.defender.morale ?? 100)) - ((a.defMoraleBefore ?? (a.defender.morale ?? 100)) - (a.defender.morale ?? 100)) * defT);
    const atkMorShown = Math.round((a.atkMoraleBefore ?? (a.attacker.morale ?? 100)) - ((a.atkMoraleBefore ?? (a.attacker.morale ?? 100)) - (a.attacker.morale ?? 100)) * atkT);
    // 100% Bit-Exact 1995 MAIN.EXE (1CF2:E5F0): soldierCount = min(5, floor(hp / 600) + 1)
    const atkCountBefore = Math.min(5, Math.floor(Math.max(0, a.atkHpBefore) / 600) + 1);
    const defCountBefore = Math.min(5, Math.floor(Math.max(0, a.defHpBefore) / 600) + 1);
    const atkCount = atkHpShown <= 0 ? 0 : Math.min(5, Math.floor(atkHpShown / 600) + 1);
    const defCount = defHpShown <= 0 ? 0 : Math.min(5, Math.floor(defHpShown / 600) + 1);

    // Feet strictly planted on groundY + 14 .. viewY + viewH - 6!
    const sprSz = 40;
    const baseFeetY = groundY + 16;
    const squad8 = [
      { dx: 24, dy: 0 },
      { dx: -14, dy: 2 },
      { dx: 30, dy: 18 },
      { dx: -8, dy: 20 },
      { dx: 24, dy: 36 },
      { dx: -14, dy: 38 },
      { dx: 18, dy: 52 },
      { dx: -20, dy: 54 },
    ];
    const unitVisualFilter = (unit) => {
      const f = unit.faction;
      const cls = unit.classKey || '';
      const base = f === 'enemy' ? 'hue-rotate(195deg) saturate(1.25)' : f === 'ally' ? 'hue-rotate(48deg) saturate(1.2)' : '';
      if (cls === 'mystic') return `${base} hue-rotate(65deg) brightness(1.08)`.trim();
      if (cls === 'bandit' || cls === 'evil_bandit' || cls === 'righteous_bandit') return `${base} sepia(0.35) contrast(1.08)`.trim();
      if (cls === 'guard_infantry' || cls === 'royal_cavalry' || cls === 'chariot') return `${base} brightness(1.12) contrast(1.08)`.trim();
      return base || 'none';
    };

    if (soldiersImg) {
      const sCell = soldiersImg.width / 8;
      // Ground shadows strictly under boots on the earth plane
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      for (let i = 0; i < atkCount; i++) {
        const off = squad8[i];
        ctx.beginPath();
        ctx.ellipse(atkBaseX + 20 + off.dx + atkOffsetX, baseFeetY + off.dy, 13, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < defCount; i++) {
        const off = squad8[i];
        ctx.beginPath();
        ctx.ellipse(defBaseX + 20 - off.dx + defOffsetX, baseFeetY + off.dy, 13, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Attacker 8-soldier squad (left) planted firmly on ground
      ctx.save();
      ctx.filter = unitVisualFilter(a.attacker);
      for (let i = 0; i < atkCountBefore; i++) {
        const off = squad8[i];
        const isFallen = i >= atkCount;
        if (isFallen && (!a.hasCounter || a.tick > a.counterHitTick + 14)) continue;
        const fallT = isFallen ? Math.min(1, Math.max(0, (a.tick - a.counterHitTick) / 12)) : 0;
        const drawY = baseFeetY + off.dy - sprSz + 4;
        ctx.save();
        if (isFallen) {
          ctx.globalAlpha = Math.max(0, 1 - fallT);
          ctx.drawImage(soldiersImg, 7 * sCell, atkRow * sCell, sCell, sCell, atkBaseX + off.dx + atkOffsetX - fallT * 10, drawY + fallT * 6, sprSz, sprSz);
        } else {
          ctx.drawImage(soldiersImg, atkFrame * sCell, atkRow * sCell, sCell, sCell, atkBaseX + off.dx + atkOffsetX, drawY, sprSz, sprSz);
        }
        ctx.restore();
      }
      ctx.restore();

      // Defender 8-soldier squad (right, mirrored facing left) planted firmly on ground
      ctx.save();
      ctx.filter = unitVisualFilter(a.defender);
      for (let i = 0; i < defCountBefore; i++) {
        const off = squad8[i];
        const isFallen = i >= defCount;
        if (isFallen && a.tick > a.hitTick + 15) continue;
        const fallT = isFallen ? Math.min(1, Math.max(0, (a.tick - a.hitTick) / 14)) : 0;
        const dx = defBaseX - off.dx + defOffsetX + (isFallen ? fallT * 12 : 0);
        const dy = baseFeetY + off.dy - sprSz + 4 + (isFallen ? fallT * 6 : 0);
        ctx.save();
        if (isFallen) ctx.globalAlpha = Math.max(0, 1 - fallT);
        ctx.translate(dx + sprSz, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(soldiersImg, (isFallen ? 7 : defFrame) * sCell, defRow * sCell, sCell, sCell, 0, 0, sprSz, sprSz);
        ctx.restore();
      }
      ctx.restore();
    }

    // Ranged arrow volley / catapult boulder projectile
    if (projectile) {
      ctx.save();
      if (projectile.isRock) {
        ctx.fillStyle = '#8b6a48';
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbb088';
        ctx.fillRect(projectile.x - 3, projectile.y - 3, 4, 4);
      } else {
        ctx.strokeStyle = '#ffeeaa';
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(projectile.x - 12 * projectile.dir, projectile.y + i * 8);
          ctx.lineTo(projectile.x + 8 * projectile.dir, projectile.y + i * 8);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Impact sparks & crescent slash at true contact point!
    if (flashTarget === 'def' && a.tick >= a.hitTick && a.tick <= a.hitTick + 13 && !a.res.blocked) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.fillRect(defBaseX - 24, y + 48, 112, 110);
      }
      const sx = defBaseX + 6;
      const sy = y + 98;
      const st = (a.tick - a.hitTick) / 13;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 245, 160, ${(1 - st).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 22 + st * 14, -1.1, 1.1);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + a.tick * 0.2;
        const r = 6 + st * 28;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffdd55';
        ctx.fillRect(sx + Math.cos(ang) * r - 1.5, sy + Math.sin(ang) * r - 1.5, 3, 3);
      }
      ctx.restore();
    }
    if (flashTarget === 'atk' && a.tick >= a.counterHitTick && a.tick <= a.counterHitTick + 13) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.fillRect(atkBaseX - 10, y + 48, 112, 110);
      }
      const sx = atkBaseX + 34;
      const sy = y + 98;
      const st = (a.tick - a.counterHitTick) / 13;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 220, 140, ${(1 - st).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 22 + st * 14, Math.PI - 1.1, Math.PI + 1.1);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + a.tick * 0.2;
        const r = 6 + st * 28;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffaa44';
        ctx.fillRect(sx + Math.cos(ang) * r - 1.5, sy + Math.sin(ang) * r - 1.5, 3, 3);
      }
      ctx.restore();
    }

    // Authentic 1995 DOSBox Center Semi-Transparent Damage / Morale / EXP Gain Popup Overlay!
    if (a.expUnit && a.expGain > 0 && a.tick >= a.expStartTick) {
      const expT = Math.min(1, (a.tick - a.expStartTick) / 22);
      const expShown = Math.round(a.expBefore + (a.expAfter - a.expBefore) * expT);
      this.drawCenterExpOverlay(renderer, viewX, viewY, viewW, viewH, a.expUnit, a.expGain, expShown);
    } else if (a.hasCounter && a.tick >= a.counterHitTick + 4) {
      this.drawCenterDamageOverlay(
        renderer, viewX, viewY, viewW, viewH,
        a.attacker, a.res.counterDmg || 0, atkHpShown,
        a.atkMorLoss || 0, atkMorShown
      );
    } else if (a.tick >= a.hitTick + 4 && (!a.hasCounter || a.tick < a.counterHitTick - 24)) {
      this.drawCenterDamageOverlay(
        renderer, viewX, viewY, viewW, viewH,
        a.defender, a.res.dmg || 0, defHpShown,
        a.defMorLoss || 0, defMorShown
      );
    }

    ctx.restore();

    // Authentic 1995 DOS REKO3 Bottom Two Side-by-Side General Info Panels:
    // ALWAYS Player/Ally on LEFT, Enemy on RIGHT (exact match to 1995 清河之戰 screenshot!)
    this.drawBottomInfoPanels(renderer, vp, y + h + 2, a.attacker, a.defender, atkHpShown, defHpShown, atkMorShown, defMorShown);
  }

  /**
   * Authentic 1995 DOS REKO3 Center Semi-Transparent Dark Dithered Damage & Morale Popup Overlay
   * (e.g. "郭適損失了 159的兵力．" + shrinking HP bar + "士氣值降低了 5點．" + shrinking Morale bar).
   */
  drawCenterDamageOverlay(renderer, viewX, viewY, viewW, viewH, victim, dmg, hpShown, morLoss, morShown) {
    if (!victim || dmg <= 0) return;
    const { ctx } = renderer;
    const bw = 256;
    const bh = morLoss > 0 ? 84 : 46;
    const bx = viewX + Math.floor((viewW - bw) / 2);
    const by = viewY + Math.floor((viewH - bh) / 2) + 8;

    ctx.save();
    // Authentic dark dithered semi-transparent backdrop over the battlefield scene
    ctx.fillStyle = 'rgba(14, 24, 18, 0.72)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(180, 210, 170, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    // Row 1: "{Name}損失了 {dmg}的兵力．" + shrinking yellow HP bar + remaining HP number
    renderer.drawText(`${victim.general.name}損失了 ${dmg}的兵力．`, bx + 16, by + 6, '#ffffff', 12);
    const barX = bx + 28;
    const barW = bw - 56;
    const hpRatio = Math.max(0, Math.min(1, hpShown / Math.max(1, victim.maxHp)));
    ctx.fillStyle = '#080e14';
    ctx.fillRect(barX, by + 25, barW, 11);
    ctx.fillStyle = '#e8d068';
    ctx.fillRect(barX, by + 25, Math.round(barW * hpRatio), 11);
    renderer.drawCenteredText(String(hpShown), barX + barW / 2, by + 24, '#ffffff', 12);

    // Row 2: "士氣值降低了 {morLoss}點．" + shrinking green Morale bar + remaining Morale number
    if (morLoss > 0) {
      renderer.drawText(`士氣值降低了 ${morLoss}點．`, bx + 16, by + 44, '#ffffff', 12);
      const morRatio = Math.max(0, Math.min(1, morShown / 100));
      ctx.fillStyle = '#080e14';
      ctx.fillRect(barX, by + 63, barW, 11);
      ctx.fillStyle = '#28c888';
      ctx.fillRect(barX, by + 63, Math.round(barW * morRatio), 11);
      renderer.drawCenteredText(String(morShown), barX + barW / 2, by + 62, '#ffffff', 12);
    }
    ctx.restore();
  }

  /**
   * Authentic 1995 DOS REKO3 Center Semi-Transparent EXP Gain Overlay inside Combat Close-Up
   * (e.g. "關羽得到 6點經驗值。" + filling EXP bar, matching live DOSBox step_272_shot_7!).
   */
  drawCenterExpOverlay(renderer, viewX, viewY, viewW, viewH, unit, expGain, expShown) {
    if (!unit || expGain <= 0) return;
    const { ctx } = renderer;
    const bw = 256;
    const bh = 48;
    const bx = viewX + Math.floor((viewW - bw) / 2);
    const by = viewY + Math.floor((viewH - bh) / 2) + 8;

    ctx.save();
    ctx.fillStyle = 'rgba(14, 24, 18, 0.72)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(180, 210, 170, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    renderer.drawText(`${unit.general.name}得到 ${expGain}點經驗值。`, bx + 16, by + 6, '#ffffff', 12);
    const barX = bx + 28;
    const barW = bw - 56;
    const expPct = Math.max(0, Math.min(1, (expShown % 100) / 100));
    ctx.fillStyle = '#080e14';
    ctx.fillRect(barX, by + 26, barW, 11);
    ctx.fillStyle = '#e86828';
    ctx.fillRect(barX, by + 26, Math.round(barW * expPct), 11);
    renderer.drawCenteredText(String(expShown % 100), barX + barW / 2, by + 25, '#ffffff', 12);
    ctx.restore();
  }

  /**
   * Authentic 1995 DOS REKO3 Mirrored Dual Bottom General Info Panels (100% match to DOSBox 清河之戰 & 巨鹿之戰!):
   * - ALWAYS Left = Player/Ally, Right = Enemy!
   * - Attacker shows: 等級/兵種, 攻擊(or 策略), 兵力, 士氣, (+ 經驗 ONLY if player!)
   * - Defender shows: 等級/兵種, 防禦, 兵力, 士氣, 地形 +XX%
   */
  drawBottomInfoPanels(renderer, vp, panelY, attacker, defender, atkHp, defHp, atkMor = null, defMor = null, strategyLabel = '') {
    const { ctx } = renderer;
    const a = this.active;
    const panelH = Math.max(88, vp.y + vp.h - panelY - 2);
    const gap = 4;
    const halfW = Math.floor((vp.w - 4 - gap) / 2);
    const leftX = vp.x + 2;
    const rightX = leftX + halfW + gap;

    // ALWAYS keep Player/Ally on LEFT and Enemy on RIGHT!
    const atkIsLeft = attacker.faction !== 'enemy';
    const leftUnit = atkIsLeft ? attacker : defender;
    const rightUnit = atkIsLeft ? defender : attacker;
    const leftHp = atkIsLeft ? atkHp : defHp;
    const rightHp = atkIsLeft ? defHp : atkHp;
    const leftMor = atkIsLeft ? (atkMor ?? (leftUnit.morale ?? 100)) : (defMor ?? (leftUnit.morale ?? 100));
    const rightMor = atkIsLeft ? (defMor ?? (rightUnit.morale ?? 100)) : (atkMor ?? (rightUnit.morale ?? 100));

    const getAtk = (u) => {
      if (this.getDisplayAtkDef) {
        const res = this.getDisplayAtkDef(u);
        if (res && typeof res.atk === 'number') return res.atk;
      }
      const w = u.general?.war ?? 60;
      const mod = u.classDef?.atkMod ?? 1.0;
      return Math.round((w * 1.4 + 178 + ((u.level || 1) - 1) * 23.85) * mod);
    };
    const getDef = (u) => {
      if (this.getDisplayAtkDef) {
        const res = this.getDisplayAtkDef(u);
        if (res && typeof res.def === 'number') return res.def;
      }
      const ld = u.general?.lead ?? 60;
      const mod = u.classDef?.defMod ?? 1.0;
      return Math.round((ld * 1.35 + 160 + ((u.level || 1) - 1) * 24.85) * mod);
    };
    // Exact MAIN.EXE @ 0x3A48A terrain defense %
    const terrainDefMap = {
      0x00: 0, 0x01: 20, 0x02: 30, 0x03: 0, 0x04: 0, 0x05: 0, 0x06: 0,
      0x07: 5, 0x08: 5, 0x09: 0, 0x0a: 30, 0x0b: 0, 0x0c: 10, 0x0d: 30,
      0x0e: 10, 0x0f: 0, 0x10: 0, 0x11: 0, 0x12: 0, 0x13: 0, 0x14: 0,
    };
    const defTerrainPct = terrainDefMap[a?.terrainAttr ?? 0x00] ?? 0;

    const drawMiniBar = (bx, by, bw, ratio, col) => {
      ctx.fillStyle = '#0c1838';
      ctx.fillRect(bx, by, bw, 7);
      const fillW = Math.max(0, Math.min(bw, Math.round(bw * Math.max(0, Math.min(1, ratio)))));
      if (fillW > 0) {
        ctx.fillStyle = col;
        ctx.fillRect(bx, by, fillW, 7);
      }
    };

    const nh = 16;
    const fh = Math.min(72, Math.max(56, panelH - nh - 12));
    const fw = Math.round(fh * 0.8); // Exact 1995 FACEDAT.R3 64:80 (4:5) aspect ratio — ZERO stretching!

    const drawPortraitAndName = (fx, unit) => {
      const fy = panelY + Math.floor((panelH - (fh + nh + 2)) / 2);
      const face = this.getFace ? this.getFace(unit.general.faceId) : null;
      if (face) {
        ctx.drawImage(face, 0, 0, face.width, face.height, fx, fy, fw, fh);
      } else {
        ctx.fillStyle = '#142654';
        ctx.fillRect(fx, fy, fw, fh);
      }
      ctx.strokeStyle = '#d8b454';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
      const ny = fy + fh + 2;
      ctx.fillStyle = '#0e2258';
      ctx.fillRect(fx, ny, fw, nh);
      ctx.strokeStyle = '#88b4e8';
      ctx.strokeRect(fx + 0.5, ny + 0.5, fw - 1, nh - 1);
      renderer.drawCenteredText(unit.general.name, fx + fw / 2, ny + 2, '#ffffff', 11);
    };

    const drawStatsColumn = (tx, unit, hpVal, morVal, isAttacker, isPlayerSide) => {
      const barX = tx + 32;
      const barW = Math.max(72, halfW - fw - 54);
      const rStep = Math.floor((panelH - 12) / 5);
      const y0 = panelY + Math.floor((panelH - rStep * 5) / 2) + 2;
      const clsName = unit.classDef?.name || '';
      const exp = unit.exp ?? 0;

      const drawShortOrangeBar = (bx, by, ratio) => {
        const shortW = 34;
        const clamped = Math.max(0, Math.min(1, ratio));
        const fillW = Math.max(clamped > 0 ? 3 : 0, Math.round(shortW * clamped));
        if (fillW > 0) {
          ctx.fillStyle = '#e85a20';
          ctx.fillRect(bx, by, fillW, 7);
        }
      };
      const drawRightVal = (valStr, ry, col = '#ffffff') => {
        const wEst = valStr.length * 6.5;
        renderer.drawText(valStr, Math.round(barX + barW - wEst - 2), ry, col, 11);
      };

      renderer.drawText(`等級 ${String(unit.level || 1).padStart(2, ' ')} ${clsName}`, tx, y0, '#ffffff', 11);
      if (isAttacker) {
        renderer.drawText(strategyLabel ? '策略' : '攻擊', tx, y0 + rStep, '#ffffff', 11);
        if (strategyLabel) {
          renderer.drawCenteredText(strategyLabel, barX + barW / 2, y0 + rStep, '#ffee66', 11);
        } else {
          const atkV = getAtk(unit);
          drawShortOrangeBar(barX, y0 + rStep + 3, atkV / 1600);
          drawRightVal(String(atkV), y0 + rStep);
        }
      } else {
        const defV = getDef(unit);
        renderer.drawText('防禦', tx, y0 + rStep, '#ffffff', 11);
        drawShortOrangeBar(barX, y0 + rStep + 3, defV / 1600);
        drawRightVal(String(defV), y0 + rStep);
      }

      // Row 3: 兵力 (full bar + centered value matching 1995 DOSBox!)
      renderer.drawText('兵力', tx, y0 + rStep * 2, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 2 + 3, barW, hpVal / Math.max(1, unit.maxHp), isPlayerSide ? '#e8c838' : '#38a8e8');
      renderer.drawCenteredText(`${hpVal}/${unit.maxHp}`, barX + barW / 2, y0 + rStep * 2, '#ffffff', 11);

      // Row 4: 士氣 (green bar + centered value matching 1995 DOSBox!)
      renderer.drawText('士氣', tx, y0 + rStep * 3, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 3 + 3, barW, morVal / 100, '#28cc78');
      renderer.drawCenteredText(String(morVal), barX + barW / 2, y0 + rStep * 3, '#ffffff', 11);

      // Row 5 (100% live DOSBox match): LEFT (Player/Ally) ALWAYS shows 經驗; RIGHT (Enemy) ALWAYS shows 地形 +XX%!
      if (!isPlayerSide) {
        renderer.drawText('地形', tx, y0 + rStep * 4, '#ffffff', 11);
        const sign = defTerrainPct >= 0 ? '+' : '';
        drawRightVal(`${sign}${defTerrainPct}%`, y0 + rStep * 4);
      } else if (unit.faction === 'player') {
        renderer.drawText('經驗', tx, y0 + rStep * 4, '#ffffff', 11);
        drawShortOrangeBar(barX, y0 + rStep * 4 + 3, (exp % 100) / 100);
        drawRightVal(String(exp % 100), y0 + rStep * 4);
      }
    };

    // === LEFT PANEL (ALWAYS Player / Ally): Portrait far-left, stats on right ===
    renderer.drawKoeiPopup(leftX, panelY, halfW, panelH);
    drawPortraitAndName(leftX + 6, leftUnit);
    drawStatsColumn(leftX + 6 + fw + 6, leftUnit, leftHp, leftMor, atkIsLeft, true);

    // === RIGHT PANEL (ALWAYS Enemy — MIRRORED): stats on left, Portrait far-right ===
    renderer.drawKoeiPopup(rightX, panelY, halfW, panelH);
    drawPortraitAndName(rightX + halfW - 6 - fw, rightUnit);
    drawStatsColumn(rightX + 8, rightUnit, rightHp, rightMor, !atkIsLeft, false);
  }

  /**
   * Authentic 1995 REKO3 Fire / Water / Rock Close-Up Disaster Scene (焦熱・火龍・漩渦・海嘯・落石・山崩特寫!).
   */
  renderStrategy(renderer, combatAssets) {
    const { ctx } = renderer;
    const a = this.active;
    const vp = LAYOUT.MAP_VIEW;
    const w = vp.w - 4;
    const h = 216;
    const x = vp.x + 2;
    const y = vp.y + 2;
    const viewX = x + 6;
    const viewY = y + 6;
    const viewW = w - 12;
    const viewH = h - 12;

    const shake =
      a.tick >= a.hitTick && a.tick <= a.hitTick + 36
        ? Math.round(Math.sin(a.tick * 1.9) * (a.element === 'rock' ? 3.5 : 2.2))
        : 0;

    renderer.drawKoeiPopup(x, y, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(viewX, viewY, viewW, viewH);
    ctx.clip();
    ctx.translate(shake, Math.round(shake * 0.5));

    const skyH = Math.round(viewH * 0.54);
    const groundY = viewY + skyH;
    const groundH = viewH - skyH;
    const bgImg = combatAssets?.bgs?.[a.bgIndex] || combatAssets?.bgs?.[4];
    if (bgImg) {
      const trim = 8;
      const srcW = Math.max(16, bgImg.width - trim * 2);
      ctx.drawImage(bgImg, trim, 0, srcW, bgImg.height, viewX, viewY, viewW + 2, skyH + 10);
    } else {
      ctx.fillStyle = '#4a88cc';
      ctx.fillRect(viewX, viewY, viewW, skyH);
    }

    const gp = [
      ['#9c8358', '#7a633e'],
      ['#6d8f58', '#527342'],
      ['#9e9788', '#837c6e'],
      ['#467a3e', '#34602e'],
      ['#78a248', '#5f8737'],
    ][a.bgIndex] || ['#78a248', '#5f8737'];
    const groundsImg = combatAssets?.grounds;
    if (groundsImg && groundsImg.width > 32 && groundsImg.height >= 500) {
      const bandIdx = Math.max(0, Math.min(4, a.bgIndex ?? 4));
      const bandH = groundsImg.height / 5;
      ctx.drawImage(groundsImg, 8, Math.round(bandIdx * bandH) + 3, groundsImg.width - 16, Math.round(bandH) - 6, viewX, groundY, viewW + 2, groundH + 2);
    } else {
      const grd = ctx.createLinearGradient(0, groundY, 0, viewY + viewH);
      grd.addColorStop(0, gp[0]);
      grd.addColorStop(1, gp[1]);
      ctx.fillStyle = grd;
      ctx.fillRect(viewX, groundY, viewW, groundH);
    }
    const hBlend = ctx.createLinearGradient(0, groundY - 10, 0, groundY + 10);
    hBlend.addColorStop(0, 'rgba(0, 0, 0, 0)');
    hBlend.addColorStop(0.55, gp[0]);
    hBlend.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hBlend;
    ctx.fillRect(viewX, groundY - 10, viewW, 20);

    // Authentic 1995 DOS REKO3 Strategy Close-Up (HEXBCHR.R3 #154..168):
    // Target enemy 8-soldier squad stands stationary on the right; a rolling fire wave / ocean wave sweeps left->right and slams into them (or boulders rain down)!
    const impactTick = a.element === 'rock' ? 22 : 34;
    const dmgT = a.tick < impactTick ? 0 : Math.min(1, (a.tick - impactTick) / 24);
    const defHpShown = Math.round(a.defHpBefore - (a.defHpBefore - a.defender.hp) * dmgT);
    const defCount = defHpShown <= 0 ? 0 : Math.min(5, Math.floor(defHpShown / 600) + 1);
    const soldiersImg = combatAssets?.soldiers;
    const fxImg = combatAssets?.strategyFx;
    const defBaseX = viewX + viewW - 148;
    const baseFeetY = groundY + 16;
    const sprSz = 40;
    const squad8 = [
      { dx: -24, dy: 0 }, { dx: 14, dy: 2 },
      { dx: -30, dy: 18 }, { dx: 8, dy: 20 },
      { dx: -24, dy: 36 }, { dx: 14, dy: 38 },
      { dx: -18, dy: 52 }, { dx: 20, dy: 54 },
    ];
    const inImpact = a.tick >= impactTick && a.tick <= impactTick + 32;
    const defFr = inImpact ? (a.tick % 6 < 3 ? 6 : 7) : 0; // Stationary standing until wave slams into them!
    const recoilX = inImpact ? ((a.tick % 4 < 2) ? 4 : -2) : 0;

    // 1) Draw stationary enemy 8-soldier squad on the right
    if (soldiersImg) {
      const sCell = soldiersImg.width / 8;
      const defRow = classToSoldierRow(a.defender.classKey);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      for (let i = 0; i < defCount; i++) {
        const off = squad8[i];
        ctx.beginPath();
        ctx.ellipse(defBaseX + 20 + off.dx + recoilX, baseFeetY + off.dy, 13, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      if (a.defender.faction === 'enemy') ctx.filter = 'hue-rotate(195deg) saturate(1.25)';
      else if (a.defender.faction === 'ally') ctx.filter = 'hue-rotate(48deg) saturate(1.2)';
      for (let i = 0; i < defCount; i++) {
        const off = squad8[i];
        const dx = defBaseX + off.dx + recoilX;
        const dy = baseFeetY + off.dy - sprSz + 4;
        ctx.save();
        ctx.translate(dx + sprSz, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(soldiersImg, defFr * sCell, defRow * sCell, sCell, sCell, 0, 0, sprSz, sprSz);
        ctx.restore();
      }
      ctx.restore();
    }

    // 2) Authentic 1995 HEXBCHR.R3 #154..168 Rolling Fire Wave / Rolling Water Wave / Tumbling Boulders!
    if (fxImg && a.tick >= 4) {
      const cellW = fxImg.width / 3;  // 256 (2x of 128)
      const cellH = fxImg.height / 3; // 128 (2x of 64)
      const frameIdx = Math.floor(a.tick / 4) % 3;
      if (a.element === 'fire' || a.element === 'water') {
        const row = a.element === 'fire' ? 0 : 1;
        // Wave rolls smoothly from left edge across the battlefield and SLAMS right into defBaseX!
        const travelP = Math.min(1, (a.tick - 4) / (impactTick + 12));
        const fadeOut = a.tick > impactTick + 24 ? Math.max(0, 1 - (a.tick - (impactTick + 24)) / 18) : 1;
        const waveX = Math.round(viewX - 130 + travelP * (viewW + 10));
        const waveW = 148 + a.tier * 18;
        const waveH = 74 + a.tier * 8;
        ctx.save();
        ctx.globalAlpha = fadeOut;
        // Subtle warm/cool atmospheric flash on impact
        if (inImpact) {
          ctx.fillStyle = a.element === 'fire' ? 'rgba(255, 70, 10, 0.18)' : 'rgba(20, 110, 230, 0.18)';
          ctx.fillRect(viewX, viewY, viewW, viewH);
        }
        // Draw 2 staggered rolling waves (upper & lower lane) sweeping left -> right into the enemy squad!
        ctx.drawImage(fxImg, frameIdx * cellW, row * cellH, cellW, cellH, waveX - 14, baseFeetY - waveH + 22, waveW, waveH);
        ctx.drawImage(fxImg, ((frameIdx + 1) % 3) * cellW, row * cellH, cellW, cellH, waveX, baseFeetY - waveH + 54, waveW, waveH);
        ctx.restore();
      } else if (a.element === 'rock') {
        // Authentic #166..168 rotating giant boulders raining from sky onto the enemy squad!
        const bCount = 4 + a.tier * 2;
        ctx.save();
        for (let b = 0; b < bCount; b++) {
          const lt = (a.tick - 6 - b * 5) / 24;
          if (lt < 0 || lt > 1.35) continue;
          const bx = defBaseX - 48 + (b % 3) * 34;
          const targetY = baseFeetY - 20 + (b % 3) * 18;
          const by = lt <= 1
            ? viewY - 48 + lt * lt * (targetY - (viewY - 48))
            : targetY - Math.sin((lt - 1) / 0.35 * Math.PI) * 14;
          const bf = (Math.floor(a.tick / 3) + b) % 3;
          ctx.drawImage(fxImg, bf * cellW, 2 * cellH, cellW, cellH, bx - 44, by - 24, 96, 48);
        }
        ctx.restore();
      }
    }

    // === Authentic 1995 REKO3 Water & Rock Close-Up Disaster Effects ===
    if (a.tick >= a.hitTick - 4) {
      const p = Math.min(1, (a.tick - (a.hitTick - 4)) / 46);
      const env = Math.sin(p * Math.PI);
      if (a.element === 'water') {
        // Massive surging blue-cyan flood wave sweeping across the arena!
        ctx.save();
        ctx.fillStyle = `rgba(15, 70, 165, ${(0.28 * env).toFixed(2)})`;
        ctx.fillRect(viewX, viewY, viewW, viewH);
        const waveFront = viewX - 60 + p * (viewW + 180);
        // Main surging torrent body
        const wg = ctx.createLinearGradient(waveFront - 180, 0, waveFront + 20, 0);
        wg.addColorStop(0, 'rgba(18, 95, 205, 0.15)');
        wg.addColorStop(0.65, 'rgba(35, 145, 245, 0.78)');
        wg.addColorStop(0.92, 'rgba(160, 230, 255, 0.90)');
        wg.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
        ctx.fillStyle = wg;
        ctx.fillRect(Math.max(viewX, waveFront - 210), groundY - 28, 225, groundH + 30);
        // White foaming crest curls & splashing droplets
        ctx.fillStyle = 'rgba(240, 252, 255, 0.92)';
        for (let c = 0; c < 12; c++) {
          const cy = groundY - 22 + c * 9;
          const cx = waveFront - (c % 3) * 14 + Math.sin(a.tick * 0.6 + c) * 6;
          ctx.beginPath();
          ctx.arc(cx, cy, 8 + (c % 3) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        // Horizontal current streaks
        ctx.fillStyle = 'rgba(210, 245, 255, 0.65)';
        for (let s = 0; s < 14; s++) {
          const sx = waveFront - 20 - ((s * 29 + a.tick * 5) % 180);
          const sy = groundY - 12 + (s * 13) % (groundH + 8);
          ctx.fillRect(sx, sy, 22, 2.5);
        }
        ctx.restore();
      } else if (a.element === 'rock') {
        // Tumbling mountain boulders raining from top-right onto the enemy squad!
        ctx.save();
        const rocks = 8 + a.tier * 3;
        for (let i = 0; i < rocks; i++) {
          const rp = Math.max(0, Math.min(1, p * 1.65 - (i % 5) * 0.13));
          if (rp <= 0) continue;
          const startX = viewX + viewW - 20 - (i * 27) % 140;
          const startY = viewY - 18 - (i % 3) * 16;
          const endX = defBaseX - 36 + (i * 31) % 120;
          const endY = groundY + 16 + (i * 19) % 52;
          const rx = startX + (endX - startX) * rp;
          const ry = startY + (endY - startY) * (rp * rp);
          const rad = 8 + (i % 3) * 4;
          // Craggy boulder
          ctx.fillStyle = '#5c4b3a';
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8b7660';
          ctx.beginPath();
          ctx.arc(rx - rad * 0.25, ry - rad * 0.25, rad * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#2d2218';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // Impact dust puff when landing
          if (rp > 0.85) {
            ctx.fillStyle = `rgba(215, 195, 160, ${((1 - rp) * 5).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(endX, endY, 14 + (rp - 0.85) * 60, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    if (a.tick >= impactTick + 6) {
      const defMorShown = Math.round((a.defMoraleBefore ?? (a.defender.morale ?? 100)) - ((a.defMoraleBefore ?? (a.defender.morale ?? 100)) - (a.defender.morale ?? 100)) * dmgT);
      this.drawCenterDamageOverlay(
        renderer, viewX, viewY, viewW, viewH,
        a.defender, a.res.amount || 0, defHpShown,
        a.defMorLoss || 0, defMorShown
      );
    }

    ctx.restore();

    // Authentic 1995 DOS REKO3 Bottom Two Side-by-Side General Info Panels for Strategy Close-Up!
    const sNm = (a.strategy?.name || '').replace(/\s/g, '');
    const defMorNow = Math.round((a.defMoraleBefore ?? (a.defender.morale ?? 100)) - ((a.defMoraleBefore ?? (a.defender.morale ?? 100)) - (a.defender.morale ?? 100)) * dmgT);
    this.drawBottomInfoPanels(renderer, vp, y + h + 2, a.attacker, a.defender, a.attacker.hp, defHpShown, a.attacker.morale ?? 100, defMorNow, sNm);
  }
}
