/**
 * DFORCE Web Remake - Full Game Controller (100% Original Parity Edition)
 * Features:
 *  - Title Screen (Style C HD), Gender/Naming (NAME.TAB Bopomofo + TALK.BLK)
 *  - Story Intro (Style C HD), World Map (BIGMAP 44 locations), Town/Shop/Inn/Roster/Deployment
 *  - Tactical SRPG Battle (51 stages, 31 maps, ACK/MAGIC real frame animations, undo move, drops, spell learning)
 *  - Music & SFX Appreciation Room (27 MIDI + 108 WAV)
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

let mode = "title"; // "title" | "create" | "story" | "world" | "music" | "battle"
let actionState = "idle";
let activeMoveData = null;
let activeSpell = null;
let isDragging = false;
let dragMoved = false;
let lastMouse = { x: 0, y: 0 };
let storyIdx = 0;
let worldLocations = [];
let musicBandTimer = null;
let musicBandFrame = 0;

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
  setTimeout(() => el.classList.add("hidden"), 380);
}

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

// Authentic TALK.BLK pre-battle dialogue ranges per stage
const STAGE_DIALOGUES = {
  0: [81, 82, 83, 84, 86, 88, 89, 90, 91, 92],                      // 戰士們的初陣
  1: [95, 96, 97, 99, 100, 101, 104, 105],                          // 古代神殿之戰
  3: [292, 293, 295],                                               // 馬蘭村的陷阱
  5: [399, 424, 425],                                               // 地下岩洞救援行動（丹托）
  6: [325, 326, 332],                                               // 巴魯薩城戰役
  7: [509, 518],                                                    // 大聖堂的危機
  10: [611, 612, 615],                                              // 血戰斷魂橋
  12: [728, 732],                                                   // 強襲魔軍要塞
  18: [846, 847, 849, 850],                                         // 神秘的龍穴
  21: [1032, 1038, 1040],                                           // 前往古代之塔
  29: [1155, 1156, 1157],                                           // 復活的大魔王洛馬決戰
  30: [1426, 1159, 1160, 1161, 1162, 1163, 1164, 1165, 1166, 1167, 1168], // 精訊工作室反修改彩蛋！
};

// Authentic TALK.BLK character epilogues after defeating Final Boss (Stage 29)
const ENDING_EPILOGUES = [1158, 1231, 1232, 1206, 1226, 1235];

async function boot() {
  const loadingText = $("loading-text");
  try {
    await loader.init((msg) => {
      loadingText.textContent = msg;
    });
    engine = new TacticsEngine(loader);
    renderer = new MapRenderer($("battle-canvas"), loader, engine);
    battleAnim = new BattleAnimator($("cutscene-canvas"), loader);

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Title screen art
    $("title-bg-img").src = loader.resolveImageUrl("images/pcx360/pcx360_00.png").url;
    $("btn-continue").disabled = !engine.hasSave();

    // Populate stage selector (all 31 official campaign & bonus stages 0..30)
    const stageSel = $("stage-select");
    loader.specs.stages.stages.slice(0, 31).forEach((st) => {
      const opt = document.createElement("option");
      opt.value = st.stage_id;
      opt.textContent = `第 ${st.stage_id + 1} 關：${st.title || "戰場 " + (st.stage_id + 1)}`;
      stageSel.appendChild(opt);
    });

    // Populate BGM selector (all 27 tracks)
    const bgmSel = $("bgm-select");
    const bgmTitles = new Map(
      loader.specs.sysStrings.categories.bgm_titles.map((b) => [b.track_index, cleanText(b.text)])
    );
    for (let i = 0; i < 27; i++) {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = `BGM ${String(i).padStart(2, "0")} - ${bgmTitles.get(i) || "Track " + i}`;
      bgmSel.appendChild(opt);
    }

    initCreateScreen();
    initWorldLocations();
    initMusicRoom(bgmTitles);
    bindEvents();

    $("loading-screen").classList.add("hidden");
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
    loadingText.textContent = `載入失敗：${err.message}`;
    console.error(err);
  }
}

function resizeCanvas() {
  const canvas = $("battle-canvas");
  const wrap = $("canvas-wrap");
  if (!canvas || !wrap) return;
  canvas.width = Math.max(480, wrap.clientWidth);
  canvas.height = Math.max(320, wrap.clientHeight);
}

function showScreen(next) {
  if (mode !== next) triggerIrisWipe();
  mode = next;
  ["title", "create", "story", "world", "music", "battle"].forEach((s) => {
    $(`${s}-screen`).classList.toggle("hidden", s !== next);
  });
  if (next !== "music" && musicBandTimer) {
    clearInterval(musicBandTimer);
    musicBandTimer = null;
  }
  if (next === "battle") resizeCanvas();
  if (next === "world") {
    drawWorldMap();
    updateWorldHud();
  }
}

/* --------------------------------------------------------------------------
 * Character Creation (Gender + NAME.TAB Bopomofo Picker + TALK.BLK)
 * ------------------------------------------------------------------------ */
