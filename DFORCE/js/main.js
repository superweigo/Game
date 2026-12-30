/**
 * 《光明戰史》DFORCE — Authentic 1995 DOS-Feel Main Controller
 * Pure 360x240 (720x480 2x) full-frame experience:
 *  - Exact 6-item DOS Title Menu (SYS.TAB 450..455) with keyboard & mouse controls
 *  - Authentic Gender (PCX360_05/04), Naming (NAME.TAB), Story (8x STORY.LZS)
 *  - World Map (BIGMAP + BIGICON) & Town (BG.LZS: Shop/Inn/Church/Party/Deploy)
 *  - Full-bleed Tactical Battle Canvas with floating DOS windows, keyboard cursor + mouse,
 *    in-frame Battle Cutscenes (BMAP+FG+ACK+MAGIC), TALK.BLK dialogues, and 6-slot Save/Load
 */

import { DataLoader, cleanText } from "./dataLoader.js";
import { AudioEngine } from "./audioEngine.js";
import { TacticsEngine, TERRAIN_NAMES, MOVE_TYPE_NAMES, INNATE_SKILL_NAMES } from "./tacticsEngine.js";
import { MapRenderer } from "./renderer.js";
import { BattleAnimator } from "./battleAnimator.js";
import { MoviePlayer } from "./moviePlayer.js";
import { BitmapFontRenderer } from "./bitmapFont.js";

const loader = new DataLoader();
const audio = new AudioEngine();
const bitmapFont = new BitmapFontRenderer();
let engine = null;
let renderer = null;
let battleAnim = null;
let moviePlayer = null;
let useBitmapFont = false;
let msgSpeed = "fast"; // "fast" (18ms/char) | "slow" (50ms/char)
let copyProtectEnabled = false; // Optional authentic 1995 DOS SYS.TAB[31..32] graphic password screen
let winRgb = [27, 120, 103]; // Original SYS.TAB RGB window background color

function applyWinRgb() {
  document.documentElement.style.setProperty("--dos-win-bg", `rgb(${winRgb[0]}, ${winRgb[1]}, ${winRgb[2]})`);
  try { localStorage.setItem("dforce_win_rgb", JSON.stringify(winRgb)); } catch {}
}

let mode = "loading"; // "title" | "create" | "story" | "world" | "town" | "editor" | "music" | "battle"
let actionState = "idle"; // "idle" | "move" | "cmd" | "attack" | "spell" | "enemy_turn"
let activeMoveData = null;
let activeSpell = null;
let titleCursor = 0;
let storyIdx = 0;
let worldLocations = [];
let worldHero = { x: 10, y: 50, facing: 0, step: 0 };
let worldCam = { x: 0, y: 0 };
const WORLD_TILE_PX = 24; // 64 * 24 = 1536x1536 authentic scrolling continent!
let worldMenuActive = false;
let lastWorldNodeId = -1;
let townState = {
  name: "聖克魯茲城",
  bgId: 1,
  heroX: 360,
  heroY: 360,
  facing: 0,
  step: 0,
  // Exact TALK.BLK & FACE2 NPC portraits: 97=旅店接待員, 92=聖域神父, 93=武器店主, 94=道具店主, 103=聖克魯茲國王!
  npcs: [
    { id: "inn", name: "旅店接待員", charId: 97, x: 150, y: 300, talkId: 1170 },
    { id: "church", name: "聖域神父", charId: 92, x: 305, y: 295, talkId: 1169 },
    { id: "weapon_shop", name: "武器店主", charId: 93, x: 440, y: 295, talkId: 1171 },
    { id: "villager", name: "聖克魯茲國王", charId: 103, x: 605, y: 330, talkId: 81 },
    { id: "item_shop", name: "道具店主", charId: 94, x: 515, y: 295, talkId: 1181 },
  ],
};
let editorReturnScreen = "world";
let editorState = {
  slot: 1,
  mapId: 0,
  battleBgId: 1,
  battleFgId: 1,
  mode: "tile", // "tile" | "enemy" | "erase"
  brushTile: 0,
  enemyCharId: 31,
  grid: null,
  tileTerrainCost: null,
  enemies: [],
  painting: false,
};
let musicBandTimer = null;
let musicBandFrame = 0;
let cursorTile = { x: 18, y: 4 };
let bossTalkDone = false;
let isDragging = false;
let dragMoved = false;
let lastMouse = { x: 0, y: 0 };

const $ = (id) => document.getElementById(id);

const STORY_SLIDES = [
  { img: "images/story/story_00.png", text: "遠古的聖克魯茲大陸，曾籠罩在暗黑大魔王洛馬的陰影之下……" },
  { img: "images/story/story_01.png", text: "五百年前，四名勇士深入地下魔宮，與大魔王展開撼動天地的決戰。" },
  { img: "images/story/story_02.png", text: "勇者取出六顆神聖寶珠，將無法徹底毀滅的大魔王封印於大地深處。" },
  { img: "images/story/story_03.png", text: "六顆寶珠被分別安置在大陸各處的神殿，世代由聖騎士團守護。" },
  { img: "images/story/story_04.png", text: "數百年和平過去，邪惡的大法師再度窺伺封印之力，妖魔大軍蠢蠢欲動。" },
  { img: "images/story/story_05.png", text: "古老神殿遭到襲擊，各地村鎮紛紛傳來魔軍進逼的急報……" },
  { img: "images/story/story_06.png", text: "聖克魯茲國王下令召集聖騎士團，派遣年輕的勇者率領精銳出征！" },
  { img: "images/story/story_07.png", text: "劍與魔法交織的命運之戰——《光明戰史》正式揭開序幕！" },
];

// Authentic TALK.BLK dialogue sequences across all 31 campaign & bonus stages!
const STAGE_DIALOGUES = {
  0: [81, 82, 83, 84, 86, 88, 89, 90, 91, 92],
  1: [95, 96, 97, 99, 100, 101, 104, 105],
  2: [106, 107, 108],
  3: [292, 293, 295],
  4: [305, 306],
  5: [399, 424, 425],
  6: [325, 326, 332],
  7: [509, 518],
  8: [541, 565, 571],
  9: [590, 591],
  10: [611, 612, 615],
  11: [647, 648],
  12: [728, 732],
  13: [750, 751],
  14: [770, 771],
  15: [790, 791],
  16: [810, 811],
  17: [830, 831],
  18: [846, 847, 849, 850],
  19: [880, 881],
  20: [910, 911],
  21: [1032, 1038, 1040],
  22: [1050, 1051],
  23: [1070, 1071],
  24: [1090, 1091],
  25: [1105, 1106],
  26: [1120, 1121],
  27: [1135, 1136],
  28: [1145, 1146],
  29: [1155, 1156, 1157],
  30: [1426, 1159, 1160, 1161, 1162, 1163, 1164, 1165, 1166, 1167, 1168],
};

const ENDING_EPILOGUES = [1158, 1231, 1232, 1206, 1226, 1235];

// Mid-battle Boss encounter dialogues across all 31 stages (TALK.BLK)
const BOSS_BATTLE_DIALOGUES = {
  0: [93, 94],   1: [102, 103], 2: [109, 110], 3: [296, 297], 4: [307, 308],
  5: [426, 427], 6: [333, 334], 7: [519, 520], 8: [572, 573], 9: [592, 593],
  10: [616, 617], 11: [649, 650], 12: [733, 734], 13: [752, 753], 14: [772, 773],
  15: [792, 793], 16: [812, 813], 17: [832, 833], 18: [851, 852], 19: [882, 883],
  20: [912, 913], 21: [1041, 1042], 22: [1052, 1053], 23: [1072, 1073], 24: [1092, 1093],
  25: [1107, 1108], 26: [1122, 1123], 27: [1137, 1138], 28: [1147, 1148], 29: [1157, 1158],
  30: [1167, 1168],
};

// Post-battle victory / companion recruitment dialogues across stages 0..28 (TALK.BLK)
const STAGE_VICTORY_DIALOGUES = {
  0: [95],   1: [104],  2: [111],  3: [298],  4: [309],
  5: [428],  6: [335],  7: [521],  8: [574],  9: [594],
  10: [618], 11: [651], 12: [735], 13: [754], 14: [774],
  15: [794], 16: [814], 17: [834], 18: [853], 19: [884],
  20: [914], 21: [1043], 22: [1054], 23: [1074], 24: [1094],
  25: [1109], 26: [1124], 27: [1139], 28: [1149],
};

function iconSpan(iconIdx) {
  const col = iconIdx % 16;
  const row = Math.floor(iconIdx / 16);
  return `<span class="df-icon" style="background-position:-${col * 24}px -${row * 24}px;"></span>`;
}

function triggerIrisWipe() {
  const el = $("iris-overlay");
  if (!el) return;
  el.classList.remove("hidden");
  el.style.animation = "none";
  void el.offsetWidth;
  el.style.animation = "";
  setTimeout(() => el.classList.add("hidden"), 350);
}

function showScreen(next) {
  if (mode !== next && mode !== "loading") triggerIrisWipe();
  mode = next;
  ["loading", "movie", "title", "create", "story", "world", "town", "editor", "music", "battle"].forEach((s) => {
    const el = $(`${s}-screen`);
    if (el) el.classList.toggle("hidden", s !== next);
  });
  if (next !== "music" && musicBandTimer) {
    clearInterval(musicBandTimer);
    musicBandTimer = null;
  }
  if (next !== "battle") {
    if (renderer) renderer.edgeScrollDir = { x: 0, y: 0 };
    $("battle-cmd-win").classList.add("hidden");
    $("battle-sub-win").classList.add("hidden");
    $("result-modal").classList.add("hidden");
  }
  if (next === "world") {
    worldMenuActive = false;
    $("world-cmd-win").classList.add("hidden");
    $("world-sub-win").classList.add("hidden");
    drawWorldMap();
    updateWorldTop();
  }
  if (next === "town") {
    renderTownInterior();
  }
  if (next === "editor") {
    renderEditor();
  }
  if (next === "title") {
    $("title-bg-img").src = loader.resolveImageUrl("images/pcx360/pcx360_00.png").url;
    renderTitleMenu();
  }
}

async function playMovie(dfmovUrl, bgmId = null, fps = 12) {
  const prev = mode;
  showScreen("movie");
  if (bgmId != null) audio.playBgm(bgmId);
  const el = $("movie-screen");
  const stopNow = () => { moviePlayer.stop(); };
  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); stopNow(); }
  };
  el.onclick = stopNow;
  window.addEventListener("keydown", onKey);
  await moviePlayer.play(dfmovUrl, fps);
  el.onclick = null;
  window.removeEventListener("keydown", onKey);
  return prev;
}

/* --------------------------------------------------------------------------
 * Boot
 * ------------------------------------------------------------------------ */
async function boot() {
  try {
    await loader.init((msg) => {
      $("loading-text").textContent = msg;
    });
    await bitmapFont.init();
    bitmapFont.buildCharMap(loader.specs.dialogues.dialogues || []);
    try {
      const savedRgb = JSON.parse(localStorage.getItem("dforce_win_rgb") || "null");
      if (Array.isArray(savedRgb) && savedRgb.length === 3) winRgb = savedRgb;
    } catch {}
    applyWinRgb();
    engine = new TacticsEngine(loader);
    renderer = new MapRenderer($("battle-canvas"), loader, engine);
    renderer.scale = 2; // Exact 2x of native 360x240 -> 720x480!
    battleAnim = new BattleAnimator($("cutscene-canvas"), loader);
    moviePlayer = new MoviePlayer($("movie-canvas"));

    $("title-bg-img").src = loader.resolveImageUrl("images/pcx360/pcx360_00.png").url;

    const bgmTitles = new Map(
      loader.specs.sysStrings.categories.bgm_titles.map((b) => [b.track_index, cleanText(b.text)])
    );
    initCreateScreen();
    initWorldLocations();
    initMusicRoom(bgmTitles);
    bindEvents();

    showScreen("title");
    // Authentic 1995 DOS multi-segment opening boot sequence: OPEN.LZS -> DF_0E.LZS -> DF_0D.LZS (click/Enter/ESC skips to Title!)
    (async () => {
      for (const [mv, fps] of [
        ["assets/movies/open.dfmov", 12],
        ["assets/movies/df_0e.dfmov", 12],
        ["assets/movies/df_0d.dfmov", 12],
      ]) {
        await playMovie(mv, null, fps);
        if (mode !== "movie") return; // skipped by user
      }
      if (mode === "movie") showScreen("title");
    })();

    let lastTs = performance.now();
    function frame(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (mode === "battle" && renderer) {
        renderer.update(dt);
        renderer.render();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  } catch (err) {
    $("loading-text").textContent = `載入失敗：${err.message}`;
    console.error(err);
  }
}

/* --------------------------------------------------------------------------
 * 1. Authentic 8-Item DOS Title Menu (Exact SYS.TAB[0..7] Order & Wording)
 * ------------------------------------------------------------------------ */
function getTitleItems() {
  return [
    {
      label: "開始遊戲",
      icon: 1,
      action: () => {
        audio.unlock(); audio.playSfx(0);
        if (copyProtectEnabled) openCopyProtectModal(() => openCreateScreen());
        else openCreateScreen();
      },
    },
    { label: "繼續遊戲", icon: 4,  disabled: !engine.hasSave(), action: () => { audio.unlock(); audio.playSfx(0); openSaveModal("load"); } },
    { label: "系統設定", icon: 5,  action: () => { audio.unlock(); audio.playSfx(0); openSettingsModal(); } },
    { label: "離開遊戲", icon: 6,  action: () => { audio.unlock(); audio.playSfx(2); showQuitConfirm(); } },
    { label: "音樂欣賞", icon: 22, action: () => { audio.unlock(); audio.playSfx(0); showScreen("music"); } },
    { label: "設計戰場", icon: 19, action: () => { audio.unlock(); audio.playSfx(0); openScenarioEditor("title"); } },
    { label: "選擇戰役", icon: 17, disabled: engine.clearedStages.size === 0, action: () => { audio.unlock(); audio.playSfx(0); openStageSelectModal(); } },
    {
      label: "結局畫面",
      icon: 9,
      disabled: !engine.clearedStages.has(29),
      action: () => {
        audio.unlock(); audio.playSfx(0);
        const ep = engine.getBranchingEndingDialogues();
        playMovie("assets/movies/end.dfmov", 24, 10)
          .then(() => playMovie("assets/movies/end1.dfmov", 24, 10))
          .then(() => { showScreen("battle"); return playDialogueSequence(ep); })
          .then(() => showScreen("title"));
      },
    },
  ];
}

function showTitleNotice(talkId) {
  const dlg = $("title-dlg");
  $("title-dlg-face").src = loader.resolveImageUrl(loader.getPortraitRelPath(91)).url;
  $("title-dlg-face").className = "port-img pixel-blink";
  $("title-dlg-text").textContent = loader.getDialogueText(talkId, engine.heroName);
  const ch = $("title-dlg-choices");
  ch.innerHTML = "";
  const bOk = document.createElement("button");
  bOk.className = "dos-mini-btn gold";
  bOk.textContent = "決定";
  bOk.onclick = () => { audio.playSfx(0); dlg.classList.add("hidden"); };
  ch.append(bOk);
  dlg.classList.remove("hidden");
}

function renderTitleMenu() {
  const box = $("title-menu");
  const items = getTitleItems();
  box.innerHTML = "";
  items.forEach((it, idx) => {
    const btn = document.createElement("button");
    btn.className = `dos-item ${idx === titleCursor ? "active" : ""}`;
    if (it.disabled) btn.style.opacity = "0.62";
    // 1:1 Original 1995 Left-Center 主選單: pure Chinese text, active row highlighted in cyan (#3a8c9e), no icons or arrows!
    btn.textContent = it.label;
    btn.onmouseenter = () => {
      if (titleCursor !== idx) {
        titleCursor = idx;
        renderTitleMenu();
      }
    };
    btn.onclick = () => {
      audio.unlock();
      if (it.disabled) {
        audio.playSfx(2);
        showTitleNotice(1); // Authentic TALK.BLK #1: 這項功能目前沒有開放
      } else {
        it.action();
      }
    };
    box.appendChild(btn);
    if (idx === titleCursor) {
      btn.scrollIntoView({ block: "nearest" });
    }
  });
}

function showQuitConfirm() {
  const dlg = $("title-dlg");
  $("title-dlg-face").src = loader.resolveImageUrl(loader.getPortraitRelPath(91)).url;
  $("title-dlg-face").className = "port-img pixel-blink";
  $("title-dlg-text").textContent = loader.getDialogueText(2, engine.heroName);
  const ch = $("title-dlg-choices");
  ch.innerHTML = "";
  // Authentic SYS.TAB[1..2]: 是 / 否
  const bYes = document.createElement("button");
  bYes.className = "dos-mini-btn";
  bYes.textContent = "是";
  bYes.onclick = () => { audio.stopBgm(); dlg.classList.add("hidden"); };
  const bNo = document.createElement("button");
  bNo.className = "dos-mini-btn gold";
  bNo.textContent = "否";
  bNo.onclick = () => { audio.playSfx(0); dlg.classList.add("hidden"); };
  ch.append(bYes, bNo);
  dlg.classList.remove("hidden");
}

/* --------------------------------------------------------------------------
 * 2. Character Creation (PCX360_05/04 + NAME.TAB Bopomofo + TALK.BLK)
 * ------------------------------------------------------------------------ */
let createStage = "gender"; // "gender" | "gender_confirm" | "name" | "name_confirm" | "gate"

function setCreateTalk(talkId, nameOverride = null) {
  const raw = loader.getDialogueText(talkId, nameOverride || engine.heroName);
  $("create-dialogue").textContent = raw ? `※${raw}` : "";
}

function setCreateGenderSpotlight(gender) {
  engine.setHeroProfile(gender, $("hero-name-input").value || "光明");
  const imgRel = gender === "female" ? "images/pcx360/pcx360_04.png" : "images/pcx360/pcx360_05.png";
  $("create-spotlight-img").src = loader.resolveImageUrl(imgRel).url;
}

function showCreateYesNoIcons(onYes, onNo) {
  const box = $("create-confirm-icons");
  box.innerHTML = "";
  const bYes = document.createElement("button");
  bYes.className = "dos-cross-btn active";
  bYes.title = "是";
  bYes.innerHTML = iconSpan(1); // Authentic ICON.BLK #1 (是 / nodding person)
  bYes.onclick = () => { audio.playSfx(0); box.classList.add("hidden"); onYes(); };
  const bNo = document.createElement("button");
  bNo.className = "dos-cross-btn";
  bNo.title = "否";
  bNo.innerHTML = iconSpan(2); // Authentic ICON.BLK #2 (否 / shaking-head person)
  bNo.onclick = () => { audio.playSfx(2); box.classList.add("hidden"); onNo(); };
  box.append(bYes, bNo);
  box.classList.remove("hidden");
}

function openCreateScreen() {
  createStage = "gender";
  $("create-name-header").classList.add("hidden");
  $("create-name-win").classList.add("hidden");
  $("create-confirm-icons").classList.add("hidden");
  // Set authentic green-striped PC Computer Mascot portrait (FACE2 #91 = face2_27.png)
  const port = loader.resolveImageUrl(loader.getPortraitRelPath(91));
  const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(91));
  $("create-guide-face").src = port.url;
  $("create-guide-face").parentElement.style.backgroundImage = `url("${fbg.url}")`;
  $("create-guide-face").parentElement.style.backgroundSize = "100% 200%";
  $("create-guide-face").parentElement.style.backgroundPosition = "top";
  setCreateGenderSpotlight("male");
  setCreateTalk(3);
  audio.playBgm(10); // Original Hero Theme (英雄的主題曲)
  showScreen("create");
}

function initCreateScreen() {
  $("create-guide-face").src = loader.resolveImageUrl(loader.getPortraitRelPath(91)).url;
  const keysBox = $("bopomofo-keys");
  const alphaBox = $("alpha-keys");
  const charsBox = $("bopomofo-chars");
  const groups = loader.specs.nameInput.groups || [];
  groups.forEach((g, idx) => {
    const kb = document.createElement("button");
    kb.className = "bpm-cell";
    kb.textContent = g.bopomofo_key || "?";
    kb.onclick = () => {
      keysBox.querySelectorAll(".bpm-cell").forEach((b) => b.classList.remove("active"));
      kb.classList.add("active");
      charsBox.innerHTML = "";
      for (const ch of g.characters) {
        const cb = document.createElement("button");
        cb.className = "bpm-cell";
        cb.textContent = ch;
        cb.onclick = () => {
          const inp = $("hero-name-input");
          if (inp.value.length < 5) inp.value += ch;
          audio.playSfx(0);
        };
        charsBox.appendChild(cb);
      }
    };
    keysBox.appendChild(kb);
    if (idx === 0) kb.click();
  });
  // Authentic 1995 Naming Table A..Z English row (matches Screenshot 3!)
  if (alphaBox) {
    for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      const ab = document.createElement("button");
      ab.className = "bpm-cell";
      ab.textContent = ch;
      ab.onclick = () => {
        const inp = $("hero-name-input");
        if (inp.value.length < 5) inp.value += ch;
        audio.playSfx(0);
      };
      alphaBox.appendChild(ab);
    }
  }
}

/* --------------------------------------------------------------------------
 * 3. Opening Story (All 8 STORY.LZS scenes)
 * ------------------------------------------------------------------------ */
async function showStoryIntro() {
  audio.unlock();
  // OPEN.LZS already played on boot; New Game goes straight into the 8-slide Story prologue!
  storyIdx = 0;
  audio.playBgm(0);
  showScreen("story");
  renderStorySlide();
}

