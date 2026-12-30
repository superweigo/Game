/**
 * DFORCE Web Remake - Core SRPG Tactics, Combat, Magic, Equipment, Drops & AI Engine
 * 100% aligned with DFORCE.ORI rules.json, CHARACTE.TAB, CHR_TYPE.TAB, and TMAP.BLK.
 */

// Exact CHARACTE.TAB move_type (1..4) -> rules.json terrain table mapping:
// 1=步兵(61), 2=獵人/盜賊/輕裝(15), 3=飛行(13: 飛龍/魔鳥/蜂/死神), 4=水棲(2: 章魚王/大章怪)
const MOVE_TYPE_KEYS = [
  "1_infantry",
  "3_cavalry_or_ranger",
  "4_flying",
  "5_aquatic",
  "2_heavy_infantry",
];

export const MOVE_TYPE_NAMES = ["步兵", "遊俠", "飛行", "水棲", "重步"];

// Exact CHARACTE.TAB attack_type_or_range (1..12) -> SYS.TAB original combat skills!
export const INNATE_SKILL_NAMES = {
  1: null,
  2: "中毒攻擊",
  3: "吸取法力",
  4: "兩次攻擊",
  5: "石化攻擊",
  6: "麻痺攻擊",
  7: "催眠攻擊",
  8: "封咒攻擊",
  9: "魔神之鎚",
  10: "魔神之鎚＋",
  11: "Ｈ本攻擊",
  12: "語言攻擊",
};

// Exact DFORCE.ORI ally charId -> spell_learning_tables index (0..11)
// Verified against CHARACTE.TAB starting spells & mp_max!
const CHAR_SPELL_TABLE_MAP = {
  1: 0,  // 男勇者 (萊丁/荷伊米/拉里荷/魯拉)
  2: 0,  // 女勇者 (萊丁/荷伊米/拉里荷/魯拉)
  5: 1,  // 羅伊 (僧侶: 荷伊米/基亞里拉/皮歐拉/努卡尼)
  6: 2,  // 琪琪 (僧侶: 荷伊米/基亞里拉/拉里荷/努卡尼)
  7: 3,  // 拜倫 (魔法師: 希亞多/拜基魯特/斯卡拉/帕米拉)
  8: 4,  // 索菲亞 (魔法師: 美拉/拜基魯特/斯卡拉/帕米拉)
  9: 5,  // 艾魯 (賢者: 查奇/伯荷米/馬努沙/努卡尼)
  10: 6, // 娜塔夏 (賢者: 查奇/伯荷米/馬努沙/拉里荷)
  20: 7, // 蕾娜 (精靈: 荷伊米/基亞里拉/馬努沙/拉里荷)
  22: 8, // 涼子 (忍者: 拜基魯特/馬努沙/馬荷東/多拉哥蘭)
  23: 9, // 卡拉哈德 (魔劍士: 美拉/希亞多/皮歐拉/斯卡拉)
  24: 10,// 耐特 (史萊姆: 荷伊米/基亞里拉/帕米拉/努卡尼)
  25: 11,// 史拉米 (史萊姆: 萊丁/伯荷米/多拉哥蘭/帕爾奔得)
};

// Authentic 1995 class weapon equip permissions (by CHARACTE.TAB class & starting weapon)
const CLASS_WEAPON_CATEGORIES = {
  "勇者":   ["sword", "knife"],
  "戰士":   ["axe", "sword"],
  "矮人":   ["axe", "sword"],
  "僧侶":   ["staff"],
  "魔法師": ["staff"],
  "賢者":   ["staff"],
  "獵人":   ["bow"],
  "盜賊":   ["knife"],
  "忍者":   ["knife", "sword"],
  "傭兵":   ["sword"],
  "狂戰士": ["sword", "axe"],
  "精靈":   ["sword", "staff"],
  "魔劍士": ["sword"],
  "武鬥家": ["monster_or_special_weapon"],
  "史萊姆": ["monster_or_special_weapon"],
  "怪物":   ["monster_or_special_weapon"],
  "管理員": ["monster_or_special_weapon"],
  "機器人": ["monster_or_special_weapon"],
  "美少女": ["monster_or_special_weapon"],
  "女明星": ["monster_or_special_weapon"],
};

// Authentic SYS.TAB[40..49] terrain names
export const TERRAIN_NAMES = [
  "道路", "草地", "沙地", "森林", "山丘", "山脈", "淺灘", "海洋", "建築", "禁止",
];

// Authentic Class Promotion table (Lv.10+ at Town Church, matching all 1995 CHARACTE.TAB ally classes)
const PROMOTION_MAP = {
  "勇者": "聖勇者",
  "戰士": "狂戰士",
  "僧侶": "大祭司",
  "魔法師": "大魔導師",
  "賢者": "大賢者",
  "武鬥家": "拳聖",
  "獵人": "神射手",
  "盜賊": "暗影俠盜",
  "傭兵": "劍聖",
  "狂戰士": "破壞神",
  "精靈": "大精靈",
  "矮人": "矮人王",
  "忍者": "影武者",
  "魔劍士": "魔導劍聖",
  "史萊姆": "史萊姆王",
};

// Authentic SYS.TAB special_attacks for the 5 secret companions (Hero uses authentic spells only!)
const SPECIAL_ATTACKS = {
  26: { name: "魔神之鎚＋", mult: 1.45, range: 1, mpCost: 0, minLv: 1, status: "sleep" },
  27: { name: "語言攻擊",   mult: 1.35, range: 2, mpCost: 0, minLv: 1, status: "silence" },
  28: { name: "Ｈ本攻擊",   mult: 1.40, range: 2, mpCost: 0, minLv: 1, status: "blind" },
  29: { name: "月寶冠攻擊", mult: 1.50, range: 3, mpCost: 0, minLv: 1, status: null },
  30: { name: "愛的攻擊",   mult: 1.40, range: 2, mpCost: 0, minLv: 1, status: "def_down" },
};

// Authentic staff weapons that cast spells for 0 MP when used as items in battle!
const STAFF_SPELL_MAP = {
  3: { spellId: 1, level: 1, name: "美拉" },   // 魔導之杖
  4: { spellId: 2, level: 2, name: "希亞多" }, // 理力之杖
  5: { spellId: 3, level: 2, name: "萊丁" },   // 閃電杖
  6: { spellId: 1, level: 4, name: "美拉" },   // 龍之杖
};

// Stage treasure chest loot pool (rare weapons, stat seeds, secret items)
const CHEST_LOOT_POOL = [37, 45, 46, 47, 49, 50, 51, 14, 18, 22, 27, 32, 63, 64, 65, 66, 67];

// Progressive ally recruitment by stage cleared (all 29 allies 3..30)
const RECRUIT_BY_STAGE = {
  0: [4, 11],       // 妮娜, 虎
  1: [6, 25],       // 琪琪, 史拉米
  2: [15, 7],       // 甘達特, 拜倫
  3: [14, 16],      // 法蘭西斯, 伊芙
  4: [17, 18],      // 雷蒙, 凱莉
  5: [19, 20],      // 卡森, 精靈蕾娜
  6: [12, 24],      // 珍, 耐特
  7: [9, 10],       // 艾魯, 娜塔夏
  8: [22, 23],      // 涼子, 卡拉哈德
  9: [26, 27],      // 飛白貓, 音無響子
  10: [28, 29, 30], // 機動警察, 月野兔, 飯島愛
};

export class TacticsEngine {
  constructor(loader) {
    this.loader = loader;
    this.heroGender = "male"; // "male" (charId 1) | "female" (charId 2)
    this.heroName = "主角";
    this.stageId = 0;
    this.mapId = 0;
    this.stage = null;
    this.map = null;
    this.turn = 1;
    this.phase = "player"; // "player" | "enemy" | "victory" | "defeat"
    this.units = [];
    this.nextUid = 1;
    this.gold = 500;
    this.clearedStages = new Set();
    this.fallenAllies = new Set(); // tracks casualties for authentic branching endings!
    this.chests = []; // battlefield treasure chests for 搜尋 command
    this.convoy = [36, 36, 38, 44]; // shared party item bag
    // Canonical Stage 0 starting party from TALK.BLK[91]: 主角, 凱伊(3), 多爾卡(21), 索菲亞(8), 羅伊(5), 吉斯(13)
    this.rosterIds = [1, 3, 21, 8, 5, 13];
    this.selectedDeployIds = [1, 3, 21, 8, 5, 13];
    this.partyState = new Map();
    this.combatLog = [];
  }

  unlockAllAllies() {
    const heroId = this.getHeroCharId();
    const all = [heroId];
    for (let id = 3; id <= 30; id++) all.push(id);
    this.rosterIds = all;
  }

  computeEnemyDangerZone(enemy) {
    const { reachable } = this.computeMoveRange(enemy);
    const atkRange = this.getAttackRange(enemy);
    const danger = new Set();
    for (const t of reachable) {
      for (let dy = -atkRange; dy <= atkRange; dy++) {
        for (let dx = -atkRange; dx <= atkRange; dx++) {
          if (Math.abs(dx) + Math.abs(dy) <= atkRange) {
            const nx = t.x + dx, ny = t.y + dy;
            if (nx >= 0 && ny >= 0 && nx < this.map.width && ny < this.map.height) {
              danger.add(`${nx},${ny}`);
            }
          }
        }
      }
    }
    return danger;
  }

  setHeroProfile(gender, name) {
    this.heroGender = gender === "female" ? "female" : "male";
    this.heroName = (name || "主角").trim().slice(0, 5) || "主角";
    const heroId = this.heroGender === "female" ? 2 : 1;
    // Replace hero slot 0 in roster & deployment
    this.rosterIds[0] = heroId;
    if (this.selectedDeployIds.length) {
      this.selectedDeployIds[0] = heroId;
    } else {
      this.selectedDeployIds = [heroId, 3, 4, 5];
    }
  }

  getHeroCharId() {
    return this.heroGender === "female" ? 2 : 1;
  }

  getMaxDeployForStage(stageId) {
    const tbl = this.loader.specs.rules.curves_and_stage_tables.stage_param_100_0x570a || [];
    const val = tbl[stageId];
    return val && val >= 4 && val <= 12 ? val : Math.min(12, Math.max(4, 4 + Math.floor(stageId / 2)));
  }

