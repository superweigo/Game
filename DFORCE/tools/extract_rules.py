"""Extract exact gameplay rules & tables from unpacked DFORCE.ORI into spec/gameplay/rules.json."""

import json
import os
import struct
from typing import Any, Dict, List

ORI_PATH = r"c:\Projects\DFORCE_Web\original\DFORCE\DFORCE.ORI"
SYS_SPEC_PATH = r"c:\Projects\DFORCE_Web\spec\text\sys_strings.json"
OUT_PATH = r"c:\Projects\DFORCE_Web\spec\gameplay\rules.json"


def item_category(item_id: int) -> str:
    if item_id == 0:
        return "none"
    if 1 <= item_id <= 6:
        return "staff"
    if 7 <= item_id <= 12:
        return "axe"
    if 13 <= item_id <= 18:
        return "bow"
    if 19 <= item_id <= 24:
        return "knife"
    if 25 <= item_id <= 35:
        return "sword"
    if 36 <= item_id <= 45:
        return "consumable"
    if 46 <= item_id <= 51:
        return "stat_seed"
    return "monster_or_special_weapon"


SPELL_TYPES = {
    1: "damage_fire",
    2: "damage_ice",
    3: "damage_lightning",
    4: "instant_death",
    5: "heal_single",
    6: "heal_area",
    7: "cure_status",
    8: "buff_atk",
    9: "buff_agi",
    10: "buff_def",
    11: "debuff_blind",
    12: "debuff_agi",
    13: "debuff_def",
    14: "debuff_sleep",
    15: "debuff_silence",
    16: "teleport",
    17: "transform_dragon",
    18: "random_chaos",
}

MOVE_TYPE_NAMES = {
    1: "infantry",
    2: "heavy_infantry",
    3: "cavalry_or_ranger",
    4: "flying",
    5: "aquatic",
}


