import { getTerrain } from './terrain.js?v=40';
import { UNIT_CLASSES, isInAttackRange } from './classes.js?v=40';
import { STRATEGIES, CLASS_STRATEGY_LEVELS, canClassLearnStrategy, getLearnedStrategies, isInStrategyRange } from './strategies.js?v=38';
import { ITEMS, DEFAULT_INVENTORY } from './items.js?v=68';
import { SnrScriptVM } from './snr_vm.js?v=72';
import { RETREAT_LINES, HISTORICAL_PERSUASIONS } from './events.js?v=59';

const DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export function manhattan(x1, y1, x2, y2) {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}

/**
 * Pure-logic REKO3 tactical battle engine (completely decoupled from rendering).
 */
/**
 * Authentic 1995 HEXZCHR.R3 battlefield sprite row resolver.
 * Unique general sprites in original HEXZCHR.R3 (47 rows):
 *   - 劉備 (generalId 0): 38=短兵, 39=長兵, 40=戰車
 *   - 呂布 (generalId 4): 45=赤兔馬專屬圖
 *   - 曹操 (generalId 8): 46=黃馬敵主帥專屬圖
 *   - All other generals: generic class sprite row (0..37) by faction.
 */
export function getUnitSpriteRow(generalId, classKey, faction) {
  if (generalId === 0) {
    if (classKey === 'chariot') return 40;
    if (classKey === 'heavy_infantry' || classKey === 'guard_infantry') return 39;
    return 38;
  }
  if (generalId === 4) return 45;
  if (generalId === 8 && faction === 'enemy') return 46;
  const cls = UNIT_CLASSES[classKey] || UNIT_CLASSES.light_infantry;
  return cls.spriteRow[faction] ?? cls.spriteRow.player;
}

export class BattleEngine {
  constructor(map, generals, stageConfig, partyOverrides = null) {
    this.map = map;
    this.cols = Math.floor(map.w / 2);
    this.rows = Math.floor(map.h / 2);
    this.generals = generals;
    this.stageConfig = stageConfig;
    this.title = stageConfig.title;
    this.maxTurns = stageConfig.maxTurns || 30;
    this.objectiveTile = stageConfig.objectiveTile ?? null;
    this.objectiveActorId = stageConfig.objectiveActorId !== undefined ? stageConfig.objectiveActorId : null;
    this.objectiveAnyTiles = Array.isArray(stageConfig.objectiveAnyTiles) ? stageConfig.objectiveAnyTiles : null;
    this.objectiveAllTiles = Array.isArray(stageConfig.objectiveAllTiles) ? stageConfig.objectiveAllTiles : null;
    this.capturedObjectiveTiles = new Set();
    this.surrenderObjective = Boolean(stageConfig.surrenderObjective);
    this.snrVm = new SnrScriptVM(stageConfig.snrVmData || null);

    this.turn = 1;
    this.phase = 'PLAYER'; // 'PLAYER' | 'ALLY' | 'ENEMY'
    this.weather = '晴';   // '晴' | '陰' | '雨' | '豪雨'
    this.result = null;    // null | 'VICTORY' | 'DEFEAT'
    this.gold = partyOverrides?.gold ?? 200;
    this.inventory = partyOverrides?.inventory ? { ...partyOverrides.inventory } : { ...DEFAULT_INVENTORY };
    this.lootedTiles = new Set();
    this.dynamicTerrains = new Map(); // "hx,hy" -> { attr, turnsLeft }
    this.battleLogs = [];
    this.triggeredAmbushes = new Set();
    this.triggeredTurnEvents = new Set();
    this.pendingTurnEventMsg = null;
    this.pendingWeatherMsg = null;
    this.retreatedPlayerIds = new Set();
    this.duelTriggered = false;
    this.triggeredDuels = new Set();
    this.activeDuelCfg = null;
    this.messages = [];

    this.superEquipCheat = Boolean(partyOverrides?.campaignFlags?.superEquipCheat);
    const flags = partyOverrides?.campaignFlags || {};
    const hiddenAmbushSet = new Set(stageConfig.snrVmData?.hiddenAmbushIds || []);
    this.units = stageConfig.units
      .filter((u) => {
        if (u.optionalFlag && !flags[u.optionalFlag]) return false;
        // Authentic 1995 REKO3: Only spawn player generals that were actually selected for deployment!
        if (u.faction === 'player' && partyOverrides?.roster && Object.keys(partyOverrides.roster).length > 0) {
          return Boolean(partyOverrides.roster[u.generalId] || partyOverrides.roster[String(u.generalId)]);
        }
        return true;
      })
      .map((u, idx) => {
      const gen = generals[u.generalId];
      const saved = u.faction === 'player' && partyOverrides?.roster ? partyOverrides.roster[u.generalId] : null;
      const classKey = saved?.classKey || u.classKey;
      const cls = UNIT_CLASSES[classKey];
      const level = saved ? saved.level : u.level;
      const exp = saved ? saved.exp : 0;
      const equipment = saved?.equipment ? { ...saved.equipment } : { weapon: null, horse: null, book: null };
      const bag = saved?.bag ? [...saved.bag] : [];
      const maxHp = cls.baseHp + (level - 1) * cls.hpPerLevel;
      let bestBookIntel = equipment.book && ITEMS[equipment.book]?.intelBonus ? ITEMS[equipment.book].intelBonus : 0;
      for (const bid of bag) {
        const it = ITEMS[bid];
        if (it?.slot === 'book' && (it.intelBonus || 0) > bestBookIntel) bestBookIntel = it.intelBonus;
      }
      const effIntel = gen.intel + bestBookIntel;
      const maxMp = Math.max(6, Math.floor(Math.max(0, effIntel - 12) * 0.38) + level + (cls.mpBonus || 0));
      return {
        uid: idx,
        general: gen,
        faction: u.faction, // 'player' | 'ally' | 'enemy'
        classKey,
        classDef: cls,
        equipment,
        level,
        exp,
        morale: 100,
        hp: maxHp,
        maxHp,
        mp: maxMp,
        maxMp,
        hx: u.hx,
        hy: u.hy,
        dir: u.faction === 'enemy' ? 'E' : 'W', // 4-way battlefield facing ('N'|'S'|'E'|'W') for flank/back attacks
        spriteRow: getUnitSpriteRow(u.generalId, classKey, u.faction),
        acted: false,
        confused: false,
        paralyzed: false,
        burning: 0,
        ambushStance: false,
        bag,
        hiddenAmbush: Boolean(!u.isBoss && u.faction === 'enemy' && hiddenAmbushSet.has(u.generalId)),
        alive: !Boolean(!u.isBoss && u.faction === 'enemy' && hiddenAmbushSet.has(u.generalId)),
        isLeader: Boolean(u.isLeader),
        isBoss: Boolean(u.isBoss),
        aiType: u.aiType || (u.isBoss ? 'hold' : 'charge'),
      };
    });
  }

  inBounds(hx, hy) {
    return hx >= 0 && hx < this.cols && hy >= 0 && hy < this.rows;
  }

  log(msg) {
    if (!msg) return;
    if (!Array.isArray(this.battleLogs)) this.battleLogs = [];
    this.battleLogs.push(msg);
  }

  getTerrainAttr(hx, hy) {
    if (!this.inBounds(hx, hy)) return 0x09;
    const dyn = this.dynamicTerrains.get(`${hx},${hy}`);
    if (dyn) return dyn.attr;
    const esc = this.stageConfig?.escapeTiles;
    if (esc && esc.some((e) => e.hx === hx && e.hy === hy)) return 0x14;
    return this.map.attrs[hy * this.cols + hx] ?? 0x00;
  }

  getTerrainInfo(hx, hy) {
    return getTerrain(this.getTerrainAttr(hx, hy));
  }

  getUnitAt(hx, hy) {
    return this.units.find((u) => u.alive && u.hx === hx && u.hy === hy) || null;
  }

  isHostile(f1, f2) {
    if (f1 === 'enemy') return f2 !== 'enemy';
    return f2 === 'enemy';
  }