function initCreateScreen() {
  $("create-spotlight-img").src = loader.resolveImageUrl("images/pcx360/pcx360_05.png").url;
  $("create-guide-face").src = loader.resolveImageUrl(loader.getPortraitRelPath(91)).url;
  const maleRes = loader.resolveImageUrl(loader.getPortraitRelPath(1));
  const femaleRes = loader.resolveImageUrl(loader.getPortraitRelPath(2));
  $("male-preview").src = maleRes.url;
  $("male-preview").className = maleRes.isHD ? "portrait-img hd" : "portrait-img pixel-top";
  $("female-preview").src = femaleRes.url;
  $("female-preview").className = femaleRes.isHD ? "portrait-img hd" : "portrait-img pixel-top";
  $("create-dialogue").textContent = loader.getDialogueText(3);

  // Build original 43-group Bopomofo picker from NAME.TAB
  const keysBox = $("bopomofo-keys");
  const charsBox = $("bopomofo-chars");
  const groups = loader.specs.nameInput.groups || [];
  groups.forEach((g, idx) => {
    const kb = document.createElement("button");
    kb.className = "bpm-btn";
    kb.textContent = g.bopomofo_key || "?";
    kb.onclick = () => {
      keysBox.querySelectorAll(".bpm-btn").forEach((b) => b.classList.remove("active"));
      kb.classList.add("active");
      charsBox.innerHTML = "";
      for (const ch of g.characters) {
        const cb = document.createElement("button");
        cb.className = "bpm-btn";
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
 * World Map & Town Hub (BIGMAP.TAB + Shop + Inn + Roster + Deployment)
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

function updateWorldHud() {
  $("world-gold").textContent = `${engine.gold} G`;
  $("world-cleared").textContent = `已通關：${engine.clearedStages.size} / 31`;
}

async function drawWorldMap() {
  const canvas = $("world-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = "#0e223d";
  ctx.fillRect(0, 0, W, H);

  // Render authentic BIGMAP.LZS chunks tiled across the continent canvas
  const bmChunks = await Promise.all(
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => loader.loadImage(`images/bigmap/bigmap_${String(i).padStart(2, "0")}.png`))
  );
  ctx.save();
  ctx.globalAlpha = 0.55;
  bmChunks.forEach((res, i) => {
    if (!res) return;
    const col = i % 4;
    const row = Math.floor(i / 4);
    ctx.drawImage(res.img, col * (W / 4), row * (H / 2), W / 4, H / 2);
  });
  ctx.restore();

  // Subtle parchment coordinate grid from BIGMAP.TAB 64x64
  ctx.strokeStyle = "rgba(147, 197, 253, 0.08)";
  for (let gx = 0; gx < 64; gx += 4) {
    ctx.beginPath(); ctx.moveTo((gx / 64) * W, 0); ctx.lineTo((gx / 64) * W, H); ctx.stroke();
  }
  for (let gy = 0; gy < 64; gy += 4) {
    ctx.beginPath(); ctx.moveTo(0, (gy / 64) * H); ctx.lineTo(W, (gy / 64) * H); ctx.stroke();
  }

  // Draw route lines connecting sequential locations
  ctx.strokeStyle = "rgba(245, 197, 66, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  worldLocations.forEach((loc, i) => {
    const px = (loc.x / 64) * W;
    const py = (loc.y / 64) * H;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Draw location nodes with authentic BIGICON.BLK (32x32) castle/town/battle sprites
  const bigIconRes = await loader.loadImage("images/sheets/bigicon.png");
  ctx.font = "11px 'Microsoft JhengHei', sans-serif";
  worldLocations.forEach((loc, idx) => {
    const px = (loc.x / 64) * W;
    const py = (loc.y / 64) * H;
    const cleared = engine.clearedStages.has(idx);
    if (bigIconRes) {
      const iconId = loc.name.includes("城") ? 0 : loc.name.includes("神殿") ? 2 : loc.name.includes("村") || loc.name.includes("鎮") ? 1 : 3;
      ctx.drawImage(bigIconRes.img, (iconId % 10) * 32, Math.floor(iconId / 10) * 32, 32, 32, px - 10, py - 10, 20, 20);
    }
    ctx.fillStyle = cleared ? "#4ade80" : idx === engine.stageId ? "#facc15" : "#f87171";
    ctx.beginPath();
    ctx.arc(px, py, idx === engine.stageId ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (idx % 3 === 0 || idx === engine.stageId) {
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(loc.name, px + 9, py + 4);
    }
  });
}

function renderTownPanel() {
  const panel = $("hub-panel");
  const townBg = loader.resolveImageUrl(loader.getTownBgRelPath(1)).url;
  const shopItems = loader.specs.rules.items.filter((it) => it.buy_price > 0 && it.item_id <= 51);
  panel.innerHTML = `
    <img src="${townBg}" class="town-banner" alt="城鎮" />
    <div class="sub-title">聖克魯茲城 — 旅店與武器道具店</div>
    <div class="hub-card" style="display:flex;justify-content:space-between;align-items:center;">
      <span>旅店休息（全體 HP/MP 全滿）</span>
      <button id="btn-inn-rest" class="cmd-btn">免費休息</button>
    </div>
    <div class="hub-card" style="display:flex;justify-content:space-between;align-items:center;">
      <span>教會祈禱（復活與狀態淨化）</span>
      <button id="btn-church-bless" class="cmd-btn">進入教會</button>
    </div>
    <div style="display:flex;gap:6px;">
      <button id="btn-shop-buy" class="cmd-btn" style="flex:1;">購買裝備／道具</button>
      <button id="btn-shop-sell" class="cmd-btn" style="flex:1;">賣出夥伴物品</button>
    </div>
    <div id="shop-desc" class="hub-card" style="color:#fde68a;min-height:46px;">點擊下方商品檢視原版店主介紹</div>
    <div id="shop-list" class="scroll-list" style="max-height:245px;"></div>
  `;
  $("btn-inn-rest").onclick = () => {
    engine.restAtInn();
    audio.playSfx(4);
    $("shop-desc").textContent = "✓ 全體夥伴的 HP 與 MP 已完全恢復！";
  };
  $("btn-church-bless").onclick = () => {
    engine.restAtInn();
    audio.playSfx(6);
    $("shop-desc").textContent = loader.getDialogueText(1169, engine.heroName) || "願天神守護各位勇者！";
  };
  const renderBuy = () => {
    const list = $("shop-list");
    list.innerHTML = "";
    for (const it of shopItems) {
      const row = document.createElement("div");
      row.className = "hub-card";
      row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:6px;cursor:pointer;";
      row.innerHTML = `<span style="display:flex;align-items:center;gap:6px;">${iconSpan(52 + it.item_id)}<b>${it.name}</b> <small style="color:#94a3b8;">${it.atk_bonus ? "攻+" + it.atk_bonus : ""} ${it.attack_range > 1 ? "射程" + it.attack_range : ""}</small></span>
        <span><b style="color:#fde047;">${it.buy_price}G</b> <button class="cmd-btn" style="padding:2px 8px;">買</button></span>`;
      row.onclick = () => {
        $("shop-desc").textContent = `${it.name}：${loader.getItemDescription(it.item_id, engine.heroName)}`;
      };
      row.querySelector("button").onclick = (e) => {
        e.stopPropagation();
        const res = engine.buyItem(it.item_id, engine.getHeroCharId());
        $("shop-desc").textContent = res.msg;
        updateWorldHud();
        audio.playSfx(res.ok ? 0 : 2);
      };
      list.appendChild(row);
    }
  };
  const renderSell = () => {
    const list = $("shop-list");
    list.innerHTML = "";
    for (const cid of engine.rosterIds) {
      const st = engine.getOrInitAllyState(cid);
      st.inventory.forEach((it, idx) => {
        const meta = loader.itemById.get(it.item_id);
        const sellP = meta ? meta.sell_price : 5;
        const row = document.createElement("div");
        row.className = "hub-card";
        row.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:6px;";
        row.innerHTML = `<span><b>${st.name}</b>：${it.item_name}</span><span><b style="color:#86efac;">+${sellP}G</b> <button class="cmd-btn" style="padding:2px 8px;">賣</button></span>`;
        row.querySelector("button").onclick = () => {
          const res = engine.sellItemFromAlly(cid, idx);
          $("shop-desc").textContent = res.msg;
          updateWorldHud();
          audio.playSfx(0);
          renderSell();
        };
        list.appendChild(row);
      });
    }
  };
  $("btn-shop-buy").onclick = renderBuy;
  $("btn-shop-sell").onclick = renderSell;
  renderBuy();
}

function renderPartyPanel() {
  const panel = $("hub-panel");
  const convoyHtml = engine.convoy.length
    ? engine.convoy
        .map((id, idx) => {
          const it = loader.itemById.get(id);
          return `<button class="bpm-btn" data-cidx="${idx}" title="點擊交給主角">${it ? it.name : id}</button>`;
        })
        .join(" ")
    : "<small style='color:#94a3b8;'>倉庫為空</small>";
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <div class="sub-title" style="margin:0;">部隊整編與裝備（目前 ${engine.rosterIds.length} / 30 名夥伴）</div>
      <button id="btn-unlock-all" class="hud-btn" style="font-size:12px;">全員集結</button>
    </div>
    <div class="hub-card">
      <div style="color:#93c5fd;margin-bottom:4px;">部隊倉庫（點擊取出給 ${engine.heroName}）：</div>
      <div id="convoy-box">${convoyHtml}</div>
    </div>
  `;
  $("btn-unlock-all").onclick = () => {
    engine.unlockAllAllies();
    audio.playSfx(6);
    renderPartyPanel();
  };
  panel.querySelectorAll("#convoy-box button").forEach((b) => {
    b.onclick = () => {
      const res = engine.transferConvoyToAlly(Number(b.dataset.cidx), engine.getHeroCharId());
      audio.playSfx(res.ok ? 0 : 2);
      renderPartyPanel();
    };
  });
  for (const cid of engine.rosterIds) {
    const st = engine.getOrInitAllyState(cid);
    const card = document.createElement("div");
    card.className = "hub-card";
    const invHtml = st.inventory
      .map((it, idx) => {
        const canEq = engine.canEquipWeapon(cid, it.item_id);
        return `<button class="bpm-btn ${it.equipped ? "active" : ""}" data-cid="${cid}" data-idx="${idx}" title="${canEq ? "點擊裝備" : "消耗品／無法裝備"}">${it.equipped ? "★" : ""}${it.item_name}</button>`;
      })
      .join(" ");
    const spHtml = st.spells.map((s) => `${s.spell_name}Lv${s.level}`).join("、") || "無";
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;">
        <b style="color:#f5c542;">${st.name} (${st.className.replace(/\s+/g, "")})</b>
        <span>Lv.${st.level} HP ${st.hp}/${st.hpMax} MP ${st.mp}/${st.mpMax}</span>
      </div>
      <div style="color:#94a3b8;font-size:12px;margin:4px 0;">攻${st.atk} 防${st.def} 敏${st.agi} 移${st.move} ｜ 法術：${spHtml}</div>
      <div>${invHtml || "<small>無道具</small>"}</div>
    `;
    card.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        const ok = engine.equipItemOnAlly(Number(btn.dataset.cid), Number(btn.dataset.idx));
        audio.playSfx(ok ? 0 : 2);
        renderPartyPanel();
      };
    });
    panel.appendChild(card);
  }
}

function renderDeployPanel(targetStageId = engine.stageId) {
  const panel = $("hub-panel");
  const st = loader.specs.stages.stages[targetStageId] || loader.specs.stages.stages[0];
  const maxDeploy = engine.getMaxDeployForStage(targetStageId);
  const selected = new Set(engine.selectedDeployIds.slice(0, maxDeploy));
  selected.add(engine.getHeroCharId());

  panel.innerHTML = `
    <div class="sub-title">出征戰場配置（SYS.TAB 原版出陣規則）</div>
    <div class="hub-card">
      <label>選擇關卡：</label>
      <select id="deploy-stage-sel" class="hud-select" style="width:100%;margin-top:4px;"></select>
      <div id="deploy-count" style="margin-top:8px;color:#93c5fd;"></div>
    </div>
    <div id="deploy-roster" class="scroll-list" style="max-height:260px;"></div>
    <button id="btn-launch-battle" class="hero-btn primary">⚔️ 確認出征！</button>
  `;
  const sel = $("deploy-stage-sel");
  loader.specs.stages.stages.slice(0, 31).forEach((s) => {
    const o = document.createElement("option");
    o.value = s.stage_id;
    o.textContent = `第 ${s.stage_id + 1} 關：${s.title || "戰場 " + (s.stage_id + 1)} (敵軍 ${s.unit_count})`;
    if (s.stage_id === targetStageId) o.selected = true;
    sel.appendChild(o);
  });
  sel.onchange = () => renderDeployPanel(Number(sel.value));

  const updateCount = () => {
    $("deploy-count").textContent = `已經派出人數：${selected.size} ／ 尚可派出人數：${Math.max(0, maxDeploy - selected.size)}（上限 ${maxDeploy}）`;
  };
  updateCount();

  const rBox = $("deploy-roster");
  for (const cid of engine.rosterIds) {
    const ally = engine.getOrInitAllyState(cid);
    const isHero = cid === engine.getHeroCharId();
    const row = document.createElement("label");
    row.className = "hub-card";
    row.style.cssText = "display:flex;justify-content:space-between;align-items:center;cursor:pointer;";
    row.innerHTML = `<span><input type="checkbox" ${selected.has(cid) ? "checked" : ""} ${isHero ? "disabled" : ""} /> <b>${ally.name}</b> (${ally.className.replace(/\s+/g, "")})</span><span>Lv.${ally.level}</span>`;
    row.querySelector("input").onchange = (e) => {
      if (e.target.checked) {
        if (selected.size >= maxDeploy) { e.target.checked = false; return; }
        selected.add(cid);
      } else {
        selected.delete(cid);
      }
      updateCount();
    };
    rBox.appendChild(row);
  }

  $("btn-launch-battle").onclick = () => {
    engine.selectedDeployIds = Array.from(selected);
    startStage(Number(sel.value));
  };
}

/* --------------------------------------------------------------------------
 * Music & SFX Room
 * ------------------------------------------------------------------------ */
function initMusicRoom(bgmTitles) {
  const f0 = loader.resolveImageUrl("images/pcx360/pcx360_02.png").url;
  const f1 = loader.resolveImageUrl("images/pcx360/pcx360_03.png").url;
  $("music-banner-img").src = f0;
  $("music-guide-text").textContent = loader.getDialogueText(9);
  const startBandAnim = () => {
    if (musicBandTimer) clearInterval(musicBandTimer);
    musicBandTimer = setInterval(() => {
      musicBandFrame ^= 1;
      $("music-banner-img").src = musicBandFrame ? f1 : f0;
    }, 450);
  };
  const bgmList = $("music-bgm-list");
  for (let i = 0; i < 27; i++) {
    const btn = document.createElement("button");
    btn.className = "cmd-btn";
    btn.style.textAlign = "left";
    btn.textContent = `♪ ${String(i).padStart(2, "0")} - ${bgmTitles.get(i) || "Track " + i}`;
    btn.onclick = () => { audio.playBgm(i); startBandAnim(); };
    bgmList.appendChild(btn);
  }
  const sfxList = $("music-sfx-list");
  for (let i = 0; i < 108; i++) {
    const btn = document.createElement("button");
    btn.className = "bpm-btn";
    btn.textContent = `SFX ${String(i).padStart(3, "0")}`;
    btn.onclick = () => audio.playSfx(i);
    sfxList.appendChild(btn);
  }
}

/* --------------------------------------------------------------------------
 * Tactical Battle Flow
 * ------------------------------------------------------------------------ */
async function startStage(stageId) {
  audio.unlock();
  engine.loadStage(stageId, engine.selectedDeployIds);
  $("stage-select").value = engine.stageId;
  await renderer.loadMapAssets(engine.mapId);
  showScreen("battle");
  clearSelection();

  const hero = engine.units.find((u) => u.faction === "ally" && u.alive);
  if (hero) renderer.centerOnTile(hero.x, hero.y);

  const mapBgm = loader.specs.rules.map_bgm_mapping[engine.mapId];
  const bgmId = mapBgm ? mapBgm.bgm_track_id : 14;
  $("bgm-select").value = bgmId;
  audio.playBgm(bgmId);
  updateHud();

  // Play authentic TALK.BLK pre-battle dialogue sequence if defined for this stage
  const dlgIds = STAGE_DIALOGUES[engine.stageId];
  if (dlgIds && dlgIds.length) {
    await playDialogueSequence(dlgIds);
  }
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
      pImg.className = port.isHD ? "portrait-img hd" : "portrait-img pixel-top";
      $("dlg-speaker").textContent = loader.getSpeakerName(spkId, engine.heroName);
      $("dlg-text").textContent = loader.getDialogueText(id, engine.heroName);
      $("dlg-progress").textContent = `劇情對話 ${idx + 1} / ${ids.length}（TALK.BLK #${id}）`;
    };
    const finish = () => {
      modal.classList.add("hidden");
      resolve();
    };
    $("btn-dlg-next").onclick = () => {
      audio.playSfx(0);
      idx++;
      if (idx >= ids.length) finish();
      else renderOne();
    };
    $("btn-dlg-skip").onclick = () => { audio.playSfx(2); finish(); };
    modal.classList.remove("hidden");
    renderOne();
  });
}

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
  $("submenu-panel").classList.add("hidden");
  updateUnitPanel(null);
}

