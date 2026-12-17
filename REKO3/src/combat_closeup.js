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
   * Start a classic 1995 KOEI close-up unit clash animation inside the battlefield viewport.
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
      maxTicks: res.counterDmg > 0 ? 64 : 38,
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
    if (a.tick === 16 && !a.slashPlayed) {
      a.slashPlayed = true;
      this.audio?.sfxSlash();
    }
    if (a.hasCounter && a.tick === 42 && !a.counterPlayed) {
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

    // Wide authentic 1995 REKO3 close-up frame (468x216) for full-width charge runway!
    const w = 468;
    const h = 216;
    const x = vp.x + Math.floor((vp.w - w) / 2);
    const y = vp.y + Math.floor((vp.h - h) / 2);

    // Classic KOEI close-up frame
    renderer.drawKoeiPopup(x, y, w, h);

    // Authentic HEXBMAP terrain backdrop with subtle HD-2D Shallow Depth-of-Field so squads pop!
    const bgImg = combatAssets?.bgs?.[a.bgIndex] || combatAssets?.bgs?.[4] || combatAssets?.bgs?.[0];
    if (bgImg) {
      ctx.save();
      ctx.filter = 'blur(0.7px) contrast(1.05)';
      ctx.drawImage(bgImg, 0, 0, bgImg.width, bgImg.height, x + 8, y + 8, w - 16, 160);
      ctx.restore();
    } else {
      ctx.fillStyle = '#2d4c2b';
      ctx.fillRect(x + 8, y + 8, w - 16, 160);
    }

    const soldiersImg = combatAssets?.soldiers;
    const atkRow = classToSoldierRow(a.attacker.classKey);
    const defRow = classToSoldierRow(a.defender.classKey);
    const isRanged = (clsKey) => clsKey === 'archer' || clsKey === 'crossbow' || clsKey === 'catapult';
    const atkRanged = isRanged(a.attacker.classKey);
    const defRanged = isRanged(a.defender.classKey);

    // Phase 1: Attacker engages (0..32), Phase 2: Defender counter-attacks (32..64)
    let atkFrame = 0;
    let defFrame = 0;
    let atkOffsetX = 0;
    let defOffsetX = 0;
    let flashTarget = null;
    let projectile = null;

    if (a.tick < 12) {
      atkFrame = Math.floor(a.tick / 3) % 4;
      atkOffsetX = atkRanged ? 6 : Math.round((a.tick / 12) * 96);
    } else if (a.tick < 26) {
      atkFrame = a.tick < 16 ? 4 : 5;
      atkOffsetX = atkRanged ? 6 : 96;
      if (atkRanged && a.tick >= 12 && a.tick <= 18) {
        const pt = (a.tick - 12) / 6;
        projectile = { x: x + 96 + pt * 268, y: y + 88 - Math.sin(pt * Math.PI) * 34, isRock: a.attacker.classKey === 'catapult', dir: 1 };
      }
      if (a.tick >= 16) {
        defFrame = a.tick < 21 ? 6 : 7;
        defOffsetX = 8;
        flashTarget = 'def';
      }
    } else if (a.hasCounter && a.tick < 40) {
      defFrame = Math.floor((a.tick - 26) / 3) % 4;
      defOffsetX = defRanged ? -6 : -Math.round(((a.tick - 26) / 14) * 96);
    } else if (a.hasCounter && a.tick < 54) {
      defFrame = a.tick < 44 ? 4 : 5;
      defOffsetX = defRanged ? -6 : -96;
      if (defRanged && a.tick >= 40 && a.tick <= 46) {
        const pt = (a.tick - 40) / 6;
        projectile = { x: x + 364 - pt * 268, y: y + 88 - Math.sin(pt * Math.PI) * 34, isRock: a.defender.classKey === 'catapult', dir: -1 };
      }
      if (a.tick >= 44) {
        atkFrame = a.tick < 49 ? 6 : 7;
        atkOffsetX = -8;
        flashTarget = 'atk';
      }
    }

    // Authentic 1995 REKO3 smooth HP countdown synced to the exact sword-impact frame!
    const defT = a.tick < 16 ? 0 : Math.min(1, (a.tick - 16) / 8);
    const atkT = !a.hasCounter || a.tick < 44 ? 0 : Math.min(1, (a.tick - 44) / 8);
    const defHpShown = Math.round(a.defHpBefore - (a.defHpBefore - a.defender.hp) * defT);
    const atkHpShown = Math.round(a.atkHpBefore - (a.atkHpBefore - a.attacker.hp) * atkT);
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
    const factionFilter = (faction) =>
      faction === 'enemy' ? 'hue-rotate(195deg) saturate(1.25)' : faction === 'ally' ? 'hue-rotate(48deg) saturate(1.2)' : 'none';

    if (soldiersImg) {
      const sCell = soldiersImg.width / 8;
      // Soft HD-2D ground shadows beneath both squads
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      for (let i = 0; i < atkCount; i++) {
        const off = squad6[i];
        ctx.beginPath();
        ctx.ellipse(x + 74 + off.dx + atkOffsetX, y + 115 + off.dy, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < defCount; i++) {
        const off = squad6[i];
        ctx.beginPath();
        ctx.ellipse(x + 390 - off.dx + defOffsetX, y + 115 + off.dy, 13, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Attacker squad (left)
      ctx.save();
      ctx.filter = factionFilter(a.attacker.faction);
      for (let i = 0; i < atkCount; i++) {
        const off = squad6[i];
        ctx.drawImage(
          soldiersImg,
          atkFrame * sCell,
          atkRow * sCell,
          sCell,
          sCell,
          x + 56 + off.dx + atkOffsetX,
          y + 82 + off.dy,
          36,
          36
        );
      }
      ctx.restore();

      // Defender squad (right, mirrored facing left, wide battlefield spacing!)
      ctx.save();
      ctx.filter = factionFilter(a.defender.faction);
      for (let i = 0; i < defCount; i++) {
        const off = squad6[i];
        const dx = x + 372 - off.dx + defOffsetX;
        const dy = y + 82 + off.dy;
        ctx.save();
        ctx.translate(dx + 36, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(soldiersImg, defFrame * sCell, defRow * sCell, sCell, sCell, 0, 0, 36, 36);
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

    // Impact flash + authentic synchronized combat message banner right inside the close-up!
    let liveCaption = '';
    if (a.tick >= 16 && a.tick < 44) {
      const isCrit = Boolean(a.res.isCrit || a.res.crit);
      liveCaption = a.res.blocked
        ? `格擋！${a.defender.general.name} 沒有損失兵力．`
        : `${isCrit ? '會心一擊！' : ''}${a.defender.general.name} 損失了 ${a.res.dmg} 的兵力．`;
    } else if (a.hasCounter && a.tick >= 44) {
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
    if (flashTarget === 'def' && a.tick >= 16 && a.tick <= 28) {
      if (!a.res.blocked) {
        if (a.tick % 4 < 2) {
          ctx.fillStyle = 'rgba(255,255,255,0.34)';
          ctx.fillRect(x + 310, y + 52, 136, 102);
        }
        // HD-2D crescent slash trail & impact spark particles!
        const sx = x + 368;
        const sy = y + 98;
        const st = (a.tick - 16) / 12;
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
    if (flashTarget === 'atk' && a.tick >= 44 && a.tick <= 56) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(x + 22, y + 52, 136, 102);
      }
      const sx = x + 92;
      const sy = y + 98;
      const st = (a.tick - 44) / 12;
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