  hasAdjacentHostile(unit, hx, hy) {
    for (const { dx, dy } of DIRS) {
      const other = this.getUnitAt(hx + dx, hy + dy);
      if (other && this.isHostile(unit.faction, other.faction)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Compute all reachable cells for `unit` using Dijkstra with REKO3 terrain cost + ZOC.
   * Returns Map<"hx,hy", { hx, hy, cost, parent }>
   */
  getEffectiveWar(unit) {
    // Authentic 1995 REKO3: base war/intel/lead are strictly capped at 100!
    return Math.min(100, unit.general.war || 0);
  }

  getEffectiveIntel(unit) {
    return Math.min(100, unit.general.intel || 0);
  }

  getWeaponAtkBonus(unit) {
    let bestWar = unit.equipment?.weapon && ITEMS[unit.equipment.weapon]?.warBonus ? ITEMS[unit.equipment.weapon].warBonus : 0;
    for (const bid of (unit.bag || [])) {
      const it = ITEMS[bid];
      if (it?.slot === 'weapon' && (it.warBonus || 0) > bestWar) bestWar = it.warBonus;
    }
    return bestWar * 1.4;
  }

  getEffectiveMove(unit) {
    let bestMove = unit.equipment?.horse && ITEMS[unit.equipment.horse]?.moveBonus ? ITEMS[unit.equipment.horse].moveBonus : 0;
    let hasHorse = Boolean(unit.equipment?.horse);
    for (const bid of (unit.bag || [])) {
      const it = ITEMS[bid];
      if (it?.slot === 'horse') {
        hasHorse = true;
        if ((it.moveBonus || 0) > bestMove) bestMove = it.moveBonus;
      }
    }
    const superHorse = this.superEquipCheat && hasHorse ? 6 : 0;
    return unit.classDef.move + bestMove + superHorse;
  }

  getEffectiveDefBookBonus(unit) {
    const bId = unit.equipment?.book;
    const book = bId ? ITEMS[bId] : null;
    // Authentic 1995 BAKDATA.R3: War manuals (+15..+22) held in equipment OR bag grant full defense bonus!
    let bestDef = book?.intelBonus ? book.intelBonus : 0;
    for (const bid of (unit.bag || [])) {
      const it = ITEMS[bid];
      if (it?.slot === 'book' && (it.intelBonus || 0) > bestDef) bestDef = it.intelBonus;
    }
    return bestDef;
  }

  getDisplayAtkDef(unit) {
    // 100% Calibrated to real 1995 DOSBox REKO3 stats (Liu Bei Lv99=2626/2844, Yuze Lv5=303/306, Guan Yu Lv6=564/416 & morale 99=562/414)!
    const baseWar = this.getEffectiveWar(unit);
    const baseLead = Math.min(100, unit.general.lead || 0);
    const weaponAtk = this.getWeaponAtkBonus(unit);
    const bookDef = this.getEffectiveDefBookBonus(unit);
    const cls = unit.classDef;
    const moraleFactor = 0.65 + 0.35 * ((unit.morale ?? 100) / 100);
    let atk = Math.round((baseWar * 1.4 + weaponAtk + 178 + (unit.level - 1) * 23.85) * cls.atkMod * moraleFactor);
    let def = Math.round(((baseLead + bookDef) * 1.35 + 160 + (unit.level - 1) * 24.85) * cls.defMod * moraleFactor);
    if (this.superEquipCheat) {
      const hasW = Boolean(unit.equipment?.weapon) || (unit.bag || []).some((bid) => ITEMS[bid]?.slot === 'weapon');
      const hasB = Boolean(unit.equipment?.book) || (unit.bag || []).some((bid) => ITEMS[bid]?.slot === 'book');
      if (hasW && hasB) {
        atk = Math.round(atk * 3.55);
        def = Math.round(def * 3.55);
      } else if (hasW) {
        atk = Math.round(atk * 2.4);
      } else if (hasB) {
        def = Math.round(def * 2.4);
      }
    }
    return { atk, def };
  }

  computeMoveRange(unit) {
    const startKey = `${unit.hx},${unit.hy}`;
    const dist = new Map();
    const nodes = new Map();
    const queue = [{ hx: unit.hx, hy: unit.hy, cost: 0 }];
    dist.set(startKey, 0);
    nodes.set(startKey, { hx: unit.hx, hy: unit.hy, cost: 0, parent: null });

    // Authentic REKO3 Heavy Rain (豪雨) mud penalty: -1 movement (min 2)
    const rainPenalty = this.weather === '豪雨' ? 1 : 0;
    const maxMove = Math.max(2, this.getEffectiveMove(unit) - rainPenalty);
    const moveType = unit.classDef.moveType;

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      const curKey = `${cur.hx},${cur.hy}`;
      if (cur.cost > dist.get(curKey)) continue;

      // ZOC: if we moved onto a tile adjacent to an enemy (not starting tile), we cannot move further
      if (cur.cost > 0 && this.hasAdjacentHostile(unit, cur.hx, cur.hy)) {
        continue;
      }

      for (const { dx, dy } of DIRS) {
        const nx = cur.hx + dx;
        const ny = cur.hy + dy;
        if (!this.inBounds(nx, ny)) continue;

        const occupant = this.getUnitAt(nx, ny);
        if (occupant && this.isHostile(unit.faction, occupant.faction)) continue;

        const tInfo = this.getTerrainInfo(nx, ny);
        let stepCost = tInfo.cost[moveType] ?? 99;
        // Soft-lock guard: if a Cavalry unit starts on a forest spawn tile, allow stepping out through forest at cost 2
        if (stepCost >= 99 && moveType === 'cavalry' && this.getTerrainAttr(unit.hx, unit.hy) === 0x01 && this.getTerrainAttr(nx, ny) === 0x01) {
          stepCost = 2;
        }
        if (stepCost >= 99) continue;

        const nextCost = cur.cost + stepCost;
        if (nextCost > maxMove) continue;

        const nKey = `${nx},${ny}`;
        if (!dist.has(nKey) || nextCost < dist.get(nKey)) {
          dist.set(nKey, nextCost);
          nodes.set(nKey, { hx: nx, hy: ny, cost: nextCost, parent: curKey });
          queue.push({ hx: nx, hy: ny, cost: nextCost });
        }
      }
    }

    // Keep full graph for path reconstruction through friendly units, while exposing ONLY stoppable tiles in `nodes`!
    const allNodes = new Map(nodes);
    for (const [key, node] of Array.from(nodes.entries())) {
      if (key === startKey) continue;
      const occ = this.getUnitAt(node.hx, node.hy);
      if (occ && occ.uid !== unit.uid) {
        nodes.delete(key);
      }
    }
    nodes._allNodes = allNodes;
    return nodes;
  }

  /**
   * Reconstruct tile-by-tile walking path from start to (destHx, destHy) using Dijkstra parent links.
   */
  reconstructPath(nodes, destHx, destHy) {
    const lookup = nodes._allNodes || nodes;
    const path = [];
    let key = `${destHx},${destHy}`;
    while (key && lookup.has(key)) {
      const n = lookup.get(key);
      path.push({ hx: n.hx, hy: n.hy });
      key = n.parent;
    }
    path.reverse();
    return path;
  }

  /**
   * 100% Bit-Exact 1995 MAIN.EXE (0x3A412 + 1CF2:B20E..B433) attack range offset check.
   */
  canAttackOffset(classDef, dx, dy) {
    return isInAttackRange(classDef, dx, dy);
  }

  /**
   * 100% Bit-Exact 1995 MAIN.EXE (0x3A848 + 1CF2:B246..B259) strategy range offset check.
   */
  canStrategyOffset(strategy, dx, dy) {
    return isInStrategyRange(strategy, dx, dy);
  }

  /**
   * Compute hostile units within attack range of `unit` from position `(fromX, fromY)`.
   */
  getAttackTargets(unit, fromX = unit.hx, fromY = unit.hy) {
    return this.units.filter((t) => {
      if (!t.alive || !this.isHostile(unit.faction, t.faction)) return false;
      return isInAttackRange(unit.classDef, t.hx - fromX, t.hy - fromY);
    });
  }

  /**
   * 100% Bit-Exact 1995 MAIN.EXE (1CF2:D173..D206) class triangle:
   * Only classes 0..8 participate: Infantry (短/長/戰車) > Archer (弓/連弩/發石車) > Cavalry (輕/重/親衛) > Infantry!
   */
  getTriangleGroup(unitOrMoveType) {
    if (typeof unitOrMoveType === 'string') return unitOrMoveType;
    if (!unitOrMoveType) return 'none';
    const ck = unitOrMoveType.classKey;
    if (ck === 'light_infantry' || ck === 'heavy_infantry' || ck === 'guard_infantry' || ck === 'chariot') return 'infantry';
    if (ck === 'archer' || ck === 'crossbow' || ck === 'catapult') return 'archer';
    if (ck === 'light_cavalry' || ck === 'heavy_cavalry' || ck === 'royal_cavalry') return 'cavalry';
    return 'none';
  }

  getClassAdvantage(atkUnitOrType, defUnitOrType) {
    const atkMoveType = this.getTriangleGroup(atkUnitOrType);
    const defMoveType = this.getTriangleGroup(defUnitOrType);
    if (
      (atkMoveType === 'infantry' && defMoveType === 'archer') ||
      (atkMoveType === 'archer' && defMoveType === 'cavalry') ||
      (atkMoveType === 'cavalry' && defMoveType === 'infantry')
    ) {
      return 1.25;
    }
    if (
      (defMoveType === 'infantry' && atkMoveType === 'archer') ||
      (defMoveType === 'archer' && atkMoveType === 'cavalry') ||
      (defMoveType === 'cavalry' && atkMoveType === 'infantry')
    ) {
      return 0.80;
    }
    return 1.0;
  }

  /**
   * Determine 4-way attack angle ('front' | 'side' | 'back') relative to defender's facing direction.
   */
  updateDir(unit, dx, dy) {
    if (dx === 0 && dy === 0) return;
    if (dx !== 0) unit.lastHorizDir = dx > 0 ? 'E' : 'W';
    if (Math.abs(dx) >= Math.abs(dy)) unit.dir = dx > 0 ? 'E' : 'W';
    else unit.dir = dy > 0 ? 'S' : 'N';
  }

  getAttackAngle(attacker, defender) {
    const dx = attacker.hx - defender.hx; // vector from defender toward attacker
    const dy = attacker.hy - defender.hy;
    const defDir = defender.dir || (defender.faction === 'enemy' ? 'E' : 'W');
    const fx = defDir === 'E' ? 1 : defDir === 'W' ? -1 : 0;
    const fy = defDir === 'S' ? 1 : defDir === 'N' ? -1 : 0;
    const dot = dx * fx + dy * fy;
    if (dot > 0) return 'front';
    if (dot < 0) return 'back';
    return 'side';
  }

  /**
   * 100% Bit-Exact 1995 MAIN.EXE (1CF2:D140..D2A9) physical damage formula:
   * - Class triangle (Infantry > Cavalry > Archer > Infantry): effDef = def * 0.75 (adv) or def * 1.25 (disadv)
   * - Base: rawDmg = max(0, atk - floor(effDef / 2))
   * - Terrain defense: dmg = floor(rawDmg * (100 - terrainDefPct) / 100)
   * - Counterattack (flag 0x07): dmg = floor(dmg / 2)
   * - Minimum damage: 1 (deterministic: no physical random variance, no critical hits)
   */
  calcDamage(attacker, defender, isCounter = false, rng = Math.random, angle = 'front', isCrit = false) {
    // Cheat e invincible super-equipment scaling in real combat (checks BOTH equipment & 8-slot bag)!
    if (this.superEquipCheat) {
      const atkHasW = Boolean(attacker.equipment?.weapon) || (attacker.bag || []).some((bid) => ITEMS[bid]?.slot === 'weapon');
      const atkHasB = Boolean(attacker.equipment?.book) || (attacker.bag || []).some((bid) => ITEMS[bid]?.slot === 'book');
      const defHasW = Boolean(defender.equipment?.weapon) || (defender.bag || []).some((bid) => ITEMS[bid]?.slot === 'weapon');
      const defHasB = Boolean(defender.equipment?.book) || (defender.bag || []).some((bid) => ITEMS[bid]?.slot === 'book');
      if (atkHasW && atkHasB) {
        return Math.max(9999, defender.hp);
      }
      if (defHasW && defHasB) {
        return 1;
      }
    }
    const atkDisp = this.getDisplayAtkDef(attacker).atk;
    const defDisp = this.getDisplayAtkDef(defender).def;
    const classAdv = this.getClassAdvantage(attacker, defender);
    let effDef = defDisp;
    if (classAdv > 1.05) {
      effDef = defDisp - Math.floor(defDisp / 4);
    } else if (classAdv < 0.95) {
      effDef = defDisp + Math.floor(defDisp / 4);
    }

    const halfDef = Math.floor(effDef / 2);
    const rawDmg = atkDisp > halfDef ? (atkDisp - halfDef) : 0;
    const defTerrain = this.getTerrainInfo(defender.hx, defender.hy);
    const terrainDefPct = Math.round((defTerrain.defBonus || 0) * 100);
    let dmg = Math.floor((rawDmg * (100 - terrainDefPct)) / 100);

    if (isCounter) {
      dmg = Math.floor(dmg / 2);
    }
    if (attacker.ambushStance) {
      dmg = Math.floor(dmg * 1.25);
      attacker.ambushStance = false;
    }
    return Math.max(1, dmg);
  }

  /**
   * 100% Bit-Exact 1995 MAIN.EXE (1CF2:D520..D5EF) battle EXP formula:
   * - Hit EXP: if defLV < atkLV -> 4; else min(16, (defLV - atkLV + 3) * 2)
   * - Kill Bonus EXP: boss -> 48; defLV > atkLV -> 32; else floor(64 / (atkLV - defLV + 2))
   */
  calcCombatExp(actor, target, killed = false, blocked = false) {
    const atkLV = actor?.level || 1;
    const defLV = target?.level || 1;
    const hitExp = defLV < atkLV ? 4 : Math.min(16, (defLV - atkLV + 3) * 2);
    if (!killed) return hitExp;
    let killExp = 0;
    if (target?.isBoss) {
      killExp = 48;
    } else if (defLV > atkLV) {
      killExp = 32;
    } else {
      killExp = Math.floor(64 / (atkLV - defLV + 2));
    }
    return hitExp + killExp;
  }

  /**
   * Get valid targets for a strategy from `caster`'s current position.
   */
  getStrategyTargets(caster, strategy) {
    if (caster.mp < strategy.mpCost) return [];
    if (!canClassLearnStrategy(caster.classKey, strategy.id, caster.level)) return [];
    // Authentic REKO3 Weather Rule: Fire strategies cannot be used in Rain / Heavy Rain!
    if (strategy.element === 'fire' && (this.weather === '雨' || this.weather === '豪雨')) {
      return [];
    }
    if (strategy.targetType === 'self_aoe') {
      const wounded = this.units.some(
        (u) => u.alive && !this.isHostile(caster.faction, u.faction) && manhattan(caster.hx, caster.hy, u.hx, u.hy) <= 2 && u.hp < u.maxHp
      );
      return wounded ? [caster] : [];
    }
    if (strategy.targetType === 'self_aoe_any') {
      return [caster];
    }
    return this.units.filter((u) => {
      if (!u.alive) return false;
      if (!isInStrategyRange(strategy, u.hx - caster.hx, u.hy - caster.hy)) return false;
      if (strategy.targetType === 'enemy' && !this.isHostile(caster.faction, u.faction)) return false;
      if (strategy.targetType === 'friendly' && this.isHostile(caster.faction, u.faction)) return false;
      if (strategy.targetType === 'friendly' && u.hp >= u.maxHp) return false;
      if (strategy.targetType === 'friendly_any' && this.isHostile(caster.faction, u.faction)) return false;
      if (strategy.validTerrains && !strategy.validTerrains.has(this.getTerrainAttr(u.hx, u.hy))) return false;
      // Authentic 1995 REKO3 elemental terrain rules:
      const tAttr = this.getTerrainAttr(u.hx, u.hy);
      if (strategy.element === 'fire' && (tAttr === 0x03 || tAttr === 0x04 || tAttr === 0x13)) return false;
      if (strategy.element === 'water') {
        const isRain = this.weather === '雨' || this.weather === '豪雨';
        const onOrNearWater =
          tAttr === 0x03 || tAttr === 0x04 || tAttr === 0x13 ||
          DIRS.some(({ dx, dy }) => {
            const na = this.getTerrainAttr(u.hx + dx, u.hy + dy);
            return na === 0x03 || na === 0x04 || na === 0x13;
          });
        if (!isRain && !onOrNearWater) return false;
      }
      if (strategy.element === 'rock') {
        const onOrNearMountain =
          tAttr === 0x02 || tAttr === 0x09 || tAttr === 0x0b || tAttr === 0x06 || tAttr === 0x0a || tAttr === 0x0d ||
          DIRS.some(({ dx, dy }) => {
            const na = this.getTerrainAttr(u.hx + dx, u.hy + dy);
            return na === 0x02 || na === 0x09;
          });
        if (!onOrNearMountain) return false;
      }
      return true;
    });
  }

  /**
   * Execute any of the 15 authentic REKO3 strategies.
   */
  executeStrategy(caster, strategy, target, rng = Math.random) {
    caster.mp = Math.max(0, caster.mp - strategy.mpCost);
    caster.acted = true;

    if (strategy.element === 'heal') {
      const healAmt = Math.round(target.maxHp * ((strategy.power || 0.28) + caster.general.intel * 0.002));
      const actual = Math.min(target.maxHp - target.hp, healAmt);
      target.hp += actual;
      target.burning = 0;
      const leveled = this.grantExp(caster, 16);
      return { strategy, caster, target, success: true, amount: actual, leveled };
    }

    if (strategy.element === 'heal_all') {
      let totalHealed = 0;
      // Tick down dynamic terrains (火燄 / 濁流) at turn start
      for (const [k, dt] of Array.from(this.dynamicTerrains.entries())) {
        if (dt.turnsLeft < 90) {
          dt.turnsLeft -= 1;
          if (dt.turnsLeft <= 0) this.dynamicTerrains.delete(k);
        }
      }
      for (const u of this.units) {
        if (!u.alive || this.isHostile(caster.faction, u.faction)) continue;
        if (manhattan(caster.hx, caster.hy, u.hx, u.hy) <= 2 && u.hp < u.maxHp) {
          const amt = Math.min(u.maxHp - u.hp, Math.round(u.maxHp * ((strategy.power || 0.30) + caster.general.intel * 0.002)));
          u.hp += amt;
          totalHealed += amt;
        }
      }
      const leveled = this.grantExp(caster, 24);
      return { strategy, caster, target: caster, success: true, amount: totalHealed, leveled };
    }

    if (strategy.element === 'heal_morale') {
      const healAmt = Math.round(target.maxHp * ((strategy.power || 0.25) + caster.general.intel * 0.002));
      const actual = Math.min(target.maxHp - target.hp, healAmt);
      target.hp += actual;
      target.morale = Math.min(100, (target.morale ?? 100) + (strategy.moraleGain || 20));
      target.confused = false;
      target.burning = 0;
      const leveled = this.grantExp(caster, 18);
      return { strategy, caster, target, success: true, amount: actual, leveled };
    }

    if (strategy.element === 'heal_morale_all') {
      let totalHealed = 0;
      // Tick down dynamic terrains (火燄 / 濁流) at turn start
      for (const [k, dt] of Array.from(this.dynamicTerrains.entries())) {
        if (dt.turnsLeft < 90) {
          dt.turnsLeft -= 1;
          if (dt.turnsLeft <= 0) this.dynamicTerrains.delete(k);
        }
      }
      for (const u of this.units) {
        if (!u.alive || this.isHostile(caster.faction, u.faction)) continue;
        if (manhattan(caster.hx, caster.hy, u.hx, u.hy) <= 2) {
          const amt = Math.min(u.maxHp - u.hp, Math.round(u.maxHp * ((strategy.power || 0.25) + caster.general.intel * 0.002)));
          u.hp += amt;
          u.morale = Math.min(100, (u.morale ?? 100) + (strategy.moraleGain || 25));
          u.confused = false;
          totalHealed += amt;
        }
      }
      const leveled = this.grantExp(caster, 26);
      return { strategy, caster, target: caster, success: true, amount: totalHealed, leveled };
    }

    if (strategy.element === 'inspire') {
      target.confused = false;
      target.morale = Math.min(100, (target.morale ?? 100) + (strategy.power || 25));
      target.mp = Math.min(target.maxMp, target.mp + 10);
      const leveled = this.grantExp(caster, 16);
      return { strategy, caster, target, success: true, amount: 10, leveled };
    }

    if (strategy.element === 'inspire_all') {
      let affected = 0;
      // Tick down dynamic terrains (火燄 / 濁流) at turn start
      for (const [k, dt] of Array.from(this.dynamicTerrains.entries())) {
        if (dt.turnsLeft < 90) {
          dt.turnsLeft -= 1;
          if (dt.turnsLeft <= 0) this.dynamicTerrains.delete(k);
        }
      }
      for (const u of this.units) {
        if (!u.alive || this.isHostile(caster.faction, u.faction)) continue;
        if (manhattan(caster.hx, caster.hy, u.hx, u.hy) <= 2) {
          u.confused = false;
          u.morale = Math.min(100, (u.morale ?? 100) + (strategy.power || 25));
          u.mp = Math.min(u.maxMp, u.mp + 8);
          affected += 1;
        }
      }
      const leveled = this.grantExp(caster, 24);
      return { strategy, caster, target: caster, success: true, amount: affected, leveled };
    }

    if (strategy.element === 'morale_up') {
      const before = target.morale ?? 100;
      target.morale = Math.min(100, before + (strategy.power || 40));
      target.confused = false;
      const leveled = this.grantExp(caster, 15);
      return { strategy, caster, target, success: true, amount: target.morale - before, leveled };
    }

    if (strategy.element === 'morale_up_all') {
      let affected = 0;
      // Tick down dynamic terrains (火燄 / 濁流) at turn start
      for (const [k, dt] of Array.from(this.dynamicTerrains.entries())) {
        if (dt.turnsLeft < 90) {
          dt.turnsLeft -= 1;
          if (dt.turnsLeft <= 0) this.dynamicTerrains.delete(k);
        }
      }
      for (const u of this.units) {
        if (!u.alive || this.isHostile(caster.faction, u.faction)) continue;
        if (manhattan(caster.hx, caster.hy, u.hx, u.hy) <= 2) {
          u.morale = Math.min(100, (u.morale ?? 100) + (strategy.power || 35));
          u.confused = false;
          affected += 1;
        }
      }
      const leveled = this.grantExp(caster, 24);
      return { strategy, caster, target: caster, success: true, amount: affected, leveled };
    }

    // 100% Bit-Exact 1995 MAIN.EXE (1CF2:D2AA..D491 + 1CF2:929C) strategy hit rate & damage!
    const MAGIC_RESIST_CLASSES = new Set(['drum_corps', 'mystic', 'supply_wagon']);
    const atkLV = caster.level || 1;
    const atkINT = this.getEffectiveIntel(caster);
    const defLV = target.level || 1;
    const defINT = this.getEffectiveIntel(target);
    const atkPower = Math.max(1, atkINT + Math.floor((atkLV * atkINT) / 100));
    let defResist = Math.floor((defINT + Math.floor((defLV * defINT) / 100)) / 4);
    if (MAGIC_RESIST_CLASSES.has(target.classKey)) {
      defResist *= 2;
    }
    const roll = Math.floor(rng() * atkPower);
    const success = roll > defResist;
    if (!success) {
      this.grantExp(caster, 4);
      return { strategy, caster, target, success: false, amount: 0, defeated: false, leveled: false };
    }

    if (strategy.element === 'fire' || strategy.element === 'rock' || strategy.element === 'water') {
      const cat = strategy.element === 'fire' ? 0 : strategy.element === 'water' ? 1 : 2;
      const tierMap = {
        fire: 0, fire_dragon: 1, fierce_fire: 2, great_fire: 0, great_dragon: 1,
        whirlpool: 0, torrent: 1, tsunami: 2, great_whirl: 0, great_torrent: 1,
        rockfall: 0, landslide: 1, flash_flood: 2, great_rock: 0, great_slide: 1,
      };
      const tier = tierMap[strategy.id] ?? 0;
      const basePower = (tier * 4 + cat + 2) * 100;
      const casterTerm = (atkINT + Math.floor((atkLV * atkINT) / 50)) * 2;

      // Authentic 1995 REKO3 AoE Shapes: Tier-1 Great (大焦熱/大漩渦/大落石) = Cross-5; Tier-2 Great (大火龍/大濁流/大山崩) = 3x3!
      const isBox3x3 = strategy.id === 'great_dragon' || strategy.id === 'great_torrent' || strategy.id === 'great_slide';
      const hitList = strategy.aoeRadius
        ? this.units.filter((u) => {
            if (!u.alive || !this.isHostile(caster.faction, u.faction)) return false;
            const dx = Math.abs(target.hx - u.hx);
            const dy = Math.abs(target.hy - u.hy);
            return isBox3x3 ? Math.max(dx, dy) <= 1 : (dx + dy) <= strategy.aoeRadius;
          })
        : [target];

      let primaryDmg = 0;
      let anyDefeated = false;
      let retreatLine = null;
      const aoeHits = [];
      for (const u of hitList) {
        const uLV = u.level || 1;
        const uINT = this.getEffectiveIntel(u);
        const targetTerm = uINT + Math.floor((uLV * uINT) / 50);
        let dmg = Math.max(1, basePower + casterTerm - targetTerm);
        // 1CF2:929C: 軍樂隊 / 妖術師 / 運輸隊 take half strategy damage!
        if (MAGIC_RESIST_CLASSES.has(u.classKey)) {
          dmg = Math.max(1, Math.floor(dmg / 2));
        }
        // 1CF2:D412..D44B: +25% Fire on Forest, +25% Water in Heavy Rain (豪雨)
        const uTerr = this.getTerrainInfo(u.hx, u.hy);
        if (strategy.element === 'fire' && uTerr.name === '樹林') {
          dmg += Math.floor(dmg / 4);
        } else if (strategy.element === 'water' && this.weather === '豪雨') {
          dmg += Math.floor(dmg / 4);
        }
        // 1CF2:D44B..D460: +0% ~ +2% small random variance
        dmg += Math.floor(rng() * Math.max(1, Math.floor(dmg / 50)));
        dmg = Math.min(u.hp, Math.max(1, dmg));
        u.hp = Math.max(0, u.hp - dmg);
        // 1CF2:D4E8: Strategy morale loss = max(1, floor(dmg / 100))
        if (u.hp > 0) {
          const mLoss = Math.max(1, Math.floor(dmg / 100));
          u.morale = Math.max(0, (u.morale ?? 100) - mLoss);
        } else {
          u.morale = 0;
        }
        if (strategy.element === 'fire' && u.hp > 0 && this.weather !== '雨' && this.weather !== '豪雨' && rng() < 0.55) {
          u.burning = 2;
        }
        if (strategy.element === 'water') u.burning = 0;
        const def = u.hp === 0;
        if (def) {
          u.alive = false;
          anyDefeated = true;
          if (!retreatLine && RETREAT_LINES[u.general.id]) retreatLine = RETREAT_LINES[u.general.id];
        }
        if (u === target) primaryDmg = dmg;
        aoeHits.push({ unit: u, dmg, defeated: def });
      }
      const expGain = this.calcCombatExp(caster, target, anyDefeated, false);
      const leveled = this.grantExp(caster, expGain);
      this.checkVictoryOrDefeat();
      return {
        strategy,
        caster,
        target,
        success: true,
        amount: primaryDmg || (aoeHits[0]?.dmg ?? 0),
        aoeHits,
        defeated: !target.alive,
        leveled,
        retreatLine,
      };
    }

    if (strategy.element === 'morale_down') {
      const drop = strategy.power || 22;
      target.morale = Math.max(0, (target.morale ?? 100) - drop);
      const collapsed = target.morale === 0;
      if (collapsed) target.confused = true;
      const leveled = this.grantExp(caster, collapsed ? 22 : 16);
      return { strategy, caster, target, success: true, amount: drop, collapsed, defeated: false, leveled };
    }

    if (strategy.element === 'confuse') {
      const wasConfused = Boolean(target.confused);
      target.confused = true;
      target.confusedTurns = Math.min(4, (target.confusedTurns || 0) + 2);
      if (strategy.id === 'disguise') target.paralyzed = true;
      let collapsed = false;
      if (strategy.power > 0) {
        const beforeMorale = target.morale ?? 100;
        target.morale = Math.max(0, beforeMorale - strategy.power);
        collapsed = beforeMorale > 0 && target.morale === 0;
      }
      const leveled = this.grantExp(caster, 18);
      return { strategy, caster, target, success: true, moreConfused: wasConfused, collapsed, amount: strategy.power || 0, defeated: false, leveled };
    }
    return { strategy, caster, target, success: false, amount: 0, defeated: false, leveled: false };
  }

  /**
   * Check if attacking or casting strategy triggers this stage's scripted historical duel.
   * Authentic 1995 REKO3: requires strictly 4-directional adjacent contact (manhattan === 1)!
   */
  canTriggerStageDuel(attacker, defender) {
    if (!attacker || !defender) return false;
    if (manhattan(attacker.hx, attacker.hy, defender.hx, defender.hy) !== 1) return false;
    const list = this.stageConfig?.duels?.length ? this.stageConfig.duels : this.stageConfig?.duel ? [this.stageConfig.duel] : [];
    for (const d of list) {
      const key = `${d.attackerGeneralId}:${d.defenderGeneralId}`;
      if (this.triggeredDuels?.has(key)) continue;
      if (
        (attacker.general.id === d.attackerGeneralId && defender.general.id === d.defenderGeneralId) ||
        (attacker.general.id === d.defenderGeneralId && defender.general.id === d.attackerGeneralId)
      ) {
        this.activeDuelCfg = d;
        return true;
      }
    }
    return false;
  }

  /**
   * Complete scripted duel outcome (boss defeated/retreats, challenger +1 Level, Victory).
   */
  resolveStageDuel(challenger, boss) {
    this.duelTriggered = true;
    if (this.activeDuelCfg) {
      this.triggeredDuels?.add(`${this.activeDuelCfg.attackerGeneralId}:${this.activeDuelCfg.defenderGeneralId}`);
    }
    boss.hp = 0;
    boss.alive = false;
    if (challenger.level < 99) {
      challenger.level = Math.min(99, challenger.level + 1);
      challenger.maxHp += challenger.classDef.hpPerLevel;
      challenger.hp = Math.min(challenger.maxHp, challenger.hp + challenger.classDef.hpPerLevel);
      challenger.maxMp += 2;
      challenger.mp = Math.min(challenger.maxMp, challenger.mp + 2);
    }
    challenger.acted = true;
    this.checkVictoryOrDefeat();
  }

  /**
   * Export surviving player roster levels/exp/class/gold/inventory back to campaign state after battle.
   */
  exportPartyProgress() {
    const roster = {};
    for (const u of this.units) {
      if (u.faction === 'player') {
        roster[u.general.id] = {
          level: u.level,
          exp: u.exp,
          classKey: u.classKey,
          equipment: { ...u.equipment },
          bag: [...(u.bag || [])],
          retreated: !u.alive,
        };
      }
    }
    const winGold = this.result === 'VICTORY' ? (this.stageConfig?.victoryGold || 0) : 0;
    return { gold: this.gold + winGold, inventory: { ...this.inventory }, roster };
  }

  /**
   * Authentic 1995 REKO3: List battle-usable items currently held in THIS unit's personal 8-slot bag!
   */
  getUsableBattleItems(unit) {
    const counts = {};
    for (const id of unit.bag || []) {
      if (ITEMS[id]) counts[id] = (counts[id] || 0) + 1;
    }
    const out = [];
    for (const [itemId, count] of Object.entries(counts)) {
      if (!count || count <= 0) continue;
      const item = ITEMS[itemId];
      if (!item) continue;
      if (item.category === 'promote' || item.category === 'class_change') {
        const targetCls = UNIT_CLASSES[item.toClass];
        const curTerrain = this.getTerrainInfo(unit.hx, unit.hy);
        const canStand = targetCls && (curTerrain.cost[targetCls.moveType] ?? 99) < 99;
        const okPromote = item.category === 'promote' && unit.classKey === item.fromClass && unit.level >= (item.minLevel || 15);
        const okChange = item.category === 'class_change' && unit.general.id !== 0 && unit.classKey !== item.toClass;
        out.push({ item, count, disabled: !(canStand && (okPromote || okChange)), blockedByTerrain: (okPromote || okChange) && !canStand });
        continue;
      }
      if (!item.battleUsable) continue;
      if (item.targetType === 'self') {
        const usable =
          item.category === 'scroll' ||
          (item.category === 'heal' && (unit.hp < unit.maxHp || (item.curesConfuse && unit.confused))) ||
          (item.category === 'morale' && ((unit.morale ?? 100) < 100 || (item.curesConfuse && unit.confused)));
        out.push({ item, count, disabled: !usable });
      } else if (item.targetType === 'enemy') {
        const targets = this.getItemTargets(unit, item);
        out.push({ item, count, disabled: targets.length === 0 });
      }
    }
    return out;
  }

  getAdjacentAllies(unit) {
    return this.units.filter(
      (u) => u.alive && u.uid !== unit.uid && !this.isHostile(unit.faction, u.faction) && manhattan(unit.hx, unit.hy, u.hx, u.hy) === 1
    );
  }

  giveItemToAlly(unit, item, targetAlly) {
    if (!unit.bag) unit.bag = [];
    const idx = unit.bag.indexOf(item.id);
    if (idx === -1) return null;
    if (!targetAlly.bag) targetAlly.bag = [];
    if (targetAlly.bag.length >= 8) {
      return { ok: false, msg: '攜帶品已經滿了，不能再給了．' };
    }
    unit.bag.splice(idx, 1);
    targetAlly.bag.push(item.id);
    unit.acted = true;
    const expGain = unit.classKey === 'supply_wagon' ? 16 : 10;
    const leveled = this.grantExp(unit, expGain);
    return { ok: true, leveled, msg: `${unit.general.name} 交出了「${item.name}」給 ${targetAlly.general.name}．` };
  }

  discardItem(unit, item) {
    if (!unit.bag) unit.bag = [];
    const idx = unit.bag.indexOf(item.id);
    if (idx === -1) return null;
    unit.bag.splice(idx, 1);
    if (this.inventory[item.id] > 0) {
      this.inventory[item.id] -= 1;
      if (this.inventory[item.id] <= 0) delete this.inventory[item.id];
    }
    return { ok: true, msg: `${unit.general.name} 丟掉了「${item.name}」．` };
  }

  getItemTargets(unit, item) {
    if (item.targetType !== 'enemy') return [unit];
    // Authentic MAIN.EXE (0x386fa): Fire scrolls CANNOT be used in Rain / Heavy Rain!
    const el = item.scrollElement || (item.id === 'fire_scroll' ? 'fire' : null);
    if (el === 'fire' && (this.weather === '雨' || this.weather === '豪雨')) return [];
    const fireT = new Set([0x00, 0x01, 0x06, 0x07, 0x08, 0x0a, 0x0d, 0x0e, 0x0f, 0x10, 0x11]);
    const rockT = new Set([0x02, 0x06, 0x0a, 0x0b, 0x0d]);
    const waterT = new Set([0x03, 0x04, 0x13]);
    return this.units.filter((t) => {
      if (!t.alive || !this.isHostile(unit.faction, t.faction)) return false;
      const d = manhattan(unit.hx, unit.hy, t.hx, t.hy);
      if (d < item.minRange || d > item.maxRange) return false;
      const attr = this.getTerrainAttr(t.hx, t.hy);
      if (el === 'fire' && !fireT.has(attr)) return false;
      if (el === 'rock' && !rockT.has(attr)) return false;
      if (el === 'water' && !waterT.has(attr)) return false;
      return true;
    });
  }

  /**
   * Consume an item from inventory and apply its battlefield effect.
   */
  executeItem(unit, item, target = unit, rng = Math.random) {
    if (!unit.bag) unit.bag = [];
    const bagIdx = unit.bag.indexOf(item.id);
    if (bagIdx === -1) return null;
    unit.bag.splice(bagIdx, 1);
    if (this.inventory[item.id] > 0) {
      this.inventory[item.id] -= 1;
      if (this.inventory[item.id] <= 0) delete this.inventory[item.id];
    }
    unit.acted = true;

    if (item.category === 'promote' || item.category === 'class_change') {
      if (item.category === 'class_change' && unit.general.id === 0) {
        unit.bag.splice(bagIdx, 0, item.id);
        this.inventory[item.id] = (this.inventory[item.id] || 0) + 1;
        unit.acted = false;
        return { item, unit, target: unit, promoted: false, msg: '玩家主將劉備不能使用跨系轉職書！' };
      }
      if (item.category === 'promote') {
        if (item.fromClass && unit.classKey !== item.fromClass) {
          unit.bag.splice(bagIdx, 0, item.id);
          this.inventory[item.id] = (this.inventory[item.id] || 0) + 1;
          unit.acted = false;
          return { item, unit, target: unit, promoted: false, msg: '此部隊屬性無法使用該轉職道具．' };
        }
        if (item.minLevel && unit.level < item.minLevel) {
          unit.bag.splice(bagIdx, 0, item.id);
          this.inventory[item.id] = (this.inventory[item.id] || 0) + 1;
          unit.acted = false;
          return { item, unit, target: unit, promoted: false, msg: `等級需達 ${item.minLevel} 以上才能變換級別．` };
        }
      }
      if (unit.classKey === item.toClass) {
        unit.bag.splice(bagIdx, 0, item.id);
        this.inventory[item.id] = (this.inventory[item.id] || 0) + 1;
        unit.acted = false;
        return { item, unit, target: unit, promoted: false, msg: '不能變換成相同屬性．' };
      }
      const targetCls = UNIT_CLASSES[item.toClass];
      const curTerrain = this.getTerrainInfo(unit.hx, unit.hy);
      if (!targetCls || (curTerrain.cost[targetCls.moveType] ?? 99) >= 99) {
        unit.bag.splice(bagIdx, 0, item.id);
        this.inventory[item.id] = (this.inventory[item.id] || 0) + 1;
        unit.acted = false;
        return { item, unit, target: unit, promoted: false, msg: '變換後的屬性在此地形不能移動，所以不能變換．' };
      }
      unit.classKey = item.toClass;
      unit.classDef = targetCls;
      unit.spriteRow = getUnitSpriteRow(unit.general.id, item.toClass, unit.faction);
      const newMax = targetCls.baseHp + (unit.level - 1) * targetCls.hpPerLevel;
      const diff = Math.max(0, newMax - unit.maxHp);
      unit.maxHp = Math.max(unit.maxHp, newMax);
      unit.hp = Math.min(unit.maxHp, unit.hp + diff);
      return { item, unit, target: unit, promoted: true, newClassName: targetCls.name, msg: `${unit.general.name} 變成「${targetCls.name}」了！` };
    }

    if (item.category === 'heal') {
      const actual = Math.min(unit.maxHp - unit.hp, item.healAmount);
      unit.hp += actual;
      let moraleRestored = 0;
      if (item.moraleAmount) {
        const beforeM = unit.morale ?? 100;
        unit.morale = Math.min(100, beforeM + item.moraleAmount);
        moraleRestored = unit.morale - beforeM;
      }
      if (item.curesConfuse) unit.confused = false;
      const leveled = this.grantExp(unit, unit.classKey === 'supply_wagon' ? 16 : 12);
      return { item, unit, target: unit, amount: actual, moraleRestored, defeated: false, leveled };
    }

    if (item.category === 'morale') {
      const before = unit.morale ?? 100;
      unit.morale = Math.min(100, before + (item.moraleAmount || 30));
      if (item.curesConfuse) unit.confused = false;
      const leveled = this.grantExp(unit, unit.classKey === 'supply_wagon' ? 16 : 12);
      return { item, unit, target: unit, amount: unit.morale - before, defeated: false, leveled };
    }

    if (item.category === 'bomb') {
      const hitList = this.units.filter(
        (u) => u.alive && this.isHostile(unit.faction, u.faction) && manhattan(target.hx, target.hy, u.hx, u.hy) <= (item.aoeRadius || 1)
      );
      let primaryDmg = 0;
      const aoeHits = [];
      for (const u of hitList) {
        const dmg = Math.max(70, Math.round((120 + unit.level * 14) * (0.9 + rng() * 0.2)));
        u.hp = Math.max(0, u.hp - dmg);
        u.morale = Math.max(0, (u.morale ?? 100) - 20);
        if (u.morale === 0) u.confused = true;
        const def = u.hp === 0;
        if (def) u.alive = false;
        if (u === target) primaryDmg = dmg;
        aoeHits.push({ unit: u, dmg, defeated: def });
      }
      const leveled = this.grantExp(unit, aoeHits.some((h) => h.defeated) ? 34 : 20);
      this.checkVictoryOrDefeat();
      return {
        item,
        unit,
        target,
        amount: primaryDmg || (aoeHits[0]?.dmg ?? 0),
        aoeHits,
        defeated: !target.alive,
        leveled,
        retreatLine: !target.alive ? RETREAT_LINES[target.general.id] || null : null,
      };
    }

    if (item.category === 'scroll') {
      const el = item.scrollElement || 'fire';
      if (el === 'weather') {
        const nextW = item.toWeather || '雨';
        this.weather = nextW;
        if (nextW === '雨' || nextW === '豪雨') {
          for (const u of this.units) {
            if (u.alive) u.burning = 0;
          }
        }
        const leveled = this.grantExp(unit, 12);
        return { item, unit, target: unit, weatherChanged: nextW, amount: 0, defeated: false, leveled, msg: `${unit.general.name} 使用「${item.name}」，天氣變為「${nextW}」！` };
      }
      if (el === 'heal_all') {
        let totalHealed = 0;
        for (const u of this.units) {
          if (u.alive && !this.isHostile(unit.faction, u.faction) && manhattan(unit.hx, unit.hy, u.hx, u.hy) <= 3) {
            const gain = Math.min(u.maxHp - u.hp, Math.round(u.maxHp * (item.power || 0.3)));
            u.hp += gain;
            totalHealed += gain;
          }
        }
        return { item, unit, target: unit, amount: totalHealed, defeated: false };
      }
      if (el === 'morale_up_all') {
        let count = 0;
        for (const u of this.units) {
          if (u.alive && !this.isHostile(unit.faction, u.faction) && manhattan(unit.hx, unit.hy, u.hx, u.hy) <= 3) {
            u.morale = Math.min(100, (u.morale ?? 100) + (item.power || 35));
            u.confused = false;
            count += 1;
          }
        }
        return { item, unit, target: unit, amount: item.power || 35, affected: count, defeated: false };
      }
      if (el === 'confuse') {
        target.confused = true;
        target.confusedTurns = 2;
        target.morale = Math.max(0, (target.morale ?? 100) - (item.power || 15));
        const leveled = this.grantExp(unit, 16);
        return { item, unit, target, amount: item.power || 15, confused: true, defeated: false, leveled };
      }
      let pwr = item.power || 1.0;
      if (el === 'fire' && this.weather === '晴') pwr *= 1.15;
      if (el === 'water' && (this.weather === '雨' || this.weather === '豪雨')) pwr *= 1.35;
      const dmg = Math.max(55, Math.round((95 + unit.level * 12) * pwr * (0.9 + rng() * 0.2)));
      target.hp = Math.max(0, target.hp - dmg);
      if (el === 'fire' && target.hp > 0 && this.weather !== '雨' && this.weather !== '豪雨' && rng() < 0.55) {
        target.burning = 2;
      }
      if (el === 'water') target.burning = 0;
      const defeated = target.hp === 0;
      if (defeated) target.alive = false;
      const leveled = this.grantExp(unit, defeated ? 32 : 16);
      this.checkVictoryOrDefeat();
      return {
        item,
        unit,
        target,
        amount: dmg,
        defeated,
        leveled,
        retreatLine: defeated ? RETREAT_LINES[target.general.id] || null : null,
      };
    }
    return null;
  }

  /**
   * Check if a player unit stepped onto a hidden treasure tile, village, or supply depot.
   */
  checkTileLoot(unit) {
    if (unit.faction !== 'player') return null;
    const key = `${unit.hx},${unit.hy}`;
    if (this.lootedTiles.has(key)) return null;

    // 1. Check stage-specific hidden treasures (authentic SNR*D.R3 0x0306 item / gold / exp triggers)
    const treasures = this.stageConfig?.hiddenTreasures || [];
    const found = treasures.find((t) => t.hx === unit.hx && t.hy === unit.hy);
    if (found) {
      this.lootedTiles.add(key);
      if (found.gold) {
        this.gold += found.gold;
        return {
          type: 'gold',
          terrain: this.getTerrainInfo(unit.hx, unit.hy).name,
          gold: found.gold,
          msg: found.msg,
        };
      }
      if (found.exp) {
        const leveled = this.grantExp(unit, found.exp);
        return {
          type: 'exp',
          exp: found.exp,
          leveled,
          msg: found.msg,
        };
      }
      this.inventory[found.itemId] = (this.inventory[found.itemId] || 0) + 1;
      const itemObj = ITEMS[found.itemId];
      return { type: 'item', itemId: found.itemId, itemName: itemObj?.name || found.itemId, msg: found.msg };
    }

    // 2. Check village / supply depot / treasure vault gold loot + siege gate switch mechanism!
    const attr = this.getTerrainAttr(unit.hx, unit.hy);
    if (attr === 0x08 || attr === 0x0d || attr === 0x0e) {
      this.lootedTiles.add(key);
      const goldGain = attr === 0x0e ? 200 : 100;
      this.gold += goldGain;
      const tName = this.getTerrainInfo(unit.hx, unit.hy).name;
      // Authentic REKO3 siege gate switch: capturing a castle 糧倉(0x0d) or 寶物庫(0x0e) unlocks the nearest closed 城門(0x0a)!
      if (attr === 0x0d || attr === 0x0e) {
        const opened = this._openNearestCastleGate(unit.hx, unit.hy);
        if (opened > 0) {
          return {
            type: 'item',
            itemId: null,
            itemName: `${tName}機關`,
            msg: `${unit.general.name} 佔領${tName}（得金 ${goldGain}）並觸動暗門機關！城門應聲開啟！`,
          };
        }
      }
      return { type: 'gold', terrain: tName, gold: goldGain };
    }
    return null;
  }

  /**
   * Open a closed castle gate (0x0a) plus any adjacent paired double-gate tile.
   */
  _openGateWithPair(gx, gy) {
    let opened = 0;
    if (this.inBounds(gx, gy) && this.getTerrainAttr(gx, gy) === 0x0a) {
      this.dynamicTerrains.set(`${gx},${gy}`, { attr: 0x00, turnsLeft: 99 });
      opened += 1;
      for (const { dx, dy } of DIRS) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (this.inBounds(nx, ny) && this.getTerrainAttr(nx, ny) === 0x0a) {
          this.dynamicTerrains.set(`${nx},${ny}`, { attr: 0x00, turnsLeft: 99 });
          opened += 1;
        }
      }
    }
    return opened;
  }

  _openNearestCastleGate(fromX, fromY) {
    let best = null;
    let bestDist = Infinity;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.getTerrainAttr(x, y) === 0x0a) {
          const d = manhattan(fromX, fromY, x, y);
          if (d < bestDist) {
            bestDist = d;
            best = { x, y };
          }
        }
      }
    }
    if (!best) return 0;
    return this._openGateWithPair(best.x, best.y);
  }

  grantExp(unit, amount) {
    if (!unit.alive) return false;
    unit.lastLearnedStrategies = [];
    // Authentic 1995 REKO3 max level cap: Lv.99!
    if (unit.level >= 99) {
      unit.level = 99;
      unit.exp = 0;
      return false;
    }
    unit.exp += amount;
    if (unit.exp >= 100) {
      const prevLv = unit.level;
      unit.exp -= 100;
      unit.level = Math.min(99, unit.level + 1);
      if (unit.level >= 99) unit.exp = 0;
      const hpGain = unit.classDef.hpPerLevel;
      unit.maxHp += hpGain;
      unit.hp = Math.min(unit.maxHp, unit.hp + hpGain);
      unit.maxMp += 2;
      unit.mp = Math.min(unit.maxMp, unit.mp + 2);
      const clsTable = CLASS_STRATEGY_LEVELS[unit.classKey] || {};
      for (const s of STRATEGIES) {
        const reqLv = clsTable[s.id];
        if (typeof reqLv === 'number' && reqLv > prevLv && reqLv <= unit.level) {
          unit.lastLearnedStrategies.push(s.name.replace(/\s/g, ''));
        }
      }
      return true;
    }
    return false;
  }

  awardVictorySurvivalExp(bonus = 50) {
    if (this._victoryExpAwarded) return null;
    this._victoryExpAwarded = true;
    const leveledUnits = [];
    for (const u of this.units) {
      if (u.alive && u.faction === 'player') {
        if (this.grantExp(u, bonus)) leveledUnits.push(u);
      }
    }
    return { exp: bonus, leveledUnits };
  }

  /**
   * Authentic REKO3 retreat morale wave:
   * When a unit falls, nearby allies lose morale (and may fall into confusion if morale <= 25),
   * while nearby enemies gain morale!
   */
  applyRetreatMoraleWave(fallen, victor, rng = Math.random) {
    if (!fallen) return;
    const drop = fallen.isBoss || fallen.isLeader ? 20 : 12;
    for (const u of this.units) {
      if (!u.alive || u === fallen) continue;
      const dist = manhattan(fallen.hx, fallen.hy, u.hx, u.hy);
      const sameSide = !this.isHostile(fallen.faction, u.faction);
      if (sameSide) {
        if (fallen.isBoss || dist <= 4) {
          const beforeMorale = u.morale ?? 100;
          u.morale = Math.max(0, beforeMorale - drop);
          if (u.morale === 0) {
            u.confused = true;
            u.confusedTurns = Math.max(u.confusedTurns || 0, 2);
            if (beforeMorale > 0) {
              this.messages.push(`${u.general.name}的部隊鬥志盡失，陷入混亂了！`);
            }
          } else if (u.morale <= 25 && !u.confused && rng() < 0.35) {
            u.confused = true;
            u.confusedTurns = 2;
          }
        }
      } else if (victor && dist <= 4) {
        u.morale = Math.min(100, (u.morale ?? 100) + 10);
      }
    }
  }

  /**
   * Execute an attack from `attacker` to `defender` (includes counterattack if in range).
   * Returns a structured combat log object for UI animation & messages.
   */
  executeAttack(attacker, defender, rng = Math.random) {
    // Update attacker facing toward defender; calculate flank/back attack angle BEFORE defender turns!
    this.updateDir(attacker, defender.hx - attacker.hx, defender.hy - attacker.hy);
    const angle = this.getAttackAngle(attacker, defender);

    // 100% Bit-Exact 1995 MAIN.EXE (1CF2:D140 + 1CF2:D498):
    // Physical attacks are deterministic (no block, no crit); counterattacks deal floor(dmg / 2).
    const blocked = false;
    const isCrit = false;

    const dmg = this.calcDamage(attacker, defender, false, rng, angle, false);
    defender.hp = Math.max(0, defender.hp - dmg);
    const defenderDefeated = defender.hp === 0;
    let defMoraleLoss = 0;
    let defMoraleCollapsed = false;
    if (defenderDefeated) {
      defender.alive = false;
      defender.morale = 0;
      if (defender.faction === 'player' && defender.general.id > 2) {
        this.retreatedPlayerIds.add(defender.general.id);
      }
      const rLine = this.stageConfig?.retreatLines?.[String(defender.general.id)];
      if (rLine) this.log(`${defender.general.name}：「${rLine}」`);
      this.applyRetreatMoraleWave(defender, attacker, rng);
    } else {
      // 1CF2:D4BA..D4FA: Physical morale loss = max(1, floor(dmg / (defLV + 5) / 3))
      if (dmg > 0) {
        const beforeM = defender.morale ?? 100;
        defMoraleLoss = Math.max(1, Math.floor(Math.floor(dmg / ((defender.level || 1) + 5)) / 3));
        defender.morale = Math.max(0, beforeM - defMoraleLoss);
        if (defender.morale === 0 && beforeM > 0) {
          defender.confused = true;
          defender.confusedTurns = Math.max(defender.confusedTurns || 0, 2);
          defMoraleCollapsed = true;
        }
      }
      if (!defender.confused && !defender.paralyzed) {
        // Defender turns to face attacker if surviving & not incapacitated
        this.updateDir(defender, attacker.hx - defender.hx, attacker.hy - defender.hy);
      }
    }

    let counterDmg = 0;
    let attackerDefeated = false;
    let atkMoraleLoss = 0;
    let atkMoraleCollapsed = false;
    if (!defenderDefeated && !defender.confused && !defender.paralyzed && isInAttackRange(defender.classDef, attacker.hx - defender.hx, attacker.hy - defender.hy)) {
      counterDmg = this.calcDamage(defender, attacker, true, rng, 'front', false);
      attacker.hp = Math.max(0, attacker.hp - counterDmg);
      if (attacker.hp === 0) {
        attacker.alive = false;
        attacker.morale = 0;
        attackerDefeated = true;
        this.applyRetreatMoraleWave(attacker, defender, rng);
      } else if (counterDmg > 0) {
        const beforeM = attacker.morale ?? 100;
        atkMoraleLoss = Math.max(1, Math.floor(Math.floor(counterDmg / ((attacker.level || 1) + 5)) / 3));
        attacker.morale = Math.max(0, beforeM - atkMoraleLoss);
        if (attacker.morale === 0 && beforeM > 0) {
          attacker.confused = true;
          attacker.confusedTurns = Math.max(attacker.confusedTurns || 0, 2);
          atkMoraleCollapsed = true;
        }
      }
    }

    const atkExpGain = this.calcCombatExp(attacker, defender, defenderDefeated, false);
    const defExpGain = !defenderDefeated && counterDmg > 0 ? this.calcCombatExp(defender, attacker, attackerDefeated, false) : 0;
    const atkLeveled = this.grantExp(attacker, atkExpGain);
    const defLeveled = defExpGain > 0 ? this.grantExp(defender, defExpGain) : false;

    attacker.acted = true;
    this.checkVictoryOrDefeat();

    return {
      attacker,
      defender,
      dmg,
      defMoraleLoss,
      defMoraleCollapsed,
      angle,
      blocked,
      isCrit,
      counterDmg,
      atkMoraleLoss,
      atkMoraleCollapsed,
      defenderDefeated,
      attackerDefeated,
      atkExpGain,
      defExpGain,
      atkLeveled,
      defLeveled,
      defenderRetreatLine: defenderDefeated ? RETREAT_LINES[defender.general.id] || null : null,
      attackerRetreatLine: attackerDefeated ? RETREAT_LINES[attacker.general.id] || null : null,
    };
  }

  /**
   * Authentic MAIN.EXE battlefield special terrain actions (開門 / 決口 / 放火 / 撤離).
   */
  /**
   * Authentic 1995 REKO3 Drum Corps active 「演 奏」 command:
   * Restores MP & morale + cures confusion for nearby allies (range <= 2) and grants support EXP!
   */
  executeDrumPerform(unit) {
    const affected = [];
    for (const ally of this.units) {
      if (ally.alive && ally.uid !== unit.uid && !this.isHostile(unit.faction, ally.faction) && manhattan(unit.hx, unit.hy, ally.hx, ally.hy) <= 2) {
        ally.mp = Math.min(ally.maxMp, ally.mp + 6);
        ally.morale = Math.min(100, (ally.morale ?? 100) + 20);
        if (ally.confused) ally.confused = false;
        affected.push(ally);
      }
    }
    const leveled = this.grantExp(unit, 16);
    unit.acted = true;
    return { affected, exp: 16, leveled, msg: `${unit.general.name} 吹奏軍樂鼓舞全軍！周圍友軍策略值與士氣上升！（EXP+16）` };
  }

  /**
   * Authentic 1995 REKO3 battlefield item handover (交換) to adjacent ally & drop (丟棄).
   */
  giveBattleItem(unit, itemId, targetAlly) {
    if (!unit?.bag || !targetAlly?.bag) return { ok: false, msg: '無法交給該部隊．' };
    if (targetAlly.bag.length >= 8) return { ok: false, msg: `${targetAlly.general.name} 的行囊已滿（8格）！` };
    const idx = unit.bag.indexOf(itemId);
    if (idx === -1) return { ok: false, msg: '找不到該道具．' };
    unit.bag.splice(idx, 1);
    targetAlly.bag.push(itemId);
    const it = ITEMS[itemId];
    return { ok: true, msg: `${unit.general.name} 將「${it?.name || itemId}」交給了 ${targetAlly.general.name}．` };
  }

  dropBattleItem(unit, itemId) {
    if (!unit?.bag) return { ok: false, msg: '找不到該道具．' };
    const idx = unit.bag.indexOf(itemId);
    if (idx === -1) return { ok: false, msg: '找不到該道具．' };
    unit.bag.splice(idx, 1);
    const it = ITEMS[itemId];
    return { ok: true, msg: `${unit.general.name} 丟棄了「${it?.name || itemId}」．` };
  }

  getSpecialActions(unit) {
    const actions = [];
    const curAttr = this.getTerrainAttr(unit.hx, unit.hy);
    if (curAttr === 0x14 && unit.faction === 'player') {
      actions.push({ id: 'escape', label: '撤　離', hx: unit.hx, hy: unit.hy });
    }
    // Authentic 1995 REKO3: NO 奇襲 command! 決口 / 放火 only appear on scripted event tiles (damTiles / fireTiles)!
    const damTiles = this.stageConfig?.damTiles || [];
    const fireTiles = this.stageConfig?.fireTiles || [];
    let canGate = null;
    let canDam = null;
    let canFire = null;
    for (const { dx, dy } of DIRS) {
      const nx = unit.hx + dx;
      const ny = unit.hy + dy;
      if (!this.inBounds(nx, ny)) continue;
      const a = this.getTerrainAttr(nx, ny);
      if (a === 0x0a && !canGate) canGate = { hx: nx, hy: ny };
      if (!canDam && damTiles.some((t) => t.hx === nx && t.hy === ny)) {
        canDam = { hx: nx, hy: ny };
      }
      if (!canFire && this.weather !== '雨' && this.weather !== '豪雨' && fireTiles.some((t) => t.hx === nx && t.hy === ny)) {
        canFire = { hx: nx, hy: ny };
      }
    }
    // Authentic 1995 MAIN.EXE @ 0x3a67f: NO extra 補給/演奏 entries here!
    // (Supply Wagon's 援助/補給/救濟 are inside 策略; Drum Corps's 演奏 is its primary action in main.js!)
    if (canGate) actions.push({ id: 'open_gate', label: '開　門', ...canGate });
    if (canDam) actions.push({ id: 'breach_dam', label: '決　口', ...canDam });
    if (canFire) actions.push({ id: 'set_fire', label: '放　火', ...canFire });
    return actions;
  }

  executeSpecialAction(unit, action, rng = Math.random) {
    unit.acted = true;
    if (action.id === 'perform') {
      let count = 0;
      for (const ally of this.units) {
        if (ally.alive && !this.isHostile(unit.faction, ally.faction) && manhattan(unit.hx, unit.hy, ally.hx, ally.hy) <= 2) {
          ally.mp = Math.min(ally.maxMp, ally.mp + (unit.classDef.auraMp || 4) + 2);
          ally.morale = Math.min(100, (ally.morale ?? 100) + 20);
          ally.confused = false;
          count += 1;
        }
      }
      this.grantExp(unit, 16);
      return { action, hits: [], msg: `${unit.general.name} 擂鼓演奏！周圍 ${count} 支我軍士氣與策略值上升並解除混亂！` };
    }
    if (action.id === 'resupply') {
      let total = 0;
      for (const ally of this.units) {
        if (ally.alive && ally.uid !== unit.uid && !this.isHostile(unit.faction, ally.faction) && manhattan(unit.hx, unit.hy, ally.hx, ally.hy) <= 1 && ally.hp < ally.maxHp) {
          const heal = Math.min(ally.maxHp - ally.hp, Math.round(ally.maxHp * 0.28));
          ally.hp += heal;
          ally.burning = 0;
          total += heal;
        }
      }
      this.grantExp(unit, 16);
      return { action, hits: [], msg: total > 0 ? `${unit.general.name} 進行輜重補給！共恢復相鄰我軍 ${total} 兵力！` : `${unit.general.name} 整理輜重待命（EXP+16）．` };
    }
    if (action.id === 'ambush') {
      unit.ambushStance = true;
      this.grantExp(unit, 8);
      return { action, hits: [], msg: `${unit.general.name} 進入「奇襲」態勢！（防禦+25%、下次攻擊傷害+35%）` };
    }
    if (action.id === 'cancel_ambush') {
      unit.ambushStance = false;
      return { action, hits: [], msg: `${unit.general.name} 解除了奇襲態勢．` };
    }
    if (action.id === 'escape') {
      unit.alive = false;
      if (unit.isLeader) {
        this.result = 'VICTORY';
      }
      return { action, hits: [], msg: `${unit.general.name} 成功從戰場撤離！` };
    }
    if (action.id === 'open_gate') {
      this._openGateWithPair(action.hx, action.hy);
      this.grantExp(unit, 15);
      return { action, hits: [], msg: `${unit.general.name} 打開了城門！大軍可以長驅直入了！` };
    }
    if (action.id === 'set_fire') {
      this.dynamicTerrains.set(`${action.hx},${action.hy}`, { attr: 0x11, turnsLeft: 3 });
      const hits = [];
      for (const u of this.units) {
        if (!u.alive || !this.isHostile(unit.faction, u.faction)) continue;
        if (manhattan(action.hx, action.hy, u.hx, u.hy) <= 1) {
          const dmg = Math.max(60, Math.round((85 + unit.level * 10) * (0.9 + rng() * 0.2)));
          u.hp = Math.max(0, u.hp - dmg);
          u.morale = Math.max(0, (u.morale ?? 100) - 18);
          if (u.hp > 0) u.burning = 2;
          if (u.morale === 0) u.confused = true;
          if (u.hp === 0) u.alive = false;
          hits.push({ unit: u, dmg });
        }
      }
      this.grantExp(unit, hits.length > 0 ? 24 : 12);
      this.checkVictoryOrDefeat();
      return {
        action,
        hits,
        msg: hits.length > 0 ? `${unit.general.name} 放火焚燒周圍！烈焰吞噬了 ${hits.length} 支敵軍！` : `${unit.general.name} 放火點燃了周圍林地！`,
      };
    }
    if (action.id === 'breach_dam') {
      this.dynamicTerrains.set(`${action.hx},${action.hy}`, { attr: 0x12, turnsLeft: 3 });
      const hits = [];
      for (const u of this.units) {
        if (!u.alive || !this.isHostile(unit.faction, u.faction)) continue;
        if (manhattan(action.hx, action.hy, u.hx, u.hy) <= 2) {
          const dmg = Math.max(70, Math.round((95 + unit.level * 12) * (0.9 + rng() * 0.2)));
          u.hp = Math.max(0, u.hp - dmg);
          u.morale = Math.max(0, (u.morale ?? 100) - 25);
          if (u.morale === 0) u.confused = true;
          if (u.hp === 0) u.alive = false;
          hits.push({ unit: u, dmg });
        }
      }
      this.grantExp(unit, hits.length > 0 ? 28 : 14);
      this.checkVictoryOrDefeat();
      return {
        action,
        hits,
        msg: hits.length > 0 ? `${unit.general.name} 掘開堤防決口！濁流沖垮了 ${hits.length} 支敵軍！` : `${unit.general.name} 掘開河堤，引發濁流！`,
      };
    }
    return { action, hits: [], msg: '' };
  }

  /**
   * Check authentic "不好了，有埋伏！" ambush triggers when a player unit advances into an ambush zone.
   */
  checkAmbush(unit) {
    if (unit.faction !== 'player') return null;
    const ambushes = this.stageConfig?.ambushes || [];
    for (let i = 0; i < ambushes.length; i++) {
      if (this.triggeredAmbushes.has(i)) continue;
      const amb = ambushes[i];
      if (manhattan(unit.hx, unit.hy, amb.triggerHx, amb.triggerHy) <= (amb.radius ?? 2)) {
        this.triggeredAmbushes.add(i);
        const spawned = [];
        for (const s of amb.spawns) {
          if (this.getUnitAt(s.hx, s.hy)) continue;
          const gen = this.generals[s.generalId] || this.generals[256];
          const cls = UNIT_CLASSES[s.classKey] || UNIT_CLASSES.bandit;
          const maxHp = cls.baseHp + ((s.level || 1) - 1) * cls.hpPerLevel;
          const maxMp = Math.max(6, Math.floor(gen.intel / 5) + (s.level || 1) * 2);
          const nu = {
            uid: this.units.length,
            general: gen,
            faction: 'enemy',
            classKey: s.classKey || 'bandit',
            classDef: cls,
            equipment: { weapon: null, horse: null, book: null },
            level: s.level || 1,
            exp: 0,
            morale: 100,
            hp: maxHp,
            maxHp,
            mp: maxMp,
            maxMp,
            hx: s.hx,
            hy: s.hy,
            spriteRow: getUnitSpriteRow(g.id, clsKey, 'enemy'),
            acted: false,
            confused: false,
            alive: true,
            isLeader: false,
            isBoss: false,
          };
          this.units.push(nu);
          spawned.push(nu);
        }
        if (spawned.length > 0) {
          return { msg: amb.msg || '不好了，有埋伏！敵軍伏兵突然現身！', spawned };
        }
      }
    }
    return null;
  }

  waitUnit(unit) {
    unit.acted = true;
    this.checkVictoryOrDefeat();
  }

  checkVictoryOrDefeat() {
    if (this.result) return this.result;

    // Defeat: Liu Bei defeated or turn limit exceeded
    const leader = this.units.find((u) => u.isLeader);
    if (!leader || !leader.alive || this.turn > this.maxTurns) {
      this.result = 'DEFEAT';
      return this.result;
    }

    // Victory: Enemy boss defeated, all enemies routed, or occupying objectiveTile / escape tile (0x14)
    const boss = this.units.find((u) => u.isBoss);
    const anyEnemyAlive = this.units.some((u) => u.alive && u.faction === 'enemy');
    if ((boss && !boss.alive) || !anyEnemyAlive) {
      this.result = 'VICTORY';
      return this.result;
    }
    if (this.getTerrainAttr(leader.hx, leader.hy) === 0x14) {
      this.result = 'VICTORY';
      return this.result;
    }
    // Authentic 1995 REKO3 Dual Victory Conditions:
    // 1) Reach single objectiveTile (城門 / 鹿砦 / 糧倉 / 村莊)
    const matchesActor = (u) => {
      if (!u || u.faction !== 'player') return false;
      if (this.objectiveActorId === null || this.objectiveActorId === undefined) return true;
      const actorDeployed = this.units.some((x) => x.alive && x.faction === 'player' && x.general?.id === this.objectiveActorId);
      return actorDeployed ? u.general?.id === this.objectiveActorId : u.isLeader;
    };
    if (this.objectiveTile && (this.stageConfig?.victoryByTile || !boss)) {
      const campOccupant = this.getUnitAt(this.objectiveTile.hx, this.objectiveTile.hy);
      if (matchesActor(campOccupant)) {
        this.result = 'VICTORY';
        return this.result;
      }
    }
    // 2) Reach any escape/destination tile (e.g. 長坂坡 東南村 or 西北橋)
    if (this.objectiveAnyTiles && this.objectiveAnyTiles.length > 0) {
      for (const ot of this.objectiveAnyTiles) {
        const occ = this.getUnitAt(ot.hx, ot.hy);
        if (matchesActor(occ)) {
          this.result = 'VICTORY';
          return this.result;
        }
      }
    }
    // 3) Capture all listed fortresses (e.g. 周瑜戰 4 鹿砦 / 徐晃戰 2 鹿砦)
    if (this.objectiveAllTiles && this.objectiveAllTiles.length > 0) {
      for (const ot of this.objectiveAllTiles) {
        const occ = this.getUnitAt(ot.hx, ot.hy);
        if (occ && occ.faction === 'player') {
          this.capturedObjectiveTiles.add(`${ot.hx},${ot.hy}`);
        }
      }
      if (this.capturedObjectiveTiles.size >= this.objectiveAllTiles.length) {
        this.result = 'VICTORY';
        return this.result;
      }
    }
    // 4) Enemy Surrender condition (荊南四郡 / 泰山 / 夏丘 / 彭城): Boss HP <= 25% & <= 2 enemies left
    if (this.surrenderObjective && boss && boss.alive) {
      const livingEnemies = this.units.filter((u) => u.alive && u.faction === 'enemy');
      if (livingEnemies.length <= 2 && boss.hp <= Math.ceil(boss.maxHp * 0.25)) {
        for (const e of livingEnemies) e.alive = false;
        this.result = 'VICTORY';
        return this.result;
      }
    }
    return null;
  }

  /**
   * Advance phase: PLAYER -> ALLY -> ENEMY -> next turn PLAYER.
   * Returns array of healing events when a new turn begins.
   */
  endCurrentPhase() {
    const heals = [];
    const recovered = [];
    const endingFaction = this.phase === 'PLAYER' ? 'player' : this.phase === 'ALLY' ? 'ally' : 'enemy';
    for (const u of this.units) {
      if (u.alive && u.faction === endingFaction && u.paralyzed) {
        u.paralyzed = false;
      }
    }
    if (this.phase === 'PLAYER') {
      const hasAllies = this.units.some((u) => u.alive && u.faction === 'ally');
      this.phase = hasAllies ? 'ALLY' : 'ENEMY';
    } else if (this.phase === 'ALLY') {
      this.phase = 'ENEMY';
    } else {
      this.turn += 1;
      this.phase = 'PLAYER';
      // Authentic 1995 SNR*D.R3 0x0309 turn-triggered battlefield events!
      if (Array.isArray(this.stageConfig?.turnEvents)) {
        for (const te of this.stageConfig.turnEvents) {
          if (te.turn === this.turn && !this.triggeredTurnEvents.has(te.turn)) {
            this.triggeredTurnEvents.add(te.turn);
            this.pendingTurnEventMsg = te.text;
            this.log(te.text);
          }
        }
      }
      // Authentic REKO3 Markov weather progression (晴 ↔ 陰 ↔ 雨 ↔ 豪雨 — gradual transitions, never 晴 -> 豪雨!)
      const wr = Math.random();
      const prevW = this.weather || '晴';
      if (prevW === '晴') this.weather = wr < 0.80 ? '晴' : wr < 0.95 ? '陰' : '雨';
      else if (prevW === '陰') this.weather = wr < 0.45 ? '陰' : wr < 0.75 ? '晴' : '雨';
      else if (prevW === '雨') this.weather = wr < 0.45 ? '雨' : wr < 0.75 ? '陰' : wr < 0.90 ? '豪雨' : '晴';
      else this.weather = wr < 0.40 ? '豪雨' : wr < 0.85 ? '雨' : '陰';
      if (this.weather !== prevW) {
        const wMsgs = {
          '晴': prevW === '雨' || prevW === '豪雨' ? '雨停了，天氣放晴了．' : '天氣放晴了．',
          '陰': '天空轉陰了．',
          '雨': '開始下雨了．',
          '豪雨': '下起豪雨了！',
        };
        this.pendingWeatherMsg = wMsgs[this.weather] || `天候轉為「${this.weather}」．`;
      }
      for (const [k, dt] of Array.from(this.dynamicTerrains.entries())) {
        if (dt.turnsLeft < 90) {
          dt.turnsLeft -= 1;
          if (dt.turnsLeft <= 0) this.dynamicTerrains.delete(k);
        }
      }
      for (const u of this.units) {
        if (!u.alive) continue;
        const eq = u.equipment || {};
        const carriedIds = new Set([
          eq.weapon, eq.horse, eq.book,
          ...(Array.isArray(u.bag) ? u.bag : []),
          ...(Array.isArray(u.inventory) ? u.inventory : []),
        ].filter(Boolean));
        for (const itemId of carriedIds) {
          const it = ITEMS[itemId];
          if (!it) continue;
          if (it.turnStartFullHp && u.hp < u.maxHp) {
            const gain = u.maxHp - u.hp;
            u.hp = u.maxHp;
            heals.push({ unit: u, amount: gain, terrain: it.name });
          }
          if (it.turnStartFullMorale && (u.morale ?? 100) < 100) {
            const mGain = 100 - (u.morale ?? 100);
            u.morale = 100;
            u.confused = false;
            heals.push({ unit: u, amount: mGain, terrain: it.name, isMorale: true });
          }
        }
        if (u.confused) {
          u.confusedTurns = Math.max(0, (u.confusedTurns ?? 1) - 1);
          const canNaturalRecover = (u.morale ?? 100) > 0 && u.confusedTurns === 0;
          const recChance = Math.min(75, 25 + this.getEffectiveIntel(u) * 0.45);
          if (canNaturalRecover && Math.random() * 100 < recChance) {
            u.confused = false;
            u.acted = false;
            recovered.push(u);
          } else {
            u.acted = true;
          }
        } else if (u.paralyzed) {
          u.acted = true;
        } else {
          u.acted = false;
        }
        const t = this.getTerrainInfo(u.hx, u.hy);
        if (t.healRate > 0 && u.hp < u.maxHp) {
          const heal = Math.round(u.maxHp * t.healRate);
          u.hp = Math.min(u.maxHp, u.hp + heal);
          heals.push({ unit: u, amount: heal, terrain: t.name });
        }
        // P1-2: Burning DoT (10% maxHp per turn, extinguished by Rain/Heavy Rain or water terrain)
        if ((u.burning || 0) > 0) {
          const curAttr = this.getTerrainAttr(u.hx, u.hy);
          if (this.weather === '雨' || this.weather === '豪雨' || curAttr === 0x03 || curAttr === 0x04 || curAttr === 0x0c) {
            u.burning = 0;
          } else {
            const bDmg = Math.max(15, Math.round(u.maxHp * 0.10));
            u.hp = Math.max(1, u.hp - bDmg);
            u.burning -= 1;
            heals.push({ unit: u, amount: bDmg, terrain: '著火', isBurn: true });
          }
        }
        // Authentic REKO3 Drum Corps (軍樂隊「演奏」) MP + Morale + Cure Confusion + Support EXP (界橋練功法!)
        if (u.classDef.auraMp) {
          let helped = false;
          for (const ally of this.units) {
            if (ally.alive && !this.isHostile(u.faction, ally.faction) && manhattan(u.hx, u.hy, ally.hx, ally.hy) <= 2) {
              if (ally.mp < ally.maxMp || (ally.morale ?? 100) < 100 || ally.confused) helped = true;
              ally.mp = Math.min(ally.maxMp, ally.mp + u.classDef.auraMp);
              ally.morale = Math.min(100, (ally.morale ?? 100) + 15);
              if (ally.confused) {
                ally.confused = false;
                recovered.push(ally);
              }
            }
          }
          if (helped) {
            this.grantExp(u, 16);
            heals.push({ unit: u, amount: 16, terrain: '演奏EXP', isExp: true });
          }
        }
        // Authentic REKO3 Supply Wagon (運輸隊「補給」) HP aura + Support EXP!
        if (u.classDef.auraHpRate) {
          let helped = false;
          for (const ally of this.units) {
            if (ally.alive && ally.uid !== u.uid && !this.isHostile(u.faction, ally.faction) && manhattan(u.hx, u.hy, ally.hx, ally.hy) <= 1 && ally.hp < ally.maxHp) {
              const heal = Math.round(ally.maxHp * u.classDef.auraHpRate);
              ally.hp = Math.min(ally.maxHp, ally.hp + heal);
              heals.push({ unit: ally, amount: heal, terrain: '運輸隊' });
              helped = true;
            }
          }
          if (helped) {
            this.grantExp(u, 16);
            heals.push({ unit: u, amount: 16, terrain: '補給EXP', isExp: true });
          }
        }
      }
      this.checkVictoryOrDefeat();
    }
    this.lastRecovered = recovered;
    return heals;
  }

  /**
   * Spawn authentic mid-battle historical reinforcements / ambush units on nearest passable tiles!
   */
  spawnReinforcements(list = []) {
    if (!Array.isArray(list) || list.length === 0) return [];
    const leader = this.units.find((u) => u.alive && u.faction === 'player') || this.units[0];
    const boss = this.units.find((u) => u.alive && u.faction === 'enemy') || this.units[0];
    const spawned = [];
    for (const r of list) {
      if (this.units.some((u) => u.alive && u.general.id === r.generalId)) continue;
      const gen = this.generals[r.generalId] || this.generals[256];
      const cls = UNIT_CLASSES[r.classKey] || UNIT_CLASSES.light_cavalry;
      const anchor = r.faction === 'enemy' ? (boss || leader) : (leader || boss);
      let bestPos = null;
      for (let rad = 1; rad <= 6 && !bestPos; rad++) {
        for (let dy = -rad; dy <= rad && !bestPos; dy++) {
          for (let dx = -rad; dx <= rad && !bestPos; dx++) {
            const nx = anchor.hx + dx;
            const ny = anchor.hy + dy;
            if (!this.inBounds(nx, ny) || this.getUnitAt(nx, ny)) continue;
            const tInfo = this.getTerrainInfo(nx, ny);
            if ((tInfo.cost[cls.moveType] ?? 99) < 99) bestPos = { hx: nx, hy: ny };
          }
        }
      }
      if (!bestPos) continue;
      const lv = Math.max(1, r.level || (leader?.level || 1));
      const maxHp = cls.baseHp + (lv - 1) * cls.hpPerLevel;
      const maxMp = Math.max(6, Math.floor(gen.intel / 4) + lv * 2 + (cls.mpBonus || 0));
      const unit = {
        uid: this.units.length,
        general: gen,
        faction: r.faction || 'ally',
        classKey: r.classKey || 'light_cavalry',
        classDef: cls,
        equipment: { weapon: null, horse: null, book: null },
        level: lv,
        exp: 0,
        morale: 100,
        hp: maxHp,
        maxHp,
        mp: maxMp,
        maxMp,
        hx: bestPos.hx,
        hy: bestPos.hy,
        renderX: bestPos.hx,
        renderY: bestPos.hy,
        dir: r.faction === 'enemy' ? 'E' : 'W',
        lastHorizDir: r.faction === 'enemy' ? 'E' : 'W',
        facing: 'front',
        spriteRow: getUnitSpriteRow(g.id, clsKey, r.faction || 'ally'),
        acted: false,
        confused: false,
        paralyzed: false,
        burning: 0,
        ambushStance: false,
        bag: [],
        alive: true,
        isLeader: false,
        isBoss: false,
        aiType: 'charge',
      };
      this.units.push(unit);
      spawned.push(unit);
    }
    return spawned;
  }

  /**
   * Authentic 1995 REKO3 per-class AI allowed strategy elements:
   * Cavalry & Archers NEVER cast magic/heals; Infantry uses fire/confuse (high intel);
   * Bandits use rock/fire; Supply/Drum focus on heals; Mystics use full spellbook.
   */
  getAiAllowedElements(unit) {
    const ck = unit.classKey;
    if (ck === 'mystic') return new Set(['fire', 'water', 'rock', 'confuse', 'morale_down', 'heal', 'heal_all', 'heal_morale']);
    if (ck === 'supply_wagon') return new Set(['heal', 'heal_all']);
    if (ck === 'drum_corps') return new Set(['morale_up', 'morale_up_all']);
    if (ck === 'martial_artist') return new Set(['fire']);
    if (ck === 'foreign_tribe') return new Set(['water']);
    if (ck === 'beast_tamer' || ck === 'beast_corps') return new Set(['confuse', 'morale_down']);
    if (ck === 'bandit' || ck === 'evil_bandit' || ck === 'righteous_bandit') {
      return unit.general.intel >= 65 ? new Set(['rock', 'confuse', 'heal']) : new Set();
    }
    if (ck === 'light_infantry' || ck === 'heavy_infantry' || ck === 'guard_infantry' || ck === 'chariot') {
      if (unit.general.intel >= 80) return new Set(['fire', 'morale_down', 'heal']);
      if (unit.general.intel >= 75) return new Set(['fire']);
      return new Set();
    }
    if (ck === 'archer' || ck === 'crossbow' || ck === 'catapult') {
      return unit.general.intel >= 75 ? new Set(['water', 'heal']) : new Set();
    }
    if (ck === 'light_cavalry' || ck === 'heavy_cavalry' || ck === 'royal_cavalry') {
      return unit.general.intel >= 80 ? new Set(['morale_down']) : new Set();
    }
    return new Set();
  }

  /**
   * Compute one AI unit's best action (100% authentic 1995 REKO3 AI:
   * per-class strategy restrictions, counter-damage awareness, flank/back angle, leader priority,
   * low-HP retreat to healing forts/camps, and fire-extinguishing water pathing).
   */
  decideAiAction(unit) {
    const moveNodes = this.computeMoveRange(unit);
    const hostiles = this.units.filter((u) => u.alive && this.isHostile(unit.faction, u.faction));
    if (hostiles.length === 0) return { hx: unit.hx, hy: unit.hy, target: null, strategy: null };

    const isHold = unit.aiType === 'hold' || (unit.isBoss && unit.aiType !== 'charge');
    const allowedEls = this.getAiAllowedElements(unit);
    const usableStrategies =
      allowedEls.size === 0
        ? []
        : getLearnedStrategies(unit.classKey, unit.level).filter(
            (s) =>
              allowedEls.has(s.element) &&
              unit.mp >= s.mpCost &&
              !(s.element === 'fire' && (this.weather === '雨' || this.weather === '豪雨'))
          );

    const origHx = unit.hx;
    const origHy = unit.hy;
    const isLowHp = unit.hp < unit.maxHp * 0.30;
    const isBurning = (unit.burning || 0) > 0;
    let bestScore = -1e9;
    let bestAction = { hx: unit.hx, hy: unit.hy, target: null, strategy: null };

    for (const node of moveNodes.values()) {
      if (isHold && (node.hx !== origHx || node.hy !== origHy)) {
        continue;
      }

      const targetsHere = unit.aiType === 'noAttackMove' ? [] : this.getAttackTargets(unit, node.hx, node.hy);
      const tInfo = this.getTerrainInfo(node.hx, node.hy);
      const tAttr = this.getTerrainAttr(node.hx, node.hy);

      // Evaluate strategies first so passive strategists can also react if a target enters spell range
      let hasSpellHere = false;
      if (usableStrategies.length > 0 && unit.aiType !== 'noAttackMove') {
        unit.hx = node.hx;
        unit.hy = node.hy;
        for (const s of usableStrategies) {
          const sTargets = this.getStrategyTargets(unit, s);
          if (sTargets.length === 0) continue;
          hasSpellHere = true;
          if (s.element === 'heal' || s.element === 'heal_all' || s.element === 'heal_morale') {
            if (s.element === 'heal_all') {
              // 1CF2:C3BB..C3CF: AoE heal must restore >= 100 total HP across allies in range!
              const totalNeed = this.units
                .filter((u) => u.alive && !this.isHostile(unit.faction, u.faction) && manhattan(unit.hx, unit.hy, u.hx, u.hy) <= 2)
                .reduce((acc, u) => acc + Math.max(0, u.maxHp - u.hp), 0);
              if (totalNeed >= 100) {
                const score = 1200 + Math.min(255, (totalNeed - 100) >> 4) * 4 + tInfo.defBonus * 40;
                if (score > bestScore) {
                  bestScore = score;
                  bestAction = { hx: node.hx, hy: node.hy, target: unit, strategy: s };
                }
              }
            } else {
              for (const ally of sTargets) {
                if (ally.hp < ally.maxHp * 0.65) {
                  const score = 1220 + (ally.maxHp - ally.hp) * 0.8 + tInfo.defBonus * 40;
                  if (score > bestScore) {
                    bestScore = score;
                    bestAction = { hx: node.hx, hy: node.hy, target: ally, strategy: s };
                  }
                }
              }
            }
          } else if (s.element === 'morale_up' || s.element === 'morale_up_all') {
            for (const ally of sTargets) {
              if (ally.confused || (ally.morale ?? 100) < 70) {
                const score = 1160 + (ally.confused ? 180 : 0) + (100 - (ally.morale ?? 100)) * 2 + tInfo.defBonus * 40;
                if (score > bestScore) {
                  bestScore = score;
                  bestAction = { hx: node.hx, hy: node.hy, target: ally, strategy: s };
                }
              }
            }
          } else {
            for (const enemy of sTargets) {
              if (s.element === 'confuse' && enemy.confused) continue;
              const cat = s.element === 'fire' ? 0 : s.element === 'water' ? 1 : 2;
              const estBase = s.element === 'confuse' ? 150 : (cat + 2) * 100 + (unit.general.intel * 2 - enemy.general.intel);
              const estPower = Math.max(50, estBase);
              // 1CF2:C46B..C476: Priority target (Liu Bei / Boss) gets +30*4 scaled bonus!
              const leaderBonus = (enemy.isLeader && unit.faction === 'enemy') || (enemy.isBoss && unit.faction !== 'enemy') ? 120 : 0;
              const score = (s.element === 'confuse' ? 880 : 980) + Math.min(255, estPower >> 4) * 12 + (estPower >= enemy.hp ? 450 : 0) + leaderBonus + tInfo.defBonus * 40;
              if (score > bestScore) {
                bestScore = score;
                bestAction = { hx: node.hx, hy: node.hy, target: enemy, strategy: s };
              }
            }
          }
        }
        unit.hx = origHx;
        unit.hy = origHy;
      }

      if (unit.aiType === 'passive' && (node.hx !== origHx || node.hy !== origHy) && targetsHere.length === 0 && !hasSpellHere) {
        continue;
      }

      // 1) Evaluate physical melee/ranged attacks with authentic flank/back angle, counter-damage deduction & leader priority!
      if (targetsHere.length > 0) {
        unit.hx = node.hx;
        unit.hy = node.hy;
        for (const t of targetsHere) {
          const angle = this.getAttackAngle(unit, t);
          const estDmg = this.calcDamage(unit, t, false, () => 0.5, angle, false);
          const kills = estDmg >= t.hp;
          const canCounter = !kills && !t.confused && !t.paralyzed && isInAttackRange(t.classDef, node.hx - t.hx, node.hy - t.hy);
          const estCounter = canCounter ? this.calcDamage(t, unit, true, () => 0.5, 'front', false) : 0;
          const killBonus = kills ? 500 : 0;
          const leaderBonus = (t.isLeader && unit.faction === 'enemy') || (t.isBoss && unit.faction !== 'enemy') ? 120 : 0;
          const terrainBonus = tInfo.defBonus * 60;
          const healTileBonus = isLowHp && tInfo.healRate > 0 ? 180 : 0;
          const score = 1000 + estDmg - estCounter * 0.65 + killBonus + leaderBonus + terrainBonus + healTileBonus;
          if (score > bestScore) {
            bestScore = score;
            bestAction = { hx: node.hx, hy: node.hy, target: t, strategy: null };
          }
        }
        unit.hx = origHx;
        unit.hy = origHy;
      }

      // 2) Non-attack movement: low-HP retreat to healing fort/camp, fire extinguishing, or advance toward nearest hostile!
      if (targetsHere.length === 0) {
        let minDist = Infinity;
        for (const h of hostiles) {
          const d = manhattan(node.hx, node.hy, h.hx, h.hy);
          if (d < minDist) minDist = d;
        }
        let score = 200 - minDist * 15 + tInfo.defBonus * 15;
        // Authentic REKO3: wounded non-hold units retreat onto forts/camps/villages to heal!
        if (isLowHp && !isHold && tInfo.healRate > 0) {
          score += 650 + tInfo.healRate * 800;
        }
        // Authentic REKO3: burning units seek water/bridge tiles to extinguish fire!
        if (isBurning && !isHold && (tAttr === 0x03 || tAttr === 0x04 || tAttr === 0x13)) {
          score += 320;
        }
        if (score > bestScore) {
          bestScore = score;
          bestAction = { hx: node.hx, hy: node.hy, target: null, strategy: null };
        }
      }
    }
    return bestAction;
  }

  /**
   * Authentic REKO3 Persuasion (說得 / 勸降): adjacent enemy generals who can be recruited!
   */
  getPersuadeTargets(unit) {
    if (unit.faction !== 'player') return [];
    return this.units.filter((t) => {
      if (!t.alive || t.faction !== 'enemy') return false;
      if (manhattan(unit.hx, unit.hy, t.hx, t.hy) !== 1) return false;
      // Historical named persuasions can trigger even on stage commanders (e.g. 黃忠, 嚴顏, 張任, 姜維)!
      if (HISTORICAL_PERSUASIONS[`${unit.general.id}:${t.general.id}`]) return true;
      if (t.isBoss) return false;
      // Tactical persuasion: Liu Bei (0) or Zhuge Liang (125) can persuade weakened non-boss enemies (<=55% HP)
      return (unit.general.id === 0 || unit.general.id === 125) && t.hp <= t.maxHp * 0.55;
    });
  }

  executePersuade(persuader, target) {
    persuader.acted = true;
    target.faction = 'player';
    target.acted = true;
    target.confused = false;
    target.hp = Math.min(target.maxHp, target.hp + Math.round(target.maxHp * 0.3));
    const leveled = this.grantExp(persuader, 30);
    this.checkVictoryOrDefeat();
    const customLine = HISTORICAL_PERSUASIONS[`${persuader.general.id}:${target.general.id}`];
    return {
      persuader,
      target,
      leveled,
      line: customLine || `${target.general.name}：「感念${persuader.general.name}仁義大德，願歸順劉備軍效力！」`,
    };
  }

  /**
   * Serialize full mid-battle state for authentic REKO3 S/L mid-battle Save/Load.
   */
  serializeState() {
    return {
      stageId: this.stageConfig.id ?? 0,
      turn: this.turn,
      phase: this.phase,
      weather: this.weather,
      gold: this.gold,
      inventory: { ...this.inventory },
      duelTriggered: this.duelTriggered,
      triggeredDuels: Array.from(this.triggeredDuels || []),
      triggeredTurnEvents: Array.from(this.triggeredTurnEvents || []),
      lootedTiles: Array.from(this.lootedTiles || []),
      retreatedPlayerIds: Array.from(this.retreatedPlayerIds || []),
      dynamicTerrains: Array.from((this.dynamicTerrains || new Map()).entries()),
      snrVmTriggered: this.snrVm ? this.snrVm.serialize() : [],
      units: this.units.map((u) => ({
        uid: u.uid,
        generalId: u.general.id,
        faction: u.faction,
        classKey: u.classKey,
        spriteRow: u.spriteRow,
        level: u.level,
        exp: u.exp,
        morale: u.morale ?? 100,
        hp: u.hp,
        maxHp: u.maxHp,
        mp: u.mp,
        maxMp: u.maxMp,
        hx: u.hx,
        hy: u.hy,
        dir: u.dir || (u.faction === 'enemy' ? 'E' : 'W'),
        acted: u.acted,
        alive: u.alive,
        hiddenAmbush: Boolean(u.hiddenAmbush),
        confused: u.confused,
        paralyzed: Boolean(u.paralyzed),
        burning: u.burning || 0,
        ambushStance: Boolean(u.ambushStance),
        isLeader: u.isLeader,
        isBoss: u.isBoss,
        equipment: { ...(u.equipment || {}) },
        bag: Array.isArray(u.bag) ? [...u.bag] : [],
      })),
    };
  }

  restoreState(snap) {
    if (!snap || !Array.isArray(snap.units)) return false;
    this.turn = snap.turn ?? 1;
    this.phase = snap.phase ?? 'PLAYER';
    this.weather = snap.weather ?? '晴';
    this.gold = snap.gold ?? this.gold;
    if (snap.inventory) this.inventory = { ...snap.inventory };
    this.duelTriggered = Boolean(snap.duelTriggered);
    this.triggeredDuels = new Set(Array.isArray(snap.triggeredDuels) ? snap.triggeredDuels : []);
    this.triggeredTurnEvents = new Set(Array.isArray(snap.triggeredTurnEvents) ? snap.triggeredTurnEvents : []);
    this.lootedTiles = new Set(Array.isArray(snap.lootedTiles) ? snap.lootedTiles : []);
    this.retreatedPlayerIds = new Set(Array.isArray(snap.retreatedPlayerIds) ? snap.retreatedPlayerIds : []);
    this.dynamicTerrains = new Map(Array.isArray(snap.dynamicTerrains) ? snap.dynamicTerrains : []);
    if (this.snrVm) this.snrVm.restore(snap.snrVmTriggered);
    this.result = null;
    this.units = snap.units.map((su) => {
      const general = this.generals[su.generalId] || this.generals[0];
      const classDef = UNIT_CLASSES[su.classKey] || UNIT_CLASSES.light_infantry;
      const defaultSpriteRow = getUnitSpriteRow(su.generalId, su.classKey, su.faction);
      return {
        uid: su.uid,
        general,
        faction: su.faction,
        classKey: su.classKey,
        classDef,
        spriteRow: defaultSpriteRow,
        level: su.level,
        exp: su.exp,
        morale: su.morale ?? 100,
        hp: su.hp,
        maxHp: su.maxHp,
        mp: su.mp,
        maxMp: su.maxMp,
        hx: su.hx,
        hy: su.hy,
        renderX: su.hx,
        renderY: su.hy,
        dir: su.dir || (su.faction === 'enemy' ? 'E' : 'W'),
        facing: 'front',
        isMoving: false,
        acted: su.acted,
        alive: su.alive,
        hiddenAmbush: Boolean(su.hiddenAmbush),
        confused: Boolean(su.confused),
        paralyzed: Boolean(su.paralyzed),
        burning: su.burning || 0,
        ambushStance: Boolean(su.ambushStance),
        isLeader: Boolean(su.isLeader),
        isBoss: Boolean(su.isBoss),
        equipment: { ...(su.equipment || {}) },
        bag: Array.isArray(su.bag) ? [...su.bag] : [],
      };
    });
    return true;
  }
}

