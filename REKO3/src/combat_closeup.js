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
   * Start a classic 1995 KOEI close-up unit clash animation inside the battlefield viewport:
   * Phase 0 (0..34): Scrolling terrain march-in — attacker marches alone on left while defender enters from off-screen right!
   * Phase 1 (35..66): True close-quarters charge & melee clash (or ranged volley) with falling defeated soldiers!
   * Phase 2 (67..102): Defender counter-attack (if hasCounter)!
   */
  start(attacker, defender, res, onDone, terrainAttr = 0x0a) {
    this.active = {
      attacker,
      defender,
      res,
      onDone,
      bgIndex: terrainToBgIndex(terrainAttr),
      tick: 0,
      hasCounter: res.counterDmg > 0,
      maxTicks: res.counterDmg > 0 ? 104 : 72,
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
    if (a.tick === 8 || a.tick === 20) {
      this.audio?.sfxStep?.();
    }
    if (a.tick === 47 && !a.slashPlayed) {
      a.slashPlayed = true;
      this.audio?.sfxSlash();
    }
    if (a.hasCounter && a.tick === 79 && !a.counterPlayed) {
      a.counterPlayed = true;
      this.audio?.sfxSlash();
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

    // Wide authentic 1995 REKO3 close-up frame (468x216) for full-width scrolling march-in & clash!
    const w = 468;
    const h = 216;
    const x = vp.x + Math.floor((vp.w - w) / 2);
    const y = vp.y + Math.floor((vp.h - h) / 2);
    const viewX = x + 8;
    const viewY = y + 8;
    const viewW = w - 16;
    const viewH = 160;

    // Classic KOEI close-up frame
    renderer.drawKoeiPopup(x, y, w, h);

    const soldiersImg = combatAssets?.soldiers;
    const atkRow = classToSoldierRow(a.attacker.classKey);
    const defRow = classToSoldierRow(a.defender.classKey);
    const isRanged = (clsKey) => clsKey === 'archer' || clsKey === 'crossbow' || clsKey === 'catapult';
    const atkRanged = isRanged(a.attacker.classKey);
    const defRanged = isRanged(a.defender.classKey);

    // Authentic 1995 REKO3 horizontal scrolling terrain during march-in (tick 0..34)
    const marchProgress = Math.min(1, a.tick / 34);
    const scrollPx = Math.round(marchProgress * 280);

    // Clip scene to viewport so scrolling background & off-screen enemy entry are crisp!
    ctx.save();
    ctx.beginPath();
    ctx.rect(viewX, viewY, viewW, viewH);
    ctx.clip();

    const bgImg = combatAssets?.bgs?.[a.bgIndex] || combatAssets?.bgs?.[4] || combatAssets?.bgs?.[0];
    if (bgImg) {
      ctx.save();
      ctx.filter = 'blur(0.65px) contrast(1.05)';
      const bgShift = scrollPx % viewW;
      ctx.drawImage(bgImg, 0, 0, bgImg.width, bgImg.height, viewX - bgShift, viewY, viewW, viewH);
      if (bgShift > 0) {
        ctx.drawImage(bgImg, 0, 0, bgImg.width, bgImg.height, viewX + viewW - bgShift, viewY, viewW, viewH);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#2d4c2b';
      ctx.fillRect(viewX, viewY, viewW, viewH);
    }

    // Phase 0 (0..34): Attacker marches on left while enemy scrolls into view from off-screen right!
    // Phase 1 (35..66): Attacker charges into true close-quarters contact (or fires ranged volley) & slashes!
    // Phase 2 (67..104): Defender counter-attacks!
    let atkFrame = 0;
    let defFrame = 0;
    let atkOffsetX = 0;
    let defOffsetX = Math.round((1 - marchProgress) * 260); // Starts off-screen right (+260px), scrolls in!
    let flashTarget = null;
    let projectile = null;

    if (a.tick < 34) {
      atkFrame = Math.floor(a.tick / 4) % 4;
      atkOffsetX = Math.round(marchProgress * 18);
      defFrame = 0;
    } else if (a.tick < 46) {
      const ct = (a.tick - 34) / 12;
      atkFrame = Math.floor(a.tick / 3) % 4;
      atkOffsetX = atkRanged ? 18 : Math.round(18 + ct * 158);
      defOffsetX = 0;
    } else if (a.tick < 62) {
      atkFrame = a.tick < 50 ? 4 : 5;
      atkOffsetX = atkRanged ? 18 : 176;
      defOffsetX = 0;
      if (atkRanged && a.tick >= 46 && a.tick <= 54) {
        const pt = (a.tick - 46) / 8;
        projectile = {
          x: x + 114 + pt * 212,
          y: y + 88 - Math.sin(pt * Math.PI) * 34,
          isRock: a.attacker.classKey === 'catapult',
          dir: 1,
        };
      }
      if (a.tick >= 47) {
        defFrame = a.tick < 53 ? 6 : 7;
        defOffsetX = a.res.blocked ? 3 : 10;
        flashTarget = 'def';
      }
    } else if (a.hasCounter && a.tick < 78) {
      const ct = (a.tick - 62) / 16;
      atkOffsetX = atkRanged ? 18 : Math.round(176 - ct * 42);
      defFrame = Math.floor((a.tick - 62) / 3) % 4;
      defOffsetX = defRanged ? 0 : -Math.round(ct * 92);
    } else if (a.hasCounter && a.tick < 94) {
      atkOffsetX = atkRanged ? 18 : 134;
      defFrame = a.tick < 83 ? 4 : 5;
      defOffsetX = defRanged ? 0 : -92;
      if (defRanged && a.tick >= 78 && a.tick <= 86) {
        const pt = (a.tick - 78) / 8;
        projectile = {
          x: x + 324 - pt * 212,
          y: y + 88 - Math.sin(pt * Math.PI) * 34,
          isRock: a.defender.classKey === 'catapult',
          dir: -1,
        };
      }
      if (a.tick >= 79) {
        atkFrame = a.tick < 85 ? 6 : 7;
        atkOffsetX = (atkRanged ? 18 : 134) - 10;
        flashTarget = 'atk';
      }
    } else {
      atkOffsetX = atkRanged ? 18 : 134;
      defOffsetX = a.hasCounter && !defRanged ? -92 : 0;
    }

    // Authentic 1995 REKO3 smooth HP countdown synced to the exact sword-impact frame!
    const defT = a.tick < 47 ? 0 : Math.min(1, (a.tick - 47) / 10);
    const atkT = !a.hasCounter || a.tick < 79 ? 0 : Math.min(1, (a.tick - 79) / 10);
    const defHpShown = Math.round(a.defHpBefore - (a.defHpBefore - a.defender.hp) * defT);
    const atkHpShown = Math.round(a.atkHpBefore - (a.atkHpBefore - a.attacker.hp) * atkT);
    const atkCountBefore = Math.max(1, Math.min(6, Math.ceil((a.atkHpBefore / Math.max(1, a.attacker.maxHp)) * 6)));
    const defCountBefore = Math.max(1, Math.min(6, Math.ceil((a.defHpBefore / Math.max(1, a.defender.maxHp)) * 6)));
    const atkCount = atkHpShown <= 0 ? 0 : Math.max(1, Math.min(6, Math.ceil((atkHpShown / Math.max(1, a.attacker.maxHp)) * 6)));
    const defCount = defHpShown <= 0 ? 0 : Math.max(1, Math.min(6, Math.ceil((defHpShown / Math.max(1, a.defender.maxHp)) * 6)));

    const squad6 = [
      { dx: 18, dy: -16 },
      { dx: -14, dy: -22 },
      { dx: 24, dy: 8 },
      { dx: -10, dy: 4 },
      { dx: 14, dy: 30 },
      { dx: -20, dy: 26 },
    ];
    const unitVisualFilter = (unit) => {
      const f = unit.faction;
      const cls = unit.classKey || '';
      const base = f === 'enemy' ? 'hue-rotate(195deg) saturate(1.25)' : f === 'ally' ? 'hue-rotate(48deg) saturate(1.2)' : '';
      if (cls === 'mystic') return `${base} hue-rotate(65deg) brightness(1.08)`.trim();
      if (cls === 'bandit') return `${base} sepia(0.35) contrast(1.08)`.trim();
      if (cls === 'guard_infantry' || cls === 'royal_cavalry') return `${base} brightness(1.12) contrast(1.08)`.trim();
      return base || 'none';
    };

    const atkBaseX = x + 68;
    const defBaseX = x + 332;

    if (soldiersImg) {
      const sCell = soldiersImg.width / 8;
      // Soft HD-2D ground shadows beneath both squads
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      for (let i = 0; i < atkCount; i++) {
        const off = squad6[i];
        ctx.beginPath();
        ctx.ellipse(atkBaseX + 18 + off.dx + atkOffsetX, y + 115 + off.dy, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < defCount; i++) {
        const off = squad6[i];
        ctx.beginPath();
        ctx.ellipse(defBaseX + 18 - off.dx + defOffsetX, y + 115 + off.dy, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Attacker squad (left) + collapsing animation for fallen soldiers during counter!
      ctx.save();
      ctx.filter = unitVisualFilter(a.attacker);
      for (let i = 0; i < atkCountBefore; i++) {
        const off = squad6[i];
        const isFallen = i >= atkCount;
        if (isFallen && (!a.hasCounter || a.tick > 92)) continue;
        const fallT = isFallen ? Math.min(1, Math.max(0, (a.tick - 79) / 12)) : 0;
        ctx.save();
        if (isFallen) {
          ctx.globalAlpha = Math.max(0, 1 - fallT);
          ctx.translate(atkBaseX + off.dx + atkOffsetX - fallT * 10, y + 82 + off.dy + fallT * 8);
          ctx.drawImage(soldiersImg, 7 * sCell, atkRow * sCell, sCell, sCell, 0, 0, 36, 36);
        } else {
          ctx.drawImage(soldiersImg, atkFrame * sCell, atkRow * sCell, sCell, sCell, atkBaseX + off.dx + atkOffsetX, y + 82 + off.dy, 36, 36);
        }
        ctx.restore();
      }
      ctx.restore();

      // Defender squad (right, mirrored facing left) + collapsing animation for fallen soldiers!
      ctx.save();
      ctx.filter = unitVisualFilter(a.defender);
      for (let i = 0; i < defCountBefore; i++) {
        const off = squad6[i];
        const isFallen = i >= defCount;
        if (isFallen && a.tick > 62) continue;
        const fallT = isFallen ? Math.min(1, Math.max(0, (a.tick - 47) / 14)) : 0;
        const dx = defBaseX - off.dx + defOffsetX + (isFallen ? fallT * 12 : 0);
        const dy = y + 82 + off.dy + (isFallen ? fallT * 8 : 0);
        ctx.save();
        if (isFallen) ctx.globalAlpha = Math.max(0, 1 - fallT);
        ctx.translate(dx + 36, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(soldiersImg, (isFallen ? 7 : defFrame) * sCell, defRow * sCell, sCell, sCell, 0, 0, 36, 36);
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
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(projectile.x - 10 * projectile.dir, projectile.y + i * 10);
          ctx.lineTo(projectile.x + 8 * projectile.dir, projectile.y + i * 10);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Impact flash + crescent slash trail at true melee contact point!
    if (flashTarget === 'def' && a.tick >= 47 && a.tick <= 60) {
      if (!a.res.blocked) {
        if (a.tick % 4 < 2) {
          ctx.fillStyle = 'rgba(255,255,255,0.34)';
          ctx.fillRect(defBaseX - 28, y + 52, 118, 102);
        }
        const sx = defBaseX + 6;
        const sy = y + 98;
        const st = (a.tick - 47) / 13;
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
    }
    if (flashTarget === 'atk' && a.tick >= 79 && a.tick <= 92) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(atkBaseX + atkOffsetX - 18, y + 52, 118, 102);
      }
      const sx = atkBaseX + atkOffsetX + 34;
      const sy = y + 98;
      const st = (a.tick - 79) / 13;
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

    // End viewport clip
    ctx.restore();

    // Synchronized combat message banner right inside the close-up!
    let liveCaption = '';
    if (a.tick >= 47 && a.tick < 79) {
      const isCrit = Boolean(a.res.isCrit || a.res.crit);
      liveCaption = a.res.blocked
        ? `格擋！${a.defender.general.name} 沒有損失兵力．`
        : `${isCrit ? '會心一擊！' : ''}${a.defender.general.name} 損失了 ${a.res.dmg} 的兵力．`;
    } else if (a.hasCounter && a.tick >= 79) {
      liveCaption = `反擊了！${a.attacker.general.name} 損失了 ${a.res.counterDmg} 的兵力．`;
    }
    if (liveCaption) {
      ctx.fillStyle = 'rgba(10, 22, 54, 0.84)';
      ctx.fillRect(x + 12, y + 10, w - 24, 22);
      ctx.strokeStyle = '#88bbee';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 12.5, y + 10.5, w - 25, 21);
      renderer.drawText(liveCaption, x + 22, y + 14, '#ffee66', 12);
    }

    // Authentic bottom status bar: HD portraits + general names + live animated HP bars
    const atkFace = this.getFace ? this.getFace(a.attacker.general.faceId) : null;
    const defFace = this.getFace ? this.getFace(a.defender.general.faceId) : null;
    if (atkFace) {
      ctx.drawImage(atkFace, 0, 0, atkFace.width, atkFace.height, x + 10, y + 174, 28, 34);
      ctx.strokeStyle = '#c8a862';
      ctx.strokeRect(x + 10, y + 174, 28, 34);
    }
    if (defFace) {
      ctx.drawImage(defFace, 0, 0, defFace.width, defFace.height, x + w - 38, y + 174, 28, 34);
      ctx.strokeStyle = '#c8a862';
      ctx.strokeRect(x + w - 38, y + 174, 28, 34);
    }
    const atkCol = a.attacker.faction === 'player' ? '#66ccff' : a.attacker.faction === 'ally' ? '#ffee66' : '#ff8877';
    const defCol = a.defender.faction === 'player' ? '#66ccff' : a.defender.faction === 'ally' ? '#ffee66' : '#ff8877';
    renderer.drawText(`${a.attacker.general.name}`, x + 44, y + 175, atkCol, 12);
    renderer._drawStatBar(x + 44, y + 192, 154, 8, atkHpShown / Math.max(1, a.attacker.maxHp), '#28cc78', `${atkHpShown}/${a.attacker.maxHp}`);
    renderer.drawText(`${a.defender.general.name}`, x + w - 198, y + 175, defCol, 12);
    renderer._drawStatBar(x + w - 198, y + 192, 154, 8, defHpShown / Math.max(1, a.defender.maxHp), '#e85a18', `${defHpShown}/${a.defender.maxHp}`);
  }
}