function renderStorySlide() {
  const slide = STORY_SLIDES[storyIdx];
  $("story-img").src = loader.resolveImageUrl(slide.img).url;
  const caption = storyIdx === STORY_SLIDES.length - 1
    ? loader.getDialogueText(8, engine.heroName) || slide.text
    : slide.text;
  $("story-caption").textContent = caption;
  $("story-progress").textContent = `${storyIdx + 1} / ${STORY_SLIDES.length}`;
}

function finishStoryToThroneRoom() {
  if (worldLocations.length) {
    worldHero.x = worldLocations[0].x;
    worldHero.y = worldLocations[0].y;
  }
  // Authentic 1995 Act 1 finale: enter St. Cruz Palace Throne Room (bmap1_42.png, Screenshot 2!)
  openTownInterior("聖克魯茲城", 1);
  townState.inRoom = true;
  townState.sceneBmapId = 42; // bmap1_42.png = Golden Dragon Throne Room!
  $("town-cmd-win").classList.add("hidden");
  $("town-port-win").classList.remove("hidden");
  $("town-msg-bar").classList.remove("hidden");
  renderTownInterior();
  const briefingIds = [81, 82, 83, 86, 87, 88, 89, 90, 91, 92, 93];
  let bIdx = 0;
  const showLine = () => {
    const id = briefingIds[bIdx];
    const isScout = id === 86 || id === 88;
    const isHero = id === 90 || id === 92;
    const cid = isHero ? engine.getHeroCharId() : isScout ? 3 : 103;
    setTownPortrait(cid, isHero ? engine.heroName : isScout ? "傳令兵" : "聖克魯茲國王");
    $("town-npc-text").textContent = `※${loader.getDialogueText(id, engine.heroName)}`;
  };
  showLine();
  const bar = $("town-msg-bar");
  const onStep = () => {
    bIdx++;
    audio.playSfx(0);
    if (bIdx < briefingIds.length) {
      showLine();
    } else {
      bar.removeEventListener("click", onStep);
      returnToTownExterior();
    }
  };
  bar.addEventListener("click", onStep);
}

function advanceStory() {
  audio.playSfx(0);
  storyIdx++;
  if (storyIdx >= STORY_SLIDES.length) {
    finishStoryToThroneRoom();
  } else {
    renderStorySlide();
  }
}

/* --------------------------------------------------------------------------
 * 4. World Map & Town (BIGMAP.LZS + BIGICON.BLK + BG.LZS)
 * ------------------------------------------------------------------------ */
function initWorldLocations() {
  // Use exact 49 (x, y) coordinates from BIGMAP.TAB[4000:4100] (falls back to cells if absent)
  const coords = loader.specs.worldMap.bigmap_tab.location_coords || [];
  if (coords.length) {
    worldLocations = coords.map((c) => ({ id: c.id, x: c.x, y: c.y, name: cleanText(c.name) }));
  } else {
    const seen = new Map();
    for (const c of loader.specs.worldMap.bigmap_tab.cells || []) {
      if (c.location_name && !seen.has(c.value)) {
        seen.set(c.value, { id: c.value, x: c.x, y: c.y, name: cleanText(c.location_name) });
      }
    }
    worldLocations = Array.from(seen.values()).sort((a, b) => a.id - b.id);
  }
  if (worldLocations.length) {
    worldHero.x = worldLocations[0].x;
    worldHero.y = worldLocations[0].y;
  }
}

function isWorldLandWalkable(wx, wy) {
  // Authentic BIGMAP.TAB + TMAP.TAB land/road/event passability
  const cells = loader.specs.worldMap.bigmap_tab.cells || [];
  for (const c of cells) {
    if (Math.hypot(c.x - wx, c.y - wy) <= 4.5) return true;
  }
  const tCells = (loader.specs.worldMap.tmap_tab && loader.specs.worldMap.tmap_tab.cells) || [];
  for (const tc of tCells) {
    if (Math.hypot(tc.x - wx, tc.y * 2 - wy) <= 3.5) return true;
  }
  for (let i = 0; i < worldLocations.length - 1; i++) {
    const a = worldLocations[i], b = worldLocations[i + 1];
    const abx = b.x - a.x, aby = b.y - a.y;
    const len2 = abx * abx + aby * aby || 1;
    const t = Math.max(0, Math.min(1, ((wx - a.x) * abx + (wy - a.y) * aby) / len2));
    const px = a.x + abx * t, py = a.y + aby * t;
    if (Math.hypot(wx - px, wy - py) <= 2.8) return true;
  }
  return false;
}

function tryMoveWorldHero(nx, ny) {
  const cx = Math.max(1, Math.min(78, nx));
  const cy = Math.max(1, Math.min(48, ny));
  if (isWorldLandWalkable(cx, cy)) {
    worldHero.x = cx; worldHero.y = cy;
    return true;
  }
  // Smooth wall-sliding along X or Y if hitting ocean/mountain boundary
  if (isWorldLandWalkable(cx, worldHero.y)) { worldHero.x = cx; return true; }
  if (isWorldLandWalkable(worldHero.x, cy)) { worldHero.y = cy; return true; }
  return false;
}

function getNearestWorldLocation(maxDist = 3.2) {
  let best = null, bestIdx = -1, bestD = maxDist;
  worldLocations.forEach((loc, idx) => {
    const d = Math.hypot(loc.x - worldHero.x, loc.y - worldHero.y);
    if (d < bestD) { bestD = d; best = loc; bestIdx = idx; }
  });
  return best ? { loc: best, idx: bestIdx } : null;
}

let worldHoverLabel = "";

function updateWorldTop() {
  // Clean 1995 World Map renders location label directly on canvas (Screenshot 3)
  const near = getNearestWorldLocation(3.2);
  worldHoverLabel = near ? near.loc.name : "";
}

// Exact mapping from BIGMAP.TAB worldLocations index -> Stage ID (0..29) for all non-town battlefields!
function getStageIdForWorldLoc(loc, idx) {
  if (!loc) return -1;
  const n = loc.name || "";
  if (n.includes("瀑布") || n.includes("城") && !n.includes("遺忘之城") && !n.includes("～") && !n.includes("∼")) return -1;
  if (n.includes("村") || n.includes("鎮") && !n.includes("洞穴") && !n.includes("礦場")) return -1;
  if (n === "吉普塞人的營地" || n === "吉普塞的小村莊") return -1;
  // Count how many non-town battle nodes precede idx in worldLocations (matches 1:1 with stages 0..29!)
  let stg = 0;
  for (let i = 0; i < worldLocations.length; i++) {
    const ln = worldLocations[i].name || "";
    const isTownOrSpecial =
      ln.includes("瀑布") ||
      (ln.includes("城") && !ln.includes("遺忘之城") && !ln.includes("～") && !ln.includes("∼")) ||
      ln.includes("村") ||
      (ln.includes("鎮") && !ln.includes("洞穴") && !ln.includes("礦場")) ||
      ln === "吉普塞人的營地" || ln === "吉普塞的小村莊";
    if (isTownOrSpecial) continue;
    if (i === idx) return Math.min(29, stg);
    stg++;
  }
  return -1;
}

function getWorldLocIndexForStage(stageId) {
  for (let i = 0; i < worldLocations.length; i++) {
    if (getStageIdForWorldLoc(worldLocations[i], i) === stageId) return i;
  }
  return 0;
}

async function drawWorldMap() {
  const canvas = $("world-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  // Original BIGMAP.LZS is a crisp 640x400 continent image! Render at 2x (1280x800) with smooth camera scroll!
  const mapW = 1280;
  const mapH = 800;

  // Map exact 80x50 BIGMAP.TAB coords pixel-perfectly onto 1280x800 (2x of 640x400) continent!
  const toPxX = (gx) => (gx / 80) * mapW;
  const toPxY = (gy) => (gy / 50) * mapH;

  worldCam.x = Math.max(0, Math.min(mapW - W, Math.round(toPxX(worldHero.x) - W / 2)));
  worldCam.y = Math.max(0, Math.min(mapH - H, Math.round(toPxY(worldHero.y) - H / 2)));

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#08203c";
  ctx.fillRect(0, 0, W, H);

  const bmFull = await loader.loadImage("images/bigmap/bigmap_640x400.png");

  ctx.save();
  ctx.translate(-worldCam.x, -worldCam.y);

  // Draw the 100% pixel-perfect 1995 St. Cruz Continent (640x400 scaled 2x -> 1280x800)!
  if (bmFull) {
    ctx.drawImage(bmFull.img, 0, 0, mapW, mapH);
  }

  // Draw clean location labels near the hero & highlight exact next story battlefield node!
  const curStory = engine.getCurrentStoryStage();
  const targetLocIdx = getWorldLocIndexForStage(curStory);
  ctx.font = "bold 12px PMingLiU, serif";
  worldLocations.forEach((loc, idx) => {
    const px = toPxX(loc.x), py = toPxY(loc.y);
    if (px < worldCam.x - 80 || px > worldCam.x + W + 80 || py < worldCam.y - 40 || py > worldCam.y + H + 40) return;
    const isNear = Math.hypot(loc.x - worldHero.x, loc.y - worldHero.y) < 10;
    const isNextTarget = idx === targetLocIdx;
    if (isNextTarget || isNear) {
      if (isNextTarget) {
        ctx.strokeStyle = "#fff2a6";
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 10, py - 10, 20, 20);
      }
      ctx.fillStyle = "#000";
      ctx.fillText(loc.name, px + 13, py + 5);
      ctx.fillStyle = isNextTarget ? "#fff2a6" : "#ffffff";
      ctx.fillText(loc.name, px + 12, py + 4);
    }
  });

  // Draw authentic BIGICON.BLK 8-direction World Map hero sprite (rows 2-3 of bigicon.png) + drifting clouds!
  const bigIconRes = await loader.loadImage("images/sheets/bigicon.png");
  const hx = toPxX(worldHero.x);
  const hy = toPxY(worldHero.y);
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.beginPath();
  ctx.ellipse(hx, hy + 14, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (bigIconRes) {
    // bigicon.png row 2-3: 0=up, 4=right, 8=down, 12=left (2 frames per direction)
    const dirBase = { 2: 0, 3: 4, 0: 8, 1: 12 }[worldHero.facing % 4] ?? 8;
    const spIdx = dirBase + (worldHero.step & 1);
    const col = spIdx % 10;
    const row = 2 + Math.floor(spIdx / 10);
    ctx.drawImage(bigIconRes.img, col * 32, row * 32, 32, 32, hx - 16, hy - 18, 32, 32);

    // Subtle drifting clouds from BIGICON.BLK row 0
    ctx.save();
    ctx.globalAlpha = 0.45;
    const tShift = (performance.now() * 0.012) % mapW;
    for (let c = 0; c < 5; c++) {
      const cx = (c * 270 + tShift) % mapW;
      const cy = 90 + (c * 145) % (mapH - 180);
      ctx.drawImage(bigIconRes.img, (c % 5) * 32, 0, 32, 32, cx, cy, 48, 48);
    }
    ctx.restore();
  }
  ctx.restore();

  // 1:1 Original 1995 World Map (Screenshot 3): crisp golden location name directly on map (no HUD bars / mini-radar!)
  const nearLoc = getNearestWorldLocation(3.8);
  const bannerLabel = worldHoverLabel || (nearLoc ? nearLoc.loc.name : "");
  if (bannerLabel) {
    ctx.save();
    ctx.font = "bold 22px PMingLiU, serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#101816";
    ctx.strokeText(bannerLabel, W * 0.56, H - 108);
    ctx.fillStyle = "#fff2a6";
    ctx.fillText(bannerLabel, W * 0.56, H - 108);
    ctx.restore();
  }
}

function enterWorldLocationAtHero() {
  const near = getNearestWorldLocation(3.5);
  const curStory = engine.getCurrentStoryStage();
  if (!near) {
    openTownInterior("聖克魯茲城", 1);
    return;
  }
  const { loc, idx } = near;
  const mappedStage = getStageIdForWorldLoc(loc, idx);
  if (loc.name.includes("瀑布")) {
    enterTrainingWaterfall();
  } else if (mappedStage < 0) {
    openTownInterior(loc.name, 1 + (idx % 6));
  } else {
    // Authentic linear story progression using exact node->stage mapping (0..29)!
    if (mappedStage > curStory && !engine.clearedStages.has(mappedStage)) {
      audio.playSfx(2);
      const st = loader.specs.stages.stages[curStory];
      worldHoverLabel = `請先出征第 ${curStory + 1} 關【${st ? st.title : ""}】`;
      drawWorldMap();
      return;
    }
    openWorldDeploy(mappedStage);
  }
}

/* --------------------------------------------------------------------------
 * 4B. 1:1 Original 1995 Town Panorama + Room-by-Room BMAP1/2 Scene Switching
 * ------------------------------------------------------------------------ */
function getBmapRelPath(bmapId) {
  const id = Math.max(1, Math.min(99, bmapId || 1));
  if (id < 64) return `images/bmap1/bmap1_${String(id).padStart(2, "0")}.png`;
  return `images/bmap2/bmap2_${String(id - 64).padStart(2, "0")}.png`;
}

function getTownExteriorBmapId(name = "") {
  if (name.includes("馬蘭")) return 6;
  if (name.includes("巴魯薩")) return 7;
  if (name.includes("丹托")) return 9;
  if (name.includes("艾隆")) return 13;
  if (name.includes("營地")) return 17;
  if (name.includes("小村莊")) return 19;
  if (name.includes("華特爾")) return 23;
  if (name.includes("多拉肯")) return 26;
  if (name.includes("安遜")) return 31;
  return 1; // 聖克魯茲城 (bmap1_01.png)
}

function getTownFacilities(townName = "聖克魯茲城") {
  const isStCruz = townName.includes("聖克魯茲");
  const isCastle = townName.includes("城");
  const palaceLabel = isStCruz ? "聖克魯茲王城" : isCastle ? `${townName}主屋` : `${townName}村長家`;
  const palaceBmap = isStCruz ? 42 : townName.includes("巴魯薩") ? 55 : 42;
  const innLabel = isStCruz ? "克魯茲旅店" : `${townName.replace(/[城村鎮]/g, "")}旅店`;
  const innBmap = isStCruz ? 46 : townName.includes("馬蘭") ? 49 : townName.includes("巴魯薩") ? 52 : townName.includes("丹托") ? 56 : townName.includes("艾隆") ? 60 : 46;
  const tavLabel = isStCruz ? "戰士酒館" : townName.includes("巴魯薩") ? "和平酒鋪" : townName.includes("丹托") ? "山區小酒店" : townName.includes("艾隆") ? "礦山酒館" : "酒館";
  const tavBmap = isStCruz ? 48 : townName.includes("巴魯薩") ? 53 : townName.includes("丹托") ? 57 : townName.includes("艾隆") ? 61 : 48;

  return [
    { id: "palace",  label: palaceLabel,      bmapId: palaceBmap, npcId: isCastle ? 103 : 99, npcName: isCastle ? "聖克魯茲國王" : "長老" },
    { id: "church",  label: "教會",           bmapId: 43,         npcId: 92,  npcName: "聖域神父" },
    { id: "weapon",  label: "武器屋",         bmapId: 44,         npcId: 93,  npcName: "武器店主" },
    { id: "item",    label: "道具店",         bmapId: 45,         npcId: 94,  npcName: "道具店主" },
    { id: "inn",     label: innLabel,         bmapId: innBmap,    npcId: 97,  npcName: "旅店接待員" },
    { id: "fortune", label: "拉米亞的占卜屋", bmapId: 47,         npcId: 98,  npcName: "占卜師拉米亞" },
    { id: "tavern",  label: tavLabel,         bmapId: tavBmap,    npcId: 96,  npcName: "酒館酒保" },
    { id: "houses",  label: "其他民家建築",   bmapId: 50,         npcId: 99,  npcName: "鎮民" },
    { id: "exit",    label: "離開城鎮",       bmapId: 0,          npcId: 0,   npcName: "" },
  ];
}

function getTownBgmId(name = "") {
  if (name.includes("城") || name.includes("主屋") || name.includes("宮")) return 12; // 莊嚴的宮殿
  if (name.includes("艾隆") || name.includes("礦")) return 14; // 重工業之城
  if (name.includes("吉普塞") || name.includes("營地")) return 15; // 吉普賽舞曲
  if (name.includes("港") || name.includes("海")) return 16; // 熱鬧的海港
  if (name.includes("村")) return 13; // 寂靜的村落
  return 11; // 吵雜的小鎮
}

function setTownPortrait(charId, npcName) {
  const port = loader.resolveImageUrl(loader.getPortraitRelPath(charId));
  const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(charId));
  $("town-npc-face").src = port.url;
  $("town-npc-face").className = port.isHD ? "port-img" : "port-img pixel-blink";
  $("town-npc-face").parentElement.style.backgroundImage = `url("${fbg.url}")`;
  $("town-npc-face").parentElement.style.backgroundSize = "100% 200%";
  $("town-npc-face").parentElement.style.backgroundPosition = "top";
  $("town-npc-name").textContent = npcName;
}

function returnToTownExterior() {
  townState.inRoom = false;
  townState.buildingIdx = -1;
  townState.sceneBmapId = getTownExteriorBmapId(townState.baseTownName || townState.name);
  $("town-name-bar").textContent = townState.baseTownName || townState.name;
  $("town-gold-bar").textContent = `金錢：${engine.gold} G`;
  $("town-cmd-win").classList.remove("hidden");
  $("town-port-win").classList.add("hidden");
  $("town-msg-bar").classList.add("hidden");
  $("town-shop-win").classList.add("hidden");
  audio.playBgm(getTownBgmId(townState.baseTownName || townState.name));
  renderTownInterior();
}

function enterTownRoom(fac) {
  if (fac.id === "exit") {
    audio.playSfx(2);
    audio.playBgm(0);
    showScreen("world");
    return;
  }
  if (fac.id === "houses") {
    audio.playSfx(0);
    openTownBuildingsModal();
    return;
  }
  // 1:1 Original 1995 Room Transition: switch background to exact BMAP1/2 interior + Top-Left portrait + Bottom dialogue!
  townState.inRoom = true;
  townState.sceneBmapId = fac.bmapId;
  $("town-cmd-win").classList.add("hidden");
  $("town-shop-win").classList.add("hidden");
  $("town-port-win").classList.remove("hidden");
  $("town-msg-bar").classList.remove("hidden");
  setTownPortrait(fac.npcId, fac.npcName);
  renderTownInterior();

  if (fac.id === "weapon") {
    audio.playSfx(0);
    $("town-npc-text").textContent = `※${loader.getDialogueText(1171, engine.heroName)}`;
    openTownShopModal("weapon");
  } else if (fac.id === "item") {
    audio.playSfx(0);
    $("town-npc-text").textContent = `※${loader.getDialogueText(1181, engine.heroName)}`;
    openTownShopModal("item");
  } else if (fac.id === "church") {
    engine.restAtInn();
    audio.playSfx(6);
    $("town-npc-text").textContent = `※${loader.getDialogueText(1169, engine.heroName)}`;
    openTownChurchModal();
  } else if (fac.id === "inn") {
    engine.restAtInn();
    audio.playSfx(4);
    const tName = townState.baseTownName || townState.name;
    const innTalkId = tName.includes("安遜") ? 993 : tName.includes("吉普") ? 713 : (tName.includes("丹托") || tName.includes("艾隆")) ? 428 : tName.includes("華特爾") ? 776 : 153;
    $("town-npc-text").textContent = `※${loader.getDialogueText(innTalkId, engine.heroName)}（全員 HP／MP 已完全恢復！）`;
  } else if (fac.id === "fortune") {
    audio.playSfx(0);
    const curStg = engine.getCurrentStoryStage();
    const stObj = loader.specs.stages.stages[curStg];
    const hint = loader.getDialogueText(158 + (curStg % 4), engine.heroName) || "星象顯示前方的道路充滿試煉。";
    $("town-npc-text").textContent = `※${hint}（下一戰場：第 ${curStg + 1} 關【${stObj ? stObj.title : ""}】）`;
  } else if (fac.id === "tavern") {
    audio.playSfx(4);
    for (const cid of engine.rosterIds) {
      const st = engine.getOrInitAllyState(cid);
      st.hp = Math.min(st.hpMax, st.hp + 10);
      st.mp = Math.min(st.mpMax, st.mp + 5);
    }
    const picked = getBuildingDialogue(townState.buildingIdx, townState.baseTownName || townState.name);
    $("town-npc-text").textContent = `※${picked ? cleanText(picked.text, engine.heroName) : "歡迎來到酒館，喝杯茶休息一下吧！"}（全員 HP+10 MP+5）`;
  } else {
    // Palace / Chief House
    audio.playSfx(0);
    const talkId = engine.clearedStages.size >= 2 ? 95 : 81;
    $("town-npc-text").textContent = `※${loader.getDialogueText(talkId, engine.heroName)}`;
  }
  $("town-gold-bar").textContent = `金錢：${engine.gold} G`;
}

