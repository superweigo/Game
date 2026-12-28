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
import { TacticsEngine, TERRAIN_NAMES } from "./tacticsEngine.js";
import { MapRenderer } from "./renderer.js";
import { BattleAnimator } from "./battleAnimator.js";

const loader = new DataLoader();
const audio = new AudioEngine();
let engine = null;
let renderer = null;
let battleAnim = null;

let mode = "loading"; // "title" | "create" | "story" | "world" | "music" | "battle"
let actionState = "idle"; // "idle" | "move" | "cmd" | "attack" | "spell" | "enemy_turn"
let activeMoveData = null;
let activeSpell = null;
let titleCursor = 0;
let storyIdx = 0;
let worldLocations = [];
let musicBandTimer = null;
let musicBandFrame = 0;
let cursorTile = { x: 18, y: 4 };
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

const STAGE_DIALOGUES = {
  0: [81, 82, 83, 84, 86, 88, 89, 90, 91, 92],
  1: [95, 96, 97, 99, 100, 101, 104, 105],
  3: [292, 293, 295],
  5: [399, 424, 425],
  6: [325, 326, 332],
  7: [509, 518],
  10: [611, 612, 615],
  12: [728, 732],
  18: [846, 847, 849, 850],
  21: [1032, 1038, 1040],
  29: [1155, 1156, 1157],
  30: [1426, 1159, 1160, 1161, 1162, 1163, 1164, 1165, 1166, 1167, 1168],
};

const ENDING_EPILOGUES = [1158, 1231, 1232, 1206, 1226, 1235];

function iconSpan(iconIdx) {
  const col = iconIdx % 16;
  const row = Math.floor(iconIdx / 16);
  return `<span class="df-icon" style="background-position:-${col * 20}px -${row * 20}px;"></span>`;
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
  ["loading", "title", "create", "story", "world", "music", "battle"].forEach((s) => {
    $(`${s}-screen`).classList.toggle("hidden", s !== next);
  });
  if (next !== "music" && musicBandTimer) {
    clearInterval(musicBandTimer);
    musicBandTimer = null;
  }
  if (next === "world") {
    drawWorldMap();
    updateWorldTop();
  }
  if (next === "title") {
    renderTitleMenu();
  }
}

/* --------------------------------------------------------------------------
 * Boot
 * ------------------------------------------------------------------------ */
