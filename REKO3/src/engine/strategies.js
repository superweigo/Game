/**
 * Full authentic 1995 REKO3 strategy table directly aligned with MAIN.EXE (0x3a6ea..0x3a7be):
 * Fire, Water, Rock (single + AoE 大XX), Morale Down (假情報/偽兵/偽裝),
 * Confuse/Taunt (牽制/挑撥/欺壓), Support/Morale Up (激勵/鼓舞/大鼓舞), and Heal (援助/補給/救濟/大援助/大補給).
 */
const FIRE_TERRAINS = new Set([0x00, 0x01, 0x02, 0x07, 0x08, 0x0b, 0x0d, 0x0f, 0x10]);
const ROCK_TERRAINS = new Set([0x0a, 0x0b, 0x06, 0x0e, 0x10]);
const WATER_TERRAINS = new Set([0x03, 0x04, 0x0c]);

export const STRATEGIES = [
  // === 火攻系 ===
  { id: 'fire',          name: '焦　熱', element: 'fire', mpCost: 4,  minRange: 1, maxRange: 2, power: 1.0,  minLevel: 1,  targetType: 'enemy', validTerrains: FIRE_TERRAINS,  desc: '初階火計（晴天+15%）' },
  { id: 'fire_dragon',   name: '火　龍', element: 'fire', mpCost: 8,  minRange: 1, maxRange: 3, power: 1.55, minLevel: 8,  targetType: 'enemy', validTerrains: FIRE_TERRAINS,  desc: '中階大火計' },
  { id: 'fierce_fire',   name: '猛　火', element: 'fire', mpCost: 12, minRange: 1, maxRange: 3, power: 2.05, minLevel: 16, targetType: 'enemy', validTerrains: FIRE_TERRAINS,  desc: '高階烈火計' },
  { id: 'great_fire',    name: '大焦熱', element: 'fire', mpCost: 14, minRange: 1, maxRange: 3, power: 1.35, minLevel: 18, targetType: 'enemy', validTerrains: FIRE_TERRAINS, aoeRadius: 1, desc: '範圍火計（周圍敵軍）' },
  { id: 'great_dragon',  name: '大火龍', element: 'fire', mpCost: 20, minRange: 1, maxRange: 4, power: 1.95, minLevel: 26, targetType: 'enemy', validTerrains: FIRE_TERRAINS, aoeRadius: 1, desc: '終極範圍火龍計' },

  // === 水攻系 ===
  { id: 'whirlpool',     name: '漩　渦', element: 'water', mpCost: 4,  minRange: 1, maxRange: 2, power: 1.25, minLevel: 1,  targetType: 'enemy', validTerrains: WATER_TERRAINS, desc: '初階水計（雨天+35%）' },
  { id: 'torrent',       name: '濁　流', element: 'water', mpCost: 8,  minRange: 1, maxRange: 3, power: 1.80, minLevel: 10, targetType: 'enemy', validTerrains: WATER_TERRAINS, desc: '中階急流計' },
  { id: 'tsunami',       name: '海　嘯', element: 'water', mpCost: 14, minRange: 1, maxRange: 4, power: 2.50, minLevel: 20, targetType: 'enemy', validTerrains: WATER_TERRAINS, desc: '高階海嘯水計' },
  { id: 'great_whirl',   name: '大漩渦', element: 'water', mpCost: 14, minRange: 1, maxRange: 3, power: 1.45, minLevel: 18, targetType: 'enemy', validTerrains: WATER_TERRAINS, aoeRadius: 1, desc: '範圍水計（周圍敵軍）' },
  { id: 'great_torrent', name: '大濁流', element: 'water', mpCost: 20, minRange: 1, maxRange: 4, power: 2.05, minLevel: 26, targetType: 'enemy', validTerrains: WATER_TERRAINS, aoeRadius: 1, desc: '終極範圍濁流計' },

  // === 落石系 ===
  { id: 'rockfall',      name: '落　石', element: 'rock', mpCost: 5,  minRange: 1, maxRange: 2, power: 1.30, minLevel: 1,  targetType: 'enemy', validTerrains: ROCK_TERRAINS,  desc: '於山地／荒地引發落石' },
  { id: 'landslide',     name: '山　崩', element: 'rock', mpCost: 10, minRange: 1, maxRange: 3, power: 2.00, minLevel: 12, targetType: 'enemy', validTerrains: ROCK_TERRAINS,  desc: '中階山崩地裂' },
  { id: 'flash_flood',   name: '山　洪', element: 'rock', mpCost: 14, minRange: 1, maxRange: 4, power: 2.45, minLevel: 20, targetType: 'enemy', validTerrains: ROCK_TERRAINS,  desc: '高階山洪爆發' },
  { id: 'great_rock',    name: '大落石', element: 'rock', mpCost: 15, minRange: 1, maxRange: 3, power: 1.50, minLevel: 18, targetType: 'enemy', validTerrains: ROCK_TERRAINS, aoeRadius: 1, desc: '範圍落石（周圍敵軍）' },
  { id: 'great_slide',   name: '大山崩', element: 'rock', mpCost: 22, minRange: 1, maxRange: 4, power: 2.15, minLevel: 28, targetType: 'enemy', validTerrains: ROCK_TERRAINS, aoeRadius: 1, desc: '終極範圍山崩' },

  // === 妨礙・混亂／挑撥系 ===
  { id: 'confuse',       name: '牽　制', element: 'confuse',     mpCost: 3,  minRange: 1, maxRange: 2, power: 0,  hitBonus: 0,  minLevel: 1,  targetType: 'enemy', validTerrains: null, desc: '使敵軍陷入混亂' },
  { id: 'taunt',         name: '挑　撥', element: 'confuse',     mpCost: 6,  minRange: 1, maxRange: 3, power: 15, hitBonus: 12, minLevel: 4,  targetType: 'enemy', validTerrains: null, desc: '挑撥敵軍使其混亂並降士氣' },
  { id: 'oppress',       name: '欺　壓', element: 'confuse',     mpCost: 10, minRange: 1, maxRange: 4, power: 25, hitBonus: 22, minLevel: 12, targetType: 'enemy', validTerrains: null, desc: '高命中遠程混亂並重挫士氣' },

  // === 妨礙・降士氣系 ===
  { id: 'false_info',    name: '假情報', element: 'morale_down', mpCost: 4,  minRange: 1, maxRange: 2, power: 22, hitBonus: 5,  minLevel: 2,  targetType: 'enemy', validTerrains: null, desc: '降低敵軍士氣（削弱攻防）' },
  { id: 'decoy',         name: '偽　兵', element: 'morale_down', mpCost: 7,  minRange: 1, maxRange: 3, power: 36, hitBonus: 12, minLevel: 9,  targetType: 'enemy', validTerrains: null, desc: '大幅降低敵軍士氣' },
  { id: 'disguise',      name: '偽　裝', element: 'morale_down', mpCost: 11, minRange: 1, maxRange: 4, power: 52, hitBonus: 18, minLevel: 16, targetType: 'enemy', validTerrains: null, desc: '重挫敵軍士氣至谷底' },

  // === 恢復・兵力系 ===
  { id: 'heal',          name: '援　助', element: 'heal',     mpCost: 4,  minRange: 0, maxRange: 2, power: 0.28, minLevel: 1,  targetType: 'friendly', validTerrains: null, desc: '恢復單體我軍兵力' },
  { id: 'supply',        name: '補　給', element: 'heal',     mpCost: 9,  minRange: 0, maxRange: 3, power: 0.55, minLevel: 10, targetType: 'friendly', validTerrains: null, desc: '大幅恢復單體我軍兵力' },
  { id: 'relief',        name: '救　濟', element: 'heal',     mpCost: 14, minRange: 0, maxRange: 4, power: 0.90, minLevel: 18, targetType: 'friendly', validTerrains: null, desc: '幾乎全滿恢復單體兵力' },
  { id: 'heal_all',      name: '大援助', element: 'heal_all', mpCost: 10, minRange: 0, maxRange: 0, power: 0.30, minLevel: 6,  targetType: 'self_aoe', validTerrains: null, desc: '恢復周圍 2 格我軍兵力' },
  { id: 'great_supply',  name: '大補給', element: 'heal_all', mpCost: 18, minRange: 0, maxRange: 0, power: 0.60, minLevel: 20, targetType: 'self_aoe', validTerrains: null, desc: '大幅恢復周圍全體我軍' },

  // === 恢復・兵力＆士氣雙效系 ===
  { id: 'nurse',         name: '看　護', element: 'heal_morale',     mpCost: 6,  minRange: 0, maxRange: 2, power: 0.25, moraleGain: 20, minLevel: 4,  targetType: 'friendly_any', validTerrains: null, desc: '恢復單體兵力與士氣' },
  { id: 'cure',          name: '治　癒', element: 'heal_morale',     mpCost: 11, minRange: 0, maxRange: 3, power: 0.50, moraleGain: 35, minLevel: 12, targetType: 'friendly_any', validTerrains: null, desc: '大幅恢復單體兵力與士氣' },
  { id: 'lifesave',      name: '救　命', element: 'heal_morale',     mpCost: 16, minRange: 0, maxRange: 4, power: 0.85, moraleGain: 60, minLevel: 22, targetType: 'friendly_any', validTerrains: null, desc: '幾乎全滿恢復兵力與士氣' },
  { id: 'great_support', name: '大支援', element: 'heal_morale_all', mpCost: 14, minRange: 0, maxRange: 0, power: 0.25, moraleGain: 25, minLevel: 16, targetType: 'self_aoe_any', validTerrains: null, desc: '恢復周圍 2 格我軍兵力與士氣' },
  { id: 'great_relief',  name: '大救濟', element: 'heal_morale_all', mpCost: 22, minRange: 0, maxRange: 0, power: 0.55, moraleGain: 45, minLevel: 26, targetType: 'self_aoe_any', validTerrains: null, desc: '大幅恢復周圍全體兵力與士氣' },

  // === 輔助・激勵／鼓舞士氣系 ===
  { id: 'inspire',       name: '激　勵', element: 'inspire',       mpCost: 5,  minRange: 0, maxRange: 2, power: 25, minLevel: 3,  targetType: 'friendly_any', validTerrains: null, desc: '解除混亂、升士氣並回復策略' },
  { id: 'great_inspire', name: '大激勵', element: 'inspire_all',   mpCost: 12, minRange: 0, maxRange: 0, power: 25, minLevel: 14, targetType: 'self_aoe_any', validTerrains: null, desc: '周圍 2 格我軍解除混亂並回策略' },
  { id: 'encourage',     name: '鼓　舞', element: 'morale_up',     mpCost: 6,  minRange: 0, maxRange: 3, power: 40, minLevel: 7,  targetType: 'friendly_any', validTerrains: null, desc: '大幅提升單體我軍士氣' },
  { id: 'great_encourage',name:'大鼓舞', element: 'morale_up_all', mpCost: 12, minRange: 0, maxRange: 0, power: 35, minLevel: 14, targetType: 'self_aoe_any', validTerrains: null, desc: '提升周圍 2 格全體我軍士氣' },
];

export function getStrategyById(id) {
  return STRATEGIES.find((s) => s.id === id) || null;
}