function selectUnit(unit) {
  clearSelection();
  renderer.selectedUnit = unit;
  updateUnitPanel(unit);
  if (unit.faction === "ally" && !unit.acted && engine.phase === "player") {
    audio.playSfx(0);
    if (!unit.moved) enterMoveMode(unit);
  } else if (unit.faction === "enemy") {
    audio.playSfx(0);
    renderer.dangerTiles = engine.computeEnemyDangerZone(unit);
  }
}

function enterMoveMode(unit) {
  actionState = "move";
  activeMoveData = engine.computeMoveRange(unit);
  renderer.moveTiles = new Set(activeMoveData.reachable.map((t) => `${t.x},${t.y}`));
  renderer.attackTiles.clear();
  renderer.spellTiles.clear();
  renderer.aoeTiles.clear();
  updateUnitPanel(unit);
}

function enterAttackMode(unit) {
  const targets = engine.computeAttackTargets(unit);
  if (!targets.length) {
    renderer.addFloatText(unit.x, unit.y, "射程內無敵人", "#fca5a5");
    audio.playSfx(2);
    return;
  }
  actionState = "attack";
  renderer.moveTiles.clear();
  renderer.spellTiles.clear();
  renderer.aoeTiles.clear();
  renderer.previewPath = [];
  renderer.attackTiles = new Set(targets.map((t) => `${t.x},${t.y}`));
  audio.playSfx(0);
}

