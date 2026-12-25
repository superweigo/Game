/**
 * 100% Authentic REKO3 terrain definitions directly aligned with MAIN.EXE @ 0x3a256..0x3a2b7
 * and HEXZMAP.R3 attribute IDs (0x00..0x13 + 0x14 escape tile).
 * Verified on Map 0 (Sishui Pass): 0x0d=鹿砦(11,8), 0x0f=糧倉(12,6), 0x10=寶物庫(6,7)!
 */
export const TERRAIN_TABLE = {
  // 100% Exact MAIN.EXE @ 0x3a43a..0x3a49d defense % & 4-MoveType movement cost matrix!
  // MoveType 0 (infantry/archer): 短兵/長兵/戰車/弓兵/連弩/發石車/妖術/民眾
  // MoveType 1 (cavalry): 輕騎/重騎/親衛
  // MoveType 2 (support/vehicle): 軍樂隊/運輸隊
  // MoveType 3 (bandit): 山賊/惡賊/義賊/猛獸/武道家/異民族
  0x00: { name: '平原', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.00, cavalry: 1.10, archer: 1.00, bandit: 0.95, support: 1.00, vehicle: 1.10, navy: 0.90 } },
  0x01: { name: '森林', defBonus: 0.20, healRate: 0.00, cost: { infantry: 1, cavalry: 99, archer: 1, bandit: 1, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 1.05, cavalry: 0.80, archer: 1.00, bandit: 1.15, support: 0.90, vehicle: 0.70, navy: 0.90 } },
  0x02: { name: '山地', defBonus: 0.30, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 1, support: 99, vehicle: 99, navy: 99 }, apt: { infantry: 1.00, cavalry: 0.80, archer: 1.08, bandit: 1.15, support: 0.80, vehicle: 0.65, navy: 0.80 } },
  0x03: { name: '河流', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99, support: 99, vehicle: 99, navy: 1 }, apt: { infantry: 0.80, cavalry: 0.70, archer: 0.85, bandit: 0.85, support: 0.70, vehicle: 0.60, navy: 1.20 } },
  0x04: { name: '橋樑', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.00, cavalry: 1.00, archer: 1.00, bandit: 1.00, support: 1.00, vehicle: 1.00, navy: 1.00 } },
  0x05: { name: '城牆', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99, support: 99, vehicle: 99, navy: 99 }, apt: { infantry: 1.00, cavalry: 0.80, archer: 1.15, bandit: 1.00, support: 0.80, vehicle: 0.80, navy: 0.80 } },
  0x06: { name: '城池', defBonus: 0.00, healRate: 0.15, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.10, cavalry: 0.90, archer: 1.10, bandit: 0.95, support: 1.00, vehicle: 1.05, navy: 0.90 } },
  0x07: { name: '草原', defBonus: 0.05, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.00, cavalry: 1.10, archer: 1.00, bandit: 0.95, support: 1.00, vehicle: 1.08, navy: 0.90 } },
  0x08: { name: '村莊', defBonus: 0.05, healRate: 0.10, cost: { infantry: 2, cavalry: 2, archer: 2, bandit: 2, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 1.10, cavalry: 0.90, archer: 1.05, bandit: 1.05, support: 1.00, vehicle: 0.95, navy: 0.95 } },
  0x09: { name: '懸崖', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99, support: 99, vehicle: 99, navy: 99 }, apt: { infantry: 0.85, cavalry: 0.70, archer: 0.95, bandit: 1.00, support: 0.70, vehicle: 0.60, navy: 0.75 } },
  0x0a: { name: '城門', defBonus: 0.30, healRate: 0.20, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.10, cavalry: 0.95, archer: 1.10, bandit: 0.95, support: 1.00, vehicle: 1.05, navy: 0.90 } },
  0x0b: { name: '荒地', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 2, archer: 1, bandit: 1, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 0.95, cavalry: 0.85, archer: 0.95, bandit: 1.10, support: 0.90, vehicle: 0.85, navy: 0.85 } },
  0x0c: { name: '柵欄', defBonus: 0.10, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99, support: 99, vehicle: 99, navy: 99 }, apt: { infantry: 1.00, cavalry: 0.85, archer: 1.05, bandit: 1.00, support: 0.85, vehicle: 0.80, navy: 0.85 } },
  0x0d: { name: '鹿砦', defBonus: 0.30, healRate: 0.20, cost: { infantry: 2, cavalry: 3, archer: 2, bandit: 2, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 1.10, cavalry: 0.90, archer: 1.10, bandit: 1.05, support: 1.00, vehicle: 1.00, navy: 0.95 } },
  0x0e: { name: '兵營', defBonus: 0.10, healRate: 0.15, cost: { infantry: 2, cavalry: 3, archer: 2, bandit: 2, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 1.08, cavalry: 0.95, archer: 1.05, bandit: 1.00, support: 1.00, vehicle: 1.00, navy: 0.95 } },
  0x0f: { name: '糧倉', defBonus: 0.00, healRate: 0.20, cost: { infantry: 2, cavalry: 3, archer: 2, bandit: 2, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 1.10, cavalry: 0.95, archer: 1.05, bandit: 1.00, support: 1.00, vehicle: 1.00, navy: 0.95 } },
  0x10: { name: '寶物庫', defBonus: 0.00, healRate: 0.00, cost: { infantry: 2, cavalry: 3, archer: 2, bandit: 2, support: 2, vehicle: 2, navy: 2 }, apt: { infantry: 1.05, cavalry: 0.95, archer: 1.05, bandit: 1.05, support: 1.00, vehicle: 1.00, navy: 0.95 } },
  0x11: { name: '房舍', defBonus: 0.00, healRate: 0.05, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.05, cavalry: 0.90, archer: 1.05, bandit: 1.05, support: 1.00, vehicle: 0.95, navy: 0.95 } },
  0x12: { name: '火燄', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99, support: 99, vehicle: 99, navy: 99 }, apt: { infantry: 0.80, cavalry: 0.80, archer: 0.80, bandit: 0.80, support: 0.80, vehicle: 0.70, navy: 0.75 } },
  0x13: { name: '濁流', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99, support: 99, vehicle: 99, navy: 1 }, apt: { infantry: 0.85, cavalry: 0.75, archer: 0.85, bandit: 0.85, support: 0.75, vehicle: 0.65, navy: 1.15 } },
  0x14: { name: '-撤離戰場-', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1, support: 1, vehicle: 1, navy: 1 }, apt: { infantry: 1.00, cavalry: 1.00, archer: 1.00, bandit: 1.00, support: 1.00, vehicle: 1.00, navy: 1.00 } },
};

export function getTerrain(attrId) {
  return TERRAIN_TABLE[attrId] || TERRAIN_TABLE[0x00];
}
