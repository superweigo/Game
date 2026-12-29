/**
 * Authentic 1995 REKO3 SNR0D..4D.R3 Bytecode Virtual Machine (Route A).
 * Executes compiled original binary triggers directly inside BattleEngine:
 *   - 0x0309 Turn-Start Events (AI wakeups, reinforcements, dialogues, terrain)
 *   - 0x030B Zone-Entry Ambush / Guard-Wakeup Triggers
 *   - 0x030C Special General Triggers
 * Decoded original opcodes:
 *   - 0x1C SET_UNIT_AI
 *   - 0x27 SET_TERRAIN
 *   - 0x2B 02 ADD_GOLD / 0x2B 04 ADD_EXP
 *   - 0x1B GIVE_ITEM
 *   - 0x18 UNIT_RETREAT
 *   - 0x00/0x08/0x0B DIALOGUE (verbatim SNR*M.R3)
 */
export class SnrScriptVM {
  constructor(battleVmData = null) {
    this.data = battleVmData || { hiddenAmbushIds: [], turnEvents: [], zoneEvents: [], specialEvents: [], adjacentEvents: [] };
    this.triggeredIds = new Set();
  }

  serialize() {
    return [...this.triggeredIds];
  }

  restore(ids) {
    this.triggeredIds = new Set(Array.isArray(ids) ? ids : []);
  }