  getOrInitAllyState(charId) {
    if (this.partyState.has(charId)) return this.partyState.get(charId);
    const base = this.loader.charById.get(charId) || this.loader.specs.characters.characters[1];
    const st = {
      charId: base.id,
      name: base.id === this.getHeroCharId() ? this.heroName : base.name,
      className: base.class_name,
      equipFlags: [...(base.equip_flags || [1, 1, 1, 1, 1, 1])],
      level: base.level,
      exp: 0,
      hp: Math.max(12, base.stats.hp_max),
      hpMax: Math.max(12, base.stats.hp_max),
      mp: base.stats.mp_max,
      mpMax: base.stats.mp_max,
      atk: base.stats.atk,
      def: base.stats.def,
      agi: base.stats.agi,
      move: Math.max(3, base.stats.move || 5),
      promoted: false,
      inventory: base.inventory.map((it) => ({ ...it })),
      spells: base.spells.map((sp) => ({ ...sp })),
    };
    this.partyState.set(charId, st);
    return st;
  }

  canPromote(charId) {
    const st = this.getOrInitAllyState(charId);
    return st.level >= 10 && !st.promoted;
  }

  promoteAlly(charId) {
    const st = this.getOrInitAllyState(charId);
    if (st.promoted) return { ok: false, msg: `${st.name} 已經完成轉職！` };
    if (st.level < 10) return { ok: false, msg: `${st.name} 需達 Lv.10 以上才可轉職（目前 Lv.${st.level}）。` };
    const rawCls = st.className.replace(/\s+/g, "");
    const nextCls = PROMOTION_MAP[rawCls] || `聖${rawCls}`;
    st.promoted = true;
    st.className = nextCls;
    st.hpMax += 10; st.hp = st.hpMax;
    if (st.mpMax > 0) { st.mpMax += 6; st.mp = st.mpMax; }
    st.atk += 4; st.def += 4; st.agi += 3;
    st.move = Math.min(8, st.move + 1);
    return { ok: true, msg: `★ ${st.name} 成功轉職為【${nextCls}】！全能力大幅提升！` };
  }

  reviveAlly(charId) {
    if (!this.fallenAllies.has(charId)) return { ok: false, msg: "該夥伴並未陣亡。" };
    const cost = this.gold >= 100 ? 100 : 0;
    this.gold -= cost;
    this.fallenAllies.delete(charId);
    const st = this.getOrInitAllyState(charId);
    st.hp = st.hpMax;
    st.mp = st.mpMax;
    return { ok: true, msg: `★ 光明神蹟降臨！${st.name} 已於教會復活（花費 ${cost} G）！` };
  }

  _initStageChests() {
    this.chests = [];
    if (!this.map || this.stageId === 30) return;
    // Place 2-3 authentic treasure chests on reachable passable tiles per stage
    const candidates = [
      { x: 6 + (this.stageId * 3) % 10, y: 8 + (this.stageId * 5) % 14 },
      { x: 22 + (this.stageId * 4) % 9, y: 10 + (this.stageId * 3) % 14 },
      { x: 14 + (this.stageId * 7) % 10, y: 18 + (this.stageId * 2) % 10 },
    ];
    candidates.forEach((c, idx) => {
      const pos = this._findFreePassableTile(c.x, c.y, 1);
      if (this.chests.some((ch) => ch.x === pos.x && ch.y === pos.y)) return;
      const itemId = CHEST_LOOT_POOL[(this.stageId * 3 + idx) % CHEST_LOOT_POOL.length];
      this.chests.push({ x: pos.x, y: pos.y, itemId, opened: false });
    });
  }

  getNearbyChest(unit) {
    if (!unit) return null;
    return this.chests.find((c) => !c.opened && Math.abs(c.x - unit.x) + Math.abs(c.y - unit.y) <= 1) || null;
  }

  searchChest(unit) {
    const chest = this.getNearbyChest(unit);
    if (!chest) return { ok: false, msg: "附近沒有可搜尋的寶箱。" };
    chest.opened = true;
    unit.acted = true;
    const item = this.loader.itemById.get(chest.itemId);
    const name = item ? item.name : `秘寶 #${chest.itemId}`;
    if (unit.inventory.length < 4) {
      unit.inventory.push({ slot: unit.inventory.length, item_id: chest.item_id || chest.itemId, item_name: name, equipped: false });
    } else {
      this.convoy.push(chest.itemId);
    }
    this.gold += 80;
    const msg = `${unit.name} 打開寶箱，獲得「${name}」與 80 G！`;
    this.addLog(`★ ${msg}`);
    return { ok: true, itemName: name, msg };
  }

  restAtInn() {
    for (const cid of this.rosterIds) {
      const st = this.getOrInitAllyState(cid);
      st.hp = st.hpMax;
      st.mp = st.mpMax;
    }
  }

  canEquipWeapon(charId, itemId) {
    const item = this.loader.itemById.get(itemId);
    if (!item || !item.category || item.category === "none" || item.category === "consumable" || item.category === "stat_seed") return false;
    const base = this.loader.charById.get(charId);
    if (!base) return true;
    const rawCls = (base.class_name || "").replace(/\s+/g, "");
    const allowed = CLASS_WEAPON_CATEGORIES[rawCls];
    if (allowed) return allowed.includes(item.category);
    return item.item_id >= 1 && item.item_id <= 35;
  }

  equipItemOnAlly(charId, invIdx) {
    const st = this.getOrInitAllyState(charId);
    const entry = st.inventory[invIdx];
    if (!entry) return false;
    if (!this.canEquipWeapon(charId, entry.item_id)) return false;
    st.inventory.forEach((it, idx) => {
      it.equipped = idx === invIdx;
    });
    return true;
  }

  buyItem(itemId, targetCharId = null) {
    const item = this.loader.itemById.get(itemId);
    if (!item || item.buy_price <= 0 || this.gold < item.buy_price) return { ok: false, msg: "金幣不足或無法購買！" };
    this.gold -= item.buy_price;
    if (targetCharId != null) {
      const st = this.getOrInitAllyState(targetCharId);
      if (st.inventory.length < 4) {
        st.inventory.push({ slot: st.inventory.length, item_id: item.item_id, item_name: item.name, equipped: false });
        return { ok: true, msg: `已為 ${st.name} 購入「${item.name}」！` };
      }
    }
    this.convoy.push(item.item_id);
    return { ok: true, msg: `已購入「${item.name}」並放入部隊倉庫！` };
  }

  sellItemFromAlly(charId, invIdx) {
    const st = this.getOrInitAllyState(charId);
    const entry = st.inventory[invIdx];
    if (!entry) return { ok: false, msg: "找不到道具" };
    if (entry.equipped) return { ok: false, msg: "裝備中的武器不能賣出。" };
    const item = this.loader.itemById.get(entry.item_id);
    const price = item ? item.sell_price : 0;
    if (price <= 0) return { ok: false, msg: "對不起，這件物品本店沒有辦法收唷。" };
    st.inventory.splice(invIdx, 1);
    this.gold += price;
    return { ok: true, msg: `賣出「${entry.item_name}」，獲得 ${price} G！` };
  }

  transferConvoyToAlly(convoyIdx, charId) {
    const itemId = this.convoy[convoyIdx];
    if (itemId == null) return { ok: false, msg: "倉庫中找不到此道具" };
    const st = this.getOrInitAllyState(charId);
    if (st.inventory.length >= 4) return { ok: false, msg: `${st.name} 的背包已滿（上限 4 格）！` };
    const item = this.loader.itemById.get(itemId);
    this.convoy.splice(convoyIdx, 1);
    st.inventory.push({ slot: st.inventory.length, item_id: itemId, item_name: item ? item.name : `item_${itemId}`, equipped: false });
    return { ok: true, msg: `已將「${item ? item.name : itemId}」交給 ${st.name}！` };
  }

  depositAllyItemToConvoy(charId, invIdx) {
    const st = this.getOrInitAllyState(charId);
    const entry = st.inventory[invIdx];
    if (!entry) return { ok: false, msg: "找不到道具" };
    if (entry.equipped) return { ok: false, msg: "裝備中的武器不能存入倉庫。" };
    st.inventory.splice(invIdx, 1);
    this.convoy.push(entry.item_id);
    return { ok: true, msg: `已將「${entry.item_name}」寄放至倉庫！` };
  }

  transferItemInBattle(giver, slotIdx, receiver) {
    const entry = giver.inventory[slotIdx];
    if (!entry || !receiver || !receiver.alive) return { ok: false, msg: "無法移交道具" };
    if (receiver.inventory.length >= 4) return { ok: false, msg: `${receiver.name} 的背包已滿！` };
    giver.inventory.splice(slotIdx, 1);
    receiver.inventory.push({ slot: receiver.inventory.length, item_id: entry.item_id, item_name: entry.item_name, equipped: false });
    giver.acted = true;
    const msg = `${giver.name} 將「${entry.item_name}」移交給 ${receiver.name}！`;
    this.addLog(msg);
    return { ok: true, msg };
  }

  discardItemInBattle(unit, slotIdx) {
    const entry = unit.inventory[slotIdx];
    if (!entry) return { ok: false, msg: "找不到道具" };
    unit.inventory.splice(slotIdx, 1);
    const msg = `${unit.name} 丟棄了「${entry.item_name}」。`;
    this.addLog(msg);
    return { ok: true, msg };
  }

  equipWeaponInBattle(unit, invIdx) {
    const entry = unit.inventory[invIdx];
    if (!entry) return false;
    if (!this.canEquipWeapon(unit.charId, entry.item_id)) return false;
    unit.inventory.forEach((it, idx) => {
      it.equipped = idx === invIdx;
    });
    this.addLog(`${unit.name} 裝備了「${entry.item_name}」！`);
    return true;
  }

  getBranchingEndingDialogues() {
    // Authentic TALK.BLK branching epilogues based on whether key allies survived!
    return [
      1158,
      this.fallenAllies.has(22) ? 1205 : 1204, // 涼子
      this.fallenAllies.has(21) ? 1208 : 1206, // 多爾卡 (平魔大將軍 vs 戰死)
      this.fallenAllies.has(18) ? 1214 : 1213, // 凱莉 (大商人 vs 山賊)
      this.fallenAllies.has(9)  ? 1225 : 1224, // 艾魯 (重建大聖堂 vs 重病離世)
      1226, // 娜塔夏
      1231, // 羅伊
      1232, // 琪琪
      1235, // 主角
    ];
  }

