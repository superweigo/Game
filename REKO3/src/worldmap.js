import { UI_COLORS } from './constants.js';
import { CAMP_LAYOUT } from './camp.js';
import { WORLD_ROUTES } from './world_routes.js';

// Legacy hand-drawn routes (overridden below by pixel-exact MMAP.R3 road traces)
const LEGACY_ROAD_ROUTES = {
  // Stage 0: 陳留 (624,872) → follows road south-west around mountain → 汜水關 (496,1040)
  0: {
    fromName: '陳留',
    toName: '汜水關',
    waypoints: [
      { x: 624, y: 872 },
      { x: 608, y: 920 },
      { x: 586, y: 976 },
      { x: 556, y: 1020 },
      { x: 496, y: 1040 },
    ],
  },
  // Stage 1: 汜水關 (496,1040) → follows road west along southern ridge → 虎牢關 (208,972)
  1: {
    fromName: '汜水關',
    toName: '虎牢關',
    waypoints: [
      { x: 496, y: 1040 },
      { x: 420, y: 1044 },
      { x: 356, y: 1018 },
      { x: 288, y: 988 },
      { x: 208, y: 972 },
    ],
  },
  // Ch1: 虎牢關 → 界橋 (976,416) following Yellow River bridge road
  ch1_early: {
    fromName: '陳留',
    toName: '界橋',
    waypoints: [
      { x: 624, y: 872 },
      { x: 622, y: 740 },
      { x: 644, y: 656 },
      { x: 750, y: 604 },
      { x: 842, y: 520 },
      { x: 920, y: 460 },
      { x: 976, y: 416 },
    ],
  },
  // Ch1 mid: 界橋 → 徐州
  ch1_mid: {
    fromName: '界橋',
    toName: '徐州',
    waypoints: [
      { x: 976, y: 416 },
      { x: 1084, y: 448 },
      { x: 1228, y: 528 },
      { x: 1244, y: 632 },
      { x: 1296, y: 760 },
    ],
  },
  // Ch1 late: 徐州 → 下邳
  ch1_late: {
    fromName: '徐州',
    toName: '下邳',
    waypoints: [
      { x: 1296, y: 760 },
      { x: 1280, y: 860 },
      { x: 1320, y: 956 },
      { x: 1360, y: 1040 },
    ],
  },
  // Ch2: 新野 → 博望坡 → 長坂坡
  ch2: {
    fromName: '新野',
    toName: '博望坡',
    waypoints: [
      { x: 776, y: 1440 },
      { x: 824, y: 1316 },
      { x: 912, y: 1188 },
      { x: 1040, y: 1040 },
      { x: 1170, y: 944 },
    ],
  },
  // Ch3: 荊州 → 成都 / 漢中
  ch3: {
    fromName: '荊州',
    toName: '益州',
    waypoints: [
      { x: 776, y: 1440 },
      { x: 620, y: 1380 },
      { x: 584, y: 1216 },
      { x: 496, y: 1040 },
      { x: 208, y: 972 },
    ],
  },
  // Ch4: 北伐許昌 → 洛陽 → 鄴城
  ch4: {
    fromName: '許昌',
    toName: '鄴城',
    waypoints: [
      { x: 584, y: 1216 },
      { x: 608, y: 1060 },
      { x: 624, y: 872 },
      { x: 622, y: 740 },
      { x: 584, y: 560 },
    ],
  },
};

// Pixel-exact routes traced along MMAP.R3 road tiles (0 off-road waypoints)
const ROAD_ROUTES = { ...LEGACY_ROAD_ROUTES, ...WORLD_ROUTES };

function getMarchRoute(stageIndex, stageTitle) {
  let base;
  if (stageIndex === 0) base = ROAD_ROUTES[0];
  else if (stageIndex === 1) base = ROAD_ROUTES[1];
  else if (stageIndex <= 5) base = ROAD_ROUTES.ch1_early;
  else if (stageIndex <= 10) base = ROAD_ROUTES.ch1_mid;
  else if (stageIndex <= 17) base = ROAD_ROUTES.ch1_late;
  else if (stageIndex <= 27) base = ROAD_ROUTES.ch2;
  else if (stageIndex <= 44) base = ROAD_ROUTES.ch3;
  else base = ROAD_ROUTES.ch4;
  return { ...base, label: stageTitle };
}

function samplePolyline(pts, t) {
  if (!pts || pts.length === 0) return { x: 624, y: 872 };
  if (pts.length === 1) return pts[0];
  let total = 0;
  const lens = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    lens.push(d);
    total += d;
  }
  let target = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (target <= lens[i] || i === lens.length - 1) {
      const segT = lens[i] > 0 ? target / lens[i] : 0;
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * segT,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * segT,
      };
    }
    target -= lens[i];
  }
  return pts[pts.length - 1];
}

export class WorldMapController {
  constructor(audio, getFace, generals) {
    this.audio = audio;
    this.getFace = getFace;
    this.generals = generals;
    this.active = false;
    this.route = null;
    this.progress = 0;
    this.tick = 0;
    this.onComplete = null;
    this.durationFrames = 140;
  }

  startMarch(stageIndex, stageTitle, onComplete) {
    this.stageIndex = stageIndex;
    this.route = getMarchRoute(stageIndex, stageTitle);
    this.progress = 0;
    this.tick = 0;
    this.active = true;
    this.onComplete = onComplete;
    this.durationFrames = stageIndex === 1 ? 220 : 140;
  }

  skip() {
    if (!this.active) return;
    this.active = false;
    const cb = this.onComplete;
    this.onComplete = null;
    if (cb) cb();
  }

