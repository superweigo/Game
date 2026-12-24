/**
 * Full authentic 1995 REKO3 36-strategy table & 19-class learning level table
 * directly extracted from MAIN.EXE (0x3a6ea..0x3a7b8 names, 0x3a86c MP costs, 0x3a890 class x strategy levels).
 */
const FIRE_TERRAINS = new Set([0x00, 0x01, 0x06, 0x07, 0x08, 0x0a, 0x0d, 0x0e, 0x0f, 0x10, 0x11]);
const ROCK_TERRAINS = new Set([0x02, 0x06, 0x0a, 0x0b, 0x0d]);
const WATER_TERRAINS = new Set([0x03, 0x04, 0x13]);

export const STRATEGIES = [
  // === 0..4 火攻系 (MAIN.EXE 0x3a848 range codes: 0,1,2,0,1 -> maxRange 1,2,3,1,2; MP: 4,8,12,16,20) ===
  { id: 'fire',            name: '焦　熱', element: 'fire', mpCost: 4,  minRange: 1, maxRange: 1, power: 1.0,  targetType: 'enemy', validTerrains: FIRE_TERRAINS,  desc: '初階火計（周圍1格、晴天+15%）' },
  { id: 'fire_dragon',     name: '火　龍', element: 'fire', mpCost: 8,  minRange: 1, maxRange: 2, power: 1.55, targetType: 'enemy', validTerrains: FIRE_TERRAINS,  desc: '中階大火計（射程1～2格）' },
  { id: 'fierce_fire',     name: '猛　火', element: 'fire', mpCost: 12, minRange: 1, maxRange: 3, power: 2.05, targetType: 'enemy', validTerrains: FIRE_TERRAINS,  desc: '高階烈火計（射程1～3格）' },
  { id: 'great_fire',      name: '大焦熱', element: 'fire', mpCost: 16, minRange: 1, maxRange: 1, power: 1.35, targetType: 'enemy', validTerrains: FIRE_TERRAINS, aoeRadius: 1, desc: '範圍火計（周圍1格＋十字波及）' },
  { id: 'great_dragon',    name: '大火龍', element: 'fire', mpCost: 20, minRange: 1, maxRange: 2, power: 1.95, targetType: 'enemy', validTerrains: FIRE_TERRAINS, aoeRadius: 1, desc: '終極範圍火龍計（射程1～2格＋3×3波及）' },

  // === 5..9 水攻系 (MAIN.EXE 0x3a848 range codes: 0,1,2,0,1; MP: 6,10,14,18,22) ===
  { id: 'whirlpool',       name: '漩　渦', element: 'water', mpCost: 6,  minRange: 1, maxRange: 1, power: 1.25, targetType: 'enemy', validTerrains: WATER_TERRAINS, desc: '初階水計（周圍1格、雨天+35%）' },
  { id: 'torrent',         name: '濁　流', element: 'water', mpCost: 10, minRange: 1, maxRange: 2, power: 1.80, targetType: 'enemy', validTerrains: WATER_TERRAINS, desc: '中階急流計（射程1～2格）' },
  { id: 'tsunami',         name: '海　嘯', element: 'water', mpCost: 14, minRange: 1, maxRange: 3, power: 2.50, targetType: 'enemy', validTerrains: WATER_TERRAINS, desc: '高階海嘯水計（射程1～3格）' },
  { id: 'great_whirl',     name: '大漩渦', element: 'water', mpCost: 18, minRange: 1, maxRange: 1, power: 1.45, targetType: 'enemy', validTerrains: WATER_TERRAINS, aoeRadius: 1, desc: '範圍水計（周圍1格＋十字波及）' },
  { id: 'great_torrent',   name: '大濁流', element: 'water', mpCost: 22, minRange: 1, maxRange: 2, power: 2.05, targetType: 'enemy', validTerrains: WATER_TERRAINS, aoeRadius: 1, desc: '終極範圍濁流計（射程1～2格＋3×3波及）' },

  // === 10..14 落石系 (MAIN.EXE 0x3a848 range codes: 0,1,2,0,1; MP: 8,12,16,20,24) ===
  { id: 'rockfall',        name: '落　石', element: 'rock', mpCost: 8,  minRange: 1, maxRange: 1, power: 1.30, targetType: 'enemy', validTerrains: ROCK_TERRAINS,  desc: '於山地／荒地引發落石（周圍1格）' },
  { id: 'landslide',       name: '山　崩', element: 'rock', mpCost: 12, minRange: 1, maxRange: 2, power: 2.00, targetType: 'enemy', validTerrains: ROCK_TERRAINS,  desc: '中階山崩地裂（射程1～2格）' },
  { id: 'flash_flood',     name: '山　洪', element: 'rock', mpCost: 16, minRange: 1, maxRange: 3, power: 2.45, targetType: 'enemy', validTerrains: ROCK_TERRAINS,  desc: '高階山洪爆發（射程1～3格）' },
  { id: 'great_rock',      name: '大落石', element: 'rock', mpCost: 20, minRange: 1, maxRange: 1, power: 1.50, targetType: 'enemy', validTerrains: ROCK_TERRAINS, aoeRadius: 1, desc: '範圍落石（周圍1格＋十字波及）' },
  { id: 'great_slide',     name: '大山崩', element: 'rock', mpCost: 24, minRange: 1, maxRange: 2, power: 2.15, targetType: 'enemy', validTerrains: ROCK_TERRAINS, aoeRadius: 1, desc: '終極範圍山崩（射程1～2格＋3×3波及）' },

  // === 15..17 妨礙・混亂系 (MAIN.EXE 0x3a848: 0,2,0 -> 1/3/1; MP: 8,16,24) ===
  { id: 'false_info',      name: '假情報', element: 'confuse',     mpCost: 8,  minRange: 1, maxRange: 1, power: 0,  hitBonus: 0,  targetType: 'enemy', validTerrains: null, desc: '使周圍1格敵軍陷入混亂、無法行動' },
  { id: 'decoy',           name: '偽　兵', element: 'confuse',     mpCost: 16, minRange: 1, maxRange: 3, power: 10, hitBonus: 12, targetType: 'enemy', validTerrains: null, desc: '中階混亂計（射程1～3格、高命中）' },
  { id: 'disguise',        name: '偽　裝', element: 'confuse',     mpCost: 24, minRange: 1, maxRange: 3, power: 20, hitBonus: 22, targetType: 'enemy', validTerrains: null, desc: '高階遠程混亂計（射程1～3格、極高命中）' },

  // === 18..20 妨礙・降士氣系 (MAIN.EXE 0x3a848: 0,1,2 -> 1/2/3; MP: 4,8,16) ===
  { id: 'confuse',         name: '牽　制', element: 'morale_down', mpCost: 4,  minRange: 1, maxRange: 1, power: 24, hitBonus: 5,  targetType: 'enemy', validTerrains: null, desc: '降低周圍1格敵軍士氣（歸0則混亂）' },
  { id: 'taunt',           name: '挑　撥', element: 'morale_down', mpCost: 8,  minRange: 1, maxRange: 2, power: 40, hitBonus: 12, targetType: 'enemy', validTerrains: null, desc: '大幅重挫敵軍士氣（射程1～2格）' },
  { id: 'oppress',         name: '欺　壓', element: 'morale_down', mpCost: 16, minRange: 1, maxRange: 3, power: 60, hitBonus: 20, targetType: 'enemy', validTerrains: null, desc: '重挫敵軍士氣至谷底（射程1～3格）' },

  // === 21..23 輔助・單體士氣恢復系 (MAIN.EXE 0x3a848: 0,1,2 -> 1/2/3; MP: 4,8,12) ===
  { id: 'inspire',         name: '激　勵', element: 'morale_up', mpCost: 4,  minRange: 0, maxRange: 1, power: 25, targetType: 'friendly_any', validTerrains: null, desc: '少量恢復周圍1格單體士氣並解混亂' },
  { id: 'support',         name: '支　援', element: 'morale_up', mpCost: 8,  minRange: 0, maxRange: 2, power: 45, targetType: 'friendly_any', validTerrains: null, desc: '恢復單體士氣並解混亂（射程0～2格）' },
  { id: 'encourage',       name: '鼓　舞', element: 'morale_up', mpCost: 12, minRange: 0, maxRange: 3, power: 75, targetType: 'friendly_any', validTerrains: null, desc: '大量恢復單體士氣並解混亂（射程0～3格）' },

  // === 24..26 恢復・單體兵力系 (MAIN.EXE 0x3a848: 0,1,2 -> 1/2/3; MP: 6,10,14) ===
  { id: 'heal',            name: '援　助', element: 'heal', mpCost: 6,  minRange: 0, maxRange: 1, power: 0.28, targetType: 'friendly', validTerrains: null, desc: '少量恢復周圍1格我軍兵力' },
  { id: 'supply',          name: '補　給', element: 'heal', mpCost: 10, minRange: 0, maxRange: 2, power: 0.55, targetType: 'friendly', validTerrains: null, desc: '恢復單體我軍兵力（射程0～2格）' },
  { id: 'relief',          name: '救　濟', element: 'heal', mpCost: 14, minRange: 0, maxRange: 3, power: 0.90, targetType: 'friendly', validTerrains: null, desc: '大量恢復單體我軍兵力（射程0～3格）' },

  // === 27..29 恢復・單體兵力＆士氣雙效系 (MAIN.EXE 0x3a848: 0,1,2 -> 1/2/3; MP: 12,20,28) ===
  { id: 'nurse',           name: '看　護', element: 'heal_morale', mpCost: 12, minRange: 0, maxRange: 1, power: 0.25, moraleGain: 25, targetType: 'friendly_any', validTerrains: null, desc: '少量恢復周圍1格兵力與士氣' },
  { id: 'cure',            name: '治　癒', element: 'heal_morale', mpCost: 20, minRange: 0, maxRange: 2, power: 0.50, moraleGain: 45, targetType: 'friendly_any', validTerrains: null, desc: '恢復單體兵力與士氣（射程0～2格）' },
  { id: 'lifesave',        name: '救　命', element: 'heal_morale', mpCost: 28, minRange: 0, maxRange: 3, power: 0.85, moraleGain: 75, targetType: 'friendly_any', validTerrains: null, desc: '大量恢復單體兵力與士氣（射程0～3格）' },

  // === 30..32 輔助・範圍士氣恢復系 (MAIN.EXE MP: 16, 24, 32) ===
  { id: 'great_inspire',   name: '大激勵', element: 'morale_up_all', mpCost: 16, minRange: 0, maxRange: 0, power: 25, targetType: 'self_aoe_any', validTerrains: null, desc: '少量恢復周圍我軍士氣並解混亂' },
  { id: 'great_support',   name: '大支援', element: 'morale_up_all', mpCost: 24, minRange: 0, maxRange: 0, power: 45, targetType: 'self_aoe_any', validTerrains: null, desc: '恢復周圍我軍士氣並解混亂' },
  { id: 'great_encourage', name: '大鼓舞', element: 'morale_up_all', mpCost: 32, minRange: 0, maxRange: 0, power: 75, targetType: 'self_aoe_any', validTerrains: null, desc: '大量恢復周圍我軍士氣並解混亂' },

  // === 33..35 恢復・範圍兵力系 (MAIN.EXE MP: 24, 32, 40) ===
  { id: 'heal_all',        name: '大援助', element: 'heal_all', mpCost: 24, minRange: 0, maxRange: 0, power: 0.30, targetType: 'self_aoe', validTerrains: null, desc: '少量恢復周圍我軍兵力' },
  { id: 'great_supply',    name: '大補給', element: 'heal_all', mpCost: 32, minRange: 0, maxRange: 0, power: 0.60, targetType: 'self_aoe', validTerrains: null, desc: '恢復周圍我軍兵力' },
  { id: 'great_relief',    name: '大救濟', element: 'heal_all', mpCost: 40, minRange: 0, maxRange: 0, power: 0.90, targetType: 'self_aoe', validTerrains: null, desc: '大量恢復周圍我軍兵力' },
];