function openTownInterior(name = "聖克魯茲城", bgId = 1) {
  townState.name = name;
  townState.baseTownName = name;
  townState.bgId = bgId;
  townState.buildingIdx = -1;
  townState.inRoom = false;
  townState.sceneBmapId = getTownExteriorBmapId(name);
  $("town-name-bar").textContent = name;
  $("town-gold-bar").textContent = `金錢：${engine.gold} G`;

  const list = $("town-menu-list");
  list.innerHTML = "";
  const facs = getTownFacilities(name);
  facs.forEach((f, idx) => {
    const btn = document.createElement("button");
    btn.className = `dos-item ${idx === 0 ? "active" : ""}`;
    btn.textContent = f.label;
    btn.onmouseenter = () => {
      list.querySelectorAll(".dos-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    };
    btn.onclick = () => enterTownRoom(f);
    list.appendChild(btn);
  });

  $("town-cmd-win").classList.remove("hidden");
  $("town-port-win").classList.add("hidden");
  $("town-msg-bar").classList.add("hidden");
  $("town-shop-win").classList.add("hidden");
  audio.playBgm(getTownBgmId(name));
  showScreen("town");
}

async function renderTownInterior() {
  const canvas = $("town-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, W, H);

  // 1:1 Original 1995 360x144 (2x = 720x288) letterboxed BMAP1/2 town panorama & interior room!
  const relPath = getBmapRelPath(townState.sceneBmapId || 1);
  const bgRes = await loader.loadImage(relPath);
  if (bgRes) {
    const drawY = townState.inRoom ? 64 : 96;
    ctx.drawImage(bgRes.img, 0, drawY, W, 288);
  }
}

function interactTownNpc(specificNpc = null) {
  const npc = specificNpc || townState.npcs[3];
  if (!npc) return;
  const port = loader.resolveImageUrl(loader.getPortraitRelPath(npc.charId));
  const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(npc.charId));
  $("town-npc-name").textContent = npc.name;
  $("town-npc-face").src = port.url;
  $("town-npc-face").className = port.isHD ? "port-img" : "port-img pixel-blink";
  $("town-npc-face").parentElement.style.backgroundImage = `url("${fbg.url}")`;
  $("town-npc-face").parentElement.style.backgroundSize = "100% 200%";
  $("town-npc-face").parentElement.style.backgroundPosition = "top";

  if (npc.id === "inn") {
    engine.restAtInn();
    audio.playSfx(4);
    const innTalkId = townState.name.includes("安遜") ? 993
      : townState.name.includes("吉普") ? 713
      : townState.name.includes("丹托") || townState.name.includes("艾隆") ? 428
      : townState.name.includes("華特爾") ? 776
      : 153;
    const innLine = loader.getDialogueText(innTalkId, engine.heroName) || "歡迎光臨旅店！請好好休息。";
    $("town-npc-text").textContent = `${innLine}（全員 HP／MP 已完全恢復！）`;
  } else if (npc.id === "church") {
    engine.restAtInn();
    audio.playSfx(6);
    $("town-npc-text").textContent = loader.getDialogueText(1169, engine.heroName) || "願光明女神祝福你們！全體異常與傷勢已淨化。";
    openTownChurchModal();
  } else if (npc.id === "weapon_shop") {
    audio.playSfx(0);
    $("town-npc-text").textContent = loader.getDialogueText(1171, engine.heroName) || "嗨！這位客人，本店提供您購買武器、賣出舊武器以及武器的說明服務。";
    openTownShopModal("weapon");
  } else if (npc.id === "item_shop") {
    audio.playSfx(0);
    $("town-npc-text").textContent = loader.getDialogueText(1181, engine.heroName) || "嗨！這位客人，本店提供您購買道具、賣出舊道具以及道具的說明服務。";
    openTownShopModal("item");
  } else {
    audio.playSfx(0);
    // Exact 43-building x story-chapter TALK.BLK dialogue lookup!
    const picked = getBuildingDialogue(townState.buildingIdx, townState.name);
    $("town-npc-text").textContent = picked ? cleanText(picked.text, engine.heroName) : "歡迎來到聖克魯茲大陸！";
  }
  $("town-gold-bar").textContent = `金錢：${engine.gold} G`;
}

// Exact 1995 TALK.BLK chapter-aligned dialogue ranges for all 43 town buildings (building_locations[0..42])
function getBuildingTalkRange(buildingIdx, townName = "") {
  const chapter = engine && engine.clearedStages ? engine.clearedStages.size : 0;
  if (buildingIdx === 42 || townName.includes("工作室")) return [1260, 1289]; // 精訊工作室
  if (buildingIdx >= 34 && buildingIdx <= 40) return [1041, 1140]; // 遺忘之城
  if (buildingIdx >= 30 && buildingIdx <= 33) return [930, 1040];  // 安遜城 (含十兵衛小屋)
  if (buildingIdx >= 26 && buildingIdx <= 29) return [835, 929];   // 多拉肯村 (含珍的家/村長屋)
  if (buildingIdx >= 22 && buildingIdx <= 25) return [756, 834];   // 華特爾城
  if (buildingIdx >= 18 && buildingIdx <= 21) return [646, 755];   // 吉普賽小村莊
  if (buildingIdx >= 14 && buildingIdx <= 17) return [556, 645];   // 吉普賽營地 (含法蘭西斯家)
  if (buildingIdx >= 10 && buildingIdx <= 13) return [456, 555];   // 艾隆鎮 (含工廠)
  if (buildingIdx >= 6 && buildingIdx <= 9)   return [399, 455];   // 丹托鎮 (含凱莉的家)
  if (buildingIdx >= 2 && buildingIdx <= 5)   return [325, 398];   // 巴魯薩城
  if (buildingIdx === 0 || buildingIdx === 1) return [286, 324];   // 馬蘭村
  // Town square / palace fallback: advance by story chapter!
  if (chapter >= 24) return [930, 1040];
  if (chapter >= 18) return [756, 834];
  if (chapter >= 12) return [456, 555];
  if (chapter >= 6)  return [325, 398];
  if (chapter >= 3)  return [286, 324];
  return [81, 285]; // 聖克魯茲城初期
}

function getBuildingDialogue(buildingIdx, townName = "") {
  const allDlgs = loader.specs.dialogues.dialogues || [];
  const [lo, hi] = getBuildingTalkRange(buildingIdx, townName);
  const span = Math.max(1, hi - lo + 1);
  townState.talkCursor = ((townState.talkCursor || 0) + 1) % span;
  const targetId = lo + townState.talkCursor;
  return allDlgs.find((d) => d.id === targetId) || allDlgs[targetId % Math.max(1, allDlgs.length)];
}

function openCopyProtectModal(onPass) {
  const modal = $("system-modal");
  const codeIcons = [17, 11, 12, 18, 10, 14]; // 戰鬥/魔法/道具/休息/狀況/裝備
  const answer = codeIcons[Math.floor(Math.random() * codeIcons.length)];
  const groupNum = 1 + Math.floor(Math.random() * 6);
  $("sys-modal-title").textContent = `請輸入第 ${groupNum} 組之圖形密碼••`;
  $("btn-sys-close").textContent = "取消";
  const body = $("sys-modal-body");
  body.innerHTML = `<div style="padding:8px 10px;text-align:center;">
    <div style="font-size:12px;color:#cbe8e0;margin-bottom:8px;">1995 原版說明書圖形密碼驗證（點選下方與提示相符之圖示）</div>
    <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border:1px solid #fff2a6;margin-bottom:10px;color:#fff2a6;">
      <span>說明書第 ${groupNum} 組提示：</span>${iconSpan(answer)}
    </div>
    <div id="cp-grid" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;"></div>
    <div id="cp-msg" style="min-height:18px;margin-top:8px;font-size:12px;color:#f87171;"></div>
  </div>`;
  const grid = $("cp-grid");
  for (const ic of codeIcons) {
    const b = document.createElement("button");
    b.className = "dos-cross-btn";
    b.innerHTML = iconSpan(ic);
    b.onclick = () => {
      if (ic === answer) {
        audio.playSfx(6);
        modal.classList.add("hidden");
        onPass();
      } else {
        audio.playSfx(2);
        $("cp-msg").textContent = "密碼錯誤，請再試一次！";
      }
    };
    grid.appendChild(b);
  }
  modal.classList.remove("hidden");
}

function openTownBuildingsModal() {
  const win = $("town-shop-win");
  const buildings = (loader.specs.sysStrings.categories.building_locations || []).map((b, i) => ({
    idx: i,
    name: cleanText(b.text || `建築 ${i + 1}`),
  }));
  win.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
      <span>進入城鎮建築（原版 ${buildings.length} 處）</span>
      <button id="btn-tb-close" class="dos-mini-btn">關閉</button>
    </div>
    <div id="tb-rows" class="dos-list" style="max-height:220px;"></div>
  `;
  $("btn-tb-close").onclick = () => win.classList.add("hidden");
  const box = $("tb-rows");
  buildings.forEach((b) => {
    const btn = document.createElement("button");
    btn.className = `dos-item ${townState.buildingIdx === b.idx ? "active" : ""}`;
    btn.textContent = `${String(b.idx + 1).padStart(2, "0")}. ${b.name}`;
    btn.onclick = () => {
      audio.playSfx(0);
      if (b.idx === 41 || b.name.includes("回到主選單")) {
        returnToTownExterior();
        return;
      }
      // 1:1 Original BMAP1/2 interior scene for each of the 43 buildings (bmapId = 50 + b.idx)!
      townState.buildingIdx = b.idx;
      townState.talkCursor = 0;
      townState.inRoom = true;
      townState.sceneBmapId = Math.min(99, 50 + b.idx);
      $("town-cmd-win").classList.add("hidden");
      $("town-port-win").classList.remove("hidden");
      $("town-msg-bar").classList.remove("hidden");
      setTownPortrait(99, `${b.name}`);
      const picked = getBuildingDialogue(b.idx, b.name);
      $("town-npc-text").textContent = `※${picked ? cleanText(picked.text, engine.heroName) : `進入了「${b.name}」。`}`;
      win.classList.add("hidden");
      renderTownInterior();
    };
    box.appendChild(btn);
  });
  win.classList.remove("hidden");
}

function getOriginalShopTier() {
  const cfg = loader.specs.rules.original_shops;
  const thresholds = (cfg && cfg.story_stage_thresholds) || [0, 3, 6, 9, 12, 15, 18, 21, 24, 27];
  const cleared = engine.clearedStages ? engine.clearedStages.size : 0;
  let tier = 0;
  for (let i = 0; i < thresholds.length; i++) {
    if (cleared >= thresholds[i]) tier = i;
  }
  return Math.max(0, Math.min(9, tier));
}

function getOriginalShopItems(shopType = "weapon") {
  const tier = getOriginalShopTier();
  const cfg = loader.specs.rules.original_shops;
  const table = shopType === "weapon"
    ? (cfg && cfg.weapon_shops) || [[2, 3, 8, 14, 20, 26]]
    : (cfg && cfg.item_shops) || [[36, 37, 38, 39, 40, 43]];
  const ids = table[Math.min(tier, table.length - 1)] || [];
  return ids.map((id) => loader.itemById.get(id)).filter(Boolean);
}

function openTownShopModal(shopType = "weapon") {
  audio.playBgm(17); // Authentic Shop BGM (金錢的樂章)!
  const win = $("town-shop-win");
  const isWeapon = shopType === "weapon";
  const tier = getOriginalShopTier();
  const cfg = loader.specs.rules.original_shops;
  const stageLabel = (cfg && cfg.chapter_labels && cfg.chapter_labels[tier]) || `第 ${tier + 1} 階段`;
  const shopItems = getOriginalShopItems(shopType);
  const dlgBase = isWeapon ? 1171 : 1181; // 1171..1179 武器屋, 1181..1189 道具店
  let targetRecipient = engine.getHeroCharId();

  win.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
      <span>${isWeapon ? "武器屋" : "道具店"}（${stageLabel}）</span>
      <div>
        <button id="btn-ts-buy" class="dos-mini-btn gold">購買</button>
        <button id="btn-ts-sell" class="dos-mini-btn">賣出</button>
        <button id="btn-ts-info" class="dos-mini-btn">說明</button>
        <button id="btn-ts-close" class="dos-mini-btn">關閉</button>
      </div>
    </div>
    <div id="ts-recipient-bar" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;align-items:center;font-size:11px;color:#cbe8e0;"></div>
    <div id="ts-rows" class="dos-list" style="max-height:195px;"></div>
  `;
  $("btn-ts-close").onclick = () => {
    win.classList.add("hidden");
    $("town-npc-text").textContent = loader.getDialogueText(isWeapon ? 1180 : 1190, engine.heroName) || "謝謝您的光顧！";
    audio.playBgm(getTownBgmId(townState.name));
  };

  const setActiveTab = (activeId) => {
    ["btn-ts-buy", "btn-ts-sell", "btn-ts-info"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.toggle("gold", id === activeId);
    });
  };

  const renderRecipientBar = (visible) => {
    const bar = $("ts-recipient-bar");
    bar.style.display = visible ? "flex" : "none";
    if (!visible) return;
    bar.innerHTML = `<span style="color:#fff2a6;">交給：</span>`;
    for (const cid of engine.rosterIds) {
      const st = engine.getOrInitAllyState(cid);
      const b = document.createElement("button");
      b.className = `dos-mini-btn ${targetRecipient === cid ? "gold" : ""}`;
      b.style.padding = "2px 6px";
      b.textContent = `${st.name}(${st.inventory.length}/4)`;
      b.onclick = () => {
        targetRecipient = cid;
        audio.playSfx(0);
        renderRecipientBar(true);
      };
      bar.appendChild(b);
    }
    const convoyBtn = document.createElement("button");
    convoyBtn.className = `dos-mini-btn ${targetRecipient === null ? "gold" : ""}`;
    convoyBtn.style.padding = "2px 6px";
    convoyBtn.textContent = `倉庫(${engine.convoy.length})`;
    convoyBtn.onclick = () => {
      targetRecipient = null;
      audio.playSfx(0);
      renderRecipientBar(true);
    };
    bar.appendChild(convoyBtn);
  };

  const showBuy = () => {
    setActiveTab("btn-ts-buy");
    renderRecipientBar(true);
    $("town-npc-text").textContent = loader.getDialogueText(dlgBase + 2, engine.heroName) || "這些就是本店的販賣列表，請選擇您所想要購買的商品。";
    const box = $("ts-rows"); box.innerHTML = "";
    for (const it of shopItems) {
      const btn = document.createElement("button");
      btn.className = "dos-item";
      btn.style.justifyContent = "space-between";
      const statTxt = it.atk_bonus ? ` (攻+${it.atk_bonus}${it.def_bonus ? "/防+" + it.def_bonus : ""})` : "";
      btn.innerHTML = `<span style="display:flex;align-items:center;gap:5px;">${iconSpan(52 + it.item_id)}${it.name}${statTxt}</span><span style="color:#ffe878;">${it.buy_price}G</span>`;
      btn.onmouseenter = () => {
        const quote = loader.getDialogueText(dlgBase + 3, engine.heroName, { 1: `${it.buy_price} G` });
        $("town-npc-text").textContent = `${it.name}（${loader.getItemDescription(it.item_id, engine.heroName)}）｜${quote}`;
      };
      btn.onclick = () => {
        if (engine.gold < it.buy_price) {
          $("town-npc-text").textContent = loader.getDialogueText(dlgBase + 5, engine.heroName) || "這位客人對不起唷，您付不起這件商品的錢唷。";
          audio.playSfx(2);
          return;
        }
        const res = engine.buyItem(it.item_id, targetRecipient);
        const thx = loader.getDialogueText(dlgBase + 4, engine.heroName);
        $("town-npc-text").textContent = res.ok ? `${res.msg}（${thx}）` : res.msg;
        $("town-gold-bar").textContent = `金錢：${engine.gold} G`;
        renderRecipientBar(true);
        audio.playSfx(res.ok ? 0 : 2);
      };
      box.appendChild(btn);
    }
  };

  const showSell = () => {
    setActiveTab("btn-ts-sell");
    renderRecipientBar(false);
    $("town-npc-text").textContent = loader.getDialogueText(dlgBase + 6, engine.heroName) || "要賣東西是嗎？好的，請您先選擇要賣出的物品。";
    const box = $("ts-rows"); box.innerHTML = "";
    let count = 0;
    for (const cid of engine.rosterIds) {
      const st = engine.getOrInitAllyState(cid);
      st.inventory.forEach((it, idx) => {
        const meta = loader.itemById.get(it.item_id);
        const sellPrice = meta ? meta.sell_price : 0;
        const btn = document.createElement("button");
        btn.className = "dos-item";
        btn.style.justifyContent = "space-between";
        btn.innerHTML = `<span>${st.name}：${it.item_name}${it.equipped ? " [裝備中]" : ""}</span><span style="color:${it.equipped || sellPrice <= 0 ? "#f87171" : "#86efac"};">${it.equipped ? "不可賣" : (sellPrice > 0 ? `+${sellPrice}G` : "不可賣")}</span>`;
        btn.onmouseenter = () => {
          if (it.equipped) {
            $("town-npc-text").textContent = "裝備中的武器不能賣出。";
          } else if (sellPrice <= 0) {
            $("town-npc-text").textContent = loader.getDialogueText(dlgBase + 8, engine.heroName) || "對不起，這件物品本店沒有辦法收唷。";
          } else {
            $("town-npc-text").textContent = loader.getDialogueText(dlgBase + 7, engine.heroName, { 1: `${sellPrice} G` });
          }
        };
        btn.onclick = () => {
          const res = engine.sellItemFromAlly(cid, idx);
          $("town-npc-text").textContent = res.msg;
          $("town-gold-bar").textContent = `金錢：${engine.gold} G`;
          audio.playSfx(res.ok ? 0 : 2);
          if (res.ok) showSell();
        };
        box.appendChild(btn);
        count++;
      });
    }
    if (count === 0) {
      box.innerHTML = `<div style="padding:8px;color:#cbe8e0;font-size:12px;">目前夥伴身上沒有可賣出的物品。</div>`;
    }
  };

  const showInfo = () => {
    setActiveTab("btn-ts-info");
    renderRecipientBar(false);
    $("town-npc-text").textContent = loader.getDialogueText(dlgBase + 1, engine.heroName) || "本店有以下的幾項商品，請選擇您想要查詢詳細說明的商品。";
    const box = $("ts-rows"); box.innerHTML = "";
    for (const it of shopItems) {
      const btn = document.createElement("button");
      btn.className = "dos-item";
      btn.style.justifyContent = "space-between";
      btn.innerHTML = `<span style="display:flex;align-items:center;gap:5px;">${iconSpan(52 + it.item_id)}${it.name}</span><span style="color:#cbe8e0;font-size:11px;">查看說明</span>`;
      btn.onclick = () => {
        audio.playSfx(0);
        const statTxt = it.atk_bonus ? `攻擊力 +${it.atk_bonus}${it.def_bonus ? `／防禦力 +${it.def_bonus}` : ""}，` : "";
        $("town-npc-text").textContent = `【${it.name}】${statTxt}售價 ${it.buy_price} G（賣價 ${it.sell_price} G）— ${loader.getItemDescription(it.item_id, engine.heroName)}`;
      };
      box.appendChild(btn);
    }
  };

  $("btn-ts-buy").onclick = showBuy;
  $("btn-ts-sell").onclick = showSell;
  $("btn-ts-info").onclick = showInfo;
  showBuy();
  win.classList.remove("hidden");
}

function openTownChurchModal() {
  audio.playBgm(18); // Authentic Church Choir BGM (教堂的聖歌)!
  const win = $("town-shop-win");
  const renderChurch = () => {
    win.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
        <span>聖域教會（祈禱／進階轉職 Lv.10+）</span>
        <div>
          <button id="btn-ch-save" class="dos-mini-btn">存入資料</button>
          <button id="btn-ch-close" class="dos-mini-btn">關閉</button>
        </div>
      </div>
      <div id="ch-rows" class="dos-list" style="max-height:220px;"></div>
    `;
    $("btn-ch-close").onclick = () => {
      win.classList.add("hidden");
      $("town-npc-text").textContent = loader.getDialogueText(1170, engine.heroName) || "願天神守護著您。";
      audio.playBgm(getTownBgmId(townState.name));
    };
    $("btn-ch-save").onclick = () => {
      audio.playSfx(0);
      $("town-npc-text").textContent = loader.getDialogueText(1170, engine.heroName);
      openSaveModal("save");
    };
    const box = $("ch-rows");
    // 1. Fallen Allies Revival section
    if (engine.fallenAllies.size > 0) {
      for (const cid of Array.from(engine.fallenAllies)) {
        const st = engine.getOrInitAllyState(cid);
        const rBtn = document.createElement("button");
        rBtn.className = "dos-item gold";
        rBtn.style.justifyContent = "space-between";
        rBtn.innerHTML = `<span>✟ 復活陣亡夥伴：${st.name}</span><span>${engine.gold >= 100 ? "100 G" : "免費"}</span>`;
        rBtn.onclick = () => {
          const res = engine.reviveAlly(cid);
          audio.playSfx(res.ok ? 6 : 2);
          $("town-npc-text").textContent = res.msg;
          $("town-gold-bar").textContent = `金錢：${engine.gold} G`;
          renderChurch();
        };
        box.appendChild(rBtn);
      }
    }
    // 2. Lv.10+ Class Promotion section
    for (const cid of engine.rosterIds) {
      const st = engine.getOrInitAllyState(cid);
      const ready = engine.canPromote(cid);
      const btn = document.createElement("button");
      btn.className = `dos-item ${ready ? "gold" : ""}`;
      btn.style.justifyContent = "space-between";
      btn.disabled = !ready;
      const cls = st.className.replace(/\s+/g, "");
      btn.innerHTML = `<span>${st.name}（${cls}）Lv.${st.level}</span><span>${st.promoted ? "已轉職" : ready ? "★ 可轉職" : "需 Lv.10"}</span>`;
      btn.onclick = () => {
        const res = engine.promoteAlly(cid);
        audio.playSfx(res.ok ? 6 : 2);
        $("town-npc-text").textContent = res.msg;
        renderChurch();
      };
      box.appendChild(btn);
    }
  };
  renderChurch();
  win.classList.remove("hidden");
}

/* --------------------------------------------------------------------------
 * 4C. Training Waterfall (修行的瀑布: DF_0E.LZS + TALK #1430 + Repeatable Battle)
 * ------------------------------------------------------------------------ */
async function enterTrainingWaterfall() {
  audio.unlock();
  await playMovie("assets/movies/df_0e.dfmov", 22, 12);
  await startStage(28, [1430]);
}

/* --------------------------------------------------------------------------
 * 4D. Built-in Scenario Editor (設計戰場: 玩家01–09, SYS.TAB[0..4])
 * ------------------------------------------------------------------------ */
function openScenarioEditor(fromScreen = "world") {
  editorReturnScreen = fromScreen;
  loadEditorSlot(editorState.slot);
  showScreen("editor");
}

function loadEditorSlot(slot) {
  editorState.slot = Math.max(1, Math.min(9, slot));
  const raw = localStorage.getItem(`dforce_custom_stage_${editorState.slot}`);
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      editorState.mapId = saved.mapId || 0;
      editorState.battleBgId = saved.battleBgId || 1;
      editorState.battleFgId = saved.battleFgId != null ? saved.battleFgId : 1;
      editorState.grid = saved.grid;
      editorState.tileTerrainCost = saved.tileTerrainCost || [...loader.specs.maps.maps[editorState.mapId].tile_terrain_cost];
      editorState.enemies = saved.enemies || [];
    } catch {
      raw && localStorage.removeItem(`dforce_custom_stage_${editorState.slot}`);
    }
  }
  if (!editorState.grid || !raw) {
    const base = loader.specs.maps.maps[editorState.mapId];
    editorState.grid = base.grid.map((r) => [...r]);
    editorState.tileTerrainCost = [...base.tile_terrain_cost];
    editorState.enemies = [{ charId: 31, x: 18, y: 12 }, { charId: 33, x: 15, y: 15 }, { charId: 34, x: 21, y: 15 }];
  }
  updateEditorLabels();
  renderEditor();
}

function updateEditorLabels() {
  $("ed-slot-label").textContent = `玩家0${editorState.slot}`;
  $("ed-map-label").textContent = `底圖 ${String(editorState.mapId + 1).padStart(2, "0")}`;
  $("ed-bg-label").textContent = `戰場背景 ${String(editorState.battleBgId).padStart(2, "0")}`;
  $("ed-fg-label").textContent = `戰場前景 ${String(editorState.battleFgId).padStart(2, "0")}`;
  const tCost = editorState.tileTerrainCost ? (editorState.tileTerrainCost[editorState.brushTile] ?? 0) : 0;
  $("ed-terr-label").textContent = `圖塊地形：${TERRAIN_NAMES[Math.min(9, tCost)] || "平地"}`;
  const ch = loader.charById.get(editorState.enemyCharId);
  $("ed-enemy-label").textContent = ch ? `${ch.name} (Lv${ch.level})` : `#${editorState.enemyCharId}`;
  $("btn-ed-mode-tile").classList.toggle("gold", editorState.mode === "tile");
  $("btn-ed-mode-enemy").classList.toggle("gold", editorState.mode === "enemy");
  $("btn-ed-mode-erase").classList.toggle("gold", editorState.mode === "erase");
  $("ed-enemy-bar").classList.toggle("hidden", editorState.mode !== "enemy");
  $("ed-status").textContent = `敵軍數量：${editorState.enemies.length}　畫筆圖塊：#${editorState.brushTile}`;
}

async function renderEditor() {
  const canvas = $("editor-canvas");
  if (!canvas || !editorState.grid) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const mapSpec = loader.specs.maps.maps[editorState.mapId];
  const tileRes = await loader.loadImage(loader.getMapTilesetRelPath(editorState.mapId));
  const tImg = tileRes ? tileRes.img : null;

  ctx.fillStyle = "#081210";
  ctx.fillRect(0, 0, 432, 432);
  for (let y = 0; y < 36; y++) {
    for (let x = 0; x < 36; x++) {
      const tid = editorState.grid[y][x];
      if (tImg && tid < 104) {
        // map_XX.png is 8 cols x 13 rows of 24x24 tiles!
        const sx = (tid % 8) * 24, sy = Math.floor(tid / 8) * 24;
        ctx.drawImage(tImg, sx, sy, 24, 24, x * 12, y * 12, 12, 12);
      } else {
        ctx.fillStyle = (tid & 1) ? "#2b5e4c" : "#1f4739";
        ctx.fillRect(x * 12, y * 12, 12, 12);
      }
    }
  }
  // Draw player spawn markers (blue) & enemies (red)
  const spawns = [{ x: 18, y: 28 }, { x: 17, y: 29 }, { x: 19, y: 29 }, { x: 18, y: 30 }, { x: 16, y: 30 }, { x: 20, y: 30 }];
  ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
  for (const sp of spawns) ctx.fillRect(sp.x * 12 + 2, sp.y * 12 + 2, 8, 8);
  ctx.fillStyle = "#ef4444";
  ctx.strokeStyle = "#fff2a6";
  ctx.lineWidth = 1;
  for (const en of editorState.enemies) {
    ctx.fillRect(en.x * 12 + 1, en.y * 12 + 1, 10, 10);
    ctx.strokeRect(en.x * 12 + 1, en.y * 12 + 1, 10, 10);
  }

  // Render tile palette (8x6 = 48 tiles visible at 28x28 from 8-col map_XX.png)
  const pal = $("editor-palette");
  const pctx = pal.getContext("2d");
  pctx.imageSmoothingEnabled = false;
  pctx.fillStyle = "#091d19";
  pctx.fillRect(0, 0, pal.width, pal.height);
  const totalTiles = Math.min(48, (mapSpec && mapSpec.tile_terrain_cost ? mapSpec.tile_terrain_cost.length : 48));
  for (let i = 0; i < totalTiles; i++) {
    const px = (i % 8) * 28, py = Math.floor(i / 8) * 28;
    if (tImg) pctx.drawImage(tImg, (i % 8) * 24, Math.floor(i / 8) * 24, 24, 24, px + 2, py + 2, 24, 24);
    if (i === editorState.brushTile) {
      pctx.strokeStyle = "#fff2a6";
      pctx.lineWidth = 2;
      pctx.strokeRect(px + 1, py + 1, 26, 26);
    }
  }
}

function applyEditorCanvasAt(clientX, clientY) {
  const canvas = $("editor-canvas");
  const r = canvas.getBoundingClientRect();
  const tx = Math.floor(((clientX - r.left) / r.width) * 36);
  const ty = Math.floor(((clientY - r.top) / r.height) * 36);
  if (tx < 0 || ty < 0 || tx >= 36 || ty >= 36) return;
  if (editorState.mode === "tile") {
    editorState.grid[ty][tx] = editorState.brushTile;
  } else if (editorState.mode === "enemy") {
    if (!editorState.enemies.some((e) => e.x === tx && e.y === ty) && editorState.enemies.length < 30) {
      editorState.enemies.push({ charId: editorState.enemyCharId, x: tx, y: ty });
      audio.playSfx(0);
    }
  } else if (editorState.mode === "erase") {
    editorState.enemies = editorState.enemies.filter((e) => !(e.x === tx && e.y === ty));
  }
  updateEditorLabels();
  renderEditor();
}

async function testPlayCustomStage() {
  const custom = {
    title: `玩家0${editorState.slot}`,
    mapId: editorState.mapId,
    battleBgId: editorState.battleBgId,
    battleFgId: editorState.battleFgId,
    tileTerrainCost: editorState.tileTerrainCost,
    grid: editorState.grid,
    enemies: editorState.enemies,
  };
  audio.unlock();
  engine.loadCustomStage(custom);
  await renderer.loadMapAssets(engine.mapId);
  showScreen("battle");
  clearSelection();
  const hero = engine.units.find((u) => u.faction === "ally" && u.alive);
  if (hero) {
    cursorTile = { x: hero.x, y: hero.y };
    renderer.hoverTile = { ...cursorTile };
    renderer.centerOnTile(hero.x, hero.y);
  }
  audio.playBgm(14);
  updateBattleHud();
  flashPhaseBanner(`自訂戰場【${custom.title}】開戰！`);
}

function openWorldTown() {
  const win = $("world-sub-win");
  const townBg = loader.resolveImageUrl(loader.getTownBgRelPath(1)).url;
  const shopItems = [...getOriginalShopItems("weapon"), ...getOriginalShopItems("item")];
  win.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
      <span>聖克魯茲城（旅店／教會／商店）</span>
      <button id="btn-wsub-close" class="dos-mini-btn">關閉</button>
    </div>
    <img src="${townBg}" style="width:100%;height:96px;object-fit:cover;border:1px solid #d4bc7c;margin-bottom:6px;" alt="城鎮" />
    <div style="display:flex;gap:4px;margin-bottom:6px;">
      <button id="btn-t-inn" class="dos-mini-btn">旅店休息</button>
      <button id="btn-t-church" class="dos-mini-btn">教會祈禱</button>
      <button id="btn-t-buy" class="dos-mini-btn gold">購買</button>
      <button id="btn-t-sell" class="dos-mini-btn">賣出</button>
    </div>
    <div id="shop-msg" style="background:#070f28;border:1px solid #4868b0;padding:5px 8px;font-size:12px;color:#ffe878;margin-bottom:6px;min-height:38px;">
      ${loader.getDialogueText(1171, engine.heroName)}
    </div>
    <div id="shop-rows" class="dos-list" style="max-height:190px;"></div>
  `;
  $("btn-wsub-close").onclick = () => win.classList.add("hidden");
  $("btn-t-inn").onclick = () => { engine.restAtInn(); audio.playSfx(4); $("shop-msg").textContent = "在旅店好好休息了一晚，全體 HP 與 MP 已完全恢復！"; };
  $("btn-t-church").onclick = () => { engine.restAtInn(); audio.playSfx(6); $("shop-msg").textContent = loader.getDialogueText(1169, engine.heroName); };

  const showBuy = () => {
    const box = $("shop-rows"); box.innerHTML = "";
    for (const it of shopItems) {
      const btn = document.createElement("button");
      btn.className = "dos-item";
      btn.style.justifyContent = "space-between";
      btn.innerHTML = `<span style="display:flex;align-items:center;gap:5px;">${iconSpan(52 + it.item_id)}${it.name} ${it.atk_bonus ? "(攻+" + it.atk_bonus + ")" : ""}</span><span style="color:#ffe878;">${it.buy_price}G</span>`;
      btn.onmouseenter = () => { $("shop-msg").textContent = `${it.name}：${loader.getItemDescription(it.item_id, engine.heroName)}`; };
      btn.onclick = () => {
        const res = engine.buyItem(it.item_id, engine.getHeroCharId());
        $("shop-msg").textContent = res.msg;
        updateWorldTop();
        audio.playSfx(res.ok ? 0 : 2);
      };
      box.appendChild(btn);
    }
  };
  const showSell = () => {
    const box = $("shop-rows"); box.innerHTML = "";
    for (const cid of engine.rosterIds) {
      const st = engine.getOrInitAllyState(cid);
      st.inventory.forEach((it, idx) => {
        const meta = loader.itemById.get(it.item_id);
        const btn = document.createElement("button");
        btn.className = "dos-item";
        btn.style.justifyContent = "space-between";
        btn.innerHTML = `<span>${st.name}：${it.item_name}</span><span style="color:#86efac;">+${meta ? meta.sell_price : 5}G</span>`;
        btn.onclick = () => {
          const res = engine.sellItemFromAlly(cid, idx);
          $("shop-msg").textContent = res.msg;
          updateWorldTop();
          audio.playSfx(0);
          showSell();
        };
        box.appendChild(btn);
      });
    }
  };
  $("btn-t-buy").onclick = showBuy;
  $("btn-t-sell").onclick = showSell;
  showBuy();
  win.classList.remove("hidden");
}

function openWorldParty() {
  const win = $("world-sub-win");
  win.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
      <span>部隊裝備（${engine.rosterIds.length} 人）</span>
      <div>
        <button id="btn-wsub-close" class="dos-mini-btn">關閉</button>
      </div>
    </div>
    <div id="party-rows" class="dos-list" style="max-height:245px;"></div>
    <div class="dos-win-title" style="margin-top:6px;">倉庫物品（${engine.convoy.length} 件｜點擊取回給隊員）</div>
    <div id="convoy-rows" class="bpm-grid" style="max-height:80px;overflow-y:auto;"></div>
  `;
  $("btn-wsub-close").onclick = () => win.classList.add("hidden");
  const cBox = $("convoy-rows");
  if (!engine.convoy.length) {
    cBox.innerHTML = `<span style="font-size:12px;color:#cbe8e0;">倉庫目前為空</span>`;
  } else {
    engine.convoy.forEach((itemId, cIdx) => {
      const meta = loader.itemById.get(itemId);
      const cb = document.createElement("button");
      cb.className = "bpm-cell";
      cb.textContent = `取回：${meta ? meta.name : "道具#" + itemId}`;
      cb.onclick = () => {
        const targetCid = engine.rosterIds.find((id) => engine.getOrInitAllyState(id).inventory.length < 4);
        if (targetCid == null) { audio.playSfx(2); return; }
        const res = engine.transferConvoyToAlly(cIdx, targetCid);
        audio.playSfx(res.ok ? 0 : 2);
        openWorldParty();
      };
      cBox.appendChild(cb);
    });
  }
  const box = $("party-rows");
  for (const cid of engine.rosterIds) {
    const st = engine.getOrInitAllyState(cid);
    const div = document.createElement("div");
    div.style.cssText = "border:1px solid rgba(255,255,255,0.22);padding:6px;margin-bottom:4px;background:rgba(10,48,40,0.68);font-size:12px;";
    const eqBtns = st.inventory.map((it, i) =>
      `<span style="display:inline-flex;gap:2px;margin:1px 3px 1px 0;">
        <button class="bpm-cell ${it.equipped ? "active" : ""}" data-act="eq" data-c="${cid}" data-i="${i}">${it.equipped ? "★" : ""}${it.item_name}</button>
        <button class="bpm-cell" data-act="dep" data-c="${cid}" data-i="${i}" title="寄放至倉庫">寄放</button>
      </span>`
    ).join("");
    const eqItem = st.inventory.find((it) => it.equipped);
    const wMeta = eqItem ? loader.itemById.get(eqItem.item_id) : null;
    div.innerHTML = `<div style="color:#ffe878;font-weight:700;">${st.name}（${st.className.replace(/\s+/g, "")}）Lv.${st.level}　HP ${st.hp}/${st.hpMax}　MP ${st.mp}/${st.mpMax}</div>
      <div style="color:#b8cceb;margin:2px 0;">攻${st.atk}${wMeta && wMeta.atk_bonus ? "+" + wMeta.atk_bonus : ""} 防${st.def}${wMeta && wMeta.def_bonus ? "+" + wMeta.def_bonus : ""} 敏${st.agi} 移${st.move}</div><div>${eqBtns || "無物品"}</div>`;
    div.querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        if (b.dataset.act === "dep") {
          engine.depositAllyItemToConvoy(Number(b.dataset.c), Number(b.dataset.i));
          audio.playSfx(0);
        } else {
          audio.playSfx(engine.equipItemOnAlly(Number(b.dataset.c), Number(b.dataset.i)) ? 0 : 2);
        }
        openWorldParty();
      };
    });
    box.appendChild(div);
  }
  win.classList.remove("hidden");
}

