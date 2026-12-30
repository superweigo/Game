/**
 * DFORCE Web Remake - Canvas 2D Tactical Map & Sprite Renderer
 */

const TILE_PX = 24;

export class MapRenderer {
  constructor(canvas, loader, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.loader = loader;
    this.engine = engine;

    this.scale = 2; // 24px -> 48px crisp pixel rendering
    this.camX = 0;
    this.camY = 0;
    this.tilesetImg = null;
    this.chrImg = null;
    this.stautImg = null;
    this.pauseImg = null;
    this.fireImg = null;
    this.markImg = null;
    this.icon16Img = null;
    this.paused = false;
    this.showGrid = true; // toggleable via 系統設定 -> 地圖網點
    this.showMinimap = false; // Authentic clean battlefield by default (toggle via 大地圖顯示 / M)

    this.hoverTile = { x: -1, y: -1 };
    this.selectedUnit = null;
    this.moveTiles = new Set();
    this.attackTiles = new Set();
    this.spellTiles = new Set();
    this.aoeTiles = new Set();
    this.dangerTiles = new Set();
    this.previewPath = [];
    this.floatTexts = [];
    this.spawnSparkles = [];
    this.animTime = 0;
    this.walkingAnim = null;
    this.edgeScrollDir = { x: 0, y: 0 }; // continuous mouse edge-scroll vector (-1..1)
  }

  async loadMapAssets(mapId) {
    const [ts, chr, staut, pause, fire, mark, icon16] = await Promise.all([
      this.loader.loadImage(this.loader.getMapTilesetRelPath(mapId)),
      this.loader.loadImage("images/sheets/chr.png"),
      this.loader.loadImage("images/sheets/staut.png"),
      this.loader.loadImage("images/sheets/pause.png"),
      this.loader.loadImage("images/sheets/fire.png"),
      this.loader.loadImage("images/sheets/mark.png"),
      this.loader.loadImage("images/sheets/16x16.png"),
    ]);
    this.tilesetImg = ts ? ts.img : null;
    this.chrImg = chr ? chr.img : null;
    this.stautImg = staut ? staut.img : null;
    this.pauseImg = pause ? pause.img : null;
    this.fireImg = fire ? fire.img : null;
    this.markImg = mark ? mark.img : null;
    this.icon16Img = icon16 ? icon16.img : null;
  }

  ensureTileVisible(tx, ty, marginTiles = 2) {
    if (!this.engine.map) return;
    const viewW = this.canvas.width / this.scale;
    const viewH = this.canvas.height / this.scale;
    const mapW = this.engine.map.width * TILE_PX;
    const mapH = this.engine.map.height * TILE_PX;
    const px = tx * TILE_PX;
    const py = ty * TILE_PX;
    const m = marginTiles * TILE_PX;

    if (px < this.camX + m) this.camX = px - m;
    else if (px + TILE_PX > this.camX + viewW - m) this.camX = px + TILE_PX - viewW + m;
    if (py < this.camY + m) this.camY = py - m;
    else if (py + TILE_PX > this.camY + viewH - m) this.camY = py + TILE_PX - viewH + m;

    this.camX = Math.max(0, Math.min(Math.max(0, mapW - viewW), this.camX));
    this.camY = Math.max(0, Math.min(Math.max(0, mapH - viewH), this.camY));
  }

  centerOnTile(tx, ty) {
    const viewW = this.canvas.width / this.scale;
    const viewH = this.canvas.height / this.scale;
    const mapW = this.engine.map.width * TILE_PX;
    const mapH = this.engine.map.height * TILE_PX;
    this.camX = Math.max(0, Math.min(Math.max(0, mapW - viewW), tx * TILE_PX + TILE_PX / 2 - viewW / 2));
    this.camY = Math.max(0, Math.min(Math.max(0, mapH - viewH), ty * TILE_PX + TILE_PX / 2 - viewH / 2));
  }

