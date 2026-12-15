import { LAYOUT, UI_COLORS } from './constants.js';

function classToSoldierRow(classKey) {
  if (!classKey) return 0;
  if (classKey.includes('cavalry')) return 4;
  if (classKey === 'archer' || classKey === 'crossbow' || classKey === 'catapult') return 3;
  if (classKey === 'guard_infantry' || classKey === 'heavy_infantry') return 1;
  if (classKey === 'supply_wagon' || classKey === 'drum_corps') return 2;
  return 0;
}

function terrainToBgIndex(attr) {
  // 0: 山岳/荒地, 1: 平原/草地, 2: 森林, 3: 城內/關隘/營寨, 4: 橋樑/淺灘/河川
  if (attr === 0x03 || attr === 0x04 || attr === 0x0c) return 4;
  if (attr === 0x06 || attr === 0x07 || attr === 0x08 || attr === 0x0e || attr === 0x10) return 3;
  if (attr === 0x02) return 2;
  if (attr === 0x00 || attr === 0x01 || attr === 0x0b || attr === 0x0d) return 1;
  return 0;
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

    const w = 384;
    const h = 196;
    const x = vp.x + Math.floor((vp.w - w) / 2);
    const y = vp.y + Math.floor((vp.h - h) / 2);

    // Classic KOEI close-up frame
    renderer.drawKoeiPopup(x, y, w, h);

    // Authentic HEXBMAP terrain backdrop (auto-switched across all 5 terrain backgrounds!)
    const bgImg = combatAssets?.bgs?.[a.bgIndex] || combatAssets?.bgs?.[0];
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, bgImg.width, bgImg.height, x + 8, y + 8, 368, 144);
    } else {
      ctx.fillStyle = '#2d4c2b';
      ctx.fillRect(x + 8, y + 8, 368, 144);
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
      atkOffsetX = atkRanged ? 4 : Math.round((a.tick / 12) * 32);
    } else if (a.tick < 26) {
      atkFrame = a.tick < 16 ? 4 : 5;
      atkOffsetX = atkRanged ? 4 : 32;
      if (atkRanged && a.tick >= 12 && a.tick <= 18) {
        const pt = (a.tick - 12) / 6;
        projectile = { x: x + 128 + pt * 116, y: y + 76 - Math.sin(pt * Math.PI) * 26, isRock: a.attacker.classKey === 'catapult', dir: 1 };
      }
      if (a.tick >= 16) {
        defFrame = a.tick < 21 ? 6 : 7;
        defOffsetX = 6;
        flashTarget = 'def';
      }
    } else if (a.hasCounter && a.tick < 40) {
      defFrame = Math.floor((a.tick - 26) / 3) % 4;
      defOffsetX = defRanged ? -4 : -Math.round(((a.tick - 26) / 14) * 32);
    } else if (a.hasCounter && a.tick < 54) {
      defFrame = a.tick < 44 ? 4 : 5;
      defOffsetX = defRanged ? -4 : -32;
      if (defRanged && a.tick >= 40 && a.tick <= 46) {
        const pt = (a.tick - 40) / 6;
        projectile = { x: x + 244 - pt * 116, y: y + 76 - Math.sin(pt * Math.PI) * 26, isRock: a.defender.classKey === 'catapult', dir: -1 };
      }
      if (a.tick >= 44) {
        atkFrame = a.tick < 49 ? 6 : 7;
        atkOffsetX = -6;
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
          x + 86 + off.dx + atkOffsetX,
          y + 68 + off.dy,
          36,
          36
        );
      }
      ctx.restore();

      // Defender squad (right, mirrored facing left)
      ctx.save();
      ctx.filter = factionFilter(a.defender.faction);
      for (let i = 0; i < defCount; i++) {
        const off = squad6[i];
        const dx = x + 264 - off.dx + defOffsetX;
        const dy = y + 68 + off.dy;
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
      if (!a.res.blocked && a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(x + 215, y + 42, 130, 96);
      }
    }
    if (flashTarget === 'atk' && a.tick >= 44 && a.tick <= 56) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(x + 48, y + 42, 130, 96);
      }
    }

    // Authentic bottom status bar: HD portraits + general names + live animated HP bars
    const atkFace = this.getFace ? this.getFace(a.attacker.general.faceId) : null;
    const defFace = this.getFace ? this.getFace(a.defender.general.faceId) : null;
    if (atkFace) {
      ctx.drawImage(atkFace, 0, 0, atkFace.width, atkFace.height, x + 10, y + 155, 28, 34);
      ctx.strokeStyle = '#c8a862';
      ctx.strokeRect(x + 10, y + 155, 28, 34);
    }
    if (defFace) {
      ctx.drawImage(defFace, 0, 0, defFace.width, defFace.height, x + w - 38, y + 155, 28, 34);
      ctx.strokeStyle = '#c8a862';
      ctx.strokeRect(x + w - 38, y + 155, 28, 34);
    }
    const atkCol = a.attacker.faction === 'player' ? '#66ccff' : a.attacker.faction === 'ally' ? '#ffee66' : '#ff8877';
    const defCol = a.defender.faction === 'player' ? '#66ccff' : a.defender.faction === 'ally' ? '#ffee66' : '#ff8877';
    renderer.drawText(`${a.attacker.general.name}`, x + 44, y + 156, atkCol, 12);
    renderer._drawStatBar(x + 44, y + 172, 126, 8, atkHpShown / Math.max(1, a.attacker.maxHp), '#28cc78', `${atkHpShown}/${a.attacker.maxHp}`);
    renderer.drawText(`${a.defender.general.name}`, x + w - 170, y + 156, defCol, 12);
    renderer._drawStatBar(x + w - 170, y + 172, 126, 8, defHpShown / Math.max(1, a.defender.maxHp), '#e85a18', `${defHpShown}/${a.defender.maxHp}`);
  }
}
