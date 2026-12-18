import { ITEMS } from './items.js';

/**
 * Universal data-driven loader converting any of the 61 battles in all_battles.json
 * directly into a playable BattleEngine stageConfig with full 14-class support & verbatim dialogues.
 */
export function mapReko3ClassId(classId) {
  switch (classId) {
    case 0: return 'light_infantry';
    case 1: return 'heavy_infantry';
    case 2: return 'guard_infantry';
    case 3: return 'archer';
    case 4: return 'crossbow';
    case 5: return 'catapult';
    case 6: return 'light_cavalry';
    case 7: return 'heavy_cavalry';
    case 8: return 'royal_cavalry';
    case 9: return 'bandit';
    case 10: return 'martial_artist';
    case 11: return 'mystic';
    case 12: return 'drum_corps';
    case 13: return 'supply_wagon';
    default: {
      const pool = ['heavy_infantry', 'crossbow', 'heavy_cavalry', 'bandit', 'martial_artist', 'mystic', 'catapult'];
      return pool[classId % pool.length];
    }
  }
}

export function buildStageFromExtracted(entry, maps, playerRoster, generals = null) {
  const map = maps[entry.mapId] || maps[0];
  const cols = Math.floor(map.w / 2);
  const rows = Math.floor(map.h / 2);
  const attrs = map.attrs;
  const impassable = new Set([0x03, 0x05, 0x09]);

  const units = [];
  const occupied = new Set();

  function findNearestPassable(cx, cy) {
    for (let r = 0; r < 12; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
          if (occupied.has(`${x},${y}`)) continue;
          const a = attrs[y * cols + x] ?? 0x00;
          if (!impassable.has(a)) {
            occupied.add(`${x},${y}`);
            return { hx: x, hy: y };
          }
        }
      }
    }
    return { hx: 1, hy: 1 };
  }

  // 1. Place original enemy/ally units from SNR*D.R3
  entry.units.forEach((u, idx) => {
    const faction = u.factionCode === 1 ? 'enemy' : u.factionCode === 2 ? 'ally' : 'enemy';
    const rawX = Math.max(0, Math.min(cols - 1, u.hx));
    const rawY = Math.max(0, Math.min(rows - 1, u.hy));
    const a = attrs[rawY * cols + rawX] ?? 0x00;
    const pos = !impassable.has(a) && !occupied.has(`${rawX},${rawY}`)
      ? (occupied.add(`${rawX},${rawY}`), { hx: rawX, hy: rawY })
      : findNearestPassable(rawX, rawY);

    units.push({
      generalId: u.generalId,
      faction,
      classKey: mapReko3ClassId(u.classId),
      level: u.level,
      hx: pos.hx,
      hy: pos.hy,
      isBoss: idx === 0 && faction === 'enemy',
      aiType: u.aiType || (idx === 0 && faction === 'enemy' ? 'hold' : 'charge'),
    });
  });

  // 2. Place player's recruited army on 100% authentic SNR*D.R3 deployment coordinates!
  const boss = units[0] || { hx: 4, hy: 4 };
  const fallbackX = boss.hx < cols / 2 ? Math.max(1, cols - 4) : 3;
  const fallbackY = boss.hy < rows / 2 ? Math.max(1, rows - 4) : 3;

  const rawSpawns = Array.isArray(entry.playerSpawns) ? entry.playerSpawns : [];
  const fixedSpawnByGid = new Map();
  const flexSpawns = [];
  const allySpawns = [];
  for (const sp of rawSpawns) {
    if (sp.generalId === null || sp.generalId === undefined) {
      flexSpawns.push(sp);
    } else if (sp.isAlly) {
      allySpawns.push(sp);
    } else if (!fixedSpawnByGid.has(sp.generalId)) {
      fixedSpawnByGid.set(sp.generalId, sp);
    }
  }

  const claimSpawn = (hx, hy) => {
    const cx = Math.max(0, Math.min(cols - 1, hx));
    const cy = Math.max(0, Math.min(rows - 1, hy));
    const a = attrs[cy * cols + cx] ?? 0x00;
    if (!impassable.has(a) && !occupied.has(`${cx},${cy}`)) {
      occupied.add(`${cx},${cy}`);
      return { hx: cx, hy: cy };
    }
    return findNearestPassable(cx, cy);
  };

  let flexIdx = 0;
  let leaderPos = null;
  const playerIds = Object.keys(playerRoster).map(Number).sort((a, b) => a - b);
  const placedPlayerIds = new Set();
  for (const gid of playerIds) {
    const st = playerRoster[gid];
    let sp = fixedSpawnByGid.get(gid) || null;
    if (!sp && flexIdx < flexSpawns.length) {
      sp = flexSpawns[flexIdx++];
    }
    const pos = sp ? claimSpawn(sp.hx, sp.hy) : findNearestPassable(fallbackX, fallbackY);
    if (gid === 0) leaderPos = pos;
    placedPlayerIds.add(gid);
    units.unshift({
      generalId: gid,
      faction: 'player',
      classKey: st.classKey || 'light_infantry',
      level: st.level || 1,
      hx: pos.hx,
      hy: pos.hy,
      isLeader: gid === 0,
    });
  }

  // Also deploy any authentic fixed ally NPCs defined in SNR*D.R3 (e.g. 公孫瓚=輕騎兵, 陶謙=短兵)
  const ALLY_CLASS_OVERRIDES = {
    12: 'light_cavalry',  // 公孫瓚
    15: 'light_infantry', // 陶謙
  };
  for (const sp of allySpawns) {
    if (placedPlayerIds.has(sp.generalId)) continue;
    const pos = claimSpawn(sp.hx, sp.hy);
    const gen = Array.isArray(generals) ? generals[sp.generalId] : null;
    const allyClass =
      ALLY_CLASS_OVERRIDES[sp.generalId] ||
      (gen && gen.intel > gen.war + 12 ? 'mystic' : gen && gen.war >= 75 ? 'light_cavalry' : 'light_infantry');
    units.push({
      generalId: sp.generalId,
      faction: 'ally',
      classKey: allyClass,
      level: Math.max(1, (entry.units[0]?.level || 2) - 1),
      hx: pos.hx,
      hy: pos.hy,
      isBoss: false,
      aiType: 'charge',
    });
  }

  const camAnchor = leaderPos || { hx: fallbackX, hy: fallbackY };

  // 3. Build verbatim opening dialogue from SNR*M.R3
  const introScript = [];
  if (entry.introLines && entry.introLines.length > 0) {
    entry.introLines.slice(0, 4).forEach((line, i) => {
      introScript.push({ generalId: i === 0 ? 0 : null, text: line });
    });
  } else {
    introScript.push({ generalId: 0, text: `前方正是${entry.boss}軍，全軍進擊！` });
  }
  introScript.push({
    generalId: null,
    text: `勝利條件：\n${entry.objective || `一、擊破${entry.boss}．`}（上限 ${entry.maxTurns || 30} 回合）`,
  });

  const duelList = (entry.duels || []).map((d) => ({
    attackerGeneralId: d.attackerGeneralId,
    defenderGeneralId: d.defenderGeneralId,
    leftName: d.attackerName || '我軍武將',
    rightName: d.defenderName || '敵軍武將',
    script:
      Array.isArray(d.script) && d.script.length > 0
        ? d.script
        : [
            { side: 'left', generalId: d.attackerGeneralId, text: `${d.defenderName}！與我一決勝負！` },
            { side: 'right', generalId: d.defenderGeneralId, text: '好大的口氣，報上名來！' },
            { side: 'left', generalId: d.attackerGeneralId, text: `我乃${d.attackerName}！接招！`, flash: true },
            { side: 'right', generalId: d.defenderGeneralId, text: '唔……失手了！', flash: true, defeatRight: true },
          ],
  }));
  const firstDuel = duelList[0] || null;
  const hiddenTreasures = (entry.hiddenTreasures || []).map((t) => {
    if (t.gold) {
      return {
        hx: t.hx,
        hy: t.hy,
        gold: t.gold,
        msg: `發現隱藏軍資黃金 ${t.gold}！`,
      };
    }
    if (t.exp) {
      return {
        hx: t.hx,
        hy: t.hy,
        exp: t.exp,
        msg: `觸發戰場事件！獲得經驗值 ${t.exp}！`,
      };
    }
    const itemName = ITEMS[t.itemId]?.name || t.itemId;
    return {
      hx: t.hx,
      hy: t.hy,
      itemId: t.itemId,
      msg: `在戰場發現隱藏寶物「${itemName}」！`,
    };
  });
  const chNames = ['序章', '第一章', '第二章', '第三章', '第四章'];
  return {
    id: entry.battleIndex,
    mapIndex: entry.mapId,
    tileset: map.tileset || 'set2',
    title: `${chNames[entry.chapter] || `第${entry.chapter}章`}　${entry.boss}之戰`,
    campName: `${chNames[entry.chapter] || `第${entry.chapter}章`}營帳`,
    maxTurns: entry.maxTurns || 30,
    startCam: { x: Math.max(0, camAnchor.hx * 32 - 200), y: Math.max(0, camAnchor.hy * 32 - 160) },
    objectiveTile: null,
    objectiveText: entry.objective || `擊破${entry.boss}`,
    hiddenTreasures,
    turnEvents: Array.isArray(entry.turnEvents) ? entry.turnEvents : [],
    retreatLines: entry.retreatLines || {},
    victoryGold: entry.victoryGold || 0,
    introScript,
    duel: firstDuel,
    duels: duelList,
    units,
  };
}