function openWorldDeploy(stageId = engine.getCurrentStoryStage()) {
  const win = $("world-sub-win");
  // Authentic linear story progression: always deploy to current story stage (no skipping ahead!)
  const curStage = Math.min(29, stageId != null ? stageId : engine.getCurrentStoryStage());
  const maxDeploy = engine.getMaxDeployForStage(curStage);
  const selected = new Set(engine.selectedDeployIds.slice(0, maxDeploy));
  selected.add(engine.getHeroCharId());
  const st = loader.specs.stages.stages[curStage] || loader.specs.stages.stages[0];

  win.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
      <span>出征配置：第 ${curStage + 1} 關 ${st.title || ""}</span>
      <button id="btn-wsub-close" class="dos-mini-btn">關閉</button>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
      <span id="dep-cnt" style="color:#ffe878;"></span>
      <span id="dep-rem" style="color:#cbe8e0;"></span>
    </div>
    <div id="dep-list" class="dos-list" style="max-height:260px;"></div>
    <div id="dep-confirm-bar" style="margin-top:8px;display:flex;justify-content:flex-end;align-items:center;gap:8px;">
      <button id="btn-dep-go" class="dos-mini-btn gold">派出</button>
    </div>
  `;
  $("btn-wsub-close").onclick = () => win.classList.add("hidden");

  const upd = () => {
    $("dep-cnt").textContent = `已經派出人數：${selected.size}`;
    $("dep-rem").textContent = `尚可派出人數：${Math.max(0, maxDeploy - selected.size)}`;
  };
  upd();

  const list = $("dep-list");
  for (const cid of engine.rosterIds) {
    const a = engine.getOrInitAllyState(cid);
    const isHero = cid === engine.getHeroCharId();
    const btn = document.createElement("button");
    btn.className = `dos-item ${selected.has(cid) ? "active" : ""}`;
    btn.style.justifyContent = "space-between";
    btn.innerHTML = `<span>${selected.has(cid) ? "■ " : "□ "}${a.name}（${a.className.replace(/\s+/g, "")}）</span><span>Lv.${a.level}</span>`;
    btn.onclick = () => {
      if (isHero) return;
      if (selected.has(cid)) selected.delete(cid);
      else if (selected.size < maxDeploy) selected.add(cid);
      engine.selectedDeployIds = Array.from(selected);
      audio.playSfx(0);
      openWorldDeploy(curStage);
    };
    list.appendChild(btn);
  }
  $("btn-dep-go").onclick = () => {
    audio.playSfx(0);
    // Authentic SYS.TAB[23]: 您確定派出這些人嗎？ (是 / 否)
    const bar = $("dep-confirm-bar");
    bar.innerHTML = `<span style="color:#fff2a6;font-size:13px;">您確定派出這些人嗎？</span>
      <button id="btn-dep-yes" class="dos-mini-btn gold">是</button>
      <button id="btn-dep-no" class="dos-mini-btn">否</button>`;
    $("btn-dep-yes").onclick = () => {
      engine.selectedDeployIds = Array.from(selected);
      win.classList.add("hidden");
      startStage(curStage);
    };
    $("btn-dep-no").onclick = () => {
      audio.playSfx(2);
      openWorldDeploy(curStage);
    };
  };
  win.classList.remove("hidden");
}

/* --------------------------------------------------------------------------
 * 5. Music Room (PCX360_02/03 animated band)
 * ------------------------------------------------------------------------ */
function initMusicRoom(bgmTitles) {
  const f0 = loader.resolveImageUrl("images/pcx360/pcx360_02.png").url;
  const f1 = loader.resolveImageUrl("images/pcx360/pcx360_03.png").url;
  $("music-banner-img").src = f0;
  const startAnim = () => {
    if (musicBandTimer) clearInterval(musicBandTimer);
    musicBandTimer = setInterval(() => {
      musicBandFrame ^= 1;
      $("music-banner-img").src = musicBandFrame ? f1 : f0;
    }, 450);
  };
  const list = $("music-bgm-list");
  for (let i = 0; i < 27; i++) {
    const btn = document.createElement("button");
    btn.className = "dos-item";
    btn.textContent = `${String(i + 1).padStart(2, "0")}. ${bgmTitles.get(i) || "BGM " + i}`;
    btn.onclick = () => {
      list.querySelectorAll(".dos-item").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      audio.playBgm(i);
      startAnim();
    };
    list.appendChild(btn);
  }
}

/* --------------------------------------------------------------------------
 * 6. Shared In-Frame DOS Modals (Save / Load / Settings / Stage Select)
 * ------------------------------------------------------------------------ */
function openSaveModal(saveMode) {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = saveMode === "save" ? "□儲存檔案□　檔案存取選單" : "□載入檔案□　檔案存取選單";
  $("btn-sys-close").textContent = "離開";
  const body = $("sys-modal-body");
  const renderSlots = () => {
    body.innerHTML = `<div class="dos-save-hdr">
      <span>存　檔　的　地　點</span><span>存檔日期</span><span>存檔時間</span><span>隊員數</span>
    </div>`;
    for (const s of engine.listSaveSlots(6)) {
      const btn = document.createElement("button");
      btn.className = "dos-item";
      btn.disabled = saveMode === "load" && s.empty;
      let dateStr = "—", timeStr = "—";
      if (!s.empty && s.savedAt) {
        const dt = new Date(s.savedAt);
        if (!Number.isNaN(dt.getTime())) {
          dateStr = `${String(dt.getMonth() + 1).padStart(2, "0")}/${String(dt.getDate()).padStart(2, "0")}`;
          timeStr = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
        }
      }
      btn.innerHTML = s.empty
        ? `<div class="dos-save-row"><span>${s.slot + 1}. — 無資料 —</span><span>—</span><span>—</span><span>—</span></div>`
        : `<div class="dos-save-row"><span>${s.slot + 1}. ${s.stageTitle}</span><span style="font-size:11px;color:#cbe8e0;">${dateStr}</span><span style="font-size:11px;color:#cbe8e0;">${timeStr}</span><span style="color:#fff2a6;">${s.partyCount || 6}人</span></div>`;
      btn.onclick = () => {
        if (saveMode === "save") {
          // Authentic SYS.TAB[15..17]: 您確定要儲存檔案嗎？ (儲存 / 取消)
          body.innerHTML = `<div style="padding:12px;text-align:center;">
            <div style="color:#fff2a6;margin-bottom:10px;font-size:15px;">您確定要儲存檔案嗎？</div>
            <div style="font-size:12px;color:#cbe8e0;margin-bottom:10px;">（檔案 ${s.slot + 1}）</div>
            <div style="display:flex;gap:12px;justify-content:center;">
              <button id="btn-save-yes" class="dos-mini-btn gold">儲存</button>
              <button id="btn-save-no" class="dos-mini-btn">取消</button>
            </div>
          </div>`;
          $("btn-save-yes").onclick = () => {
            engine.saveToLocalStorage(s.slot, { x: worldHero.x, y: worldHero.y, facing: worldHero.facing });
            audio.playSfx(0);
            modal.classList.add("hidden");
          };
          $("btn-save-no").onclick = () => { audio.playSfx(2); renderSlots(); };
        } else if (engine.loadFromLocalStorage(s.slot)) {
          if (engine.savedWorldHero) Object.assign(worldHero, engine.savedWorldHero);
          audio.playSfx(0);
          modal.classList.add("hidden");
          startStage(engine.stageId);
        }
      };
      body.appendChild(btn);
    }
    // Export / Import save file buttons (portable backup alongside localStorage!)
    const ioRow = document.createElement("div");
    ioRow.style.cssText = "display:flex;gap:6px;margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.2);justify-content:center;";
    ioRow.innerHTML = `<button id="btn-save-export" class="dos-mini-btn">匯出存檔檔</button>
      <button id="btn-save-import" class="dos-mini-btn">匯入存檔檔</button>`;
    ioRow.querySelector("#btn-save-export").onclick = () => {
      engine.saveToLocalStorage(0, { x: worldHero.x, y: worldHero.y, facing: worldHero.facing });
      const blob = new Blob([localStorage.getItem("dforce_web_save_slot_0") || "{}"], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `DFORCE_SAVE_${engine.heroName}.json`;
      a.click();
      audio.playSfx(0);
    };
    ioRow.querySelector("#btn-save-import").onclick = () => {
      const inp = document.createElement("input");
      inp.type = "file"; inp.accept = ".json,.sav";
      inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        try {
          const txt = await f.text();
          JSON.parse(txt);
          localStorage.setItem("dforce_web_save_slot_0", txt);
          if (engine.loadFromLocalStorage(0)) {
            if (engine.savedWorldHero) Object.assign(worldHero, engine.savedWorldHero);
            audio.playSfx(6);
            modal.classList.add("hidden");
            startStage(engine.stageId);
          }
        } catch { audio.playSfx(2); }
      };
      inp.click();
    };
    body.appendChild(ioRow);
  };
  renderSlots();
  modal.classList.remove("hidden");
}

function openSettingsModal() {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = "系統設定視窗";
  $("btn-sys-close").textContent = "結束";
  const body = $("sys-modal-body");
  const render = () => {
    body.innerHTML = "";
    // Exact 6 original SYS.TAB[14..30, 37..40] DOS two-choice rows: [開啟][關閉] / [快速][慢速]
    const toggleRows = [
      {
        label: "遊戲音樂",
        a: "開啟", b: "關閉", isA: audio.bgmEnabled,
        setA: () => { if (!audio.bgmEnabled) audio.toggleBgm(); render(); },
        setB: () => { if (audio.bgmEnabled) audio.toggleBgm(); render(); },
      },
      {
        label: "遊戲音效",
        a: "開啟", b: "關閉", isA: audio.sfxEnabled,
        setA: () => { if (!audio.sfxEnabled) audio.toggleSfx(); render(); },
        setB: () => { if (audio.sfxEnabled) audio.toggleSfx(); render(); },
      },
      {
        label: "戰鬥動畫顯示",
        a: "開啟", b: "關閉", isA: battleAnim.speedMultiplier > 0,
        setA: () => { battleAnim.speedMultiplier = 1; render(); },
        setB: () => { battleAnim.speedMultiplier = 0; render(); },
      },
      {
        label: "訊息顯示速度",
        a: "快速", b: "慢速", isA: msgSpeed === "fast",
        setA: () => { msgSpeed = "fast"; render(); },
        setB: () => { msgSpeed = "slow"; render(); },
      },
      {
        label: "地圖網點",
        a: "開啟", b: "關閉", isA: !!(renderer && renderer.showGrid),
        setA: () => { if (renderer) renderer.showGrid = true; render(); },
        setB: () => { if (renderer) renderer.showGrid = false; render(); },
      },
    ];
    for (const r of toggleRows) {
      const row = document.createElement("div");
      row.className = "dos-setting-row";
      row.innerHTML = `<span>${r.label}</span>
        <div class="dos-setting-btns">
          <button class="dos-mini-btn ${r.isA ? "gold" : ""}" data-opt="a">${r.a}</button>
          <button class="dos-mini-btn ${!r.isA ? "gold" : ""}" data-opt="b">${r.b}</button>
        </div>`;
      row.querySelector('[data-opt="a"]').onclick = () => { audio.playSfx(0); r.setA(); };
      row.querySelector('[data-opt="b"]').onclick = () => { audio.playSfx(0); r.setB(); };
      body.appendChild(row);
    }
    // 6. Original SYS.TAB RGB Window Background Color Tuner (Ｒ－ Ｒ＋ Ｇ－ Ｇ＋ Ｂ－ Ｂ＋)
    const rgbBox = document.createElement("div");
    rgbBox.className = "dos-setting-row";
    rgbBox.style.flexDirection = "column";
    rgbBox.style.alignItems = "stretch";
    rgbBox.style.gap = "5px";
    rgbBox.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;">
        <span>遊戲視窗底色</span>
        <span style="display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#fff2a6;">
          <span style="display:inline-block;width:28px;height:12px;border:1px solid #fff;background:rgb(${winRgb[0]},${winRgb[1]},${winRgb[2]});"></span>
          R:${winRgb[0]} G:${winRgb[1]} B:${winRgb[2]}
        </span>
      </div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;">
        <button class="dos-mini-btn" data-c="0" data-d="-15">Ｒ－</button><button class="dos-mini-btn" data-c="0" data-d="15">Ｒ＋</button>
        <button class="dos-mini-btn" data-c="1" data-d="-15">Ｇ－</button><button class="dos-mini-btn" data-c="1" data-d="15">Ｇ＋</button>
        <button class="dos-mini-btn" data-c="2" data-d="-15">Ｂ－</button><button class="dos-mini-btn" data-c="2" data-d="15">Ｂ＋</button>
        <button class="dos-mini-btn gold" id="btn-rgb-reset">預設</button>
      </div>`;
    rgbBox.querySelectorAll("button[data-c]").forEach((btn) => {
      btn.onclick = () => {
        const c = Number(btn.dataset.c), d = Number(btn.dataset.d);
        winRgb[c] = Math.max(8, Math.min(200, winRgb[c] + d));
        applyWinRgb(); audio.playSfx(0); render();
      };
    });
    rgbBox.querySelector("#btn-rgb-reset").onclick = () => {
      winRgb = [27, 120, 103]; applyWinRgb(); audio.playSfx(0); render();
    };
    body.appendChild(rgbBox);

    // Compact remake / 1995 hardware toggles (1995 OPL2 FM synth, Pixel vs HD, Bitmap Font, Graphic Password)
    const extRow = document.createElement("div");
    extRow.className = "dos-setting-row";
    extRow.style.borderBottom = "none";
    extRow.style.fontSize = "11px";
    extRow.style.color = "#cbe8e0";
    extRow.style.flexWrap = "wrap";
    extRow.style.gap = "4px";
    extRow.innerHTML = `<span>音源／延伸</span>
      <div class="dos-setting-btns" style="flex-wrap:wrap;">
        <button class="dos-mini-btn ${audio.soundMode === "opl2_fm" ? "gold" : ""}" id="btn-ext-synth">${audio.soundMode === "opl2_fm" ? "原版OPL2" : "管弦樂"}</button>
        <button class="dos-mini-btn ${!loader.useHdArt ? "gold" : ""}" id="btn-ext-art">${loader.useHdArt ? "風格C HD" : "原版像素"}</button>
        <button class="dos-mini-btn ${useBitmapFont ? "gold" : ""}" id="btn-ext-font">${useBitmapFont ? "點陣字型" : "清晰明體"}</button>
        <button class="dos-mini-btn ${copyProtectEnabled ? "gold" : ""}" id="btn-ext-cp">密碼:${copyProtectEnabled ? "開" : "關"}</button>
      </div>`;
    extRow.querySelector("#btn-ext-synth").onclick = () => {
      audio.soundMode = audio.soundMode === "opl2_fm" ? "orchestral" : "opl2_fm";
      audio.playSfx(0);
      render();
    };
    extRow.querySelector("#btn-ext-art").onclick = () => {
      audio.playSfx(0);
      loader.setUseHdArt(!loader.useHdArt);
      $("title-bg-img").src = loader.resolveImageUrl("images/pcx360/pcx360_00.png").url;
      render();
    };
    extRow.querySelector("#btn-ext-font").onclick = () => {
      audio.playSfx(0);
      useBitmapFont = !useBitmapFont;
      document.body.classList.toggle("bitmap-font-mode", useBitmapFont);
      render();
    };
    extRow.querySelector("#btn-ext-cp").onclick = () => {
      copyProtectEnabled = !copyProtectEnabled;
      audio.playSfx(0);
      render();
    };
    body.appendChild(extRow);
  };
  render();
  modal.classList.remove("hidden");
}