function openSpellMenu(unit) {
  if (!unit.spells.length) {
    renderer.addFloatText(unit.x, unit.y, "尚未習得法術", "#c4b5fd");
    return;
  }
  const sub = $("submenu-panel");
  sub.innerHTML = `<div class="sub-title">選擇法術（MP ${unit.mp}/${unit.mpMax}）</div>`;
  for (const sp of unit.spells) {
    const info = engine.getSpellLevelInfo(sp.spell_id, sp.level);
    if (!info) continue;
    const btn = document.createElement("button");
    btn.className = "cmd-btn";
    btn.disabled = unit.mp < info.info.mp_cost || unit.silenceTurns > 0;
    btn.innerHTML = `${iconSpan(26 + sp.spell_id)} ${sp.spell_name} Lv${sp.level} (MP ${info.info.mp_cost} / 射程${info.info.cast_range})`;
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
  if (!unit.inventory.length) {
    renderer.addFloatText(unit.x, unit.y, "沒有持有物品", "#fde68a");
    return;
  }
  const sub = $("submenu-panel");
  sub.innerHTML = `<div class="sub-title">道具與裝備切換</div>`;
  unit.inventory.forEach((it, idx) => {
    const isConsumable = it.item_id >= 36 && it.item_id <= 51;
    const canEquip = engine.canEquipWeapon(unit.charId, it.item_id);
    const btn = document.createElement("button");
    btn.className = "cmd-btn";
    const ic = it.item_id >= 1 && it.item_id <= 51 ? iconSpan(52 + it.item_id) + " " : "";
    btn.innerHTML = isConsumable
      ? `${ic}[使用] ${it.item_name}`
      : `${ic}${it.equipped ? "★[裝備中]" : "[換裝]"} ${it.item_name}`;
    btn.disabled = !isConsumable && (!canEquip || it.equipped);
    btn.onclick = () => {
      sub.classList.add("hidden");
      if (isConsumable) {
        const msg = engine.useConsumable(unit, idx);
        audio.playSfx(4);
        renderer.addFloatText(unit.x, unit.y, msg, "#86efac");
        clearSelection();
        updateHud();
        checkPhaseOver();
      } else if (engine.equipWeaponInBattle(unit, idx)) {
        audio.playSfx(0);
        renderer.addFloatText(unit.x, unit.y, `裝備 ${it.item_name}`, "#fde047");
        updateUnitPanel(unit);
        updateHud();
      }
    };
    sub.appendChild(btn);
  });
  sub.classList.remove("hidden");
}

async function handleTileClick(tx, ty) {
  if (engine.phase !== "player" || actionState === "enemy_turn" || renderer.walkingAnim) return;
  if (tx < 0 || ty < 0 || tx >= engine.map.width || ty >= engine.map.height) return;

  const clickedUnit = engine.getUnitAt(tx, ty);
  const key = `${tx},${ty}`;

  if (actionState === "attack" && renderer.selectedUnit) {
    if (renderer.attackTiles.has(key) && clickedUnit) {
      await executeAttackSequence(renderer.selectedUnit, clickedUnit);
      return;
    }
    actionState = "idle";
    renderer.attackTiles.clear();
    return;
  }

  if (actionState === "spell" && renderer.selectedUnit && activeSpell) {
    if (renderer.spellTiles.has(key)) {
      const caster = renderer.selectedUnit;
      const bgId = engine.getBattleBgId(tx, ty);
      const events = engine.resolveSpell(caster, activeSpell.spellId, activeSpell.level, tx, ty);
      await playMagicCutscene(caster, bgId, activeSpell.spellId, activeSpell.name, events, activeSpell.level);
      for (const ev of events) {
        if (ev.type === "heal") renderer.addFloatText(ev.target.x, ev.target.y, `+${ev.amount} HP`, "#4ade80");
        else if (ev.type === "magic_dmg") renderer.addFloatText(ev.target.x, ev.target.y, `-${ev.damage}`, "#f472b6");
        else if (ev.type === "buff" || ev.type === "debuff") renderer.addFloatText(ev.target.x, ev.target.y, ev.text, "#c084fc");
        else if (ev.type === "levelup") renderer.addFloatText(ev.unit.x, ev.unit.y, `LEVEL UP! Lv.${ev.gains.level}`, "#fde047");
      }
      clearSelection();
      updateHud();
      checkPhaseOver();
      return;
    }
    actionState = "idle";
    renderer.spellTiles.clear();
    renderer.aoeTiles.clear();
    return;
  }

  if (actionState === "move" && renderer.selectedUnit && activeMoveData) {
    const unit = renderer.selectedUnit;
    if (renderer.moveTiles.has(key) && (tx !== unit.x || ty !== unit.y)) {
      const path = engine.reconstructPath(activeMoveData.parent, unit.x, unit.y, tx, ty);
      audio.playSfx(1);
      renderer.moveTiles.clear();
      renderer.previewPath = [];
      await renderer.animateWalk(unit, path);
      unit.moved = true;
      actionState = "idle";
      updateUnitPanel(unit);
      if (engine.computeAttackTargets(unit).length) enterAttackMode(unit);
      return;
    }
  }

  if (clickedUnit) selectUnit(clickedUnit);
  else clearSelection();
}

async function executeAttackSequence(attacker, defender) {
  const bgId = engine.getBattleBgId(defender.x, defender.y);
  const events = engine.resolvePhysicalAttack(attacker, defender);
  await playPhysicalCutscene(attacker, defender, bgId, events);

  for (const ev of events) {
    if (ev.type === "attack" || ev.type === "counter") {
      renderer.addFloatText(ev.defender.x, ev.defender.y, ev.miss ? "MISS" : `-${ev.damage}${ev.crit ? "!" : ""}`, ev.crit ? "#facc15" : "#f87171");
    } else if (ev.type === "drop") {
      renderer.addFloatText(ev.unit.x, ev.unit.y, `獲得 ${ev.itemName}`, "#38bdf8");
    } else if (ev.type === "levelup") {
      renderer.addFloatText(ev.unit.x, ev.unit.y, `LEVEL UP! Lv.${ev.gains.level}`, "#fde047");
    }
  }
  clearSelection();
  updateHud();
  checkPhaseOver();
}

async function playPhysicalCutscene(attacker, defender, bgId, events) {
  audio.playSfx(3);
  if (battleAnim.speedMultiplier === 0) return;
  const modal = $("battle-cutscene");
  const hit1 = events.find((e) => e.type === "attack");
  const hit2 = events.find((e) => e.type === "counter");
  let msg = hit1
    ? `${attacker.name} 攻擊 ${defender.name}！${hit1.miss ? "落空！" : `造成 ${hit1.damage}${hit1.crit ? "（會心一擊！）" : ""} 傷害${hit1.killed ? "，擊倒！" : "！"}`}`
    : "";
  if (hit2) {
    msg += `\n${defender.name} 反擊！${hit2.miss ? "落空！" : `造成 ${hit2.damage} 傷害${hit2.killed ? "，我方倒下！" : "！"}`}`;
  }
  $("cs-log").textContent = msg;
  modal.classList.remove("hidden");
  audio.playSfx(3);
  await Promise.race([
    battleAnim.playPhysical(attacker, defender, bgId, events).then(() => new Promise((r) => setTimeout(r, 260))),
    new Promise((r) => { modal.onclick = () => r(); }),
  ]);
  modal.onclick = null;
  modal.classList.add("hidden");
}

async function playMagicCutscene(caster, bgId, spellId, spellName, events, level = 1) {
  audio.playSfx(5);
  if (battleAnim.speedMultiplier === 0) return;
  const modal = $("battle-cutscene");
  $("cs-log").textContent = `${caster.name} 施展法術【${spellName}】！`;
  modal.classList.remove("hidden");
  audio.playSfx(5);
  await Promise.race([
    battleAnim.playMagic(caster, null, bgId, spellId, level).then(() => new Promise((r) => setTimeout(r, 220))),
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
      $("result-title").textContent = isFinal ? "★ 全破結局 — 光明重臨大地 ★" : "★ 戰場勝利 ★";
      $("result-desc").textContent = isFinal
        ? `勇者 ${engine.heroName} 擊敗了復活的大魔王！聖克魯茲大陸重歸和平！（可繼續挑戰第 31 關「工作小組的出擊」）`
        : `恭喜通過「${engine.stage.title || "本關"}」！持有金幣：${engine.gold} G`;
      $("btn-next-stage").classList.toggle("hidden", engine.stageId >= 30);
      $("result-modal").classList.remove("hidden");
    };
    if (isFinal) {
      playDialogueSequence(ENDING_EPILOGUES).then(showRes);
    } else {
      showRes();
    }
    return;
  }
  if (engine.phase === "defeat") {
    audio.playSfx(7);
    $("result-title").textContent = "✖ 戰敗 ✖";
    $("result-desc").textContent = "我方部隊全滅，請返回整補或重新挑戰本關。";
    $("btn-next-stage").classList.add("hidden");
    $("result-modal").classList.remove("hidden");
    return;
  }
  if (engine.phase === "player") {
    const anyReady = engine.units.some((u) => u.faction === "ally" && u.alive && !u.acted);
    if (!anyReady) runEnemyPhase();
  }
}

async function runEnemyPhase() {
  clearSelection();
  actionState = "enemy_turn";
  engine.endPlayerPhase();
  updateHud();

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
        if (ev.type === "heal") renderer.addFloatText(ev.target.x, ev.target.y, `+${ev.amount} HP`, "#4ade80");
        else if (ev.type === "magic_dmg") renderer.addFloatText(ev.target.x, ev.target.y, `-${ev.damage}`, "#f472b6");
      }
      updateHud();
      if (engine.phase === "victory" || engine.phase === "defeat") { checkPhaseOver(); return; }
    } else if (plan.action === "attack" && plan.target && plan.target.alive) {
      const bgId = engine.getBattleBgId(plan.target.x, plan.target.y);
      const events = engine.resolvePhysicalAttack(enemy, plan.target);
      await playPhysicalCutscene(enemy, plan.target, bgId, events);
      for (const ev of events) {
        if (ev.type === "attack" || ev.type === "counter") {
          renderer.addFloatText(ev.defender.x, ev.defender.y, `-${ev.damage}`, "#f87171");
        }
      }
      updateHud();
      if (engine.phase === "victory" || engine.phase === "defeat") { checkPhaseOver(); return; }
    }
    enemy.acted = true;
    await new Promise((r) => setTimeout(r, 100));
  }

  engine.startPlayerPhase();
  actionState = "idle";
  updateHud();
  const hero = engine.units.find((u) => u.faction === "ally" && u.alive);
  if (hero) renderer.centerOnTile(hero.x, hero.y);
}

