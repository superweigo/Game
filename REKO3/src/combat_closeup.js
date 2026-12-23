import { LAYOUT, UI_COLORS } from './constants.js';

function classToSoldierRow(classKey) {
  if (!classKey) return 0;
  // Authentic 1995 SOLDIER.R3 5-row table: 0=短兵, 1=長兵, 2=戰車, 3=弓兵, 4=騎兵
  if (classKey.includes('cavalry')) return 4;
  if (classKey === 'archer' || classKey === 'crossbow' || classKey === 'catapult') return 3;
  if (classKey === 'chariot') return 2;
  if (classKey === 'guard_infantry' || classKey === 'heavy_infantry') return 1;
  return 0;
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
      hitTick: atkRanged ? 40 : 45,
      counterHitTick: atkRanged ? 84 : 86,
      maxTicks: hasCounter ? (atkRanged ? 104 : 106) : (atkRanged ? 62 : 68),
      slashPlayed: false,
      counterPlayed: false,
      defHpBefore: Math.min(defender.maxHp, defender.hp + res.dmg),
      atkHpBefore: Math.min(attacker.maxHp, attacker.hp + (res.counterDmg || 0)),
    };
  }

  /**
   * Authentic 1995 REKO3 Offensive Elemental Strategy Close-Up Animation (火計 / 水計 / 落石近景戰鬥動畫!).
   */
  startStrategy(caster, target, strategy, res, onDone, terrainAttr = 0x0a) {
    const el = strategy?.element || 'fire';
    const tier = (strategy?.mpCost || 0) >= 16 ? 3 : (strategy?.mpCost || 0) >= 8 ? 2 : 1;
    const defBefore = Math.min(target.maxHp, target.hp + (res.amount || 0));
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
      hitTick: 18,
      maxTicks: 76,
      sfxPlayed: false,
      defHpBefore: defBefore,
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
      // === Authentic 1995 REKO3 Ranged Camera: Fire on left -> Pan right following volley -> Impact on right! ===
      if (a.tick < 16) {
        // Left squad alone on screen, drawing bows / loading catapult
        scrollPx = 0;
        atkFrame = a.tick < 8 ? 0 : 4;
        atkOffsetX = 12;
        defOffsetX = 360; // off-screen right
      } else if (a.tick < 40) {
        // Volley flies across sky while camera pans right from attacker to defender!
        const panT = (a.tick - 16) / 24;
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
      } else if (a.tick < 60) {
        // Camera rests on enemy squad as arrows/boulders rain down!
        scrollPx = 360;
        atkOffsetX = -360; // off-screen left
        defOffsetX = 0;
        if (a.tick >= 40 && a.tick <= 54) {
          defFrame = a.tick < 46 ? 6 : 7;
          defOffsetX = a.res.blocked ? 3 : 10;
          flashTarget = 'def';
        }
      } else if (a.hasCounter && a.tick < 84) {
        // Ranged counter: enemy fires -> camera pans back left to player squad!
        const panBackT = Math.max(0, (a.tick - 66) / 18);
        scrollPx = Math.round((1 - panBackT) * 360);
        defFrame = a.tick < 66 ? 4 : 5;
        defOffsetX = 360 - scrollPx;
        atkOffsetX = 12 - scrollPx;
        if (a.tick >= 66) {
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
        if (a.tick >= 84 && a.tick <= 98) {
          atkFrame = a.tick < 90 ? 6 : 7;
          atkOffsetX = 2;
          flashTarget = 'atk';
        }
      }
    } else {
      // === Authentic 1995 REKO3 Melee: Scroll march-in -> Charge -> Slash -> Full Retreat -> Counter Charge! ===
      const marchP = Math.min(1, a.tick / 30);
      scrollPx = Math.round(marchP * 280);
      defOffsetX = Math.round((1 - marchP) * 260);

      if (a.tick < 30) {
        atkFrame = Math.floor(a.tick / 4) % 4;
        atkOffsetX = Math.round(marchP * 14);
      } else if (a.tick < 44) {
        const ct = (a.tick - 30) / 14;
        atkFrame = Math.floor(a.tick / 3) % 4;
        atkOffsetX = Math.round(14 + ct * 170);
        defOffsetX = 0;
      } else if (a.tick < 58) {
        atkFrame = a.tick < 49 ? 4 : 5;
        atkOffsetX = 184;
        defOffsetX = 0;
        if (a.tick >= 45) {
          defFrame = a.tick < 51 ? 6 : 7;
          defOffsetX = a.res.blocked ? 3 : 10;
          flashTarget = 'def';
        }
      } else if (a.tick < 70) {
        // Attacker cleanly retreats back to original formation before counter!
        const rt = (a.tick - 58) / 12;
        atkFrame = Math.floor(a.tick / 3) % 4;
        atkOffsetX = Math.round(184 * (1 - rt) + 14 * rt);
        defOffsetX = 0;
      } else if (a.hasCounter && a.tick < 85) {
        const ct = (a.tick - 70) / 15;
        atkOffsetX = 14;
        defFrame = Math.floor((a.tick - 70) / 3) % 4;
        defOffsetX = defRanged ? 0 : -Math.round(ct * 170);
      } else if (a.hasCounter && a.tick < 100) {
        atkOffsetX = 14;
        defFrame = a.tick < 90 ? 4 : 5;
        defOffsetX = defRanged ? 0 : -170;
        if (a.tick >= 86) {
          atkFrame = a.tick < 92 ? 6 : 7;
          atkOffsetX = 4;
          flashTarget = 'atk';
        }
      } else {
        atkOffsetX = 14;
        defOffsetX = a.hasCounter && !defRanged ? -170 : 0;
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

    // Authentic 1995 REKO3 8-soldier formation (2 columns x 4 rows) planted firmly on ground plane!
    const defT = a.tick < a.hitTick ? 0 : Math.min(1, (a.tick - a.hitTick) / 10);
    const atkT = !a.hasCounter || a.tick < a.counterHitTick ? 0 : Math.min(1, (a.tick - a.counterHitTick) / 10);
    const defHpShown = Math.round(a.defHpBefore - (a.defHpBefore - a.defender.hp) * defT);
    const atkHpShown = Math.round(a.atkHpBefore - (a.atkHpBefore - a.attacker.hp) * atkT);
    const atkCountBefore = Math.max(1, Math.min(8, Math.ceil((a.atkHpBefore / Math.max(1, a.attacker.maxHp)) * 8)));
    const defCountBefore = Math.max(1, Math.min(8, Math.ceil((a.defHpBefore / Math.max(1, a.defender.maxHp)) * 8)));
    const atkCount = atkHpShown <= 0 ? 0 : Math.max(1, Math.min(8, Math.ceil((atkHpShown / Math.max(1, a.attacker.maxHp)) * 8)));
    const defCount = defHpShown <= 0 ? 0 : Math.max(1, Math.min(8, Math.ceil((defHpShown / Math.max(1, a.defender.maxHp)) * 8)));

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

    ctx.restore();

    // Authentic 1995 DOS REKO3 Bottom Two Side-by-Side General Info Panels (左下我方／右下敵方武將資訊欄!)
    this.drawBottomInfoPanels(renderer, vp, y + h + 2, a.attacker, a.defender, atkHpShown, defHpShown);
  }

  /**
   * Authentic 1995 DOS REKO3 Mirrored Dual Bottom General Info Panels (100% match to DOSBox Screenshot #2!):
   * - Left (Attacker): Portrait+NameBox on far-left | 5 rows: 等級/兵種, 攻擊(紅條), 兵力(黃條), 士氣(綠條), 經驗(橘條)
   * - Right (Defender, MIRRORED): 5 rows: 等級/兵種, 防禦(紅條), 兵力(藍條), 士氣(綠條), 地形 +XX% | Portrait+NameBox on far-right
   */
  drawBottomInfoPanels(renderer, vp, panelY, leftUnit, rightUnit, leftHp, rightHp, strategyLabel = '') {
    const { ctx } = renderer;
    const a = this.active;
    const panelH = Math.max(88, vp.y + vp.h - panelY - 2);
    const gap = 4;
    const halfW = Math.floor((vp.w - 4 - gap) / 2);
    const leftX = vp.x + 2;
    const rightX = leftX + halfW + gap;

    const estAtk = (u) => {
      const w = u.general?.war ?? 60;
      const mod = u.classDef?.atkMod ?? 1.0;
      return Math.round((w * 2.5 + 88 + ((u.level || 1) - 1) * 32.1428) * mod);
    };
    const estDef = (u) => {
      const ld = u.general?.lead ?? 60;
      const mod = u.classDef?.defMod ?? 1.0;
      return Math.round((ld * 2.4 + 61 + ((u.level || 1) - 1) * 35.062) * mod);
    };
    const terrainDefMap = {
      0x00: 0, 0x01: 15, 0x02: 20, 0x03: -10, 0x04: 0, 0x05: 25, 0x06: 25,
      0x07: 0, 0x08: 20, 0x09: 20, 0x0a: 30, 0x0b: 5, 0x0c: 20, 0x0d: 25,
      0x0e: 20, 0x0f: 20, 0x10: 20, 0x11: 15, 0x12: 0, 0x13: -10, 0x14: 0,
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

    const drawPortraitAndName = (fx, unit) => {
      const fy = panelY + 6;
      const fw = 50;
      const fh = 56;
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
      // Separate Name Box directly under portrait (Screenshot #2!)
      const ny = fy + fh + 2;
      const nh = Math.max(16, panelH - (ny - panelY) - 6);
      ctx.fillStyle = '#0e2258';
      ctx.fillRect(fx, ny, fw, nh);
      ctx.strokeStyle = '#88b4e8';
      ctx.strokeRect(fx + 0.5, ny + 0.5, fw - 1, nh - 1);
      renderer.drawCenteredText(unit.general.name, fx + fw / 2, ny + 3, '#ffffff', 11);
    };

    // === LEFT PANEL (Attacker / 我方): Portrait far-left, 5 stat rows on right ===
    renderer.drawKoeiPopup(leftX, panelY, halfW, panelH);
    drawPortraitAndName(leftX + 6, leftUnit);
    {
      const tx = leftX + 62;
      const barX = tx + 32;
      const barW = Math.max(76, halfW - 102);
      const rStep = 15;
      const y0 = panelY + 7;
      const clsName = leftUnit.classDef?.name || '';
      const atkV = estAtk(leftUnit);
      const mor = leftUnit.morale ?? 100;
      const exp = leftUnit.exp ?? 0;

      renderer.drawText(`等級 ${String(leftUnit.level || 1).padStart(2, ' ')} ${clsName}`, tx, y0, '#ffffff', 11);
      // Row 2: 攻擊 (red bar) or Strategy label
      renderer.drawText(strategyLabel ? '策略' : '攻擊', tx, y0 + rStep, '#ffffff', 11);
      if (strategyLabel) {
        renderer.drawText(strategyLabel, barX + 4, y0 + rStep, '#ffee66', 11);
      } else {
        drawMiniBar(barX, y0 + rStep + 3, barW, atkV / 1600, '#e85a20');
        renderer.drawText(String(atkV), barX + barW - 28, y0 + rStep, '#ffffff', 11);
      }
      // Row 3: 兵力 (yellow bar)
      renderer.drawText('兵力', tx, y0 + rStep * 2, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 2 + 3, barW, leftHp / Math.max(1, leftUnit.maxHp), '#e8c838');
      renderer.drawText(`${String(leftHp).padStart(4, ' ')}/${leftUnit.maxHp}`, barX + 6, y0 + rStep * 2, '#ffffff', 11);
      // Row 4: 士氣 (green bar)
      renderer.drawText('士氣', tx, y0 + rStep * 3, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 3 + 3, barW, mor / 100, '#28cc78');
      renderer.drawText(String(mor), barX + barW - 22, y0 + rStep * 3, '#ffffff', 11);
      // Row 5: 經驗 (orange bar)
      renderer.drawText('經驗', tx, y0 + rStep * 4, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 4 + 3, barW, (exp % 100) / 100, '#e88828');
      renderer.drawText(String(exp % 100), barX + barW - 22, y0 + rStep * 4, '#ffffff', 11);
    }

    // === RIGHT PANEL (Defender / 敵方 — MIRRORED): 5 stat rows on left, Portrait far-right ===
    renderer.drawKoeiPopup(rightX, panelY, halfW, panelH);
    drawPortraitAndName(rightX + halfW - 56, rightUnit);
    {
      const tx = rightX + 8;
      const barX = tx + 32;
      const barW = Math.max(76, halfW - 102);
      const rStep = 15;
      const y0 = panelY + 7;
      const clsName = rightUnit.classDef?.name || '';
      const defV = estDef(rightUnit);
      const mor = rightUnit.morale ?? 100;

      renderer.drawText(`等級 ${String(rightUnit.level || 1).padStart(2, ' ')} ${clsName}`, tx, y0, '#ffffff', 11);
      // Row 2: 防禦 (red bar)
      renderer.drawText('防禦', tx, y0 + rStep, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep + 3, barW, defV / 1600, '#e85a20');
      renderer.drawText(String(defV), barX + barW - 28, y0 + rStep, '#ffffff', 11);
      // Row 3: 兵力 (cyan-blue bar)
      renderer.drawText('兵力', tx, y0 + rStep * 2, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 2 + 3, barW, rightHp / Math.max(1, rightUnit.maxHp), '#38a8e8');
      renderer.drawText(`${String(rightHp).padStart(4, ' ')}/${rightUnit.maxHp}`, barX + 6, y0 + rStep * 2, '#ffffff', 11);
      // Row 4: 士氣 (green bar)
      renderer.drawText('士氣', tx, y0 + rStep * 3, '#ffffff', 11);
      drawMiniBar(barX, y0 + rStep * 3 + 3, barW, mor / 100, '#28cc78');
      renderer.drawText(String(mor), barX + barW - 22, y0 + rStep * 3, '#ffffff', 11);
      // Row 5: 地形 +XX%
      renderer.drawText('地形', tx, y0 + rStep * 4, '#ffffff', 11);
      const sign = defTerrainPct >= 0 ? '+' : '';
      renderer.drawText(`${sign}${String(defTerrainPct).padStart(2, ' ')}%`, barX + 24, y0 + rStep * 4, '#ffffff', 11);
    }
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

    // Draw BOTH left-side caster 8-soldier squad (launching fire piles/strategy!) AND right-side defending 8-soldier squad!
    const dmgT = a.tick < a.hitTick + 6 ? 0 : Math.min(1, (a.tick - (a.hitTick + 6)) / 24);
    const defHpShown = Math.round(a.defHpBefore - (a.defHpBefore - a.defender.hp) * dmgT);
    const defCount = defHpShown <= 0 ? 0 : Math.max(1, Math.min(8, Math.ceil((defHpShown / Math.max(1, a.defender.maxHp)) * 8)));
    const atkCount = Math.max(1, Math.min(8, Math.ceil((a.attacker.hp / Math.max(1, a.attacker.maxHp)) * 8)));
    const soldiersImg = combatAssets?.soldiers;
    const atkBaseX = viewX + 74;
    const defBaseX = viewX + viewW - 148;
    const baseFeetY = groundY + 16;
    const sprSz = 40;
    const squad8 = [
      { dx: -24, dy: 0 }, { dx: 14, dy: 2 },
      { dx: -30, dy: 18 }, { dx: 8, dy: 20 },
      { dx: -24, dy: 36 }, { dx: 14, dy: 38 },
      { dx: -18, dy: 52 }, { dx: 20, dy: 54 },
    ];
    const inCast = a.tick >= 6 && a.tick <= a.hitTick + 10;
    const atkFr = inCast ? (a.tick < a.hitTick - 2 ? 4 : 5) : Math.floor(a.tick / 12) % 2;
    const inImpact = a.tick >= a.hitTick + 4 && a.tick <= a.hitTick + 38;
    const defFr = inImpact ? (a.tick % 6 < 3 ? 6 : 7) : Math.floor(a.tick / 12) % 2;
    const recoilX = inImpact ? ((a.tick % 4 < 2) ? 4 : -2) : 0;

    if (soldiersImg) {
      const sCell = soldiersImg.width / 8;
      const atkRow = classToSoldierRow(a.attacker.classKey);
      const defRow = classToSoldierRow(a.defender.classKey);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      for (let i = 0; i < atkCount; i++) {
        const off = squad8[i];
        ctx.beginPath();
        ctx.ellipse(atkBaseX + 20 + off.dx, baseFeetY + off.dy, 13, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < defCount; i++) {
        const off = squad8[i];
        ctx.beginPath();
        ctx.ellipse(defBaseX + 20 + off.dx + recoilX, baseFeetY + off.dy, 13, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Left-side Caster Squad (facing right, launching fireballs/strategy!)
      ctx.save();
      if (a.attacker.faction === 'enemy') ctx.filter = 'hue-rotate(195deg) saturate(1.25)';
      else if (a.attacker.faction === 'ally') ctx.filter = 'hue-rotate(48deg) saturate(1.2)';
      for (let i = 0; i < atkCount; i++) {
        const off = squad8[i];
        const ax = atkBaseX + off.dx;
        const ay = baseFeetY + off.dy - sprSz + 4;
        ctx.drawImage(soldiersImg, atkFr * sCell, atkRow * sCell, sCell, sCell, ax, ay, sprSz, sprSz);
      }
      ctx.restore();

      // Right-side Defending Squad (facing left)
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

    // === Arcing fireballs / fire piles thrown from Left Caster Squad -> Right Enemy Squad ===
    if (a.element === 'fire' && a.tick >= 6 && a.tick <= a.hitTick + 10) {
      const ft = Math.max(0, Math.min(1, (a.tick - 6) / Math.max(1, a.hitTick - 2)));
      ctx.save();
      for (let f = 0; f < 6; f++) {
        const lt = Math.max(0, Math.min(1, ft * 1.25 - f * 0.06));
        if (lt <= 0 || lt >= 1) continue;
        const sx = atkBaseX + 24 + (f % 2) * 14;
        const sy = baseFeetY + (f % 4) * 14 - 18;
        const ex = defBaseX + (f % 3 - 1) * 20;
        const ey = baseFeetY + (f % 4) * 14 - 10;
        const px = sx + (ex - sx) * lt;
        const py = sy + (ey - sy) * lt - Math.sin(lt * Math.PI) * 34;
        ctx.fillStyle = '#ff5510';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffdd44';
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // === Authentic 1995 REKO3 Full-Scene Elemental Disaster Effects ===
    if (a.tick >= a.hitTick - 4) {
      const p = Math.min(1, (a.tick - (a.hitTick - 4)) / 46);
      const env = Math.sin(p * Math.PI);
      if (a.element === 'fire') {
        // Warm inferno atmospheric glow
        ctx.save();
        ctx.fillStyle = `rgba(255, 70, 10, ${(0.28 * env).toFixed(2)})`;
        ctx.fillRect(viewX, viewY, viewW, viewH);
        // 14 roaring layered flame pillars across the battlefield ground!
        const pillars = 10 + a.tier * 3;
        for (let i = 0; i < pillars; i++) {
          const fx = viewX + 22 + (i / (pillars - 1)) * (viewW - 44) + Math.sin(a.tick * 0.4 + i) * 5;
          const baseY = groundY + 18 + (i % 3) * 20;
          const fh = (34 + (i % 4) * 14 + a.tier * 10) * Math.min(1, env * 1.4) * (0.85 + 0.15 * Math.sin(a.tick * 0.7 + i * 2));
          const fw = 22 + (i % 3) * 8;
          // Outer crimson flame
          ctx.fillStyle = `rgba(235, 55, 10, ${(0.82 * env).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(fx - fw * 0.5, baseY);
          ctx.quadraticCurveTo(fx - fw * 0.25, baseY - fh * 0.65, fx, baseY - fh);
          ctx.quadraticCurveTo(fx + fw * 0.25, baseY - fh * 0.65, fx + fw * 0.5, baseY);
          ctx.fill();
          // Mid orange-gold flame
          ctx.fillStyle = `rgba(255, 160, 20, ${(0.9 * env).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(fx - fw * 0.34, baseY);
          ctx.quadraticCurveTo(fx, baseY - fh * 0.78, fx + fw * 0.34, baseY);
          ctx.fill();
          // Bright yellow-white core
          ctx.fillStyle = `rgba(255, 245, 150, ${(0.92 * env).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(fx - fw * 0.16, baseY);
          ctx.quadraticCurveTo(fx, baseY - fh * 0.48, fx + fw * 0.16, baseY);
          ctx.fill();
        }
        // Rising glowing embers
        for (let e = 0; e < 24; e++) {
          const ex = viewX + ((e * 37 + a.tick * 3) % viewW);
          const ey = viewY + viewH - ((a.tick * 4 + e * 19) % viewH);
          ctx.fillStyle = e % 2 === 0 ? '#ffee66' : '#ff6622';
          ctx.fillRect(ex, ey, 3, 3);
        }
        ctx.restore();
      } else if (a.element === 'water') {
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

    ctx.restore();

    // Authentic 1995 DOS REKO3 Bottom Two Side-by-Side General Info Panels for Strategy Close-Up!
    const sNm = (a.strategy?.name || '').replace(/\s/g, '');
    this.drawBottomInfoPanels(renderer, vp, y + h + 2, a.attacker, a.defender, a.attacker.hp, defHpShown, sNm);
  }
}