function openStageSelectModal() {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = "選擇戰役（原版 31 關／設計戰場）";
  $("btn-sys-close").textContent = "離開";
  const body = $("sys-modal-body");
  body.innerHTML = `<div style="font-size:11px;color:#cbe8e0;padding:2px 6px 6px;border-bottom:1px solid rgba(255,255,255,0.16);margin-bottom:4px;">${loader.getDialogueText(10, engine.heroName)}</div>`;
  const edBtn = document.createElement("button");
  edBtn.className = "dos-item gold";
  edBtn.innerHTML = `${iconSpan(12)}<span>★ 設計戰場（自訂玩家01–09）</span>`;
  edBtn.onclick = () => {
    audio.playSfx(0);
    modal.classList.add("hidden");
    openScenarioEditor("title");
  };
  body.appendChild(edBtn);

  const wfBtn = document.createElement("button");
  wfBtn.className = "dos-item gold";
  wfBtn.innerHTML = `${iconSpan(26)}<span>★ 修行的瀑布（練功關卡）</span>`;
  wfBtn.onclick = () => {
    audio.playSfx(0);
    modal.classList.add("hidden");
    enterTrainingWaterfall();
  };
  body.appendChild(wfBtn);

  loader.specs.stages.stages.slice(0, 31).forEach((st) => {
    // Only allow replaying already-cleared stages (or current story frontier)
    if (!engine.clearedStages.has(st.stage_id) && st.stage_id !== engine.getCurrentStoryStage()) return;
    const btn = document.createElement("button");
    btn.className = "dos-item";
    btn.textContent = `第 ${String(st.stage_id + 1).padStart(2, "0")} 關：${st.title || "戰場"}`;
    btn.onclick = () => {
      audio.playSfx(0);
      modal.classList.add("hidden");
      startStage(st.stage_id);
    };
    body.appendChild(btn);
  });
  // Also list any saved custom scenarios (玩家01–09) created in 設計戰場!
  for (let slot = 1; slot <= 9; slot++) {
    const raw = localStorage.getItem(`dforce_custom_stage_${slot}`);
    if (!raw) continue;
    try {
      const saved = JSON.parse(raw);
      const btn = document.createElement("button");
      btn.className = "dos-item gold";
      btn.textContent = `★ 自訂戰場：玩家0${slot}（底圖 ${String((saved.mapId || 0) + 1).padStart(2, "0")}｜敵軍 ${(saved.enemies || []).length}）`;
      btn.onclick = () => {
        audio.playSfx(0);
        modal.classList.add("hidden");
        loadEditorSlot(slot);
        testPlayCustomStage();
      };
      body.appendChild(btn);
    } catch {}
  }
  modal.classList.remove("hidden");
}

/* --------------------------------------------------------------------------
 * 7. Tactical Battle (Full-bleed 360x240 DOS canvas + floating command menus)
 * ------------------------------------------------------------------------ */
async function playBattleOpeningSpawn() {
  // Authentic 1995 1-by-1 battlefield placement (enemies first, then allies) with golden star flash!
  const enemies = engine.units.filter((u) => u.alive && u.faction === "enemy");
  const allies = engine.units.filter((u) => u.alive && u.faction === "ally");
  const order = [...enemies, ...allies];
  for (const u of order) u.hidden = true;

  let skipped = false;
  const onSkip = () => { skipped = true; };
  const onKeySkip = (e) => {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") skipped = true;
  };
  $("battle-canvas").addEventListener("click", onSkip, { once: true });
  window.addEventListener("keydown", onKeySkip);

  try {
    for (const u of order) {
      u.hidden = false;
      if (skipped) continue;
      cursorTile = { x: u.x, y: u.y };
      renderer.hoverTile = { ...cursorTile };
      renderer.centerOnTile(u.x, u.y);
      renderer.addSpawnSparkle(u.x, u.y);
      showUnitStatus(u);
      audio.playSfx(0);
      await new Promise((r) => setTimeout(r, 175));
    }
  } finally {
    for (const u of order) u.hidden = false;
    $("battle-canvas").removeEventListener("click", onSkip);
    window.removeEventListener("keydown", onKeySkip);
  }
}

async function startStage(stageId, customDialogues = null) {
  audio.unlock();
  if (stageId === 29 && !customDialogues) {
    // Original DF_0D.LZS pre-final-boss dramatic cutscene!
    await playMovie("assets/movies/df_0d.dfmov", 23, 12);
  }
  bossTalkDone = false;
  if (renderer) renderer.paused = false;
  engine.loadStage(stageId, engine.selectedDeployIds);
  await renderer.loadMapAssets(engine.mapId);
  showScreen("battle");
  clearSelection();

  const mapBgm = loader.specs.rules.map_bgm_mapping[engine.mapId];
  audio.playBgm(mapBgm ? mapBgm.bgm_track_id : 14);
  updateBattleHud();

  // Authentic 1995 1-by-1 enemy & ally spawn-in sequence (Screenshots 1 & 2!)
  await playBattleOpeningSpawn();

  const hero = engine.units.find((u) => u.faction === "ally" && u.alive);
  if (hero) {
    cursorTile = { x: hero.x, y: hero.y };
    renderer.hoverTile = { ...cursorTile };
    renderer.centerOnTile(hero.x, hero.y);
    showUnitStatus(hero);
  }

  const dlgIds = customDialogues || STAGE_DIALOGUES[engine.stageId];
  if (dlgIds && dlgIds.length) {
    await playDialogueSequence(dlgIds);
  }
  flashPhaseBanner(`第 ${engine.turn} 回合 — 我方行動`);
}

function flashPhaseBanner(text) {
  const el = $("phase-banner");
  el.textContent = text;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 1300);
}

function playDialogueSequence(ids) {
  return new Promise((resolve) => {
    let idx = 0;
    let typeTimer = null;
    let fullText = "";
    let typingDone = true;
    const modal = $("dialogue-modal");
    const stopTyping = () => {
      if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
      typingDone = true;
      $("dlg-text").textContent = fullText;
    };
    const renderOne = () => {
      if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
      const id = ids[idx];
      const raw = loader.dialogueById.get(id);
      if (!raw) { finish(); return; }
      const spkId = raw.speaker_id === 2 ? engine.getHeroCharId() : raw.speaker_id;
      const port = loader.resolveImageUrl(loader.getPortraitRelPath(spkId));
      const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(spkId));
      const pImg = $("dlg-portrait");
      pImg.parentElement.style.backgroundImage = `url("${fbg.url}")`;
      pImg.parentElement.style.backgroundSize = "100% 200%";
      pImg.parentElement.style.backgroundPosition = "top";
      pImg.src = port.url;
      pImg.className = port.isHD ? "port-img" : "port-img pixel-blink";
      $("dlg-speaker").textContent = loader.getSpeakerName(spkId, engine.heroName);
      const bmpCanvas = $("dlg-bitmap-canvas");
      fullText = loader.getDialogueText(id, engine.heroName);
      if (useBitmapFont && bitmapFont.ready && raw.glyph_ids && raw.glyph_ids.length) {
        $("dlg-text").classList.add("hidden");
        bmpCanvas.classList.remove("hidden");
        bitmapFont.drawGlyphIds(bmpCanvas, raw.glyph_ids, { scale: 1, color: "#ffffff", shadow: "#0a2a24" });
        typingDone = true;
      } else {
        $("dlg-text").classList.remove("hidden");
        bmpCanvas.classList.add("hidden");
        // Authentic DOS typewriter speed (快速 / 慢速)
        let pos = 0;
        typingDone = false;
        $("dlg-text").textContent = "";
        const ms = msgSpeed === "slow" ? 50 : 18;
        typeTimer = setInterval(() => {
          pos++;
          $("dlg-text").textContent = fullText.slice(0, pos);
          if (pos >= fullText.length) stopTyping();
        }, ms);
      }
      $("dlg-progress").textContent = `${idx + 1} / ${ids.length}`;
    };
    const next = () => {
      if (!typingDone) { stopTyping(); return; }
      audio.playSfx(0);
      idx++;
      if (idx >= ids.length) finish();
      else renderOne();
    };
    const onKey = (e) => {
      if (e.key === "Tab") {
        // Cycle through ALL buttons in the cross ring + bottom extras strip (狀況/必殺/搜尋/取消)
        const allBtns = Array.from(box.querySelectorAll(".dos-cross-btn:not(:disabled)"));
        if (allBtns.length) {
          e.preventDefault();
          const curIdx = allBtns.findIndex((b) => b.classList.contains("active"));
          const nextBtn = allBtns[(curIdx + 1) % allBtns.length];
          allBtns.forEach((b) => b.classList.remove("active"));
          nextBtn.classList.add("active");
          const lbl = $("cmd-cross-label");
          if (lbl && renderer.selectedUnit) lbl.textContent = `${renderer.selectedUnit.name}：${nextBtn.dataset.label}`;
          audio.playSfx(0);
          return true;
        }
      }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); }
      else if (e.key === "Escape") { e.preventDefault(); finish(); }
    };
    const finish = () => {
      if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
      window.removeEventListener("keydown", onKey);
      modal.onclick = null;
      modal.classList.add("hidden");
      resolve();
    };
    window.addEventListener("keydown", onKey);
    modal.onclick = next;
    modal.classList.remove("hidden");
    renderOne();
  });
}

function clearSelection() {
  actionState = "idle";
  activeMoveData = null;
  activeSpell = null;
  renderer.selectedUnit = null;
  renderer.moveTiles.clear();
  renderer.attackTiles.clear();
  renderer.spellTiles.clear();
  renderer.aoeTiles.clear();
  renderer.dangerTiles.clear();
  renderer.previewPath = [];
  $("battle-cmd-win").classList.add("hidden");
  $("battle-sub-win").classList.add("hidden");
}

function showUnitStatus(unit) {
  const box = $("unit-status-box");
  if (!unit) { box.classList.add("hidden"); return; }
  const port = loader.resolveImageUrl(loader.getPortraitRelPath(unit.charId));
  const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(unit.charId));
  const img = $("u-portrait");
  img.parentElement.style.backgroundImage = `url("${fbg.url}")`;
  img.parentElement.style.backgroundSize = "100% 200%";
  img.parentElement.style.backgroundPosition = "top";
  img.src = port.url;
  img.className = port.isHD ? "port-img" : "port-img pixel-blink";

  const w = engine.getEquippedWeapon(unit);
  const hpPct = Math.round((unit.hp / Math.max(1, unit.hpMax)) * 100);
  const mpPct = unit.mpMax > 0 ? Math.round((unit.mp / unit.mpMax) * 100) : 0;
  $("u-name-line").textContent = `${unit.name}　Lv.${unit.level}　${unit.className.replace(/\s+/g, "")}`;
  $("u-hp-line").textContent = `生命 ${unit.hp}/${unit.hpMax}`;
  $("u-hp-bar").style.width = `${hpPct}%`;
  $("u-hp-bar").style.background = unit.faction === "ally" ? (hpPct > 35 ? "#4ade80" : "#facc15") : "#f87171";
  $("u-mp-line").textContent = `法術 ${unit.mp}/${unit.mpMax}　${w ? w.name : "徒手"}`;
  $("u-mp-bar").style.width = `${mpPct}%`;
  // Live DOS combat forecast when hovering a valid enemy target in attack/special mode!
  if (
    (actionState === "attack" || actionState === "special") &&
    renderer.selectedUnit &&
    unit.faction === "enemy" &&
    renderer.attackTiles.has(`${unit.x},${unit.y}`)
  ) {
    const fc = engine.previewPhysicalAttack(renderer.selectedUnit, unit, actionState === "special");
    $("u-stat-line").textContent = `預估傷~${fc.dmg} 命中${fc.hitPct}% 會心${fc.critPct}% ${fc.canCounter ? `反擊~${fc.counterDmg}` : "無反擊"}`;
  } else {
    $("u-stat-line").textContent = `攻${unit.atk}${w ? "+" + w.atk_bonus : ""} 防${unit.def} 敏${unit.agi} 移${unit.move}`;
  }
  box.classList.remove("hidden");
}

function updateBattleHud() {
  if (!engine || !engine.map) return;
  const phaseTxt = engine.phase === "player" ? "我方回合" : engine.phase === "enemy" ? "敵軍行動" : engine.phase === "victory" ? "勝利" : "戰敗";
  $("hud-turn-line").textContent = `第 ${engine.turn} 回合　${phaseTxt}`;
  const tx = Math.max(0, Math.min(engine.map.width - 1, cursorTile.x));
  const ty = Math.max(0, Math.min(engine.map.height - 1, cursorTile.y));
  const tt = engine.getTerrainType(tx, ty);
  const hoveredUnit = engine.getUnitAt(tx, ty);
  const refUnit = renderer.selectedUnit || hoveredUnit;
  const mt = refUnit ? refUnit.moveType : 1;
  const df = engine.getTerrainDefBonus(tx, ty, mt);
  const mc = engine.getMoveCost(tx, ty, mt);
  const mcTxt = mc >= 99 ? "不可" : `移耗${mc}`;
  const mtLbl = MOVE_TYPE_NAMES[Math.max(0, Math.min(4, mt - 1))] || "步兵";
  $("hud-terrain-line").textContent = `${TERRAIN_NAMES[tt] || "道路"} [${mtLbl}] ${mcTxt} 防+${df}%`;
}