/**
 * Exact MAIN.EXE @ 0x3a890 (36 strategies x 19 classes) learning level table.
 * Only strategies listed for a class can ever be learned by that class (max learning level in REKO3 is Lv.40).
 */
const INFANTRY_ADV = { fire: 6, false_info: 12, fire_dragon: 18, inspire: 24, heal: 28 };
const ARCHER_ADV   = { whirlpool: 6, false_info: 12, torrent: 18, inspire: 24, heal: 28 };
const CAVALRY_ADV  = { confuse: 8, inspire: 12, taunt: 20 };
const BEAST_TABLE  = { false_info: 1, confuse: 1, decoy: 8, taunt: 16, disguise: 24, oppress: 32 };

export const CLASS_STRATEGY_LEVELS = {
  // 0: 短兵
  light_infantry:   { fire: 6, false_info: 12 },
  // 1: 長兵, 2: 戰車 (and guard_infantry alias)
  heavy_infantry:   INFANTRY_ADV,
  guard_infantry:   INFANTRY_ADV,
  chariot:          INFANTRY_ADV,
  // 3: 弓兵
  archer:           { whirlpool: 6, false_info: 12 },
  // 4: 連弩兵, 5: 發石車
  crossbow:         ARCHER_ADV,
  catapult:         ARCHER_ADV,
  // 6: 輕騎兵
  light_cavalry:    { confuse: 8, inspire: 12 },
  // 7: 重騎兵, 8: 近衛隊 (親衛隊)
  heavy_cavalry:    CAVALRY_ADV,
  royal_cavalry:    CAVALRY_ADV,
  // 9: 山賊
  bandit:           { rockfall: 1, landslide: 8, confuse: 8, false_info: 12, inspire: 16, heal: 20 },
  // 10: 惡賊
  evil_bandit:      { rockfall: 1, landslide: 8, confuse: 8, false_info: 12, flash_flood: 16, inspire: 16, heal: 20, great_rock: 24 },
  // 11: 義賊
  righteous_bandit: { rockfall: 1, landslide: 8, confuse: 8, false_info: 12, flash_flood: 16, inspire: 16, heal: 20, great_rock: 24, great_slide: 32 },
  // 12: 軍樂隊
  drum_corps:       { inspire: 1, support: 8, encourage: 16, great_inspire: 24, great_support: 32, great_encourage: 40 },
  // 13: 猛獸兵團 (and beast_tamer alias)
  beast_corps:      BEAST_TABLE,
  beast_tamer:      BEAST_TABLE,
  // 14: 武術家隊
  martial_artist:   { fire: 1, fire_dragon: 8, fierce_fire: 16, great_fire: 24, great_dragon: 32 },
  // 15: 妖術師 (30 strategies, max Lv.40)
  mystic: {
    fire: 1, fire_dragon: 4, fierce_fire: 12, great_fire: 22, great_dragon: 32,
    whirlpool: 1, torrent: 4, tsunami: 12, great_whirl: 24, great_torrent: 34,
    rockfall: 1, landslide: 6, flash_flood: 14, great_rock: 26, great_slide: 36,
    false_info: 1, decoy: 6, disguise: 14,
    confuse: 1, taunt: 8, oppress: 16,
    nurse: 1, cure: 8, lifesave: 16,
    great_inspire: 18, great_support: 28, great_encourage: 38,
    heal_all: 20, great_supply: 30, great_relief: 40,
  },
  // 16: 異民族
  foreign_tribe:    { whirlpool: 1, torrent: 8, tsunami: 16, great_whirl: 24, great_torrent: 32 },
  // 17: 民眾
  civilian:         {},
  // 18: 運輸隊
  supply_wagon:     { heal: 1, supply: 8, relief: 16, heal_all: 24, great_supply: 32, great_relief: 40 },
};