function updateHud() {
  if (!engine || !engine.stage) return;
  const allies = engine.units.filter((u) => u.faction === "ally" && u.alive).length;
  const enemies = engine.units.filter((u) => u.faction === "enemy" && u.alive).length;
  $("hud-turn").textContent = `回合 ${engine.turn}`;
  $("hud-phase").textContent = engine.phase === "player" ? "我方回合" : engine.phase === "enemy" ? "敵方行動中..." : engine.phase === "victory" ? "勝利" : "戰敗";
  $("hud-phase").className = `phase-badge ${engine.phase}`;
  $("hud-counts").textContent = `我方 ${allies} ｜ 敵軍 ${enemies} ｜ ${engine.gold} G`;
  $("combat-log").innerHTML = engine.combatLog.slice(0, 4).map((l) => `<div>${l}</div>`).join("");
}

function updateUnitPanel(unit) {
  const empty = $("unit-empty"), info = $("unit-info");
  if (!unit) { empty.classList.remove("hidden"); info.classList.add("hidden"); return; }
  empty.classList.add("hidden"); info.classList.remove("hidden");

  const port = loader.resolveImageUrl(loader.getPortraitRelPath(unit.charId));
  const fbg = loader.resolveImageUrl(loader.getFaceBgRelPath(unit.charId));
  const pImg = $("unit-portrait");
  pImg.parentElement.style.backgroundImage = `url("${fbg.url}")`;
  pImg.parentElement.style.backgroundSize = "cover";
  pImg.src = port.url;
  pImg.className = port.isHD ? "portrait-img hd" : "portrait-img pixel-top";

  const statusTags = [
    unit.sleepTurns > 0 ? "沉睡" : "",
    unit.silenceTurns > 0 ? "封魔" : "",
    unit.blindTurns > 0 ? "致盲" : "",
    unit.atkBuff > 0 ? `攻+${unit.atkBuff}` : "",
    unit.defBuff > 0 ? `防+${unit.defBuff}` : "",
  ].filter(Boolean).join(" ");

  $("unit-name").textContent = `${unit.name} (${unit.className.replace(/\s+/g, "")})${statusTags ? " [" + statusTags + "]" : ""}`;
  $("unit-lv").textContent = `Lv.${unit.level}  EXP ${unit.exp}/100`;
  $("unit-hp").textContent = `HP ${unit.hp}/${unit.hpMax}`;
  $("unit-hp-bar").style.width = `${Math.round((unit.hp / Math.max(1, unit.hpMax)) * 100)}%`;
  $("unit-mp").textContent = `MP ${unit.mp}/${unit.mpMax}`;
  $("unit-mp-bar").style.width = `${unit.mpMax ? Math.round((unit.mp / unit.mpMax) * 100) : 0}%`;

  const w = engine.getEquippedWeapon(unit);
  const tDef = engine.getTerrainDefBonus(unit.x, unit.y, unit.moveType);
  $("unit-stats").textContent = `攻 ${unit.atk}${w ? "+" + w.atk_bonus : ""} ｜ 防 ${unit.def} (地形+${tDef}%) ｜ 敏 ${unit.agi} ｜ 移 ${unit.move} ｜ 武器：${w ? w.name : "無"}`;

  const canAct = unit.faction === "ally" && !unit.acted && engine.phase === "player";
  $("btn-act-move").disabled = !canAct || unit.moved;
  $("btn-act-undo").disabled = !canAct || !unit.moved;
  $("btn-act-attack").disabled = !canAct;
  $("btn-act-spell").disabled = !canAct || !unit.spells.length || unit.silenceTurns > 0;
  $("btn-act-item").disabled = !canAct;
  $("btn-act-wait").disabled = !canAct;
}

