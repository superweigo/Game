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

    // Phase 1: Attacker charges & slashes (0..32)
    // Phase 2: Defender counter-attacks (32..64)
    let atkFrame = 0;
    let defFrame = 0;
    let atkOffsetX = 0;
    let defOffsetX = 0;
    let flashTarget = null;

    if (a.tick < 12) {
      atkFrame = Math.floor(a.tick / 3) % 4;
      atkOffsetX = Math.round((a.tick / 12) * 34);
    } else if (a.tick < 26) {
      atkFrame = a.tick < 16 ? 4 : 5;
      atkOffsetX = 34;
      if (a.tick >= 16) {
        defFrame = a.tick < 21 ? 6 : 7;
        defOffsetX = 8;
        flashTarget = 'def';
      }
    } else if (a.hasCounter && a.tick < 40) {
      defFrame = Math.floor((a.tick - 26) / 3) % 4;
      defOffsetX = -Math.round(((a.tick - 26) / 14) * 34);
    } else if (a.hasCounter && a.tick < 54) {
      defFrame = a.tick < 44 ? 4 : 5;
      defOffsetX = -34;
      if (a.tick >= 44) {
        atkFrame = a.tick < 49 ? 6 : 7;
        atkOffsetX = -8;
        flashTarget = 'atk';
      }
    }

    // Draw 3-soldier squads on left (attacker) and right (defender, mirrored)
    const squadOffsets = [
      { dx: -18, dy: -16 },
      { dx: 12, dy: 2 },
      { dx: -12, dy: 18 },
    ];
    if (soldiersImg) {
      const sCell = soldiersImg.width / 8;
      for (const off of squadOffsets) {
        ctx.drawImage(
          soldiersImg,
          atkFrame * sCell,
          atkRow * sCell,
          sCell,
          sCell,
          x + 76 + off.dx + atkOffsetX,
          y + 62 + off.dy,
          64,
          64
        );
      }
      // Defender mirrored facing left
      ctx.save();
      for (const off of squadOffsets) {
        const dx = x + 244 - off.dx + defOffsetX;
        const dy = y + 62 + off.dy;
        ctx.save();
        ctx.translate(dx + 64, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(soldiersImg, defFrame * sCell, defRow * sCell, sCell, sCell, 0, 0, 64, 64);
        ctx.restore();
      }
      ctx.restore();
    }

    // Impact flash + damage popup
    if (flashTarget === 'def' && a.tick >= 16 && a.tick <= 28) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(x + 215, y + 48, 120, 90);
      }
      renderer.drawText(
        `${a.res.crit ? '會心！' : ''}-${a.res.dmg}`,
        x + 248,
        y + 34 - (a.tick - 16),
        a.res.crit ? '#ffe844' : '#ff6050',
        16
      );
    }
    if (flashTarget === 'atk' && a.tick >= 44 && a.tick <= 56) {
      if (a.tick % 4 < 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(x + 55, y + 48, 120, 90);
      }
      renderer.drawText(
        `反擊 -${a.res.counterDmg}`,
        x + 72,
        y + 34 - (a.tick - 44),
        '#ff8855',
        15
      );
    }

    // Bottom status bar with animated HP gauges
    const defHpShown = a.tick >= 18 ? a.defender.hp : a.defHpBefore;
    const atkHpShown = a.hasCounter && a.tick >= 46 ? a.attacker.hp : a.atkHpBefore;

    renderer.drawText(`${a.attacker.general.name}`, x + 16, y + 158, UI_COLORS.TEXT_CYAN, 13);
    renderer.drawText(`兵力 ${atkHpShown}/${a.attacker.maxHp}`, x + 16, y + 176, UI_COLORS.TEXT_WHITE, 11);
    renderer.drawText(`${a.defender.general.name}`, x + 230, y + 158, '#ff9888', 13);
    renderer.drawText(`兵力 ${defHpShown}/${a.defender.maxHp}`, x + 230, y + 176, UI_COLORS.TEXT_WHITE, 11);
  }
}