  update() {
    if (!this.active) return;
    this.tick++;
    this.progress = Math.min(1, this.tick / this.durationFrames);
    if (this.tick % 14 === 1 && this.progress < 0.96) {
      this.audio?.sfxStep();
    }
    if (this.tick >= this.durationFrames + 22) {
      this.skip();
    }
  }

  render(renderer, campFrameImg, worldMapImg, unitSpritesImg, campGold, liuBeiLevel = 1) {
    if (!this.route) return;
    const { ctx } = renderer;
    renderer.clear();

    const mv = CAMP_LAYOUT.MAIN_VIEW;
    const pos = samplePolyline(this.route.waypoints, this.progress);

    // Smooth camera tracking along the real winding road (matches 1995 Screenshot #1!)
    const mapW = worldMapImg ? worldMapImg.width : 1536;
    const mapH = worldMapImg ? worldMapImg.height : 1536;
    const camX = Math.max(0, Math.min(mapW - 512, Math.round(pos.x - 256)));
    const camY = Math.max(0, Math.min(mapH - 320, Math.round(pos.y - 160)));

    ctx.save();
    ctx.beginPath();
    ctx.rect(mv.x + 1, mv.y + 1, 512, 320);
    ctx.clip();

    if (worldMapImg) {
      ctx.drawImage(worldMapImg, camX, camY, 512, 320, mv.x + 1, mv.y + 1, 512, 320);
    } else {
      ctx.fillStyle = '#3a2b1c';
      ctx.fillRect(mv.x + 1, mv.y + 1, 512, 320);
    }

    // Draw authentic 4-soldier marching formation along the winding road
    const drawSquadAt = (px, py, rowIdx) => {
      if (!unitSpritesImg) return;
      const uScale = Math.max(1, Math.round(unitSpritesImg.width / 128));
      const frameBase = Math.floor(this.tick / 7) % 2 === 0 ? 0 : 64;
      const sy = rowIdx * 16 * uScale;
      for (const f of [{ dx: -10, dy: -8 }, { dx: 6, dy: -8 }, { dx: -10, dy: 4 }, { dx: 6, dy: 4 }]) {
        ctx.drawImage(unitSpritesImg, frameBase * uScale, sy, 32 * uScale, 16 * uScale, px + f.dx - 12, py + f.dy - 20, 24, 12);
        ctx.drawImage(unitSpritesImg, (frameBase + 32) * uScale, sy, 32 * uScale, 16 * uScale, px + f.dx - 12, py + f.dy - 8, 24, 12);
      }
    };

    // Authentic SNR0D.R3 Scene 6: After Sishui Pass victory, enemy flees to Hulao Pass & Zhang Fei charges ahead!
    if (this.stageIndex === 1) {
      const enemyPos = samplePolyline(this.route.waypoints, Math.min(1, this.progress * 1.25 + 0.18));
      const zhangPos = samplePolyline(this.route.waypoints, Math.min(1, this.progress * 1.15 + 0.08));
      drawSquadAt(Math.round(mv.x + 1 + enemyPos.x - camX), Math.round(mv.y + 1 + enemyPos.y - camY), 1);
      drawSquadAt(Math.round(mv.x + 1 + zhangPos.x - camX), Math.round(mv.y + 1 + zhangPos.y - camY), 0);
    }

    const ux = Math.round(mv.x + 1 + pos.x - camX);
    const uy = Math.round(mv.y + 1 + pos.y - camY);
    drawSquadAt(ux, uy, 0);

    ctx.restore();

    // Verbatim SNR0M.R3 Scene 6 pursuit dialogue banner during Stage 1 march
    if (this.stageIndex === 1) {
      const beat =
        this.progress < 0.34
          ? { gid: 1, name: '關羽', text: '敵人好像逃到了前面的虎牢關．大哥，該怎麼辦？' }
          : this.progress < 0.68
            ? { gid: 2, name: '張飛', text: '說什麼呀？現在當然是乘勝追擊了，我去！' }
            : { gid: 0, name: '劉備', text: '沒辦法，好！跟上張飛！' };
      const bx = mv.x + 36;
      const by = mv.y + 12;
      const bw = mv.w - 72;
      const bh = 86;
      renderer.drawKoeiPopup(bx, by, bw, bh);
      const face = this.getFace(this.generals[beat.gid]?.faceId);
      const textX = face ? bx + 80 : bx + 16;
      if (face) {
        ctx.drawImage(face, 0, 0, face.width, face.height, bx + 12, by + 10, 54, 66);
        ctx.strokeStyle = '#88ccff';
        ctx.strokeRect(bx + 12, by + 10, 54, 66);
      }
      renderer.drawText(beat.name, textX, by + 14, UI_COLORS.TEXT_WHITE, 14);
      renderer.drawWrappedText(beat.text, textX, by + 36, bx + bw - textX - 14, 19, UI_COLORS.TEXT_WHITE, 13, 2);
    }

    // Top-right Liu Bei portrait + authentic golden dragon camp frame (exact match to Screenshot #1!)
    const pb = CAMP_LAYOUT.PORTRAIT_BOX;
    const liuFace = this.getFace(this.generals[0].faceId);
    if (liuFace) {
      ctx.drawImage(liuFace, 0, 0, liuFace.width, liuFace.height, pb.x + 2, pb.y + 2, pb.w - 4, pb.h - 4);
    }
    renderer.drawBattleFrame(campFrameImg);

    renderer.drawText(String(campGold), 574, 136, UI_COLORS.TEXT_YELLOW, 12);
    renderer.drawText(String(liuBeiLevel), 584, 160, UI_COLORS.TEXT_WHITE, 12);
    renderer.drawText(this.route.toName, 574, 200, UI_COLORS.TEXT_CYAN, 11);
    renderer.drawText(`${this.route.label}（點擊立即開戰）`, 24, 360, UI_COLORS.TEXT_WHITE, 12);
  }
}