function openSaveModal(saveMode) {
  const modal = $("save-modal");
  $("save-modal-title").textContent = saveMode === "save" ? "存入資料（選擇存檔槽）" : "載入資料（選擇存檔槽）";
  const list = $("save-slots-list");
  list.innerHTML = "";
  for (const s of engine.listSaveSlots(6)) {
    const row = document.createElement("button");
    row.className = "cmd-btn";
    row.style.cssText = "text-align:left;padding:8px 12px;display:flex;justify-content:space-between;";
    row.disabled = saveMode === "load" && s.empty;
    row.innerHTML = s.empty
      ? `<span>槽位 ${s.slot + 1}：— 空白存檔 —</span><span></span>`
      : `<span>槽位 ${s.slot + 1}：<b>${s.heroName}</b> ｜ ${s.stageTitle} (${s.gold}G)</span><small style="color:#94a3b8;">${s.savedAt}</small>`;
    row.onclick = () => {
      if (saveMode === "save") {
        engine.saveToLocalStorage(s.slot);
        $("btn-continue").disabled = false;
        engine.addLog(`✓ 進度已存入槽位 ${s.slot + 1}！`);
        updateHud();
        audio.playSfx(0);
        modal.classList.add("hidden");
      } else if (engine.loadFromLocalStorage(s.slot)) {
        audio.playSfx(0);
        modal.classList.add("hidden");
        startStage(engine.stageId);
      }
    };
    list.appendChild(row);
  }
  modal.classList.remove("hidden");
}

