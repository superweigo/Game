import { LOGICAL_W, LOGICAL_H, LAYOUT } from './constants.js?v=33';
import { Reko3Renderer } from './renderer.js?v=78';
import { BattleEngine } from './engine/battle.js?v=72';
import { UNIT_CLASSES } from './engine/classes.js?v=40';
import { STRATEGIES, getLearnedStrategies } from './engine/strategies.js?v=38';
import { MID_BATTLE_EVENTS, RETREAT_ALLOWED_STAGES } from './engine/events.js?v=61';
import { STAGES } from './engine/stages.js?v=69';
import { CampController } from './camp.js?v=80';
import { WorldMapController } from './worldmap.js?v=53';
import { TitleEndingController, POST_HULAO_SCENES } from './title_ending.js?v=81';
import { CombatCloseupController, terrainToBgIndex } from './combat_closeup.js?v=83';
import { Reko3Audio } from './audio.js?v=33';
import { saveStore } from './save_store.js?v=33';

// Verbatim MAIN.EXE battle system message table (0x37ef4..0x3b08d)
const MAIN_BATTLE_TEXT = {
  dropAsk: '丟掉哪件？',
  brokenDrop: (name) => `因${name}已損壞，丟掉不要了．`,
  endTurnConfirm: '結束所有部隊的命令嗎？',
  retreatConfirm: `《總撤退嗎》
如撤退就返回本戰鬥開始狀態．`,
  retreatForbidden: '此狀況下不允許全軍撤退！',
  turnLimitRetreat: '戰鬥拖長了，所以要撤退．',
  defeatText: '劉備打了敗仗，復興漢室的夢想也成了泡影．',
  ambushShout: '時候到了，衝上去！',
  noAlliesInRange: '範圍內沒有我軍．',
  noEnemiesInRange: '攻擊範圍內沒有敵軍．',
  isEnemyUnit: '是敵方部隊．',
  cannotAttackAlly: '不能攻擊我方．',
  outOfRange: '不在範圍內．',
  outOfAttackRange: '不在攻擊範圍內．',
  tileOccupied: '已有部隊！',
  notInMoveRange: '不是在移動範圍裡．',
  notPlayerUnit: '不是我軍部隊．',
  cannotControl: '不能操作的部隊．',
  alreadyActed: '命令已執行完畢．',
  cannotHealMore: '不能再恢復兵力了！',
  strategyFailed: (name) => `${name}的計謀失敗了．計謀失敗了．`,
  noUsableStrategy: '沒有能用的計謀！',
  noMp: '策略值不夠．',
  rainNoFire: '雨天不能使用火攻！',
  alreadyConfused: '敵軍已經混亂．',
  cancelAmbushAsk: '解除奇襲嗎？',
  noUsableItems: '沒有能使用的道具．',
  bombUse: '用炸彈攻擊敵人．投擲炸彈．',
  attackWith: (name) => `用${name}攻擊敵人．`,
  terrainCond: '存在的場合才能使用．',
  confuseHint: '使敵人混亂．',
  moraleHint: '重挫敵人士氣．',
  healAreaHint: '恢復範圍內的部隊．',
  changeTerrainBlocked: '變換後的屬性在此地形不能移動，所以不能變換．',
  changeSameSeries: '不能變換成相同系列！',
  changePlayerBlocked: '玩家不能變換屬性．',
  changeLowLevel: '等級不夠！',
  changeWrongClass: '這種屬性不能使用！',
  changeTo: (cls) => `將部隊變成${cls}．將部隊變換成${cls}．`,
  aiModes: { charge: '攻擊最近敵', hold: '不動', noAttackMove: '無攻擊移動' },
  attackVerbs: { archer: '射擊', standard: '攻擊' },
  hpAndMorale: '兵力和士氣值',
  normalLabel: '標準',
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function main() {
  const canvas = document.getElementById('game');
  const renderer = new Reko3Renderer(canvas);

  const [
    maps, generals, allBattles, townData, storyCutscenes, musicTracks, opEdMusic, snrCompiled,
    tileset1, tileset2, unitSprites, specialSprites, battleFrame, campFrame,
    campMap0, campMap1, campMap2, campMap3, campMap4,
    campNpcs, worldMapImg, pmapLuoyang, pmapChenliuHall, pmapTavern, pmapAcademy, pmapAssembly, pmapGarden,
    cg03, cg04, cg05, cg06, cg07, cg08, cg09, cg10, cg11,
    opSunrise, opZhuojun, opZhangFei, opTavern, opPeach, end1Scene, endScene1, endScene2,
    end1March, end1Palace, end1Dragon, end1Liubei, end1Oath, end2Peace,
    combatBg0, combatBg1, combatBg2, combatBg3, combatBg4, combatSoldiers, combatDuelists, combatGrounds, combatStrategyFx, weatherIconsImg, deployBgImg, statIconsImg, koeiBlueLatticeImg, koeiOliveWeaveImg,
  ] = await Promise.all([
    fetch('./assets/data/maps.json').then((r) => r.json()),
    fetch('./assets/data/generals.json').then((r) => r.json()),
    fetch('./assets/data/all_battles.json').then((r) => r.json()),
    fetch('./assets/data/town_data.json').then((r) => r.json()).catch(() => null),
    fetch('./assets/data/story_cutscenes.json').then((r) => r.json()).catch(() => null),
    fetch('./assets/data/music_tracks.json').then((r) => r.json()).catch(() => null),
    fetch('./assets/data/op_ed_music.json').then((r) => r.json()).catch(() => null),
    fetch('./assets/data/snr_compiled.json').then((r) => r.json()).catch(() => null),
    loadImage('./assets/tiles/hexzchp_set1_hd.png?v=7').catch(() => loadImage('./assets/tiles/hexzchp_set1.png')),
    loadImage('./assets/tiles/hexzchp_set2_hd.png?v=7'),
    loadImage('./assets/sprites/units_hexzchr_hd.png?v=16').catch(() => loadImage('./assets/sprites/units_hexzchr.png')),
    loadImage('./assets/sprites/hexz_specials.png').catch(() => null),
    loadImage('./assets/ui/frame_battle_hd.png'),
    loadImage('./assets/ui/frame_camp_hd.png'),
    loadImage('./assets/camp/pmap_chenliu_tent.png?v=3').catch(() => loadImage('./assets/camp/smap0_chenliu_hd.png')),
    loadImage('./assets/camp/smap2_hd.png').catch(() => loadImage('./assets/camp/smap2.png')).catch(() => null),
    loadImage('./assets/camp/smap3_hd.png').catch(() => loadImage('./assets/camp/smap3.png')).catch(() => null),
    loadImage('./assets/camp/smap4_hd.png').catch(() => loadImage('./assets/camp/smap4.png')).catch(() => null),
    loadImage('./assets/camp/smap5_hd.png').catch(() => loadImage('./assets/camp/smap5.png')).catch(() => null),
    loadImage('./assets/camp/camp_npcs_hd.png?v=3').catch(() => loadImage('./assets/camp/camp_npcs.png')),
    loadImage('./assets/camp/world_map_hd.png?v=2').catch(() => loadImage('./assets/camp/world_map.png?v=2')).catch(() => null),
    loadImage('./assets/camp/pmap0_luoyang_palace.png?v=5').catch(() => null),
    loadImage('./assets/camp/pmap1_chenliu_hall.png?v=5').catch(() => null),
    loadImage('./assets/camp/pmap_tavern.png?v=5').catch(() => null),
    loadImage('./assets/camp/pmap_academy.png?v=5').catch(() => null),
    loadImage('./assets/camp/pmap_assembly.png').catch(() => null),
    loadImage('./assets/camp/pmap_garden.png').catch(() => null),
    loadImage('./assets/cg/cg_03_hd.png').catch(() => loadImage('./assets/cg/cg_03.png')).catch(() => null),
    loadImage('./assets/cg/cg_04_hd.png').catch(() => loadImage('./assets/cg/cg_04.png')).catch(() => null),
    loadImage('./assets/cg/cg_05_hd.png').catch(() => loadImage('./assets/cg/cg_05.png')).catch(() => null),
    loadImage('./assets/cg/cg_06_hd.png').catch(() => loadImage('./assets/cg/cg_06.png')).catch(() => null),
    loadImage('./assets/cg/cg_07_hd.png').catch(() => loadImage('./assets/cg/cg_07.png')).catch(() => null),
    loadImage('./assets/cg/cg_08_hd.png').catch(() => loadImage('./assets/cg/cg_08.png')).catch(() => null),
    loadImage('./assets/cg/cg_09_hd.png').catch(() => loadImage('./assets/cg/cg_09.png')).catch(() => null),
    loadImage('./assets/cg/cg_10_hd.png').catch(() => loadImage('./assets/cg/cg_10.png')).catch(() => null),
    loadImage('./assets/cg/cg_11_hd.png').catch(() => loadImage('./assets/cg/cg_11.png')).catch(() => null),
    loadImage('./assets/cg/op_sunrise_hd.png').catch(() => loadImage('./assets/cg/op_sunrise.png')).catch(() => null),
    loadImage('./assets/cg/op_zhuojun_hd.png').catch(() => loadImage('./assets/cg/op_zhuojun.png')).catch(() => null),
    loadImage('./assets/cg/op_zhangfei_hd.png').catch(() => loadImage('./assets/cg/op_zhangfei.png')).catch(() => null),
    loadImage('./assets/cg/op_tavern_hd.png').catch(() => loadImage('./assets/cg/op_tavern.png')).catch(() => null),
    loadImage('./assets/cg/op_peach_garden_hd.png').catch(() => loadImage('./assets/cg/op_peach_garden.png')).catch(() => null),
    loadImage('./assets/cg/end1_scene_hd.png').catch(() => loadImage('./assets/cg/end1_scene.png')).catch(() => null),
    loadImage('./assets/cg/end_scene1_hd.png').catch(() => loadImage('./assets/cg/end_scene1.png')).catch(() => null),
    loadImage('./assets/cg/end_scene2_hd.png').catch(() => loadImage('./assets/cg/end_scene2.png')).catch(() => null),
    loadImage('./assets/cg/end1_19_march.png?v=2').catch(() => null),
    loadImage('./assets/cg/end1_38_palace.png?v=2').catch(() => null),
    loadImage('./assets/cg/end1_33_dragon.png?v=2').catch(() => null),
    loadImage('./assets/cg/end1_47_liubei.png?v=2').catch(() => null),
    loadImage('./assets/cg/end1_55_oath.png?v=2').catch(() => null),
    loadImage('./assets/cg/end2_09_peace.png?v=2').catch(() => null),
    loadImage('./assets/combat/bg_0_hd.png').catch(() => loadImage('./assets/combat/bg_0.png')).catch(() => null),
    loadImage('./assets/combat/bg_1_hd.png').catch(() => loadImage('./assets/combat/bg_1.png')).catch(() => null),
    loadImage('./assets/combat/bg_2_hd.png').catch(() => loadImage('./assets/combat/bg_2.png')).catch(() => null),
    loadImage('./assets/combat/bg_3_hd.png').catch(() => loadImage('./assets/combat/bg_3.png')).catch(() => null),
    loadImage('./assets/combat/bg_4_hd.png').catch(() => loadImage('./assets/combat/bg_4.png')).catch(() => null),
    loadImage('./assets/combat/soldiers_hd.png?v=3').catch(() => loadImage('./assets/combat/soldiers.png?v=3')).catch(() => null),
    loadImage('./assets/combat/duelists_hd.png?v=2').catch(() => loadImage('./assets/combat/duelists.png?v=2')).catch(() => null),
    loadImage('./assets/combat/combat_grounds_hd.png?v=1').catch(() => null),
    loadImage('./assets/combat/strategy_fx_hd.png?v=2').catch(() => null),
    loadImage('./assets/ui/weather_icons_hd.png?v=1').catch(() => null),
    loadImage('./assets/ui/deploy_bg.png?v=1').catch(() => null),
    loadImage('./assets/ui/stat_icons_hd.png?v=1').catch(() => null),
    loadImage('./assets/ui/koei_blue_lattice.png?v=1').catch(() => null),
    loadImage('./assets/ui/koei_olive_weave.png?v=1').catch(() => null),
  ]);
  renderer.statIconsImg = statIconsImg;
  renderer.koeiBlueLatticeImg = koeiBlueLatticeImg;
  renderer.koeiOliveWeaveImg = koeiOliveWeaveImg;
  const campMaps = [campMap0, campMap1, campMap2, campMap3, campMap4];
  const indoorMaps = {
    luoyang: pmapLuoyang,
    chenliu_hall: pmapChenliuHall,
    chenliu_tent: campMap0,
    tavern: pmapTavern,
    academy: pmapAcademy,
    assembly: pmapAssembly,
    garden: pmapGarden,
  };
  const storyCgs = {
    cg_03: cg03, cg_04: cg04, cg_05: cg05, cg_06: cg06, cg_07: cg07,
    cg_08: cg08, cg_09: cg09, cg_10: cg10, cg_11: cg11,
    op_sunrise: opSunrise, op_zhuojun: opZhuojun, op_zhangfei: opZhangFei, op_tavern: opTavern, op_peach_garden: opPeach,
    end1_scene: end1Scene, end_scene1: endScene1, end_scene2: endScene2,
    end1_19_march: end1March, end1_38_palace: end1Palace, end1_33_dragon: end1Dragon,
    end1_47_liubei: end1Liubei, end1_55_oath: end1Oath, end2_09_peace: end2Peace,
    deploy_bg: deployBgImg,
  };
  const storyCgLoading = new Set();
  function getStoryCg(cgKey) {
    if (!cgKey) return null;
    if (storyCgs[cgKey]) return storyCgs[cgKey];
    if (!storyCgLoading.has(cgKey)) {
      storyCgLoading.add(cgKey);
      loadImage(`./assets/cg/${cgKey}_hd.png`)
        .catch(() => loadImage(`./assets/cg/${cgKey}.png`))
        .then((img) => { storyCgs[cgKey] = img; })
        .catch(() => {});
    }
    return null;
  }
  const smapCache = new Map();
  function getSmapImage(smapId) {
    if (!smapId) return null;
    if (smapCache.has(smapId)) return smapCache.get(smapId);
    smapCache.set(smapId, null);
    loadImage(`./assets/camp/smap${smapId}_hd.png?v=1`)
      .catch(() => loadImage(`./assets/camp/smap${smapId}.png`))
      .then((img) => smapCache.set(smapId, img))
      .catch(() => {});
    return null;
  }
  const combatAssets = {
    bgs: [combatBg0, combatBg1, combatBg2, combatBg3, combatBg4],
    soldiers: combatSoldiers,
    strategyFx: combatStrategyFx,
    duelists: combatDuelists,
    grounds: combatGrounds,
  };

  const pmapCache = new Map([
    [14, campMap0],
  ]);
  function getPmapImage(pmapId) {
    if (pmapId === null || pmapId === undefined) return null;
    if (pmapCache.has(pmapId)) return pmapCache.get(pmapId);
    pmapCache.set(pmapId, null);
    loadImage(`./assets/camp/pmap_all/pmap_${pmapId}.png?v=6`)
      .then((img) => pmapCache.set(pmapId, img))
      .catch(() => {});
    return null;
  }
  // Preload ALL 23 unpacked PMAP indoor maps (pmap_0..22) at startup so NO cutscene ever flashes a fallback room!
  for (let id = 0; id <= 22; id++) getPmapImage(id);

  const faceCache = new Map();
  function getFace(faceId) {
    if (faceId === null || faceId === undefined) return null;
    if (faceCache.has(faceId)) return faceCache.get(faceId);
    const idStr = String(faceId).padStart(3, '0');
    faceCache.set(faceId, null);
    loadImage(`./assets/faces_hd/face_${idStr}.png`)
      .catch(() => loadImage(`./assets/faces/face_${idStr}.png`))
      .then((img) => faceCache.set(faceId, img))
      .catch(() => {});
    return null;
  }
  // Preload Liu Bei, Guan Yu, Zhang Fei portraits
  for (const gid of [0, 1, 2]) getFace(generals[gid].faceId);

  let scene = 'TITLE'; // 'TITLE' | 'CAMP' | 'WORLDMAP' | 'BATTLE'
  let engine = null;
  let currentStage = null;

  const ui = {
    camX: 0,
    camY: 0,
    cursor: { hx: 0, hy: 0 },
    mode: 'INTRO',
    introIndex: 0,
    selectedUnit: null,
    origPos: null,
    moveRange: null,
    enemyPreview: null,
    attackTargets: [],
    activeStrategy: null,
    activeItem: null,
    popupMenu: null,
    duel: null,
    messageText: '',
    messageHint: '',
    speakerName: null,
    speakerFaceId: null,
    allyCycleIdx: 0,
    enemyCycleIdx: 0,
    floatTexts: [],
    spellFx: null,
    minimapRect: null,
    liveMinimapRect: null,
    unitListRect: null,
    rightPanelMode: 'UNIT', // 'UNIT' | 'ALLY_LIST' | 'ENEMY_LIST'
    rightListPage: 0,
    rightListBox: null,
    mousePos: null,
    mouseDrag: { down: false, dragging: false, inMinimap: false, startX: 0, startY: 0, lastX: 0, lastY: 0, suppressClick: false },
    combatAnimEnabled: true,
    visualMode: 'hd2d', // 'hd2d' | 'sharp' | 'crt'
    moveSpeedLevel: 3, // Authentic MAIN.EXE 1速~5速
    showEnemyMove: true,
    isDemoMode: false,
    demoIdleTicks: 0,
    tick: 0,
    keys: new Set(),
  };

  function startBattle(stageConfig, partyOverrides) {
    currentStage = stageConfig;
    stageConfig.snrVmData = snrCompiled?.battles?.[String(stageConfig.id)] || null;
    const map = maps[stageConfig.mapIndex] || maps[0];
    engine = new BattleEngine(map, generals, stageConfig, partyOverrides);
    for (const u of engine.units) {
      if (u.general) getFace(u.general.faceId);
    }

    ui.camX = stageConfig.startCam?.x ?? 0;
    ui.camY = stageConfig.startCam?.y ?? 0;
    ui.cursor = engine.units[0] ? { hx: engine.units[0].hx, hy: engine.units[0].hy } : { hx: 0, hy: 0 };
    ui.mode = 'INTRO';
    ui.introIndex = 0;
    ui.victoryConditionModal = null;
    ui.selectedUnit = null;
    ui.origPos = null;
    ui.moveRange = null;
    ui.enemyPreview = null;
    ui.attackTargets = [];
    ui.activeStrategy = null;
    ui.activeItem = null;
    ui.popupMenu = null;
    ui.duel = null;
    ui.spellFx = null;
    ui.clashFx = null;
    ui.victorySummary = null;
    ui.terrainPopup = null;
    ui.floatTexts = [];
    ui.rightPanelMode = 'UNIT';
    ui.mouseDrag = { down: false, dragging: false, inMinimap: false, startX: 0, startY: 0, lastX: 0, lastY: 0, suppressClick: false };
    combatCloseup.active = null;
    scene = 'BATTLE';
    try { audio.startBgm('battle'); } catch (e) { console.warn('BGM start error:', e); }
    clampCamera();
    showIntroStep();
  }

  // Sync cross-device saves from Python server (if running via tools/server.py)
  await saveStore.syncFromServer();

  const audio = new Reko3Audio();
  if (musicTracks) audio.setOriginalSongs(musicTracks);
  if (opEdMusic) audio.setOpEdSongs(opEdMusic);
  const titleEnding = new TitleEndingController(audio, getFace, generals);
  const worldMap = new WorldMapController(audio, getFace, generals);
  const combatCloseup = new CombatCloseupController(audio, getFace);
  combatCloseup.getDisplayAtkDef = (u) => (engine ? engine.getDisplayAtkDef(u) : null);

  function marchToBattle(stageConfig, partyOverrides) {
    scene = 'WORLDMAP';
    worldMap.startMarch(stageConfig.id ?? camp.stageIndex, stageConfig.title, () => {
      startBattle(stageConfig, partyOverrides);
    });
  }

  const camp = new CampController(generals, maps, allBattles, getFace, marchToBattle, audio);
  camp.onQuitToTitle = () => {
    audio.stopBgm();
    titleEnding.mode = 'TITLE';
    titleEnding.refreshSaveStatus();
    scene = 'TITLE';
  };
  camp.townData = townData;
  camp.getPmapImage = getPmapImage;
  camp.getStoryCg = getStoryCg;
  camp.getSmapImage = getSmapImage;
  camp.onCycleVisualMode = () => {
    const order = ['hd2d', 'sharp', 'crt'];
    const labels = { hd2d: 'HD-2D 光影', sharp: '清晰高畫質', crt: '懷舊掃描線' };
    ui.visualMode = order[(order.indexOf(ui.visualMode) + 1) % order.length];
    return labels[ui.visualMode];
  };
  camp.onSyncSettings = (opts) => {
    if (opts.showEnemyMove !== undefined) ui.showEnemyMove = opts.showEnemyMove;
    if (opts.moveSpeedLevel !== undefined) ui.moveSpeedLevel = opts.moveSpeedLevel;
  };

  function clampCamera() {
    if (!engine) return;
    const maxCamX = Math.max(0, engine.map.w * 16 - LAYOUT.MAP_VIEW.w);
    const maxCamY = Math.max(0, engine.map.h * 16 - LAYOUT.MAP_VIEW.h);
    ui.camX = Math.max(0, Math.min(maxCamX, ui.camX));
    ui.camY = Math.max(0, Math.min(maxCamY, ui.camY));
  }

  function centerCameraOn(hx, hy) {
    ui.camX = hx * 32 + 16 - LAYOUT.MAP_VIEW.w / 2;
    ui.camY = hy * 32 + 16 - LAYOUT.MAP_VIEW.h / 2;
    clampCamera();
  }

  function addFloatText() {
    // Pure 1995 REKO3 fidelity: no modern floating damage numbers on the tactical map!
  }

  /**
   * Smooth tile-by-tile walking animation with directional facing (front/back) and brisk stepping.
   */
  async function animateUnitMove(unit, path) {
    if (!path || path.length <= 1) return;
    setDialogue('', '');
    if (unit.faction === 'enemy' && !ui.showEnemyMove) {
      const last = path[path.length - 1];
      unit.hx = last.hx;
      unit.hy = last.hy;
      unit.renderX = last.hx;
      unit.renderY = last.hy;
      return;
    }
    unit.isMoving = true;
    const speedTable = [150, 115, 85, 55, 28]; // Authentic MAIN.EXE 1速..5速
    const msPerTile = speedTable[Math.max(0, Math.min(4, (ui.moveSpeedLevel || 3) - 1))];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      if (b.hy < a.hy) unit.facing = 'back';
      else if (b.hy > a.hy) unit.facing = 'front';
      if (engine.updateDir) engine.updateDir(unit, b.hx - a.hx, b.hy - a.hy);
      audio.sfxStep();
      const start = performance.now();
      while (true) {
        const t = Math.min(1, (performance.now() - start) / msPerTile);
        unit.renderX = a.hx + (b.hx - a.hx) * t;
        unit.renderY = a.hy + (b.hy - a.hy) * t;
        if (t >= 1) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      unit.hx = b.hx;
      unit.hy = b.hy;
    }
    unit.renderX = unit.hx;
    unit.renderY = unit.hy;
    unit.isMoving = false;
    // Route A: Execute authentic SNR0D..4D.R3 0x030B Zone-Entry & 0x0304 Adjacent bytecode triggers!
    if (unit.faction === 'player' && engine?.snrVm) {
      const vmZone = engine.snrVm.onUnitMoved(engine, unit);
      if (vmZone.fx === 'fire' || vmZone.fx === 'water') audio.sfxFire();
      else if (vmZone.fx === 'spawn') audio.sfxLevelUp();
      const vmAdj = engine.snrVm.onCheckAdjacent(engine, unit);
      if (vmAdj.fx === 'fire' || vmAdj.fx === 'water') audio.sfxFire();
      else if (vmAdj.fx === 'spawn') audio.sfxLevelUp();
      const allVmMsgs = [...vmZone.messages, ...vmAdj.messages];
      if (allVmMsgs.length > 0) {
        setDialogue(allVmMsgs.join('\n'), '▼ 繼續戰鬥', vmAdj.speakerGid ?? null);
      }
    }
  }

  function setDialogue(text, hint = '', generalId = null) {
    if (text) {
      if (text !== ui.messageText) ui.msgAlpha = 0;
      ui.fadeMsg = {
        text,
        hint,
        speakerName: generalId !== null && generals[generalId] ? generals[generalId].name : null,
        speakerFaceId: generalId !== null && generals[generalId] ? generals[generalId].faceId : null,
      };
    }
    ui.messageText = text;
    ui.messageHint = hint;
    ui.speakerGeneralId = generalId;
    if (generalId !== null && generals[generalId]) {
      ui.speakerName = generals[generalId].name;
      ui.speakerFaceId = generals[generalId].faceId;
      getFace(ui.speakerFaceId);
    } else {
      ui.speakerName = null;
      ui.speakerFaceId = null;
    }
  }

  function getBattleDialoguePos() {
    if (ui.mode === 'DUEL') return 'bottom';
    const vp = LAYOUT.MAP_VIEW;
    let anchor = null;
    if (ui.speakerGeneralId !== null && ui.speakerGeneralId !== undefined && engine) {
      anchor = engine.units.find((u) => u.alive && u.general.id === ui.speakerGeneralId) || null;
    }
    if (!anchor) anchor = ui.selectedUnit || ui.aiActiveUnit || null;
    if (!anchor) return 'bottom';
    const sy = anchor.hy * 32 + 16 - ui.camY;
    // Authentic 1995 REKO3: When unit is in upper half -> bottom box; when in lower half (or mid-lower of map) -> top box!
    if (sy > vp.h * 0.52) return 'top';
    if (sy < vp.h * 0.44) return 'bottom';
    return anchor.hy >= (engine?.rows || 12) * 0.5 ? 'top' : 'bottom';
  }

  function openVictoryConditionModal() {
    setDialogue('', '');
    const chIdx = currentStage.chapter ?? (currentStage.id <= 1 ? 0 : currentStage.id <= 17 ? 1 : currentStage.id <= 27 ? 2 : currentStage.id <= 47 ? 3 : 4);
    const chNames = ['序章', '第一章', '第二章', '第三章', '第四章'];
    ui.victoryConditionModal = {
      chapterTitle: chNames[chIdx] || '序章',
      stageTitle: currentStage.title || engine.title || '',
      objectiveText: currentStage.objectiveText || '一、擊破敵軍主將．',
      maxTurns: currentStage.maxTurns || engine.maxTurns || 30,
    };
    ui.mode = 'VICTORY_COND_MODAL';
  }

  function showIntroStep() {
    const script = currentStage.introScript || [];
    if (ui.introIndex >= script.length) {
      // Authentic 1995 DOS REKO3 Start-of-Battle Victory Conditions Modal (Screenshot #3!)
      centerCameraOn(engine.units[0].hx, engine.units[0].hy);
      openVictoryConditionModal();
      return;
    }
    const step = script[ui.introIndex];
    if (step.generalId !== null) {
      const u = engine.units.find((x) => x.general.id === step.generalId);
      if (u) {
        ui.cursor = { hx: u.hx, hy: u.hy };
        centerCameraOn(u.hx, u.hy);
      }
    }
    setDialogue(step.text, `▼ (${ui.introIndex + 1}/${script.length})`, step.generalId);
  }

  function clearSelection() {
    ui.selectedUnit = null;
    ui.origPos = null;
    ui.moveRange = null;
    ui.enemyPreview = null;
    ui.attackTargets = [];
    ui.activeStrategy = null;
    ui.popupMenu = null;
    if (engine.result) {
      ui.mode = 'GAME_OVER';
      if (engine.result === 'VICTORY') {
        audio.sfxVictory();
        const bonus = engine.awardVictorySurvivalExp ? engine.awardVictorySurvivalExp(50) : null;
        const leveledList = (bonus?.leveledUnits || []).map((u) => {
          const newS = u.lastLearnedStrategies?.length ? `（習得：${u.lastLearnedStrategies.join('、')}）` : '';
          return `${u.general.name} 升至 Lv.${u.level}！${newS}`;
        });
        const winGold = currentStage.victoryGold || 0;
        if (winGold > 0) {
          leveledList.unshift(`繳獲了黃金 ${winGold}！`);
        }
        ui.victorySummary = {
          title: currentStage.title,
          exp: bonus?.exp || 50,
          gold: winGold,
          leveledList,
        };
        setDialogue('', '');
      } else {
        audio.stopBgm();
        ui.victorySummary = null;
        const isTurnLimit = engine.turn > (engine.maxTurns || 30);
        setDialogue(isTurnLimit ? MAIN_BATTLE_TEXT.turnLimitRetreat : MAIN_BATTLE_TEXT.defeatText, '▼ 點擊返回標題');
      }
    } else if (engine.phase === 'PLAYER') {
      ui.mode = 'IDLE';
    }
  }

  function positionPopupNear(unit, w, h) {
    const vp = LAYOUT.MAP_VIEW;
    let mx = vp.x + unit.hx * 32 - ui.camX + 36;
    let my = vp.y + unit.hy * 32 - ui.camY;
    if (mx + w > vp.x + vp.w - 4) mx = vp.x + unit.hx * 32 - ui.camX - w - 4;
    if (my + h > vp.y + vp.h - 4) my = vp.y + vp.h - h - 4;
    if (my < vp.y + 4) my = vp.y + 4;
    return { x: mx, y: my };
  }

  function getClassAttackLabel(classKey) {
    // Exact 1995 MAIN.EXE @ 0x3a3cf class-specific primary combat labels
    if (classKey === 'archer' || classKey === 'crossbow' || classKey === 'catapult') return '射　擊';
    if (classKey === 'light_cavalry' || classKey === 'heavy_cavalry' || classKey === 'royal_cavalry' || classKey === 'chariot') return '突　擊';
    if (classKey === 'bandit' || classKey === 'evil_bandit' || classKey === 'righteous_bandit' || classKey === 'martial_artist') return '奇　襲';
    if (classKey === 'beast_tamer' || classKey === 'beast_corps') return '猛　獸';
    if (classKey === 'mystic') return '妖　術';
    return '攻　擊';
  }

  function openActionMenu(unit) {
    const targets = engine.getAttackTargets(unit);
    ui.attackTargets = targets;
    const anyStrategyUsable = getLearnedStrategies(unit.classKey, unit.level).some((s) => engine.getStrategyTargets(unit, s).length > 0);
    const usableItems = engine.getUsableBattleItems(unit);
    const anyItemUsable = usableItems.some((x) => !x.disabled);
    // Authentic 1995 MAIN.EXE @ 0x3a67f: Battle action menu ALWAYS shows 「攻 擊 / 策 略 / 道 具 / 休 息」 for ALL units (including 軍樂隊!)
    const items = [
      { id: 'attack', label: '攻　擊', disabled: targets.length === 0 },
      { id: 'strategy', label: '策　略', disabled: !anyStrategyUsable },
      { id: 'item', label: '道　具', disabled: !anyItemUsable },
    ];
    // Authentic MAIN.EXE special battlefield actions (開門 / 決口 / 放火 / 撤離 / 奇襲)
    const specials = engine.getSpecialActions ? engine.getSpecialActions(unit) : [];
    for (const sp of specials) {
      items.push({ id: `special_${sp.id}`, label: sp.label, disabled: false, special: sp });
    }
    items.push({ id: 'wait', label: '休　息', disabled: false });
    // Authentic 1995 REKO3: NO "取消" button in Action Menu (right-click or ESC cancels movement!)
    const w = 82;
    const h = 16 + items.length * 22;
    const pos = positionPopupNear(unit, w, h);
    ui.popupMenu = {
      x: pos.x,
      y: pos.y,
      w,
      h,
      hoverIdx: targets.length > 0 ? 0 : items.findIndex((x) => x.id === 'wait'),
      items,
    };
    ui.mode = 'ACTION_MENU';
  }

  function openItemSubMenu(unit, item) {
    const allies = engine.getAdjacentAllies ? engine.getAdjacentAllies(unit) : [];
    const canUse =
      item.targetType === 'self'
        ? (item.category === 'heal' && (unit.hp < unit.maxHp || (item.curesConfuse && unit.confused))) ||
          (item.category === 'morale' && ((unit.morale ?? 100) < 100 || (item.curesConfuse && unit.confused)))
        : engine.getItemTargets(unit, item).length > 0;
    const items = [
      { id: 'use_item', label: '使　用', disabled: !canUse },
      { id: 'give_item', label: '交　給', disabled: allies.length === 0 },
      { id: 'drop_item', label: '丟　掉', disabled: false },
      { id: 'back', label: '返　回', disabled: false },
    ];
    const w = 88;
    const h = 16 + items.length * 22;
    const pos = positionPopupNear(unit, w, h);
    ui.activeItem = item;
    ui.popupMenu = { x: pos.x, y: pos.y, w, h, hoverIdx: canUse ? 0 : 1, items };
    ui.mode = 'ITEM_SUB_MENU';
  }

  function openItemMenu(unit) {
    const usableItems = engine.getUsableBattleItems(unit);
    const w = 138;
    const h = 16 + (usableItems.length + 1) * 22;
    const pos = positionPopupNear(unit, w, h);
    const items = usableItems.map((entry) => ({
      id: entry.item.id,
      iconItem: entry.item,
      label: `${entry.item.name} x${entry.count}`,
      disabled: false, // Always clickable so player can Use, Give (交給), or Discard (丟掉)!
      item: entry.item,
    }));
    items.push({ id: 'back', label: '返　回', disabled: false });
    ui.popupMenu = {
      x: pos.x,
      y: pos.y,
      w,
      h,
      hoverIdx: 0,
      items,
    };
    ui.mode = 'ITEM_MENU';
  }

  function openStrategyMenu(unit) {
    const learned = getLearnedStrategies(unit.classKey, unit.level);
    // Sort usable strategies first and cap to 12 entries so the popup always fits cleanly in the 354px viewport
    const withUsable = learned.map((s) => ({ s, usable: engine.getStrategyTargets(unit, s).length > 0 }));
    withUsable.sort((a, b) => Number(b.usable) - Number(a.usable));
    const shown = withUsable.slice(0, 12);
    const w = 128;
    const h = 16 + (shown.length + 1) * 22;
    const pos = positionPopupNear(unit, w, h);
    const items = shown.map(({ s, usable }) => ({
      id: s.id,
      label: `${s.name} (${s.mpCost})`,
      disabled: !usable,
      strategy: s,
    }));
    items.push({ id: 'back', label: '返　回', disabled: false });
    ui.popupMenu = {
      x: pos.x,
      y: pos.y,
      w,
      h,
      hoverIdx: Math.max(0, items.findIndex((it) => !it.disabled)),
      items,
    };
    ui.mode = 'STRATEGY_MENU';
  }

  function openFuncMenu() {
    // Exact 1995 REKO3 9-item Olive-Green Function Menu (100% match to DOSBox Screenshot!)
    const items = [
      { id: 'end_turn', label: '回合結束', disabled: false },
      { id: 'retreat', label: '全軍撤退', disabled: false },
      { id: 'objective', label: '勝利條件', disabled: false },
      { id: 'toggle_anim', label: '部隊戰鬥', disabled: false },
      { id: 'toggle_speed', label: '移動速度', disabled: false },
      { id: 'toggle_enemy_move', label: '敵軍移動', disabled: false },
      { id: 'toggle_bgm', label: '背景音樂', disabled: false },
      { id: 'toggle_sfx', label: '音　　效', disabled: false },
      { id: 'quit_title', label: '遊戲結束', disabled: false },
    ];
    ui.popupMenu = {
      x: 42,
      y: 44,
      w: 88,
      h: 16 + items.length * 22,
      hoverIdx: 0,
      oliveStyle: true,
      items,
    };
    ui.mode = 'FUNC_MENU';
  }

  function showCombatLog(res, fromCloseup = false) {
    if (!fromCloseup) audio.sfxHit();
    const critTag = res.isCrit ? '會心一擊！' : '';
    const atkLine = res.blocked
      ? `格擋！${res.defender.general.name} 沒有損失兵力．`
      : res.dmg > 0
        ? `${critTag}${res.defender.general.name} 損失了 ${res.dmg} 的兵力．`
        : `${res.defender.general.name} 沒有損失兵力．`;
    if (res.isCrit) {
      ui.critFlashFrames = 10;
    }
    if (res.defenderDefeated && res.defender) {
      if (!ui.retreatGhosts) ui.retreatGhosts = [];
      ui.retreatGhosts.push({ hx: res.defender.hx, hy: res.defender.hy, spriteRow: res.defender.spriteRow, tick: 0, maxTick: 32 });
    }
    if (res.attackerDefeated && res.attacker) {
      if (!ui.retreatGhosts) ui.retreatGhosts = [];
      ui.retreatGhosts.push({ hx: res.attacker.hx, hy: res.attacker.hy, spriteRow: res.attacker.spriteRow, tick: 0, maxTick: 32 });
    }
    const lines = fromCloseup ? [] : [atkLine];
    if (res.blocked) {
      addFloatText(res.defender.hx, res.defender.hy, '格擋!', '#aaccff');
    } else if (res.isCrit) {
      addFloatText(res.defender.hx, res.defender.hy, `會心-${res.dmg}`, '#ffdd22');
    } else {
      addFloatText(res.defender.hx, res.defender.hy, `-${res.dmg}`, '#ffee55');
    }
    let hasRetreat = false;
    if (res.defenderDefeated) {
      hasRetreat = true;
      const verb = res.defender.general.id === 5 ? '陣亡了！' : '-撤離戰場-';
      lines.push(
        res.defenderRetreatLine
          ? `${res.defender.general.name}：「${res.defenderRetreatLine}」\n（${res.defender.general.name} ${verb}）`
          : `${res.defender.general.name} ${verb}`
      );
    } else if (res.counterDmg > 0) {
      if (!fromCloseup) lines.push(`反擊了！${res.attacker.general.name} 損失了 ${res.counterDmg} 的兵力．`);
      addFloatText(res.attacker.hx, res.attacker.hy, `-${res.counterDmg}`, '#ff7766');
      if (res.attackerDefeated) {
        hasRetreat = true;
        lines.push(
          res.attackerRetreatLine
            ? `${res.attacker.general.name}：「${res.attackerRetreatLine}」\n（${res.attacker.general.name} -撤離戰場-）`
            : `${res.attacker.general.name} -撤離戰場-`
        );
      }
    }
    if (res.defMoraleCollapsed) {
      lines.push(`${res.defender.general.name}的部隊鬥志盡失，陷入混亂了！`);
    }
    if (res.atkMoraleCollapsed) {
      lines.push(`${res.attacker.general.name}的部隊鬥志盡失，陷入混亂了！`);
    }
    const hasLevelUp = Boolean(res.atkLeveled);
    if (res.atkLeveled) {
      audio.sfxLevelUp();
      const learned = res.attacker.lastLearnedStrategies?.length ? `學會${res.attacker.lastLearnedStrategies.join('、')}了．` : '';
      lines.push(`${res.attacker.general.name} 的等級成為 ${res.attacker.level}！${learned}`);
    }
    const portraitGid =
      res.defenderDefeated && res.defender?.general
        ? res.defender.general.id
        : res.attackerDefeated && res.attacker?.general
          ? res.attacker.general.id
          : null;
    if (lines.length > 0) {
      const prompt = (hasRetreat || hasLevelUp) ? '▼ 繼續' : '';
      setDialogue(lines.join('\n'), prompt, portraitGid);
    } else {
      setDialogue('', '');
    }
    return { hasEvent: lines.length > 0, hasRetreat, hasLevelUp };
  }

  function showStrategyLog(res, fromCloseup = false) {
    const sName = res.strategy.name.replace(/\s/g, '');
    const el = res.strategy.element;
    if (el === 'heal' || el === 'heal_all' || el === 'heal_morale' || el === 'heal_morale_all') {
      audio.sfxHeal();
      addFloatText(res.target.hx, res.target.hy, `+${res.amount}`, '#66ff88');
      const extra = (el === 'heal_morale' || el === 'heal_morale_all') ? '與士氣' : '';
      setDialogue(`${res.caster.general.name} 施展「${sName}」，共恢復 ${res.amount} 兵力${extra}！`, '');
      return { hasEvent: true, hasRetreat: false };
    }
    if (el === 'inspire' || el === 'inspire_all' || el === 'morale_up' || el === 'morale_up_all') {
      audio.sfxHeal();
      addFloatText(res.target.hx, res.target.hy, (el === 'inspire' || el === 'inspire_all') ? '激勵！' : '士氣↑', '#88ffee');
      const msg =
        el === 'morale_up_all' || el === 'inspire_all'
          ? `${res.caster.general.name} 施展「${sName}」，周圍 ${res.amount} 支我軍士氣大振！`
          : el === 'inspire'
            ? `${res.caster.general.name} 施展「${sName}」，${res.target.general.name} 恢復清醒且士氣／策略上升！`
            : `${res.caster.general.name} 施展「${sName}」，${res.target.general.name} 士氣大幅上升！`;
      setDialogue(msg, '');
      return { hasEvent: true, hasRetreat: false };
    }
    if (!res.success) {
      audio.sfxCancel();
      addFloatText(res.target.hx, res.target.hy, '失敗', '#bbbbcc');
      setDialogue(`${res.caster.general.name}的計謀失敗了．`, '');
      return { hasEvent: true, hasRetreat: false };
    }
    if (el === 'fire' || el === 'rock' || el === 'water') {
      if (!fromCloseup) audio.sfxFire();
      const hits = res.aoeHits && res.aoeHits.length > 0 ? res.aoeHits : [{ unit: res.target, dmg: res.amount, defeated: res.defeated }];
      for (const h of hits) {
        addFloatText(h.unit.hx, h.unit.hy, `-${h.dmg}`, el === 'water' ? '#66ccff' : '#ff9944');
        if (h.defeated || !h.unit.alive) {
          if (!ui.retreatGhosts) ui.retreatGhosts = [];
          ui.retreatGhosts.push({ hx: h.unit.hx, hy: h.unit.hy, spriteRow: h.unit.spriteRow, tick: 0, maxTick: 32 });
        }
      }
      const lines = fromCloseup
        ? []
        : hits.length > 1
          ? [`${res.caster.general.name} 施展範圍策略「${sName}」，命中 ${hits.length} 支敵軍，對 ${res.target.general.name} 造成 ${res.amount} 點傷害！`]
          : [`${res.caster.general.name} 施展「${sName}」，造成 ${res.target.general.name} ${res.amount} 點傷害！`];
      let hasRetreat = false;
      if (res.defeated) {
        hasRetreat = true;
        lines.push(
          res.retreatLine
            ? `${res.target.general.name}：「${res.retreatLine}」\n（${res.target.general.name} -撤離戰場-）`
            : `${res.target.general.name} -撤離戰場-`
        );
      }
      if (lines.length > 0) {
        const portraitGid = hasRetreat && res.target?.general ? res.target.general.id : null;
        setDialogue(lines.join('\n'), hasRetreat ? '▼ 繼續' : '', portraitGid);
      } else {
        setDialogue('', '');
      }
      return { hasEvent: lines.length > 0, hasRetreat };
    }
    if (el === 'morale_down') {
      audio.sfxConfuse();
      addFloatText(res.target.hx, res.target.hy, res.collapsed ? '鬥志盡失' : `士氣-${res.amount}`, '#ffaa66');
      setDialogue(
        res.collapsed
          ? `${res.target.general.name}的部隊鬥志盡失，陷入混亂了！`
          : `${res.target.general.name}的士氣值下降了．士氣值降低了${res.amount}點．`,
        ''
      );
      return;
    }
    if (el === 'confuse') {
      audio.sfxConfuse();
      addFloatText(res.target.hx, res.target.hy, res.collapsed ? '鬥志盡失' : res.moreConfused ? '更加混亂' : '混亂', '#dd88ff');
      const extra = res.amount > 0 ? `且士氣下降 ${res.amount}` : '';
      let msg = res.moreConfused
        ? `${res.target.general.name} 更加混亂了！`
        : `${res.caster.general.name} 施展「${sName}」，${res.target.general.name} 陷入混亂${extra}！`;
      if (res.collapsed) {
        msg += `\n${res.target.general.name}的部隊鬥志盡失，陷入混亂了！`;
      }
      setDialogue(msg, '');
    }
  }

  function startStageDuel(challenger, boss) {
    const dCfg = engine.activeDuelCfg || currentStage.duel;
    ui.popupMenu = null;
    ui.moveRange = null;
    ui.enemyPreview = null;
    ui.attackTargets = [];
    ui.mode = 'DUEL';
    audio.startBgm('duel');
    const duelAttr = engine.getTerrainAttr(boss.hx, boss.hy);
    ui.duel = {
      challenger,
      boss,
      bgIndex: terrainToBgIndex(duelAttr),
      leftName: dCfg.leftName,
      rightName: dCfg.rightName,
      leftFaceId: challenger.general.faceId,
      rightFaceId: boss.general.faceId,
      script: dCfg.script,
      stepIdx: 0,
      introTick: 0,
      clashTick: 0,
      clashMax: 76,
      flashFrames: 0,
      autoAdvanceTick: 0,
      rightDefeated: false,
      pendingDefeatRight: false,
    };
    advanceDuelStep();
  }

  function advanceDuelStep() {
    if (!ui.duel) return;
    if (ui.duel.stepIdx >= ui.duel.script.length) {
      const { challenger, boss } = ui.duel;
      ui.duel = null;
      engine.resolveStageDuel(challenger, boss);
      clearSelection();
      return;
    }
    const step = ui.duel.script[ui.duel.stepIdx];
    if (step.flash) {
      ui.duel.clashTick = 1;
      ui.duel.flashFrames = 24;
      ui.duel.pendingDefeatRight = Boolean(step.defeatRight);
    } else if (step.defeatRight) {
      ui.duel.rightDefeated = true;
    }
    ui.duel.autoAdvanceTick = 0;
    setDialogue(step.text, `▼ (${ui.duel.stepIdx + 1}/${ui.duel.script.length})`, step.generalId);
    ui.duel.stepIdx += 1;
  }

  function checkAutoEndPlayerPhase() {
    if (engine.result || engine.phase !== 'PLAYER') return;
    const remaining = engine.units.some((u) => u.alive && u.faction === 'player' && !u.acted);
    if (!remaining) {
      // Authentic 1995 REKO3: ask confirmation before ending the player's turn!
      ui.pendingConfirmAction = 'end_turn';
      setDialogue(MAIN_BATTLE_TEXT.endTurnConfirm, '');
      ui.popupMenu = {
        x: 196, y: 120, w: 96, h: 60, hoverIdx: 0, oliveStyle: true,
        items: [{ id: 'yes', label: '　是　', disabled: false }, { id: 'no', label: '　否　', disabled: false }],
      };
      ui.mode = 'CONFIRM_MENU';
    }
  }

  async function startAiPhases() {
    ui.mode = 'AI_TURN';
    ui.popupMenu = null;
    ui.moveRange = null;
    ui.enemyPreview = null;
    ui.attackTargets = [];
    ui.selectedUnit = null;

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      engine.endCurrentPhase();
    while (scene === 'BATTLE' && engine.phase !== 'PLAYER' && !engine.result) {
      const faction = engine.phase === 'ALLY' ? 'ally' : 'enemy';
      ui.aiActiveUnit = null;
      setDialogue('', '');
      ui.phaseBanner = {
        text: faction === 'ally' ? '友軍狀況' : '敵軍狀況',
        color: faction === 'ally' ? '#88ffaa' : '#ff9988',
        tick: 0,
        maxTick: 60,
      };
      await sleep(900);

      const activeUnits = engine.units.filter((u) => u.alive && u.faction === faction && !u.acted);
      for (const u of activeUnits) {
        if (scene !== 'BATTLE' || engine.result || !u.alive) break;
        ui.aiActiveUnit = u;
        // Clear any prior combat log before the next AI unit moves!
        setDialogue('', '');
        // Authentic MAIN.EXE: Confused or Paralyzed AI units CANNOT move or attack!
        if (u.confused || u.paralyzed) {
          addFloatText(u.hx, u.hy, u.confused ? '混亂中' : '麻痺中', '#dd88ff');
          engine.waitUnit(u);
          await sleep(180);
          continue;
        }
        const moveNodes = engine.computeMoveRange(u);
        const action = engine.decideAiAction(u);
        if (action.hx !== u.hx || action.hy !== u.hy || action.target) {
          centerCameraOn(u.hx, u.hy);
          const path = engine.reconstructPath(moveNodes, action.hx, action.hy);
          await animateUnitMove(u, path);
          ui.cursor = { hx: u.hx, hy: u.hy };
          centerCameraOn(u.hx, u.hy);
          await sleep(140);
          if (action.strategy && action.target && action.target.alive) {
            engine.updateDir(u, action.target.hx - u.hx, action.target.hy - u.hy);
            const res = engine.executeStrategy(u, action.strategy, action.target);
            const sNm = action.strategy.name.replace(/\s/g, '');
            const tier = action.strategy.mpCost >= 16 ? 3 : action.strategy.mpCost >= 8 ? 2 : 1;
            ui.spellFx = {
              element: action.strategy.element,
              tier,
              casterHx: u.hx,
              casterHy: u.hy,
              casterFaceId: u.general.faceId,
              chantText: `${u.general.name}：「${sNm}！」`,
              hx: action.target.hx,
              hy: action.target.hy,
              targets: res.aoeHits?.length ? res.aoeHits.map((h) => ({ hx: h.unit.hx, hy: h.unit.hy })) : [{ hx: action.target.hx, hy: action.target.hy }],
              tick: 0,
              maxTick: 32,
            };
            // Authentic 1995 REKO3: Offensive elemental strategies (火計/水計/落石) play close-up soldier & fire/water/rock scene!
            const usedCloseup = ui.combatAnimEnabled && ['fire', 'water', 'rock'].includes(action.strategy.element);
            if (usedCloseup) {
              const tAttr = engine.getTerrainAttr(action.target.hx, action.target.hy);
              await new Promise((resolve) => combatCloseup.startStrategy(u, action.target, action.strategy, res, resolve, tAttr));
            }
            const logInfo = showStrategyLog(res, usedCloseup) || { hasEvent: true, hasRetreat: false };
            if (logInfo.hasEvent) {
              const baseDwell = [960, 820, 680, 520, 360][Math.max(0, Math.min(4, (ui.moveSpeedLevel || 3) - 1))];
              await sleep(logInfo.hasRetreat ? Math.max(1250, baseDwell) : baseDwell);
              setDialogue('', '');
            }
          } else if (action.target && action.target.alive) {
            if (engine.canTriggerStageDuel(u, action.target)) {
              const challenger = u.faction === 'player' ? u : action.target;
              const boss = u.faction === 'player' ? action.target : u;
              ui.aiActiveUnit = null;
              startStageDuel(challenger, boss);
              return;
            }
            const res = engine.executeAttack(u, action.target);
            const usedCloseup = Boolean(ui.combatAnimEnabled);
            if (usedCloseup) {
              const tAttr = engine.getTerrainAttr(action.target.hx, action.target.hy);
              ui.clashFx = { hx: action.target.hx, hy: action.target.hy, tick: 0, maxTick: 22 };
              await new Promise((resolve) => combatCloseup.start(u, action.target, res, resolve, tAttr));
            } else {
              ui.clashFx = { hx: action.target.hx, hy: action.target.hy, tick: 0, maxTick: 24 };
              audio.sfxSlash();
            }
            const logInfo = showCombatLog(res, usedCloseup) || { hasEvent: true, hasRetreat: false, hasLevelUp: false };
            if (logInfo.hasEvent) {
              const baseDwell = [960, 820, 680, 520, 360][Math.max(0, Math.min(4, (ui.moveSpeedLevel || 3) - 1))];
              const waitMs = logInfo.hasRetreat ? Math.max(1250, baseDwell) : logInfo.hasLevelUp ? Math.max(1100, baseDwell) : baseDwell;
              await sleep(waitMs);
              setDialogue('', '');
            }
          } else {
            engine.waitUnit(u);
          }
        } else {
          engine.waitUnit(u);
        }
      }
      ui.aiActiveUnit = null;

      if (scene !== 'BATTLE' || engine.result) break;
      const heals = engine.endCurrentPhase();
      if (engine.phase === 'PLAYER' && heals.length > 0) {
        // Authentic 1995 REKO3: Focus and display EACH recovering general ONE BY ONE with top-right notification!
        for (const h of heals) {
          if (scene !== 'BATTLE') break;
          centerCameraOn(h.unit.hx, h.unit.hy);
          ui.cursor = { hx: h.unit.hx, hy: h.unit.hy };
          const uName = h.unit.general?.name || '我軍';
          let bannerText = '';
          let bannerColor = '#66ff88';
          if (h.isBurn) {
            audio.sfxFire();
            addFloatText(h.unit.hx, h.unit.hy, `火傷-${h.amount}`, '#ff7733');
            bannerText = `${uName} 因火勢損失 ${h.amount} 兵力`;
            bannerColor = '#ff7733';
          } else if (h.isMorale) {
            audio.sfxHeal();
            addFloatText(h.unit.hx, h.unit.hy, `士氣+${h.amount}`, '#66ffee');
            bannerText = `${uName} 士氣值恢復 ${h.amount}（${h.terrain}）`;
            bannerColor = '#66ffee';
          } else if (h.isExp) {
            audio.sfxHeal();
            addFloatText(h.unit.hx, h.unit.hy, `EXP+${h.amount}`, '#ffe866');
            bannerText = `${uName} 演奏支援（EXP+${h.amount}）`;
            bannerColor = '#ffe866';
          } else {
            audio.sfxHeal();
            addFloatText(h.unit.hx, h.unit.hy, `+${h.amount}`, '#66ff88');
            bannerText = `${uName} 兵力恢復 ${h.amount}（${h.terrain}）`;
          }
          ui.phaseBanner = { text: bannerText, color: bannerColor, tick: 0, maxTick: 68 };
          await sleep(1150);
        }
      }
      if (engine.phase === 'PLAYER' && engine.lastRecovered?.length > 0) {
        // Authentic 1995 REKO3: Focus each general recovering from confusion one by one
        for (const ru of engine.lastRecovered) {
          if (scene !== 'BATTLE') break;
          centerCameraOn(ru.hx, ru.hy);
          ui.cursor = { hx: ru.hx, hy: ru.hy };
          audio.sfxHeal();
          addFloatText(ru.hx, ru.hy, '恢復！', '#88ffee');
          ui.phaseBanner = { text: `${ru.general.name} 恢復正常了！`, color: '#88ffee', tick: 0, maxTick: 58 };
          await sleep(950);
        }
      }
    }

    if (scene !== 'BATTLE') return;
    if (engine.result) clearSelection();
    else {
      if (engine.phase === 'PLAYER' && !engine.result) {
        ui.phaseBanner = {
          text: `第 ${engine.turn} 回合　劉備軍`,
          color: '#ffee66',
          tick: 0,
          maxTick: 60,
        };
      }
      // Route A: Execute authentic SNR0D..4D.R3 0x0309 Turn-Start bytecode triggers (AI wakeups, hidden ambushes, terrain, verbatim dialogues)!
      const vmTurn = engine.snrVm ? engine.snrVm.onTurnStart(engine, engine.turn) : { messages: [], fx: null };
      if (vmTurn.fx === 'fire' || vmTurn.fx === 'water') audio.sfxFire();
      else if (vmTurn.fx === 'spawn') audio.sfxLevelUp();
      // Check authentic mid-battle historical events & story branches
      const ev = MID_BATTLE_EVENTS[currentStage?.id];
      if (ev && ev.turn === engine.turn && !engine._triggeredTurnEvents?.has(ev.turn)) {
        if (!engine._triggeredTurnEvents) engine._triggeredTurnEvents = new Set();
        engine._triggeredTurnEvents.add(ev.turn);
        if (ev.effect === 'enemy_fire') {
          engine.weather = '晴';
          audio.sfxFire();
          for (const u of engine.units) {
            if (u.alive && u.faction === 'enemy') {
              const dmg = Math.max(30, Math.round(u.maxHp * 0.25));
              u.hp = Math.max(1, u.hp - dmg);
              u.confused = true;
              addFloatText(u.hx, u.hy, `火計-${dmg}`, '#ff6622');
            }
          }
        } else if (ev.effect === 'ally_heal' || ev.effect === 'save_pangtong' || ev.effect === 'save_guanyu') {
          audio.sfxHeal();
          if (ev.effect === 'save_pangtong') camp.campaignFlags.pangTongSaved = true;
          if (ev.effect === 'save_guanyu') camp.campaignFlags.guanYuSaved = true;
          for (const u of engine.units) {
            if (u.alive && u.faction === 'player') {
              const heal = Math.round(u.maxHp * 0.35);
              u.hp = Math.min(u.maxHp, u.hp + heal);
              u.mp = Math.min(u.maxMp, u.mp + 10);
              addFloatText(u.hx, u.hy, `+${heal}`, '#66ff88');
            }
          }
        }
        if (ev.reinforcements && engine.spawnReinforcements) {
          engine.spawnReinforcements(ev.reinforcements);
        }
        // Guard: Never show a portrait for a general who is not alive on this battlefield!
        const speakerPresent = engine.units.some((u) => u.alive && u.general?.id === ev.generalId);
        const safeSpeakerId = speakerPresent ? ev.generalId : 0;
        setDialogue(ev.text, '▼ 繼續戰鬥', safeSpeakerId);
      } else if (vmTurn.messages.length > 0) {
        setDialogue(vmTurn.messages.join('\n'), '▼ 繼續戰鬥', null);
      } else if (engine.pendingTurnEventMsg) {
        const tev = engine.pendingTurnEventMsg;
        engine.pendingTurnEventMsg = null;
        setDialogue(tev, '▼ 繼續戰鬥', null);
      } else if (engine.pendingWeatherMsg) {
        const wMsg = engine.pendingWeatherMsg;
        engine.pendingWeatherMsg = null;
        ui.phaseBanner = { text: `第 ${engine.turn} 回合　${wMsg}`, color: '#88ddff', tick: 0, maxTick: 48 };
      }
      ui.mode = 'IDLE';
    }
    } catch (err) {
      console.error('AI phase error:', err);
      ui.aiActiveUnit = null;
      if (scene === 'BATTLE' && ui.mode === 'AI_TURN') {
        engine.phase = 'PLAYER';
        ui.mode = 'IDLE';
      }
    }
  }

  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  }

  function hitRect(p, r) {
    return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
  }

  function panToMinimapPoint(p) {
    if (!ui.liveMinimapRect || !engine) return;
    const m = ui.liveMinimapRect;
    const hx = (p.x - m.ox) / m.cell;
    const hy = (p.y - m.oy) / m.cell;
    centerCameraOn(hx, hy);
  }

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || scene !== 'BATTLE') return;
    const p = toLogical(e);
    if (hitRect(p, LAYOUT.MINIMAP_BOX)) {
      ui.mouseDrag.down = true;
      ui.mouseDrag.inMinimap = true;
      ui.mouseDrag.dragging = true;
      panToMinimapPoint(p);
      return;
    }
    if (hitRect(p, LAYOUT.MAP_VIEW) && !ui.popupMenu && ui.mode !== 'AI_TURN' && ui.mode !== 'DUEL' && ui.mode !== 'INTRO') {
      ui.mouseDrag.down = true;
      ui.mouseDrag.inMinimap = false;
      ui.mouseDrag.dragging = false;
      ui.mouseDrag.startX = p.x;
      ui.mouseDrag.startY = p.y;
      ui.mouseDrag.lastX = p.x;
      ui.mouseDrag.lastY = p.y;
    }
  });

  window.addEventListener('mouseup', () => {
    if (ui.mouseDrag.dragging) ui.mouseDrag.suppressClick = true;
    ui.mouseDrag.down = false;
    ui.mouseDrag.dragging = false;
    ui.mouseDrag.inMinimap = false;
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mousePos = null;
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (scene !== 'BATTLE' || ui.mode === 'AI_TURN' || ui.mode === 'DUEL' || ui.mode === 'INTRO') return;
      e.preventDefault();
      ui.camX += (e.deltaX !== 0 ? e.deltaX : e.shiftKey ? e.deltaY : 0) * 0.5;
      ui.camY += (!e.shiftKey ? e.deltaY : 0) * 0.5;
      clampCamera();
    },
    { passive: false }
  );

  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    ui.mousePos = p;
    if (scene === 'TITLE') {
      titleEnding.handleMouseMove(p, ui);
      return;
    }
    if (scene === 'CAMP') {
      camp.handleMouseMove(p);
      return;
    }
    if (scene !== 'BATTLE' || !engine) return;
    if (ui.mouseDrag.down) {
      if (ui.mouseDrag.inMinimap) {
        panToMinimapPoint(p);
        return;
      }
      const dx = p.x - ui.mouseDrag.lastX;
      const dy = p.y - ui.mouseDrag.lastY;
      if (Math.hypot(p.x - ui.mouseDrag.startX, p.y - ui.mouseDrag.startY) > 6) {
        ui.mouseDrag.dragging = true;
      }
      if (ui.mouseDrag.dragging) {
        ui.camX -= dx;
        ui.camY -= dy;
        clampCamera();
      }
      ui.mouseDrag.lastX = p.x;
      ui.mouseDrag.lastY = p.y;
      return;
    }
    if (ui.popupMenu) {
      const m = ui.popupMenu;
      if (hitRect(p, m)) {
        const idx = Math.floor((p.y - (m.y + 8)) / 22);
        if (idx >= 0 && idx < m.items.length) m.hoverIdx = idx;
      }
      return;
    }
    if (hitRect(p, LAYOUT.MAP_VIEW) && ui.mode !== 'AI_TURN' && ui.mode !== 'DUEL' && ui.mode !== 'INTRO') {
      const hx = Math.floor((p.x - LAYOUT.MAP_VIEW.x + ui.camX) / 32);
      const hy = Math.floor((p.y - LAYOUT.MAP_VIEW.y + ui.camY) / 32);
      if (engine.inBounds(hx, hy)) {
        ui.cursor = { hx, hy };
        // Live pre-combat angle + damage + counter preview when hovering an attack target!
        if (ui.mode === 'TARGET_SELECT' && ui.selectedUnit) {
          const tgt = (ui.attackTargets || []).find((t) => t.hx === hx && t.hy === hy);
          if (tgt) {
            const ang = engine.getAttackAngle ? engine.getAttackAngle(ui.selectedUnit, tgt) : 'front';
            const angLabel = ang === 'back' ? '背面+25%' : ang === 'side' ? '側面+12%' : '正面';
            const estDmg = engine.calcDamage(ui.selectedUnit, tgt, false, () => 0.5, ang, false);
            const canCounter = !tgt.confused && !tgt.paralyzed && engine.canAttackOffset(tgt.classDef, ui.selectedUnit.hx - tgt.hx, ui.selectedUnit.hy - tgt.hy);
            const estCounter = canCounter ? engine.calcDamage(tgt, ui.selectedUnit, true, () => 0.5, 'front', false) : 0;
            setDialogue(
              `【戰前預覽】${angLabel}　預估傷害約 ${estDmg}｜${canCounter ? `敵反擊約 ${estCounter}` : '敵無法反擊'}`,
              ''
            );
          }
        }
      }
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (scene === 'BATTLE') cancelCurrentAction();
    else if (scene === 'CAMP' && camp.subView !== 'MAP') {
      camp.exchangePending = null;
      camp.subView = 'MAP';
    }
  });

  function cancelCurrentAction() {
    if ((ui.mode === 'TARGET_SELECT' || ui.mode === 'PERSUADE_TARGET') && ui.selectedUnit) {
      openActionMenu(ui.selectedUnit);
    } else if (ui.mode === 'STRATEGY_TARGET' && ui.selectedUnit) {
      openStrategyMenu(ui.selectedUnit);
    } else if (ui.mode === 'ITEM_TARGET' && ui.selectedUnit) {
      openItemMenu(ui.selectedUnit);
    } else if ((ui.mode === 'STRATEGY_MENU' || ui.mode === 'ITEM_MENU') && ui.selectedUnit) {
      openActionMenu(ui.selectedUnit);
    } else if (ui.mode === 'ACTION_MENU' && ui.selectedUnit && ui.origPos) {
      ui.selectedUnit.hx = ui.origPos.hx;
      ui.selectedUnit.hy = ui.origPos.hy;
      ui.selectedUnit.renderX = ui.origPos.hx;
      ui.selectedUnit.renderY = ui.origPos.hy;
      ui.popupMenu = null;
      ui.mode = 'MOVE_SELECT';
      ui.moveRange = engine.computeMoveRange(ui.selectedUnit);
      ui.attackTargets = engine.getAttackTargets(ui.selectedUnit);
    } else if (ui.mode === 'MOVE_SELECT' || ui.mode === 'FUNC_MENU' || ui.mode === 'MINIMAP' || ui.mode === 'UNIT_LIST' || ui.enemyPreview) {
      clearSelection();
    }
  }

  canvas.addEventListener('click', (e) => {
    ui.demoIdleTicks = 0;
    if (ui.isDemoMode) {
      ui.isDemoMode = false;
      audio.stopBgm();
      titleEnding.mode = 'TITLE';
      scene = 'TITLE';
      setDialogue('', '');
      return;
    }
    if (ui.mouseDrag.suppressClick) {
      ui.mouseDrag.suppressClick = false;
      return;
    }
    const p = toLogical(e);
    audio.ensureContext();
    if (!audio.currentBgm) {
      audio.startBgm(scene === 'TITLE' ? 'title' : scene === 'CAMP' ? 'camp' : 'battle');
    }

    if (scene === 'BATTLE' && hitRect(p, LAYOUT.MINIMAP_BOX) && ui.liveMinimapRect) {
      panToMinimapPoint(p);
      return;
    }

    if (scene === 'TITLE') {
      titleEnding.handleClick(p, {
        onStartNewGame: () => {
          camp.resetNewGame();
          scene = 'CAMP';
          audio.startBgm('camp');
        },
        onLoadGame: () => {
          camp.activeChapterCg = null;
          camp.saveMenuMode = 'LOAD';
          camp.subView = 'SAVE_MENU';
          scene = 'CAMP';
          audio.startBgm('camp');
        },
        onReturnTitle: () => {
          scene = 'TITLE';
          audio.startBgm('title');
        },
      }, ui);
      return;
    }

    if (scene === 'WORLDMAP') {
      audio.sfxSelect();
      worldMap.skip();
      return;
    }

    if (scene === 'CAMP') {
      audio.sfxSelect();
      camp.handleClick(p);
      return;
    }

    if (combatCloseup.active) {
      combatCloseup.skip();
      return;
    }

    if (ui.mode === 'AI_TURN' || ui.mode === 'MOVING') return;

    if (ui.mode === 'MINIMAP') {
      if (ui.minimapRect && hitRect(p, { x: ui.minimapRect.ox, y: ui.minimapRect.oy, w: ui.minimapRect.mw, h: ui.minimapRect.mh })) {
        const hx = Math.floor((p.x - ui.minimapRect.ox) / ui.minimapRect.cell);
        const hy = Math.floor((p.y - ui.minimapRect.oy) / ui.minimapRect.cell);
        centerCameraOn(hx, hy);
      }
      ui.mode = 'IDLE';
      return;
    }

    if (ui.mode === 'UNIT_LIST') {
      if (ui.unitListRect && hitRect(p, { x: ui.unitListRect.bx, y: ui.unitListRect.by + 32, w: ui.unitListRect.bw, h: ui.unitListRect.bh - 36 })) {
        const idx = Math.floor((p.y - (ui.unitListRect.by + 34)) / 22);
        const u = ui.unitListRect.slice[idx];
        if (u) {
          ui.cursor = { hx: u.hx, hy: u.hy };
          centerCameraOn(u.hx, u.hy);
        }
      }
      ui.mode = 'IDLE';
      return;
    }

    if (ui.mode === 'GAME_OVER') {
      ui.victorySummary = null;
      if (engine.result === 'VICTORY') {
        const wonStageId = currentStage.id;
        camp.applyBattleProgress(wonStageId, engine.exportPartyProgress());
        if (camp.stageIndex >= camp.getTotalStages()) {
          const rosterEntries = Object.entries(camp.roster || {});
          const topGenerals = rosterEntries
            .map(([gidStr, st]) => {
              const gid = Number(gidStr);
              const g = generals[gid];
              const cls = UNIT_CLASSES?.[st?.classKey] || {};
              return { name: g?.name || `#${gid}`, level: st?.level || 1, className: cls.name || '步兵' };
            })
            .sort((a, b) => b.level - a.level)
            .slice(0, 5);
          titleEnding.startEnding(camp.campaignFlags, {
            endingTitle: (camp.campaignFlags?.guanYuSaved && camp.campaignFlags?.pangTongSaved) ? '真結局・漢室中興' : '標準結局・大漢重光',
            stagesCleared: camp.getTotalStages(),
            rosterCount: rosterEntries.length,
            gold: camp.gold || 0,
            topGenerals,
          });
          scene = 'TITLE';
          return;
        }
        // Authentic 1995 REKO3 consecutive battles stay on 中原大地圖 (onWorldMap=true) instead of flashing back to town!
        const CONSECUTIVE_NEXT_STAGES = new Set([0, 6, 18, 28, 38]);
        if (CONSECUTIVE_NEXT_STAGES.has(wonStageId) && !camp.hasStoryBranchChoice(wonStageId)) {
          scene = 'CAMP';
          camp.subView = 'MAP';
          const msg =
            wonStageId === 0
              ? '汜水關大捷！敵軍退守虎牢關．\n現在儲存嗎？'
              : `大獲全勝！準備進軍下一戰「${camp.getNextStageTitle()}」．\n現在儲存嗎？`;
          camp.promptPreMarchSave(msg, true);
          audio.startBgm('camp');
          return;
        }
        // Play authentic post-battle indoor story cutscene (Scene 8+9 after Hulao Pass, or compiled SNR1D~4D cutscenes!)
        const postSteps = wonStageId === 1 ? POST_HULAO_SCENES : storyCutscenes?.[String(wonStageId)];
        if (Array.isArray(postSteps) && postSteps.length > 0) {
          titleEnding.startCutscene(postSteps, () => {
            scene = 'CAMP';
            camp.checkStoryBranchChoice(wonStageId);
            audio.startBgm('camp');
          });
          scene = 'TITLE';
          audio.startBgm('camp');
          return;
        }
        camp.checkStoryBranchChoice(wonStageId);
      } else {
        // Authentic 1995 REKO3: Story retreat-allowed battles (長坂坡/徐州/夷陵等) preserve EXP/items & return to camp!
        if (RETREAT_ALLOWED_STAGES.has(currentStage?.id)) {
          camp.applyRetreatProgress(engine.exportPartyProgress());
          camp.statusMsg = '暫時退兵休整（已保留本戰獲得的等級、經驗與道具）！';
          scene = 'CAMP';
          audio.startBgm('camp');
          return;
        }
        // Standard battles: Liu Bei defeated or turns exhausted -> True Game Over back to Title!
        audio.stopBgm();
        titleEnding.mode = 'TITLE';
        titleEnding.refreshSaveStatus();
        scene = 'TITLE';
        return;
      }
      scene = 'CAMP';
      audio.startBgm('camp');
      return;
    }

    if (ui.victoryConditionModal) {
      ui.victoryConditionModal = null;
      if (ui.mode === 'VICTORY_COND_MODAL') ui.mode = 'IDLE';
      audio.sfxSelect();
      return;
    }

    if (ui.mode === 'INTRO') {
      ui.introIndex += 1;
      showIntroStep();
      return;
    }

    if (ui.mode === 'DUEL') {
      advanceDuelStep();
      return;
    }

    if (ui.popupMenu) {
      const m = ui.popupMenu;
      if (hitRect(p, m)) {
        const idx = Math.floor((p.y - (m.y + 8)) / 22);
        const item = m.items[idx];
        if (!item || item.disabled) return;

        if (ui.mode === 'CONFIRM_MENU') {
          const pending = ui.pendingConfirmAction;
          ui.pendingConfirmAction = null;
          if (item.id === 'yes') {
            if (pending === 'start_battle') {
              setDialogue('', '');
              clearSelection();
            } else if (pending === 'end_turn') {
              setDialogue('', '');
              startAiPhases();
            } else if (pending === 'retreat') {
              // Authentic 1995 REKO3 (MAIN.EXE: 「如撤退就返回本戰鬥開始狀態．」):
              // Preserve gained EXP/Level/Gold/Items (classic 撤退練功!) and immediately restart THIS battle from Turn 1!
              camp.applyRetreatProgress(engine.exportPartyProgress());
              startBattle(currentStage, {
                gold: camp.gold,
                inventory: camp.inventory,
                roster: camp.roster,
                campaignFlags: camp.campaignFlags,
              });
            } else if (pending === 'quit_title') {
              audio.stopBgm();
              titleEnding.mode = 'TITLE';
              titleEnding.refreshSaveStatus();
              scene = 'TITLE';
            }
          } else {
            clearSelection();
          }
          return;
        }

        // Authentic 1995 REKO3 2nd-level submenus for 部隊戰鬥 / 移動速度 / 敵軍移動 / 背景音樂 / 音效!
        if (ui.mode === 'FUNC_SUBMENU') {
          const subKind = ui.funcSubKind;
          ui.funcSubKind = null;
          if (subKind === 'combat_anim') {
            ui.combatAnimEnabled = item.id === 'on';
            setDialogue(`部隊戰鬥：${ui.combatAnimEnabled ? '觀看' : '不觀看'}`, '');
          } else if (subKind === 'move_speed') {
            ui.moveSpeedLevel = Number(item.id) || 3;
            const labels = ['１速', '２速', '３速', '４速', '５速'];
            setDialogue(`移動速度：${labels[ui.moveSpeedLevel - 1]}`, '');
          } else if (subKind === 'enemy_move') {
            ui.showEnemyMove = item.id === 'on';
            setDialogue(`敵軍移動：${ui.showEnemyMove ? '觀看' : '不觀看'}`, '');
          } else if (subKind === 'bgm') {
            const wantOn = item.id === 'on';
            if (wantOn === audio.bgmMuted) audio.toggleBgm();
            setDialogue(`背景音樂：${audio.bgmMuted ? '無' : '有'}`, '');
          } else if (subKind === 'sfx') {
            audio.muted = item.id !== 'on';
            setDialogue(`音效：${audio.muted ? '無' : '有'}`, '');
          }
          clearSelection();
          return;
        }

        if (ui.mode === 'FUNC_MENU') {
          const openSub = (kind, yPos, subItems, currentIdx) => {
            ui.funcSubKind = kind;
            ui.popupMenu = {
              x: 136,
              y: yPos,
              w: 84,
              h: 16 + subItems.length * 22,
              hoverIdx: Math.max(0, currentIdx),
              oliveStyle: true,
              items: subItems,
            };
            ui.mode = 'FUNC_SUBMENU';
          };
          if (item.id === 'end_turn') {
            // Authentic MAIN.EXE (0x3a15d) anti-misclick confirmation!
            ui.pendingConfirmAction = 'end_turn';
            setDialogue(MAIN_BATTLE_TEXT.endTurnConfirm, '');
            ui.popupMenu = {
              x: 150, y: 120, w: 92, h: 60, hoverIdx: 0, oliveStyle: true,
              items: [{ id: 'yes', label: '　是　', disabled: false }, { id: 'no', label: '　否　', disabled: false }],
            };
            ui.mode = 'CONFIRM_MENU';
            return;
          } else if (item.id === 'objective') {
            clearSelection();
            openVictoryConditionModal();
          } else if (item.id === 'toggle_anim') {
            openSub('combat_anim', 110, [
              { id: 'on', label: '觀　看', disabled: false },
              { id: 'off', label: '不觀看', disabled: false },
            ], ui.combatAnimEnabled ? 0 : 1);
            return;
          } else if (item.id === 'toggle_speed') {
            openSub('move_speed', 132, [
              { id: '1', label: '１　速', disabled: false },
              { id: '2', label: '２　速', disabled: false },
              { id: '3', label: '３　速', disabled: false },
              { id: '4', label: '４　速', disabled: false },
              { id: '5', label: '５　速', disabled: false },
            ], (ui.moveSpeedLevel || 3) - 1);
            return;
          } else if (item.id === 'toggle_enemy_move') {
            openSub('enemy_move', 154, [
              { id: 'on', label: '觀　看', disabled: false },
              { id: 'off', label: '不觀看', disabled: false },
            ], ui.showEnemyMove ? 0 : 1);
            return;
          } else if (item.id === 'toggle_bgm') {
            openSub('bgm', 176, [
              { id: 'on', label: '　有　', disabled: false },
              { id: 'off', label: '　無　', disabled: false },
            ], audio.bgmMuted ? 1 : 0);
            return;
          } else if (item.id === 'toggle_sfx') {
            openSub('sfx', 198, [
              { id: 'on', label: '　有　', disabled: false },
              { id: 'off', label: '　無　', disabled: false },
            ], audio.muted ? 1 : 0);
            return;
          } else if (item.id === 'retreat') {
            if (currentStage?.noRetreat) {
              audio.sfxCancel();
              setDialogue(MAIN_BATTLE_TEXT.retreatForbidden, '');
              clearSelection();
              return;
            }
            ui.pendingConfirmAction = 'retreat';
            setDialogue(MAIN_BATTLE_TEXT.retreatConfirm, '');
            ui.popupMenu = {
              x: 150, y: 120, w: 92, h: 60, hoverIdx: 1, oliveStyle: true,
              items: [{ id: 'yes', label: '　是　', disabled: false }, { id: 'no', label: '　否　', disabled: false }],
            };
            ui.mode = 'CONFIRM_MENU';
            return;
          } else if (item.id === 'quit_title') {
            ui.pendingConfirmAction = 'quit_title';
            setDialogue('結束遊戲嗎？', '');
            ui.popupMenu = {
              x: 150, y: 120, w: 92, h: 60, hoverIdx: 1, oliveStyle: true,
              items: [{ id: 'yes', label: '　是　', disabled: false }, { id: 'no', label: '　否　', disabled: false }],
            };
            ui.mode = 'CONFIRM_MENU';
            return;
          } else clearSelection();
          return;
        }

        if (ui.mode === 'ACTION_MENU') {
          if (item.id === 'attack') {
            ui.popupMenu = null;
            ui.mode = 'TARGET_SELECT';
          } else if (item.id === 'drum_perform') {
            const pRes = engine.executeDrumPerform(ui.selectedUnit);
            audio.sfxHeal();
            for (const al of pRes.affected) {
              addFloatText(al.hx, al.hy, 'MP+6', '#88eeff');
            }
            addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `EXP+${pRes.exp}`, '#ffe866');
            setDialogue(pRes.msg, '');
            clearSelection();
            checkAutoEndPlayerPhase();
          } else if (item.id === 'persuade') {
            ui.attackTargets = engine.getPersuadeTargets(ui.selectedUnit);
            ui.popupMenu = null;
            ui.mode = 'PERSUADE_TARGET';
          } else if (item.id === 'strategy') {
            openStrategyMenu(ui.selectedUnit);
          } else if (item.id === 'item') {
            openItemMenu(ui.selectedUnit);
          } else if (item.special) {
            const spRes = engine.executeSpecialAction(ui.selectedUnit, item.special);
            if (item.special.id === 'set_fire' || item.special.id === 'breach_dam') {
              audio.sfxFire();
              ui.spellFx = {
                hx: item.special.hx,
                hy: item.special.hy,
                element: item.special.id === 'set_fire' ? 'fire' : 'water',
                tick: 0,
                maxTick: 30,
              };
            } else {
              audio.sfxSelect();
            }
            for (const h of spRes.hits || []) {
              addFloatText(h.unit.hx, h.unit.hy, `-${h.dmg}`, item.special.id === 'breach_dam' ? '#66ccff' : '#ff9944');
            }
            setDialogue(spRes.msg, '');
            clearSelection();
            checkAutoEndPlayerPhase();
          } else if (item.id === 'wait') {
            const loot = engine.checkTileLoot(ui.selectedUnit);
            engine.waitUnit(ui.selectedUnit);
            if (loot) {
              audio.sfxGold();
              if (loot.type === 'item') {
                setDialogue(loot.msg, '');
                addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `得 ${loot.itemName}`, '#ffee44');
              } else if (loot.type === 'exp') {
                setDialogue(loot.msg, '');
                addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `+${loot.exp}EXP`, '#66ffcc');
              } else {
                setDialogue(loot.msg || `佔領${loot.terrain}！繳獲了黃金${loot.gold}！`, '');
                addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `+${loot.gold}金`, '#ffee44');
              }
            }
            clearSelection();
            checkAutoEndPlayerPhase();
          } else if (item.id === 'cancel') {
            cancelCurrentAction();
          }
          return;
        }

        if (ui.mode === 'ITEM_MENU') {
          if (item.id === 'back') {
            openActionMenu(ui.selectedUnit);
          } else if (item.item) {
            openItemSubMenu(ui.selectedUnit, item.item);
          }
          return;
        }

        if (ui.mode === 'ITEM_SUB_MENU' && ui.selectedUnit && ui.activeItem) {
          const it = ui.activeItem;
          if (item.id === 'back') {
            openItemMenu(ui.selectedUnit);
          } else if (item.id === 'use_item') {
            if (it.targetType === 'self' || it.category === 'promote' || it.category === 'class_change') {
              engine.checkTileLoot(ui.selectedUnit);
              const res = engine.executeItem(ui.selectedUnit, it, ui.selectedUnit);
              if (res) {
                if (res.promoted) {
                  audio.sfxLevelUp();
                  addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `轉職:${res.newClassName}`, '#ffee55');
                  setDialogue(res.msg, '');
                } else if (res.promoted === false) {
                  audio.sfxCancel();
                  setDialogue(res.msg, '');
                } else {
                  audio.sfxHeal();
                  if (it.category === 'morale') {
                    addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `士氣+${res.amount}`, '#88ffee');
                    setDialogue(`${ui.selectedUnit.general.name} 使用「${it.name}」，士氣值恢復了 ${res.amount} 點！`, '');
                  } else {
                    addFloatText(ui.selectedUnit.hx, ui.selectedUnit.hy, `+${res.amount}`, '#66ff88');
                    setDialogue(`${ui.selectedUnit.general.name}的兵力恢復了${res.amount}！`, '');
                  }
                }
              }
              clearSelection();
              checkAutoEndPlayerPhase();
            } else {
              ui.attackTargets = engine.getItemTargets(ui.selectedUnit, it);
              ui.popupMenu = null;
              ui.mode = 'ITEM_TARGET';
            }
          } else if (item.id === 'give_item') {
            const allies = engine.getAdjacentAllies(ui.selectedUnit);
            if (allies.length > 0) {
              const gRes = engine.giveItemToAlly(ui.selectedUnit, it, allies[0]);
              if (gRes) {
                if (gRes.ok) audio.sfxGold();
                else audio.sfxCancel();
                setDialogue(gRes.msg, '');
              }
            }
            clearSelection();
            checkAutoEndPlayerPhase();
          } else if (item.id === 'drop_item') {
            const dRes = engine.discardItem(ui.selectedUnit, it);
            if (dRes) {
              audio.sfxCancel();
              setDialogue(dRes.msg, '');
            }
            openActionMenu(ui.selectedUnit);
          }
          return;
        }

        if (ui.mode === 'STRATEGY_MENU') {
          if (item.id === 'back') openActionMenu(ui.selectedUnit);
          else if (item.strategy) {
            ui.activeStrategy = item.strategy;
            ui.attackTargets = engine.getStrategyTargets(ui.selectedUnit, item.strategy);
            ui.popupMenu = null;
            ui.mode = 'STRATEGY_TARGET';
          }
          return;
        }
      } else {
        cancelCurrentAction();
        return;
      }
    }

    if (ui.mode === 'IDLE' && hitRect(p, LAYOUT.FUNC_BTN)) {
      openFuncMenu();
      return;
    }

    if (ui.mode === 'IDLE' && hitRect(p, LAYOUT.ALLY_BTN)) {
      ui.rightListPage = 0;
      ui.rightPanelMode = ui.rightPanelMode === 'ALLY_LIST' ? 'UNIT' : 'ALLY_LIST';
      return;
    }

    if (ui.mode === 'IDLE' && hitRect(p, LAYOUT.ENEMY_BTN)) {
      ui.rightListPage = 0;
      ui.rightPanelMode = ui.rightPanelMode === 'ENEMY_LIST' ? 'UNIT' : 'ENEMY_LIST';
      return;
    }

    // Authentic 1995 top-right landscape/weather button toggles Terrain Detail Page in right sidebar!
    if (ui.mode === 'IDLE' && hitRect(p, LAYOUT.WEATHER_BOX || { x: 593, y: 34, w: 30, h: 28 })) {
      ui.rightPanelMode = ui.rightPanelMode === 'TERRAIN_INFO' ? 'UNIT' : 'TERRAIN_INFO';
      return;
    }

    // Clicking a unit row or page button inside the right-panel Ally/Enemy List
    if (ui.rightPanelMode !== 'UNIT' && ui.rightListBox && hitRect(p, LAYOUT.RIGHT_PANEL)) {
      const r = LAYOUT.RIGHT_PANEL;
      if (ui.rightListBox.totalPages > 1 && p.y >= r.y + r.h - 24) {
        if (p.x < r.x + 76 && ui.rightListPage > 0) ui.rightListPage -= 1;
        else if (p.x > r.x + 110 && ui.rightListPage < ui.rightListBox.totalPages - 1) ui.rightListPage += 1;
        return;
      }
      const idx = Math.floor((p.y - (r.y + 8)) / 20);
      const u = ui.rightListBox.items[idx];
      if (u && u.alive) {
        ui.cursor = { hx: u.hx, hy: u.hy };
        centerCameraOn(u.hx, u.hy);
        ui.rightPanelMode = 'UNIT';
      }
      return;
    }

    if (!hitRect(p, LAYOUT.MAP_VIEW)) return;
    ui.rightPanelMode = 'UNIT';
    const hx = Math.floor((p.x - LAYOUT.MAP_VIEW.x + ui.camX) / 32);
    const hy = Math.floor((p.y - LAYOUT.MAP_VIEW.y + ui.camY) / 32);
    if (!engine.inBounds(hx, hy)) return;
    ui.cursor = { hx, hy };

    if (ui.mode === 'IDLE') {
      setDialogue('', '');
      const unit = engine.getUnitAt(hx, hy);
      if (unit && unit.faction === 'player') {
        ui.enemyPreview = null;
        ui.terrainPopup = null;
        if (unit.confused) {
          audio.sfxCancel();
          setDialogue(`${unit.general.name} 混亂中不聽指揮．`, '');
          return;
        }
        if (unit.paralyzed) {
          audio.sfxCancel();
          setDialogue(`${unit.general.name} 麻痺中無法行動．`, '');
          return;
        }
        if (!unit.acted) {
          ui.selectedUnit = unit;
          ui.origPos = { hx: unit.hx, hy: unit.hy };
          ui.moveRange = engine.computeMoveRange(unit);
          ui.attackTargets = engine.getAttackTargets(unit);
          ui.mode = 'MOVE_SELECT';
        } else {
          audio.sfxCancel();
          setDialogue(MAIN_BATTLE_TEXT.alreadyActed, '');
        }
      } else if (unit && unit.faction === 'enemy') {
        // P0-2: Toggle red movement + attack threat range preview for clicked enemy unit!
        if (ui.enemyPreview && ui.enemyPreview.unit === unit) {
          ui.enemyPreview = null;
        } else {
          ui.terrainPopup = null;
          const moveRange = engine.computeMoveRange(unit);
          const atkSet = new Map();
          for (const node of moveRange.values()) {
            for (let dy = -3; dy <= 3; dy++) {
              for (let dx = -3; dx <= 3; dx++) {
                if (!engine.canAttackOffset(unit.classDef, dx, dy)) continue;
                const ax = node.hx + dx;
                const ay = node.hy + dy;
                const key = `${ax},${ay}`;
                if (engine.inBounds(ax, ay) && !moveRange.has(key) && !atkSet.has(key)) {
                  atkSet.set(key, { hx: ax, hy: ay });
                }
              }
            }
          }
          ui.enemyPreview = { unit, moveRange, attackTiles: Array.from(atkSet.values()) };
          setDialogue(`敵軍「${unit.general.name}」移動與攻擊射程預覽（點擊空白處或右鍵關閉）`, '');
        }
      } else {
        ui.enemyPreview = null;
        // Authentic 1995 REKO3: clicking an empty terrain tile toggles a translucent floating terrain info box!
        if (ui.terrainPopup && ui.terrainPopup.hx === hx && ui.terrainPopup.hy === hy) {
          ui.terrainPopup = null;
        } else {
          ui.terrainPopup = { hx, hy };
        }
      }
      return;
    }

    if (ui.mode === 'MOVE_SELECT' && ui.selectedUnit) {
      const key = `${hx},${hy}`;
      if (ui.moveRange && ui.moveRange.has(key)) {
        const unit = ui.selectedUnit;
        const path = engine.reconstructPath(ui.moveRange, hx, hy);
        ui.moveRange = null;
        ui.attackTargets = [];
        ui.mode = 'MOVING';
        animateUnitMove(unit, path).then(() => {
          if (scene === 'BATTLE' && ui.selectedUnit === unit) {
            const amb = engine.checkAmbush ? engine.checkAmbush(unit) : null;
            if (amb) {
              audio.sfxConfuse();
              setDialogue(amb.msg, '');
            }
            openActionMenu(unit);
          }
        });
      } else {
        clearSelection();
      }
      return;
    }

    if (ui.mode === 'TARGET_SELECT' && ui.selectedUnit) {
      const target = ui.attackTargets.find((t) => t.hx === hx && t.hy === hy);
      if (target) {
        engine.checkTileLoot(ui.selectedUnit);
        if (engine.canTriggerStageDuel(ui.selectedUnit, target)) {
          startStageDuel(ui.selectedUnit, target);
        } else {
          const attacker = ui.selectedUnit;
          const res = engine.executeAttack(attacker, target);
          ui.clashFx = { hx: target.hx, hy: target.hy, tick: 0, maxTick: 24 };
          if (ui.combatAnimEnabled) {
            ui.mode = 'MOVING';
            const tAttr = engine.getTerrainAttr(target.hx, target.hy);
            combatCloseup.start(attacker, target, res, () => {
              showCombatLog(res, true);
              clearSelection();
              checkAutoEndPlayerPhase();
            }, tAttr);
          } else {
            audio.sfxSlash();
            showCombatLog(res, false);
            clearSelection();
            checkAutoEndPlayerPhase();
          }
        }
      } else {
        cancelCurrentAction();
      }
      return;
    }

    if (ui.mode === 'PERSUADE_TARGET' && ui.selectedUnit) {
      const target = ui.attackTargets.find((t) => t.hx === hx && t.hy === hy);
      if (target) {
        const res = engine.executePersuade(ui.selectedUnit, target);
        camp.recruitGeneral(target.general.id, target.level, target.classKey);
        audio.sfxLevelUp();
        addFloatText(target.hx, target.hy, '歸順！', '#ffe860');
        setDialogue(res.line, '', target.general.id);
        clearSelection();
        checkAutoEndPlayerPhase();
      } else {
        cancelCurrentAction();
      }
      return;
    }

    if (ui.mode === 'STRATEGY_TARGET' && ui.selectedUnit && ui.activeStrategy) {
      const target = ui.attackTargets.find((t) => t.hx === hx && t.hy === hy);
      if (target) {
        engine.checkTileLoot(ui.selectedUnit);
        // Authentic REKO3: Guan Yu using a strategy on Hua Xiong (or any scripted duel pair) triggers the duel!
        if (engine.canTriggerStageDuel(ui.selectedUnit, target)) {
          startStageDuel(ui.selectedUnit, target);
          return;
        }
        engine.updateDir(ui.selectedUnit, target.hx - ui.selectedUnit.hx, target.hy - ui.selectedUnit.hy);
        const res = engine.executeStrategy(ui.selectedUnit, ui.activeStrategy, target);
        const sNm = ui.activeStrategy.name.replace(/\s/g, '');
        const tier = ui.activeStrategy.mpCost >= 16 ? 3 : ui.activeStrategy.mpCost >= 8 ? 2 : 1;
        const fxTargets = res.aoeHits && res.aoeHits.length > 0
          ? res.aoeHits.map((h) => ({ hx: h.unit.hx, hy: h.unit.hy }))
          : ui.activeStrategy.targetType === 'self_aoe' || ui.activeStrategy.targetType === 'self_aoe_any'
            ? engine.units.filter((u) => u.alive && !engine.isHostile(ui.selectedUnit.faction, u.faction) && Math.abs(u.hx - ui.selectedUnit.hx) + Math.abs(u.hy - ui.selectedUnit.hy) <= 2).map((u) => ({ hx: u.hx, hy: u.hy }))
            : [{ hx: target.hx, hy: target.hy }];
        ui.spellFx = {
          hx: target.hx,
          hy: target.hy,
          casterHx: ui.selectedUnit.hx,
          casterHy: ui.selectedUnit.hy,
          casterFaceId: ui.selectedUnit.general.faceId,
          chantText: `${ui.selectedUnit.general.name}：「${sNm}！」`,
          tier,
          targets: fxTargets,
          element: ui.activeStrategy.element,
          tick: 0,
          maxTick: 36,
        };
        // Authentic 1995 REKO3: Offensive elemental strategies (火計/水計/落石) open the close-up combat scene with caster soldiers launching fire piles/waves/rocks!
        if (ui.combatAnimEnabled && ['fire', 'water', 'rock'].includes(ui.activeStrategy.element)) {
          const caster = ui.selectedUnit;
          const strat = ui.activeStrategy;
          const tAttr = engine.getTerrainAttr(target.hx, target.hy);
          clearSelection();
          combatCloseup.startStrategy(caster, target, strat, res, () => {
            showStrategyLog(res, true);
            checkAutoEndPlayerPhase();
          }, tAttr);
        } else {
          showStrategyLog(res, false);
          clearSelection();
          checkAutoEndPlayerPhase();
        }
      } else {
        cancelCurrentAction();
      }
      return;
    }

    if (ui.mode === 'ITEM_TARGET' && ui.selectedUnit && ui.activeItem) {
      const target = ui.attackTargets.find((t) => t.hx === hx && t.hy === hy);
      if (target) {
        engine.checkTileLoot(ui.selectedUnit);
        if (engine.canTriggerStageDuel(ui.selectedUnit, target)) {
          startStageDuel(ui.selectedUnit, target);
          return;
        }
        const res = engine.executeItem(ui.selectedUnit, ui.activeItem, target);
        if (res) {
          audio.sfxFire();
          const hits = res.aoeHits && res.aoeHits.length > 0 ? res.aoeHits : [{ unit: target, dmg: res.amount }];
          for (const h of hits) {
            addFloatText(h.unit.hx, h.unit.hy, `-${h.dmg}`, '#ff9944');
            if (!h.unit.alive) {
              if (!ui.retreatGhosts) ui.retreatGhosts = [];
              ui.retreatGhosts.push({ hx: h.unit.hx, hy: h.unit.hy, spriteRow: h.unit.spriteRow, tick: 0, maxTick: 32 });
            }
          }
          const lines =
            hits.length > 1
              ? [`${ui.selectedUnit.general.name} 投擲「${ui.activeItem.name}」，波及 ${hits.length} 支敵軍，對 ${target.general.name} 造成 ${res.amount} 點傷害！`]
              : [`${ui.selectedUnit.general.name} 使用「${ui.activeItem.name}」，造成 ${target.general.name} ${res.amount} 點傷害！`];
          if (res.defeated) {
            lines.push(res.retreatLine ? `${target.general.name}：「${res.retreatLine}」` : `${target.general.name} 部隊撤退！`);
          }
          setDialogue(lines.join('\n'), '');
        }
        clearSelection();
        checkAutoEndPlayerPhase();
      } else {
        cancelCurrentAction();
      }
    }
  });

  // === Mobile Touch Controls (1-finger drag map pan, tap to select, 2-finger tap to cancel) ===
  const touchState = { active: false, dragging: false, startX: 0, startY: 0, lastX: 0, lastY: 0 };
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        touchState.active = false;
        if (scene === 'BATTLE') cancelCurrentAction();
        return;
      }
      if (e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      const p = toLogical(t);
      ui.mouseDrag.down = false;
      ui.mouseDrag.dragging = false;
      ui.mouseDrag.suppressClick = false;
      touchState.active = true;
      touchState.dragging = false;
      touchState.startClientX = t.clientX;
      touchState.startClientY = t.clientY;
      touchState.startX = p.x;
      touchState.startY = p.y;
      touchState.lastX = p.x;
      touchState.lastY = p.y;
      // Update hover/cursor immediately for crisp mobile feedback
      if (scene === 'TITLE') titleEnding.handleMouseMove(p);
      else if (scene === 'CAMP') camp.handleMouseMove(p);
      else if (scene === 'BATTLE' && hitRect(p, LAYOUT.MAP_VIEW) && engine) {
        const hx = Math.floor((p.x - LAYOUT.MAP_VIEW.x + ui.camX) / 32);
        const hy = Math.floor((p.y - LAYOUT.MAP_VIEW.y + ui.camY) / 32);
        if (engine.inBounds(hx, hy)) ui.cursor = { hx, hy };
      }
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (!touchState.active || e.touches.length !== 1) return;
      e.preventDefault();
      const p = toLogical(e.touches[0]);
      const dx = p.x - touchState.lastX;
      const dy = p.y - touchState.lastY;
      const totalDist = Math.hypot(p.x - touchState.startX, p.y - touchState.startY);
      // Generous finger-tap deadzone (18px, or 26px during MOVE_SELECT) so tapping a unit or destination NEVER swallows the tap!
      const dragThreshold = ui.mode === 'MOVE_SELECT' ? 26 : 18;
      if (totalDist > dragThreshold) touchState.dragging = true;
      if (touchState.dragging && scene === 'BATTLE' && ui.mode !== 'AI_TURN' && ui.mode !== 'DUEL' && ui.mode !== 'INTRO' && !ui.popupMenu) {
        ui.camX -= dx;
        ui.camY -= dy;
        clampCamera();
      }
      touchState.lastX = p.x;
      touchState.lastY = p.y;
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchend',
    (e) => {
      if (!touchState.active) return;
      e.preventDefault();
      const wasDrag = touchState.dragging;
      touchState.active = false;
      touchState.dragging = false;
      ui.mouseDrag.suppressClick = false;
      if (!wasDrag && e.changedTouches.length > 0) {
        const cx = touchState.startClientX ?? e.changedTouches[0].clientX;
        const cy = touchState.startClientY ?? e.changedTouches[0].clientY;
        canvas.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
      }
    },
    { passive: false }
  );

  window.addEventListener('keydown', (e) => {
    ui.demoIdleTicks = 0;
    if (ui.isDemoMode) {
      ui.isDemoMode = false;
      audio.stopBgm();
      titleEnding.mode = 'TITLE';
      scene = 'TITLE';
      setDialogue('', '');
      return;
    }
    ui.keys.add(e.key);
    if (scene === 'TITLE' && (titleEnding.mode === 'OPENING_INTRO' || titleEnding.mode === 'PROLOGUE') && e.key === 'Escape') {
      if (titleEnding.mode === 'OPENING_INTRO') {
        titleEnding.mode = 'TITLE';
      } else {
        camp.activeChapterCg = null;
        scene = 'CAMP';
        audio.startBgm('camp');
      }
      return;
    }
    if (scene === 'WORLDMAP' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
      worldMap.skip();
      return;
    }
    if (scene === 'CAMP' && e.key === 'Escape') {
      if (camp.activeChapterCg) {
        camp.activeChapterCg = null;
      } else if (camp.subView !== 'MAP') {
        camp.exchangePending = null;
        camp.subView = 'MAP';
      } else if (camp.activeDialogue) {
        camp.activeDialogue = null;
      }
      return;
    }
    if (scene === 'CAMP' && camp.activeChapterCg && (e.key === 'Enter' || e.key === ' ')) {
      camp.activeChapterCg = null;
      return;
    }
    if (scene !== 'BATTLE') return;
    if (e.key === 'Escape') {
      if (ui.victoryConditionModal) {
      ui.victoryConditionModal = null;
      if (ui.mode === 'VICTORY_COND_MODAL') ui.mode = 'IDLE';
      audio.sfxSelect();
      return;
    }

    if (ui.mode === 'INTRO') {
        ui.introIndex = (currentStage.introScript || []).length;
        showIntroStep();
      } else {
        cancelCurrentAction();
      }
    } else if (ui.popupMenu && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const items = ui.popupMenu.items || [];
      if (items.length > 0) {
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        let next = ui.popupMenu.hoverIdx ?? 0;
        for (let step = 0; step < items.length; step++) {
          next = (next + dir + items.length) % items.length;
          if (!items[next].disabled) break;
        }
        ui.popupMenu.hoverIdx = next;
        audio.sfxSelect();
      }
    } else if (ui.popupMenu && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const m = ui.popupMenu;
      const rect = canvas.getBoundingClientRect();
      const idx = Math.max(0, Math.min(m.items.length - 1, m.hoverIdx ?? 0));
      const lx = m.x + m.w / 2;
      const ly = m.y + 8 + idx * 22 + 10;
      canvas.dispatchEvent(new MouseEvent('click', {
        clientX: rect.left + (lx / LOGICAL_W) * rect.width,
        clientY: rect.top + (ly / LOGICAL_H) * rect.height,
        bubbles: true,
      }));
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (ui.victoryConditionModal) {
      ui.victoryConditionModal = null;
      if (ui.mode === 'VICTORY_COND_MODAL') ui.mode = 'IDLE';
      audio.sfxSelect();
      return;
    }

    if (ui.mode === 'INTRO') {
        ui.introIndex += 1;
        showIntroStep();
      } else if (ui.mode === 'DUEL') {
        advanceDuelStep();
      }
    }
  });
  window.addEventListener('keyup', (e) => ui.keys.delete(e.key));

  function update() {
    ui.tick++;
    if (scene === 'TITLE') {
      titleEnding.update();
      // Authentic MAIN.EXE Demo Mode (展示方式): after 25s idle on Title Screen, launch live AI battle showcase!
      if (titleEnding.mode === 'TITLE') {
        ui.demoIdleTicks += 1;
        if (ui.demoIdleTicks >= 1500) {
          ui.demoIdleTicks = 0;
          ui.isDemoMode = true;
          startBattle(STAGES[0], { gold: 500, inventory: {}, roster: camp.roster, campaignFlags: {} });
          ui.introIndex = (STAGES[0].introScript || []).length;
          ui.victoryConditionModal = null;
          ui.mode = 'IDLE';
          setDialogue('── 展示方式（點擊或按任意鍵離開展示方式．）──', '');
          startAiPhases();
        }
      } else {
        ui.demoIdleTicks = 0;
      }
      return;
    }
    if (scene === 'WORLDMAP') {
      worldMap.update();
      return;
    }
    if (scene === 'BATTLE') {
      if (combatCloseup.active) {
        combatCloseup.update();
        return;
      }
      const speed = 5;
      if (ui.mode !== 'AI_TURN' && ui.mode !== 'DUEL' && ui.mode !== 'INTRO') {
        if (ui.keys.has('ArrowLeft') || ui.keys.has('a')) ui.camX -= speed;
        if (ui.keys.has('ArrowRight') || ui.keys.has('d')) ui.camX += speed;
        if (ui.keys.has('ArrowUp') || ui.keys.has('w')) ui.camY -= speed;
        if (ui.keys.has('ArrowDown') || ui.keys.has('s')) ui.camY += speed;
        // Authentic 1995 mouse edge-scrolling inside battlefield viewport!
        if (ui.mousePos && !ui.popupMenu && !ui.mouseDrag.down && hitRect(ui.mousePos, LAYOUT.MAP_VIEW)) {
          const vp = LAYOUT.MAP_VIEW;
          const margin = 22;
          if (ui.mousePos.x < vp.x + margin) ui.camX -= speed;
          else if (ui.mousePos.x > vp.x + vp.w - margin) ui.camX += speed;
          if (ui.mousePos.y < vp.y + margin) ui.camY -= speed;
          else if (ui.mousePos.y > vp.y + vp.h - margin) ui.camY += speed;
        }
        clampCamera();
      }
      if (ui.duel) {
        if ((ui.duel.introTick || 0) < 46) {
          ui.duel.introTick = (ui.duel.introTick || 0) + 1;
          if (ui.duel.introTick === 10 || ui.duel.introTick === 24) audio.sfxStep?.();
        }
        if (ui.duel.clashTick > 0) {
          ui.duel.clashTick += 1;
          if (ui.duel.clashTick === 8 || ui.duel.clashTick === 46) audio.sfxStep?.();
          if (ui.duel.clashTick === 20 || ui.duel.clashTick === 34) {
            audio.sfxDuelSlash();
            ui.duel.flashFrames = 10;
            if (ui.duel.clashTick === 34 && ui.duel.pendingDefeatRight) ui.duel.rightDefeated = true;
          }
          if (ui.duel.clashTick >= (ui.duel.clashMax || 76)) {
            ui.duel.clashTick = 0;
          }
        }
        if (ui.duel.flashFrames > 0) ui.duel.flashFrames -= 1;
        if (ui.duel.rightDefeated) ui.duel.defeatTick = (ui.duel.defeatTick || 0) + 1;
        // Authentic 1995 continuous automatic duel pacing (still click-to-advance immediately anytime!)
        if ((ui.duel.introTick || 0) >= 46 && ui.duel.clashTick === 0) {
          ui.duel.autoAdvanceTick = (ui.duel.autoAdvanceTick || 0) + 1;
          if (ui.duel.autoAdvanceTick >= 115) {
            advanceDuelStep();
          }
        }
      }
      if ((ui.critFlashFrames || 0) > 0) ui.critFlashFrames -= 1;
      if (ui.retreatGhosts && ui.retreatGhosts.length > 0) {
        for (const gh of ui.retreatGhosts) gh.tick += 1;
        ui.retreatGhosts = ui.retreatGhosts.filter((gh) => gh.tick < gh.maxTick);
      }
      if (ui.spellFx) {
        ui.spellFx.tick += 1;
        if (ui.spellFx.tick >= ui.spellFx.maxTick) ui.spellFx = null;
      }
      if (ui.phaseBanner) {
        ui.phaseBanner.tick += 1;
        if (ui.phaseBanner.tick >= ui.phaseBanner.maxTick) ui.phaseBanner = null;
      }
      if (ui.clashFx) {
        ui.clashFx.tick += 1;
        if (ui.clashFx.tick >= ui.clashFx.maxTick) ui.clashFx = null;
      }
      for (const fx of ui.floatTexts) {
        fx.rise += 0.4;
        fx.life -= 1;
      }
      ui.floatTexts = ui.floatTexts.filter((fx) => fx.life > 0);
    }
  }

  function render() {
    if (scene === 'TITLE') {
      titleEnding.render(renderer, campFrame, storyCgs, indoorMaps, campNpcs, ui, worldMapImg, unitSprites, getPmapImage, getStoryCg);
      renderer.applyPostFilter(ui.visualMode);
      return;
    }
    if (scene === 'WORLDMAP') {
      worldMap.render(renderer, campFrame, worldMapImg, unitSprites, camp.gold, camp.roster[0].level);
      renderer.applyPostFilter(ui.visualMode);
      return;
    }
    if (scene === 'CAMP') {
      camp.visualMode = ui.visualMode;
      camp.render(renderer, campFrame, campMaps, campNpcs, storyCgs, unitSprites, worldMapImg, indoorMaps);
      renderer.applyPostFilter(ui.visualMode);
      return;
    }
    if (!engine || !currentStage) return;

    const tileset = currentStage.tileset === 'set2' ? tileset2 : tileset1;
    const hoveredUnit = engine.getUnitAt(ui.cursor.hx, ui.cursor.hy);
    const inspectedUnit = hoveredUnit || ui.selectedUnit || null;

    renderer.clear();
    renderer.drawBattlefield(engine, tileset, unitSprites, ui.camX, ui.camY, ui, specialSprites);
    renderer.drawBattleFrame(battleFrame);
    renderer.drawTopTitle(engine, weatherIconsImg);

    if (ui.rightPanelMode === 'ALLY_LIST' || ui.rightPanelMode === 'ENEMY_LIST') {
      ui.rightListBox = renderer.drawRightPanelList(engine, ui.rightPanelMode, ui.rightListPage || 0);
    } else if (ui.rightPanelMode === 'TERRAIN_INFO') {
      renderer.drawTerrainDetailPanel(engine, ui.cursor);
    } else {
      const portraitImg = inspectedUnit ? getFace(inspectedUnit.general.faceId) : null;
      const isSelectedUnit = Boolean(ui.selectedUnit && ui.selectedUnit === inspectedUnit);
      renderer.drawRightPanel(engine, inspectedUnit, ui.cursor, portraitImg, isSelectedUnit);
    }
    ui.liveMinimapRect = renderer.drawLiveMinimap(engine, ui.camX, ui.camY, ui.tick, tileset);

    if (ui.spellFx) {
      renderer.drawSpellEffect(
        ui.spellFx,
        ui.camX,
        ui.camY,
        specialSprites,
        unitSprites,
        ui.spellFx.casterFaceId !== undefined ? getFace(ui.spellFx.casterFaceId) : null
      );
    }
    if (ui.phaseBanner) {
      renderer.drawPhaseBanner(ui.phaseBanner);
    }
    if (ui.clashFx) {
      renderer.drawClashEffect(ui.clashFx, ui.camX, ui.camY);
    }
    if (ui.victorySummary) {
      renderer.drawVictorySummaryModal(ui.victorySummary);
    }
    if (ui.duel) {
      renderer.drawDuelOverlay(ui.duel, getFace(ui.duel.leftFaceId), getFace(ui.duel.rightFaceId), combatAssets, ui.tick);
    }
    if (combatCloseup.active) {
      combatCloseup.render(renderer, combatAssets);
    }
    if (ui.mode === 'MINIMAP') {
      ui.minimapRect = renderer.drawMinimapOverlay(engine, ui.camX, ui.camY, ui.tick);
    } else if (ui.mode === 'UNIT_LIST') {
      ui.unitListRect = renderer.drawUnitListOverlay(engine, 0);
    }
    if (ui.terrainPopup && ui.mode === 'IDLE') {
      renderer.drawTerrainPopup(engine, ui.terrainPopup, ui.camX, ui.camY, tileset, ui.tick);
    } else if (ui.mode === 'IDLE' && hoveredUnit && !ui.popupMenu && !ui.messageText && !combatCloseup.active) {
      renderer.drawUnitHoverPopup(hoveredUnit, ui.camX, ui.camY);
    }
    if (ui.victoryConditionModal) {
      renderer.drawVictoryConditionModal(ui.victoryConditionModal);
    }
    if (ui.popupMenu) {
      renderer.drawPopupMenu(ui.popupMenu);
    }
    // Smooth fade-in / fade-out for battle dialogue boxes (authentic 1995 REKO3!)
    if (ui.messageText) {
      ui.msgAlpha = Math.min(1, (ui.msgAlpha ?? 0) + 0.16);
      renderer.drawMessageOverlay(
        ui.messageText,
        ui.messageHint,
        ui.speakerName,
        getFace(ui.speakerFaceId),
        getBattleDialoguePos(),
        ui.msgAlpha,
        ui.tick
      );
    } else if ((ui.msgAlpha || 0) > 0.04 && ui.fadeMsg) {
      ui.msgAlpha = Math.max(0, ui.msgAlpha - 0.16);
      renderer.drawMessageOverlay(
        ui.fadeMsg.text,
        ui.fadeMsg.hint,
        ui.fadeMsg.speakerName,
        getFace(ui.fadeMsg.speakerFaceId),
        getBattleDialoguePos(),
        ui.msgAlpha,
        ui.tick
      );
    }
    renderer.applyPostFilter(ui.visualMode);
  }

  function loop() {
    requestAnimationFrame(loop);
    try {
      update();
      render();
    } catch (err) {
      console.error('REKO3 frame error:', err);
    }
  }

  requestAnimationFrame(loop);
}

main().catch((err) => console.error('REKO3 init error:', err));
