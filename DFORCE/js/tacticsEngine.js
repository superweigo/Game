/**
 * DFORCE Web Remake - Core SRPG Tactics, Combat, Magic, Equipment, Drops & AI Engine
 * 100% aligned with DFORCE.ORI rules.json, CHARACTE.TAB, CHR_TYPE.TAB, and TMAP.BLK.
 */

const MOVE_TYPE_KEYS = [
  "1_infantry",
  "2_heavy_infantry",
  "3_cavalry_or_ranger",
  "4_flying",
  "5_aquatic",
];

// Map ally charId -> spell_learning_tables index from DFORCE.ORI (0..11)
const CHAR_SPELL_TABLE_MAP = {
  1: 0, // 男勇者
  2: 0, // 女勇者
  5: 1, // 羅伊 (僧侶)
  6: 2,
  7: 3,
  8: 4,
  9: 5,
  10: 6,
  11: 7,
  12: 8,
  13: 9,
  14: 10,
  25: 11, // 史拉米
};

export const TERRAIN_NAMES = [
  "平地", "草地", "道路", "森林", "丘陵", "高山", "淺灘", "深水", "城牆", "障礙",
];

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
      inventory: base.inventory.map((it) => ({ ...it })),
      spells: base.spells.map((sp) => ({ ...sp })),
    };
    this.partyState.set(charId, st);
    return st;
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
    if (!item) return false;
    const base = this.loader.charById.get(charId);
    if (!base) return true;
    const flags = base.equip_flags || [1, 1, 1, 1, 1, 1];
    const catIdx = { staff: 0, axe: 1, bow: 2, knife: 3, sword: 4, monster_or_special_weapon: 5 }[item.category];
    if (catIdx == null) return false;
    return flags[catIdx] === 1 || flags.every((f) => f === 0);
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
    const item = this.loader.itemById.get(entry.item_id);
    const price = item ? item.sell_price : 5;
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

    for (const eu of this.stage.units || []) {
      const cid = eu.resolved_char_id != null ? eu.resolved_char_id : 31;
      const pos = this._findFreePassableTile(eu.x, eu.y, 1);
      this.units.push(this._createUnit(cid, "enemy", pos.x, pos.y, eu.drop_item_id || 0));
    }

    if (!this.units.some((u) => u.faction === "enemy")) {
      const pos = this._findFreePassableTile(18, 18, 1);
      this.units.push(this._createUnit(31, "enemy", pos.x, pos.y, 36));
    }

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
      atkBuff: 0,
      defBuff: 0,
      sleepTurns: 0,
      silenceTurns: 0,
      blindTurns: 0,
      inventory: saved ? JSON.parse(JSON.stringify(saved.inventory)) : base.inventory.map((it) => ({ ...it })),
      spells: saved ? JSON.parse(JSON.stringify(saved.spells)) : base.spells.map((sp) => ({ ...sp })),
      dropItemId,
      rewardExp: faction === "enemy" ? Math.max(22, Math.min(120, Math.floor((base.exp_next_or_reward || 50) / 2) + base.level * 5)) : 0,
      rewardGold: faction === "enemy" ? Math.max(20, base.exp_next_or_reward || 35) : 0,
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
    const tid = this.getTileId(x, y);
    const mapping = this.map.battle_bg_mapping || [];
    const bg = mapping[tid % mapping.length];
    return bg && bg > 0 ? bg : 1 + (this.mapId % 20);
  }

  getEquippedWeapon(unit) {
    const eq = unit.inventory.find((it) => it.equipped);
    if (eq) return this.loader.itemById.get(eq.item_id) || null;
    const w = unit.inventory.find((it) => it.item_id >= 1 && it.item_id <= 35);
    return w ? this.loader.itemById.get(w.item_id) || null : null;
  }

  getAttackRange(unit) {
    const w = this.getEquippedWeapon(unit);
    return w ? Math.max(1, w.attack_range || 1) : 1;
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
    const r = Math.max(1, data.info.cast_range || 2);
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
    const r = Math.max(0, (aoeRadius || 1) - 1);
    const tiles = [];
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

  resolvePhysicalAttack(attacker, defender) {
    const events = [];
    const hit1 = this._calcPhysicalHit(attacker, defender);
    defender.hp = Math.max(0, defender.hp - hit1.damage);
    events.push({ type: "attack", attacker, defender, damage: hit1.damage, crit: hit1.crit, miss: hit1.miss, killed: defender.hp <= 0 });

    if (defender.hp <= 0) {
      defender.alive = false;
      this.addLog(`${attacker.name} 攻擊 ${defender.name} 造成 ${hit1.damage} 傷害並擊倒！`);
      if (attacker.faction === "ally") {
        // Enemy item drop!
        if (defender.dropItemId > 0) {
          const dropItem = this.loader.itemById.get(defender.dropItemId);
          if (dropItem) {
            if (attacker.inventory.length < 4) {
              attacker.inventory.push({ slot: attacker.inventory.length, item_id: dropItem.item_id, item_name: dropItem.name, equipped: false });
            } else {
              this.convoy.push(dropItem.item_id);
            }
            events.push({ type: "drop", unit: attacker, itemName: dropItem.name });
            this.addLog(`★ 獲得敵人掉落物「${dropItem.name}」！`);
          }
        }
        const lvUp = this.grantExp(attacker, defender.rewardExp, defender.rewardGold);
        if (lvUp) events.push({ type: "levelup", unit: attacker, gains: lvUp });
      }
    } else {
      this.addLog(hit1.miss ? `${attacker.name} 攻擊落空！` : `${attacker.name} 攻擊 ${defender.name} 造成 ${hit1.damage}${hit1.crit ? " (會心!)" : ""} 傷害。`);
      const dist = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
      if (defender.sleepTurns <= 0 && dist <= this.getAttackRange(defender)) {
        const hit2 = this._calcPhysicalHit(defender, attacker);
        attacker.hp = Math.max(0, attacker.hp - hit2.damage);
        events.push({ type: "counter", attacker: defender, defender: attacker, damage: hit2.damage, crit: hit2.crit, miss: hit2.miss, killed: attacker.hp <= 0 });
        if (attacker.hp <= 0) {
          attacker.alive = false;
          this.addLog(`${defender.name} 反擊 ${attacker.name} 造成 ${hit2.damage} 傷害並擊倒！`);
        } else {
          this.addLog(hit2.miss ? `${defender.name} 反擊落空！` : `${defender.name} 反擊 ${attacker.name} 造成 ${hit2.damage} 傷害。`);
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

  _calcPhysicalHit(att, def) {
    if (att.blindTurns > 0 && Math.random() < 0.45) {
      return { damage: 0, crit: false, miss: true };
    }
    const wAtt = this.getEquippedWeapon(att);
    const wDef = this.getEquippedWeapon(def);
    const effAtk = att.atk + (wAtt ? wAtt.atk_bonus : 0) + att.atkBuff;
    const terrainPct = this.getTerrainDefBonus(def.x, def.y, def.moveType);
    const effDef = Math.floor((def.def + (wDef ? wDef.def_bonus : 0) + def.defBuff) * (1 + terrainPct / 100));

    const crit = Math.random() < Math.min(0.25, 0.06 + (att.agi - def.agi) * 0.004);
    const variance = Math.floor(Math.random() * 5) - 2;
    let dmg = Math.max(1, effAtk - Math.floor(effDef / 2) + variance);
    if (crit) dmg = Math.floor(dmg * 1.5);
    return { damage: dmg, crit, miss: false };
  }

  resolveSpell(caster, spellId, level, tx, ty) {
    if (caster.silenceTurns > 0) return [];
    const data = this.getSpellLevelInfo(spellId, level);
    if (!data) return [];
    const { spell, info } = data;
    if (caster.mp < info.mp_cost) return [];

    caster.mp -= info.mp_cost;
    const aoeTiles = this.getAoeTiles(tx, ty, info.aoe_radius);
    const affected = aoeTiles.map((t) => this.getUnitAt(t.x, t.y)).filter(Boolean);

    const events = [];
    const isHeal = spell.effect_type.startsWith("heal") || spell.effect_type === "cure_status" || spell.effect_type.startsWith("buff");

    for (const target of affected) {
      if (isHeal && target.faction !== caster.faction) continue;
      if (!isHeal && target.faction === caster.faction) continue;

      if (spell.effect_type.startsWith("heal")) {
        const healAmt = 18 + level * 14 + Math.floor(caster.level * 1.5);
        const actual = Math.min(target.hpMax - target.hp, healAmt);
        target.hp += actual;
        events.push({ type: "heal", caster, target, spellId, spellName: spell.name, amount: actual });
        this.addLog(`${caster.name} 施展 ${spell.name}，${target.name} 恢復 ${actual} HP！`);
      } else if (spell.effect_type === "cure_status") {
        target.sleepTurns = 0; target.silenceTurns = 0; target.blindTurns = 0;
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
      } else if (spell.effect_type === "teleport") {
        // 魯拉: teleport caster to target passable empty tile
        if (!this.getUnitAt(tx, ty) && this.getMoveCost(tx, ty, caster.moveType) < 99) {
          caster.x = tx;
          caster.y = ty;
          events.push({ type: "buff", caster, target: caster, spellId, spellName: spell.name, text: "瞬間移動！" });
          this.addLog(`${caster.name} 施展 ${spell.name} 瞬間移動至 (${tx},${ty})！`);
        }
      } else if (spell.effect_type === "transform_dragon") {
        caster.atkBuff += 18;
        caster.defBuff += 14;
        events.push({ type: "buff", caster, target: caster, spellId, spellName: spell.name, text: "化身為龍！" });
        this.addLog(`${caster.name} 施展 ${spell.name} 化身為巨龍（攻+18 防+14）！`);
      } else if (spell.effect_type === "random_chaos") {
        const roll = Math.floor(Math.random() * 3);
        if (roll === 0) {
          caster.atkBuff += 15;
          events.push({ type: "buff", caster, target: caster, spellId, spellName: spell.name, text: "帕爾奔得：戰意爆發！" });
        } else if (roll === 1) {
          const dmg = 25 + Math.floor(Math.random() * 20);
          target.hp = Math.max(0, target.hp - dmg);
          const killed = target.hp <= 0;
          if (killed) target.alive = false;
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
        if (killed) target.alive = false;
        events.push({ type: "magic_dmg", caster, target, spellId, spellName: spell.name, damage: dmg, killed });
        this.addLog(`${caster.name} 施展 ${spell.name} 對 ${target.name} 造成 ${dmg} 傷害${killed ? "（即死！）" : ""}`);
      } else {
        const basePow = spell.spell_id === 3 ? 22 : spell.spell_id === 2 ? 18 : 15;
        const dmg = Math.max(4, basePow + level * 12 + Math.floor(caster.level * 1.2) + Math.floor(Math.random() * 6) - 2);
        target.hp = Math.max(0, target.hp - dmg);
        const killed = target.hp <= 0;
        if (killed) target.alive = false;
        events.push({ type: "magic_dmg", caster, target, spellId, spellName: spell.name, damage: dmg, killed });
        this.addLog(`${caster.name} 施展 ${spell.name} Lv${level} 對 ${target.name} 造成 ${dmg} 傷害${killed ? "並擊倒！" : ""}`);
        if (killed && caster.faction === "ally") {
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
    } else if (id === 44 || id === 45) {
      const gain = id === 45 ? unit.mpMax - unit.mp : Math.min(unit.mpMax - unit.mp, 20);
      unit.mp += gain;
      msg = `恢復 ${gain} MP`;
    } else if (id >= 46 && id <= 51) {
      if (id === 46) unit.atk += 3;
      else if (id === 47 || id === 48) unit.agi += 3;
      else if (id === 49) unit.def += 3;
      else if (id === 50) { unit.hpMax += 6; unit.hp += 6; }
      else if (id === 51) { unit.mpMax += 5; unit.mp += 5; }
      msg = `使用 ${entry.item_name}，能力永久提升！`;
    } else {
      unit.sleepTurns = 0; unit.silenceTurns = 0; unit.blindTurns = 0;
      msg = `使用 ${entry.item_name}`;
    }

    unit.inventory.splice(slotIdx, 1);
    unit.acted = true;
    this.addLog(`${unit.name} ${msg}`);
    return msg;
  }

  grantExp(unit, expGain, goldGain = 0) {
    this.gold += goldGain;
    unit.exp += expGain;
    let gains = null;
    while (unit.exp >= 100 && unit.level < 99) {
      unit.exp -= 100;
      unit.level += 1;
      const dHp = 3 + Math.floor(Math.random() * 4);
      const dMp = unit.mpMax > 0 ? 1 + Math.floor(Math.random() * 3) : 0;
      const dAtk = 1 + Math.floor(Math.random() * 3);
      const dDef = 1 + Math.floor(Math.random() * 2);
      const dAgi = 1 + Math.floor(Math.random() * 2);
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
        if (u.sleepTurns > 0) u.sleepTurns--;
        if (u.silenceTurns > 0) u.silenceTurns--;
        if (u.blindTurns > 0) u.blindTurns--;
      }
    }
  }

  startPlayerPhase() {
    this.turn += 1;
    this.phase = "player";
    for (const u of this.units) {
      if (u.faction === "ally" && u.alive) {
        u.acted = false; u.moved = false;
        u.prevX = u.x; u.prevY = u.y;
        if (u.sleepTurns > 0) u.sleepTurns--;
        if (u.silenceTurns > 0) u.silenceTurns--;
        if (u.blindTurns > 0) u.blindTurns--;
      }
    }
    this.addLog(`--- 第 ${this.turn} 回合：我方行動 ---`);
  }

  decideEnemyAction(enemy) {
    if (!enemy.alive || enemy.sleepTurns > 0) return { action: "wait" };
    const allies = this.units.filter((u) => u.alive && u.faction === "ally");
    const peers = this.units.filter((u) => u.alive && u.faction === "enemy");
    if (!allies.length) return { action: "wait" };

    const { reachable, parent } = this.computeMoveRange(enemy);
    const atkRange = this.getAttackRange(enemy);

    // Check usable spells (heal wounded peer OR cast offensive spell on ally)
    const usableSpells = enemy.silenceTurns > 0
      ? []
      : (enemy.spells || [])
          .map((sp) => ({ sp, data: this.getSpellLevelInfo(sp.spell_id, sp.level) }))
          .filter((x) => x.data && enemy.mp >= x.data.info.mp_cost);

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
      // 1. Evaluate physical attack / advance
      let score = -minDist * 10 + terrainDef * 0.2;
      if (attackableTarget) score += 500 + (attackableTarget.hpMax - attackableTarget.hp) * 2;
      if (score > bestScore) {
        bestScore = score;
        bestMove = tile;
        bestAction = attackableTarget ? "attack" : "move";
        bestTarget = attackableTarget;
        bestSpellPlan = null;
      }

      // 2. Evaluate spellcasting from this tile
      for (const { sp, data } of usableSpells) {
        const isHeal = data.spell.effect_type.startsWith("heal");
        const isDmg = data.spell.effect_type.startsWith("damage") || data.spell.effect_type === "instant_death";
        const r = Math.max(1, data.info.cast_range || 2);
        if (isHeal) {
          const wounded = peers.find((p) => p.hp < p.hpMax * 0.55 && Math.abs(p.x - tile.x) + Math.abs(p.y - tile.y) <= r);
          if (wounded) {
            const spScore = 620 + (wounded.hpMax - wounded.hp) * 2;
            if (spScore > bestScore) {
              bestScore = spScore;
              bestMove = tile;
              bestAction = "spell";
              bestTarget = wounded;
              bestSpellPlan = { spellId: sp.spell_id, level: sp.level, name: sp.spell_name, tx: wounded.x, ty: wounded.y };
            }
          }
        } else if (isDmg) {
          const tgt = allies.find((a) => Math.abs(a.x - tile.x) + Math.abs(a.y - tile.y) <= r);
          if (tgt) {
            const spScore = 580 + sp.level * 30 + (tgt.hpMax - tgt.hp) * 2;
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

  _checkBattleEnd() {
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
      for (const u of this.units) {
        if (u.faction === "ally") {
          const st = this.getOrInitAllyState(u.charId);
          Object.assign(st, {
            level: u.level, exp: u.exp, hp: u.hpMax, hpMax: u.hpMax,
            mp: u.mpMax, mpMax: u.mpMax, atk: u.atk, def: u.def, agi: u.agi,
            move: u.move, inventory: u.inventory, spells: u.spells,
          });
        }
      }
      this.addLog("★ 勝利！所有敵軍已被擊退！");
    } else if (!alliesAlive) {
      this.phase = "defeat";
      this.addLog("✖ 我方全滅……戰敗！");
    }
  }

  addLog(msg) {
    this.combatLog.unshift(msg);
    if (this.combatLog.length > 30) this.combatLog.pop();
  }

  saveToLocalStorage(slot = 0) {
    const data = {
      savedAt: new Date().toLocaleString("zh-TW"),
      heroGender: this.heroGender,
      heroName: this.heroName,
      stageId: this.stageId,
      stageTitle: this.stage ? this.stage.title : `第 ${this.stageId + 1} 關`,
      turn: this.turn,
      gold: this.gold,
      clearedStages: Array.from(this.clearedStages),
      convoy: this.convoy,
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
    this.convoy = data.convoy || [36, 36];
    this.rosterIds = data.rosterIds || [1, 3, 21, 8, 5, 13];
    this.selectedDeployIds = data.selectedDeployIds || [this.getHeroCharId(), 3, 21, 8, 5, 13];
    this.partyState = new Map(data.partyState || []);
    this.loadStage(data.stageId || 0, this.selectedDeployIds);
    this.turn = data.turn || 1;
    if (Array.isArray(data.units) && data.units.length) {
      this.units = data.units;
      this.nextUid = Math.max(...this.units.map((u) => u.uid)) + 1;
    }
    return true;
  }
}