function bindEvents() {
  // Title
  $("btn-new-game").onclick = () => { audio.unlock(); showScreen("create"); };
  $("btn-continue").onclick = () => openSaveModal("load");
  $("btn-save-close").onclick = () => $("save-modal").classList.add("hidden");
  $("btn-world-direct").onclick = () => { audio.unlock(); showScreen("world"); renderTownPanel(); };
  $("btn-music-room").onclick = () => { audio.unlock(); showScreen("music"); };

  // Character creation
  $("btn-gender-male").onclick = () => {
    engine.setHeroProfile("male", $("hero-name-input").value);
    $("btn-gender-male").classList.add("active");
    $("btn-gender-female").classList.remove("active");
    $("create-spotlight-img").src = loader.resolveImageUrl("images/pcx360/pcx360_05.png").url;
    $("create-dialogue").textContent = loader.getDialogueText(4);
    audio.playSfx(0);
  };
  $("btn-gender-female").onclick = () => {
    engine.setHeroProfile("female", $("hero-name-input").value);
    $("btn-gender-female").classList.add("active");
    $("btn-gender-male").classList.remove("active");
    $("create-spotlight-img").src = loader.resolveImageUrl("images/pcx360/pcx360_04.png").url;
    $("create-dialogue").textContent = loader.getDialogueText(5);
    audio.playSfx(0);
  };
  $("btn-toggle-bopomofo").onclick = () => $("bopomofo-picker").classList.toggle("hidden");
  $("btn-create-back").onclick = () => showScreen("title");
  $("btn-create-confirm").onclick = () => {
    engine.setHeroProfile(engine.heroGender, $("hero-name-input").value);
    showStoryIntro();
  };

  // Story
  $("btn-story-next").onclick = () => {
    storyIdx++;
    if (storyIdx >= STORY_SLIDES.length) { showScreen("world"); renderDeployPanel(0); }
    else renderStorySlide();
  };
  $("btn-story-skip").onclick = () => { showScreen("world"); renderDeployPanel(0); };

  // World Hub
  $("btn-hub-town").onclick = () => renderTownPanel();
  $("btn-hub-party").onclick = () => renderPartyPanel();
  $("btn-hub-deploy").onclick = () => renderDeployPanel(engine.stageId);
  $("btn-hub-save").onclick = () => openSaveModal("save");
  $("btn-hub-title").onclick = () => { audio.stopBgm(); showScreen("title"); };

  const wCanvas = $("world-canvas");
  wCanvas.addEventListener("mousemove", (e) => {
    const r = wCanvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 64;
    const my = ((e.clientY - r.top) / r.height) * 64;
    const near = worldLocations.find((l) => Math.hypot(l.x - mx, l.y - my) < 3.5);
    $("world-hover-loc").textContent = near ? `據點：${near.name}（點擊出征或進入）` : "點擊地圖上的據點或戰場";
  });
  wCanvas.addEventListener("click", (e) => {
    const r = wCanvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * 64;
    const my = ((e.clientY - r.top) / r.height) * 64;
    const nearIdx = worldLocations.findIndex((l) => Math.hypot(l.x - mx, l.y - my) < 3.5);
    if (nearIdx >= 0) {
      audio.playSfx(0);
      if (worldLocations[nearIdx].name.includes("城") || worldLocations[nearIdx].name.includes("村") || worldLocations[nearIdx].name.includes("鎮")) {
        renderTownPanel();
      } else {
        renderDeployPanel(Math.min(loader.specs.stages.stages.length - 1, nearIdx));
      }
    }
  });

  // Music Room
  $("btn-music-stop").onclick = () => {
    audio.stopBgm();
    if (musicBandTimer) { clearInterval(musicBandTimer); musicBandTimer = null; }
  };
  $("btn-music-back").onclick = () => { audio.stopBgm(); showScreen("title"); };

  // Battle HUD
  $("stage-select").onchange = (e) => startStage(Number(e.target.value));
  $("bgm-select").onchange = (e) => audio.playBgm(Number(e.target.value));
  const speedModes = [
    { mult: 1.0, label: "⚡ 動畫:標準" },
    { mult: 0.4, label: "⚡ 動畫:快速" },
    { mult: 0.0, label: "⚡ 動畫:關閉" },
  ];
  let speedIdx = 0;
  $("btn-anim-speed").onclick = () => {
    speedIdx = (speedIdx + 1) % speedModes.length;
    battleAnim.speedMultiplier = speedModes[speedIdx].mult;
    $("btn-anim-speed").textContent = speedModes[speedIdx].label;
    audio.playSfx(0);
  };
  $("btn-bgm").onclick = () => { $("btn-bgm").textContent = audio.toggleBgm() ? "🎵 BGM" : "🔇 BGM"; };
  $("btn-sfx").onclick = () => { $("btn-sfx").textContent = audio.toggleSfx() ? "🔊 音效" : "🔇 音效"; };
  $("btn-save").onclick = () => openSaveModal("save");
  $("btn-end-turn").onclick = () => { if (engine.phase === "player") runEnemyPhase(); };
  $("btn-battle-world").onclick = () => { audio.playBgm(0); showScreen("world"); renderTownPanel(); };

  // Battle Actions
  $("btn-act-move").onclick = () => renderer.selectedUnit && enterMoveMode(renderer.selectedUnit);
  $("btn-act-undo").onclick = () => {
    if (renderer.selectedUnit && engine.undoMove(renderer.selectedUnit)) {
      audio.playSfx(2);
      enterMoveMode(renderer.selectedUnit);
    }
  };
  $("btn-act-attack").onclick = () => renderer.selectedUnit && enterAttackMode(renderer.selectedUnit);
  $("btn-act-spell").onclick = () => renderer.selectedUnit && openSpellMenu(renderer.selectedUnit);
  $("btn-act-item").onclick = () => renderer.selectedUnit && openItemMenu(renderer.selectedUnit);
  $("btn-act-wait").onclick = () => {
    if (!renderer.selectedUnit) return;
    renderer.selectedUnit.acted = true;
    clearSelection(); updateHud(); checkPhaseOver();
  };

  // Result modal
  $("btn-result-world").onclick = () => { $("result-modal").classList.add("hidden"); showScreen("world"); renderTownPanel(); };
  $("btn-next-stage").onclick = () => { $("result-modal").classList.add("hidden"); startStage(engine.stageId + 1); };
  $("btn-retry-stage").onclick = () => { $("result-modal").classList.add("hidden"); startStage(engine.stageId); };

  // Canvas interaction
  const canvas = $("battle-canvas");
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (renderer.selectedUnit && engine.undoMove(renderer.selectedUnit)) {
      audio.playSfx(2);
      enterMoveMode(renderer.selectedUnit);
    } else {
      clearSelection();
    }
  });
  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    isDragging = true; dragMoved = false; lastMouse = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener("mousemove", (e) => {
    if (mode !== "battle") return;
    if (isDragging) {
      const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
      renderer.panBy(dx, dy);
      lastMouse = { x: e.clientX, y: e.clientY };
    }
    const t = renderer.screenToTile(e.clientX, e.clientY);
    renderer.hoverTile = t;
    if (t.x >= 0 && t.y >= 0 && t.x < engine.map.width && t.y < engine.map.height) {
      const tt = engine.getTerrainType(t.x, t.y);
      const mc = engine.getMoveCost(t.x, t.y, renderer.selectedUnit ? renderer.selectedUnit.moveType : 1);
      const df = engine.getTerrainDefBonus(t.x, t.y, renderer.selectedUnit ? renderer.selectedUnit.moveType : 1);
      $("hud-terrain").textContent = `(${t.x},${t.y}) ${TERRAIN_NAMES[tt] || "地形"} 移動:${mc >= 99 ? "不可" : mc} 防+${df}%`;
    }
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
  });
  window.addEventListener("mouseup", (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (!dragMoved && e.target === canvas) {
      // Check if user clicked inside top-left minimap (10..118, 10..118)
      const rect = canvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (sx >= 8 && sx <= 120 && sy >= 8 && sy <= 120) {
        const mtx = Math.max(0, Math.min(35, Math.floor((sx - 10) / 3)));
        const mty = Math.max(0, Math.min(35, Math.floor((sy - 10) / 3)));
        renderer.centerOnTile(mtx, mty);
        return;
      }
      const t = renderer.screenToTile(e.clientX, e.clientY);
      handleTileClick(t.x, t.y);
    }
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    renderer.scale = Math.max(1.25, Math.min(3.5, renderer.scale + (e.deltaY < 0 ? 0.25 : -0.25)));
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (mode !== "battle") return;
    if (e.key === "ArrowUp" || e.key === "w") renderer.panBy(0, 48);
    else if (e.key === "ArrowDown" || e.key === "s") renderer.panBy(0, -48);
    else if (e.key === "ArrowLeft" || e.key === "a") renderer.panBy(48, 0);
    else if (e.key === "ArrowRight" || e.key === "d") renderer.panBy(-48, 0);
    else if (e.key === "Tab") {
      e.preventDefault();
      const ready = engine.units.find((u) => u.faction === "ally" && u.alive && !u.acted && (!renderer.selectedUnit || u.uid !== renderer.selectedUnit.uid))
        || engine.units.find((u) => u.faction === "ally" && u.alive && !u.acted);
      if (ready) {
        renderer.centerOnTile(ready.x, ready.y);
        selectUnit(ready);
      }
    } else if (e.key === "Escape") {
      if (renderer.selectedUnit && engine.undoMove(renderer.selectedUnit)) enterMoveMode(renderer.selectedUnit);
      else clearSelection();
    }
  });
}

boot();