  loadCustomStage(customStage) {
    // Play a user-created scenario from 設計戰場 (SYS.TAB 0..4, 玩家01..09)
    const maps = this.loader.specs.maps.maps;
    const baseMap = maps[customStage.mapId % maps.length];
    this.stageId = customStage.slotId != null ? 31 + customStage.slotId : 31;
    this.mapId = customStage.mapId % maps.length;
    this.stage = {
      stage_id: this.stageId,
      title: customStage.title || `玩家自訂關卡`,
      battleBgId: customStage.battleBgId || 1,
      battleFgId: customStage.battleFgId != null ? customStage.battleFgId : null,
      enemy_roster: [{ slot: 0, char_id: 31, name: "巴薩卡" }],
      player_spawns: [{ x: 18, y: 28 }, { x: 17, y: 29 }, { x: 19, y: 29 }, { x: 18, y: 30 }, { x: 16, y: 30 }, { x: 20, y: 30 }],
      units: customStage.enemies || [],
    };
    this.map = {
      ...baseMap,
      grid: customStage.grid.map((row) => [...row]),
      tile_terrain_cost: customStage.tileTerrainCost ? [...customStage.tileTerrainCost] : [...baseMap.tile_terrain_cost],
    };
    this.turn = 1;
    this.phase = "player";
    this.units = [];
    this.combatLog = [];
    const chosen = this.selectedDeployIds.slice(0, 6);
    chosen.forEach((cid, i) => {
      const sp = this.stage.player_spawns[i] || { x: 18 + (i % 3), y: 28 + Math.floor(i / 3) };
      const pos = this._findFreePassableTile(sp.x, sp.y, 1);
      this.units.push(this._createUnit(cid, "ally", pos.x, pos.y));
    });
    for (const eu of this.stage.units) {
      const pos = this._findFreePassableTile(eu.x, eu.y, 1);
      this.units.push(this._createUnit(eu.charId || 31, "enemy", pos.x, pos.y, 36));
    }
    if (!this.units.some((u) => u.faction === "enemy")) {
      const pos = this._findFreePassableTile(18, 16, 1);
      this.units.push(this._createUnit(31, "enemy", pos.x, pos.y, 36));
    }
    this.addLog(`【自訂戰場】${this.stage.title} 試玩開始！`);
  }

  getCurrentStoryStage() {
    for (let s = 0; s < 30; s++) {
      if (!this.clearedStages.has(s)) return s;
    }
    return 29;
  }

  loadStage(stageId, deployIds = null) {
    const stages = this.loader.specs.stages.stages;
    const maps = this.loader.specs.maps.maps;
    // 31 official campaign/bonus stages (0..30) map 1:1 with TMAP.BLK (0..30)
    this.stageId = Math.max(0, Math.min(30, stageId));
    this.stage = stages[this.stageId];
    this.mapId = this.stageId % maps.length;
    this.map = maps[this.mapId];
    this.turn = 1;
    this.phase = "player";
    this.units = [];
    this.combatLog = [];

    const maxDeploy = this.getMaxDeployForStage(this.stageId);
    const chosen = (deployIds && deployIds.length ? deployIds : this.selectedDeployIds).slice(0, maxDeploy);
    const spawns = this.stage.player_spawns || [];
    for (let i = 0; i < chosen.length; i++) {
      const cid = chosen[i];
      const sp = spawns[i] || { x: 18 + (i % 4), y: 4 + Math.floor(i / 4) };
      const pos = this._findFreePassableTile(sp.x, sp.y, 1);
      this.units.push(this._createUnit(cid, "ally", pos.x, pos.y));
    }

    const roster = (this.stage.enemy_roster || []).filter((r) => r && r.char_id >= 31);
    for (const eu of this.stage.units || []) {
      let cid = eu.resolved_char_id;
      // CRITICAL: char_id 0 ('玩家自定') is an empty/unused slot in STG.TAB — NEVER spawn Hero sprite as an enemy!
      if (cid === 0 || cid == null) {
        if (eu.x === 0 && eu.y === 0) continue;
        if (roster.length) cid = roster[(eu.roster_index || 0) % roster.length].char_id;
        else continue;
      }
      if (cid < 31) continue; // Allies 1..30 never spawn as generic monsters
      const pos = this._findFreePassableTile(eu.x, eu.y, 1);
      const u = this._createUnit(cid, "enemy", pos.x, pos.y, eu.drop_item_id || 0);
      u.aiFlags = eu.flags || 0;
      u.param5 = eu.param_5 || 20;
      u.activateTurn = Math.max(1, eu.param_6 || 1); // Authentic CHR_TYPE.TAB wave activation turn!
      u.isGuard = u.activateTurn >= 2 || ((u.aiFlags & 1) !== 0);
      this.units.push(u);
    }
    // Mark the highest-level enemy as Stage Boss (holds ground until approached)
    const stageBoss = this.units.filter((u) => u.faction === "enemy").sort((a, b) => b.level - a.level || b.hpMax - a.hpMax)[0];
    if (stageBoss) stageBoss.isGuard = true;

    if (!this.units.some((u) => u.faction === "enemy")) {
      const pos = this._findFreePassableTile(18, 18, 1);
      this.units.push(this._createUnit(31, "enemy", pos.x, pos.y, 36));
    }

    this._initStageChests();
    this.addLog(`【第 ${this.stageId + 1} 關】${this.stage.title || "戰場 " + (this.stageId + 1)} 開戰！`);
  }

  _createUnit(charId, faction, x, y, dropItemId = 0) {
    const base = this.loader.charById.get(charId) || this.loader.specs.characters.characters[1];
    const saved = faction === "ally" ? this.getOrInitAllyState(charId) : null;
    const hpMax = saved ? saved.hpMax : Math.max(12, base.stats.hp_max);
    const mpMax = saved ? saved.mpMax : base.stats.mp_max;

    return {
      uid: this.nextUid++,
      charId: base.id,
      name: faction === "ally" && base.id === this.getHeroCharId() ? this.heroName : base.name,
      className: base.class_name,
      faction,
      x,
      y,
      prevX: x,
      prevY: y,
      facing: faction === "ally" ? 0 : 2,
      moveType: Math.max(1, Math.min(5, base.move_type || 1)),
      level: saved ? saved.level : base.level,
      exp: saved ? saved.exp : 0,
      hp: saved ? Math.min(hpMax, Math.max(1, saved.hp)) : hpMax,
      hpMax,
      mp: saved ? Math.min(mpMax, saved.mp) : mpMax,
      mpMax,
      atk: saved ? saved.atk : base.stats.atk,
      def: saved ? saved.def : base.stats.def,
      agi: saved ? saved.agi : base.stats.agi,
      move: saved ? saved.move : Math.max(3, base.stats.move || 5),
      critRate: Math.max(3, Math.min(35, base.crit_or_action_rate || 6)),
      baseRange: 1,
      specialSkillId: base.attack_type_or_range || 1,
      magicResist: base.extra_bytes_58_67
        ? Math.min(45, (base.extra_bytes_58_67.slice(2, 8).reduce((a, b) => a + b, 0)) * 5)
        : 0,
      specialUsed: false,
      atkBuff: 0,
      defBuff: 0,
      sleepTurns: 0,
      silenceTurns: 0,
      blindTurns: 0,
      poisonTurns: 0,
      paralyzeTurns: 0,
      aiFlags: 0,
      param5: 0,
      isGuard: false,
      inventory: saved ? JSON.parse(JSON.stringify(saved.inventory)) : base.inventory.map((it) => ({ ...it })),
      spells: saved ? JSON.parse(JSON.stringify(saved.spells)) : base.spells.map((sp) => ({ ...sp })),
      dropItemId,
      rewardExp: faction === "enemy" ? Math.max(10, base.exp || 18) : 0,
      rewardGold: faction === "enemy" ? (base.exp_next_or_reward || 0) : 0,
      acted: false,
      moved: false,
      alive: true,
    };
  }

