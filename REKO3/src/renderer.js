import { LOGICAL_W, LOGICAL_H, SCALE, LAYOUT, UI_COLORS } from './constants.js';
import { ITEMS } from './engine/items.js';
import { getLearnedStrategies } from './engine/strategies.js';

/**
 * Pure Canvas 2D renderer reproducing the authentic 640x400 (1280x800 HD) REKO3 battle screen.
 */
export class Reko3Renderer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }

  clear() {
    const { ctx } = this;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = UI_COLORS.BG_BLACK;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }

  drawText(text, x, y, color = UI_COLORS.TEXT_WHITE, size = 13) {
    const { ctx } = this;
    ctx.font = `${size}px "PMingLiU", "MingLiU", "Noto Serif TC", serif`;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#000000';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  /**
   * Auto-wrapping Chinese/English text renderer so dialogue NEVER overflows any box!
   */
  drawWrappedText(text, x, y, maxWidth, lineHeight, color = UI_COLORS.TEXT_WHITE, size = 13, maxLines = 4) {
    const { ctx } = this;
    ctx.font = `${size}px "PMingLiU", "MingLiU", "Noto Serif TC", serif`;
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      let cur = '';
      for (const ch of para) {
        if (ctx.measureText(cur + ch).width > maxWidth && cur.length > 0) {
          lines.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      }
      if (cur.length > 0 || para === '') lines.push(cur);
    }
    const shown = lines.slice(0, maxLines);
    shown.forEach((line, idx) => {
      this.drawText(line, x, y + idx * lineHeight, color, size);
    });
    return shown.length;
  }

  _getKoeiBluePattern() {
    if (this._koeiBluePat && this._koeiBluePatFromImg) return this._koeiBluePat;
    // Prefer authentic 1995 PACKGRP.R3 #00 blue diamond lattice texture when loaded
    if (this.koeiBlueLatticeImg && this.koeiBlueLatticeImg.complete && this.koeiBlueLatticeImg.naturalWidth > 0) {
      const p = document.createElement('canvas');
      p.width = 16;
      p.height = 16;
      const pc = p.getContext('2d');
      pc.imageSmoothingEnabled = false;
      pc.drawImage(this.koeiBlueLatticeImg, 0, 0, this.koeiBlueLatticeImg.naturalWidth, this.koeiBlueLatticeImg.naturalHeight, 0, 0, 16, 16);
      this._koeiBluePat = this.ctx.createPattern(p, 'repeat');
      this._koeiBluePatFromImg = true;
      return this._koeiBluePat;
    }
    if (this._koeiBluePat) return this._koeiBluePat;
    const p = document.createElement('canvas');
    p.width = 12;
    p.height = 12;
    const pc = p.getContext('2d');
    pc.fillStyle = '#0c1d58';
    pc.fillRect(0, 0, 12, 12);
    pc.strokeStyle = '#1f44ad';
    pc.lineWidth = 1;
    pc.beginPath();
    pc.arc(6, 6, 4.5, 0, Math.PI * 2);
    pc.stroke();
    pc.beginPath();
    pc.arc(0, 0, 4.5, 0, Math.PI * 2);
    pc.arc(12, 0, 4.5, 0, Math.PI * 2);
    pc.arc(0, 12, 4.5, 0, Math.PI * 2);
    pc.arc(12, 12, 4.5, 0, Math.PI * 2);
    pc.stroke();
    this._koeiBluePat = this.ctx.createPattern(p, 'repeat');
    return this._koeiBluePat;
  }

  _getKoeiOlivePattern() {
    if (this._koeiOlivePat && this._koeiOlivePatFromImg) return this._koeiOlivePat;
    if (this.koeiOliveWeaveImg && this.koeiOliveWeaveImg.complete && this.koeiOliveWeaveImg.naturalWidth > 0) {
      const p = document.createElement('canvas');
      p.width = 16;
      p.height = 16;
      const pc = p.getContext('2d');
      pc.imageSmoothingEnabled = false;
      pc.drawImage(this.koeiOliveWeaveImg, 0, 0, this.koeiOliveWeaveImg.naturalWidth, this.koeiOliveWeaveImg.naturalHeight, 0, 0, 16, 16);
      this._koeiOlivePat = this.ctx.createPattern(p, 'repeat');
      this._koeiOlivePatFromImg = true;
      return this._koeiOlivePat;
    }
    return '#7c8848';
  }

  drawKoeiPopup(x, y, w, h) {
    const { ctx } = this;
    ctx.fillStyle = this._getKoeiBluePattern() || UI_COLORS.PANEL_BG_DARK;
    ctx.fillRect(x, y, w, h);
    // Authentic 1995 REKO3 double cyan-blue recessed border
    ctx.strokeStyle = '#92d4ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
    ctx.strokeStyle = '#1b3d96';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
    ctx.strokeStyle = '#70b8f0';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  }

  drawBattlefield(engine, tilesetImg, unitSpriteImg, camX, camY, uiState, specialSpritesImg = null) {
    if (!engine || !engine.map || !tilesetImg) return;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const { map } = engine;

    ctx.save();
    ctx.beginPath();
    ctx.rect(vp.x, vp.y, vp.w, vp.h);
    ctx.clip();

    const startCol = Math.max(0, Math.floor(camX / 16));
    const endCol = Math.min(map.w - 1, Math.ceil((camX + vp.w) / 16));
    const startRow = Math.max(0, Math.floor(camY / 16));
    const endRow = Math.min(map.h - 1, Math.ceil((camY + vp.h) / 16));

    const srcTile = Math.floor(tilesetImg.width / 16);
    for (let ty = startRow; ty <= endRow; ty++) {
      for (let tx = startCol; tx <= endCol; tx++) {
        const tid = map.tiles[ty * map.w + tx];
        const sx = (tid % 16) * srcTile;
        const sy = Math.floor(tid / 16) * srcTile;
        const dx = vp.x + tx * 16 - camX;
        const dy = vp.y + ty * 16 - camY;
        ctx.drawImage(tilesetImg, sx, sy, srcTile, srcTile, dx, dy, 16, 16);
      }
    }

    // Draw dynamic battlefield terrains (火燄 0x11, 濁流 0x12) and escape tiles (0x13)
    if (engine.dynamicTerrains && engine.dynamicTerrains.size > 0) {
      for (const [key, dt] of engine.dynamicTerrains.entries()) {
        const [dhx, dhy] = key.split(',').map(Number);
        const dx = vp.x + dhx * 32 - camX;
        const dy = vp.y + dhy * 32 - camY;
        if (dt.attr === 0x11) {
          // Animated HD-2D glowing flames + rising ember sparks (火燄)
          const flicker = Math.sin(uiState.tick * 0.25 + dhx) * 3;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createRadialGradient(dx + 16, dy + 16, 2, dx + 16, dy + 16, 26);
          grad.addColorStop(0, 'rgba(255, 190, 60, 0.55)');
          grad.addColorStop(1, 'rgba(255, 60, 0, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(dx - 10, dy - 10, 52, 52);
          ctx.restore();
          ctx.fillStyle = 'rgba(255, 80, 15, 0.78)';
          ctx.fillRect(dx + 3, dy + 6 + flicker * 0.4, 26, 22);
          ctx.fillStyle = 'rgba(255, 220, 60, 0.85)';
          ctx.fillRect(dx + 8, dy + 10 - flicker * 0.4, 16, 14);
          // Rising ember sparks
          for (let sp = 0; sp < 3; sp++) {
            const syOff = ((uiState.tick * 1.4 + sp * 11 + dhx * 7) % 24);
            const sxOff = Math.sin(uiState.tick * 0.15 + sp * 2) * 5;
            ctx.fillStyle = 'rgba(255, 235, 110, 0.9)';
            ctx.fillRect(dx + 14 + sxOff, dy + 22 - syOff, 2, 2);
          }
        } else if (dt.attr === 0x12) {
          // Swirling flood water (濁流)
          ctx.fillStyle = 'rgba(30, 110, 210, 0.72)';
          ctx.fillRect(dx + 1, dy + 1, 30, 30);
          ctx.strokeStyle = 'rgba(170, 230, 255, 0.85)';
          ctx.lineWidth = 1.5;
          const wave = (uiState.tick % 16) / 2;
          ctx.beginPath();
          ctx.moveTo(dx + 4, dy + 10 + wave * 0.5);
          ctx.lineTo(dx + 28, dy + 10 + wave * 0.5);
          ctx.moveTo(dx + 4, dy + 22 - wave * 0.5);
          ctx.lineTo(dx + 28, dy + 22 - wave * 0.5);
          ctx.stroke();
        }
      }
    }
    if (engine.stageConfig?.escapeTiles) {
      const pulse = Math.floor(uiState.tick / 16) % 2 === 0;
      for (const e of engine.stageConfig.escapeTiles) {
        const dx = vp.x + e.hx * 32 - camX;
        const dy = vp.y + e.hy * 32 - camY;
        ctx.fillStyle = pulse ? 'rgba(255, 230, 60, 0.35)' : 'rgba(255, 190, 40, 0.2)';
        ctx.fillRect(dx + 1, dy + 1, 30, 30);
        this.drawText('撤離', dx + 3, dy + 9, '#ffee55', 11);
      }
    }

    // HD-2D Advanced Battlefield Dynamic Environment (Water Shimmer, Fire Glow & Forest Sunspots!)
    if (uiState.visualMode !== 'sharp') {
      const t = uiState.tick || 0;
      const startHx = Math.max(0, Math.floor(camX / 32));
      const endHx = Math.min(engine.cols - 1, Math.ceil((camX + vp.w) / 32));
      const startHy = Math.max(0, Math.floor(camY / 32));
      const endHy = Math.min(engine.rows - 1, Math.ceil((camY + vp.h) / 32));
      ctx.save();
      for (let hy = startHy; hy <= endHy; hy++) {
        for (let hx = startHx; hx <= endHx; hx++) {
          const attr = engine.getTerrainAttr(hx, hy);
          const dx = vp.x + hx * 32 - camX;
          const dy = vp.y + hy * 32 - camY;
          if (attr === 0x03 || attr === 0x13) {
            // Animated water specular shimmer
            const phase = (t * 0.08 + hx * 1.3 + hy * 0.9);
            const sx1 = dx + 4 + ((Math.sin(phase) * 0.5 + 0.5) * 14);
            const sx2 = dx + 6 + ((Math.cos(phase * 0.8 + 1.2) * 0.5 + 0.5) * 12);
            ctx.fillStyle = `rgba(210, 245, 255, ${(0.22 + 0.16 * Math.sin(phase)).toFixed(2)})`;
            ctx.fillRect(sx1, dy + 8, 8, 1.5);
            ctx.fillRect(sx2, dy + 20, 6, 1.5);
          } else if (attr === 0x01 && (engine.weather || '晴') === '晴') {
            // Dappled sunlight & occasional drifting leaf on forest tiles
            const a = 0.07 + 0.05 * Math.sin(t * 0.04 + hx * 2.1 + hy * 1.7);
            ctx.fillStyle = `rgba(255, 245, 175, ${a.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(dx + 16, dy + 16, 11, 0, Math.PI * 2);
            ctx.fill();
          } else if (attr === 0x12) {
            // Dynamic flickering firelight halo on burning terrain
            const rad = 24 + Math.sin(t * 0.25 + hx) * 4;
            const g = ctx.createRadialGradient(dx + 16, dy + 16, 2, dx + 16, dy + 16, rad);
            g.addColorStop(0, 'rgba(255, 200, 70, 0.36)');
            g.addColorStop(1, 'rgba(255, 80, 0, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(dx - 12, dy - 12, 56, 56);
          }
        }
      }
      ctx.restore();
    }

    // Highlight clicked enemy's red movement + attack threat range (classic SRPG range preview!)
    if (uiState.enemyPreview) {
      for (const node of uiState.enemyPreview.moveRange.values()) {
        const dx = vp.x + node.hx * 32 - camX;
        const dy = vp.y + node.hy * 32 - camY;
        ctx.fillStyle = 'rgba(220, 45, 45, 0.34)';
        ctx.fillRect(dx + 1, dy + 1, 30, 30);
        ctx.strokeStyle = 'rgba(255, 110, 100, 0.85)';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + 1.5, dy + 1.5, 29, 29);
      }
      for (const cell of uiState.enemyPreview.attackTiles) {
        const dx = vp.x + cell.hx * 32 - camX;
        const dy = vp.y + cell.hy * 32 - camY;
        ctx.fillStyle = 'rgba(255, 120, 40, 0.24)';
        ctx.fillRect(dx + 1, dy + 1, 30, 30);
        ctx.strokeStyle = 'rgba(255, 175, 80, 0.72)';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + 1.5, dy + 1.5, 29, 29);
      }
    }

    // Highlight reachable movement cells (classic translucent blue overlay)
    if (uiState.mode === 'MOVE_SELECT' && uiState.moveRange) {
      for (const node of uiState.moveRange.values()) {
        const dx = vp.x + node.hx * 32 - camX;
        const dy = vp.y + node.hy * 32 - camY;
        ctx.fillStyle = 'rgba(50, 130, 255, 0.36)';
        ctx.fillRect(dx + 1, dy + 1, 30, 30);
        ctx.strokeStyle = 'rgba(150, 210, 255, 0.8)';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + 1.5, dy + 1.5, 29, 29);
      }
    }

    // Highlight full valid strategy / attack / item range diamond (authentic 1995 DOS REKO3!)
    if (
      (uiState.mode === 'TARGET_SELECT' || uiState.mode === 'STRATEGY_TARGET' || uiState.mode === 'ITEM_TARGET') &&
      uiState.selectedUnit
    ) {
      const u = uiState.selectedUnit;
      let minR = 1;
      let maxR = 1;
      let isSupport = false;
      if (uiState.mode === 'TARGET_SELECT') {
        minR = u.classDef?.minRange || 1;
        maxR = u.classDef?.maxRange || 1;
      } else if (uiState.mode === 'STRATEGY_TARGET' && uiState.activeStrategy) {
        const st = uiState.activeStrategy;
        isSupport = st.targetType === 'friendly' || st.targetType === 'self_aoe' || st.targetType === 'self_aoe_any';
        minR = isSupport ? 0 : (st.minRange ?? 1);
        maxR = st.targetType === 'self_aoe' || st.targetType === 'self_aoe_any' ? 2 : (st.maxRange ?? 2);
      } else if (uiState.mode === 'ITEM_TARGET' && uiState.activeItem) {
        const it = uiState.activeItem;
        isSupport = it.targetType === 'self' || it.targetType === 'friendly';
        minR = it.minRange ?? 1;
        maxR = it.maxRange ?? 2;
      }
      const isAttackMode = uiState.mode === 'TARGET_SELECT';
      const isStrategyMode = uiState.mode === 'STRATEGY_TARGET' && uiState.activeStrategy;
      const scanR = isAttackMode ? 3 : isStrategyMode ? 3 : maxR;
      for (let dy = -scanR; dy <= scanR; dy++) {
        for (let dx = -scanR; dx <= scanR; dx++) {
          if (isAttackMode) {
            if (!engine.canAttackOffset(u.classDef, dx, dy)) continue;
          } else if (isStrategyMode) {
            if (!engine.canStrategyOffset(uiState.activeStrategy, dx, dy)) continue;
          } else {
            const dist = Math.abs(dx) + Math.abs(dy);
            if (dist < minR || dist > maxR) continue;
          }
          const rx = u.hx + dx;
          const ry = u.hy + dy;
          if (!engine.inBounds(rx, ry)) continue;
          const px = vp.x + rx * 32 - camX;
          const py = vp.y + ry * 32 - camY;
          ctx.fillStyle = isSupport ? 'rgba(55, 210, 145, 0.24)' : 'rgba(255, 110, 45, 0.25)';
          ctx.fillRect(px + 1, py + 1, 30, 30);
          ctx.strokeStyle = isSupport ? 'rgba(110, 255, 190, 0.55)' : 'rgba(255, 170, 95, 0.62)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 1.5, py + 1.5, 29, 29);
        }
      }
    }

    // Highlight valid target units inside range with bright border
    if ((uiState.mode === 'TARGET_SELECT' || uiState.mode === 'STRATEGY_TARGET' || uiState.mode === 'ITEM_TARGET') && uiState.attackTargets) {
      const isHeal =
        uiState.mode === 'STRATEGY_TARGET' &&
        (uiState.activeStrategy?.targetType === 'friendly' || uiState.activeStrategy?.targetType === 'self_aoe' || uiState.activeStrategy?.targetType === 'self_aoe_any');
      for (const t of uiState.attackTargets) {
        const dx = vp.x + t.hx * 32 - camX;
        const dy = vp.y + t.hy * 32 - camY;
        ctx.fillStyle = isHeal ? 'rgba(60, 235, 125, 0.44)' : 'rgba(255, 50, 40, 0.46)';
        ctx.fillRect(dx + 1, dy + 1, 30, 30);
        ctx.strokeStyle = isHeal ? '#88ffbb' : '#ffee55';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(dx + 1.5, dy + 1.5, 29, 29);
      }
    }

    // Draw all alive units with 2-frame stepping animation (front & back facing) and smooth movement interpolation
    const uScale = Math.max(1, Math.round(unitSpriteImg.width / 128));

    for (const u of engine.units) {
      if (!u.alive) continue;
      const rx = u.renderX !== undefined ? u.renderX : u.hx;
      const ry = u.renderY !== undefined ? u.renderY : u.hy;
      const dx = Math.round(vp.x + rx * 32 - camX);
      const dy = Math.round(vp.y + ry * 32 - camY);

      // HD-2D soft ground contact shadow beneath every unit so units pop off the terrain!
      if (uiState.visualMode !== 'sharp') {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(dx + 16, dy + 28, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Authentic 1995 REKO3: acted/paralyzed units stop stepping in place!
      const stepPeriod = u.isMoving ? 7 : 20;
      const isFrozen = (u.acted && !u.isMoving && !u.confused) || u.paralyzed;
      const animFrame = isFrozen ? 0 : Math.floor(uiState.tick / stepPeriod) % 2;
      // Each row in units_hexzchr_hd: 0..31=frame0 top, 32..63=frame0 bottom(legs), 64..95=frame1 top, 96..127=frame1 bottom(legs)
      const tick = uiState.tick || 0;
      const frameBase = animFrame === 0 ? 0 : 64;
      const sy = u.spriteRow * 16 * uScale;

      ctx.save();
      if ((u.acted && u.faction === 'player' && !u.confused) || u.paralyzed) {
        ctx.filter = u.paralyzed ? 'brightness(0.72) saturate(0.45)' : 'brightness(0.55) saturate(0.45)';
      } else if (u.ambushStance) {
        ctx.globalAlpha = 0.78;
      }

      // Authentic 1995 REKO3 HEXZCHR.R3 #43 (player/ally) & #44 (enemy) Confused dust-cloud tumbling sprite!
      // Base sprites face East/Right -> flip horizontally when facing West ('W'), preserve lastHorizDir during N/S stepping + subtle vertical bob!
      const horizDir = (u.dir === 'E' || u.dir === 'W') ? u.dir : (u.lastHorizDir || (u.faction === 'enemy' ? 'E' : 'W'));
      const flipWest = horizDir === 'W';
      const nsBob = u.isMoving && (u.dir === 'N' || u.dir === 'S') ? (animFrame === 0 ? -1 : 1) : 0;
      const drawY = dy + nsBob;
      if (u.confused && unitSpriteImg) {
        // 4x HD-2D HEXZCHR.R3 Row 43 (player/ally) & Row 44 (enemy) confused dust-cloud tumbling sprite!
        const cRow = u.faction === 'enemy' ? 44 : 43;
        const cFrame = Math.floor(tick / 10) % 2;
        const cFb = cFrame * 64;
        const cSy = cRow * 16 * uScale;
        ctx.drawImage(unitSpriteImg, cFb * uScale, cSy, 32 * uScale, 16 * uScale, dx, drawY, 32, 16);
        ctx.drawImage(unitSpriteImg, (cFb + 32) * uScale, cSy, 32 * uScale, 16 * uScale, dx, drawY + 16, 32, 16);
      } else if (u.confused && specialSpritesImg) {
        const cRow = u.faction === 'enemy' ? 6 : 5;
        const cFrame = Math.floor(tick / 10) % 2;
        ctx.drawImage(specialSpritesImg, cFrame * 32, cRow * 32, 32, 32, dx, drawY, 32, 32);
      } else {
        if (flipWest) {
          ctx.translate(dx + 32, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(unitSpriteImg, frameBase * uScale, sy, 32 * uScale, 16 * uScale, 0, 0, 32, 16);
          ctx.drawImage(unitSpriteImg, (frameBase + 32) * uScale, sy, 32 * uScale, 16 * uScale, 0, 16, 32, 16);
        } else {
          // Top half (head & torso)
          ctx.drawImage(unitSpriteImg, frameBase * uScale, sy, 32 * uScale, 16 * uScale, dx, drawY, 32, 16);
          // Bottom half (boots, legs & horse hooves!)
          ctx.drawImage(unitSpriteImg, (frameBase + 32) * uScale, sy, 32 * uScale, 16 * uScale, dx, drawY + 16, 32, 16);
        }
      }
      ctx.restore();

      // Authentic 1995 REKO3 HEXZCHR #41 4x HD-2D roaring flames + ember glow for burning units!
      if ((u.burning || 0) > 0 && (unitSpriteImg || specialSpritesImg)) {
        const fFrame = Math.floor(tick / 6) % 2;
        ctx.save();
        if (uiState.visualMode !== 'sharp') {
          ctx.globalCompositeOperation = 'lighter';
          const fg = ctx.createRadialGradient(dx + 16, dy + 16, 2, dx + 16, dy + 16, 24);
          fg.addColorStop(0, 'rgba(255, 190, 60, 0.42)');
          fg.addColorStop(1, 'rgba(255, 70, 0, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(dx - 10, dy - 10, 52, 52);
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = 0.88;
        if (unitSpriteImg) {
          const fFb = fFrame * 64;
          const fSy = 41 * 16 * uScale;
          ctx.drawImage(unitSpriteImg, fFb * uScale, fSy, 32 * uScale, 16 * uScale, dx, dy, 32, 16);
          ctx.drawImage(unitSpriteImg, (fFb + 32) * uScale, fSy, 32 * uScale, 16 * uScale, dx, dy + 16, 32, 16);
        } else {
          ctx.drawImage(specialSpritesImg, fFrame * 32, 3 * 32, 32, 32, dx, dy, 32, 32);
        }
        ctx.restore();
      }
    }

    // Authentic 1995 REKO3 retreating/defeated unit rapid flicker + rising white-smoke puff vanish!
    if (uiState.retreatGhosts && uiState.retreatGhosts.length > 0) {
      for (const gh of uiState.retreatGhosts) {
        const gdx = Math.round(vp.x + gh.hx * 32 - camX);
        const gdy = Math.round(vp.y + gh.hy * 32 - camY);
        const p = Math.min(1, gh.tick / Math.max(1, gh.maxTick));
        // Rapid sprite flicker during first 60% of vanish
        if (p < 0.62 && Math.floor(gh.tick / 2) % 2 === 1) {
          const gsy = gh.spriteRow * 16 * uScale;
          ctx.save();
          ctx.globalAlpha = Math.max(0.2, 1 - p * 1.35);
          ctx.drawImage(unitSpriteImg, 0, gsy, 32 * uScale, 16 * uScale, gdx, gdy, 32, 16);
          ctx.drawImage(unitSpriteImg, 32 * uScale, gsy, 32 * uScale, 16 * uScale, gdx, gdy + 16, 32, 16);
          ctx.restore();
        }
        // Billowing rising white-silver smoke puffs (1995 KOEI vanish cloud)
        if (gh.tick >= 2) {
          ctx.save();
          const puffs = [
            { ox: 16, oy: 20, r0: 4, r1: 11, vy: -14, delay: 0.0 },
            { ox: 9, oy: 24, r0: 3, r1: 9, vy: -11, delay: 0.08 },
            { ox: 23, oy: 23, r0: 3, r1: 9, vy: -12, delay: 0.12 },
            { ox: 13, oy: 14, r0: 3, r1: 10, vy: -16, delay: 0.18 },
            { ox: 20, oy: 15, r0: 3, r1: 8, vy: -15, delay: 0.24 },
          ];
          for (const pf of puffs) {
            const lp = Math.max(0, Math.min(1, (p - pf.delay) / Math.max(0.1, 1 - pf.delay)));
            if (lp <= 0) continue;
            const px = gdx + pf.ox + Math.sin(lp * Math.PI * 2 + pf.ox) * 2;
            const py = gdy + pf.oy + pf.vy * lp;
            const rad = pf.r0 + (pf.r1 - pf.r0) * Math.sin(lp * Math.PI * 0.75);
            const alpha = Math.sin(lp * Math.PI) * 0.88;
            ctx.globalAlpha = Math.max(0, alpha);
            // Soft outer silver-gray puff shadow
            ctx.fillStyle = '#c8d4e0';
            ctx.beginPath();
            ctx.arc(px + 1, py + 1, rad, 0, Math.PI * 2);
            ctx.fill();
            // Bright white puff core
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(px, py, rad * 0.82, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // Authentic 1995 REKO3 Rain / Heavy Rain diagonal battlefield rain streaks & cool tint!
    if (engine.weather === '雨' || engine.weather === '豪雨') {
      const heavy = engine.weather === '豪雨';
      ctx.save();
      ctx.fillStyle = heavy ? 'rgba(12, 28, 62, 0.22)' : 'rgba(16, 36, 72, 0.12)';
      ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
      ctx.strokeStyle = heavy ? 'rgba(185, 225, 255, 0.58)' : 'rgba(180, 220, 255, 0.40)';
      ctx.lineWidth = 1;
      const count = heavy ? 54 : 26;
      const t = uiState.tick || 0;
      for (let i = 0; i < count; i++) {
        const rx = vp.x + ((i * 73 + t * 5) % (vp.w + 40)) - 20;
        const ry = vp.y + ((i * 47 + t * 9) % (vp.h + 30)) - 15;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - (heavy ? 7 : 5), ry + (heavy ? 14 : 10));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Authentic 1995 REKO3 Critical Hit white impact flash!
    if ((uiState.critFlashFrames || 0) > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 235, ${Math.min(0.55, uiState.critFlashFrames * 0.06)})`;
      ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
      ctx.restore();
    }

    // Blinking classic 32x32 selection cursor
    if (uiState.cursor) {
      const cx = vp.x + uiState.cursor.hx * 32 - camX;
      const cy = vp.y + uiState.cursor.hy * 32 - camY;
      const blink = Math.floor(uiState.tick / 15) % 2 === 0;
      ctx.strokeStyle = blink ? UI_COLORS.CURSOR_YELLOW : UI_COLORS.TEXT_WHITE;
      ctx.lineWidth = 2;
      const s = 32;
      const b = 8;
      ctx.beginPath();
      ctx.moveTo(cx + 1, cy + b); ctx.lineTo(cx + 1, cy + 1); ctx.lineTo(cx + b, cy + 1);
      ctx.moveTo(cx + s - b, cy + 1); ctx.lineTo(cx + s - 1, cy + 1); ctx.lineTo(cx + s - 1, cy + b);
      ctx.moveTo(cx + 1, cy + s - b); ctx.lineTo(cx + 1, cy + s - 1); ctx.lineTo(cx + b, cy + s - 1);
      ctx.moveTo(cx + s - b, cy + s - 1); ctx.lineTo(cx + s - 1, cy + s - 1); ctx.lineTo(cx + s - 1, cy + s - b);
      ctx.stroke();
    }

    // HD-2D Atmospheric Weather, Drifting Cloud Shadows, Sunbeams & Rain Particles inside Battlefield Viewport!
    if (uiState.visualMode !== 'sharp') {
      const w = engine.weather || '晴';
      const t = uiState.tick || 0;
      if (w === '晴') {
        // Gentle drifting cloud shadow & warm golden dust motes
        const cloudX = vp.x + ((t * 0.35) % (vp.w + 260)) - 130;
        const cGrad = ctx.createRadialGradient(cloudX, vp.y + 110, 20, cloudX, vp.y + 110, 140);
        cGrad.addColorStop(0, 'rgba(10, 20, 40, 0.12)');
        cGrad.addColorStop(1, 'rgba(10, 20, 40, 0)');
        ctx.fillStyle = cGrad;
        ctx.fillRect(vp.x, vp.y, vp.w, vp.h);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 14; i++) {
          const mx = vp.x + ((i * 73 + t * 0.4) % vp.w);
          const my = vp.y + ((i * 59 + Math.sin(t * 0.03 + i) * 18 + vp.h) % vp.h);
          const alpha = 0.22 + 0.18 * Math.sin(t * 0.06 + i * 1.7);
          ctx.fillStyle = `rgba(255, 240, 175, ${alpha.toFixed(2)})`;
          ctx.fillRect(mx, my, 2, 2);
        }
        ctx.restore();
      } else if (w === '陰') {
        ctx.fillStyle = 'rgba(30, 45, 70, 0.16)';
        ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
      } else {
        // Rain / Heavy Rain (雨 / 豪雨): animated diagonal rain streaks & splashes
        const count = w === '豪雨' ? 68 : 36;
        ctx.fillStyle = w === '豪雨' ? 'rgba(20, 35, 65, 0.28)' : 'rgba(25, 40, 68, 0.18)';
        ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
        ctx.strokeStyle = 'rgba(185, 225, 255, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const rx = vp.x + ((i * 37 + t * 4.5) % (vp.w + 40)) - 20;
          const ry = vp.y + ((i * 53 + t * 11) % (vp.h + 40)) - 20;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 5, ry + 13);
        }
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawBattleFrame(frameImg) {
    if (!frameImg) return;
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frameImg, 0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  /**
   * Optional Screen Post-Processing Filter (HD-2D warm vignette / Sharp 4K / Retro DOS CRT scanlines).
   */
  applyPostFilter(visualMode = 'hd2d') {
    if (visualMode === 'sharp') return;
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    if (visualMode === 'hd2d') {
      // Subtle warm atmospheric vignette framing the 640x400 viewport
      const vGrad = ctx.createRadialGradient(LOGICAL_W / 2, LOGICAL_H / 2, 220, LOGICAL_W / 2, LOGICAL_H / 2, 410);
      vGrad.addColorStop(0, 'rgba(255, 238, 200, 0.03)');
      vGrad.addColorStop(1, 'rgba(8, 6, 12, 0.18)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    } else if (visualMode === 'crt') {
      // Subtle authentic DOS CRT scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      for (let y = 0; y < LOGICAL_H; y += 2) {
        ctx.fillRect(0, y, LOGICAL_W, 0.65);
      }
      const vGrad = ctx.createRadialGradient(LOGICAL_W / 2, LOGICAL_H / 2, 230, LOGICAL_W / 2, LOGICAL_H / 2, 400);
      vGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vGrad.addColorStop(1, 'rgba(0, 0, 0, 0.26)');
      ctx.fillStyle = vGrad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }
    ctx.restore();
  }

  drawTopTitle(engine, weatherIconsImg = null) {
    const { ctx } = this;
    const t = LAYOUT.TITLE_BAR;
    // Exact 1995 centered stage title (e.g. "汜水關之戰" — without chapter prefix, matching live DOSBox!)
    const rawTitle = engine.title || '';
    const titleStr = rawTitle.replace(/^(?:序章|第[一二三四\d]+章)[\s　]+/, '');
    const tx = t.x + Math.max(6, Math.floor((t.w - titleStr.length * 13) / 2));
    this.drawText(titleStr, tx, t.y + 3, '#ffffff', 13);

    // Exact 1995 right-top navy box: "劉備軍" / "友軍" / "敵軍"
    const rt = LAYOUT.RIGHT_TOP_BOX;
    const phaseLabel = engine.phase === 'PLAYER' ? '劉備軍' : engine.phase === 'ALLY' ? '友　軍' : '敵　軍';
    const phaseColor = engine.phase === 'PLAYER' ? '#ffffff' : engine.phase === 'ALLY' ? UI_COLORS.TEXT_GREEN : '#ff8877';
    this.drawText(phaseLabel, rt.x + 18, rt.y + 7, phaseColor, 14);

    // Exact 1995 Weather Icon box (top-right next to 敵軍) — 4K HD-2D 4-weather icon strip!
    const wb = LAYOUT.WEATHER_BOX || { x: 593, y: 34, w: 30, h: 28 };
    const weather = engine.weather || '晴';
    ctx.save();
    if (weatherIconsImg && weatherIconsImg.width >= 256) {
      const wIdx = weather === '晴' ? 0 : weather === '陰' ? 1 : weather === '雨' ? 2 : 3;
      const cell = weatherIconsImg.width / 4;
      ctx.drawImage(weatherIconsImg, wIdx * cell, 0, cell, weatherIconsImg.height, wb.x + 1, wb.y + 1, wb.w - 2, wb.h - 2);
    } else if (weather === '晴') {
      ctx.fillStyle = '#58b8f8';
      ctx.fillRect(wb.x + 1, wb.y + 1, wb.w - 2, wb.h - 2);
      // White fluffy cloud
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wb.x + 6, wb.y + 6, 14, 6);
      ctx.fillRect(wb.x + 9, wb.y + 4, 8, 4);
      // Green sunlit hill at bottom
      ctx.fillStyle = '#28a848';
      ctx.fillRect(wb.x + 1, wb.y + 19, wb.w - 2, 8);
      ctx.fillStyle = '#48d068';
      ctx.fillRect(wb.x + 4, wb.y + 17, 16, 4);
    } else if (weather === '陰') {
      ctx.fillStyle = '#78889c';
      ctx.fillRect(wb.x + 1, wb.y + 1, wb.w - 2, wb.h - 2);
      ctx.fillStyle = '#cfd8e3';
      ctx.fillRect(wb.x + 4, wb.y + 7, 18, 7);
      ctx.fillStyle = '#406048';
      ctx.fillRect(wb.x + 1, wb.y + 20, wb.w - 2, 7);
    } else {
      ctx.fillStyle = '#384c6c';
      ctx.fillRect(wb.x + 1, wb.y + 1, wb.w - 2, wb.h - 2);
      ctx.fillStyle = '#90a4be';
      ctx.fillRect(wb.x + 4, wb.y + 4, 20, 6);
      ctx.strokeStyle = '#99ddff';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(wb.x + 7 + i * 6, wb.y + 12);
        ctx.lineTo(wb.x + 4 + i * 6, wb.y + 24);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawStatBar(x, y, w, h, ratio, fillColor, text) {
    const { ctx } = this;
    ctx.fillStyle = '#060d24';
    ctx.fillRect(x, y + 3, w, h);
    const clamped = Math.max(0, Math.min(1, ratio));
    if (clamped > 0) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y + 3, Math.round(w * clamped), h);
    }
    const tx = x + Math.max(2, Math.floor((w - text.length * 6.5) / 2));
    this.drawText(text, tx, y, '#ffffff', 13);
  }

  // Authentic 1995 DOSBox short orange indicator bar + right-aligned number (攻擊力 / 防禦力 / 經驗值)
  _drawShortStatBar(x, y, totalW, h, ratio, fillColor, text) {
    const { ctx } = this;
    const barW = 46;
    const clamped = Math.max(0, Math.min(1, ratio));
    const fillW = Math.max(clamped > 0 ? 3 : 0, Math.round(barW * clamped));
    if (fillW > 0) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y + 3, fillW, h);
    }
    const numW = text.length * 7;
    const tx = x + totalW - numW - 4;
    this.drawText(text, tx, y, '#ffffff', 13);
  }

  drawRightPanel(engine, inspectedUnit, cursorTile, portraitImg = null, isSelected = false) {
    const r = LAYOUT.RIGHT_PANEL;
    const { ctx } = this;
    const terrain = engine.getTerrainInfo(cursorTile.hx, cursorTile.hy);
    const curAttr = engine.getTerrainAttr(cursorTile.hx, cursorTile.hy);
    const specialAttrs = new Set([0x06, 0x08, 0x0d, 0x0e, 0x0f, 0x10, 0x14]);
    const isSpecialTile = specialAttrs.has(curAttr);
    const defTotalPct = 100 + Math.round((terrain.defBonus || 0) * 100);

    if (inspectedUnit) {
      const g = inspectedUnit.general;
      const effWar = engine.getEffectiveWar ? engine.getEffectiveWar(inspectedUnit) : g.war;
      const effIntel = engine.getEffectiveIntel ? engine.getEffectiveIntel(inspectedUnit) : g.intel;
      const cls = inspectedUnit.classDef;
      const morale = inspectedUnit.morale ?? 100;
      const statsDisp = engine.getDisplayAtkDef
        ? engine.getDisplayAtkDef(inspectedUnit)
        : {
            atk: Math.round((effWar * 2.5 + 88 + (inspectedUnit.level - 1) * 32.1428) * cls.atkMod),
            def: Math.round((g.lead * 2.4 + 61 + (inspectedUnit.level - 1) * 35.062) * cls.defMod),
          };
      const dispAtk = statsDisp.atk;
      const dispDef = statsDisp.def;
      const lx = r.x + 8;

      // Always show full 1995 DOSBox Right Sidebar Unit Panel (Screenshot #1: Name/Class/Lv + 武智統 + 6 stat bars!)
      this.drawText(`${g.name}　${cls.name}　等級 ${inspectedUnit.level}`, lx, r.y + 8, '#ffffff', 13);
      if (inspectedUnit.confused || inspectedUnit.paralyzed || (inspectedUnit.burning || 0) > 0) {
        const statusTag = inspectedUnit.confused ? '混亂' : inspectedUnit.paralyzed ? '麻痺' : '著火';
        const statusCol = inspectedUnit.confused ? '#ff77ff' : inspectedUnit.paralyzed ? '#66eeff' : '#ff7733';
        this.drawText(statusTag, r.x + r.w - 30, r.y + 28, statusCol, 11);
      }

      // 2nd row: 武 / 智 / 統 with authentic 1995 REKO3 Sword / Scroll / Helmet icons
      const drawStatIcon = (ix, iy, col, ch, iconIdx) => {
        if (this.statIconsImg && this.statIconsImg.complete && this.statIconsImg.naturalWidth > 0) {
          const sw = Math.floor(this.statIconsImg.naturalWidth / 3);
          const sh = this.statIconsImg.naturalHeight;
          ctx.drawImage(this.statIconsImg, iconIdx * sw, 0, sw, sh, ix, iy, 16, 16);
          return;
        }
        ctx.fillStyle = '#183468';
        ctx.fillRect(ix, iy, 16, 16);
        ctx.strokeStyle = '#99ccff';
        ctx.lineWidth = 1;
        ctx.strokeRect(ix + 0.5, iy + 0.5, 15, 15);
        this.drawText(ch, ix + 2, iy + 2, col, 11);
      };
      drawStatIcon(lx, r.y + 28, '#88ddff', '武', 0);
      this.drawText(String(effWar), lx + 20, r.y + 30, '#ffffff', 13);
      drawStatIcon(lx + 52, r.y + 28, '#ffee88', '智', 1);
      this.drawText(String(effIntel), lx + 72, r.y + 30, '#ffffff', 13);
      drawStatIcon(lx + 104, r.y + 28, '#88ffaa', '統', 2);
      this.drawText(String(g.lead), lx + 124, r.y + 30, '#ffffff', 13);

      // 6 classic horizontal stat bars (兵力 / 士氣值 / 攻擊力 / 防禦力 / 策略值 / 經驗值)
      const bx = r.x + 62;
      const bw = 104;
      const bh = 9;
      let y = r.y + 54;

      this.drawText('兵　力', lx, y, '#ffffff', 13);
      this._drawStatBar(bx, y, bw, bh, inspectedUnit.hp / Math.max(1, inspectedUnit.maxHp), '#28cc78', `${inspectedUnit.hp}/${inspectedUnit.maxHp}`);
      y += 23;

      this.drawText('士氣值', lx, y, '#ffffff', 13);
      this._drawStatBar(bx, y, bw, bh, morale / 100, '#28cc78', String(morale));
      y += 23;

      this.drawText('攻擊力', lx, y, '#ffffff', 13);
      this._drawShortStatBar(bx, y, bw, bh, Math.min(1, dispAtk / 1600), '#e85a18', String(dispAtk));
      y += 23;

      this.drawText('防禦力', lx, y, '#ffffff', 13);
      this._drawShortStatBar(bx, y, bw, bh, Math.min(1, dispDef / 1600), '#e85a18', String(dispDef));
      y += 23;

      this.drawText('策略值', lx, y, '#ffffff', 13);
      this._drawStatBar(bx, y, bw, bh, inspectedUnit.mp / Math.max(1, inspectedUnit.maxMp), '#28cc78', `${inspectedUnit.mp}/${inspectedUnit.maxMp}`);
      y += 23;

      // Authentic 1995 DOS: only player/ally units show 經驗值 (enemy units show 5 stat bars only!)
      if (inspectedUnit.faction !== 'enemy') {
        this.drawText('經驗值', lx, y, '#ffffff', 13);
        this._drawShortStatBar(bx, y, bw, bh, (inspectedUnit.exp % 100) / 100, '#e85a18', String(inspectedUnit.exp));
      }
    } else {
      // Authentic 1995 DOSBox live capture (final_step_98.png): when cursor is on empty terrain and no unit is selected,
      // the right sidebar defaults directly to the 「我軍」 Army Unit HP List (click top-right terrain box for Terrain Info)!
      this.drawRightPanelList(engine, 'ALLY_LIST', 0);
    }
  }

  /**
   * Authentic 1995 REKO3 Terrain Detail Page (toggled by clicking top-right landscape/weather box).
   */
  drawTerrainDetailPanel(engine, cursorTile) {
    const r = LAYOUT.RIGHT_PANEL;
    const terrain = engine.getTerrainInfo(cursorTile.hx, cursorTile.hy);
    const curAttr = engine.getTerrainAttr(cursorTile.hx, cursorTile.hy);
    const defTotalPct = 100 + Math.round((terrain.defBonus || 0) * 100);
    const healPct = Math.round((terrain.healRate || 0) * 100);
    const fireOk = new Set([0x00, 0x01, 0x06, 0x07, 0x08, 0x0a, 0x0d, 0x0e, 0x0f, 0x10, 0x11]).has(curAttr);
    const waterOk = new Set([0x03, 0x04, 0x13]).has(curAttr);
    const rockOk = new Set([0x02, 0x06, 0x0a, 0x0b, 0x0d]).has(curAttr);

    this.drawText(`【地形情報】${terrain.name}`, r.x + 8, r.y + 8, UI_COLORS.TEXT_YELLOW, 13);
    this.drawText(`天候：${engine.weather || '晴'}  回合：${engine.turn}/${engine.maxTurns || 30}`, r.x + 8, r.y + 28, '#aaccff', 11);
    this.drawText(`防禦補正：${defTotalPct}%`, r.x + 8, r.y + 46, '#ffffff', 12);
    this.drawText(`兵力恢復：${healPct > 0 ? `+${healPct}%/回` : '無'}`, r.x + 8, r.y + 64, healPct > 0 ? UI_COLORS.TEXT_GREEN : '#99aabb', 12);
    this.drawText(
      `計策：${fireOk ? '火○' : '火×'} ${waterOk ? '水○' : '水×'} ${rockOk ? '石○' : '石×'}`,
      r.x + 8,
      r.y + 82,
      '#ffd870',
      11
    );
    this.drawText('── 各兵種移動消耗 ──', r.x + 12, r.y + 104, UI_COLORS.TEXT_CYAN, 11);
    const c = terrain.cost || {};
    const fmt = (v) => (v >= 99 ? '不可' : String(v));
    this.drawText(`步兵：${fmt(c.infantry)}　　騎兵：${fmt(c.cavalry)}`, r.x + 10, r.y + 124, '#ffffff', 11);
    this.drawText(`弓兵：${fmt(c.archer)}　　賊兵：${fmt(c.bandit)}`, r.x + 10, r.y + 142, '#ffffff', 11);
    this.drawText(`車兵：${fmt(c.vehicle ?? c.infantry)}　　水軍：${fmt(c.navy ?? c.infantry)}`, r.x + 10, r.y + 160, '#ffffff', 11);
    this.drawText('（點擊戰場或風景鈕返回）', r.x + 12, r.y + 186, '#99ccff', 10);
  }

  /**
   * Draw classic 1995 REKO3 popup menu (Action Menu or 9-item Olive-Green Function Menu).
   */
  drawPopupMenu(menu) {
    if (!menu) return;
    const { x, y, w, h, items, hoverIdx, oliveStyle } = menu;
    this.drawKoeiPopup(x, y, w, h);
    items.forEach((item, idx) => {
      const iy = y + 8 + idx * 22;
      if (oliveStyle) {
        this.drawGreyButton(x + 8, iy - 1, w - 16, 20, item.label, idx === hoverIdx && !item.disabled, item.disabled);
      } else {
        if (idx === hoverIdx && !item.disabled) {
          this.ctx.fillStyle = 'rgba(80, 140, 230, 0.45)';
          this.ctx.fillRect(x + 6, iy - 2, w - 12, 20);
        }
        const color = item.disabled ? '#667788' : idx === hoverIdx ? UI_COLORS.TEXT_YELLOW : UI_COLORS.TEXT_WHITE;
        if (item.iconItem) {
          this.drawItemIcon(item.iconItem, x + 10, iy, 13);
          this.drawText(item.label, x + 26, iy, color, 13);
        } else {
          this.drawText(item.label, x + 16, iy, color, 13);
        }
      }
    });
  }

  /**
   * Authentic 1995 DOS REKO3 Stone-Grey Beveled Button (原版灰色立體「是／否」按鈕).
   */
  drawGreyButton(x, y, w, h, label, hover = false, disabled = false) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = disabled ? '#686862' : hover ? '#b8b8b0' : '#9c9c94';
    ctx.fillRect(x, y, w, h);
    // Top & left bright bevel
    ctx.strokeStyle = hover ? '#ffffff' : '#e0e0d8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y + h - 0.5);
    ctx.lineTo(x + 0.5, y + 0.5);
    ctx.lineTo(x + w - 0.5, y + 0.5);
    ctx.stroke();
    // Bottom & right dark bevel
    ctx.strokeStyle = '#3c3c36';
    ctx.beginPath();
    ctx.moveTo(x + w - 0.5, y + 0.5);
    ctx.lineTo(x + w - 0.5, y + h - 0.5);
    ctx.lineTo(x + 0.5, y + h - 0.5);
    ctx.stroke();
    // Subtle outer hairline
    ctx.strokeStyle = hover ? '#ffee66' : '#242420';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
    const textCol = disabled ? '#b0b0a8' : hover ? '#ffee55' : '#ffffff';
    this.drawCenteredText(label, x + w / 2, y + Math.max(2, Math.floor((h - 13) / 2)), textCol, 13);
    ctx.restore();
  }

  /**
   * Authentic 1995 DOS REKO3 Alternating Left/Right Blinking 2-Button Mouse Prompt Icon (等訊息滑鼠左右鍵互換閃爍動畫!).
   */
  drawMousePromptIcon(x, y, tick = 0) {
    const { ctx } = this;
    const leftLit = Math.floor(tick / 14) % 2 === 0;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    // Mouse cable stub
    ctx.fillStyle = '#c8ccd4';
    ctx.fillRect(5, 0, 2, 2);
    // Outer dark silhouette (12x14 body)
    ctx.fillStyle = '#181c24';
    ctx.fillRect(1, 2, 10, 13);
    ctx.fillRect(0, 3, 12, 11);
    // Lower palm body
    ctx.fillStyle = '#c8ccd4';
    ctx.fillRect(1, 8, 10, 6);
    ctx.fillStyle = '#8e94a0';
    ctx.fillRect(1, 12, 10, 2);
    // Left mouse button (alternates golden-yellow / silver)
    ctx.fillStyle = leftLit ? '#ffee55' : '#9ca2ae';
    ctx.fillRect(1, 3, 4, 4);
    // Right mouse button (alternates opposite of left!)
    ctx.fillStyle = !leftLit ? '#ffee55' : '#9ca2ae';
    ctx.fillRect(7, 3, 4, 4);
    // Center button seam
    ctx.fillStyle = '#20242c';
    ctx.fillRect(5, 3, 2, 5);
    ctx.fillRect(1, 7, 10, 1);
    ctx.restore();
  }

  drawMessageOverlay(text, hint, speakerName = null, speakerPortrait = null, boxPos = 'bottom', alpha = 1, tick = 0) {
    if (!text || alpha <= 0.01) return;
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const base = LAYOUT.DIALOGUE_BOX;
    const vp = LAYOUT.MAP_VIEW;
    const isShortPrompt = !speakerPortrait && !speakerName;
    const maxChars = speakerPortrait ? 22 : 27;

    const lines = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const ch of para) {
        line += ch;
        if (line.length >= maxChars) {
          lines.push(line);
          line = '';
        }
      }
      if (line) lines.push(line);
    }

    const maxShow = speakerName ? 3 : 4;
    const shownLines = lines.slice(0, maxShow);
    const isDense = shownLines.length >= 4 && !speakerName;
    const fontSize = isDense ? 12 : 13;
    const lineStep = isDense ? 17 : 19;

    // Authentic 1995 REKO3: short system prompts (敵軍階段 / 結束所有部隊的命令嗎？) use a compact auto-sized box!
    let bw = base.w;
    let bh = base.h;
    if (isShortPrompt && shownLines.length <= 2) {
      const longest = Math.max(...shownLines.map((l) => l.length), 4);
      bw = Math.min(base.w, Math.max(136, longest * 14 + 34));
      bh = Math.min(base.h, shownLines.length * lineStep + (hint ? 30 : 20));
    }
    const rx = isShortPrompt ? vp.x + Math.floor((vp.w - bw) / 2) : base.x;
    const ry =
      boxPos === 'top'
        ? vp.y + 12
        : boxPos === 'middle'
          ? vp.y + Math.floor((vp.h - bh) / 2)
          : Math.min(base.y + (base.h - bh), vp.y + vp.h - bh - 10);
    const r = { x: rx, y: ry, w: bw, h: bh };
    this.drawKoeiPopup(r.x, r.y, r.w, r.h);

    let textX = r.x + 14;
    if (speakerPortrait) {
      // Authentic 1995 DOSBox battlefield dialogue portrait (64x80, no extra inner stroke — matches final_step_1443.png!)
      const ph = Math.min(80, r.h - 12);
      const pw = Math.round(ph * 0.8);
      const py = r.y + Math.floor((r.h - ph) / 2);
      this.ctx.drawImage(speakerPortrait, 0, 0, speakerPortrait.width, speakerPortrait.height, r.x + 10, py, pw, ph);
      textX = r.x + 10 + pw + 10;
    }

    let y = r.y + (isShortPrompt && shownLines.length === 1 ? 10 : 8);
    if (speakerName) {
      this.drawText(speakerName, textX, y, UI_COLORS.TEXT_YELLOW, 13);
      y += 18;
    }

    for (const ln of shownLines) {
      const drawX = isShortPrompt && shownLines.length === 1 ? r.x + Math.max(12, Math.floor((r.w - ln.length * 13) / 2)) : textX;
      this.drawText(ln, drawX, y, UI_COLORS.TEXT_WHITE, fontSize);
      y += lineStep;
    }
    if (hint) {
      this.drawMousePromptIcon(r.x + r.w - 20, r.y + r.h - 21, tick);
    }
    this.ctx.restore();
  }

  /**
   * Classic REKO3 Duel Overlay (dual HD portraits + authentic HEXICHR horseback duelist animation).
   */
  drawDuelOverlay(duelState, leftPortrait, rightPortrait, combatAssets = null, tick = 0) {
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const clashing = duelState.flashFrames > 0;
    const shakeX = clashing ? Math.round(Math.sin(tick * 2.4) * 5) : 0;
    const shakeY = clashing ? Math.round(Math.cos(tick * 3.1) * 3) : 0;

    // Dim battlefield behind duel banner
    ctx.fillStyle = clashing ? 'rgba(255, 255, 230, 0.58)' : 'rgba(5, 8, 18, 0.65)';
    ctx.fillRect(vp.x, vp.y, vp.w, vp.h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(vp.x, vp.y, vp.w, vp.h);
    ctx.clip();
    ctx.translate(shakeX, shakeY);

    // Pure 1995 REKO3 duel frame strictly aligned inside LAYOUT.MAP_VIEW (~62% upper arena + ~38% lower dual stat cards!)
    const bw = vp.w - 4;
    const bh = 212;
    const bx = vp.x + 2;
    const by = vp.y + 4;
    this.drawKoeiPopup(bx, by, bw, bh);

    // Pure 1995 wide horseback duel arena filling the upper duel window (dialogue box sits cleanly below!)
    const ax = bx + 10;
    const ay = by + 10;
    const aw = bw - 20;
    const ah = bh - 20;
    const duelBg = combatAssets?.bgs?.[duelState.bgIndex ?? 4] || combatAssets?.bgs?.[4] || combatAssets?.bgs?.[0];
    const introTick = duelState.introTick ?? 46;
    const introP = Math.min(1, introTick / 46);
    const clashTick = duelState.clashTick || 0;
    const inClashImpact = (clashTick >= 18 && clashTick <= 28) || (clashTick >= 31 && clashTick <= 41);
    // Authentic 1995 REKO3 horizontal scrolling backdrop during gallop-in & high-speed charge!
    const duelScroll = Math.round(introP * 320 + (clashTick > 0 && clashTick < 18 ? clashTick * 8 : clashTick >= 42 && clashTick <= 58 ? (clashTick - 42) * 6 : 0));

    ctx.save();
    ctx.beginPath();
    ctx.rect(ax, ay, aw, ah);
    ctx.clip();

    const duelSkyH = Math.round(ah * 0.56);
    const duelGroundY = ay + duelSkyH;
    const duelGroundH = ah - duelSkyH;
    if (duelBg) {
      // Seamless mirror-tiled scrolling with 8px edge-trim so ZERO vertical border artifact ever appears!
      ctx.save();
      ctx.filter = 'blur(0.55px) saturate(1.06)';
      const trim = 8;
      const srcW = Math.max(16, duelBg.width - trim * 2);
      const tileSpan = aw * 2;
      const sMod = ((Math.round(duelScroll * 0.65) % tileSpan) + tileSpan) % tileSpan;
      for (let k = -1; k <= 2; k++) {
        const dx = ax + k * aw - sMod;
        if (dx + aw < ax || dx > ax + aw) continue;
        if (((k % 2) + 2) % 2 === 1) {
          ctx.save();
          ctx.translate(dx + aw, ay);
          ctx.scale(-1, 1);
          ctx.drawImage(duelBg, trim, 0, srcW, duelBg.height, 0, 0, aw + 1, duelSkyH + 10);
          ctx.restore();
        } else {
          ctx.drawImage(duelBg, trim, 0, srcW, duelBg.height, dx, ay, aw + 1, duelSkyH + 10);
        }
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#4a88cc';
      ctx.fillRect(ax, ay, aw, duelSkyH);
    }
    // Seamless HD-2D hand-painted scrolling duel ground texture + soft horizon blend!
    const dGroundPal = [
      ['#9c8358', '#78603c'],
      ['#6d8f58', '#4f6e3e'],
      ['#9e9788', '#7d7668'],
      ['#467a3e', '#2e5728'],
      ['#78a248', '#567c31'],
    ][duelState.bgIndex ?? 4] || ['#78a248', '#567c31'];
    const dGroundsImg = combatAssets?.grounds;
    if (dGroundsImg && dGroundsImg.width > 32 && dGroundsImg.height >= 500) {
      const bandIdx = Math.max(0, Math.min(4, duelState.bgIndex ?? 4));
      const bandH = dGroundsImg.height / 5;
      const sy = Math.round(bandIdx * bandH) + 3;
      const sh = Math.round(bandH) - 6;
      const gTrim = 8;
      const gSrcW = Math.max(16, dGroundsImg.width - gTrim * 2);
      const gSpan = aw * 2;
      const gMod = ((duelScroll % gSpan) + gSpan) % gSpan;
      for (let k = -1; k <= 2; k++) {
        const dx = ax + k * aw - gMod;
        if (dx + aw < ax || dx > ax + aw) continue;
        if (((k % 2) + 2) % 2 === 1) {
          ctx.save();
          ctx.translate(dx + aw, duelGroundY);
          ctx.scale(-1, 1);
          ctx.drawImage(dGroundsImg, gTrim, sy, gSrcW, sh, 0, 0, aw + 1, duelGroundH + 2);
          ctx.restore();
        } else {
          ctx.drawImage(dGroundsImg, gTrim, sy, gSrcW, sh, dx, duelGroundY, aw + 1, duelGroundH + 2);
        }
      }
    } else {
      const dg = ctx.createLinearGradient(0, duelGroundY, 0, ay + ah);
      dg.addColorStop(0, dGroundPal[0]);
      dg.addColorStop(1, dGroundPal[1]);
      ctx.fillStyle = dg;
      ctx.fillRect(ax, duelGroundY, aw, duelGroundH);
    }
    const dhBlend = ctx.createLinearGradient(0, duelGroundY - 10, 0, duelGroundY + 10);
    dhBlend.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dhBlend.addColorStop(0.55, dGroundPal[0]);
    dhBlend.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dhBlend;
    ctx.fillRect(ax, duelGroundY - 10, aw, 20);

    if (combatAssets?.duelists) {
      const ds = combatAssets.duelists;
      // Authentic 1995 HEXICHR.R3 78-frame layout (15 cols x 6 rows):
      // Row 0: 綠甲長槍將 (趙雲/劉備/馬超/正派名將)
      // Row 1: 銀甲藍袍敵將 (華雄/麴義/一般與多數敵將)
      // Row 2: 關羽 (青龍偃月刀)
      // Row 3: 張飛 (丈八蛇矛)
      // Row 4: 呂布／方天畫戟將 (僅呂布與少數畫戟名將)
      // Row 5: 騎射武將 (3 frames)
      const HALBERD_BOSSES = new Set(['呂布', '紀靈', '張遼', '高覽']);
      const pickDuelistRow = (name, isRight) => {
        if (name === '關羽') return 2;
        if (name === '張飛') return 3;
        if (HALBERD_BOSSES.has(name)) return 4;
        return isRight ? 1 : 0;
      };
      const leftRow = pickDuelistRow(duelState.leftName, false);
      const rightRow = pickDuelistRow(duelState.rightName, true);
      // Unified 15-frame layout per hero:
      // 0 = idle, 1..3 = gallop, 4..10 = weapon strikes/clash (7 frames), 11..14 = hit/unhorse/fall (4 frames)
      // Compute authentic positions scaled cleanly to arena width `aw`!
      const standLeftX = ax + 34;
      const standRightX = ax + aw - 102;
      const clashLeftX = ax + Math.round(aw * 0.5) - 62;
      const clashRightX = ax + Math.round(aw * 0.5) - 6;
      let leftX = standLeftX;
      let rightX = standRightX;
      let leftFr = 0;
      let rightFr = 0;

      if (introTick < 46) {
        const lp = Math.min(1, introTick / 26);
        const rp = Math.max(0, Math.min(1, (introTick - 14) / 32));
        leftX = ax - 24 + lp * (standLeftX - (ax - 24));
        rightX = ax + aw + 80 - rp * ((ax + aw + 80) - standRightX);
        leftFr = lp < 1 ? (1 + (Math.floor(tick / 4) % 3)) : 0;
        rightFr = rp < 1 ? (1 + (Math.floor(tick / 4) % 3)) : 0;
      } else if (clashTick > 0) {
        // Authentic 1995 multi-pass horseback duel (76 frames): Charge -> Multi-Strike Clash -> Cross-Over Pass -> Wheel Back / Unhorse!
        if (clashTick < 18) {
          const ct = Math.pow(clashTick / 18, 1.35);
          leftX = standLeftX + ct * (clashLeftX - standLeftX);
          rightX = standRightX - ct * (standRightX - clashRightX);
          leftFr = 1 + (Math.floor(tick / 3) % 3);
          rightFr = 1 + (Math.floor(tick / 3) % 3);
        } else if (clashTick <= 42) {
          const pt = (clashTick - 18) / 24;
          const atkStep = Math.floor(((clashTick - 18) / 24) * 12) % 7;
          if (duelState.rightDefeated) {
            // Decisive finishing strike: victor surges through enemy while enemy reels!
            leftX = clashLeftX + pt * 46;
            rightX = clashRightX;
            leftFr = 4 + Math.min(6, Math.floor(pt * 7));
            rightFr = pt < 0.45 ? 4 + (atkStep % 4) : 11 + Math.min(1, Math.floor((pt - 0.45) * 3));
          } else {
            // Two-beat locked horseback clash with subtle recoil sway
            const sway = Math.round(Math.sin(pt * Math.PI * 2) * 8);
            leftX = clashLeftX + sway;
            rightX = clashRightX - sway;
            leftFr = 4 + atkStep;
            rightFr = 4 + ((atkStep + 3) % 7);
          }
        } else if (clashTick <= 58) {
          const xt = (clashTick - 42) / 16;
          if (duelState.rightDefeated) {
            leftX = clashLeftX + 46 + xt * 18;
            rightX = clashRightX;
            leftFr = xt < 0.5 ? 10 : 0;
            const fallStep = Math.max(0, (duelState.defeatTick || 0) - 2);
            rightFr = 11 + Math.min(3, Math.floor(fallStep / 5));
          } else {
            // Cross-over pass: both horses gallop past center before wheeling back!
            leftX = clashLeftX + xt * 44;
            rightX = clashRightX - xt * 44;
            leftFr = 1 + (Math.floor(tick / 3) % 3);
            rightFr = 1 + (Math.floor(tick / 3) % 3);
          }
        } else {
          const rt = (clashTick - 58) / 18;
          if (duelState.rightDefeated) {
            leftX = clashLeftX + 64;
            rightX = clashRightX;
            leftFr = 0;
            const fallStep = Math.max(0, (duelState.defeatTick || 0) - 2);
            rightFr = 11 + Math.min(3, Math.floor(fallStep / 5));
          } else {
            leftX = (clashLeftX + 44) - rt * ((clashLeftX + 44) - standLeftX);
            rightX = (clashRightX - 44) + rt * (standRightX - (clashRightX - 44));
            leftFr = 1 + (Math.floor(tick / 4) % 3);
            rightFr = 1 + (Math.floor(tick / 4) % 3);
          }
        }
      } else if (duelState.rightDefeated) {
        leftX = clashLeftX + 64;
        rightX = clashRightX;
        leftFr = 0;
        const fallStep = Math.max(0, (duelState.defeatTick || 0) - 2);
        rightFr = 11 + Math.min(3, Math.floor(fallStep / 5));
      }

      // Grounded warhorse shadows & heroic 68x68 duelists planted firmly on the lower ground plane!
      const duelSz = 68;
      const duelTopY = ay + ah - duelSz - 6;
      const duelFeetY = ay + ah - 12;
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.40)';
      ctx.beginPath();
      ctx.ellipse(leftX + duelSz / 2, duelFeetY, 26, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(rightX + duelSz / 2, duelFeetY, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const dCell = ds.width / 15;
      ctx.drawImage(ds, leftFr * dCell, leftRow * dCell, dCell, dCell, Math.round(leftX), duelTopY, duelSz, duelSz);

      ctx.save();
      ctx.translate(Math.round(rightX) + duelSz, duelTopY);
      ctx.scale(-1, 1);
      ctx.drawImage(ds, rightFr * dCell, rightRow * dCell, dCell, dCell, 0, 0, duelSz, duelSz);
      ctx.restore();

      // HD-2D glowing twin-blade crescent clash arcs & radiating golden spark particles on exact blade contact!
      if (inClashImpact) {
        const mx = ax + aw / 2;
        const my = ay + 74;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const cg = ctx.createRadialGradient(mx, my, 2, mx, my, 42);
        cg.addColorStop(0, 'rgba(255, 255, 220, 0.85)');
        cg.addColorStop(0.5, 'rgba(255, 195, 60, 0.35)');
        cg.addColorStop(1, 'rgba(255, 120, 0, 0)');
        ctx.fillStyle = cg;
        ctx.fillRect(mx - 44, my - 44, 88, 88);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(mx - 8, my, 26, -0.9, 0.9);
        ctx.stroke();
        ctx.strokeStyle = '#ffee44';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(mx + 8, my, 26, Math.PI - 0.9, Math.PI + 0.9);
        ctx.stroke();

        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + tick * 0.25;
          const r0 = 8 + ((tick * 3 + i * 5) % 28);
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffdd44';
          ctx.fillRect(mx + Math.cos(ang) * r0 - 1.5, my + Math.sin(ang) * r0 - 1.5, 3, 3);
        }
        ctx.restore();
      }
    } else {
      this.drawText('VS', bx + bw / 2 - 12, by + 114, '#ff6644', 18);
    }
    ctx.restore();
    ctx.strokeStyle = '#c8a454';
    ctx.strokeRect(ax, ay, aw, ah);

    // Authentic 1995 DOSBox Duel Lower Dual Stat Cards (matches live DOS step_1400_shot_3.png!):
    // Left Card = Player (tan/rose border), Right Card = Enemy (silver/ice-blue border)
    const panelY = by + bh + 4;
    const panelH = Math.max(88, vp.y + vp.h - panelY - 4);
    const gap = 4;
    const halfW = Math.floor((vp.w - 4 - gap) / 2);
    const leftX = vp.x + 2;
    const rightX = leftX + halfW + gap;
    const drawDuelCard = (cx, unit, portrait, fallbackName, isLeft) => {
      this.drawKoeiPopup(cx, panelY, halfW, panelH);
      // Distinctive 1995 duel card inner border tint (tan/rose for left player, ice-blue for right enemy)
      ctx.strokeStyle = isLeft ? '#e0a888' : '#a8d0f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 2.5, panelY + 2.5, halfW - 5, panelH - 5);

      const nh = 16;
      const fh = Math.min(72, Math.max(54, panelH - nh - 12));
      const fw = Math.round(fh * 0.8);
      const fy = panelY + Math.floor((panelH - (fh + nh + 2)) / 2);
      const fx = isLeft ? cx + 6 : cx + halfW - 6 - fw;
      if (portrait) {
        ctx.drawImage(portrait, 0, 0, portrait.width, portrait.height, fx, fy, fw, fh);
      } else {
        ctx.fillStyle = '#142654';
        ctx.fillRect(fx, fy, fw, fh);
      }
      ctx.strokeStyle = isLeft ? '#d8b454' : '#88b4e8';
      ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
      const ny = fy + fh + 2;
      ctx.fillStyle = '#0e2258';
      ctx.fillRect(fx, ny, fw, nh);
      ctx.strokeStyle = '#88b4e8';
      ctx.strokeRect(fx + 0.5, ny + 0.5, fw - 1, nh - 1);
      const uName = unit?.general?.name || fallbackName || '';
      this.drawCenteredText(uName, fx + fw / 2, ny + 2, '#ffffff', 11);

      const tx = isLeft ? cx + 6 + fw + 6 : cx + 8;
      const barX = tx + 32;
      const barW = Math.max(70, halfW - fw - 54);
      const rStep = Math.floor((panelH - 14) / 4);
      const y0 = panelY + Math.floor((panelH - rStep * 4) / 2) + 2;
      const lv = unit?.level || 1;
      const clsName = unit?.classDef?.name || '';
      const war = unit?.general?.war ?? 80;
      const hp = unit?.hp ?? 500;
      const maxHp = Math.max(1, unit?.maxHp ?? 500);
      const exp = isLeft ? (unit?.exp ?? 0) % 100 : 0;

      const drawBar = (by2, ratio, col) => {
        ctx.fillStyle = '#0c1838';
        ctx.fillRect(barX, by2, barW, 8);
        const fillW = Math.max(0, Math.min(barW, Math.round(barW * Math.max(0, Math.min(1, ratio)))));
        if (fillW > 0) {
          ctx.fillStyle = col;
          ctx.fillRect(barX, by2, fillW, 8);
        }
      };

      this.drawText(`等級 ${String(lv).padStart(2, ' ')}${clsName}`, tx, y0, '#ffffff', 11);

      this.drawText('武力', tx, y0 + rStep, '#ffffff', 11);
      drawBar(y0 + rStep + 3, war / 100, '#28cc78');
      this.drawCenteredText(String(war), barX + barW / 2, y0 + rStep, '#ffffff', 11);

      this.drawText('兵力', tx, y0 + rStep * 2, '#ffffff', 11);
      drawBar(y0 + rStep * 2 + 3, hp / maxHp, '#28cc78');
      this.drawCenteredText(`${hp}/${maxHp}`, barX + barW / 2, y0 + rStep * 2, '#ffffff', 11);

      this.drawText('經驗', tx, y0 + rStep * 3, '#ffffff', 11);
      drawBar(y0 + rStep * 3 + 3, exp / 100, '#e86820');
      this.drawCenteredText(String(exp), barX + barW / 2, y0 + rStep * 3, '#ffffff', 11);
    };

    drawDuelCard(leftX, duelState.challenger, leftPortrait, duelState.leftName, true);
    drawDuelCard(rightX, duelState.boss, rightPortrait, duelState.rightName, false);
    ctx.restore();
  }

  drawCenteredText(text, centerX, y, color = UI_COLORS.TEXT_WHITE, size = 12) {
    const { ctx } = this;
    ctx.save();
    ctx.font = `${size}px "PMingLiU", "MingLiU", "Noto Serif TC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const str = String(text);
    ctx.fillStyle = '#000000';
    ctx.fillText(str, Math.round(centerX) + 1, Math.round(y) + 1);
    ctx.fillStyle = color;
    ctx.fillText(str, Math.round(centerX), Math.round(y));
    ctx.restore();
  }

  /**
   * Authentic 1995 REKO3 14x14 Pixel-Art Item & Treasure Icon renderer (武器/名馬/兵書/卷軸/藥草/酒/糧/印綬).
   */
  drawItemIcon(item, x, y, size = 13) {
    if (!item) return;
    const { ctx } = this;
    const id = typeof item === 'string' ? item : (item.id || '');
    const cat = typeof item === 'object' ? (item.category || '') : '';
    const name = typeof item === 'object' ? (item.name || '') : '';
    const s = size / 14;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(s, s);
    // Subtle dark backing plate so icons pop cleanly on navy KOEI lattice
    ctx.fillStyle = 'rgba(8, 16, 40, 0.72)';
    ctx.fillRect(0, 0, 14, 14);
    ctx.strokeStyle = 'rgba(180, 160, 100, 0.55)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(0.4, 0.4, 13.2, 13.2);

    if (id === 'bean' || id === 'wheat' || id === 'rice') {
      // Grain sack / rice bowl
      ctx.fillStyle = id === 'rice' ? '#f4f4ee' : id === 'wheat' ? '#e8c454' : '#c89b52';
      ctx.fillRect(3, 5, 8, 7);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(4, 3, 6, 2);
      ctx.fillStyle = id === 'bean' ? '#5ea844' : '#ffffff';
      ctx.fillRect(5, 7, 4, 2);
    } else if (cat === 'heal') {
      // Medicine gourd / herb / tea
      ctx.fillStyle = id === 'tea' ? '#66ccaa' : '#58b858';
      ctx.beginPath();
      ctx.arc(7, 9, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8e8a0';
      ctx.fillRect(5.5, 2.5, 3, 3.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 7.5, 2, 3);
      ctx.fillRect(5.5, 8.5, 3, 1);
    } else if (cat === 'morale' && !id.includes('scroll')) {
      // Ceramic wine jug
      ctx.fillStyle = id === 'nectar' ? '#66e0d0' : id === 'old_wine' ? '#d8a840' : '#c46a38';
      ctx.fillRect(4, 5, 6, 7);
      ctx.fillRect(5, 2.5, 4, 2.5);
      ctx.fillStyle = '#f8e8c0';
      ctx.fillRect(5, 7, 4, 2.5);
    } else if (cat === 'scroll' || cat === 'class_change' || id.includes('scroll')) {
      // Tied elemental / class-change scroll
      const seal =
        id.includes('fire') ? '#ee4422'
          : id.includes('water') || id.includes('flood') || id.includes('rain') ? '#3399ff'
            : id.includes('rock') || id.includes('landslide') ? '#b88040'
              : cat === 'class_change' ? '#f0c840' : '#44cc77';
      ctx.fillStyle = '#e8dcb8';
      ctx.fillRect(3, 2.5, 8, 9);
      ctx.fillStyle = '#996633';
      ctx.fillRect(2, 2, 10, 1.8);
      ctx.fillRect(2, 10.5, 10, 1.8);
      ctx.fillStyle = seal;
      ctx.fillRect(5.5, 5.5, 3, 3);
    } else if (cat === 'bomb') {
      // Black iron bomb with glowing fuse
      ctx.fillStyle = '#303440';
      ctx.beginPath();
      ctx.arc(7, 8.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6622';
      ctx.fillRect(8, 2, 3, 2.5);
      ctx.fillStyle = '#ffee55';
      ctx.fillRect(9, 2.5, 1.5, 1.5);
    } else if (cat === 'promote') {
      // Golden promotion badge / weapon cert
      ctx.fillStyle = '#d8a430';
      ctx.fillRect(3, 3, 8, 8);
      ctx.fillStyle = '#fff0a0';
      ctx.fillRect(5, 5, 4, 4);
      ctx.fillStyle = '#cc3322';
      ctx.fillRect(6, 10.5, 2, 2.5);
    } else if (name.includes('馬') || name.includes('盧') || name.includes('電') || name.includes('影') || id.includes('horse')) {
      // Warhorse icon (red/white/gold)
      ctx.fillStyle = name.includes('赤兔') ? '#d83828' : name.includes('的盧') ? '#f0f2f8' : '#e0b850';
      ctx.fillRect(3, 6, 7, 4);
      ctx.fillRect(8, 3, 3.5, 4);
      ctx.fillRect(3.5, 10, 1.6, 3);
      ctx.fillRect(8.5, 10, 1.6, 3);
    } else if (name.includes('書') || name.includes('兵法') || name.includes('經') || name.includes('璽') || id.includes('book') || id.includes('seal')) {
      // Classic military manual / jade seal
      ctx.fillStyle = name.includes('璽') ? '#55ddaa' : '#3366bb';
      ctx.fillRect(3, 2.5, 8, 9);
      ctx.fillStyle = '#ffee88';
      ctx.fillRect(4.5, 4, 5, 2);
      ctx.fillRect(4.5, 7.5, 5, 1.2);
    } else {
      // Legendary blade / sword / spear
      ctx.strokeStyle = '#ddeeff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(3, 11);
      ctx.lineTo(11, 3);
      ctx.stroke();
      ctx.strokeStyle = '#e8b840';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, 7.5);
      ctx.lineTo(6.5, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Authentic 1995 DOS REKO3 On-Map Unit Hover Translucent Box (Screenshot #1: 3 lines next to hovered unit!).
   */
  drawUnitHoverPopup(unit, camX, camY) {
    if (!unit || !unit.alive) return;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const bw = 96;
    const bh = 54;
    let bx = vp.x + unit.hx * 32 - camX - bw - 4;
    let by = vp.y + unit.hy * 32 - camY - 6;
    if (bx < vp.x + 6) bx = vp.x + unit.hx * 32 - camX + 36;
    if (bx + bw > vp.x + vp.w - 6) bx = vp.x + vp.w - bw - 6;
    if (by < vp.y + 6) by = vp.y + 6;
    if (by + bh > vp.y + vp.h - 6) by = vp.y + vp.h - bh - 6;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.fillRect(bx, by, bw, bh);
    const nameCol = unit.faction === 'player' ? '#99ddff' : unit.faction === 'ally' ? '#ffee66' : '#ff9988';
    this.drawText(unit.general.name, bx + 6, by + 4, nameCol, 12);
    this.drawText(`等級${unit.level}`, bx + 52, by + 4, '#ffffff', 12);
    this.drawText(unit.classDef?.name || '', bx + 6, by + 21, '#ffffff', 12);
    this.drawText(`${unit.hp}/${unit.maxHp}`, bx + 6, by + 37, '#ffffff', 12);
    ctx.restore();
  }

  /**
   * Authentic 1995 DOS REKO3 Translucent Floating Terrain Info Box (Screenshot #2: tile preview + name + bonus %!).
   */
  drawTerrainPopup(engine, popup, camX, camY, tilesetImg = null, tick = 0) {
    if (!popup) return;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const terrain = engine.getTerrainInfo(popup.hx, popup.hy);
    const bonusPct = Math.round((terrain.defBonus || 0) * 100);

    const bw = 114;
    const bh = 62;
    const tileScreenX = vp.x + popup.hx * 32 - camX;
    const tileScreenY = vp.y + popup.hy * 32 - camY;
    let bx = tileScreenX + 34;
    let by = tileScreenY - 32;
    if (bx + bw > vp.x + vp.w - 6) bx = tileScreenX - bw - 6;
    if (bx < vp.x + 6) bx = vp.x + 6;
    if (by + bh > vp.y + vp.h - 6) by = vp.y + vp.h - bh - 6;
    if (by < vp.y + 6) by = vp.y + 6;

    ctx.save();
    // Borderless translucent dark box (100% match to DOSBox Screenshot #2!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.fillRect(bx, by, bw, bh);

    // Left: White-bordered tile preview square (26x26) + Terrain Name underneath
    const tx = bx + 8;
    const ty = by + 8;
    if (tilesetImg && engine.map?.tiles) {
      const srcTile = Math.floor(tilesetImg.width / 16);
      const tCol = popup.hx * 2;
      const tRow = popup.hy * 2;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const tid = engine.map.tiles[(tRow + dy) * engine.map.w + (tCol + dx)] || 0;
          const sx = (tid % 16) * srcTile;
          const sy = Math.floor(tid / 16) * srcTile;
          ctx.drawImage(tilesetImg, sx, sy, srcTile, srcTile, tx + dx * 13, ty + dy * 13, 13, 13);
        }
      }
    } else {
      ctx.fillStyle = '#488838';
      ctx.fillRect(tx, ty, 26, 26);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx + 0.5, ty + 0.5, 25, 25);
    this.drawCenteredText(terrain.name, tx + 13, ty + 30, '#ffffff', 12);

    // Right: 「防禦效果」 & 「0 %」 (bonus percentage, matching Screenshot #2!)
    this.drawCenteredText('防禦效果', bx + 76, by + 12, '#ffffff', 12);
    this.drawCenteredText(`${bonusPct} %`, bx + 76, by + 30, '#ffffff', 12);

    // Tiny blinking mouse prompt next to the clicked tile
    if (tileScreenX >= vp.x && tileScreenX < vp.x + vp.w - 16 && tileScreenY >= vp.y && tileScreenY < vp.y + vp.h - 16) {
      this.drawMousePromptIcon(tileScreenX + 2, tileScreenY + 18, tick);
    }
    ctx.restore();
  }

  /**
   * Authentic 1995 DOS REKO3 Start-of-Battle Victory Conditions Modal (100% match to DOSBox Screenshot #3!).
   */
  drawVictoryConditionModal(modal) {
    if (!modal) return null;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const bw = 278;
    const bh = 166;
    const bx = vp.x + Math.floor((vp.w - bw) / 2);
    const by = vp.y + Math.floor((vp.h - bh) / 2);

    this.drawKoeiPopup(bx, by, bw, bh);
    // Top header bar: left Chapter + Stage Title, right 「勝利條件」
    this.drawText(`${modal.chapterTitle}　${modal.stageTitle}`, bx + 12, by + 10, '#ffffff', 13);
    this.drawText('勝利條件', bx + bw - 66, by + 10, '#ffffff', 13);

    // Middle recessed deep-navy condition box
    const mx = bx + 10;
    const my = by + 32;
    const mw = bw - 20;
    const mh = 86;
    ctx.save();
    ctx.fillStyle = '#0c1c52';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#99bce8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
    const lines = String(modal.objectiveText || '一、擊破敵軍主將．').split('\n');
    lines.slice(0, 4).forEach((ln, idx) => {
      const txt = ln.startsWith('一、') || ln.startsWith('二、') ? ln : `一、${ln}`;
      this.drawText(txt, mx + 12, my + 12 + idx * 19, '#ffffff', 13);
    });

    // Bottom-left recessed turn-limit box ("限制回數 30")
    const lx = bx + 10;
    const ly = by + 126;
    const lw = bw - 94;
    const lh = 28;
    ctx.fillStyle = '#0c1c52';
    ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = '#99bce8';
    ctx.strokeRect(lx + 0.5, ly + 0.5, lw - 1, lh - 1);
    this.drawText(`限制回數 ${modal.maxTurns || 30}`, lx + 12, ly + 7, '#ffffff', 13);

    // Bottom-right stone-grey beveled 「確認」 button
    const btn = { x: bx + bw - 74, y: ly + 2, w: 62, h: 24 };
    this.drawGreyButton(btn.x, btn.y, btn.w, btn.h, '確認', false, false);
    ctx.restore();
    return { bx, by, bw, bh, btn };
  }

  /**
   * Authentic 1995 REKO3 Post-Battle Victory Survival Bonus EXP & Level-Up Summary Window!
   */
  drawVictorySummaryModal(summary) {
    if (!summary) return;
    const vp = LAYOUT.MAP_VIEW;
    const bw = 356;
    const rows = Math.max(1, (summary.leveledList || []).length);
    const bh = Math.min(260, 108 + rows * 20);
    const bx = vp.x + Math.floor((vp.w - bw) / 2);
    const by = vp.y + Math.floor((vp.h - bh) / 2);
    this.drawKoeiPopup(bx, by, bw, bh);
    this.drawCenteredText(`戰鬥勝利！${summary.title || ''}`, bx + bw / 2, by + 14, UI_COLORS.TEXT_YELLOW, 14);
    this.drawCenteredText(`全體存活部隊獲得獎勵經驗值 ＋${summary.exp || 50}`, bx + bw / 2, by + 40, UI_COLORS.TEXT_GREEN, 12);
    if (summary.leveledList && summary.leveledList.length > 0) {
      let y = by + 66;
      for (const line of summary.leveledList.slice(0, 6)) {
        this.drawText(`★ ${line}`, bx + 20, y, '#ffee66', 12);
        y += 20;
      }
    } else {
      this.drawCenteredText('全軍士氣高昂，整隊迎接下一場戰役！', bx + bw / 2, by + 68, UI_COLORS.TEXT_WHITE, 12);
    }
    this.drawCenteredText('▼ 點擊繼續', bx + bw / 2, by + bh - 22, UI_COLORS.TEXT_CYAN, 11);
  }

  /**
   * Authentic 1995 REKO3 Battlefield Crossed-Swords Attack Clash Animation (雙劍交叉揮斬動圖!).
   */
  drawClashEffect(fx, camX, camY) {
    if (!fx) return;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const cx = vp.x + fx.hx * 32 - camX + 16;
    const cy = vp.y + fx.hy * 32 - camY + 16;
    const t = fx.tick / Math.max(1, fx.maxTick);
    const swing = Math.sin(t * Math.PI * 3) * 0.28;
    const alpha = t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(vp.x, vp.y, vp.w, vp.h);
    ctx.clip();
    ctx.globalAlpha = alpha;

    const drawSword = (angle) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      // Blade outline & steel
      ctx.fillStyle = '#223344';
      ctx.fillRect(-3, -15, 6, 20);
      ctx.fillStyle = '#e8f4ff';
      ctx.fillRect(-2, -14, 4, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -13, 1.5, 16);
      // Golden crossguard & hilt
      ctx.fillStyle = '#f0c040';
      ctx.fillRect(-6, 4, 12, 3);
      ctx.fillStyle = '#8b4513';
      ctx.fillRect(-2, 7, 4, 6);
      ctx.fillStyle = '#f0c040';
      ctx.fillRect(-2.5, 12, 5, 2.5);
      ctx.restore();
    };

    drawSword(-0.78 + swing);
    drawSword(0.78 - swing);

    // Impact spark at sword intersection
    if (fx.tick % 4 < 2) {
      ctx.strokeStyle = '#ffee55';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy); ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Animated strategy visual effect (supports single-tile & multi-tile AoE strategies simultaneously!).
   */
  drawSpellEffect(fx, camX, camY, specialSpritesImg = null, unitSpriteImg = null, casterFaceImg = null) {
    if (!fx) return;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const t = fx.tick / Math.max(1, fx.maxTick);
    const tier = fx.tier || 1; // 1=初階, 2=中階, 3=高階/大招
    const targets = fx.targets && fx.targets.length > 0 ? fx.targets : [{ hx: fx.hx, hy: fx.hy }];

    ctx.save();
    ctx.beginPath();
    ctx.rect(vp.x, vp.y, vp.w, vp.h);
    ctx.clip();

    // Authentic 1995 REKO3 Pre-Spell Caster Portrait + Strategy Name Callout Box!
    if (fx.chantText && fx.tick < 28) {
      const cw = casterFaceImg ? 206 : 168;
      const ch = casterFaceImg ? 50 : 30;
      const cbx = vp.x + Math.round((vp.w - cw) / 2);
      const cby = vp.y + 10;
      const cAlpha = fx.tick < 4 ? fx.tick / 4 : fx.tick > 22 ? (28 - fx.tick) / 6 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, cAlpha));
      this.drawKoeiPopup(cbx, cby, cw, ch);
      if (casterFaceImg) {
        ctx.drawImage(casterFaceImg, cbx + 8, cby + 5, 32, 40);
        ctx.strokeStyle = '#d8b454';
        ctx.lineWidth = 1;
        ctx.strokeRect(cbx + 8, cby + 5, 32, 40);
        this.drawText(fx.chantText, cbx + 48, cby + 18, UI_COLORS.TEXT_YELLOW, 13);
      } else {
        this.drawCenteredText(fx.chantText, cbx + cw / 2, cby + 8, UI_COLORS.TEXT_YELLOW, 13);
      }
      ctx.restore();
    }

    // Subtle caster golden flash during initial chant phase (first 10 frames)
    if (fx.casterHx !== undefined && fx.tick < 10) {
      const cx0 = vp.x + fx.casterHx * 32 - camX + 16;
      const cy0 = vp.y + fx.casterHy * 32 - camY + 16;
      ctx.strokeStyle = `rgba(255, 240, 120, ${1 - fx.tick / 10})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx0, cy0, 10 + fx.tick * 1.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const pt of targets) {
      const tx = vp.x + pt.hx * 32 - camX;
      const ty = vp.y + pt.hy * 32 - camY;
      const cx = tx + 16;
      const cy = ty + 16;

      if (fx.element === 'fire') {
        const shakeX = tier >= 2 ? Math.round(Math.sin(fx.tick * 1.8) * tier) : 0;
        const sc = tier >= 3 ? 1.32 : tier === 2 ? 1.18 : 1.05;
        const sz = Math.round(32 * sc);
        const off = Math.round((sz - 32) / 2);
        // Authentic 1995 REKO3 Row 41 4K blazing fire frames from units_hexzchr_hd.png!
        if (unitSpriteImg) {
          const uScale = unitSpriteImg.width / 128;
          const fFr = Math.floor(fx.tick / 4) % 2;
          const fb = fFr * 64;
          const sy = 41 * 16 * uScale;
          ctx.drawImage(unitSpriteImg, fb * uScale, sy, 32 * uScale, 16 * uScale, tx - off + shakeX, ty - off, sz, Math.round(sz / 2));
          ctx.drawImage(unitSpriteImg, (fb + 32) * uScale, sy, 32 * uScale, 16 * uScale, tx - off + shakeX, ty - off + Math.round(sz / 2), sz, Math.round(sz / 2));
        } else if (specialSpritesImg) {
          const fFr = Math.floor(fx.tick / 4) % 2;
          ctx.drawImage(specialSpritesImg, fFr * 32, 3 * 32, 32, 32, tx - off + shakeX, ty - off, sz, sz);
        }
        // Rising embers & warm fire glow
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18 + tier * 6);
        fg.addColorStop(0, 'rgba(255, 220, 90, 0.55)');
        fg.addColorStop(0.6, 'rgba(255, 95, 20, 0.25)');
        fg.addColorStop(1, 'rgba(255, 40, 0, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(cx - 28, cy - 28, 56, 56);
        for (let i = 0; i < 4 + tier * 2; i++) {
          const ex = cx + Math.sin(fx.tick * 0.35 + i * 1.7) * (10 + tier * 3);
          const ey = ty + 28 - ((fx.tick * 2 + i * 7) % 34);
          ctx.fillStyle = i % 2 === 0 ? '#ffee66' : '#ff6622';
          ctx.fillRect(ex - 1, ey - 1, 3, 3);
        }
        ctx.restore();
      } else if (fx.element === 'water') {
        const sc = tier >= 3 ? 1.3 : tier === 2 ? 1.15 : 1.05;
        const sz = Math.round(32 * sc);
        const off = Math.round((sz - 32) / 2);
        // Authentic 1995 REKO3 Row 42 4K surging flood wave frames from units_hexzchr_hd.png!
        if (unitSpriteImg) {
          const uScale = unitSpriteImg.width / 128;
          const wFr = Math.floor(fx.tick / 4) % 2;
          const fb = wFr * 64;
          const sy = 42 * 16 * uScale;
          ctx.drawImage(unitSpriteImg, fb * uScale, sy, 32 * uScale, 16 * uScale, tx - off, ty - off, sz, Math.round(sz / 2));
          ctx.drawImage(unitSpriteImg, (fb + 32) * uScale, sy, 32 * uScale, 16 * uScale, tx - off, ty - off + Math.round(sz / 2), sz, Math.round(sz / 2));
        } else if (specialSpritesImg) {
          const wFr = Math.floor(fx.tick / 5) % 2;
          ctx.drawImage(specialSpritesImg, wFr * 32, 4 * 32, 32, 32, tx - off, ty - off, sz, sz);
        }
        ctx.strokeStyle = 'rgba(90,210,255,0.85)';
        ctx.lineWidth = tier >= 2 ? 2.5 : 1.8;
        for (let r = 0; r < tier + 1; r++) {
          const rad = ((fx.tick * 2 + r * 10) % 26) + 5;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 6, rad, rad * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (fx.element === 'rock') {
        const count = 4 + tier * 2;
        for (let i = 0; i < count; i++) {
          const prog = Math.min(1, t * 1.45 - (i % 3) * 0.12);
          if (prog < 0) continue;
          const rx = tx + 4 + ((i * 11) % 22);
          const ry = ty - 34 + prog * 48 + (i % 2) * 5;
          const bSize = tier >= 2 ? 10 : 8;
          ctx.fillStyle = '#5a432d';
          ctx.fillRect(rx - 1, ry - 1, bSize + 2, bSize + 2);
          ctx.fillStyle = '#8b6a48';
          ctx.fillRect(rx, ry, bSize, bSize);
          ctx.fillStyle = '#c8aa82';
          ctx.fillRect(rx + 2, ry + 1, Math.max(2, bSize - 5), Math.max(2, bSize - 5));
        }
        if (t > 0.55) {
          const dustAlpha = Math.max(0, (1 - t) * 2.1);
          ctx.fillStyle = `rgba(215, 195, 165, ${dustAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 10, 14 * t + 6, 6 * t + 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (fx.element === 'morale_down') {
        // Authentic REKO3 牽制/挑撥/欺壓: blue/cyan downward morale-drain arrows & gloom aura!
        ctx.fillStyle = `rgba(40, 120, 220, ${(0.35 * Math.sin(t * Math.PI)).toFixed(2)})`;
        ctx.fillRect(tx, ty, 32, 32);
        for (let i = 0; i < 4; i++) {
          const ax = tx + 5 + i * 7;
          const ay = ty + ((fx.tick * 2 + i * 8) % 28);
          ctx.fillStyle = i % 2 === 0 ? '#66ccff' : '#3388ff';
          ctx.fillRect(ax + 1, ay - 5, 2, 7);
          ctx.fillRect(ax - 1, ay + 1, 6, 2);
          ctx.fillRect(ax + 1, ay + 3, 2, 2);
        }
      } else if (fx.element === 'confuse') {
        // Authentic REKO3 假情報/偽兵/偽裝: 4x HD-2D Row 44 tumbling dust flash + dizzy swirl!
        if (fx.tick > fx.maxTick * 0.45) {
          const cFr = Math.floor(fx.tick / 5) % 2;
          ctx.globalAlpha = 0.88;
          if (unitSpriteImg) {
            const uScale = unitSpriteImg.width / 128;
            const cFb = cFr * 64;
            const cSy = 44 * 16 * uScale;
            ctx.drawImage(unitSpriteImg, cFb * uScale, cSy, 32 * uScale, 16 * uScale, tx, ty, 32, 16);
            ctx.drawImage(unitSpriteImg, (cFb + 32) * uScale, cSy, 32 * uScale, 16 * uScale, tx, ty + 16, 32, 16);
          } else if (specialSpritesImg) {
            ctx.drawImage(specialSpritesImg, cFr * 32, 6 * 32, 32, 32, tx, ty, 32, 32);
          }
          ctx.globalAlpha = 1;
        }
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + fx.tick * 0.32;
          ctx.fillStyle = i % 2 === 0 ? '#ee77ff' : '#ffe860';
          ctx.fillRect(cx + Math.cos(ang) * 13 - 2, cy - 8 + Math.sin(ang) * 5 - 2, 4, 4);
        }
      } else if (fx.element === 'morale_up' || fx.element === 'morale_up_all' || fx.element === 'inspire' || fx.element === 'inspire_all') {
        // Authentic REKO3 激勵/支援/鼓舞: expanding golden morale ring + rising gold sparks!
        ctx.strokeStyle = `rgba(255, 224, 80, ${(1 - t * 0.5).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 6 + t * 22, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const sx = tx + 5 + i * 6;
          const sy = ty + 28 - ((fx.tick * 2 + i * 6) % 28);
          ctx.fillStyle = '#ffee66';
          ctx.fillRect(sx, sy, 3, 5);
        }
      } else if (fx.element === 'heal_morale' || fx.element === 'heal_morale_all') {
        // Authentic REKO3 看護/治癒/救命: dual emerald HP + golden morale light pillars!
        ctx.strokeStyle = 'rgba(100,255,150,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 6 + t * 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,220,80,0.9)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4 + t * 14, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const sx = tx + 4 + i * 5;
          const sy = ty + 30 - ((fx.tick * 2 + i * 5) % 30);
          ctx.fillStyle = i % 2 === 0 ? '#66ff99' : '#ffdd55';
          ctx.fillRect(sx, sy, 3, 6);
        }
      } else {
        // Authentic REKO3 援助/補給/救濟/大援助/大補給/大救濟: emerald rising light pillars!
        ctx.strokeStyle = `rgba(90,255,150,${(1 - t * 0.45).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 7 + t * 20, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const sx = tx + 5 + i * 6;
          const sy = ty + 30 - ((fx.tick * 2 + i * 6) % 30);
          ctx.fillStyle = '#88ffaa';
          ctx.fillRect(sx, sy, 3, 7);
        }
      }
    }

    // Authentic MAIN.EXE @ 0x3ada3 chant banner during initial cast frames
    if (fx.chantText && fx.tick < 20) {
      const bw = Math.min(260, Math.max(132, fx.chantText.length * 13 + 22));
      const bx = vp.x + Math.floor((vp.w - bw) / 2);
      const by = vp.y + 10;
      this.drawKoeiPopup(bx, by, bw, 24);
      this.drawText(fx.chantText, bx + 11, by + 5, UI_COLORS.TEXT_YELLOW, 12);
    }
    ctx.restore();
  }

  _getMinimapTerrainCanvas(engine, tilesetImg) {
    const key = `${engine.map.id}_${tilesetImg?.src || ''}`;
    if (this._minimapCache && this._minimapCache.key === key) {
      return this._minimapCache.canvas;
    }
    const { map } = engine;
    const c = document.createElement('canvas');
    // Render crisp miniature of actual battlefield tileset (4px per 16px tile)
    const tilePx = 4;
    c.width = map.w * tilePx;
    c.height = map.h * tilePx;
    const mctx = c.getContext('2d');
    mctx.imageSmoothingEnabled = true;
    const srcTile = tilesetImg ? Math.floor(tilesetImg.width / 16) : 16;
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        const tid = map.tiles[ty * map.w + tx];
        if (tilesetImg) {
          mctx.drawImage(
            tilesetImg,
            (tid % 16) * srcTile,
            Math.floor(tid / 16) * srcTile,
            srcTile,
            srcTile,
            tx * tilePx,
            ty * tilePx,
            tilePx,
            tilePx
          );
        }
      }
    }
    this._minimapCache = { key, canvas: c };
    return c;
  }

  /**
   * Permanent Bottom-Right Detailed Live Minimap (原版右下角真實地形微縮圖 — 保留羊皮紙底框、支援點擊／拖曳跳轉鏡頭).
   */
  drawLiveMinimap(engine, camX, camY, tick = 0, tilesetImg = null) {
    if (!engine || !engine.map) return null;
    const box = LAYOUT.MINIMAP_BOX || { x: 448, y: 282, w: 176, h: 100 };
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const cols = engine.cols;
    const rows = engine.rows;

    const pad = 6;
    const cell = Math.min((box.w - pad * 2) / cols, (box.h - pad * 2) / rows);
    const mw = Math.round(cols * cell);
    const mh = Math.round(rows * cell);
    const ox = box.x + Math.floor((box.w - mw) / 2);
    const oy = box.y + Math.floor((box.h - mh) / 2);

    // Draw detailed real-tileset miniature directly on the parchment scroll (no ugly black box!)
    if (tilesetImg) {
      const miniCanvas = this._getMinimapTerrainCanvas(engine, tilesetImg);
      ctx.drawImage(miniCanvas, 0, 0, miniCanvas.width, miniCanvas.height, ox, oy, mw, mh);
    }

    // Authentic 1995 REKO3 faction colors: RED = 我軍 (Player), GREEN = 友軍 (Ally), BLUE = 敵軍 (Enemy)!
    const blink = Math.floor(tick / 14) % 2 === 0;
    const dotSize = Math.max(3, Math.round(cell * 0.95));
    for (const u of engine.units) {
      if (!u.alive) continue;
      ctx.fillStyle = '#000000';
      ctx.fillRect(ox + Math.round(u.hx * cell) - 0.5, oy + Math.round(u.hy * cell) - 0.5, dotSize + 1, dotSize + 1);
      ctx.fillStyle =
        u.faction === 'player'
          ? blink ? '#ff4433' : '#dd1810'
          : u.faction === 'ally'
            ? '#44ff88'
            : '#3388ff';
      ctx.fillRect(ox + Math.round(u.hx * cell), oy + Math.round(u.hy * cell), dotSize, dotSize);
    }

    // Crisp 1995 yellow viewport frame
    ctx.strokeStyle = '#ffee44';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      ox + (camX / 32) * cell,
      oy + (camY / 32) * cell,
      Math.min(mw, (vp.w / 32) * cell),
      Math.min(mh, (vp.h / 32) * cell)
    );

    return { ox, oy, mw, mh, cell };
  }

  /**
   * Authentic 1995 REKO3 Centered Phase Transition Banner (劉備軍 / 友軍行動 / 敵軍行動) with smooth fade!
   */
  drawPhaseBanner(banner) {
    if (!banner) return;
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const t = banner.tick;
    const maxT = banner.maxTick || 36;
    const alpha = t < 5 ? t / 5 : t > maxT - 7 ? (maxT - t) / 7 : 1;
    if (alpha <= 0.01) return;
    // Authentic 1995 REKO3 top-right battlefield turn / recovery / movement notification box
    const textStr = banner.text || '';
    const bw = Math.min(vp.w - 16, Math.max(156, textStr.length * 13 + 24));
    const bh = 32;
    const bx = vp.x + vp.w - bw - 8;
    const by = vp.y + 8;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    this.drawKoeiPopup(bx, by, bw, bh);
    this.drawCenteredText(textStr, bx + bw / 2, by + 9, banner.color || UI_COLORS.TEXT_YELLOW, 13);
    ctx.restore();
  }

  /**
   * Authentic Battlefield Minimap Overlay (全域縮圖).
   */
  drawMinimapOverlay(engine, camX, camY, tick = 0) {
    const vp = LAYOUT.MAP_VIEW;
    const { ctx } = this;
    const cols = engine.cols;
    const rows = engine.rows;
    const cell = Math.max(4, Math.min(10, Math.floor(Math.min(340 / cols, 220 / rows))));
    const mw = cols * cell;
    const mh = rows * cell;
    const bx = vp.x + Math.floor((vp.w - mw - 36) / 2);
    const by = vp.y + Math.floor((vp.h - mh - 56) / 2);

    this.drawKoeiPopup(bx, by, mw + 36, mh + 56);
    this.drawText('── 戰場全域縮圖（點擊移動鏡頭 / 右鍵關閉）──', bx + 14, by + 10, UI_COLORS.TEXT_YELLOW, 12);

    const ox = bx + 18;
    const oy = by + 32;
    const colorFor = (a) => {
      if (a === 0x03 || a === 0x04) return '#2b6cb0';
      if (a === 0x0c) return '#b08952';
      if (a === 0x02) return '#276749';
      if (a === 0x05 || a === 0x0a) return '#7b5536';
      if (a === 0x06 || a === 0x07 || a === 0x08 || a === 0x0e || a === 0x10) return '#c8a862';
      return '#5a8f49';
    };
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        ctx.fillStyle = colorFor(engine.getTerrainAttr(x, y));
        ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      }
    }

    // Unit dots
    const blink = Math.floor(tick / 14) % 2 === 0;
    for (const u of engine.units) {
      if (!u.alive) continue;
      ctx.fillStyle = u.faction === 'player' ? (blink ? '#60b8ff' : '#2068ff') : u.faction === 'ally' ? '#50f0a0' : '#ff4040';
      ctx.fillRect(ox + u.hx * cell + 1, oy + u.hy * cell + 1, Math.max(3, cell - 1), Math.max(3, cell - 1));
    }

    // Current viewport box
    ctx.strokeStyle = '#ffe860';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      ox + (camX / 32) * cell,
      oy + (camY / 32) * cell,
      (vp.w / 32) * cell,
      (vp.h / 32) * cell
    );
    return { ox, oy, mw, mh, cell, bx, by, bw: mw + 36, bh: mh + 56 };
  }

  /**
   * Authentic Battlefield Unit Roster List Overlay (敵我部隊一覽表).
   */
  drawUnitListOverlay(engine, scrollOffset = 0) {
    const vp = LAYOUT.MAP_VIEW;
    const bx = vp.x + 20;
    const by = vp.y + 18;
    const bw = vp.w - 40;
    const bh = vp.h - 36;
    this.drawKoeiPopup(bx, by, bw, bh);
    this.drawText('── 敵我部隊一覽表（點擊武將定位 / 點空白處關閉）──', bx + 16, by + 10, UI_COLORS.TEXT_YELLOW, 12);

    const alive = engine.units.filter((u) => u.alive);
    const maxRows = 11;
    const slice = alive.slice(scrollOffset, scrollOffset + maxRows);
    let y = by + 34;
    for (const u of slice) {
      const fTag = u.faction === 'player' ? '我' : u.faction === 'ally' ? '友' : '敵';
      const col = u.faction === 'player' ? UI_COLORS.TEXT_CYAN : u.faction === 'ally' ? UI_COLORS.TEXT_GREEN : '#ff8877';
      const status = u.confused ? '混亂' : u.acted ? '已動' : '待機';
      this.drawText(
        `[${fTag}] ${u.general.name.padEnd(4, '　')} ${u.classDef.name.padEnd(4, '　')} Lv.${String(u.level).padStart(2, ' ')}  兵${String(u.hp).padStart(4, ' ')}/${u.maxHp}  策${u.mp}  ${status}`,
        bx + 16,
        y,
        col,
        11
      );
      y += 22;
    }
    // Authentic 1995 REKO3 Right-Panel Ally/Enemy Unit List (matches Screenshot #3!)
    return { bx, by, bw, bh, slice };
  }

  drawRightPanelList(engine, mode, page = 0) {
    const r = LAYOUT.RIGHT_PANEL;
    const { ctx } = this;
    ctx.fillStyle = '#081430';
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Authentic 1995 MAIN.EXE: KEEP retreated/defeated units in the Ally/Enemy list!
    const list = engine.units.filter((u) => {
      if (mode === 'ALLY_LIST') return u.faction === 'player' || u.faction === 'ally';
      return u.faction === 'enemy';
    });

    const pageSize = 8;
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    const curPage = Math.max(0, Math.min(page, totalPages - 1));
    const shown = list.slice(curPage * pageSize, (curPage + 1) * pageSize);
    let y = r.y + 8;
    for (const u of shown) {
      if (!u.alive) {
        this.drawText(u.general.name, r.x + 8, y, '#e86030', 13);
        this.drawText('-撤離戰場-', r.x + 74, y + 1, '#e86030', 11);
        y += 20;
        continue;
      }
      // Authentic 1995 DOSBox live capture (final_step_2702.png): Player=white, Ally=bright yellow (#ffee44), Enemy=sky-blue!
      const baseNameCol = u.faction === 'player' ? '#ffffff' : u.faction === 'ally' ? '#ffee44' : '#99ccff';
      // Authentic 1995 DOSBox live capture (final_step_280.png): acted player units turn light sky-blue with NO extra 「完」 tag!
      const nameColor = u.acted ? '#77b8ff' : baseNameCol;
      this.drawText(u.general.name, r.x + 8, y, nameColor, 13);
      const barX = r.x + 68;
      const barW = 92;
      const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
      ctx.fillStyle = '#182848';
      ctx.fillRect(barX, y + 2, barW, 12);
      ctx.fillStyle = u.confused ? '#aa44cc' : u.faction === 'enemy' ? '#3388dd' : '#28c878';
      ctx.fillRect(barX, y + 2, Math.round(barW * ratio), 12);
      const hpStr = u.confused ? '  混亂中' : u.paralyzed ? '  麻痺中' : `${String(u.hp).padStart(4, ' ')}/${u.maxHp}`;
      this.drawText(hpStr, barX + 4, y + 1, '#ffffff', 11);
      y += 20;
    }
    if (totalPages > 1) {
      const py = r.y + r.h - 20;
      this.drawText('▲上頁', r.x + 12, py, curPage > 0 ? '#ffee66' : '#556677', 11);
      this.drawText(`${curPage + 1}/${totalPages}`, r.x + 76, py, '#ffffff', 11);
      this.drawText('下頁▼', r.x + 122, py, curPage < totalPages - 1 ? '#ffee66' : '#556677', 11);
    }
    return { x: r.x, y: r.y, w: r.w, h: r.h, items: shown, curPage, totalPages };
  }
}