export function canClassLearnStrategy(classKey, strategyId, level) {
  const table = CLASS_STRATEGY_LEVELS[classKey];
  if (!table) return false;
  const reqLv = table[strategyId];
  return typeof reqLv === 'number' && level >= reqLv;
}

export function getLearnedStrategies(classKey, level) {
  const table = CLASS_STRATEGY_LEVELS[classKey];
  if (!table) return [];
  return STRATEGIES.filter((s) => typeof table[s.id] === 'number' && level >= table[s.id]);
}

export function getStrategyById(id) {
  return STRATEGIES.find((s) => s.id === id) || null;
}

/**
 * 100% Bit-Exact 1995 MAIN.EXE (0x3A848 + 1CF2:B246..B259) strategy range shape predicate:
 * Because strategy calls set bit 7 (0x80), 1CF2:B256 executes `INC rangeCode`:
 * - Initial tier (maxRange === 1: 焦熱/漩渦/落石/假情報/牽制/激勵/援助/看護/大焦熱/大漩渦/大落石):
 *     rangeCode 0 -> 1 => 周圍九宮格 8 格 (cheb <= 1, plus self if minRange === 0)!
 * - Mid tier (maxRange === 2: 火龍/濁流/山崩/挑撥/支援/補給/治癒/大火龍/大濁流/大山崩):
 *     rangeCode 1 -> 2 => 周圍 12 格 (man <= 2)!
 * - High tier (maxRange === 3: 猛火/海嘯/山洪/偽兵/偽裝/欺壓/鼓舞/救濟/救命):
 *     rangeCode 2 -> 3 => 周圍 20 格 (5x5 minus 4 corners: cheb <= 2 && !(ax===2 && ay===2))!
 * - Self AoE (self_aoe / self_aoe_any): man <= 2!
 */
export function isInStrategyRange(strategy, dx, dy) {
  if (!strategy) return false;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const man = ax + ay;
  const cheb = Math.max(ax, ay);
  if (strategy.targetType === 'self_aoe' || strategy.targetType === 'self_aoe_any') {
    return man <= 2;
  }
  const minR = strategy.minRange ?? 1;
  const maxR = strategy.maxRange ?? 1;
  if (man === 0) return minR === 0;
  if (maxR <= 1) return cheb <= 1;
  if (maxR === 2) return man <= 2;
  return cheb <= 2 && !(ax === 2 && ay === 2);
}