  _findFreePassableTile(tx, ty, moveType) {
    const W = this.map.width;
    const H = this.map.height;
    const cx = Math.max(0, Math.min(W - 1, tx));
    const cy = Math.max(0, Math.min(H - 1, ty));
    if (!this.getUnitAt(cx, cy) && this.getMoveCost(cx, cy, moveType) < 99) return { x: cx, y: cy };
    for (let r = 1; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (!this.getUnitAt(nx, ny) && this.getMoveCost(nx, ny, moveType) < 99) return { x: nx, y: ny };
        }
      }
    }
    return { x: cx, y: cy };
  }

  undoMove(unit) {
    if (!unit || !unit.moved || unit.acted) return false;
    unit.x = unit.prevX;
    unit.y = unit.prevY;
    unit.moved = false;
    return true;
  }

  getUnitAt(x, y) {
    return this.units.find((u) => u.alive && u.x === x && u.y === y) || null;
  }

  getTileId(x, y) {
    if (!this.map || y < 0 || y >= this.map.height || x < 0 || x >= this.map.width) return 0;
    return this.map.grid[y][x];
  }

  getTerrainType(x, y) {
    const tid = this.getTileId(x, y);
    const raw = this.map.tile_terrain_cost[tid];
    return raw != null ? Math.min(9, raw) : 0;
  }

  getMoveCost(x, y, moveType = 1) {
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return 99;
    const terrainType = this.getTerrainType(x, y);
    const key = MOVE_TYPE_KEYS[Math.max(0, Math.min(4, moveType - 1))];
    const row = this.loader.specs.rules.terrain.move_cost_by_move_type[key];
    return row ? row[terrainType] ?? 1 : 1;
  }

  getTerrainDefBonus(x, y, moveType = 1) {
    const terrainType = this.getTerrainType(x, y);
    const key = MOVE_TYPE_KEYS[Math.max(0, Math.min(4, moveType - 1))];
    const row = this.loader.specs.rules.terrain.defense_bonus_pct_by_move_type[key];
    return row ? row[terrainType] ?? 0 : 0;
  }

  getBattleBgId(x, y) {
    if (this.stage && this.stage.battleBgId) return this.stage.battleBgId;
    const tid = this.getTileId(x, y);
    const mapping = this.map.battle_bg_mapping || [];
    const bg = mapping[tid % mapping.length];
    return bg && bg > 0 ? bg : 1 + (this.mapId % 20);
  }

  getBattleFgId(bgId) {
    if (this.stage && this.stage.battleFgId != null) return this.stage.battleFgId;
    // Unlock full FG0 (0..63) + FG1 (64..121) 122 foreground plates across all 31 stages!
    return (bgId + this.mapId * 3) % 122;
  }

  getItemCastSpell(itemId) {
    return STAFF_SPELL_MAP[itemId] || null;
  }

  getEquippedWeapon(unit) {
    const eq = unit.inventory.find((it) => it.equipped);
    if (eq) return this.loader.itemById.get(eq.item_id) || null;
    const w = unit.inventory.find((it) => it.item_id >= 1 && it.item_id <= 35);
    return w ? this.loader.itemById.get(w.item_id) || null : null;
  }

  getAttackRange(unit) {
    const w = this.getEquippedWeapon(unit);
    const wRange = w ? Math.max(1, w.attack_range || 1) : 1;
    return Math.max(wRange, unit.baseRange || 1);
  }

  getSpecialAttack(unit) {
    if (!unit || unit.faction !== "ally") return null;
    const sp = SPECIAL_ATTACKS[unit.charId];
    if (!sp || unit.level < sp.minLv) return null;
    if (sp.mpCost > 0 && unit.mp < sp.mpCost) return null;
    if (sp.mpCost === 0 && unit.specialUsed) return null;
    return sp;
  }

  computeSpecialTargets(unit) {
    const sp = this.getSpecialAttack(unit);
    if (!sp) return [];
    return this.units.filter(
      (o) => o.alive && o.faction !== unit.faction && Math.abs(o.x - unit.x) + Math.abs(o.y - unit.y) <= sp.range
    );
  }

  _handleEnemyDrop(killer, defender, events) {
    if (!killer || killer.faction !== "ally" || !defender) return;
    let resolvedDropId = defender.dropItemId || 0;
    // Also check authentic CHARACTE.TAB native drop [item_id, drop_rate_%] in extra_bytes_58_67!
    if (!resolvedDropId) {
      const base = this.loader.charById.get(defender.charId);
      const ex = base && base.extra_bytes_58_67;
      if (ex && ex[0] > 0 && ex[1] > 0 && Math.random() * 100 < ex[1]) {
        resolvedDropId = ex[0];
      }
    }
    if (!resolvedDropId) return;
    const dropItem = this.loader.itemById.get(resolvedDropId);
    if (!dropItem) return;
    if (killer.inventory.length < 4) {
      killer.inventory.push({ slot: killer.inventory.length, item_id: dropItem.item_id, item_name: dropItem.name, equipped: false });
    } else {
      this.convoy.push(dropItem.item_id);
    }
    events.push({ type: "drop", unit: killer, itemName: dropItem.name });
    this.addLog(`★ 獲得敵人掉落物「${dropItem.name}」！`);
  }

  resolveSpecialAttack(attacker, defender) {
    const sp = this.getSpecialAttack(attacker);
    if (!sp) return this.resolvePhysicalAttack(attacker, defender);
    if (sp.mpCost > 0) attacker.mp -= sp.mpCost;
    else attacker.specialUsed = true;

    const baseHit = this._calcPhysicalHit(attacker, defender);
    const dmg = Math.max(4, Math.round((baseHit.miss ? attacker.atk : baseHit.damage) * sp.mult));
    defender.hp = Math.max(0, defender.hp - dmg);
    const killed = defender.hp <= 0;
    const events = [{ type: "attack", attacker, defender, damage: dmg, crit: true, miss: false, killed, specialName: sp.name }];

    if (killed) {
      defender.alive = false;
      this.addLog(`★ ${attacker.name} 使出必殺技【${sp.name}】對 ${defender.name} 造成 ${dmg} 傷害並擊倒！`);
      this._handleEnemyDrop(attacker, defender, events);
      const lvUp = this.grantExp(attacker, defender.rewardExp, defender.rewardGold);
      if (lvUp) events.push({ type: "levelup", unit: attacker, gains: lvUp });
    } else {
      if (defender.sleepTurns > 0) {
        defender.sleepTurns = 0;
        this.addLog(`${defender.name} 受到攻擊甦醒！`);
      }
      if (sp.status === "sleep") defender.sleepTurns = 1;
      else if (sp.status === "silence") defender.silenceTurns = 2;
      else if (sp.status === "blind") defender.blindTurns = 2;
      else if (sp.status === "def_down") defender.defBuff -= 6;
      this.addLog(`★ ${attacker.name} 使出必殺技【${sp.name}】造成 ${dmg} 傷害！`);
      const lvUp = this.grantExp(attacker, Math.max(12, Math.floor(defender.rewardExp / 2)), 0);
      if (lvUp) events.push({ type: "levelup", unit: attacker, gains: lvUp });
    }
    attacker.acted = true;
    this._checkBattleEnd();
    return events;
  }

  computeMoveRange(unit) {
    const maxMove = unit.move;
    const dist = new Map();
    const parent = new Map();
    const key = (x, y) => `${x},${y}`;
    dist.set(key(unit.x, unit.y), 0);

    const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];

    while (queue.length) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      const ck = key(cur.x, cur.y);
      if (cur.cost > dist.get(ck)) continue;

      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < 0 || ny < 0 || nx >= this.map.width || ny >= this.map.height) continue;
        const stepCost = this.getMoveCost(nx, ny, unit.moveType);
        if (stepCost >= 99) continue;
        const occ = this.getUnitAt(nx, ny);
        if (occ && occ.faction !== unit.faction) continue;
        const nc = cur.cost + stepCost;
        if (nc > maxMove) continue;
        const nk = key(nx, ny);
        if (!dist.has(nk) || nc < dist.get(nk)) {
          dist.set(nk, nc);
          parent.set(nk, { x: cur.x, y: cur.y });
          queue.push({ x: nx, y: ny, cost: nc });
        }
      }
    }

    const reachable = [];
    for (const [k] of dist.entries()) {
      const [x, y] = k.split(",").map(Number);
      const occ = this.getUnitAt(x, y);
      if (!occ || occ.uid === unit.uid) reachable.push({ x, y });
    }
    return { reachable, parent, dist };
  }

  reconstructPath(parent, sx, sy, tx, ty) {
    const path = [{ x: tx, y: ty }];
    let cx = tx, cy = ty, guard = 0;
    while ((cx !== sx || cy !== sy) && guard++ < 64) {
      const p = parent.get(`${cx},${cy}`);
      if (!p) break;
      path.push({ x: p.x, y: p.y });
      cx = p.x; cy = p.y;
    }
    return path.reverse();
  }

  computeAttackTargets(unit) {
    const range = this.getAttackRange(unit);
    return this.units.filter(
      (o) => o.alive && o.faction !== unit.faction && Math.abs(o.x - unit.x) + Math.abs(o.y - unit.y) <= range
    );
  }

  getSpellLevelInfo(spellId, level) {
    const sp = this.loader.spellById.get(spellId);
    if (!sp) return null;
    const idx = Math.max(0, Math.min(sp.levels.length - 1, (level || 1) - 1));
    return { spell: sp, info: sp.levels[idx] };
  }

  computeSpellTiles(unit, spellId, level) {
    const data = this.getSpellLevelInfo(spellId, level);
    if (!data) return [];
    const { spell, info } = data;
    // Original self-cast map-wide spells: 伯荷米 Lv.4 (cast_range=0, aoe_radius=0) & 帕爾奔得 (cast_range=0)
    if ((spell.spell_id === 6 && level >= 4) || spell.effect_type === "random_chaos" || spell.effect_type === "transform_dragon") {
      return [{ x: unit.x, y: unit.y }];
    }
    // Original 魯拉 teleport: Lv.1 = 6 tiles, Lv.2 = 8 tiles (any passable tile)
    const r = spell.effect_type === "teleport"
      ? (level >= 2 ? 8 : 6)
      : Math.max(1, info.cast_range || 1);
    const tiles = [];
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > r) continue;
        const nx = unit.x + dx;
        const ny = unit.y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.map.width && ny < this.map.height) tiles.push({ x: nx, y: ny });
      }
    }
    return tiles;
  }

  getAoeTiles(cx, cy, aoeRadius) {
    // Use exact DFORCE.ORI aoe_manhattan_offsets (43 coordinate pairs) from rules.json!
    const offsets = this.loader.specs.rules.aoe_manhattan_offsets || [];
    const countByRadius = { 1: 1, 2: 5, 3: 13, 4: 25 };
    const limit = countByRadius[aoeRadius] || Math.min(offsets.length, 43);
    const tiles = [];
    if (offsets.length >= limit) {
      for (let i = 0; i < limit; i++) {
        const pair = offsets[i];
        const dx = Array.isArray(pair) ? pair[0] : (pair.dx ?? 0);
        const dy = Array.isArray(pair) ? pair[1] : (pair.dy ?? 0);
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && ny >= 0 && nx < this.map.width && ny < this.map.height) tiles.push({ x: nx, y: ny });
      }
      return tiles;
    }
    const r = Math.max(0, (aoeRadius || 1) - 1);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= r) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx >= 0 && ny >= 0 && nx < this.map.width && ny < this.map.height) tiles.push({ x: nx, y: ny });
        }
      }
    }
    return tiles;
  }

  _applyInnateSkillEffect(att, def, hit) {
    if (hit.miss || !def.alive) return;
    const sid = att.specialSkillId || 1;
    const wAtt = this.getEquippedWeapon(att);
    if (sid === 2 || (wAtt && (wAtt.item_id === 52 || wAtt.item_id === 58))) {
      if (Math.random() < 0.4) {
        def.poisonTurns = 3;
        this.addLog(`！${att.name} 發動【中毒攻擊】，${def.name} 中毒了！`);
      }
    } else if (sid === 3) {
      const drained = Math.min(def.mp, 4 + Math.floor(Math.random() * 5));
      if (drained > 0) {
        def.mp -= drained;
        att.mp = Math.min(att.mpMax, att.mp + drained);
        this.addLog(`！${att.name} 發動【吸取法力】，吸取 ${def.name} ${drained} 點 MP！`);
      }
    } else if (sid === 5) {
      if (Math.random() < 0.35) {
        def.paralyzeTurns = 3;
        this.addLog(`！${att.name} 發動【石化攻擊】，${def.name} 無法動彈！`);
      }
    } else if (sid === 6 || (wAtt && wAtt.item_id === 56)) {
      if (Math.random() < 0.4) {
        def.paralyzeTurns = 2;
        this.addLog(`！${att.name} 發動【麻痺攻擊】，${def.name} 麻痺了！`);
      }
    } else if (sid === 7) {
      if (Math.random() < 0.4) {
        def.sleepTurns = 2;
        this.addLog(`！${att.name} 發動【催眠攻擊】，${def.name} 陷入沉睡！`);
      }
    } else if (sid === 8 || sid === 12) {
      if (Math.random() < 0.4) {
        def.silenceTurns = 2;
        this.addLog(`！${att.name} 發動【${INNATE_SKILL_NAMES[sid]}】，${def.name} 無法施法！`);
      }
    } else if (sid === 11) {
      if (Math.random() < 0.4) {
        def.blindTurns = 2;
        this.addLog(`！${att.name} 發動【Ｈ本攻擊】，${def.name} 陷入致盲！`);
      }
    } else if ((sid === 9 || sid === 10) && Math.random() < 0.3) {
      def.sleepTurns = 1;
      this.addLog(`！${att.name} 發動【${INNATE_SKILL_NAMES[sid]}】震暈了 ${def.name}！`);
    }
    // Authentic TALK.BLK weapon special traits (#23 毒蛾小刀, #24 惡魔小刀, #28 誘惑之劍, #33 破邪之劍, #35 雙刃劍)
    if (wAtt) {
      if (wAtt.item_id === 23 && Math.random() < 0.4) {
        def.poisonTurns = 3;
        this.addLog(`！毒蛾小刀劇毒發作，${def.name} 中毒了！`);
      } else if (wAtt.item_id === 28 && Math.random() < 0.35) {
        def.sleepTurns = 2;
        this.addLog(`！誘惑之劍魔力發動，${def.name} 陷入昏迷！`);
      } else if (wAtt.item_id === 33 && Math.random() < 0.35) {
        def.silenceTurns = 2;
        this.addLog(`！破邪之劍封印了 ${def.name} 的法術！`);
      } else if (wAtt.item_id === 24 && Math.random() < 0.15) {
        def.hp = 0;
        def.alive = false;
        this.addLog(`！惡魔小刀凶兆降臨，${def.name} 立即死亡！`);
      } else if (wAtt.item_id === 35 && hit.damage > 0 && att.alive) {
        const recoil = Math.max(1, Math.floor(hit.damage * 0.2));
        att.hp = Math.max(1, att.hp - recoil);
        this.addLog(`！雙刃劍反傷 ${att.name} ${recoil} 點生命！`);
      }
    }
  }

  resolvePhysicalAttack(attacker, defender) {
    const events = [];
    const sid = attacker.specialSkillId || 1;
    const hitCount = sid === 4 ? 2 : 1; // Authentic CHARACTE.TAB skill #4 = 兩次攻擊!
    const powerMult = sid === 10 ? 1.45 : sid === 9 ? 1.35 : (sid === 11 || sid === 12) ? 1.3 : 1.0;

    for (let h = 0; h < hitCount && defender.alive; h++) {
      const hit1 = this._calcPhysicalHit(attacker, defender);
      if (!hit1.miss && powerMult > 1) hit1.damage = Math.max(1, Math.round(hit1.damage * powerMult));
      defender.hp = Math.max(0, defender.hp - hit1.damage);
      events.push({
        type: "attack",
        attacker,
        defender,
        damage: hit1.damage,
        crit: hit1.crit,
        miss: hit1.miss,
        killed: defender.hp <= 0,
        specialName: sid >= 9 ? INNATE_SKILL_NAMES[sid] : (sid === 4 && h === 1 ? "兩次攻擊" : null),
      });

      if (defender.hp <= 0) {
        defender.alive = false;
        if (defender.faction === "ally") this.fallenAllies.add(defender.charId);
        // Authentic TALK.BLK #1351 wording
        this.addLog(`${attacker.name}${sid === 4 && h === 1 ? "【兩次攻擊】" : "•發動攻擊"}•造成 ${defender.name} ${hit1.damage} 點的傷害立即死亡。`);
        if (attacker.faction === "ally") {
          this._handleEnemyDrop(attacker, defender, events);
          const lvUp = this.grantExp(attacker, defender.rewardExp, defender.rewardGold);
          if (lvUp) events.push({ type: "levelup", unit: attacker, gains: lvUp });
        }
        break;
      } else {
        // Authentic TALK.BLK #1350 wording
        this.addLog(hit1.miss ? `${attacker.name}•發動攻擊•但被閃避了！` : `${attacker.name}${sid === 4 && h === 1 ? "【兩次攻擊】" : "•發動攻擊"}•造成 ${defender.name} ${hit1.damage} 點的傷害${hit1.crit ? "（會心一擊！）" : "。"}`);
        // Authentic TALK.BLK #1324: sleeping target immediately wakes up when hit!
        if (!hit1.miss && defender.sleepTurns > 0) {
          defender.sleepTurns = 0;
          this.addLog(`${defender.name} 受到攻擊甦醒！`);
        }
        this._applyInnateSkillEffect(attacker, defender, hit1);
      }
    }

    if (defender.alive) {
      const dist = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
      if (defender.sleepTurns <= 0 && defender.paralyzeTurns <= 0 && dist <= this.getAttackRange(defender)) {
        const hit2 = this._calcPhysicalHit(defender, attacker);
        attacker.hp = Math.max(0, attacker.hp - hit2.damage);
        events.push({ type: "counter", attacker: defender, defender: attacker, damage: hit2.damage, crit: hit2.crit, miss: hit2.miss, killed: attacker.hp <= 0 });
        if (attacker.hp <= 0) {
          attacker.alive = false;
          if (attacker.faction === "ally") {
            this.fallenAllies.add(attacker.charId);
          } else if (defender.faction === "ally") {
            // Authentic original rule: ally counter-kill awards drop, EXP, and Gold!
            this._handleEnemyDrop(defender, attacker, events);
            const lvUp = this.grantExp(defender, attacker.rewardExp, attacker.rewardGold);
            if (lvUp) events.push({ type: "levelup", unit: defender, gains: lvUp });
          }
          // Authentic TALK.BLK #1355 wording
          this.addLog(`${defender.name}•回擊•造成 ${attacker.name} ${hit2.damage} 點的傷害立即死亡。`);
        } else {
          // Authentic TALK.BLK #1354 wording
          this.addLog(hit2.miss ? `${defender.name}•回擊•但落空了！` : `${defender.name}•回擊•造成 ${attacker.name} ${hit2.damage} 點的傷害。`);
          this._applyInnateSkillEffect(defender, attacker, hit2);
          if (defender.faction === "ally") {
            const lvUp = this.grantExp(defender, Math.max(6, Math.floor(attacker.rewardExp / 4)), 0);
            if (lvUp) events.push({ type: "levelup", unit: defender, gains: lvUp });
          }
        }
      }
      if (attacker.alive && attacker.faction === "ally") {
        const lvUp = this.grantExp(attacker, Math.max(8, Math.floor(defender.rewardExp / 3)), 0);
        if (lvUp) events.push({ type: "levelup", unit: attacker, gains: lvUp });
      }
    }

    attacker.acted = true;
    this._checkBattleEnd();
    return events;
  }

  previewPhysicalAttack(att, def, isSpecial = false) {
    const agiDiff = (def.agi || 5) - (att.agi || 5);
    const evadeChance = Math.max(0.02, Math.min(0.30, 0.04 + agiDiff * 0.008));
    const blindPen = att.blindTurns > 0 ? 0.45 : 0;
    const hitPct = isSpecial ? 100 : Math.max(20, Math.round((1 - evadeChance) * (1 - blindPen) * 100));
    const baseCrit = (att.critRate || 6) / 100;
    const critPct = isSpecial ? 100 : Math.min(38, Math.round((baseCrit + Math.max(0, -agiDiff) * 0.006) * 100));

    const wAtt = this.getEquippedWeapon(att);
    const wDef = this.getEquippedWeapon(def);
    const effAtk = att.atk + (wAtt ? wAtt.atk_bonus : 0) + att.atkBuff;
    const terrainPct = this.getTerrainDefBonus(def.x, def.y, def.moveType);
    const effDef = Math.floor((def.def + (wDef ? wDef.def_bonus : 0) + def.defBuff) * (1 + terrainPct / 100));
    let dmg = Math.max(1, effAtk - Math.floor(effDef / 2));
    if (isSpecial) {
      const sp = this.getSpecialAttack(att);
      if (sp) dmg = Math.max(4, Math.round(dmg * sp.mult));
    }
    const dist = Math.abs(att.x - def.x) + Math.abs(att.y - def.y);
    const canCounter = !isSpecial && def.sleepTurns <= 0 && def.paralyzeTurns <= 0 && dist <= this.getAttackRange(def) && def.hp > dmg;
    let counterDmg = 0;
    if (canCounter) {
      const defAtk = def.atk + (wDef ? wDef.atk_bonus : 0) + def.atkBuff;
      const attTerr = this.getTerrainDefBonus(att.x, att.y, att.moveType);
      const attDef = Math.floor((att.def + (wAtt ? wAtt.def_bonus : 0) + att.defBuff) * (1 + attTerr / 100));
      counterDmg = Math.max(1, defAtk - Math.floor(attDef / 2));
    }
    return { dmg, hitPct, critPct, canCounter, counterDmg };
  }

  _calcPhysicalHit(att, def) {
    // Authentic AGI-based evasion & blind accuracy check
    const agiDiff = (def.agi || 5) - (att.agi || 5);
    const evadeChance = Math.max(0.02, Math.min(0.30, 0.04 + agiDiff * 0.008));
    const wAtt = this.getEquippedWeapon(att);
    const wDef = this.getEquippedWeapon(def);
    // Authentic TALK #22: 魔神斧 (#12) has high miss rate (+15% evade penalty)
    const axePen = wAtt && wAtt.item_id === 12 ? 0.15 : 0;
    if ((att.blindTurns > 0 && Math.random() < 0.45) || Math.random() < Math.min(0.5, evadeChance + axePen)) {
      return { damage: 0, crit: false, miss: true };
    }
    const effAtk = att.atk + (wAtt ? wAtt.atk_bonus : 0) + att.atkBuff;
    const terrainPct = this.getTerrainDefBonus(def.x, def.y, def.moveType);
    const effDef = Math.floor((def.def + (wDef ? wDef.def_bonus : 0) + def.defBuff) * (1 + terrainPct / 100));

    const baseCrit = (att.critRate || 6) / 100;
    const crit = Math.random() < Math.min(0.38, baseCrit + Math.max(0, -agiDiff) * 0.006);
    const variance = Math.floor(Math.random() * 5) - 2;
    let dmg = Math.max(1, effAtk - Math.floor(effDef / 2) + variance);
    // Authentic TALK #39: 屠僵屍劍 (#29) 1.5x vs 不死族; 屠龍劍 (#30) 1.5x vs 龍族!
    if (wAtt && wAtt.item_id === 29 && (def.className || "").includes("不死")) dmg = Math.round(dmg * 1.5);
    if (wAtt && wAtt.item_id === 30 && ((def.name || "").includes("龍") || (def.className || "").includes("龍"))) dmg = Math.round(dmg * 1.5);
    if (crit) dmg = Math.floor(dmg * 1.5);
    return { damage: dmg, crit, miss: false };
  }

  resolveSpell(caster, spellId, level, tx, ty, freeCast = false) {
    if (!freeCast && caster.silenceTurns > 0) return [];
    const data = this.getSpellLevelInfo(spellId, level);
    if (!data) return [];
    const { spell, info } = data;
    const mpCost = freeCast ? 0 : info.mp_cost;
    if (caster.mp < mpCost) return [];

    caster.mp -= mpCost;
    const events = [];

    // Self / empty-tile spells (魯拉 teleport & 變身成龍 transform_dragon) execute BEFORE unit-target loop!
    if (spell.effect_type === "teleport") {
      if (!this.getUnitAt(tx, ty) && this.getMoveCost(tx, ty, caster.moveType) < 99) {
        caster.x = tx;
        caster.y = ty;
        events.push({ type: "buff", caster, target: caster, spellId, spellName: spell.name, text: "瞬間移動！" });
        this.addLog(`${caster.name} 施展 ${spell.name} 瞬間移動至 (${tx},${ty})！`);
      } else {
        this.addLog(`${caster.name} 施展 ${spell.name}，但目標位置無法傳送！`);
      }
      caster.acted = true;
      return events;
    }
    if (spell.effect_type === "transform_dragon") {
      caster.atkBuff += 18;
      caster.defBuff += 14;
      events.push({ type: "buff", caster, target: caster, spellId, spellName: spell.name, text: "化身為龍！" });
      this.addLog(`${caster.name} 施展 ${spell.name} 化身為巨龍（攻+18 防+14）！`);
      caster.acted = true;
      return events;
    }
    // Original #6 伯荷米 Lv.4 (cast_range=0, aoe_radius=0): map-wide ALL allies full restore!
    if (spell.spell_id === 6 && level >= 4) {
      const allies = this.units.filter((u) => u.alive && u.faction === caster.faction);
      for (const target of allies) {
        const actual = target.hpMax - target.hp;
        target.hp = target.hpMax;
        events.push({ type: "heal", caster, target, spellId, spellName: spell.name, amount: actual });
      }
      this.addLog(`${caster.name} 施展 ${spell.name} 四級，全體夥伴生命完全恢復！`);
      if (caster.faction === "ally") {
        const lvUp = this.grantExp(caster, 20, 0);
        if (lvUp) events.push({ type: "levelup", unit: caster, gains: lvUp });
      }
      caster.acted = true;
      return events;
    }
    // Original #18 帕爾奔得 (cast_range=0): self-cast battlefield-wide chaos!
    if (spell.effect_type === "random_chaos") {
      const roll = Math.floor(Math.random() * 4);
      const foes = this.units.filter((u) => u.alive && u.faction !== caster.faction);
      const allies = this.units.filter((u) => u.alive && u.faction === caster.faction);
      if (roll === 0) {
        for (const a of allies) { a.atkBuff += 12; events.push({ type: "buff", caster, target: a, spellId, spellName: spell.name, text: "戰意爆發" }); }
        this.addLog(`${caster.name} 施展 帕爾奔得！全體我軍攻擊力大幅上升！`);
      } else if (roll === 1) {
        for (const f of foes) {
          const dmg = 28 + Math.floor(Math.random() * 20);
          f.hp = Math.max(0, f.hp - dmg);
          const killed = f.hp <= 0;
          if (killed) { f.alive = false; if (f.faction === "ally") this.fallenAllies.add(f.charId); }
          events.push({ type: "magic_dmg", caster, target: f, spellId, spellName: spell.name, damage: dmg, killed });
        }
        this.addLog(`${caster.name} 施展 帕爾奔得！天雷轟擊全體敵軍！`);
      } else if (roll === 2) {
        for (const f of foes) { f.sleepTurns = 2; events.push({ type: "debuff", caster, target: f, spellId, spellName: spell.name, text: "全體沉睡" }); }
        this.addLog(`${caster.name} 施展 帕爾奔得！全體敵軍陷入沉睡！`);
      } else {
        for (const a of allies) { const actual = a.hpMax - a.hp; a.hp = a.hpMax; events.push({ type: "heal", caster, target: a, spellId, spellName: spell.name, amount: actual }); }
        this.addLog(`${caster.name} 施展 帕爾奔得！神聖之光使全體我軍完全恢復！`);
      }
      caster.acted = true;
      this._checkBattleEnd();
      return events;
    }

    const aoeTiles = this.getAoeTiles(tx, ty, info.aoe_radius);
    const affected = aoeTiles.map((t) => this.getUnitAt(t.x, t.y)).filter(Boolean);
    const isHeal = spell.effect_type.startsWith("heal") || spell.effect_type === "cure_status" || spell.effect_type.startsWith("buff");
    const validTargets = affected.filter((t) => (isHeal ? t.faction === caster.faction : t.faction !== caster.faction));
    if (!validTargets.length) {
      // Do not waste MP or turn if no valid unit is inside the AoE!
      caster.mp += mpCost;
      return null;
    }

    for (const target of validTargets) {

      if (spell.effect_type.startsWith("heal")) {
        // Original #5 荷伊米 Lv.4 (20 MP): single-target full HP restore!
        const healAmt = (spell.spell_id === 5 && level >= 4)
          ? target.hpMax
          : 18 + level * 14 + Math.floor(caster.level * 1.5);
        const actual = Math.min(target.hpMax - target.hp, healAmt);
        target.hp += actual;
        events.push({ type: "heal", caster, target, spellId, spellName: spell.name, amount: actual });
        this.addLog(`${caster.name} 施展 ${spell.name}，${target.name} 恢復 ${actual} HP！`);
      } else if (spell.effect_type === "cure_status") {
        target.sleepTurns = 0; target.silenceTurns = 0; target.blindTurns = 0;
        target.poisonTurns = 0; target.paralyzeTurns = 0;
        events.push({ type: "buff", caster, target, spellId, spellName: spell.name, text: "異常解除" });
      } else if (spell.effect_type === "buff_atk") {
        target.atkBuff += 8;
        events.push({ type: "buff", caster, target, spellId, spellName: spell.name, text: "攻擊力上升" });
      } else if (spell.effect_type === "buff_agi") {
        target.agi += 6;
        events.push({ type: "buff", caster, target, spellId, spellName: spell.name, text: "敏捷上升" });
      } else if (spell.effect_type === "buff_def") {
        target.defBuff += 8;
        events.push({ type: "buff", caster, target, spellId, spellName: spell.name, text: "防禦力上升" });
      } else if (spell.effect_type === "debuff_agi") {
        target.agi = Math.max(1, target.agi - 6);
        events.push({ type: "debuff", caster, target, spellId, spellName: spell.name, text: "敏捷下降" });
      } else if (spell.effect_type === "random_chaos") {
        const roll = Math.floor(Math.random() * 3);
        if (roll === 0) {
          caster.atkBuff += 15;
          events.push({ type: "buff", caster, target: caster, spellId, spellName: spell.name, text: "帕爾奔得：戰意爆發！" });
        } else if (roll === 1) {
          const dmg = 25 + Math.floor(Math.random() * 20);
          target.hp = Math.max(0, target.hp - dmg);
          const killed = target.hp <= 0;
          if (killed) {
            target.alive = false;
            if (target.faction === "ally") this.fallenAllies.add(target.charId);
          }
          events.push({ type: "magic_dmg", caster, target, spellId, spellName: spell.name, damage: dmg, killed });
        } else {
          target.sleepTurns = 2;
          events.push({ type: "debuff", caster, target, spellId, spellName: spell.name, text: "帕爾奔得：沉睡！" });
        }
      } else if (spell.effect_type === "debuff_sleep") {
        target.sleepTurns = 2;
        events.push({ type: "debuff", caster, target, spellId, spellName: spell.name, text: "沉睡" });
      } else if (spell.effect_type === "debuff_silence") {
        target.silenceTurns = 2;
        events.push({ type: "debuff", caster, target, spellId, spellName: spell.name, text: "封魔" });
      } else if (spell.effect_type === "debuff_blind") {
        target.blindTurns = 2;
        events.push({ type: "debuff", caster, target, spellId, spellName: spell.name, text: "致盲" });
      } else if (spell.effect_type === "debuff_def") {
        target.defBuff -= 6;
        events.push({ type: "debuff", caster, target, spellId, spellName: spell.name, text: "防禦下降" });
      } else if (spell.effect_type === "instant_death") {
        const ok = Math.random() < 0.35 + level * 0.1;
        const dmg = ok ? target.hp : Math.max(5, 10 + level * 6);
        target.hp = Math.max(0, target.hp - dmg);
        const killed = target.hp <= 0;
        if (killed) {
          target.alive = false;
          if (target.faction === "ally") this.fallenAllies.add(target.charId);
        }
        events.push({ type: "magic_dmg", caster, target, spellId, spellName: spell.name, damage: dmg, killed });
        this.addLog(`${caster.name} 施展 ${spell.name} 對 ${target.name} 造成 ${dmg} 傷害${killed ? "（即死！）" : ""}`);
      } else {
        const cubic = this.loader.specs.rules.curves_and_stage_tables.cubic_table_0x8979 || [];
        const rankBoost = cubic[Math.min(cubic.length - 1, level)] || (level * 12);
        const basePow = spell.spell_id === 3 ? 22 : spell.spell_id === 2 ? 18 : 15;
        const rawDmg = basePow + Math.min(48, Math.round(rankBoost * 0.65) + level * 8) + Math.floor(caster.level * 1.2) + Math.floor(Math.random() * 6) - 2;
        const dmg = Math.max(4, Math.round(rawDmg * (1 - (target.magicResist || 0) / 100)));
        target.hp = Math.max(0, target.hp - dmg);
        const killed = target.hp <= 0;
        if (killed) {
          target.alive = false;
          if (target.faction === "ally") this.fallenAllies.add(target.charId);
        } else if (target.sleepTurns > 0) {
          target.sleepTurns = 0;
          this.addLog(`${target.name} 受到攻擊甦醒！`);
        }
        events.push({ type: "magic_dmg", caster, target, spellId, spellName: spell.name, damage: dmg, killed });
        this.addLog(`${caster.name} 施展 ${spell.name} Lv${level} 對 ${target.name} 造成 ${dmg} 傷害${killed ? "並擊倒！" : ""}`);
        if (killed && caster.faction === "ally") {
          this._handleEnemyDrop(caster, target, events);
          const lvUp = this.grantExp(caster, target.rewardExp, target.rewardGold);
          if (lvUp) events.push({ type: "levelup", unit: caster, gains: lvUp });
        }
      }
    }

    if (isHeal && events.length && caster.faction === "ally") {
      const lvUp = this.grantExp(caster, 15, 0);
      if (lvUp) events.push({ type: "levelup", unit: caster, gains: lvUp });
    }

    caster.acted = true;
    this._checkBattleEnd();
    return events;
  }

  useConsumable(unit, slotIdx) {
    const entry = unit.inventory[slotIdx];
    if (!entry) return null;
    const id = entry.item_id;
    let msg = "";

    // Secret companion recruitment items from TALK.BLK #1416..1423!
    const secretRecruit = { 63: [26, 1416], 64: [27, 1417], 65: [28, 1418], 66: [29, 1419], 67: [30, 1420], 70: [28, 1423] }[id];
    if (secretRecruit) {
      const [cid, talkId] = secretRecruit;
      if (!this.rosterIds.includes(cid)) this.rosterIds.push(cid);
      msg = this.loader.getDialogueText(talkId, this.heroName) || `招募隱藏夥伴！`;
      unit.inventory.splice(slotIdx, 1);
      unit.acted = true;
      this.addLog(`★ ${msg}`);
      return msg;
    }

    if (id === 36) {
      const heal = Math.min(unit.hpMax - unit.hp, 30);
      unit.hp += heal;
      msg = `使用藥草，恢復 ${heal} HP`;
    } else if (id === 37) {
      const heal = unit.hpMax - unit.hp;
      unit.hp = unit.hpMax;
      msg = `使用恢復果，HP 全回復 (+${heal})`;
    } else if (id === 38) {
      unit.poisonTurns = 0;
      msg = `使用解毒草，解除中毒狀態！`;
    } else if (id === 39) {
      unit.paralyzeTurns = 0; unit.silenceTurns = 0;
      msg = `使用滿月草，解除麻痺與封魔！`;
    } else if (id === 40) {
      unit.sleepTurns = 0;
      msg = `使用鬧鐘，驅散沉睡狀態！`;
    } else if (id === 41) {
      // Authentic TALK #51: 聖水 cures petrify/paralyze & purifies status!
      unit.paralyzeTurns = 0; unit.poisonTurns = 0; unit.sleepTurns = 0; unit.silenceTurns = 0; unit.blindTurns = 0;
      msg = `使用聖水，淨化全身石化與異常狀態！`;
    } else if (id === 42) {
      // Authentic TALK #52: 神秘守護 cures 封咒 (silence)!
      unit.silenceTurns = 0;
      msg = `使用神秘守護，解除封咒狀態！`;
    } else if (id === 43) {
      unit.inventory.splice(slotIdx, 1);
      unit.acted = true;
      msg = `使用魯拉之葉，部隊瞬間撤退回大地圖！`;
      this.addLog(`${unit.name} ${msg}`);
      return { msg, retreat: true };
    } else if (id === 44) {
      const gain = Math.min(unit.mpMax - unit.mp, 20);
      unit.mp += gain;
      msg = `使用魔力之水，恢復 ${gain} MP！`;
    } else if (id === 45) {
      // Authentic TALK #55: 賢者之果 restores ALL living allies' HP & MP!
      for (const a of this.units) {
        if (a.alive && a.faction === unit.faction) {
          a.hp = a.hpMax;
          a.mp = a.mpMax;
        }
      }
      msg = `使用賢者之果，全體我軍 HP 與 MP 完全恢復！`;
    } else if (id >= 46 && id <= 51) {
      if (id === 46) { unit.atk += 3; msg = `使用力量種子，攻擊力永久 +3！`; }
      else if (id === 47) { unit.move = Math.min(9, unit.move + 1); msg = `使用速度種子，移動力永久 +1！`; }
      else if (id === 48) { unit.agi += 3; msg = `使用敏捷種子，敏捷度永久 +3！`; }
      else if (id === 49) { unit.def += 3; msg = `使用守護種子，防禦力永久 +3！`; }
      else if (id === 50) { unit.hpMax += 6; unit.hp += 6; msg = `使用生命樹果，生命上限永久 +6！`; }
      else if (id === 51) { unit.mpMax += 5; unit.mp += 5; msg = `使用神秘之果，法力上限永久 +5！`; }
    } else {
      unit.sleepTurns = 0; unit.silenceTurns = 0; unit.blindTurns = 0;
      unit.poisonTurns = 0; unit.paralyzeTurns = 0;
      msg = `使用 ${entry.item_name}`;
    }

    unit.inventory.splice(slotIdx, 1);
    unit.acted = true;
    this.addLog(`${unit.name} ${msg}`);
    return msg;
  }

  grantExp(unit, expGain, goldGain = 0) {
    // Honor DFORCE.ORI stage_param_50_0xad86 stage bonus scaling
    const stgParam = this.loader.specs.rules.curves_and_stage_tables.stage_param_50_0xad86 || [];
    const stgBonus = stgParam[this.stageId % Math.max(1, stgParam.length)] || 0;
    this.gold += goldGain + (goldGain > 0 ? Math.floor(stgBonus * 0.2) : 0);
    // Scale EXP using DFORCE.ORI scaling_curve_59_0xaed9
    const curve = this.loader.specs.rules.curves_and_stage_tables.scaling_curve_59_0xaed9 || [];
    const scaleFactor = curve[Math.min(curve.length - 1, unit.level)] || 10;
    const adjustedExp = Math.max(8, Math.round(expGain * (1 + Math.max(0, 12 - scaleFactor * 0.15) * 0.04)));
    unit.exp += adjustedExp;
    // Authentic TALK.BLK #1352 wording
    this.addLog(`${unit.name}•得到 ${adjustedExp} 點的經驗。`);
    const baseChar = this.loader.charById.get(unit.charId);
    const gTraits = baseChar && baseChar.growth_or_traits ? baseChar.growth_or_traits : [2, 2, 2, 2, 2];
    let gains = null;
    while (unit.exp >= 100 && unit.level < 99) {
      unit.exp -= 100;
      unit.level += 1;
      // Character-specific growth rates from CHARACTE.TAB +31..+35!
      const dHp = Math.max(2, Math.min(9, 2 + Math.floor((gTraits[0] || 2) * 0.7) + Math.floor(Math.random() * 3)));
      const dMp = unit.mpMax > 0 ? Math.max(1, Math.min(6, Math.floor((gTraits[1] || 2) * 0.6) + Math.floor(Math.random() * 3))) : 0;
      const dAtk = Math.max(1, Math.min(5, Math.floor((gTraits[2] || 2) * 0.65) + Math.floor(Math.random() * 2)));
      const dDef = Math.max(1, Math.min(4, Math.floor((gTraits[3] || 2) * 0.55) + Math.floor(Math.random() * 2)));
      const dAgi = Math.max(1, Math.min(4, Math.floor((gTraits[4] || 2) * 0.55) + Math.floor(Math.random() * 2)));
      unit.hpMax += dHp; unit.hp += dHp;
      unit.mpMax += dMp; unit.mp += dMp;
      unit.atk += dAtk; unit.def += dDef; unit.agi += dAgi;

      // Exact DFORCE.ORI spell learning table check!
      const learned = [];
      const tblIdx = CHAR_SPELL_TABLE_MAP[unit.charId];
      if (tblIdx != null) {
        const tbl = this.loader.specs.rules.spell_learning_tables[tblIdx];
        if (tbl) {
          for (const sp of tbl.spells) {
            const rankIdx = sp.learn_levels.indexOf(unit.level);
            if (rankIdx >= 0) {
              const newRank = rankIdx + 1;
              const existing = unit.spells.find((x) => x.spell_id === sp.spell_id);
              if (existing) {
                existing.level = Math.max(existing.level, newRank);
              } else {
                unit.spells.push({ slot: unit.spells.length, spell_id: sp.spell_id, spell_name: sp.spell_name, level: newRank });
              }
              learned.push(`${sp.spell_name} Lv${newRank}`);
            }
          }
        }
      }

      gains = { level: unit.level, dHp, dMp, dAtk, dDef, dAgi, learned };
      this.addLog(`★ ${unit.name} 升到 Lv.${unit.level}！(HP+${dHp} ATK+${dAtk} DEF+${dDef}${learned.length ? " 習得：" + learned.join("、") : ""})`);
    }
    return gains;
  }

  endPlayerPhase() {
    if (this.phase !== "player") return;
    this.phase = "enemy";
    for (const u of this.units) {
      if (u.faction === "enemy" && u.alive) {
        u.acted = false; u.moved = false;
        if (u.poisonTurns > 0) {
          const pd = Math.max(2, Math.floor(u.hpMax * 0.1));
          u.hp = Math.max(0, u.hp - pd);
          u.poisonTurns--;
          if (u.hp <= 0) {
            u.alive = false;
            this.addLog(`${u.name} 中毒受傷過重退出戰場！`);
          } else {
            this.addLog(`${u.name} 因中毒損失 ${pd} HP！`);
          }
        }
        if (u.sleepTurns > 0) u.sleepTurns--;
        if (u.silenceTurns > 0) u.silenceTurns--;
        if (u.blindTurns > 0) u.blindTurns--;
        if (u.paralyzeTurns > 0) u.paralyzeTurns--;
      }
    }
  }

  checkTurnReinforcements() {
    // Authentic mid-battle enemy reinforcements on major campaign stages (Turn 4)
    const headerFlags = this.stage && this.stage.header_flags_3_7 ? this.stage.header_flags_3_7 : [];
    const reinfTurn = (headerFlags[0] && headerFlags[0] >= 3 && headerFlags[0] <= 7) ? headerFlags[0] : 4;
    if (this.turn !== reinfTurn || this.stageId === 0 || this.stageId === 30) return [];
    const roster = this.stage && this.stage.enemy_roster ? this.stage.enemy_roster : [];
    if (!roster.length) return [];
    const spawned = [];
    for (let i = 0; i < Math.min(2, roster.length); i++) {
      const cid = roster[i].char_id;
      const pos = this._findFreePassableTile(17 + i * 2, 2, 1);
      const u = this._createUnit(cid, "enemy", pos.x, pos.y, 36);
      this.units.push(u);
      spawned.push(u);
    }
    if (spawned.length) {
      this.addLog(`！敵軍增援部隊（${spawned.map((u) => u.name).join("、")}）出現在戰場上！`);
    }
    return spawned;
  }

  startPlayerPhase() {
    this.turn += 1;
    this.phase = "player";
    for (const u of this.units) {
      if (u.faction === "ally" && u.alive) {
        u.acted = false; u.moved = false;
        u.prevX = u.x; u.prevY = u.y;
        if (u.poisonTurns > 0) {
          const pd = Math.max(2, Math.floor(u.hpMax * 0.1));
          u.hp = Math.max(0, u.hp - pd);
          u.poisonTurns--;
          if (u.hp <= 0) {
            u.alive = false;
            this.fallenAllies.add(u.charId);
            this.addLog(`${u.name} 中毒受傷過重退出戰場！`);
          } else {
            this.addLog(`${u.name} 因中毒損失 ${pd} HP！`);
          }
        }
        if (u.paralyzeTurns > 0) {
          u.paralyzeTurns--;
          u.acted = true;
          this.addLog(`${u.name} 處於麻痺狀態，本回合無法行動！`);
        }
        if (u.sleepTurns > 0) {
          u.sleepTurns--;
          u.acted = true;
          this.addLog(`${u.name} 正在沉睡中，本回合無法行動！`);
        }
        if (u.silenceTurns > 0) u.silenceTurns--;
        if (u.blindTurns > 0) u.blindTurns--;
      }
    }
    this.addLog(`--- 第 ${this.turn} 回合：我方行動 ---`);
    this._checkBattleEnd();
  }

  decideEnemyAction(enemy) {
    if (!enemy.alive || enemy.sleepTurns > 0 || enemy.paralyzeTurns > 0) return { action: "wait" };
    const allies = this.units.filter((u) => u.alive && u.faction === "ally");
    const peers = this.units.filter((u) => u.alive && u.faction === "enemy");
    if (!allies.length) return { action: "wait" };

    const atkRange = this.getAttackRange(enemy);
    const closest = Math.min(...allies.map((a) => Math.abs(a.x - enemy.x) + Math.abs(a.y - enemy.y)));
    const wounded = enemy.hp < enemy.hpMax;
    const aggroRange = enemy.move + atkRange + 1;
    // Authentic 1995 CHR_TYPE.TAB Wave/Guard AI:
    // Enemies hold formation until their activation wave (param_6) AND player enters aggro perimeter (or unit is wounded)!
    if (!wounded) {
      if (this.turn < (enemy.activateTurn || 1) && closest > enemy.move + atkRange) {
        return { action: "wait", dest: { x: enemy.x, y: enemy.y }, path: [{ x: enemy.x, y: enemy.y }] };
      }
      if (closest > aggroRange) {
        return { action: "wait", dest: { x: enemy.x, y: enemy.y }, path: [{ x: enemy.x, y: enemy.y }] };
      }
    }

    const { reachable, parent } = this.computeMoveRange(enemy);

    // Check usable spells (heal wounded peer OR cast offensive spell on ally)
    const usableSpells = enemy.silenceTurns > 0
      ? []
      : (enemy.spells || [])
          .map((sp) => ({ sp, data: this.getSpellLevelInfo(sp.spell_id, sp.level) }))
          .filter((x) => x.data && enemy.mp >= x.data.info.mp_cost);

    const isRangedOrCaster = atkRange >= 2 || usableSpells.some((x) => x.data.spell.effect_type.startsWith("damage"));
    let bestMove = null, bestScore = -1e9, bestAction = "move", bestTarget = null, bestSpellPlan = null;

    for (const tile of reachable) {
      let minDist = 999, attackableTarget = null;
      for (const a of allies) {
        const d = Math.abs(a.x - tile.x) + Math.abs(a.y - tile.y);
        if (d < minDist) minDist = d;
        if (d >= 1 && d <= atkRange) {
          if (!attackableTarget || a.hp < attackableTarget.hp) attackableTarget = a;
        }
      }

      const terrainDef = this.getTerrainDefBonus(tile.x, tile.y, enemy.moveType);
      // 1. Evaluate physical attack / advance (with ranged kiting & low-HP focus-fire!)
      let score = -minDist * 10 + terrainDef * 0.25;
      if (attackableTarget) {
        const lowHpBonus = attackableTarget.hp <= attackableTarget.hpMax * 0.5 ? 55 : 0;
        const kiteBonus = isRangedOrCaster ? (minDist >= 2 ? minDist * 22 : -45) : 0;
        score += 500 + (attackableTarget.hpMax - attackableTarget.hp) * 2 + lowHpBonus + kiteBonus;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMove = tile;
        bestAction = attackableTarget ? "attack" : "move";
        bestTarget = attackableTarget;
        bestSpellPlan = null;
      }

      // 2. Evaluate spellcasting from this tile (healers prioritize Boss; mages kite at max range!)
      for (const { sp, data } of usableSpells) {
        const isHeal = data.spell.effect_type.startsWith("heal");
        const isDmg = data.spell.effect_type.startsWith("damage") || data.spell.effect_type === "instant_death";
        const r = Math.max(1, data.info.cast_range || 2);
        if (isHeal) {
          const wounded = peers
            .filter((p) => p.hp < p.hpMax * 0.65 && Math.abs(p.x - tile.x) + Math.abs(p.y - tile.y) <= r)
            .sort((a, b) => (b.isGuard ? 1 : 0) - (a.isGuard ? 1 : 0) || (a.hp / a.hpMax) - (b.hp / b.hpMax))[0];
          if (wounded) {
            const bossBonus = wounded.isGuard ? 180 : 0;
            const spScore = 620 + bossBonus + (wounded.hpMax - wounded.hp) * 2 + (minDist >= 2 ? 25 : -20);
            if (spScore > bestScore) {
              bestScore = spScore;
              bestMove = tile;
              bestAction = "spell";
              bestTarget = wounded;
              bestSpellPlan = { spellId: sp.spell_id, level: sp.level, name: sp.spell_name, tx: wounded.x, ty: wounded.y };
            }
          }
        } else if (isDmg) {
          const tgt = allies
            .filter((a) => Math.abs(a.x - tile.x) + Math.abs(a.y - tile.y) <= r)
            .sort((a, b) => a.hp - b.hp)[0];
          if (tgt) {
            const kiteBonus = minDist >= 2 ? minDist * 20 : -40;
            const spScore = 580 + sp.level * 30 + (tgt.hpMax - tgt.hp) * 2 + kiteBonus;
            if (spScore > bestScore) {
              bestScore = spScore;
              bestMove = tile;
              bestAction = "spell";
              bestTarget = tgt;
              bestSpellPlan = { spellId: sp.spell_id, level: sp.level, name: sp.spell_name, tx: tgt.x, ty: tgt.y };
            }
          }
        }
      }
    }

    const path = bestMove ? this.reconstructPath(parent, enemy.x, enemy.y, bestMove.x, bestMove.y) : [{ x: enemy.x, y: enemy.y }];
    return { action: bestAction, dest: bestMove || { x: enemy.x, y: enemy.y }, path, target: bestTarget, spellPlan: bestSpellPlan };
  }

  syncPartyFromBattle(restoreFull = false) {
    for (const u of this.units) {
      if (u.faction === "ally") {
        const st = this.getOrInitAllyState(u.charId);
        Object.assign(st, {
          level: u.level,
          exp: u.exp,
          hp: restoreFull ? u.hpMax : Math.max(1, u.hp),
          hpMax: u.hpMax,
          mp: restoreFull ? u.mpMax : u.mp,
          mpMax: u.mpMax,
          atk: u.atk,
          def: u.def,
          agi: u.agi,
          move: u.move,
          inventory: u.inventory,
          spells: u.spells,
        });
      }
    }
  }

  _checkBattleEnd() {
    const heroId = this.getHeroCharId();
    const heroAlive = this.units.some((u) => u.faction === "ally" && u.charId === heroId && u.alive);
    const alliesAlive = this.units.some((u) => u.faction === "ally" && u.alive);
    const enemiesAlive = this.units.some((u) => u.faction === "enemy" && u.alive);
    if (!enemiesAlive) {
      this.phase = "victory";
      this.clearedStages.add(this.stageId);
      // Recruit stage reward allies if not yet in roster
      const newAllies = RECRUIT_BY_STAGE[this.stageId] || [];
      for (const cid of newAllies) {
        if (!this.rosterIds.includes(cid)) {
          this.rosterIds.push(cid);
          const ch = this.loader.charById.get(cid);
          if (ch) this.addLog(`★ 新夥伴「${ch.name}（${ch.class_name.replace(/\s+/g, "")}）」加入我軍！`);
        }
      }
      this.syncPartyFromBattle(true);
      this.addLog("★ 勝利！所有敵軍已被擊退！");
    } else if (!heroAlive || !alliesAlive) {
      this.phase = "defeat";
      this.addLog(!heroAlive ? "✖ 主角陣亡……戰敗！" : "✖ 我方全滅……戰敗！");
    }
  }

  addLog(msg) {
    this.combatLog.unshift(msg);
    if (this.combatLog.length > 30) this.combatLog.pop();
  }

  saveToLocalStorage(slot = 0, worldHeroPos = null) {
    const data = {
      savedAt: new Date().toLocaleString("zh-TW"),
      heroGender: this.heroGender,
      heroName: this.heroName,
      stageId: this.stageId,
      stageTitle: this.stage ? this.stage.title : `第 ${this.stageId + 1} 關`,
      turn: this.turn,
      gold: this.gold,
      clearedStages: Array.from(this.clearedStages),
      fallenAllies: Array.from(this.fallenAllies),
      convoy: this.convoy,
      chests: this.chests,
      worldHero: worldHeroPos,
      rosterIds: this.rosterIds,
      selectedDeployIds: this.selectedDeployIds,
      partyState: Array.from(this.partyState.entries()),
      units: this.units,
    };
    localStorage.setItem(`dforce_web_save_slot_${slot}`, JSON.stringify(data));
    localStorage.setItem("dforce_web_save_v2", JSON.stringify(data));
  }

  listSaveSlots(count = 6) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const raw = localStorage.getItem(`dforce_web_save_slot_${i}`);
      if (!raw) {
        out.push({ slot: i, empty: true });
      } else {
        try {
          const d = JSON.parse(raw);
          out.push({
            slot: i,
            empty: false,
            savedAt: d.savedAt || "",
            heroName: d.heroName || "主角",
            stageId: d.stageId || 0,
            stageTitle: d.stageTitle || `第 ${(d.stageId || 0) + 1} 關`,
            partyCount: (d.rosterIds || []).length || 6,
            gold: d.gold ?? 500,
          });
        } catch {
          out.push({ slot: i, empty: true });
        }
      }
    }
    return out;
  }

  hasSave() {
    if (localStorage.getItem("dforce_web_save_v2")) return true;
    for (let i = 0; i < 6; i++) {
      if (localStorage.getItem(`dforce_web_save_slot_${i}`)) return true;
    }
    return false;
  }

  loadFromLocalStorage(slot = null) {
    const raw = slot != null
      ? localStorage.getItem(`dforce_web_save_slot_${slot}`)
      : localStorage.getItem("dforce_web_save_v2");
    if (!raw) return false;
    const data = JSON.parse(raw);
    this.heroGender = data.heroGender || "male";
    this.heroName = data.heroName || "主角";
    this.gold = data.gold ?? 500;
    this.clearedStages = new Set(data.clearedStages || []);
    this.fallenAllies = new Set(data.fallenAllies || []);
    this.convoy = data.convoy || [36, 36];
    this.rosterIds = data.rosterIds || [1, 3, 21, 8, 5, 13];
    this.selectedDeployIds = data.selectedDeployIds || [this.getHeroCharId(), 3, 21, 8, 5, 13];
    this.partyState = new Map(data.partyState || []);
    this.loadStage(data.stageId || 0, this.selectedDeployIds);
    this.turn = data.turn || 1;
    if (Array.isArray(data.chests)) this.chests = data.chests;
    this.savedWorldHero = data.worldHero || null;
    if (Array.isArray(data.units) && data.units.length) {
      this.units = data.units;
      this.nextUid = Math.max(...this.units.map((u) => u.uid)) + 1;
    }
    return true;
  }
}