  executeActions(engine, actions) {
    const messages = [];
    let fx = null;
    for (const act of actions || []) {
      if (act.op === 'dialogue' && Array.isArray(act.lines)) {
        for (const ln of act.lines) {
          if (ln && ln.trim()) messages.push(ln.trim());
        }
      } else if (act.op === 'set_ai' && Array.isArray(act.targets)) {
        for (const t of act.targets) {
          const u = engine.units.find((x) => x.alive && x.general?.id === t.generalId);
          if (u) u.aiType = t.aiType || 'charge';
        }
      } else if (act.op === 'set_terrain' && Array.isArray(act.tiles)) {
        for (const t of act.tiles) {
          if (t.hx >= 0 && t.hx < engine.cols && t.hy >= 0 && t.hy < engine.rows) {
            engine.dynamicTerrains.set(`${t.hx},${t.hy}`, { attr: t.attr, turnsLeft: 99 });
            if (t.attr === 0x12) fx = 'fire';
            else if (t.attr === 0x13) fx = 'water';
          }
        }
      } else if (act.op === 'gold' && act.amount > 0) {
        engine.gold += act.amount;
        messages.push(`獲得黃金 ${act.amount}！`);
      } else if (act.op === 'exp' && act.amount > 0) {
        const leader = engine.units.find((x) => x.alive && x.isLeader);
        if (leader) engine.grantExp(leader, act.amount);
        messages.push(`獲得經驗值 ${act.amount}！`);
      } else if (act.op === 'item' && act.itemId) {
        engine.inventory[act.itemId] = (engine.inventory[act.itemId] || 0) + 1;
        const leader = engine.units.find((x) => x.alive && x.isLeader);
        if (leader && leader.bag && leader.bag.length < 8) leader.bag.push(act.itemId);
      } else if (act.op === 'spawn_units' && Array.isArray(act.units)) {
        const leader = engine.units.find((x) => x.alive && x.isLeader) || engine.units[0];
        const boss = engine.units.find((x) => x.alive && x.isBoss) || engine.units[0];
        const avgLv = Math.max(2, boss?.level || leader?.level || 4);
        const toSpawn = [];
        for (const sp of act.units) {
          const existing = engine.units.find((x) => x.general?.id === sp.generalId);
          if (existing) {
            if (existing.hiddenAmbush && !existing.alive) {
              // Route A 3A: Reveal hidden ambush unit on exact 0x1A trigger!
              if (engine.getUnitAt(existing.hx, existing.hy)) {
                const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2]];
                for (const [dx, dy] of dirs) {
                  const nx = existing.hx + dx;
                  const ny = existing.hy + dy;
                  if (nx >= 0 && nx < engine.cols && ny >= 0 && ny < engine.rows && !engine.getUnitAt(nx, ny)) {
                    const tInfo = engine.getTerrainInfo(nx, ny);
                    if ((tInfo.cost[existing.classDef?.moveType || 'infantry'] ?? 99) < 99) {
                      existing.hx = nx;
                      existing.hy = ny;
                      break;
                    }
                  }
                }
              }
              existing.alive = true;
              existing.hiddenAmbush = false;
              existing.acted = false;
              existing.aiType = 'charge';
              existing.renderX = existing.hx;
              existing.renderY = existing.hy;
              fx = fx || 'spawn';
            } else if (existing.alive) {
              existing.aiType = 'charge';
            }
            continue;
          }
          const anchor = sp.faction === 'ally' ? leader : boss;
          const gen = engine.generals?.[sp.generalId];
          const clsKey = gen && gen.intel > gen.war + 12 ? 'mystic' : gen && gen.war >= 75 ? 'light_cavalry' : 'light_infantry';
          toSpawn.push({
            generalId: sp.generalId,
            faction: sp.faction || 'ally',
            classKey: clsKey,
            level: Math.max(2, avgLv - 1),
            hx: Math.max(0, Math.min(engine.cols - 1, (anchor?.hx ?? 2) + (sp.faction === 'ally' ? -2 : 2))),
            hy: Math.max(0, Math.min(engine.rows - 1, (anchor?.hy ?? 2))),
          });
        }
        if (toSpawn.length > 0 && typeof engine.spawnReinforcements === 'function') {
          engine.spawnReinforcements(toSpawn);
          fx = fx || 'spawn';
        }
      } else if (act.op === 'retreat_units' && Array.isArray(act.generalIds)) {
        for (const gid of act.generalIds) {
          if (gid === 0) continue; // Never auto-retreat player leader Liu Bei
          const u = engine.units.find((x) => x.alive && x.faction !== 'player' && x.general?.id === gid);
          if (u) u.alive = false;
        }
      }
    }
    return { messages, fx };
  }

  onTurnStart(engine, turn) {
    const allMsgs = [];
    let fx = null;
    for (const ev of this.data.turnEvents || []) {
      if (ev.turn === turn && !this.triggeredIds.has(ev.id)) {
        this.triggeredIds.add(ev.id);
        const res = this.executeActions(engine, ev.actions);
        allMsgs.push(...res.messages);
        if (res.fx) fx = res.fx;
      }
    }
    return { messages: allMsgs, fx };
  }

  onUnitMoved(engine, unit) {
    if (!unit || !unit.alive || unit.faction !== 'player') return { messages: [], fx: null };
    const allMsgs = [];
    let fx = null;
    for (const ev of this.data.zoneEvents || []) {
      if (this.triggeredIds.has(ev.id)) continue;
      const actorOk = ev.actorId === null || ev.actorId === undefined || unit.general?.id === ev.actorId;
      if (!actorOk) continue;
      if (unit.hx >= ev.x1 && unit.hx <= ev.x2 && unit.hy >= ev.y1 && unit.hy <= ev.y2) {
        this.triggeredIds.add(ev.id);
        const res = this.executeActions(engine, ev.actions);
        allMsgs.push(...res.messages);
        if (res.fx) fx = res.fx;
      }
    }
    return { messages: allMsgs, fx };
  }

  onUnitDamaged(engine, unit) {
    if (!unit || !unit.alive) return { messages: [], fx: null };
    const allMsgs = [];
    let fx = null;
    for (const ev of this.data.specialEvents || []) {
      if (this.triggeredIds.has(ev.id)) continue;
      if (unit.general?.id === ev.generalId && unit.hp <= Math.ceil(unit.maxHp * 0.5)) {
        this.triggeredIds.add(ev.id);
        const res = this.executeActions(engine, ev.actions);
        allMsgs.push(...res.messages);
        if (res.fx) fx = res.fx;
      }
    }
    return { messages: allMsgs, fx };
  }

  // Route A 3B: Check authentic 0x0304 / 0x0404 non-duel adjacent special dialogues!
  onCheckAdjacent(engine, movedUnit) {
    if (!movedUnit || !movedUnit.alive) return { messages: [], fx: null, speakerGid: null };
    const allMsgs = [];
    let fx = null;
    let speakerGid = null;
    const myGid = movedUnit.general?.id;
    for (const ev of this.data.adjacentEvents || []) {
      if (this.triggeredIds.has(ev.id)) continue;
      for (const other of engine.units) {
        if (!other.alive || other === movedUnit) continue;
        const dist = Math.abs(other.hx - movedUnit.hx) + Math.abs(other.hy - movedUnit.hy);
        if (dist !== 1) continue;
        const oGid = other.general?.id;
        if ((myGid === ev.gidA && oGid === ev.gidB) || (myGid === ev.gidB && oGid === ev.gidA)) {
          this.triggeredIds.add(ev.id);
          const res = this.executeActions(engine, ev.actions);
          allMsgs.push(...res.messages);
          if (res.fx) fx = res.fx;
          speakerGid = other.general?.id ?? myGid;
          break;
        }
      }
    }
    return { messages: allMsgs, fx, speakerGid };
  }
}