function openUnitCommandMenu(unit) {
  actionState = "cmd";
  $("battle-sub-win").classList.add("hidden");
  const win = $("battle-cmd-win");
  // Authentic 1995 Shining Force / DFORCE 4-Way Cross Pure-Icon Ring — fixed at bottom-center (never covers units!)
  // Top = 戰鬥(17), Left = 魔法(11), Right = 道具(12), Bottom = 待機/休息(18)
  win.classList.add("dos-cross-wrap");
  win.style.left = "";
  win.style.right = "";
  win.style.top = "";
  win.innerHTML = "";

  const targets = engine.computeAttackTargets(unit);
  const spAttack = engine.getSpecialAttack(unit);
  const spTargets = spAttack ? engine.computeSpecialTargets(unit) : [];
  const nearChest = engine.getNearbyChest(unit);

  const labelEl = document.createElement("div");
  labelEl.className = "dos-win dos-cross-label";
  labelEl.id = "cmd-cross-label";

  const crossGrid = document.createElement("div");
  crossGrid.className = "dos-cross-grid";
  // 1:1 Original 1995 4-Way Cross (Screenshot 3: empty center, right-side teal label box!)
  const slots = [
    { dir: "up",    col: 2, row: 1, label: "戰鬥", icon: 17, disabled: !targets.length, fn: () => enterAttackMode(unit) },
    { dir: "left",  col: 1, row: 2, label: "魔法", icon: 11, disabled: !unit.spells.length || unit.silenceTurns > 0, fn: () => openSpellMenu(unit) },
    { dir: "right", col: 3, row: 2, label: "道具", icon: 12, disabled: !unit.inventory.length, fn: () => openItemMenu(unit) },
    { dir: "down",  col: 2, row: 3, label: "休息", icon: 18, disabled: false, fn: () => { unit.acted = true; clearSelection(); updateBattleHud(); checkPhaseOver(); } },
  ];

  let firstActive = false;
  for (const s of slots) {
    const b = document.createElement("button");
    b.className = `dos-cross-btn ${!s.disabled && !firstActive ? "active" : ""}`;
    b.dataset.dir = s.dir;
    b.dataset.label = s.label;
    b.style.gridColumn = String(s.col);
    b.style.gridRow = String(s.row);
    b.disabled = !!s.disabled;
    b.innerHTML = iconSpan(s.icon);
    if (!s.disabled && !firstActive) {
      firstActive = true;
      labelEl.textContent = s.label;
    }
    b.onmouseenter = () => {
      if (b.disabled) return;
      win.querySelectorAll(".dos-cross-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      labelEl.textContent = s.label;
    };
    b.onclick = () => { audio.playSfx(0); win.classList.add("hidden"); s.fn(); };
    crossGrid.appendChild(b);
  }
  win.appendChild(crossGrid);
  win.appendChild(labelEl);

  // Only show contextual extra icons (必殺技 / 搜尋寶箱) when available — keeps cross ring crisp!
  const extraList = [
    {
      label: spAttack ? spAttack.name : "必殺",
      icon: 14,
      show: !!spAttack && spTargets.length > 0,
      fn: () => {
        actionState = "special";
        renderer.moveTiles.clear(); renderer.spellTiles.clear(); renderer.aoeTiles.clear(); renderer.previewPath = [];
        renderer.attackTiles = new Set(spTargets.map((t) => `${t.x},${t.y}`));
      },
    },
    {
      label: "搜尋寶箱",
      icon: 12,
      show: !!nearChest,
      fn: () => {
        const res = engine.searchChest(unit);
        audio.playSfx(res.ok ? 6 : 2);
        if (res.ok) renderer.addFloatText(unit.x, unit.y, `獲得 ${res.itemName}！`, "#fff2a6");
        clearSelection(); updateBattleHud(); checkPhaseOver();
      },
    },
  ].filter((ex) => ex.show);
  if (extraList.length > 0) {
    const extras = document.createElement("div");
    extras.className = "dos-cross-extras";
    for (const ex of extraList) {
      const eb = document.createElement("button");
      eb.className = "dos-cross-btn";
      eb.dataset.label = ex.label;
      eb.title = ex.label;
      eb.innerHTML = iconSpan(ex.icon);
      eb.onmouseenter = () => {
        win.querySelectorAll(".dos-cross-btn").forEach((x) => x.classList.remove("active"));
        eb.classList.add("active");
        labelEl.textContent = `${unit.name}：${ex.label}`;
      };
      eb.onclick = () => { audio.playSfx(0); win.classList.add("hidden"); ex.fn(); };
      extras.appendChild(eb);
    }
    win.appendChild(extras);
  }
  win.classList.remove("hidden");
}

function stautIconSpan(idx) {
  const i = Math.max(0, Math.min(10, idx || 0));
  return `<span class="df-staut-icon" style="background-position:${-i * 16}px 0px;"></span>`;
}

function getUnitStautIdx(u) {
  if (!u || !u.alive) return 10; // 墓碑
  if (u.sleepTurns > 0) return 5; // ZzZ
  if (u.silenceTurns > 0) return 6; // X
  if (u.blindTurns > 0) return 7; // 致盲
  if (u.paralyzeTurns > 0) return 8; // 麻痺
  if (u.poisonTurns > 0) return 9; // 中毒
  return 4; // ok!
}

function openUnitDetailModal(unit) {
  const modal = $("system-modal");
  const w = engine.getEquippedWeapon(unit);
  const statuses = [];
  if (unit.poisonTurns > 0) statuses.push("中毒");
  if (unit.paralyzeTurns > 0) statuses.push("麻痺");
  if (unit.sleepTurns > 0) statuses.push("沉睡");
  if (unit.silenceTurns > 0) statuses.push("封魔");
  if (unit.blindTurns > 0) statuses.push("致盲");
  const stText = statuses.length ? statuses.join("、") : "正常";

  const port = loader.resolveImageUrl(loader.getPortraitRelPath(unit.charId));
  const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(unit.charId));
  const hpPct = Math.round((unit.hp / Math.max(1, unit.hpMax)) * 100);
  const mpPct = unit.mpMax > 0 ? Math.round((unit.mp / unit.mpMax) * 100) : 0;

  $("sys-modal-title").textContent = `狀況 — ${unit.name}（${unit.className.replace(/\s+/g, "")}）`;
  const body = $("sys-modal-body");
  const spList = unit.spells.length
    ? unit.spells.map((s) => `<div style="display:flex;align-items:center;gap:4px;">${iconSpan(26 + s.spell_id)}<span>${s.spell_name} Lv.${s.level}</span></div>`).join("")
    : `<div style="color:#cbe8e0;">無</div>`;
  const itList = unit.inventory.length
    ? unit.inventory.map((it) => `<div style="display:flex;align-items:center;gap:4px;">${it.item_id <= 51 ? iconSpan(52 + it.item_id) : ""}<span>${it.equipped ? "★" : ""}${it.item_name}</span></div>`).join("")
    : `<div style="color:#cbe8e0;">無</div>`;

  body.innerHTML = `<div style="display:flex;gap:10px;padding:4px 4px 8px;align-items:flex-start;">
      <div style="width:84px;flex-shrink:0;text-align:center;">
        <div class="dlg-port" style="width:80px;height:80px;margin:0 auto 4px;background-image:url('${fbg.url}');background-size:cover;">
          <img src="${port.url}" class="${port.isHD ? "port-img" : "port-img pixel-blink"}" alt="" />
        </div>
        <div style="color:#fff2a6;font-weight:700;font-size:13px;">Lv.${unit.level}</div>
        <div style="font-size:11px;color:#cbe8e0;display:flex;align-items:center;justify-content:center;gap:4px;">${stautIconSpan(getUnitStautIdx(unit))}<span>${stText}</span></div>
      </div>
      <div style="flex:1;font-size:12px;line-height:1.6;">
        <div><b>生命：</b>${unit.hp} / ${unit.hpMax}
          <div style="height:5px;background:#0a2a24;border:1px solid #d8cccc;margin:1px 0 4px;"><div style="height:100%;width:${hpPct}%;background:#4ade80;"></div></div>
        </div>
        <div><b>法術：</b>${unit.mp} / ${unit.mpMax}
          <div style="height:5px;background:#0a2a24;border:1px solid #d8cccc;margin:1px 0 5px;"><div style="height:100%;width:${mpPct}%;background:#38bdf8;"></div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;">
          <div><b>攻擊力：</b>${unit.atk}${w && w.atk_bonus ? "+" + w.atk_bonus : ""}</div>
          <div><b>防禦力：</b>${unit.def}${w && w.def_bonus ? "+" + w.def_bonus : ""}</div>
          <div><b>敏捷度：</b>${unit.agi}</div>
          <div><b>移動力：</b>${unit.move}（${MOVE_TYPE_NAMES[Math.max(0, Math.min(4, (unit.moveType || 1) - 1))]}）</div>
          <div><b>固有技：</b>${INNATE_SKILL_NAMES[unit.specialSkillId] || "無"}</div>
          <div><b>經驗值：</b>${unit.exp}/100</div>
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;border-top:2px solid #483636;padding-top:6px;font-size:12px;">
      <div><div style="color:#fff2a6;font-weight:700;margin-bottom:3px;">擁有法術</div>${spList}</div>
      <div><div style="color:#fff2a6;font-weight:700;margin-bottom:3px;">持有道具</div>${itList}</div>
    </div>`;
  modal.classList.remove("hidden");
}

function openRosterOverviewModal() {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = "部隊一覽（名稱　生命　法術　移動　狀態）";
  const body = $("sys-modal-body");
  body.innerHTML = "";
  const alive = engine.units.filter((u) => u.alive).sort((a, b) => (a.faction === "ally" ? 0 : 1) - (b.faction === "ally" ? 0 : 1));
  for (const u of alive) {
    const btn = document.createElement("button");
    btn.className = `dos-item ${u.faction === "ally" ? "" : "gold"}`;
    btn.style.justifyContent = "space-between";
    const st = u.acted ? "待機" : u.poisonTurns ? "中毒" : u.paralyzeTurns ? "麻痺" : "正常";
    btn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:4px;">${stautIconSpan(getUnitStautIdx(u))}${u.faction === "ally" ? "[我]" : "[敵]"} ${u.name} Lv.${u.level}</span>
      <span style="font-size:12px;">HP ${u.hp}/${u.hpMax} MP ${u.mp} 移${u.move} ${st}</span>`;
    btn.onclick = () => {
      audio.playSfx(0);
      modal.classList.add("hidden");
      cursorTile = { x: u.x, y: u.y };
      renderer.hoverTile = { ...cursorTile };
      renderer.centerOnTile(u.x, u.y);
      showUnitStatus(u);
    };
    body.appendChild(btn);
  }
  modal.classList.remove("hidden");
}

function openBattleConditionModal() {
  const modal = $("system-modal");
  const allies = engine.units.filter((u) => u.faction === "ally" && u.alive).length;
  const enemies = engine.units.filter((u) => u.faction === "enemy" && u.alive).length;
  $("sys-modal-title").textContent = `戰場狀況 — ${engine.stage ? engine.stage.title : "戰場"}`;
  $("sys-modal-body").innerHTML = `<div style="padding:8px 10px;line-height:1.75;font-size:13px;">
    <div><b>目前回合：</b>第 ${engine.turn} 回合</div>
    <div><b>兵力對比：</b>我軍 ${allies} 人　VS　敵軍 ${enemies} 人</div>
    <div><b>勝利條件：</b>擊敗戰場上所有敵軍</div>
    <div><b>敗北條件：</b>主角陣亡或我軍全滅</div>
    <div><b>持有金錢：</b>${engine.gold} G</div>
  </div>`;
  modal.classList.remove("hidden");
}

function openBattleLeaveConfirm() {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = "離開戰場";
  $("btn-sys-close").textContent = "取消";
  const body = $("sys-modal-body");
  body.innerHTML = `<div style="padding:12px;text-align:center;">
    <div style="color:#fff2a6;margin-bottom:12px;font-size:15px;">您確定要離開嗎？</div>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
      <button id="btn-bl-world" class="dos-mini-btn gold">撤退回大地圖</button>
      <button id="btn-bl-title" class="dos-mini-btn">回到標題</button>
      <button id="btn-bl-no" class="dos-mini-btn">否</button>
    </div>
  </div>`;
  $("btn-bl-world").onclick = () => {
    audio.playSfx(2);
    modal.classList.add("hidden");
    engine.syncPartyFromBattle(false);
    audio.playBgm(0);
    showScreen("world");
  };
  $("btn-bl-title").onclick = () => {
    audio.playSfx(2);
    modal.classList.add("hidden");
    audio.stopBgm();
    showScreen("title");
  };
  $("btn-bl-no").onclick = () => { audio.playSfx(0); modal.classList.add("hidden"); };
  modal.classList.remove("hidden");
}

function openBattleSystemMenu() {
  $("battle-sub-win").classList.add("hidden");
  const win = $("battle-cmd-win");
  win.classList.remove("dos-cross-wrap");
  win.style.left = "auto";
  win.style.top = "64px";
  win.style.right = "14px";
  win.innerHTML = `<div class="dos-win-title">戰場選單</div><div class="battle-sys-grid" id="battle-sys-grid"></div>`;
  const grid = $("battle-sys-grid");
  // Authentic SYS.TAB icons & wording (compact 2-column DOS icon menu + leave confirmation!)
  const cmds = [
    { label: "休息（回合結束）", icon: 18, gold: true, fn: () => runEnemyPhase() },
    { label: "狀況（部隊一覽）", icon: 10, fn: () => openRosterOverviewModal() },
    { label: "戰場狀況", icon: 9, fn: () => openBattleConditionModal() },
    { label: `大地圖顯示：${renderer.showMinimap ? "開" : "關"}`, icon: 19, fn: () => { renderer.showMinimap = !renderer.showMinimap; } },
    { label: "存入資料", icon: 3, fn: () => openSaveModal("save") },
    { label: "載入資料", icon: 4, fn: () => openSaveModal("load") },
    { label: "設定", icon: 5, fn: () => openSettingsModal() },
    { label: "離開", icon: 6, fn: () => openBattleLeaveConfirm() },
  ];
  cmds.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = `dos-item ${c.gold ? "gold" : ""} ${i === 0 ? "active" : ""}`;
    b.style.fontSize = "12px";
    b.innerHTML = `${iconSpan(c.icon)}<span>${c.label}</span>`;
    b.onclick = () => { audio.playSfx(0); win.classList.add("hidden"); c.fn(); };
    grid.appendChild(b);
  });
  win.classList.remove("hidden");
}

function enterMoveMode(unit) {
  actionState = "move";
  activeMoveData = engine.computeMoveRange(unit);
  renderer.moveTiles = new Set(activeMoveData.reachable.map((t) => `${t.x},${t.y}`));
  renderer.attackTiles.clear();
  renderer.spellTiles.clear();
  renderer.aoeTiles.clear();
  $("battle-cmd-win").classList.add("hidden");
  $("battle-sub-win").classList.add("hidden");
}

function enterAttackMode(unit) {
  const targets = engine.computeAttackTargets(unit);
  if (!targets.length) return;
  actionState = "attack";
  renderer.moveTiles.clear();
  renderer.spellTiles.clear();
  renderer.aoeTiles.clear();
  renderer.previewPath = [];
  renderer.attackTiles = new Set(targets.map((t) => `${t.x},${t.y}`));
}

function openSpellMenu(unit) {
  const sub = $("battle-sub-win");
  sub.innerHTML = `<div class="dos-win-title">魔法（法力 ${unit.mp}/${unit.mpMax}）</div>`;
  const rankLabels = ["法術一級", "法術二級", "法術三級", "法術四級"];
  for (const sp of unit.spells) {
    const maxRank = Math.max(1, Math.min(4, sp.level || 1));
    for (let lv = 1; lv <= maxRank; lv++) {
      const info = engine.getSpellLevelInfo(sp.spell_id, lv);
      if (!info) continue;
      const lacksMp = unit.mp < info.info.mp_cost;
      const btn = document.createElement("button");
      btn.className = "dos-item";
      btn.style.justifyContent = "space-between";
      btn.disabled = lacksMp;
      btn.innerHTML = `<span style="display:flex;align-items:center;gap:5px;">${iconSpan(26 + sp.spell_id)}${stautIconSpan(lv - 1)}<span>${sp.spell_name}　${rankLabels[lv - 1] || "法術" + lv + "級"}</span></span><span style="color:${lacksMp ? "#f87171" : "#cbe8e0"};font-size:11px;">${lacksMp ? "法力不足" : "MP " + info.info.mp_cost}</span>`;
      btn.onclick = () => {
        sub.classList.add("hidden");
        actionState = "spell";
        activeSpell = { spellId: sp.spell_id, level: lv, info: info.info, name: sp.spell_name };
        renderer.moveTiles.clear();
        renderer.attackTiles.clear();
        renderer.spellTiles = new Set(engine.computeSpellTiles(unit, sp.spell_id, lv).map((t) => `${t.x},${t.y}`));
        audio.playSfx(0);
      };
      sub.appendChild(btn);
    }
  }
  sub.classList.remove("hidden");
}

function openItemMenu(unit) {
  const sub = $("battle-sub-win");
  const showItemList = () => {
    sub.innerHTML = `<div class="dos-win-title">道具（使用／裝備／移交／丟棄）</div>`;
    unit.inventory.forEach((it, idx) => {
      const btn = document.createElement("button");
      btn.className = "dos-item";
      const ic = it.item_id >= 1 && it.item_id <= 51 ? iconSpan(52 + it.item_id) : "";
      btn.innerHTML = `${ic}<span>${it.equipped ? "★" : ""}${it.item_name}</span>`;
      btn.onclick = () => {
        audio.playSfx(0);
        showItemActions(it, idx);
      };
      sub.appendChild(btn);
    });
    sub.classList.remove("hidden");
  };

  const showItemActions = (it, idx) => {
    const isConsumable = (it.item_id >= 36 && it.item_id <= 51) || [63, 64, 65, 66, 67, 70].includes(it.item_id);
    const staffSpell = engine.getItemCastSpell(it.item_id);
    const canEquip = engine.canEquipWeapon(unit.charId, it.item_id) && !it.equipped;
    const adjAllies = engine.units.filter(
      (u) => u.alive && u.faction === "ally" && u.uid !== unit.uid && u.inventory.length < 4 && Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y) === 1
    );
    sub.innerHTML = `<div class="dos-win-title">${it.item_name}</div>
      <div style="font-size:11px;color:#cbe8e0;padding:2px 4px 6px;">${loader.getItemDescription(it.item_id, engine.heroName)}</div>`;
    const acts = [
      {
        label: staffSpell ? `使用（免MP施放${staffSpell.name}）` : "使用", icon: 13,
        disabled: !isConsumable && !staffSpell,
        fn: () => {
          sub.classList.add("hidden");
          if (staffSpell) {
            const spInfo = engine.getSpellLevelInfo(staffSpell.spellId, staffSpell.level);
            if (!spInfo) return;
            actionState = "spell";
            activeSpell = { spellId: staffSpell.spellId, level: staffSpell.level, info: spInfo.info, name: `${it.item_name}・${staffSpell.name}`, freeCast: true };
            renderer.moveTiles.clear(); renderer.attackTiles.clear();
            renderer.spellTiles = new Set(engine.computeSpellTiles(unit, staffSpell.spellId, staffSpell.level).map((t) => `${t.x},${t.y}`));
            audio.playSfx(0);
            return;
          }
          const res = engine.useConsumable(unit, idx);
          const msg = typeof res === "object" && res ? res.msg : res;
          audio.playSfx(4);
          if (res && res.retreat) { engine.syncPartyFromBattle(false); clearSelection(); audio.playBgm(0); showScreen("world"); return; }
          renderer.addFloatText(unit.x, unit.y, msg, "#86efac");
          clearSelection(); updateBattleHud(); checkPhaseOver();
        },
      },
      {
        label: "裝備", icon: 14, disabled: !canEquip,
        fn: () => {
          sub.classList.add("hidden");
          if (engine.equipWeaponInBattle(unit, idx)) {
            audio.playSfx(0);
            renderer.addFloatText(unit.x, unit.y, `裝備 ${it.item_name}`, "#ffe878");
            showUnitStatus(unit);
            openUnitCommandMenu(unit);
          }
        },
      },
      {
        label: it.equipped ? "移交（裝備中不可移交）" : `移交${adjAllies.length ? `（${adjAllies[0].name}）` : "（無鄰近隊友）"}`, icon: 15,
        disabled: !!it.equipped || !adjAllies.length,
        fn: () => {
          sub.classList.add("hidden");
          const res = engine.transferItemInBattle(unit, idx, adjAllies[0]);
          audio.playSfx(res.ok ? 0 : 2);
          if (res.ok) renderer.addFloatText(adjAllies[0].x, adjAllies[0].y, `獲得 ${it.item_name}`, "#fff2a6");
          clearSelection(); updateBattleHud(); checkPhaseOver();
        },
      },
      {
        label: it.equipped ? "丟棄（裝備中不可丟棄）" : "丟棄", icon: 16, disabled: !!it.equipped,
        fn: () => {
          engine.discardItemInBattle(unit, idx);
          audio.playSfx(2);
          if (unit.inventory.length) showItemList();
          else { sub.classList.add("hidden"); openUnitCommandMenu(unit); }
        },
      },
      { label: "返回", icon: 6, disabled: false, fn: () => showItemList() },
    ];
    for (const a of acts) {
      const b = document.createElement("button");
      b.className = "dos-item";
      b.disabled = a.disabled;
      b.innerHTML = `${iconSpan(a.icon)}<span>${a.label}</span>`;
      b.onclick = () => { audio.playSfx(0); a.fn(); };
      sub.appendChild(b);
    }
  };
  showItemList();
}

