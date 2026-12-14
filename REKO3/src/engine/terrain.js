/**
 * Authentic REKO3 terrain definitions mapped directly to HEXZMAP.R3 attribute IDs.
 */
export const TERRAIN_TABLE = {
  0x00: { name: '平原', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x01: { name: '森林', defBonus: 0.20, healRate: 0.00, cost: { infantry: 2, cavalry: 3, archer: 2, bandit: 1 } },
  0x02: { name: '林地', defBonus: 0.15, healRate: 0.00, cost: { infantry: 2, cavalry: 2, archer: 2, bandit: 1 } },
  0x03: { name: '河川', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99 } },
  0x04: { name: '橋樑', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x05: { name: '城牆', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99 } },
  0x06: { name: '城門', defBonus: 0.30, healRate: 0.20, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x07: { name: '草地', defBonus: 0.05, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x08: { name: '村莊', defBonus: 0.20, healRate: 0.10, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x09: { name: '高山', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99 } },
  0x0a: { name: '山地', defBonus: 0.25, healRate: 0.00, cost: { infantry: 2, cavalry: 4, archer: 2, bandit: 1 } },
  0x0b: { name: '荒地', defBonus: 0.10, healRate: 0.00, cost: { infantry: 2, cavalry: 2, archer: 2, bandit: 1 } },
  0x0c: { name: '淺灘', defBonus: 0.00, healRate: 0.00, cost: { infantry: 2, cavalry: 3, archer: 2, bandit: 2 } },
  0x0d: { name: '兵糧庫', defBonus: 0.30, healRate: 0.20, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x0e: { name: '城內', defBonus: 0.25, healRate: 0.15, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x0f: { name: '營帳', defBonus: 0.25, healRate: 0.15, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x10: { name: '鹿砦', defBonus: 0.30, healRate: 0.20, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
  0x11: { name: '火燄', defBonus: 0.00, healRate: 0.00, cost: { infantry: 99, cavalry: 99, archer: 99, bandit: 99 } },
  0x12: { name: '濁流', defBonus: 0.00, healRate: 0.00, cost: { infantry: 3, cavalry: 4, archer: 3, bandit: 3 } },
  0x13: { name: '-撤離戰場-', defBonus: 0.00, healRate: 0.00, cost: { infantry: 1, cavalry: 1, archer: 1, bandit: 1 } },
};

export function getTerrain(attrId) {
  return TERRAIN_TABLE[attrId] || TERRAIN_TABLE[0x00];
}