async function boot() {
  try {
    await loader.init((msg) => {
      $("loading-text").textContent = msg;
    });
    engine = new TacticsEngine(loader);
    renderer = new MapRenderer($("battle-canvas"), loader, engine);
    renderer.scale = 2; // Exact 2x of native 360x240 -> 720x480!
    battleAnim = new BattleAnimator($("cutscene-canvas"), loader);

    $("title-bg-img").src = loader.resolveImageUrl("images/pcx360/pcx360_00.png").url;

    const bgmTitles = new Map(
      loader.specs.sysStrings.categories.bgm_titles.map((b) => [b.track_index, cleanText(b.text)])
    );
    initCreateScreen();
    initWorldLocations();
    initMusicRoom(bgmTitles);
    bindEvents();

    showScreen("title");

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
 * 1. Authentic 6-Item DOS Title Menu (SYS.TAB 450..455)
 * ------------------------------------------------------------------------ */
function getTitleItems() {
  return [
    { label: "開始遊戲", action: () => { audio.unlock(); audio.playSfx(0); openCreateScreen(); } },
    { label: "繼續遊戲", disabled: !engine.hasSave(), action: () => { audio.unlock(); audio.playSfx(0); openSaveModal("load"); } },
    { label: "系統設定", action: () => { audio.unlock(); audio.playSfx(0); openSettingsModal(); } },
    { label: "音樂欣賞", action: () => { audio.unlock(); audio.playSfx(0); showScreen("music"); } },
    { label: "選擇戰場", action: () => { audio.unlock(); audio.playSfx(0); openStageSelectModal(); } },
    { label: "離開遊戲", action: () => { audio.unlock(); audio.playSfx(2); showQuitConfirm(); } },
  ];
}

function renderTitleMenu() {
  const box = $("title-menu");
  const items = getTitleItems();
  box.innerHTML = "";
  items.forEach((it, idx) => {
    const btn = document.createElement("button");
    btn.className = `dos-item ${idx === titleCursor ? "active" : ""}`;
    btn.disabled = !!it.disabled;
    btn.textContent = `${idx === titleCursor ? "▶ " : "　"}${it.label}`;
    btn.onmouseenter = () => {
      if (!it.disabled && titleCursor !== idx) {
        titleCursor = idx;
        renderTitleMenu();
      }
    };
    btn.onclick = () => it.action();
    box.appendChild(btn);
  });
}

function showQuitConfirm() {
  const dlg = $("title-dlg");
  $("title-dlg-face").src = loader.resolveImageUrl(loader.getPortraitRelPath(91)).url;
  $("title-dlg-face").className = "port-img pixel-blink";
  $("title-dlg-text").textContent = loader.getDialogueText(2, engine.heroName);
  const ch = $("title-dlg-choices");
  ch.innerHTML = "";
  const bNo = document.createElement("button");
  bNo.className = "dos-mini-btn gold";
  bNo.textContent = "否（留在遊戲）";
  bNo.onclick = () => { audio.playSfx(0); dlg.classList.add("hidden"); };
  const bYes = document.createElement("button");
  bYes.className = "dos-mini-btn";
  bYes.textContent = "是（回到標題）";
  bYes.onclick = () => { audio.stopBgm(); dlg.classList.add("hidden"); };
  ch.append(bNo, bYes);
  dlg.classList.remove("hidden");
}

/* --------------------------------------------------------------------------
 * 2. Character Creation (PCX360_05/04 + NAME.TAB Bopomofo + TALK.BLK)
 * ------------------------------------------------------------------------ */
function openCreateScreen() {
  $("create-gender-win").classList.remove("hidden");
  $("create-name-win").classList.add("hidden");
  $("create-spotlight-img").src = loader.resolveImageUrl("images/pcx360/pcx360_05.png").url;
  $("create-dialogue").textContent = loader.getDialogueText(3);
  showScreen("create");
}

function initCreateScreen() {
  $("create-guide-face").src = loader.resolveImageUrl(loader.getPortraitRelPath(91)).url;
  const keysBox = $("bopomofo-keys");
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
}

/* --------------------------------------------------------------------------
 * 3. Opening Story (All 8 STORY.LZS scenes)
 * ------------------------------------------------------------------------ */
function showStoryIntro() {
  audio.unlock();
  audio.playBgm(0);
  storyIdx = 0;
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

function advanceStory() {
  audio.playSfx(0);
  storyIdx++;
  if (storyIdx >= STORY_SLIDES.length) startStage(0);
  else renderStorySlide();
}

/* --------------------------------------------------------------------------
 * 4. World Map & Town (BIGMAP.LZS + BIGICON.BLK + BG.LZS)
 * ------------------------------------------------------------------------ */
function initWorldLocations() {
  const seen = new Map();
  for (const c of loader.specs.worldMap.bigmap_tab.cells || []) {
    if (c.location_name && !seen.has(c.value)) {
      seen.set(c.value, { id: c.value, x: c.x, y: c.y, name: cleanText(c.location_name) });
    }
  }
  worldLocations = Array.from(seen.values()).sort((a, b) => a.id - b.id);
}

function updateWorldTop() {
  $("world-gold").textContent = `金錢：${engine.gold} G　已破關：${engine.clearedStages.size}/31`;
}

async function drawWorldMap() {
  const canvas = $("world-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#0a1a34";
  ctx.fillRect(0, 0, W, H);

  const bmChunks = await Promise.all(
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => loader.loadImage(`images/bigmap/bigmap_${String(i).padStart(2, "0")}.png`))
  );
  ctx.save();
  ctx.globalAlpha = 0.72;
  bmChunks.forEach((res, i) => {
    if (!res) return;
    ctx.drawImage(res.img, (i % 4) * (W / 4), Math.floor(i / 4) * (H / 2), W / 4, H / 2);
  });
  ctx.restore();

  ctx.strokeStyle = "rgba(255, 232, 120, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  worldLocations.forEach((loc, i) => {
    const px = (loc.x / 64) * W, py = (loc.y / 64) * H;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  const bigIconRes = await loader.loadImage("images/sheets/bigicon.png");
  ctx.font = "bold 11px PMingLiU, serif";
  worldLocations.forEach((loc, idx) => {
    const px = (loc.x / 64) * W, py = (loc.y / 64) * H;
    const cleared = engine.clearedStages.has(idx);
    if (bigIconRes) {
      const iconId = loc.name.includes("城") ? 0 : loc.name.includes("神殿") ? 2 : loc.name.includes("村") || loc.name.includes("鎮") ? 1 : 3;
      ctx.drawImage(bigIconRes.img, (iconId % 10) * 32, Math.floor(iconId / 10) * 32, 32, 32, px - 12, py - 12, 24, 24);
    }
    ctx.fillStyle = cleared ? "#4ade80" : idx === engine.stageId ? "#ffe878" : "#f87171";
    ctx.fillRect(px - 2, py - 2, 5, 5);
    if (idx % 4 === 0 || idx === engine.stageId) {
      ctx.fillStyle = "#000";
      ctx.fillText(loc.name, px + 11, py + 5);
      ctx.fillStyle = "#fff8dc";
      ctx.fillText(loc.name, px + 10, py + 4);
    }
  });
}

function openWorldTown() {
  const win = $("world-sub-win");
  const townBg = loader.resolveImageUrl(loader.getTownBgRelPath(1)).url;
  const shopItems = loader.specs.rules.items.filter((it) => it.buy_price > 0 && it.item_id <= 51);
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
      <span>部隊裝備（${engine.rosterIds.length}/30 人）</span>
      <div>
        <button id="btn-all-allies" class="dos-mini-btn">全員集結</button>
        <button id="btn-wsub-close" class="dos-mini-btn">關閉</button>
      </div>
    </div>
    <div id="party-rows" class="dos-list" style="max-height:365px;"></div>
  `;
  $("btn-wsub-close").onclick = () => win.classList.add("hidden");
  $("btn-all-allies").onclick = () => { engine.unlockAllAllies(); audio.playSfx(6); openWorldParty(); };
  const box = $("party-rows");
  for (const cid of engine.rosterIds) {
    const st = engine.getOrInitAllyState(cid);
    const div = document.createElement("div");
    div.style.cssText = "border:1px solid #365296;padding:6px;margin-bottom:4px;background:#091438;font-size:12px;";
    const eqBtns = st.inventory.map((it, i) => `<button class="bpm-cell ${it.equipped ? "active" : ""}" data-c="${cid}" data-i="${i}">${it.equipped ? "★" : ""}${it.item_name}</button>`).join(" ");
    div.innerHTML = `<div style="color:#ffe878;font-weight:700;">${st.name}（${st.className.replace(/\s+/g, "")}）Lv.${st.level}　HP ${st.hp}/${st.hpMax}　MP ${st.mp}/${st.mpMax}</div>
      <div style="color:#b8cceb;margin:2px 0;">攻${st.atk} 防${st.def} 敏${st.agi} 移${st.move}</div><div>${eqBtns || "無物品"}</div>`;
    div.querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        audio.playSfx(engine.equipItemOnAlly(Number(b.dataset.c), Number(b.dataset.i)) ? 0 : 2);
        openWorldParty();
      };
    });
    box.appendChild(div);
  }
  win.classList.remove("hidden");
}

function openWorldDeploy(stageId = engine.stageId) {
  const win = $("world-sub-win");
  const maxDeploy = engine.getMaxDeployForStage(stageId);
  const selected = new Set(engine.selectedDeployIds.slice(0, maxDeploy));
  selected.add(engine.getHeroCharId());
  const st = loader.specs.stages.stages[stageId] || loader.specs.stages.stages[0];

  win.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;" class="dos-win-title">
      <span>出征配置：第 ${stageId + 1} 關 ${st.title || ""}</span>
      <button id="btn-wsub-close" class="dos-mini-btn">關閉</button>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
      <span id="dep-cnt" style="color:#ffe878;"></span>
      <div>
        <button id="btn-dep-prev" class="dos-mini-btn">◀ 上一關</button>
        <button id="btn-dep-next" class="dos-mini-btn">下一關 ▶</button>
      </div>
    </div>
    <div id="dep-list" class="dos-list" style="max-height:280px;"></div>
    <div style="margin-top:8px;display:flex;justify-content:flex-end;">
      <button id="btn-dep-go" class="dos-mini-btn gold">確認出征</button>
    </div>
  `;
  $("btn-wsub-close").onclick = () => win.classList.add("hidden");
  $("btn-dep-prev").onclick = () => openWorldDeploy(Math.max(0, stageId - 1));
  $("btn-dep-next").onclick = () => openWorldDeploy(Math.min(30, stageId + 1));

  const upd = () => { $("dep-cnt").textContent = `已經派出：${selected.size} ／ 上限：${maxDeploy}`; };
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
      audio.playSfx(0);
      openWorldDeploy(stageId);
    };
    list.appendChild(btn);
  }
  $("btn-dep-go").onclick = () => {
    engine.selectedDeployIds = Array.from(selected);
    win.classList.add("hidden");
    startStage(stageId);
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
  $("sys-modal-title").textContent = saveMode === "save" ? "存入資料（選擇存檔槽）" : "載入資料（選擇存檔槽）";
  const body = $("sys-modal-body");
  body.innerHTML = "";
  for (const s of engine.listSaveSlots(6)) {
    const btn = document.createElement("button");
    btn.className = "dos-item";
    btn.style.justifyContent = "space-between";
    btn.disabled = saveMode === "load" && s.empty;
    btn.innerHTML = s.empty
      ? `<span>槽位 ${s.slot + 1}：— 空白 —</span><span></span>`
      : `<span>槽位 ${s.slot + 1}：${s.heroName}｜${s.stageTitle}</span><span style="color:#9db4dc;font-size:11px;">${s.gold}G</span>`;
    btn.onclick = () => {
      if (saveMode === "save") {
        engine.saveToLocalStorage(s.slot);
        audio.playSfx(0);
        modal.classList.add("hidden");
      } else if (engine.loadFromLocalStorage(s.slot)) {
        audio.playSfx(0);
        modal.classList.add("hidden");
        startStage(engine.stageId);
      }
    };
    body.appendChild(btn);
  }
  modal.classList.remove("hidden");
}

function openSettingsModal() {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = "系統設定";
  const body = $("sys-modal-body");
  const render = () => {
    body.innerHTML = "";
    const speedText = battleAnim.speedMultiplier === 0 ? "關閉" : battleAnim.speedMultiplier < 1 ? "快速" : "標準";
    const rows = [
      { label: `背景音樂 (BGM)：${audio.bgmEnabled ? "開啟" : "關閉"}`, fn: () => { audio.toggleBgm(); render(); } },
      { label: `戰鬥音效 (SFX)：${audio.sfxEnabled ? "開啟" : "關閉"}`, fn: () => { audio.toggleSfx(); render(); } },
      {
        label: `戰鬥動畫速度：${speedText}`,
        fn: () => {
          battleAnim.speedMultiplier = battleAnim.speedMultiplier === 1 ? 0.4 : battleAnim.speedMultiplier > 0 ? 0 : 1;
          render();
        },
      },
    ];
    for (const r of rows) {
      const b = document.createElement("button");
      b.className = "dos-item";
      b.textContent = r.label;
      b.onclick = () => { audio.playSfx(0); r.fn(); };
      body.appendChild(b);
    }
  };
  render();
  modal.classList.remove("hidden");
}

function openStageSelectModal() {
  const modal = $("system-modal");
  $("sys-modal-title").textContent = "選擇戰場（原版 31 關）";
  const body = $("sys-modal-body");
  body.innerHTML = "";
  loader.specs.stages.stages.slice(0, 31).forEach((st) => {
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
  modal.classList.remove("hidden");
}

/* --------------------------------------------------------------------------
 * 7. Tactical Battle (Full-bleed 360x240 DOS canvas + floating command menus)
 * ------------------------------------------------------------------------ */
async function startStage(stageId) {
  audio.unlock();
  engine.loadStage(stageId, engine.selectedDeployIds);
  await renderer.loadMapAssets(engine.mapId);
  showScreen("battle");
  clearSelection();

  const hero = engine.units.find((u) => u.faction === "ally" && u.alive);
  if (hero) {
    cursorTile = { x: hero.x, y: hero.y };
    renderer.hoverTile = { ...cursorTile };
    renderer.centerOnTile(hero.x, hero.y);
  }

  const mapBgm = loader.specs.rules.map_bgm_mapping[engine.mapId];
  audio.playBgm(mapBgm ? mapBgm.bgm_track_id : 14);
  updateBattleHud();

  const dlgIds = STAGE_DIALOGUES[engine.stageId];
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
    const modal = $("dialogue-modal");
    const renderOne = () => {
      const id = ids[idx];
      const raw = loader.dialogueById.get(id);
      if (!raw) { finish(); return; }
      const spkId = raw.speaker_id === 2 ? engine.getHeroCharId() : raw.speaker_id;
      const port = loader.resolveImageUrl(loader.getPortraitRelPath(spkId));
      const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(spkId));
      const pImg = $("dlg-portrait");
      pImg.parentElement.style.backgroundImage = `url("${fbg.url}")`;
      pImg.parentElement.style.backgroundSize = "cover";
      pImg.src = port.url;
      pImg.className = port.isHD ? "port-img" : "port-img pixel-blink";
      $("dlg-speaker").textContent = loader.getSpeakerName(spkId, engine.heroName);
      $("dlg-text").textContent = loader.getDialogueText(id, engine.heroName);
      $("dlg-progress").textContent = `${idx + 1} / ${ids.length}`;
    };
    const next = () => {
      audio.playSfx(0);
      idx++;
      if (idx >= ids.length) finish();
      else renderOne();
    };
    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); }
      else if (e.key === "Escape") { e.preventDefault(); finish(); }
    };
    const finish = () => {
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
  img.parentElement.style.backgroundSize = "cover";
  img.src = port.url;
  img.className = port.isHD ? "port-img" : "port-img pixel-blink";

  const w = engine.getEquippedWeapon(unit);
  $("u-name-line").textContent = `${unit.name}　Lv.${unit.level}　${unit.className.replace(/\s+/g, "")}`;
  $("u-hp-line").textContent = `生命 ${unit.hp}/${unit.hpMax}　經驗 ${unit.exp}/100`;
  $("u-mp-line").textContent = `法術 ${unit.mp}/${unit.mpMax}　武器：${w ? w.name : "無"}`;
  $("u-stat-line").textContent = `攻${unit.atk}${w ? "+" + w.atk_bonus : ""} 防${unit.def} 敏${unit.agi} 移${unit.move}`;
  box.classList.remove("hidden");
}

function updateBattleHud() {
  if (!engine || !engine.map) return;
  const phaseTxt = engine.phase === "player" ? "我方回合" : engine.phase === "enemy" ? "敵軍行動" : engine.phase === "victory" ? "勝利" : "戰敗";
  $("hud-turn-line").textContent = `第 ${engine.turn} 回合　${phaseTxt}`;
  const tx = Math.max(0, Math.min(engine.map.width - 1, cursorTile.x));
  const ty = Math.max(0, Math.min(engine.map.height - 1, cursorTile.y));
  const tt = engine.getTerrainType(tx, ty);
  const df = engine.getTerrainDefBonus(tx, ty, renderer.selectedUnit ? renderer.selectedUnit.moveType : 1);
  $("hud-terrain-line").textContent = `${TERRAIN_NAMES[tt] || "地形"} (${tx},${ty}) 防+${df}%`;
}

function openUnitCommandMenu(unit) {
  actionState = "cmd";
  const win = $("battle-cmd-win");
  win.style.top = "60px";
  win.style.right = "14px";
  win.innerHTML = `<div class="dos-win-title">${unit.name}</div>`;

  const targets = engine.computeAttackTargets(unit);
  const cmds = [
    { label: "攻擊", disabled: !targets.length, fn: () => enterAttackMode(unit) },
    { label: "法術", disabled: !unit.spells.length || unit.silenceTurns > 0, fn: () => openSpellMenu(unit) },
    { label: "道具", disabled: !unit.inventory.length, fn: () => openItemMenu(unit) },
    { label: "待機", fn: () => { unit.acted = true; clearSelection(); updateBattleHud(); checkPhaseOver(); } },
    {
      label: unit.moved ? "取消移動" : "取消",
      fn: () => {
        if (unit.moved) { engine.undoMove(unit); enterMoveMode(unit); }
        else clearSelection();
      },
    },
  ];
  for (const c of cmds) {
    const b = document.createElement("button");
    b.className = "dos-item";
    b.disabled = !!c.disabled;
    b.textContent = c.label;
    b.onclick = () => { audio.playSfx(0); win.classList.add("hidden"); c.fn(); };
    win.appendChild(b);
  }
  win.classList.remove("hidden");
}

function openBattleSystemMenu() {
  const win = $("battle-cmd-win");
  win.style.top = "60px";
  win.style.right = "14px";
  win.innerHTML = `<div class="dos-win-title">戰場選單</div>`;
  const cmds = [
    { label: "結束回合", gold: true, fn: () => runEnemyPhase() },
    { label: "存入資料", fn: () => openSaveModal("save") },
    { label: "載入資料", fn: () => openSaveModal("load") },
    { label: "系統設定", fn: () => openSettingsModal() },
    { label: "返回大地圖", fn: () => { audio.playBgm(0); showScreen("world"); } },
    { label: "回到標題", fn: () => { audio.stopBgm(); showScreen("title"); } },
    { label: "取消", fn: () => {} },
  ];
  for (const c of cmds) {
    const b = document.createElement("button");
    b.className = `dos-item ${c.gold ? "gold" : ""}`;
    b.textContent = c.label;
    b.onclick = () => { audio.playSfx(0); win.classList.add("hidden"); c.fn(); };
    win.appendChild(b);
  }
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
  sub.innerHTML = `<div class="dos-win-title">法術（MP ${unit.mp}/${unit.mpMax}）</div>`;
  for (const sp of unit.spells) {
    const info = engine.getSpellLevelInfo(sp.spell_id, sp.level);
    if (!info) continue;
    const btn = document.createElement("button");
    btn.className = "dos-item";
    btn.disabled = unit.mp < info.info.mp_cost;
    btn.innerHTML = `${iconSpan(26 + sp.spell_id)}<span>${sp.spell_name} Lv${sp.level} (MP${info.info.mp_cost})</span>`;
    btn.onclick = () => {
      sub.classList.add("hidden");
      actionState = "spell";
      activeSpell = { spellId: sp.spell_id, level: sp.level, info: info.info, name: sp.spell_name };
      renderer.moveTiles.clear();
      renderer.attackTiles.clear();
      renderer.spellTiles = new Set(engine.computeSpellTiles(unit, sp.spell_id, sp.level).map((t) => `${t.x},${t.y}`));
      audio.playSfx(0);
    };
    sub.appendChild(btn);
  }
  sub.classList.remove("hidden");
}

function openItemMenu(unit) {
  const sub = $("battle-sub-win");
  sub.innerHTML = `<div class="dos-win-title">道具與裝備</div>`;
  unit.inventory.forEach((it, idx) => {
    const isConsumable = (it.item_id >= 36 && it.item_id <= 51) || [63, 64, 65, 66, 67, 70].includes(it.item_id);
    const canEquip = engine.canEquipWeapon(unit.charId, it.item_id);
    const btn = document.createElement("button");
    btn.className = "dos-item";
    const ic = it.item_id >= 1 && it.item_id <= 51 ? iconSpan(52 + it.item_id) : "";
    btn.innerHTML = `${ic}<span>${isConsumable ? "[用]" : it.equipped ? "★" : "[裝]"} ${it.item_name}</span>`;
    btn.disabled = !isConsumable && (!canEquip || it.equipped);
    btn.onclick = () => {
      sub.classList.add("hidden");
      if (isConsumable) {
        const msg = engine.useConsumable(unit, idx);
        audio.playSfx(4);
        renderer.addFloatText(unit.x, unit.y, msg, "#86efac");
        clearSelection();
        updateBattleHud();
        checkPhaseOver();
      } else if (engine.equipWeaponInBattle(unit, idx)) {
        audio.playSfx(0);
        renderer.addFloatText(unit.x, unit.y, `裝備 ${it.item_name}`, "#ffe878");
        showUnitStatus(unit);
        openUnitCommandMenu(unit);
      }
    };
    sub.appendChild(btn);
  });
  sub.classList.remove("hidden");
}

async function handleTileConfirm(tx, ty) {
  if (engine.phase !== "player" || actionState === "enemy_turn" || renderer.walkingAnim) return;
  if (tx < 0 || ty < 0 || tx >= engine.map.width || ty >= engine.map.height) return;

  const clickedUnit = engine.getUnitAt(tx, ty);
  const key = `${tx},${ty}`;

  if (actionState === "attack" && renderer.selectedUnit) {
    if (renderer.attackTiles.has(key) && clickedUnit) {
      await executeAttackSequence(renderer.selectedUnit, clickedUnit);
      return;
    }
    openUnitCommandMenu(renderer.selectedUnit);
    return;
  }

  if (actionState === "spell" && renderer.selectedUnit && activeSpell) {
    if (renderer.spellTiles.has(key)) {
      const caster = renderer.selectedUnit;
      const bgId = engine.getBattleBgId(tx, ty);
      const events = engine.resolveSpell(caster, activeSpell.spellId, activeSpell.level, tx, ty);
      await playMagicCutscene(caster, bgId, activeSpell.spellId, activeSpell.name, events, activeSpell.level);
      for (const ev of events) {
        if (ev.type === "heal") renderer.addFloatText(ev.target.x, ev.target.y, `+${ev.amount}`, "#4ade80");
        else if (ev.type === "magic_dmg") renderer.addFloatText(ev.target.x, ev.target.y, `-${ev.damage}`, "#f472b6");
        else if (ev.type === "buff" || ev.type === "debuff") renderer.addFloatText(ev.target.x, ev.target.y, ev.text, "#c084fc");
        else if (ev.type === "levelup") renderer.addFloatText(ev.unit.x, ev.unit.y, `LEVEL UP!`, "#ffe878");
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

async function executeAttackSequence(attacker, defender) {
  const bgId = engine.getBattleBgId(defender.x, defender.y);
  const events = engine.resolvePhysicalAttack(attacker, defender);
  await playPhysicalCutscene(attacker, defender, bgId, events);
  for (const ev of events) {
    if (ev.type === "attack" || ev.type === "counter") {
      renderer.addFloatText(ev.defender.x, ev.defender.y, ev.miss ? "MISS" : `-${ev.damage}${ev.crit ? "!" : ""}`, ev.crit ? "#ffe878" : "#f87171");
    } else if (ev.type === "drop") {
      renderer.addFloatText(ev.unit.x, ev.unit.y, `獲得 ${ev.itemName}`, "#38bdf8");
    } else if (ev.type === "levelup") {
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
  let msg = hit1
    ? `${attacker.name} 發動攻擊！${hit1.miss ? "但是落空了！" : `給予 ${defender.name} ${hit1.damage}${hit1.crit ? "（會心一擊！）" : ""} 點傷害${hit1.killed ? "，將其擊倒！" : "。"}`}`
    : "";
  if (hit2) {
    msg += `\n${defender.name} 展開反擊！${hit2.miss ? "落空了！" : `造成 ${hit2.damage} 點傷害${hit2.killed ? "，我方倒下！" : "。"}`}`;
  }
  $("cs-log").textContent = msg;
  modal.classList.remove("hidden");
  await Promise.race([
    battleAnim.playPhysical(attacker, defender, bgId, events).then(() => new Promise((r) => setTimeout(r, 240))),
    new Promise((r) => { modal.onclick = () => r(); }),
  ]);
  modal.onclick = null;
  modal.classList.add("hidden");
}

async function playMagicCutscene(caster, bgId, spellId, spellName, events, level = 1) {
  audio.playSfx(5);
  if (battleAnim.speedMultiplier === 0) return;
  const modal = $("battle-cutscene");
  $("cs-log").textContent = `${caster.name} 詠唱了法術【${spellName}】！`;
  modal.classList.remove("hidden");
  await Promise.race([
    battleAnim.playMagic(caster, null, bgId, spellId, level).then(() => new Promise((r) => setTimeout(r, 200))),
    new Promise((r) => { modal.onclick = () => r(); }),
  ]);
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
    if (isFinal) playDialogueSequence(ENDING_EPILOGUES).then(showRes);
    else showRes();
    return;
  }
  if (engine.phase === "defeat") {
    audio.playSfx(7);
    $("result-title").textContent = "全軍覆沒";
    $("result-desc").textContent = "我方部隊全滅，請重新整編再戰。";
    $("btn-next-stage").classList.add("hidden");
    $("result-modal").classList.remove("hidden");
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
      await playMagicCutscene(enemy, bgId, sp.spellId, sp.name, events, sp.level);
      for (const ev of events) {
        if (ev.type === "heal") renderer.addFloatText(ev.target.x, ev.target.y, `+${ev.amount}`, "#4ade80");
        else if (ev.type === "magic_dmg") renderer.addFloatText(ev.target.x, ev.target.y, `-${ev.damage}`, "#f472b6");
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
  actionState = "idle";
  updateBattleHud();
  flashPhaseBanner(`第 ${engine.turn} 回合 — 我方行動`);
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
  // Character Creation
  $("btn-gender-male").onclick = () => {
    engine.setHeroProfile("male", $("hero-name-input").value);
    $("btn-gender-male").classList.add("active"); $("btn-gender-male").textContent = "▶ 男勇者";
    $("btn-gender-female").classList.remove("active"); $("btn-gender-female").textContent = "　女勇者";
    $("create-spotlight-img").src = loader.resolveImageUrl("images/pcx360/pcx360_05.png").url;
    $("create-dialogue").textContent = loader.getDialogueText(4);
    audio.playSfx(0);
  };
  $("btn-gender-female").onclick = () => {
    engine.setHeroProfile("female", $("hero-name-input").value);
    $("btn-gender-female").classList.add("active"); $("btn-gender-female").textContent = "▶ 女勇者";
    $("btn-gender-male").classList.remove("active"); $("btn-gender-male").textContent = "　男勇者";
    $("create-spotlight-img").src = loader.resolveImageUrl("images/pcx360/pcx360_04.png").url;
    $("create-dialogue").textContent = loader.getDialogueText(5);
    audio.playSfx(0);
  };
  $("btn-gender-ok").onclick = () => {
    audio.playSfx(0);
    $("create-gender-win").classList.add("hidden");
    $("create-name-win").classList.remove("hidden");
    $("create-dialogue").textContent = loader.getDialogueText(6);
  };
  $("btn-create-back").onclick = () => { audio.playSfx(2); showScreen("title"); };
  $("btn-name-clear").onclick = () => { $("hero-name-input").value = ""; audio.playSfx(2); };
  $("btn-name-ok").onclick = () => {
    engine.setHeroProfile(engine.heroGender, $("hero-name-input").value);
    audio.playSfx(0);
    showStoryIntro();
  };

  // Story
  $("story-box").onclick = () => advanceStory();

  // World
  $("btn-w-town").onclick = () => { audio.playSfx(0); openWorldTown(); };
  $("btn-w-party").onclick = () => { audio.playSfx(0); openWorldParty(); };
  $("btn-w-deploy").onclick = () => { audio.playSfx(0); openWorldDeploy(engine.stageId); };
  $("btn-w-save").onclick = () => { audio.playSfx(0); openSaveModal("save"); };
  $("btn-w-load").onclick = () => { audio.playSfx(0); openSaveModal("load"); };
  $("btn-w-title").onclick = () => { audio.stopBgm(); showScreen("title"); };

  const wCanvas = $("world-canvas");
  wCanvas.addEventListener("mousemove", (e) => {
    const r = wCanvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 64;
    const my = ((e.clientY - r.top) / r.height) * 64;
    const near = worldLocations.find((l) => Math.hypot(l.x - mx, l.y - my) < 3.5);
    if (near) $("world-loc-name").textContent = near.name;
  });
  wCanvas.addEventListener("click", (e) => {
    const r = wCanvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 64;
    const my = ((e.clientY - r.top) / r.height) * 64;
    const idx = worldLocations.findIndex((l) => Math.hypot(l.x - mx, l.y - my) < 3.5);
    if (idx >= 0) {
      audio.playSfx(0);
      if (worldLocations[idx].name.includes("城") || worldLocations[idx].name.includes("村") || worldLocations[idx].name.includes("鎮")) {
        openWorldTown();
      } else {
        openWorldDeploy(Math.min(30, idx));
      }
    }
  });

  // Music Room
  $("btn-music-stop").onclick = () => { audio.stopBgm(); if (musicBandTimer) { clearInterval(musicBandTimer); musicBandTimer = null; } };
  $("btn-music-sfx").onclick = () => audio.playSfx(Math.floor(Math.random() * 12));
  $("btn-music-back").onclick = () => { audio.stopBgm(); showScreen("title"); };

  // Shared modal close & Result buttons
  $("btn-sys-close").onclick = () => { audio.playSfx(2); $("system-modal").classList.add("hidden"); };
  $("btn-result-world").onclick = () => { $("result-modal").classList.add("hidden"); audio.playBgm(0); showScreen("world"); };
  $("btn-retry-stage").onclick = () => { $("result-modal").classList.add("hidden"); startStage(engine.stageId); };
  $("btn-next-stage").onclick = () => { $("result-modal").classList.add("hidden"); startStage(engine.stageId + 1); };

  // Battle Canvas Mouse
  const bCanvas = $("battle-canvas");
  bCanvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (mode !== "battle" || actionState === "enemy_turn") return;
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

  window.addEventListener("mousemove", (e) => {
    if (mode !== "battle") return;
    if (isDragging) {
      const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
      renderer.panBy(dx, dy);
      lastMouse = { x: e.clientX, y: e.clientY };
    }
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

  window.addEventListener("mouseup", (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved && e.target === bCanvas) {
      const rect = bCanvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (bCanvas.width / rect.width);
      const sy = (e.clientY - rect.top) * (bCanvas.height / rect.height);
      if (sx >= 8 && sx <= 120 && sy >= 8 && sy <= 120) {
        renderer.centerOnTile(Math.max(0, Math.min(35, Math.floor((sx - 10) / 3))), Math.max(0, Math.min(35, Math.floor((sy - 10) / 3))));
        return;
      }
      const t = renderer.screenToTile(e.clientX, e.clientY);
      handleTileConfirm(t.x, t.y);
    }
  });

  // Helper: authentic DOS keyboard navigation for any visible .dos-item menu container
  function handleDosMenuKey(containerId, e, onEsc = null) {
    const box = $(containerId);
    if (!box || box.classList.contains("hidden")) return false;
    const btns = Array.from(box.querySelectorAll("button.dos-item:not(:disabled)"));
    if (!btns.length) return false;
    let cur = btns.findIndex((b) => b.classList.contains("active"));
    if (cur < 0) cur = 0;

    if (e.key === "ArrowDown" || e.key === "s") {
      e.preventDefault();
      btns.forEach((b) => b.classList.remove("active"));
      const next = (cur + 1) % btns.length;
      btns[next].classList.add("active");
      btns[next].scrollIntoView({ block: "nearest" });
      audio.playSfx(0);
      return true;
    }
    if (e.key === "ArrowUp" || e.key === "w") {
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
      if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        do { titleCursor = (titleCursor + 1) % items.length; } while (items[titleCursor].disabled);
        audio.playSfx(0); renderTitleMenu();
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        do { titleCursor = (titleCursor - 1 + items.length) % items.length; } while (items[titleCursor].disabled);
        audio.playSfx(0); renderTitleMenu();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!items[titleCursor].disabled) items[titleCursor].action();
      }
      return;
    }
    // 3. Story Opening
    if (mode === "story") {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); advanceStory(); }
      else if (e.key === "Escape") { e.preventDefault(); startStage(0); }
      return;
    }
    // 4. World Map
    if (mode === "world") {
      if (!$("world-sub-win").classList.contains("hidden")) {
        if (e.key === "Escape") { $("world-sub-win").classList.add("hidden"); audio.playSfx(2); }
        return;
      }
      if (handleDosMenuKey("world-cmd-win", e)) return;
      return;
    }
    // 5. Music Room
    if (mode === "music") {
      if (handleDosMenuKey("music-bgm-list", e, () => { audio.stopBgm(); showScreen("title"); })) return;
      if (e.key === "Escape") { audio.stopBgm(); showScreen("title"); }
      return;
    }
    // 6. Tactical Battle
    if (mode === "battle" && actionState !== "enemy_turn" && $("dialogue-modal").classList.contains("hidden")) {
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