async function handleTileConfirm(tx, ty) {
  if (engine.phase !== "player" || actionState === "enemy_turn" || renderer.walkingAnim) return;
  if (tx < 0 || ty < 0 || tx >= engine.map.width || ty >= engine.map.height) return;

  const clickedUnit = engine.getUnitAt(tx, ty);
  const key = `${tx},${ty}`;

  if ((actionState === "attack" || actionState === "special") && renderer.selectedUnit) {
    if (renderer.attackTiles.has(key) && clickedUnit) {
      await executeAttackSequence(renderer.selectedUnit, clickedUnit, actionState === "special");
      return;
    }
    openUnitCommandMenu(renderer.selectedUnit);
    return;
  }

  if (actionState === "spell" && renderer.selectedUnit && activeSpell) {
    if (renderer.spellTiles.has(key)) {
      const caster = renderer.selectedUnit;
      const bgId = engine.getBattleBgId(tx, ty);
      const events = engine.resolveSpell(caster, activeSpell.spellId, activeSpell.level, tx, ty, !!activeSpell.freeCast);
      if (events === null) {
        audio.playSfx(2);
        renderer.addFloatText(tx, ty, "範圍內無目標", "#facc15");
        return;
      }
      await playMagicCutscene(caster, bgId, activeSpell.spellId, activeSpell.name, events, activeSpell.level);
      for (const ev of events) {
        if (ev.type === "heal") renderer.addFloatText(ev.target.x, ev.target.y, `+${ev.amount}`, "#4ade80");
        else if (ev.type === "magic_dmg") renderer.addFloatText(ev.target.x, ev.target.y, `-${ev.damage}`, "#f472b6");
        else if (ev.type === "buff" || ev.type === "debuff") renderer.addFloatText(ev.target.x, ev.target.y, ev.text, "#c084fc");
        else if (ev.type === "drop") { audio.playSfx(10); renderer.addFloatText(ev.unit.x, ev.unit.y, `獲得 ${ev.itemName}`, "#38bdf8"); }
        else if (ev.type === "levelup") { audio.playSfx(9); renderer.addFloatText(ev.unit.x, ev.unit.y, `LEVEL UP!`, "#ffe878"); }
      }
      clearSelection();
      updateBattleHud();
      checkPhaseOver();
      return;
    }
    openUnitCommandMenu(renderer.selectedUnit);
    return;
  }

  if (actionState === "move" && renderer.selectedUnit && activeMoveData) {
    const unit = renderer.selectedUnit;
    if (renderer.moveTiles.has(key)) {
      if (tx !== unit.x || ty !== unit.y) {
        const path = engine.reconstructPath(activeMoveData.parent, unit.x, unit.y, tx, ty);
        audio.playSfx(1);
        renderer.moveTiles.clear();
        renderer.previewPath = [];
        await renderer.animateWalk(unit, path);
        unit.moved = true;
      }
      showUnitStatus(unit);
      openUnitCommandMenu(unit);
      return;
    }
  }

  if (clickedUnit) {
    clearSelection();
    renderer.selectedUnit = clickedUnit;
    showUnitStatus(clickedUnit);
    if (clickedUnit.faction === "ally" && !clickedUnit.acted) {
      audio.playSfx(0);
      enterMoveMode(clickedUnit);
    } else if (clickedUnit.faction === "enemy") {
      audio.playSfx(0);
      renderer.dangerTiles = engine.computeEnemyDangerZone(clickedUnit);
    }
  } else {
    clearSelection();
    openBattleSystemMenu();
  }
}

async function executeAttackSequence(attacker, defender, isSpecial = false) {
  // Mid-battle Boss encounter dialogue (TALK.BLK) on first engagement with Stage Boss!
  if (!bossTalkDone && defender.faction === "enemy") {
    const boss = engine.units.filter((u) => u.faction === "enemy" && u.alive).sort((a, b) => b.level - a.level || b.hpMax - a.hpMax)[0];
    const bDlg = BOSS_BATTLE_DIALOGUES[engine.stageId];
    if (boss && defender.uid === boss.uid && bDlg && bDlg.length) {
      bossTalkDone = true;
      audio.playSfx(15);
      await playDialogueSequence(bDlg);
    }
  }
  const bgId = engine.getBattleBgId(defender.x, defender.y);
  const events = isSpecial ? engine.resolveSpecialAttack(attacker, defender) : engine.resolvePhysicalAttack(attacker, defender);
  await playPhysicalCutscene(attacker, defender, bgId, events);
  for (const ev of events) {
    if (ev.type === "attack" || ev.type === "counter") {
      if (ev.miss) audio.playSfx(14);
      else if (ev.crit) audio.playSfx(8);
      renderer.addFloatText(ev.defender.x, ev.defender.y, ev.miss ? "MISS" : `-${ev.damage}${ev.crit ? "!" : ""}`, ev.crit ? "#ffe878" : "#f87171");
    } else if (ev.type === "drop") {
      audio.playSfx(10);
      renderer.addFloatText(ev.unit.x, ev.unit.y, `獲得 ${ev.itemName}`, "#38bdf8");
    } else if (ev.type === "levelup") {
      audio.playSfx(9);
      renderer.addFloatText(ev.unit.x, ev.unit.y, `Lv.${ev.gains.level}!`, "#ffe878");
    }
  }
  clearSelection();
  updateBattleHud();
  checkPhaseOver();
}

async function playPhysicalCutscene(attacker, defender, bgId, events) {
  audio.playSfx(3);
  if (battleAnim.speedMultiplier === 0) return;
  const modal = $("battle-cutscene");
  const hit1 = events.find((e) => e.type === "attack");
  const hit2 = events.find((e) => e.type === "counter");
  const dropEv = events.find((e) => e.type === "drop");
  const lvEv = events.find((e) => e.type === "levelup");
  let msg = hit1
    ? `${attacker.name} ${hit1.specialName ? `使出必殺技【${hit1.specialName}】！` : "發動攻擊！"}${hit1.miss ? "但是落空了！" : `給予 ${defender.name} ${hit1.damage}${hit1.crit ? "（會心一擊！）" : ""} 點傷害${hit1.killed ? "，將其擊倒！" : "。"}`}`
    : "";
  if (hit2) {
    msg += `\n${defender.name} 展開反擊！${hit2.miss ? "落空了！" : `造成 ${hit2.damage} 點傷害${hit2.killed ? "，將其擊倒！" : "。"}`}`;
  }
  if (dropEv) msg += `\n★ 獲得戰利品「${dropEv.itemName}」！`;
  if (lvEv) {
    const g = lvEv.gains;
    msg += `\n★ ${lvEv.unit.name} 升至 Lv.${g.level}！（HP+${g.dHp} 攻+${g.dAtk} 防+${g.dDef}${g.learned && g.learned.length ? "｜習得：" + g.learned.join("、") : ""}）`;
  }
  $("cs-log").textContent = msg;
  modal.classList.remove("hidden");
  const attRange = engine.getAttackRange(attacker);
  const defRange = engine.getAttackRange(defender);
  const fgId = engine.getBattleFgId(bgId);
  let onSkipKey = null;
  await Promise.race([
    battleAnim.playPhysical(attacker, defender, bgId, events, attRange, defRange, fgId).then(() => new Promise((r) => setTimeout(r, 240))),
    new Promise((r) => {
      modal.onclick = () => r();
      onSkipKey = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); r(); } };
      window.addEventListener("keydown", onSkipKey);
    }),
  ]);
  if (onSkipKey) window.removeEventListener("keydown", onSkipKey);
  battleAnim.abort();
  modal.onclick = null;
  modal.classList.add("hidden");
}

async function playMagicCutscene(caster, bgId, spellId, spellName, events, level = 1) {
  audio.playSfx(5);
  if (battleAnim.speedMultiplier === 0) return;
  const modal = $("battle-cutscene");
  let mLog = `${caster.name} 詠唱了法術【${spellName}】！`;
  for (const ev of (events || [])) {
    if (ev.type === "magic_dmg") mLog += `\n對 ${ev.target.name} 造成 ${ev.damage} 點傷害${ev.killed ? "，將其擊倒！" : "！"}`;
    else if (ev.type === "heal") mLog += `\n${ev.target.name} 恢復了 ${ev.amount} 點生命！`;
    else if (ev.type === "buff" || ev.type === "debuff") mLog += `\n${ev.target.name}：${ev.text}`;
    else if (ev.type === "drop") mLog += `\n★ 獲得戰利品「${ev.itemName}」！`;
    else if (ev.type === "levelup") mLog += `\n★ ${ev.unit.name} 升至 Lv.${ev.gains.level}！`;
  }
  $("cs-log").textContent = mLog;
  modal.classList.remove("hidden");
  const primaryTarget = (events && events.find((e) => e.target)) ? events.find((e) => e.target).target : null;
  const fgId = engine.getBattleFgId(bgId);
  let onSkipKey = null;
  await Promise.race([
    battleAnim.playMagic(caster, primaryTarget, bgId, spellId, level, fgId).then(() => new Promise((r) => setTimeout(r, 200))),
    new Promise((r) => {
      modal.onclick = () => r();
      onSkipKey = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); r(); } };
      window.addEventListener("keydown", onSkipKey);
    }),
  ]);
  if (onSkipKey) window.removeEventListener("keydown", onSkipKey);
  battleAnim.abort();
  modal.onclick = null;
  modal.classList.add("hidden");
}

function checkPhaseOver() {
  if (engine.phase === "victory") {
    audio.playSfx(6);
    const isFinal = engine.stageId === 29;
    const showRes = () => {
      $("result-title").textContent = isFinal ? "全破結局 — 光明重臨大地" : "戰役勝利";
      $("result-desc").textContent = isFinal
        ? `勇者 ${engine.heroName} 擊敗了復活的大魔王洛馬，聖克魯茲大陸重歸和平！`
        : `成功通過「${engine.stage.title || "本關"}」！持有金錢：${engine.gold} G`;
      $("btn-next-stage").classList.toggle("hidden", engine.stageId >= 30);
      $("result-modal").classList.remove("hidden");
    };
    if (isFinal) {
      const epilogueIds = engine.getBranchingEndingDialogues();
      playMovie("assets/movies/end.dfmov", 24, 10)
        .then(() => playMovie("assets/movies/end1.dfmov", 24, 10))
        .then(() => { showScreen("battle"); return playDialogueSequence(epilogueIds); })
        .then(showRes);
    } else if (STAGE_VICTORY_DIALOGUES[engine.stageId]) {
      playDialogueSequence(STAGE_VICTORY_DIALOGUES[engine.stageId]).then(showRes);
    } else showRes();
    return;
  }
  if (engine.phase === "defeat") {
    audio.playSfx(7);
    playMovie("assets/movies/die.dfmov", 25, 12).then(() => {
      showScreen("battle");
      $("result-title").textContent = "全軍覆沒";
      $("result-desc").textContent = "我方部隊全滅，請重新整編再戰。";
      $("btn-next-stage").classList.add("hidden");
      $("result-modal").classList.remove("hidden");
    });
    return;
  }
  if (engine.phase === "player" && !engine.units.some((u) => u.faction === "ally" && u.alive && !u.acted)) {
    runEnemyPhase();
  }
}

async function runEnemyPhase() {
  clearSelection();
  actionState = "enemy_turn";
  engine.endPlayerPhase();
  updateBattleHud();
  flashPhaseBanner("敵軍行動");
  await new Promise((r) => setTimeout(r, 600));

  const enemies = engine.units.filter((u) => u.faction === "enemy" && u.alive);
  for (const enemy of enemies) {
    if (engine.phase !== "enemy") break;
    renderer.centerOnTile(enemy.x, enemy.y);
    const plan = engine.decideEnemyAction(enemy);
    if (plan.path && plan.path.length > 1) await renderer.animateWalk(enemy, plan.path);
    if (plan.action === "spell" && plan.spellPlan) {
      const sp = plan.spellPlan;
      const bgId = engine.getBattleBgId(sp.tx, sp.ty);
      const events = engine.resolveSpell(enemy, sp.spellId, sp.level, sp.tx, sp.ty);
      if (events && events.length) {
        await playMagicCutscene(enemy, bgId, sp.spellId, sp.name, events, sp.level);
        for (const ev of events) {
          if (ev.type === "heal") renderer.addFloatText(ev.target.x, ev.target.y, `+${ev.amount}`, "#4ade80");
          else if (ev.type === "magic_dmg") renderer.addFloatText(ev.target.x, ev.target.y, `-${ev.damage}`, "#f472b6");
        }
      }
      if (engine.phase === "victory" || engine.phase === "defeat") { checkPhaseOver(); return; }
    } else if (plan.action === "attack" && plan.target && plan.target.alive) {
      const bgId = engine.getBattleBgId(plan.target.x, plan.target.y);
      const events = engine.resolvePhysicalAttack(enemy, plan.target);
      await playPhysicalCutscene(enemy, plan.target, bgId, events);
      for (const ev of events) {
        if (ev.type === "attack" || ev.type === "counter") renderer.addFloatText(ev.defender.x, ev.defender.y, `-${ev.damage}`, "#f87171");
      }
      if (engine.phase === "victory" || engine.phase === "defeat") { checkPhaseOver(); return; }
    }
    enemy.acted = true;
    await new Promise((r) => setTimeout(r, 90));
  }

  engine.startPlayerPhase();
  const reinf = engine.checkTurnReinforcements();
  actionState = "idle";
  updateBattleHud();
  if (reinf.length) {
    audio.playSfx(5);
    flashPhaseBanner(`！敵軍增援部隊出現！`);
    renderer.centerOnTile(reinf[0].x, reinf[0].y);
    await new Promise((r) => setTimeout(r, 1200));
  } else {
    flashPhaseBanner(`第 ${engine.turn} 回合 — 我方行動`);
    if (engine.turn === 2 && engine.stageId < 30) {
      const midId = 120 + (engine.stageId * 31) % 900;
      if (loader.dialogueById.has(midId)) await playDialogueSequence([midId]);
    }
  }
  const hero = engine.units.find((u) => u.faction === "ally" && u.alive);
  if (hero) {
    cursorTile = { x: hero.x, y: hero.y };
    renderer.hoverTile = { ...cursorTile };
    renderer.centerOnTile(hero.x, hero.y);
  }
}

/* --------------------------------------------------------------------------
 * Input Bindings (Authentic Keyboard + Mouse)
 * ------------------------------------------------------------------------ */
