import { LAYOUT, UI_COLORS } from './constants.js';

function classToSoldierRow(classKey) {
  if (!classKey) return 0;
  if (classKey.includes('cavalry')) return 4;
  if (classKey === 'archer' || classKey === 'crossbow' || classKey === 'catapult') return 3;
  if (classKey === 'guard_infantry' || classKey === 'heavy_infantry') return 1;
  if (classKey === 'supply_wagon' || classKey === 'drum_corps') return 2;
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
    const { ctx } = renderer;
    const a = this.active;
    const vp = LAYOUT.MAP_VIEW;

    // Authentic 1995 REKO3 clean battle close-up window (468x192, pure battlefield + compact top-corner Name/HP!)
    const w = 468;
    const h = 192;
    const x = vp.x + Math.floor((vp.w - w) / 2);
    const y = vp.y + Math.floor((vp.h - h) / 2);
    const viewX = x + 8;
    const viewY = y + 8;
    const viewW = w - 16;
    const viewH = h - 16;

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

    // Authentic 1995 REKO3 compact top-corner Name + HP badges (no intrusive banner covering sky or bottom portraits!)
    const atkCol = a.attacker.faction === 'player' ? '#77ddff' : a.attacker.faction === 'ally' ? '#ffee66' : '#ff8877';
    const defCol = a.defender.faction === 'player' ? '#77ddff' : a.defender.faction === 'ally' ? '#ffee66' : '#ff8877';
    ctx.fillStyle = 'rgba(8, 18, 42, 0.72)';
    ctx.fillRect(viewX + 4, viewY + 4, 134, 20);
    ctx.fillRect(viewX + viewW - 138, viewY + 4, 134, 20);
    renderer.drawText(`${a.attacker.general.name}  ${atkHpShown}`, viewX + 10, viewY + 8, atkCol, 12);
    renderer.drawText(`${a.defender.general.name}  ${defHpShown}`, viewX + viewW - 132, viewY + 8, defCol, 12);
  }
}