  panBy(dxScreen, dyScreen) {
    if (!this.engine.map) return;
    const viewW = this.canvas.width / this.scale;
    const viewH = this.canvas.height / this.scale;
    const mapW = this.engine.map.width * TILE_PX;
    const mapH = this.engine.map.height * TILE_PX;
    this.camX = Math.max(0, Math.min(Math.max(0, mapW - viewW), this.camX - dxScreen / this.scale));
    this.camY = Math.max(0, Math.min(Math.max(0, mapH - viewH), this.camY - dyScreen / this.scale));
  }

  screenToTile(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (this.canvas.width / rect.width);
    const sy = (clientY - rect.top) * (this.canvas.height / rect.height);
    const wx = sx / this.scale + this.camX;
    const wy = sy / this.scale + this.camY;
    return {
      x: Math.floor(wx / TILE_PX),
      y: Math.floor(wy / TILE_PX),
    };
  }

  addFloatText(tx, ty, text, color = "#ffe066") {
    this.floatTexts.push({
      wx: tx * TILE_PX + TILE_PX / 2,
      wy: ty * TILE_PX,
      text,
      color,
      life: 1.1,
      maxLife: 1.1,
    });
  }

  animateWalk(unit, path) {
    return new Promise((resolve) => {
      if (!path || path.length <= 1) {
        if (path && path.length === 1) {
          unit.x = path[0].x;
          unit.y = path[0].y;
        }
        resolve();
        return;
      }
      this.walkingAnim = { unit, path, segIdx: 0, t: 0, onDone: resolve };
    });
  }

  addSpawnSparkle(x, y) {
    this.spawnSparkles.push({ x, y, life: 0.42, maxLife: 0.42 });
  }