function bindEvents() {
  // 1:1 Original 1995 Gender Spotlight: hover switches left(女)/right(男), click opens ICON #1/#2 confirm!
  const triggerGenderConfirm = () => {
    createStage = "gender_confirm";
    audio.playSfx(0);
    setCreateTalk(engine.heroGender === "female" ? 5 : 4);
    showCreateYesNoIcons(
      () => {
        createStage = "name";
        $("create-name-header").classList.remove("hidden");
        $("create-name-win").classList.remove("hidden");
        setCreateTalk(6);
      },
      () => {
        createStage = "gender";
        setCreateTalk(3);
      }
    );
  };
  $("create-spotlight-img").onmousemove = (e) => {
    if (createStage !== "gender") return;
    const r = e.target.getBoundingClientRect();
    const g = (e.clientX - r.left < r.width / 2) ? "female" : "male";
    if (engine.heroGender !== g) {
      setCreateGenderSpotlight(g);
      audio.playSfx(0);
    }
  };
  $("create-spotlight-img").onclick = (e) => {
    if (createStage !== "gender") return;
    const r = e.target.getBoundingClientRect();
    const g = (e.clientX - r.left < r.width / 2) ? "female" : "male";
    setCreateGenderSpotlight(g);
    triggerGenderConfirm();
  };
  $("btn-name-clear").onclick = () => { $("hero-name-input").value = ""; audio.playSfx(2); };
  $("btn-name-ok").onclick = () => {
    const candidateName = ($("hero-name-input").value || "").trim() || "主角";
    createStage = "name_confirm";
    audio.playSfx(0);
    setCreateTalk(7, candidateName);
    showCreateYesNoIcons(
      () => {
        engine.setHeroProfile(engine.heroGender, candidateName);
        createStage = "gate";
        audio.playSfx(6);
        $("create-name-header").classList.add("hidden");
        $("create-name-win").classList.add("hidden");
        setCreateTalk(8, engine.heroName);
        const onAdvanceGate = () => {
          $("create-screen").removeEventListener("click", onAdvanceGate);
          showStoryIntro();
        };
        setTimeout(() => $("create-screen").addEventListener("click", onAdvanceGate), 80);
      },
      () => {
        createStage = "name";
        setCreateTalk(6);
      }
    );
  };

  // Story
  $("story-box").onclick = () => advanceStory();

  // World
  $("btn-w-town").onclick = () => {
    audio.playSfx(0);
    const near = getNearestWorldLocation(4.0);
    openTownInterior(near ? near.loc.name : "聖克魯茲城", 1);
  };
  $("btn-w-waterfall").onclick = () => { audio.playSfx(0); enterTrainingWaterfall(); };
  $("btn-w-party").onclick = () => { audio.playSfx(0); openWorldParty(); };
  $("btn-w-deploy").onclick = () => { audio.playSfx(0); openWorldDeploy(engine.getCurrentStoryStage()); };
  $("btn-w-editor").onclick = () => { audio.playSfx(0); openScenarioEditor("world"); };
  $("btn-w-save").onclick = () => { audio.playSfx(0); openSaveModal("save"); };
  $("btn-w-load").onclick = () => { audio.playSfx(0); openSaveModal("load"); };
  $("btn-w-title").onclick = () => { audio.stopBgm(); showScreen("title"); };

  const wCanvas = $("world-canvas");
  wCanvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    worldMenuActive = !worldMenuActive;
    $("world-cmd-win").classList.toggle("hidden", !worldMenuActive);
    audio.playSfx(0);
  });
  wCanvas.addEventListener("mousemove", (e) => {
    const r = wCanvas.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * wCanvas.width;
    const sy = ((e.clientY - r.top) / r.height) * wCanvas.height;
    const mx = ((sx + worldCam.x) / 1280) * 80;
    const my = ((sy + worldCam.y) / 800) * 50;
    const near = worldLocations.find((l) => Math.hypot(l.x - mx, l.y - my) < 2.5);
    const nextLbl = near ? near.name : "";
    if (nextLbl !== worldHoverLabel) {
      worldHoverLabel = nextLbl;
      drawWorldMap();
    }
  });
  wCanvas.addEventListener("click", (e) => {
    const r = wCanvas.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * wCanvas.width;
    const sy = ((e.clientY - r.top) / r.height) * wCanvas.height;
    const mx = ((sx + worldCam.x) / 1280) * 80;
    const my = ((sy + worldCam.y) / 800) * 50;
    if (tryMoveWorldHero(mx, my)) {
      worldHero.step++;
      drawWorldMap();
      updateWorldTop();
    } else {
      audio.playSfx(2);
    }
    const idx = worldLocations.findIndex((l) => Math.hypot(l.x - mx, l.y - my) < 2.5);
    if (idx >= 0) {
      audio.playSfx(0);
      enterWorldLocationAtHero();
    }
  });

  // 1:1 Original Town Room Back Button
  $("btn-town-room-back").onclick = () => { audio.playSfx(2); returnToTownExterior(); };

  // Scenario Editor Controls
  $("btn-ed-slot-prev").onclick = () => { audio.playSfx(0); loadEditorSlot(editorState.slot > 1 ? editorState.slot - 1 : 9); };
  $("btn-ed-slot-next").onclick = () => { audio.playSfx(0); loadEditorSlot(editorState.slot < 9 ? editorState.slot + 1 : 1); };
  $("btn-ed-map-prev").onclick = () => {
    audio.playSfx(0);
    editorState.mapId = (editorState.mapId + 30) % 31;
    const base = loader.specs.maps.maps[editorState.mapId];
    editorState.grid = base.grid.map((r) => [...r]);
    editorState.tileTerrainCost = [...base.tile_terrain_cost];
    updateEditorLabels(); renderEditor();
  };
  $("btn-ed-map-next").onclick = () => {
    audio.playSfx(0);
    editorState.mapId = (editorState.mapId + 1) % 31;
    const base = loader.specs.maps.maps[editorState.mapId];
    editorState.grid = base.grid.map((r) => [...r]);
    editorState.tileTerrainCost = [...base.tile_terrain_cost];
    updateEditorLabels(); renderEditor();
  };
  $("btn-ed-bg-prev").onclick = () => { audio.playSfx(0); editorState.battleBgId = editorState.battleBgId > 1 ? editorState.battleBgId - 1 : 99; updateEditorLabels(); };
  $("btn-ed-bg-next").onclick = () => { audio.playSfx(0); editorState.battleBgId = editorState.battleBgId < 99 ? editorState.battleBgId + 1 : 1; updateEditorLabels(); };
  $("btn-ed-fg-prev").onclick = () => { audio.playSfx(0); editorState.battleFgId = editorState.battleFgId > 0 ? editorState.battleFgId - 1 : 121; updateEditorLabels(); };
  $("btn-ed-fg-next").onclick = () => { audio.playSfx(0); editorState.battleFgId = editorState.battleFgId < 121 ? editorState.battleFgId + 1 : 0; updateEditorLabels(); };
  $("btn-ed-terr-prev").onclick = () => {
    if (!editorState.tileTerrainCost) return;
    audio.playSfx(0);
    const cur = editorState.tileTerrainCost[editorState.brushTile] ?? 0;
    editorState.tileTerrainCost[editorState.brushTile] = (cur + 9) % 10;
    updateEditorLabels();
  };
  $("btn-ed-terr-next").onclick = () => {
    if (!editorState.tileTerrainCost) return;
    audio.playSfx(0);
    const cur = editorState.tileTerrainCost[editorState.brushTile] ?? 0;
    editorState.tileTerrainCost[editorState.brushTile] = (cur + 1) % 10;
    updateEditorLabels();
  };
  $("btn-ed-mode-tile").onclick = () => { editorState.mode = "tile"; updateEditorLabels(); };
  $("btn-ed-mode-enemy").onclick = () => { editorState.mode = "enemy"; updateEditorLabels(); };
  $("btn-ed-mode-erase").onclick = () => { editorState.mode = "erase"; updateEditorLabels(); };
  $("btn-ed-en-prev").onclick = () => { editorState.enemyCharId = editorState.enemyCharId > 31 ? editorState.enemyCharId - 1 : 83; updateEditorLabels(); };
  $("btn-ed-en-next").onclick = () => { editorState.enemyCharId = editorState.enemyCharId < 83 ? editorState.enemyCharId + 1 : 31; updateEditorLabels(); };
  $("btn-ed-save").onclick = () => {
    localStorage.setItem(`dforce_custom_stage_${editorState.slot}`, JSON.stringify({
      mapId: editorState.mapId, battleBgId: editorState.battleBgId, battleFgId: editorState.battleFgId,
      tileTerrainCost: editorState.tileTerrainCost, grid: editorState.grid, enemies: editorState.enemies,
    }));
    audio.playSfx(6);
    $("ed-status").textContent = `已儲存至「玩家0${editorState.slot}」！`;
  };
  $("btn-ed-play").onclick = () => { audio.playSfx(0); testPlayCustomStage(); };
  $("btn-ed-exit").onclick = () => { audio.playSfx(2); showScreen(editorReturnScreen); };

  const edCanvas = $("editor-canvas");
  edCanvas.addEventListener("mousedown", (e) => { editorState.painting = true; applyEditorCanvasAt(e.clientX, e.clientY); });
  edCanvas.addEventListener("mousemove", (e) => { if (editorState.painting) applyEditorCanvasAt(e.clientX, e.clientY); });
  window.addEventListener("mouseup", () => { editorState.painting = false; });
  $("editor-palette").addEventListener("click", (e) => {
    const pal = $("editor-palette");
    const r = pal.getBoundingClientRect();
    const col = Math.floor(((e.clientX - r.left) / r.width) * 8);
    const row = Math.floor(((e.clientY - r.top) / r.height) * 6);
    editorState.brushTile = Math.max(0, Math.min(47, row * 8 + col));
    editorState.mode = "tile";
    audio.playSfx(0);
    updateEditorLabels();
    renderEditor();
  });

  // Music Room
  $("btn-music-stop").onclick = () => { audio.stopBgm(); if (musicBandTimer) { clearInterval(musicBandTimer); musicBandTimer = null; } };
  $("btn-music-sfx").onclick = () => audio.playSfx(Math.floor(Math.random() * 12));
  $("btn-music-back").onclick = () => { audio.stopBgm(); showScreen("title"); };

  // Shared modal close & Result buttons
  $("btn-sys-close").onclick = () => { audio.playSfx(2); $("system-modal").classList.add("hidden"); };
  $("btn-result-world").onclick = () => {
    $("result-modal").classList.add("hidden");
    const nextLoc = worldLocations[Math.min(worldLocations.length - 1, engine.stageId + 1)];
    if (nextLoc) { worldHero.x = nextLoc.x; worldHero.y = nextLoc.y; lastWorldNodeId = nextLoc.id; }
    audio.playBgm(0);
    showScreen("world");
  };
  $("btn-retry-stage").onclick = () => { $("result-modal").classList.add("hidden"); engine.restAtInn(); startStage(engine.stageId); };
  $("btn-next-stage").onclick = () => { $("result-modal").classList.add("hidden"); startStage(engine.stageId + 1); };

  // Battle Canvas Mouse
  const isBattleOverlayOpen = () =>
    renderer.paused ||
    !$("dialogue-modal").classList.contains("hidden") ||
    !$("battle-cutscene").classList.contains("hidden") ||
    !$("result-modal").classList.contains("hidden") ||
    !$("system-modal").classList.contains("hidden");

  const bCanvas = $("battle-canvas");
  bCanvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (mode !== "battle" || actionState === "enemy_turn" || isBattleOverlayOpen()) return;
    if (renderer.selectedUnit && renderer.selectedUnit.moved && !renderer.selectedUnit.acted) {
      engine.undoMove(renderer.selectedUnit);
      audio.playSfx(2);
      enterMoveMode(renderer.selectedUnit);
    } else if (actionState !== "idle") {
      audio.playSfx(2);
      clearSelection();
    } else {
      openBattleSystemMenu();
    }
  });

  bCanvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    isDragging = true; dragMoved = false; lastMouse = { x: e.clientX, y: e.clientY };
  });

  bCanvas.addEventListener("mouseleave", () => {
    renderer.edgeScrollDir = { x: 0, y: 0 };
    isDragging = false;
  });
  // Prevent runaway scrolling when switching to another browser tab or OS window!
  const stopCameraPan = () => {
    if (renderer) renderer.edgeScrollDir = { x: 0, y: 0 };
    isDragging = false;
  };
  window.addEventListener("blur", stopCameraPan);
  document.addEventListener("mouseleave", stopCameraPan);
  document.addEventListener("visibilitychange", stopCameraPan);

  window.addEventListener("mousemove", (e) => {
    if (mode !== "battle" || !document.hasFocus()) {
      stopCameraPan();
      return;
    }
    if (isDragging) {
      const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
      renderer.panBy(dx, dy);
      lastMouse = { x: e.clientX, y: e.clientY };
    }
    // Disable passive hover edge-scroll (causes runaway pan when moving cursor to another window);
    // players pan cleanly via Left-Drag, Mouse Wheel, Arrow/WASD auto-follow, or Minimap click!
    renderer.edgeScrollDir = { x: 0, y: 0 };

    const t = renderer.screenToTile(e.clientX, e.clientY);
    if (t.x >= 0 && t.y >= 0 && t.x < engine.map.width && t.y < engine.map.height) {
      cursorTile = t;
      renderer.hoverTile = t;
      updateBattleHud();
      const hoverU = engine.getUnitAt(t.x, t.y);
      if (hoverU) showUnitStatus(hoverU);
      else if (renderer.selectedUnit) showUnitStatus(renderer.selectedUnit);
      else showUnitStatus(null);

      if (actionState === "move" && activeMoveData && renderer.selectedUnit) {
        const k = `${t.x},${t.y}`;
        renderer.previewPath = renderer.moveTiles.has(k)
          ? engine.reconstructPath(activeMoveData.parent, renderer.selectedUnit.x, renderer.selectedUnit.y, t.x, t.y)
          : [];
      } else if (actionState === "spell" && activeSpell) {
        const k = `${t.x},${t.y}`;
        renderer.aoeTiles = renderer.spellTiles.has(k)
          ? new Set(engine.getAoeTiles(t.x, t.y, activeSpell.info.aoe_radius).map((p) => `${p.x},${p.y}`))
          : new Set();
      }
    }
  });

  // Mouse wheel also scrolls map vertically (Shift+Wheel horizontally)
  bCanvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (e.shiftKey) renderer.panBy(-e.deltaY * 0.6, 0);
    else renderer.panBy(-e.deltaX * 0.6, -e.deltaY * 0.6);
  }, { passive: false });

  window.addEventListener("mouseup", (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved && e.target === bCanvas && !isBattleOverlayOpen()) {
      const rect = bCanvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (bCanvas.width / rect.width);
      const sy = (e.clientY - rect.top) * (bCanvas.height / rect.height);
      if (renderer.showMinimap && sx >= 8 && sx <= 120 && sy >= 8 && sy <= 120) {
        renderer.centerOnTile(Math.max(0, Math.min(35, Math.floor((sx - 10) / 3))), Math.max(0, Math.min(35, Math.floor((sy - 10) / 3))));
        return;
      }
      const t = renderer.screenToTile(e.clientX, e.clientY);
      handleTileConfirm(t.x, t.y);
    }
  });

  // Helper: authentic DOS keyboard navigation for .dos-item, .dos-icon-cmd, and 4-way .dos-cross-btn!
  function handleDosMenuKey(containerId, e, onEsc = null) {
    const box = $(containerId);
    if (!box || box.classList.contains("hidden")) return false;
    // Direct 4-way directional mapping (+ Tab/I for center 狀況 & extras) for authentic DFORCE cross ring!
    if (box.classList.contains("dos-cross-wrap")) {
      const dirMap = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", i: "center", I: "center" };
      const targetDir = dirMap[e.key];
      if (targetDir) {
        const targetBtn = box.querySelector(`.dos-cross-btn[data-dir="${targetDir}"]:not(:disabled)`);
        if (targetBtn) {
          e.preventDefault();
          box.querySelectorAll(".dos-cross-btn").forEach((b) => b.classList.remove("active"));
          targetBtn.classList.add("active");
          const lbl = $("cmd-cross-label");
          if (lbl && renderer.selectedUnit) lbl.textContent = `${renderer.selectedUnit.name}：${targetBtn.dataset.label}`;
          audio.playSfx(0);
          return true;
        }
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const allBtns = Array.from(box.querySelectorAll(".dos-cross-btn:not(:disabled)"));
        if (allBtns.length) {
          const curIdx = allBtns.findIndex((b) => b.classList.contains("active"));
          const nxt = allBtns[(curIdx + 1) % allBtns.length];
          allBtns.forEach((b) => b.classList.remove("active"));
          nxt.classList.add("active");
          const lbl = $("cmd-cross-label");
          if (lbl && renderer.selectedUnit) lbl.textContent = `${renderer.selectedUnit.name}：${nxt.dataset.label}`;
          audio.playSfx(0);
        }
        return true;
      }
      if (e.key === "Enter" || e.key === " ") {
        const act = box.querySelector(".dos-cross-btn.active:not(:disabled)") || box.querySelector(".dos-cross-btn:not(:disabled)");
        if (act) { e.preventDefault(); act.click(); return true; }
      }
      if (e.key === "Escape" && onEsc) { e.preventDefault(); onEsc(); return true; }
      return false;
    }

    const btns = Array.from(box.querySelectorAll("button.dos-item:not(:disabled), button.dos-icon-cmd:not(:disabled)"));
    if (!btns.length) return false;
    let cur = btns.findIndex((b) => b.classList.contains("active"));
    if (cur < 0) cur = 0;

    if (e.key === "ArrowDown" || e.key === "s" || e.key === "ArrowRight" || e.key === "d") {
      e.preventDefault();
      btns.forEach((b) => b.classList.remove("active"));
      const next = (cur + 1) % btns.length;
      btns[next].classList.add("active");
      btns[next].scrollIntoView({ block: "nearest" });
      audio.playSfx(0);
      return true;
    }
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "ArrowLeft" || e.key === "a") {
      e.preventDefault();
      btns.forEach((b) => b.classList.remove("active"));
      const prev = (cur - 1 + btns.length) % btns.length;
      btns[prev].classList.add("active");
      btns[prev].scrollIntoView({ block: "nearest" });
      audio.playSfx(0);
      return true;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      btns[cur].click();
      return true;
    }
    if (e.key === "Escape" && onEsc) {
      e.preventDefault();
      onEsc();
      return true;
    }
    return false;
  }

  // Authentic DOS Keyboard Controls across all screens & menus!
  window.addEventListener("keydown", (e) => {
    // 1. Shared System Modal (Save / Load / Settings / Stage Select)
    if (!$("system-modal").classList.contains("hidden")) {
      if (handleDosMenuKey("sys-modal-body", e, () => { $("system-modal").classList.add("hidden"); audio.playSfx(2); })) return;
      if (e.key === "Escape") { $("system-modal").classList.add("hidden"); audio.playSfx(2); }
      return;
    }
    // 2. Title Screen
    if (mode === "title") {
      if (!$("title-dlg").classList.contains("hidden")) {
        if (e.key === "Escape") { $("title-dlg").classList.add("hidden"); audio.playSfx(0); }
        return;
      }
      const items = getTitleItems();
      // Authentic 1995 single-column 主選單 vertical navigation (↑/↓ moves smoothly through all 8 items)
      if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        titleCursor = (titleCursor + 1) % items.length;
        audio.playSfx(0); renderTitleMenu();
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        titleCursor = (titleCursor - 1 + items.length) % items.length;
        audio.playSfx(0); renderTitleMenu();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (items[titleCursor].disabled) { audio.playSfx(2); showTitleNotice(1); }
        else items[titleCursor].action();
      }
      return;
    }
    // 2B. Character Creation Screen (Left/Right spotlight switch + ICON #1/#2 confirm + Enter/ESC)
    if (mode === "create") {
      if (e.key === "Escape") {
        e.preventDefault();
        audio.playSfx(2);
        if (createStage === "name" || createStage === "name_confirm") {
          createStage = "gender";
          $("create-name-header").classList.add("hidden");
          $("create-name-win").classList.add("hidden");
          $("create-confirm-icons").classList.add("hidden");
          setCreateTalk(3);
        } else if (createStage === "gender_confirm") {
          createStage = "gender";
          $("create-confirm-icons").classList.add("hidden");
          setCreateTalk(3);
        } else {
          showScreen("title");
        }
        return;
      }
      if (createStage === "gender") {
        if (e.key === "ArrowLeft" || e.key === "a") { e.preventDefault(); setCreateGenderSpotlight("female"); audio.playSfx(0); return; }
        if (e.key === "ArrowRight" || e.key === "d") { e.preventDefault(); setCreateGenderSpotlight("male"); audio.playSfx(0); return; }
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("create-spotlight-img").click(); return; }
      } else if (createStage === "gender_confirm" || createStage === "name_confirm") {
        const btns = $("create-confirm-icons").querySelectorAll("button");
        if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "a" || e.key === "d") {
          e.preventDefault();
          const idx = btns[0] && btns[0].classList.contains("active") ? 1 : 0;
          btns.forEach((b, i) => b.classList.toggle("active", i === idx));
          audio.playSfx(0);
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          const act = $("create-confirm-icons").querySelector("button.active") || btns[0];
          if (act) act.click();
          return;
        }
      } else if (createStage === "gate" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        showStoryIntro();
      }
      return;
    }
    // 3. Story Opening
    if (mode === "story") {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); advanceStory(); }
      else if (e.key === "Escape") { e.preventDefault(); finishStoryToThroneRoom(); }
      return;
    }
    // 4. World Map Free-Roam + Menu
    if (mode === "world") {
      if (!$("world-sub-win").classList.contains("hidden")) {
        if (e.key === "Escape") { $("world-sub-win").classList.add("hidden"); audio.playSfx(2); }
        return;
      }
      if (e.key === "m" || e.key === "M" || e.key === "Escape") {
        e.preventDefault();
        worldMenuActive = !worldMenuActive;
        $("world-cmd-win").classList.toggle("hidden", !worldMenuActive);
        audio.playSfx(0);
        return;
      }
      if (worldMenuActive && handleDosMenuKey("world-cmd-win", e)) return;
      let dx = 0, dy = 0;
      if (e.key === "ArrowUp" || e.key === "w") { dy = -1.5; worldHero.facing = 2; }
      else if (e.key === "ArrowDown" || e.key === "s") { dy = 1.5; worldHero.facing = 0; }
      else if (e.key === "ArrowLeft" || e.key === "a") { dx = -1.5; worldHero.facing = 1; }
      else if (e.key === "ArrowRight" || e.key === "d") { dx = 1.5; worldHero.facing = 3; }
      if (dx || dy) {
        e.preventDefault();
        if (tryMoveWorldHero(worldHero.x + dx, worldHero.y + dy)) {
          worldHero.step++;
          drawWorldMap();
          updateWorldTop();
          // Authentic road/node step-on auto-trigger when walking directly onto a new BIGMAP.TAB node!
          const stepped = getNearestWorldLocation(1.0);
          if (stepped && stepped.loc.id !== lastWorldNodeId) {
            lastWorldNodeId = stepped.loc.id;
            audio.playSfx(0);
            if (stepped.loc.name.includes("∼")) {
              const curStory = engine.getCurrentStoryStage();
              if (stepped.idx <= curStory || engine.clearedStages.has(stepped.idx)) {
                openWorldDeploy(Math.min(curStory, stepped.idx));
              }
            }
          } else if (!stepped) {
            lastWorldNodeId = -1;
          }
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        audio.playSfx(0);
        enterWorldLocationAtHero();
      }
      return;
    }
    // 4B. Authentic Castle / Town Facility Menu & Room Scene Switching
    if (mode === "town") {
      if (!$("town-shop-win").classList.contains("hidden")) {
        const closeTownSub = () => {
          $("town-shop-win").classList.add("hidden");
          audio.playSfx(2);
          if (townState.inRoom) returnToTownExterior();
          else audio.playBgm(getTownBgmId(townState.baseTownName || townState.name));
        };
        if (handleDosMenuKey("town-shop-win", e, closeTownSub)) return;
        if (e.key === "Escape") closeTownSub();
        return;
      }
      if (townState.inRoom) {
        if (e.key === "Escape") { e.preventDefault(); audio.playSfx(2); returnToTownExterior(); }
        return;
      }
      if (handleDosMenuKey("town-menu-list", e, () => { audio.playSfx(2); audio.playBgm(0); showScreen("world"); })) return;
      if (e.key === "Escape") { e.preventDefault(); audio.playSfx(2); audio.playBgm(0); showScreen("world"); return; }
      return;
    }
    // 4C. Scenario Editor
    if (mode === "editor") {
      if (e.key === "Escape") { e.preventDefault(); audio.playSfx(2); showScreen(editorReturnScreen); }
      return;
    }
    // 5. Music Room
    if (mode === "music") {
      if (handleDosMenuKey("music-bgm-list", e, () => { audio.stopBgm(); showScreen("title"); })) return;
      if (e.key === "Escape") { audio.stopBgm(); showScreen("title"); }
      return;
    }
    // 6. Tactical Battle (block map controls while dialogue, cutscene, or result modal is active)
    if (
      mode === "battle" &&
      actionState !== "enemy_turn" &&
      $("dialogue-modal").classList.contains("hidden") &&
      $("battle-cutscene").classList.contains("hidden") &&
      $("result-modal").classList.contains("hidden")
    ) {
      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        renderer.paused = !renderer.paused;
        audio.playSfx(0);
        return;
      }
      if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        renderer.showMinimap = !renderer.showMinimap;
        audio.playSfx(0);
        return;
      }
      if (renderer.paused) return;
      // If Spell/Item submenu is open, route keys there first
      if (handleDosMenuKey("battle-sub-win", e, () => {
        $("battle-sub-win").classList.add("hidden");
        audio.playSfx(2);
        if (renderer.selectedUnit) openUnitCommandMenu(renderer.selectedUnit);
      })) return;
      // If Context Command Menu or Battle System Menu is open, route keys there first
      if (handleDosMenuKey("battle-cmd-win", e, () => {
        $("battle-cmd-win").classList.add("hidden");
        audio.playSfx(2);
        if (renderer.selectedUnit && renderer.selectedUnit.moved && !renderer.selectedUnit.acted) {
          engine.undoMove(renderer.selectedUnit); enterMoveMode(renderer.selectedUnit);
        } else {
          clearSelection();
        }
      })) return;

      let moved = false;
      if (e.key === "ArrowUp" || e.key === "w") { cursorTile.y = Math.max(0, cursorTile.y - 1); moved = true; }
      else if (e.key === "ArrowDown" || e.key === "s") { cursorTile.y = Math.min(engine.map.height - 1, cursorTile.y + 1); moved = true; }
      else if (e.key === "ArrowLeft" || e.key === "a") { cursorTile.x = Math.max(0, cursorTile.x - 1); moved = true; }
      else if (e.key === "ArrowRight" || e.key === "d") { cursorTile.x = Math.min(engine.map.width - 1, cursorTile.x + 1); moved = true; }
      if (moved) {
        e.preventDefault();
        renderer.hoverTile = { ...cursorTile };
        renderer.ensureTileVisible(cursorTile.x, cursorTile.y, 2);
        updateBattleHud();
        showUnitStatus(engine.getUnitAt(cursorTile.x, cursorTile.y) || renderer.selectedUnit);
        // Live update path preview / spell AoE when moving cursor by keyboard!
        if (actionState === "move" && activeMoveData && renderer.selectedUnit) {
          const k = `${cursorTile.x},${cursorTile.y}`;
          renderer.previewPath = renderer.moveTiles.has(k)
            ? engine.reconstructPath(activeMoveData.parent, renderer.selectedUnit.x, renderer.selectedUnit.y, cursorTile.x, cursorTile.y)
            : [];
        } else if (actionState === "spell" && activeSpell) {
          const k = `${cursorTile.x},${cursorTile.y}`;
          renderer.aoeTiles = renderer.spellTiles.has(k)
            ? new Set(engine.getAoeTiles(cursorTile.x, cursorTile.y, activeSpell.info.aoe_radius).map((p) => `${p.x},${p.y}`))
            : new Set();
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleTileConfirm(cursorTile.x, cursorTile.y);
      } else if (e.key === "Tab") {
        e.preventDefault();
        const ready = engine.units.find((u) => u.faction === "ally" && u.alive && !u.acted && (!renderer.selectedUnit || u.uid !== renderer.selectedUnit.uid))
          || engine.units.find((u) => u.faction === "ally" && u.alive && !u.acted);
        if (ready) {
          cursorTile = { x: ready.x, y: ready.y };
          renderer.hoverTile = { ...cursorTile };
          renderer.centerOnTile(ready.x, ready.y);
          showUnitStatus(ready);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (renderer.selectedUnit && renderer.selectedUnit.moved && !renderer.selectedUnit.acted) {
          engine.undoMove(renderer.selectedUnit); enterMoveMode(renderer.selectedUnit);
        } else if (actionState !== "idle") {
          clearSelection();
        } else {
          openBattleSystemMenu();
        }
      }
    }
  });
}

boot();