def main() -> None:
    ori = open(ORI_PATH, "rb").read()
    img = ori[32:]  # skip 32-byte MZ header

    sys_json = json.load(open(SYS_SPEC_PATH, encoding="utf-8"))
    item_names = {x["item_id"]: x["text"].strip() for x in sys_json["categories"]["items"]}
    spell_names = {x["spell_id"]: x["text"].strip() for x in sys_json["categories"]["spells"]}
    bgm_titles = {x["track_index"]: x["text"].strip() for x in sys_json["categories"]["bgm_titles"]}

    # 1. Items (71 entries): prices @ 0x57ca, weapon ATK @ 0x59c8 (0..35), weapon DEF @ 0x59ef (0..35), range @ 0x5a20 (0..70)
    atk_tbl = list(img[0x59C8 : 0x59C8 + 36])
    def_tbl = list(img[0x59EF : 0x59EF + 36])
    rng_tbl = list(img[0x5A20 : 0x5A20 + 71])

    items: List[Dict[str, Any]] = []
    for i in range(71):
        buy, sell = struct.unpack_from("<HH", img, 0x57CA + i * 4)
        items.append(
            {
                "item_id": i,
                "name": item_names.get(i, f"item_{i}"),
                "category": item_category(i),
                "atk_bonus": atk_tbl[i] if i < 36 else 0,
                "def_bonus": def_tbl[i] if i < 36 else 0,
                "attack_range": rng_tbl[i],
                "buy_price": buy,
                "sell_price": sell,
            }
        )

    # 2. Spells (18 spells): index @ 0x5aef (18x2B) -> levels @ 0x5a74 (40x3B)
    sp_idx = img[0x5AEF : 0x5AEF + 36]
    sp_data = img[0x5A74 : 0x5A74 + 120]
    spells: List[Dict[str, Any]] = []
    for sid in range(1, 19):
        start, cnt = sp_idx[(sid - 1) * 2], sp_idx[(sid - 1) * 2 + 1]
        levels = []
        for k in range(cnt):
            r, aoe, mp = sp_data[(start + k) * 3 : (start + k + 1) * 3]
            levels.append({"level": k + 1, "cast_range": r, "aoe_radius": aoe, "mp_cost": mp})
        spells.append(
            {
                "spell_id": sid,
                "name": spell_names.get(sid, f"spell_{sid}"),
                "effect_type": SPELL_TYPES.get(sid, "unknown"),
                "max_level": cnt,
                "levels": levels,
            }
        )

    # 3. Spell learning tables (12 caster archetypes @ 0xadbb, stride 23 = 3B CALL + 20B body)
    spell_learning_tables = []
    for t in range(12):
        off = 0xADBB + t * 23
        body = img[off : off + 20]
        entries = []
        for s in range(4):
            sid = body[s * 5]
            lvs = [x for x in body[s * 5 + 1 : s * 5 + 5] if x > 0]
            if sid > 0:
                entries.append({"spell_id": sid, "spell_name": spell_names.get(sid, f"spell_{sid}"), "learn_levels": lvs})
        spell_learning_tables.append({"table_id": t, "ori_offset": f"0x{off:05x}", "spells": entries})

    # 4. Terrain movement cost (5x10 @ 0x5c2e) & defense bonus % (5x10 @ 0x5c63)
    terrain_move_cost = {}
    terrain_def_bonus_pct = {}
    for mt in range(1, 6):
        key = f"{mt}_{MOVE_TYPE_NAMES[mt]}"
        terrain_move_cost[key] = list(img[0x5C2E + (mt - 1) * 10 : 0x5C2E + mt * 10])
        terrain_def_bonus_pct[key] = list(img[0x5C63 + (mt - 1) * 10 : 0x5C63 + mt * 10])

    # 5. Manhattan / AoE offset table (43 signed (dx, dy) pairs @ 0xa51c)
    aoe_raw = img[0xA51C : 0xA51C + 86]
    aoe_offsets = [list(struct.unpack_from("<bb", aoe_raw, i * 2)) for i in range(43)]

    # 6. Animation frame delay table (180 animations x 10 frame ticks @ 0xa5d8)
    anim_timings = [list(img[0xA5D8 + i * 10 : 0xA5D8 + (i + 1) * 10]) for i in range(180)]

    # 7. Map -> BGM mapping (31 maps @ 0x5771)
    map_bgm = [
        {"map_id": m, "bgm_track_id": img[0x5771 + m], "bgm_title": bgm_titles.get(img[0x5771 + m])}
        for m in range(31)
    ]

    # 8. Curves & stage lookup tables
    cubic_table = list(struct.unpack_from("<9H", img, 0x8979))
    scaling_curve_59 = list(img[0xAED9 : 0xAED9 + 59])
    stage_param_100 = list(img[0x570A : 0x570A + 100])
    stage_param_50 = list(img[0xAD86 : 0xAD86 + 50])

    rules = {
        "source": "DFORCE.ORI (16-bit F-PC Forth DOS executable, unpacked)",
        "items": items,
        "spells": spells,
        "spell_learning_tables": spell_learning_tables,
        "terrain": {
            "impassable_cost": 99,
            "move_cost_by_move_type": terrain_move_cost,
            "defense_bonus_pct_by_move_type": terrain_def_bonus_pct,
        },
        "aoe_manhattan_offsets": aoe_offsets,
        "map_bgm_mapping": map_bgm,
        "animation_frame_delays": {
            "ori_offset": "0xa5d8",
            "animation_count": 180,
            "frames_per_entry": 10,
            "entries": anim_timings,
        },
        "curves_and_stage_tables": {
            "cubic_table_0x8979": cubic_table,
            "scaling_curve_59_0xaed9": scaling_curve_59,
            "stage_param_100_0x570a": stage_param_100,
            "stage_param_50_0xad86": stage_param_50,
        },
        "combat_rules_reference": {
            "effective_atk": "character.stats.atk + equipped_weapon.atk_bonus",
            "effective_def": "floor((character.stats.def + equipped_weapon.def_bonus) * (1 + terrain_def_bonus_pct / 100))",
            "physical_damage": "max(1, effective_atk - floor(effective_def / 2) + random_variance)",
            "counterattack": "Defender counterattacks if alive and attacker is within defender's equipped_weapon.attack_range",
            "turn_structure": "Phase-based SRPG: Player Phase -> Enemy Phase (units act once per phase, sorted/selectable freely during Player Phase)",
            "victory_defeat": "Stage clears when all enemies (or boss) are defeated; Game Over when protagonist falls",
        },
    }

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(rules, f, ensure_ascii=False, indent=2)

    print(
        f"DONE! Wrote {OUT_PATH} ({os.path.getsize(OUT_PATH):,} bytes): "
        f"{len(items)} items, {len(spells)} spells, {len(spell_learning_tables)} spell-learning tables, "
        f"5x10 terrain matrices, {len(aoe_offsets)} AoE offsets, {len(map_bgm)} map->BGM entries."
    )


if __name__ == "__main__":
    main()