  update(dt) {
    this.animTime += dt;
    this.spawnSparkles = this.spawnSparkles.filter((sp) => {
      sp.life -= dt;
      return sp.life > 0;
    });

    // Continuous smooth camera edge-scrolling when mouse is near canvas border!
    if ((this.edgeScrollDir.x !== 0 || this.edgeScrollDir.y !== 0) && this.engine.map) {
      const speedPx = 220 * dt; // pixels per second in native map coords
      const viewW = this.canvas.width / this.scale;
      const viewH = this.canvas.height / this.scale;
      const mapW = this.engine.map.width * TILE_PX;
      const mapH = this.engine.map.height * TILE_PX;
      this.camX = Math.max(0, Math.min(Math.max(0, mapW - viewW), this.camX + this.edgeScrollDir.x * speedPx));
      this.camY = Math.max(0, Math.min(Math.max(0, mapH - viewH), this.camY + this.edgeScrollDir.y * speedPx));
    }

    if (this.walkingAnim) {
      const wa = this.walkingAnim;
      wa.t += dt * 7.5;
      while (wa.t >= 1 && wa.segIdx < wa.path.length - 1) {
        wa.t -= 1;
        wa.segIdx++;
      }
      if (wa.segIdx >= wa.path.length - 1) {
        const last = wa.path[wa.path.length - 1];
        wa.unit.x = last.x;
        wa.unit.y = last.y;
        const done = wa.onDone;
        this.walkingAnim = null;
        done();
      } else {
        const a = wa.path[wa.segIdx];
        const b = wa.path[wa.segIdx + 1];
        if (b.x > a.x) wa.unit.facing = 3;
        else if (b.x < a.x) wa.unit.facing = 1;
        else if (b.y > a.y) wa.unit.facing = 0;
        else if (b.y < a.y) wa.unit.facing = 2;
      }
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life -= dt;
      ft.wy -= dt * 16;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0b0e16";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    if (!this.engine.map) return;

    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.translate(-Math.floor(this.camX), -Math.floor(this.camY));

    const map = this.engine.map;
    const viewW = this.canvas.width / this.scale;
    const viewH = this.canvas.height / this.scale;
    const x0 = Math.max(0, Math.floor(this.camX / TILE_PX));
    const y0 = Math.max(0, Math.floor(this.camY / TILE_PX));
    const x1 = Math.min(map.width - 1, Math.ceil((this.camX + viewW) / TILE_PX));
    const y1 = Math.min(map.height - 1, Math.ceil((this.camY + viewH) / TILE_PX));

    // 1. Draw Map Tiles (104 tiles in 8x13 grid on map_XX.png)
    for (let y = y0; y <= y1; y++) {
      const row = map.grid[y];
      for (let x = x0; x <= x1; x++) {
        const tid = row[x];
        if (this.tilesetImg && tid < 104) {
          const sx = (tid % 8) * TILE_PX;
          const sy = Math.floor(tid / 8) * TILE_PX;
          ctx.drawImage(this.tilesetImg, sx, sy, TILE_PX, TILE_PX, x * TILE_PX, y * TILE_PX, TILE_PX, TILE_PX);
        } else {
          ctx.fillStyle = "#1b2838";
          ctx.fillRect(x * TILE_PX, y * TILE_PX, TILE_PX, TILE_PX);
        }
      }
    }

    // Subtle grid lines (toggleable via 系統設定 -> 地圖網點)
    if (this.showGrid) {
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 0.5;
      for (let y = y0; y <= y1 + 1; y++) {
        ctx.beginPath();
        ctx.moveTo(x0 * TILE_PX, y * TILE_PX);
        ctx.lineTo((x1 + 1) * TILE_PX, y * TILE_PX);
        ctx.stroke();
      }
      for (let x = x0; x <= x1 + 1; x++) {
        ctx.beginPath();
        ctx.moveTo(x * TILE_PX, y0 * TILE_PX);
        ctx.lineTo(x * TILE_PX, (y1 + 1) * TILE_PX);
        ctx.stroke();
      }
    }

    // 2. Highlight overlays (Move = blue, Attack = red, Spell = purple, AoE = amber)
    const pulse = 0.32 + 0.12 * Math.sin(this.animTime * 5);
    this._drawTileSet(ctx, this.moveTiles, `rgba(60, 145, 255, ${pulse})`, "rgba(120, 195, 255, 0.75)");
    this._drawTileSet(ctx, this.dangerTiles, "rgba(239, 68, 68, 0.24)", "rgba(248, 113, 113, 0.65)");
    this._drawTileSet(ctx, this.attackTiles, `rgba(255, 70, 70, ${pulse + 0.08})`, "rgba(255, 140, 140, 0.9)");
    this._drawTileSet(ctx, this.spellTiles, `rgba(175, 90, 255, ${pulse})`, "rgba(215, 160, 255, 0.8)");
    this._drawTileSet(ctx, this.aoeTiles, "rgba(255, 175, 45, 0.52)", "rgba(255, 230, 120, 0.95)");

    // 3. Path preview line
    if (this.previewPath.length > 1) {
      ctx.strokeStyle = "rgba(255, 235, 120, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < this.previewPath.length; i++) {
        const px = this.previewPath[i].x * TILE_PX + TILE_PX / 2;
        const py = this.previewPath[i].y * TILE_PX + TILE_PX / 2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // 3B. Draw Battlefield Treasure Chests (crisp pixel chest) & Animated Blue Magic Braziers (FIRE.BLK 24x24)
    if (this.engine.chests && this.engine.chests.length) {
      for (const ch of this.engine.chests) {
        const px = ch.x * TILE_PX;
        const py = ch.y * TILE_PX;
        // Crisp 16x14 pixel-art treasure chest
        ctx.fillStyle = "#3b2314";
        ctx.fillRect(px + 4, py + 6, 16, 12);
        ctx.fillStyle = ch.opened ? "#57534e" : "#b45309";
        ctx.fillRect(px + 5, py + 7, 14, 10);
        ctx.fillStyle = ch.opened ? "#78716c" : "#fbbf24";
        ctx.fillRect(px + 5, py + 7, 14, 4);
        ctx.fillStyle = ch.opened ? "#292524" : "#fef08a";
        ctx.fillRect(px + 10, py + 10, 4, 3);
        if (!ch.opened) {
          ctx.strokeStyle = `rgba(255, 242, 166, ${0.45 + 0.45 * Math.sin(this.animTime * 6)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 3, py + 5, 18, 14);
        }
      }
    }

    // Animated FIRE.BLK blue magic flame (216x48 = 9 cols x 2 rows of 24x24; row 1 cols 3..7 = blue flame)
    const bossUnit = this.engine.units
      .filter((u) => u.faction === "enemy" && u.alive)
      .sort((a, b) => b.level - a.level || b.hpMax - a.hpMax)[0];
    if (bossUnit && this.fireImg) {
      const fCol = 3 + (Math.floor(this.animTime * 6) % 5);
      const bx1 = Math.max(0, bossUnit.x - 1) * TILE_PX;
      const bx2 = Math.min(map.width - 1, bossUnit.x + 1) * TILE_PX;
      const by = bossUnit.y * TILE_PX;
      ctx.drawImage(this.fireImg, fCol * 24, 24, 24, 24, bx1 + 3, by + 2, 18, 18);
      ctx.drawImage(this.fireImg, (3 + ((fCol + 2) % 5)) * 24, 24, 24, 24, bx2 + 3, by + 2, 18, 18);
    }

    // 4. Units (sorted by Y for clean overlap; skip unspawned units during 1-by-1 opening placement!)
    const aliveUnits = this.engine.units.filter((u) => u.alive && !u.hidden).sort((a, b) => a.y - b.y);
    const frameToggle = Math.floor(this.animTime * 3.5) % 2;

    for (const u of aliveUnits) {
      let drawX = u.x * TILE_PX;
      let drawY = u.y * TILE_PX;
      if (this.walkingAnim && this.walkingAnim.unit.uid === u.uid) {
        const wa = this.walkingAnim;
        const a = wa.path[wa.segIdx];
        const b = wa.path[Math.min(wa.path.length - 1, wa.segIdx + 1)];
        drawX = (a.x + (b.x - a.x) * wa.t) * TILE_PX;
        drawY = (a.y + (b.y - a.y) * wa.t) * TILE_PX;
      }

      // Faction ground ring
      ctx.fillStyle = u.faction === "ally" ? "rgba(56, 161, 255, 0.45)" : "rgba(235, 65, 65, 0.45)";
      ctx.beginPath();
      ctx.ellipse(drawX + TILE_PX / 2, drawY + TILE_PX - 3, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw CHR.BLK sprite (97 rows x 10 cols of 24x24)
      ctx.save();
      if (u.acted && u.faction === "ally") {
        ctx.filter = "grayscale(70%) brightness(75%)";
      }
      if (this.chrImg) {
        const row = Math.min(96, Math.max(0, u.charId));
        const col = Math.min(9, (u.facing % 4) * 2 + frameToggle);
        ctx.drawImage(this.chrImg, col * TILE_PX, row * TILE_PX, TILE_PX, TILE_PX, drawX, drawY - 2, TILE_PX, TILE_PX);
      } else {
        ctx.fillStyle = u.faction === "ally" ? "#3b82f6" : "#ef4444";
        ctx.fillRect(drawX + 4, drawY + 4, 16, 16);
      }
      ctx.restore();

      // Mini HP bar
      const hpRatio = Math.max(0, Math.min(1, u.hp / Math.max(1, u.hpMax)));
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(drawX + 2, drawY + TILE_PX - 4, TILE_PX - 4, 3);
      ctx.fillStyle = u.faction === "ally" ? (hpRatio > 0.35 ? "#4ade80" : "#facc15") : "#f87171";
      ctx.fillRect(drawX + 2, drawY + TILE_PX - 4, Math.round((TILE_PX - 4) * hpRatio), 3);

      // Authentic 16X16.BLK status badges (160x16 = 10x 16x16: 0=Sleep, 1=Blind, 2=Silence, 3=Poison/Paralyze)
      if (this.icon16Img) {
        let iconIdx = -1;
        if (u.sleepTurns > 0) iconIdx = 0;
        else if (u.blindTurns > 0) iconIdx = 1;
        else if (u.silenceTurns > 0) iconIdx = 2;
        else if (u.poisonTurns > 0 || u.paralyzeTurns > 0) iconIdx = 3;
        if (iconIdx >= 0) {
          ctx.drawImage(this.icon16Img, iconIdx * 16, 0, 16, 16, drawX + 12, drawY - 4, 12, 12);
        }
      }

      // Faction leader / Boss emblem from MARK.BLK (single 8x8 sprite!)
      if (this.markImg && (u.charId === this.engine.getHeroCharId() || (bossUnit && u.uid === bossUnit.uid))) {
        ctx.drawImage(this.markImg, 0, 0, 8, 8, drawX + 1, drawY - 4, 8, 8);
      }

      // Selected highlight box
      if (this.selectedUnit && this.selectedUnit.uid === u.uid) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(drawX + 0.5, drawY + 0.5, TILE_PX - 1, TILE_PX - 1);
      }
    }

    // 4B. Authentic 1995 Golden 4-Point Star Spawn Flash (matches Screenshot 1!)
    for (const sp of this.spawnSparkles) {
      const t = sp.life / sp.maxLife;
      const cx = sp.x * TILE_PX + 12;
      const cy = sp.y * TILE_PX + 12;
      const rOuter = 6 + (1 - t) * 10;
      const rInner = Math.max(2, rOuter * 0.34);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.fillStyle = "#fff4a8";
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? rOuter : rInner;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Authentic pulsing DOS corner-bracket tactical cursor
    if (
      this.hoverTile.x >= 0 &&
      this.hoverTile.y >= 0 &&
      this.hoverTile.x < map.width &&
      this.hoverTile.y < map.height
    ) {
      const cx = this.hoverTile.x * TILE_PX;
      const cy = this.hoverTile.y * TILE_PX;
      const b = 6;
      const pulseCol = Math.floor(this.animTime * 6) % 2 === 0 ? "#ffe878" : "#ffffff";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx + 0.5, cy + 0.5, TILE_PX - 1, TILE_PX - 1);
      ctx.strokeStyle = pulseCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // 4 crisp corner brackets
      ctx.moveTo(cx + 1, cy + b); ctx.lineTo(cx + 1, cy + 1); ctx.lineTo(cx + b, cy + 1);
      ctx.moveTo(cx + TILE_PX - b, cy + 1); ctx.lineTo(cx + TILE_PX - 1, cy + 1); ctx.lineTo(cx + TILE_PX - 1, cy + b);
      ctx.moveTo(cx + 1, cy + TILE_PX - b); ctx.lineTo(cx + 1, cy + TILE_PX - 1); ctx.lineTo(cx + b, cy + TILE_PX - 1);
      ctx.moveTo(cx + TILE_PX - b, cy + TILE_PX - 1); ctx.lineTo(cx + TILE_PX - 1, cy + TILE_PX - 1); ctx.lineTo(cx + TILE_PX - 1, cy + TILE_PX - b);
      ctx.stroke();
    }

    // 6. Floating damage / heal / level-up text
    ctx.font = "bold 10px 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    for (const ft of this.floatTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.fillStyle = "#000";
      ctx.fillText(ft.text, ft.wx + 1, ft.wy + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.wx, ft.wy);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 7. Tactical Minimap (MAP_BOX.BLK style) in top-left corner
    if (this.showMinimap) this._drawMinimap(ctx, map);

    // 8. Off-screen reachable tile directional arrows (shows player they can scroll!)
    this._drawOffscreenIndicators(ctx, x0, y0, x1, y1);

    // 9. Authentic DOS Pause Overlay when battle is paused [P]
    if (this.paused) {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.56)";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      const bx = this.canvas.width / 2 - 120, by = this.canvas.height / 2 - 34;
      ctx.fillStyle = "#1b7867";
      ctx.fillRect(bx, by, 240, 68);
      ctx.strokeStyle = "#d8cccc";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, 240, 68);
      ctx.font = "bold 18px PMingLiU, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff2a6";
      ctx.fillText("── 遊戲暫停 ──", this.canvas.width / 2, by + 30);
      ctx.font = "13px PMingLiU, serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("按 [P] 鍵繼續遊戲", this.canvas.width / 2, by + 54);
      ctx.restore();
    }
  }

  _drawOffscreenIndicators(ctx, x0, y0, x1, y1) {
    const activeSet = this.moveTiles.size ? this.moveTiles : this.attackTiles.size ? this.attackTiles : this.spellTiles;
    if (!activeSet || !activeSet.size) return;
    let hasL = false, hasR = false, hasU = false, hasD = false;
    for (const k of activeSet) {
      const [x, y] = k.split(",").map(Number);
      if (x < x0) hasL = true;
      if (x > x1) hasR = true;
      if (y < y0) hasU = true;
      if (y > y1) hasD = true;
    }
    const alpha = 0.65 + 0.35 * Math.sin(this.animTime * 7);
    ctx.save();
    ctx.fillStyle = `rgba(255, 242, 166, ${alpha})`;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const W = this.canvas.width, H = this.canvas.height;
    const drawArrow = (ch, x, y) => { ctx.strokeText(ch, x, y); ctx.fillText(ch, x, y); };
    if (hasL) drawArrow("◀", 18, H / 2);
    if (hasR) drawArrow("▶", W - 18, H / 2);
    if (hasU) drawArrow("▲", W / 2, 18);
    if (hasD) drawArrow("▼", W / 2, H - 18);
    ctx.restore();
  }

  _drawMinimap(ctx, map) {
    const pad = 10;
    const cell = 3;
    const mw = map.width * cell;
    const mh = map.height * cell;
    ctx.save();
    ctx.fillStyle = "rgba(8, 12, 22, 0.84)";
    ctx.fillRect(pad - 2, pad - 2, mw + 4, mh + 4);
    ctx.strokeStyle = "#c8a253";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad - 2, pad - 2, mw + 4, mh + 4);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const tt = this.engine.getTerrainType(x, y);
        ctx.fillStyle = tt >= 8 ? "#1e293b" : tt >= 5 ? "#475569" : tt >= 3 ? "#166534" : "#3f6212";
        ctx.fillRect(pad + x * cell, pad + y * cell, cell, cell);
      }
    }
    for (const u of this.engine.units) {
      if (!u.alive) continue;
      ctx.fillStyle = u.faction === "ally" ? "#38bdf8" : "#f87171";
      ctx.fillRect(pad + u.x * cell, pad + u.y * cell, cell, cell);
    }
    // Camera viewport box
    const vx = (this.camX / TILE_PX) * cell;
    const vy = (this.camY / TILE_PX) * cell;
    const vw = ((this.canvas.width / this.scale) / TILE_PX) * cell;
    const vh = ((this.canvas.height / this.scale) / TILE_PX) * cell;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + vx, pad + vy, Math.min(mw - vx, vw), Math.min(mh - vy, vh));
    ctx.restore();
  }

  _drawTileSet(ctx, tileSet, fill, stroke) {
    if (!tileSet || !tileSet.size) return;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.8;
    for (const key of tileSet) {
      const [x, y] = key.split(",").map(Number);
      ctx.fillRect(x * TILE_PX + 1, y * TILE_PX + 1, TILE_PX - 2, TILE_PX - 2);
      ctx.strokeRect(x * TILE_PX + 1, y * TILE_PX + 1, TILE_PX - 2, TILE_PX - 2);
    }
  }
}