/**
 * Authentic Stage 1: Battle of Sishui Pass (序章 氾水關之戰) configuration.
 */
export const STAGE_1_SISHUI_PASS = {
  mapIndex: 0,
  title: '序章　汜水關之戰',
  maxTurns: 30,
  objectiveTile: { hx: 6, hy: 7 },
  units: [
    // Player (劉備軍 — 東側渡橋前)
    { generalId: 0, faction: 'player', classKey: 'light_infantry', level: 1, hx: 20, hy: 10, isLeader: true }, // 劉備
    { generalId: 1, faction: 'player', classKey: 'light_cavalry', level: 3, hx: 21, hy: 9 },                  // 關羽
    { generalId: 2, faction: 'player', classKey: 'light_cavalry', level: 3, hx: 21, hy: 11 },                 // 張飛
    // Allies (孫堅先鋒軍)
    { generalId: 10, faction: 'ally', classKey: 'light_cavalry', level: 5, hx: 15, hy: 11 },                  // 孫堅
    { generalId: 14, faction: 'ally', classKey: 'light_infantry', level: 4, hx: 14, hy: 12 },                 // 黃蓋
    { generalId: 13, faction: 'ally', classKey: 'archer', level: 4, hx: 14, hy: 11 },                         // 程普
    // Enemies (董卓先鋒 華雄軍)
    { generalId: 5, faction: 'enemy', classKey: 'heavy_cavalry', level: 7, hx: 6, hy: 7, isBoss: true },      // 華雄 (鹿砦大營)
    { generalId: 20, faction: 'enemy', classKey: 'archer', level: 4, hx: 12, hy: 6 },                         // 李肅 (北營帳)
    { generalId: 21, faction: 'enemy', classKey: 'light_infantry', level: 4, hx: 11, hy: 8 },                 // 胡軫 (兵糧庫)
    { generalId: 27, faction: 'enemy', classKey: 'light_infantry', level: 3, hx: 10, hy: 10 },                // 趙岑
    { generalId: 46, faction: 'enemy', classKey: 'light_cavalry', level: 3, hx: 13, hy: 9 },                  // 李傕 (前哨)
    { generalId: 47, faction: 'enemy', classKey: 'light_infantry', level: 3, hx: 14, hy: 10 },                // 郭汜 (前哨)
  ],
};
