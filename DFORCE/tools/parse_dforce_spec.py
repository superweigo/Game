"""DFORCE (光明戰史 / Dragon Force DOS) Full Asset & Data Spec Parser.

Parses all 70 files in DFORCE/ (root, TAB/, DATA/) into structured JSON specs
under <out_dir>/ so the game can be faithfully remade for the Web.
"""

import argparse
import hashlib
import json
import os
import re
import struct
import sys
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

# Reuse tested LHA/LZS & RLE codecs from DFORCE_Mod/tools
sys.path.insert(0, r"c:\Projects\DFORCE_Mod\tools")
from dforce_tool import ANIM_LZS_SPECS, BLK_SHEET_SPECS, LINEAR_LZS_SPECS, load_palettes, read_lzs


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def write_json(path: str, data: Any) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


# ---------------------------------------------------------------------------
# ETen 16x15 Bitmap Font Decoder (FONT1616.BLK & NAME1616.BLK)
# ---------------------------------------------------------------------------
def _big5_range(hi_start: int, lo_start: int, hi_end: int, lo_end: int) -> List[str]:
    out = []
    for hi in range(hi_start, hi_end + 1):
        for lo in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            if hi == hi_start and lo < lo_start:
                continue
            if hi == hi_end and lo > lo_end:
                break
            try:
                c = bytes([hi, lo]).decode("big5")
            except UnicodeDecodeError:
                c = f"[0x{hi:02X}{lo:02X}]"
            out.append(c)
    return out


def _unpack_16x15(buf: bytes, count: int) -> np.ndarray:
    return np.unpackbits(
        np.frombuffer(buf[: count * 30], dtype=np.uint8).reshape(count, 15, 2), axis=2
    ).astype(np.float32)


def _soft_features(bits: np.ndarray) -> np.ndarray:
    p = np.pad(bits, ((0, 0), (1, 1), (1, 1)), mode="constant")
    b = (
        4.0 * p[:, 1:-1, 1:-1]
        + 2.0 * (p[:, :-2, 1:-1] + p[:, 2:, 1:-1] + p[:, 1:-1, :-2] + p[:, 1:-1, 2:])
        + 1.0 * (p[:, :-2, :-2] + p[:, :-2, 2:] + p[:, 2:, :-2] + p[:, 2:, 2:])
    )
    flat = b.reshape(len(bits), -1)
    return flat / (np.linalg.norm(flat, axis=1, keepdims=True) + 1e-8)


def _squeeze_15_to_14(bits: np.ndarray) -> np.ndarray:
    """Squeeze 15-col ETen glyphs (cols 1..15) into 14-col DFORCE glyphs (cols 1..14)."""
    # Map output cols 1..14 from input cols 1..15 via nearest/linear sampling
    src_idx = np.round(np.linspace(1, 15, 14)).astype(int)
    out = np.zeros_like(bits)
    out[:, :, 1:15] = bits[:, :, src_idx]
    return out


class ETenGlyphDecoder:
    def __init__(
        self,
        f16_path: str = r"c:\Projects\EMONEY\assets_raw\FONT16.FNT",
        gr16_path: str = r"c:\Projects\EMONEY\assets_raw\GR16.FNT",
    ):
        f16 = open(f16_path, "rb").read()
        gr16 = open(gr16_path, "rb").read()
        sym_chars = _big5_range(0xA1, 0x40, 0xA3, 0xBF)
        common_chars = _big5_range(0xA4, 0x40, 0xC6, 0x7E)
        rare_chars = _big5_range(0xC9, 0x40, 0xF9, 0xD5)

        t_bits, t_chars, t_bonus = [], [], []
        for src, chars, base_i, bonus in [
            (gr16, sym_chars, 0, 0.018),
            (f16, common_chars, 0, 0.028),
            (f16, rare_chars, 5401, 0.0),
        ]:
            n = min(len(chars), len(src) // 30 - base_i)
            t_bits.append(_unpack_16x15(src[base_i * 30 : (base_i + n) * 30], n))
            t_chars.extend(chars[:n])
            t_bonus.extend([bonus] * n)

        self.t_chars = t_chars
        self.bonus = np.array(t_bonus, dtype=np.float32)

        t_raw = np.vstack(t_bits)
        t_shl = np.zeros_like(t_raw)
        t_shl[:, :, :-1] = t_raw[:, :, 1:]
        t_sqz = _squeeze_15_to_14(t_raw)

        self.exact_map: Dict[bytes, str] = {}
        for i, c in enumerate(t_chars):
            self.exact_map.setdefault(t_shl[i].tobytes(), c)
            self.exact_map.setdefault(t_raw[i].tobytes(), c)
            self.exact_map.setdefault(t_sqz[i].tobytes(), c)

        self.f_raw = _soft_features(t_raw)
        self.f_shl = _soft_features(t_shl)
        self.f_sqz = _soft_features(t_sqz)

    def decode_blk(self, blk_path: str) -> Tuple[List[str], List[float], int]:
        raw = open(blk_path, "rb").read()
        n = len(raw) // 30
        q = _unpack_16x15(raw, n)
        fq = _soft_features(q)

        # Compute similarity in chunks to keep memory modest
        best_idx = np.zeros(n, dtype=np.int32)
        best_sim = np.zeros(n, dtype=np.float32)
        chunk = 512
        for s in range(0, n, chunk):
            sub = fq[s : s + chunk]
            sim = np.maximum(np.maximum(sub @ self.f_shl.T, sub @ self.f_raw.T), sub @ self.f_sqz.T)
            scored = sim + self.bonus[None, :]
            bi = np.argmax(scored, axis=1)
            best_idx[s : s + chunk] = bi
            best_sim[s : s + chunk] = sim[np.arange(len(sub)), bi]

        chars: List[str] = []
        confs: List[float] = []
        exact_cnt = 0
        for k in range(n):
            if q[k].sum() == 0:
                chars.append("　")
                confs.append(1.0)
                exact_cnt += 1
            elif q[k].tobytes() in self.exact_map:
                chars.append(self.exact_map[q[k].tobytes()])
                confs.append(1.0)
                exact_cnt += 1
            else:
                chars.append(self.t_chars[int(best_idx[k])])
                confs.append(round(float(best_sim[k]), 4))
        return chars, confs, exact_cnt


# ---------------------------------------------------------------------------
# Section Parsers
# ---------------------------------------------------------------------------
def parse_root_and_config(game_dir: str) -> Dict[str, Any]:
    ori = open(os.path.join(game_dir, "DFORCE.ORI"), "rb").read()
    file_refs = sorted(
        set(
            s.decode("ascii")
            for s in re.findall(rb"[\x20-\x7e]{4,}", ori)
            if any(k in s.upper() for k in [b".TAB", b".BLK", b".LZS", b"SOUND.CFG", b"PASS WORD"])
        )
    )
    sound_cfg = open(os.path.join(game_dir, "SOUND.CFG"), "rb").read()
    return {
        "executables": {
            "DFORCE.EXE": {
                "size": os.path.getsize(os.path.join(game_dir, "DFORCE.EXE")),
                "note": "Packed DOS MZ executable (runtime loader)",
            },
            "DFORCE.ORI": {
                "size": len(ori),
                "note": "Unpacked original DOS MZ executable",
                "referenced_files": file_refs,
            },
            "SETUP.EXE": {
                "size": os.path.getsize(os.path.join(game_dir, "SETUP.EXE")),
                "note": "DOS sound hardware configuration utility",
            },
        },
        "scripts": {
            "PLAY.BAT": open(os.path.join(game_dir, "PLAY.BAT"), "rb").read().decode("ascii", errors="replace").strip(),
            "inst.bat": open(os.path.join(game_dir, "inst.bat"), "rb").read().decode("cp437", errors="replace"),
        },
        "sound_cfg": {
            "raw_hex": sound_cfg.hex(),
            "bytes": list(sound_cfg),
            "size": len(sound_cfg),
        },
        "pass_doc": {
            "content": open(os.path.join(game_dir, "DATA", "PASS.DOC"), "rb").read().decode("ascii", errors="replace").strip(),
            "note": "Legacy DOS copy-protection / debug hex patch note",
        },
    }


def parse_palettes_and_tables(game_dir: str) -> Dict[str, Any]:
    pals = load_palettes(game_dir)
    pal_json = []
    for pi, p in enumerate(pals):
        colors = [
            f"#{p[i*3]:02X}{p[i*3+1]:02X}{p[i*3+2]:02X}" for i in range(256)
        ]
        pal_json.append({"palette_id": pi, "color_count": 256, "hex_colors": colors})

    color_raw = open(os.path.join(game_dir, "TAB", "COLOR.TAB"), "rb").read()
    color_tables = [list(color_raw[i * 256 : (i + 1) * 256]) for i in range(len(color_raw) // 256)]

    circle_raw = open(os.path.join(game_dir, "TAB", "CIRCLE.TAB"), "rb").read()
    circle_vals = list(struct.unpack(f"<{len(circle_raw)//2}h", circle_raw))
    circle_pairs = [[circle_vals[i], circle_vals[i + 1]] for i in range(0, len(circle_vals), 2)]

    return {
        "palettes": pal_json,
        "color_remap_tables": {
            "source": "TAB/COLOR.TAB",
            "table_count": len(color_tables),
            "entries_per_table": 256,
            "tables": color_tables,
        },
        "circle_wipe_table": {
            "source": "TAB/CIRCLE.TAB",
            "pair_count": len(circle_pairs),
            "note": "Signed 16-bit (left_x, right_x) scanline spans for circular screen transitions; -320 means skip row",
            "spans": circle_pairs,
        },
    }


def parse_sys_strings(game_dir: str, font_chars: List[str]) -> Tuple[List[str], Dict[str, Any]]:
    raw = open(os.path.join(game_dir, "TAB", "SYS.TAB"), "rb").read()
    offs = struct.unpack_from("<750H", raw, 0)
    entries = []
    plain_list = []
    for k in range(749):
        s, e = 1500 + offs[k], 1500 + offs[k + 1]
        gs = list(struct.unpack(f"<{(e - s) // 2}H", raw[s:e]))
        text = "".join(font_chars[g] if g < len(font_chars) else f"<0x{g:04X}>" for g in gs)
        plain_list.append(text)
        entries.append({"id": k, "text": text, "glyph_ids": gs})

    categories = {
        "ui_and_editor": [{"id": i, "text": plain_list[i]} for i in range(0, 50) if plain_list[i]],
        "stage_titles": [{"stage_index": i - 50, "sys_id": i, "text": plain_list[i]} for i in range(50, 100) if plain_list[i]],
        "stat_and_battle_labels": [{"id": i, "text": plain_list[i]} for i in range(100, 125) if plain_list[i]],
        "bgm_titles": [{"track_index": i - 125, "sys_id": i, "text": plain_list[i]} for i in range(125, 150) if plain_list[i]],
        "special_attacks": [{"id": i - 150, "sys_id": i, "text": plain_list[i]} for i in range(150, 175) if plain_list[i]],
        "character_names": [{"char_id": i - 200, "sys_id": i, "text": plain_list[i]} for i in range(200, 291)],
        "character_classes": [{"char_id": i - 300, "sys_id": i, "text": plain_list[i]} for i in range(300, 391)],
        "main_menu_and_settings": [{"id": i, "text": plain_list[i]} for i in range(450, 500) if plain_list[i]],
        "world_locations": [{"location_id": i - 500, "sys_id": i, "text": plain_list[i]} for i in range(500, 550) if plain_list[i]],
        "building_locations": [{"building_id": i - 550, "sys_id": i, "text": plain_list[i]} for i in range(550, 600) if plain_list[i]],
        "system_prompts": [{"id": i, "text": plain_list[i]} for i in range(600, 626) if plain_list[i]],
        "spells": [{"spell_id": i - 626, "sys_id": i, "text": plain_list[i]} for i in range(626, 652) if plain_list[i]],
        "items": [{"item_id": i - 652, "sys_id": i, "text": plain_list[i]} for i in range(652, 725) if plain_list[i]],
        "spell_levels": [{"id": i, "text": plain_list[i]} for i in range(725, 749) if plain_list[i]],
    }
    return plain_list, {
        "source": "TAB/SYS.TAB",
        "total_strings": len(entries),
        "categories": categories,
        "all_strings": entries,
    }


def parse_dialogues(game_dir: str, font_chars: List[str], sys_list: List[str]) -> Dict[str, Any]:
    raw = open(os.path.join(game_dir, "DATA", "TALK.BLK"), "rb").read()
    dialogues = []
    for i in range(1500):
        hi, lo, cnt, spk = struct.unpack_from("<HHHH", raw, i * 8)
        if hi == 0xFFFF:
            continue
        off = (hi << 16) | lo
        gs = list(struct.unpack_from(f"<{cnt}H", raw, off))
        parts = []
        for g in gs:
            if g < len(font_chars):
                parts.append(font_chars[g])
            else:
                parts.append(f"<CTRL_{g - 0x8000}>" if g >= 0x8000 else f"<0x{g:04X}>")
        spk_name = sys_list[200 + spk] if 0 <= spk < 91 else None
        dialogues.append(
            {
                "id": i,
                "speaker_id": spk,
                "speaker_name": spk_name,
                "text": "".join(parts),
                "glyph_count": cnt,
                "glyph_ids": gs,
            }
        )
    return {
        "source": "DATA/TALK.BLK",
        "slot_capacity": 1500,
        "dialogue_count": len(dialogues),
        "control_code_note": "Values 0x8000..0x800A are inline dialogue script control codes (<CTRL_0>..<CTRL_10>)",
        "dialogues": dialogues,
    }


def parse_name_input(game_dir: str, name_chars: List[str]) -> Dict[str, Any]:
    raw = open(os.path.join(game_dir, "TAB", "NAME.TAB"), "rb").read()
    groups = []
    for i in range(100):
        hi, lo, cnt, fl = struct.unpack_from("<HHHH", raw, i * 8)
        if cnt == 0:
            continue
        off = (hi << 16) | lo
        gs = list(struct.unpack_from(f"<{cnt}H", raw, off))
        text = "".join(name_chars[g] if g < len(name_chars) else f"<0x{g:04X}>" for g in gs)
        groups.append(
            {
                "slot": i,
                "bopomofo_key": text[0] if text else "",
                "characters": text[1:] if len(text) > 1 else "",
                "count": cnt,
                "glyph_ids": gs,
            }
        )
    return {
        "source": "TAB/NAME.TAB",
        "font_source": "DATA/NAME1616.BLK",
        "slot_capacity": 100,
        "group_count": len(groups),
        "groups": groups,
    }


def parse_characters(game_dir: str, sys_list: List[str]) -> Dict[str, Any]:
    raw = open(os.path.join(game_dir, "TAB", "CHARACTE.TAB"), "rb").read()
    count = len(raw) // 68
    chars = []
    for i in range(count):
        r = raw[i * 68 : (i + 1) * 68]
        # Inventory: 4 slots at +40..+47 (item_id, equipped_flag)
        inventory = []
        for s in range(4):
            item_id = r[40 + s * 2]
            equipped = bool(r[41 + s * 2])
            if item_id != 0:
                item_name = sys_list[652 + item_id] if 652 + item_id < len(sys_list) else f"item_{item_id}"
                inventory.append({"slot": s, "item_id": item_id, "item_name": item_name, "equipped": equipped})

        # Spells: 4 slots at +48..+55 (spell_id, spell_level)
        spells = []
        for s in range(4):
            sp_id = r[48 + s * 2]
            sp_lv = r[49 + s * 2]
            if sp_id != 0:
                sp_name = sys_list[626 + sp_id] if 626 + sp_id < len(sys_list) else f"spell_{sp_id}"
                spells.append({"slot": s, "spell_id": sp_id, "spell_name": sp_name, "level": sp_lv})

        chars.append(
            {
                "id": i,
                "name": sys_list[200 + i] if 200 + i < len(sys_list) else f"char_{i}",
                "class_name": sys_list[300 + i] if 300 + i < len(sys_list) else "",
                "faction": "ally" if r[0] == 1 else "enemy",
                "faction_raw": r[0],
                "move_type": r[1],
                "equip_flags": list(r[2:8]),
                "level": r[8],
                "stats": {
                    "hp_bonus_or_cur": struct.unpack_from("<H", r, 9)[0],
                    "hp_max": struct.unpack_from("<H", r, 11)[0],
                    "mp_bonus_or_cur": struct.unpack_from("<H", r, 13)[0],
                    "mp_max": struct.unpack_from("<H", r, 15)[0],
                    "atk_bonus": struct.unpack_from("<H", r, 17)[0],
                    "atk": struct.unpack_from("<H", r, 19)[0],
                    "def_bonus": struct.unpack_from("<H", r, 21)[0],
                    "def": struct.unpack_from("<H", r, 23)[0],
                    "agi_bonus": struct.unpack_from("<H", r, 25)[0],
                    "agi": struct.unpack_from("<H", r, 27)[0],
                    "move": r[29],
                },
                "growth_or_traits": list(r[31:36]),
                "exp": struct.unpack_from("<H", r, 36)[0],
                "exp_next_or_reward": struct.unpack_from("<H", r, 38)[0],
                "inventory": inventory,
                "spells": spells,
                "attack_type_or_range": r[56],
                "crit_or_action_rate": r[57],
                "extra_bytes_58_67": list(r[58:68]),
                "raw_hex": r.hex(),
            }
        )
    return {
        "source": "TAB/CHARACTE.TAB",
        "record_size": 68,
        "character_count": count,
        "characters": chars,
    }


def parse_stages(game_dir: str, sys_list: List[str]) -> Dict[str, Any]:
    raw = open(os.path.join(game_dir, "TAB", "CHR_TYPE.TAB"), "rb").read()
    count = len(raw) // 336
    stages = []
    for st in range(count):
        s = raw[st * 336 : (st + 1) * 336]
        enemy_roster_ids = list(s[0:3])
        enemy_roster = [
            {"slot": idx, "char_id": cid, "name": sys_list[200 + cid] if 200 + cid < len(sys_list) else f"char_{cid}"}
            for idx, cid in enumerate(enemy_roster_ids)
        ]
        player_spawns = [{"slot": k, "x": s[8 + k * 2], "y": s[9 + k * 2]} for k in range(12)]
        units = []
        for u in range(38):
            rec = s[32 + u * 8 : 40 + u * 8]
            if rec == b"\xff" * 8:
                continue
            roster_idx = rec[0]
            special_char_id = rec[1]
            resolved_cid = enemy_roster_ids[roster_idx] if roster_idx < 3 else (special_char_id if special_char_id != 255 else None)
            units.append(
                {
                    "slot": u,
                    "roster_index": None if roster_idx == 255 else roster_idx,
                    "special_char_id": None if special_char_id == 255 else special_char_id,
                    "resolved_char_id": resolved_cid,
                    "resolved_name": sys_list[200 + resolved_cid] if (resolved_cid is not None and 200 + resolved_cid < len(sys_list)) else None,
                    "x": rec[2],
                    "y": rec[3],
                    "drop_item_id": rec[4],
                    "drop_item_name": sys_list[652 + rec[4]] if (rec[4] > 0 and 652 + rec[4] < len(sys_list)) else None,
                    "param_5": rec[5],
                    "param_6": rec[6],
                    "flags": rec[7],
                }
            )
        title = sys_list[50 + st] if 50 + st < 100 and sys_list[50 + st] else None
        stages.append(
            {
                "stage_id": st,
                "title": title,
                "header_flags_3_7": list(s[3:8]),
                "enemy_roster": enemy_roster,
                "player_spawns": player_spawns,
                "unit_count": len(units),
                "units": units,
            }
        )
    return {
        "source": "TAB/CHR_TYPE.TAB",
        "record_size": 336,
        "stage_count": count,
        "stages": stages,
    }


def parse_maps(game_dir: str) -> Dict[str, Any]:
    tmap_raw = open(os.path.join(game_dir, "DATA", "TMAP.BLK"), "rb").read()
    mtype_tab = open(os.path.join(game_dir, "TAB", "MAP_TYPE.TAB"), "rb").read()
    mtype_blk = open(os.path.join(game_dir, "DATA", "MAP_TYPE.BLK"), "rb").read()

    map_count = len(tmap_raw) // (36 * 36)
    maps = []
    for m in range(map_count):
        grid_bytes = tmap_raw[m * 1296 : (m + 1) * 1296]
        rows = [list(grid_bytes[r * 36 : (r + 1) * 36]) for r in range(36)]
        mt = mtype_tab[m * 390 : (m + 1) * 390]
        maps.append(
            {
                "map_id": m,
                "width": 36,
                "height": 36,
                "tileset_lzs_slot": m,
                "tile_terrain_cost": list(mt[0:104]),
                "tile_flags": list(mt[104:208]),
                "tile_terrain_attr": list(mt[208:312]),
                "battle_bg_mapping": list(mt[312:390]),
                "grid": rows,
            }
        )

    extra_map_types = [list(mtype_blk[i * 390 : (i + 1) * 390]) for i in range(len(mtype_blk) // 390)]
    return {
        "tmap_source": "DATA/TMAP.BLK",
        "map_type_tab_source": "TAB/MAP_TYPE.TAB",
        "map_type_blk_source": "DATA/MAP_TYPE.BLK",
        "map_count": map_count,
        "map_dimensions": {"width": 36, "height": 36, "tile_px": 24},
        "maps": maps,
        "map_type_blk_records": {
            "record_count": len(extra_map_types),
            "record_size": 390,
            "records": extra_map_types,
        },
    }


def parse_world_map(game_dir: str, sys_list: List[str]) -> Dict[str, Any]:
    bm_raw = open(os.path.join(game_dir, "TAB", "BIGMAP.TAB"), "rb").read()
    tt_raw = open(os.path.join(game_dir, "TAB", "TMAP.TAB"), "rb").read()
    _, bm_slots = read_lzs(os.path.join(game_dir, "DATA", "BIGMAP.LZS"))

    locations = []
    for y in range(64):
        for x in range(64):
            v = bm_raw[y * 64 + x]
            if v != 0:
                loc_name = sys_list[500 + v] if 500 + v < 550 and sys_list[500 + v] else None
                locations.append({"x": x, "y": y, "value": v, "location_name": loc_name})

    tmap_markers = []
    for y in range(32):
        for x in range(64):
            v = tt_raw[y * 64 + x]
            if v != 0:
                tmap_markers.append({"x": x, "y": y, "value": v})

    return {
        "bigmap_tab": {
            "source": "TAB/BIGMAP.TAB",
            "width": 64,
            "height": 64,
            "tail_4_bytes_hex": bm_raw[4096:].hex(),
            "nonzero_cell_count": len(locations),
            "cells": locations,
        },
        "tmap_tab": {
            "source": "TAB/TMAP.TAB",
            "width": 64,
            "height": 32,
            "nonzero_cell_count": len(tmap_markers),
            "cells": tmap_markers,
        },
        "bigmap_lzs": {
            "source": "DATA/BIGMAP.LZS",
            "slot_count": sum(1 for s in bm_slots if s is not None),
            "slots": [
                {"slot": i, "uncompressed_bytes": len(s[2]), "flags": s[3]}
                for i, s in enumerate(bm_slots)
                if s is not None
            ],
        },
    }


def parse_save_tab(game_dir: str) -> Dict[str, Any]:
    raw = open(os.path.join(game_dir, "TAB", "SAVE.TAB"), "rb").read()
    timestamps = []
    for i in range(13):
        rec = raw[i * 10 : (i + 1) * 10]
        # Observed layout: [used, month, day, weekday, year_lo, year_hi, hour/min/sec/stage...]
        year = struct.unpack_from("<H", rec, 4)[0]
        timestamps.append(
            {
                "slot": i,
                "active": bool(rec[0]),
                "month": rec[1],
                "day": rec[2],
                "weekday": rec[3],
                "year": year,
                "extra_bytes": list(rec[6:10]),
                "raw_hex": rec.hex(),
            }
        )
    return {
        "source": "TAB/SAVE.TAB",
        "file_size": len(raw),
        "header_bytes": 130,
        "slot_stride_bytes": 10240,
        "note": "13 save-slot timestamp headers (130B) followed by 12 full 10,240-byte save slots + trailing 2,560-byte block. Each slot embeds a 514B game-state header + 91x68B CHARACTE snapshot + party/flags/map state.",
        "timestamps": timestamps,
    }


def parse_graphics_and_movies(game_dir: str) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    data_dir = os.path.join(game_dir, "DATA")
    graphics: Dict[str, Any] = {"linear_lzs": {}, "special_lzs": {}, "animations_lzs": {}, "blk_sheets": {}, "misc_blk": {}}

    for fn, (w, h, key) in LINEAR_LZS_SPECS.items():
        _, slots = read_lzs(os.path.join(data_dir, fn))
        graphics["linear_lzs"][fn] = {
            "width": w,
            "height": h,
            "transparent_key": key,
            "slot_count": sum(1 for s in slots if s is not None),
            "slots": [i for i, s in enumerate(slots) if s is not None],
        }

    # PCX360, MAP, STORY, WORD
    for fn, desc in [
        ("PCX360.LZS", {"format": "planar_4_mode_x", "width": 360, "height": 240, "slots_per_image": 4}),
        ("MAP.LZS", {"format": "tileset_104x24x24", "tile_w": 24, "tile_h": 24, "tiles_per_sheet": 104}),
        ("STORY.LZS", {"format": "linear_320x120_scenes", "width": 320, "height": 120}),
        ("WORD.LZS", {"format": "linear_320x120_text_overlays", "width": 320, "height": 120}),
    ]:
        _, slots = read_lzs(os.path.join(data_dir, fn))
        info = dict(desc)
        info["slot_count"] = sum(1 for s in slots if s is not None)
        info["slot_sizes"] = {str(i): len(s[2]) for i, s in enumerate(slots) if s is not None}
        graphics["special_lzs"][fn] = info

    # Animations: ACK1, ACK2, MAGIC1, MAGIC2
    for fn, (hdr_sz, max_frames) in ANIM_LZS_SPECS.items():
        _, slots = read_lzs(os.path.join(data_dir, fn))
        anims = []
        for idx, entry in enumerate(slots):
            if entry is None:
                continue
            raw = entry[2]
            if len(raw) < hdr_sz:
                continue
            frames = []
            for fi in range(max_frames):
                foff, fsz, x, y, w, h = struct.unpack_from("<6H", raw, fi * 12)
                if fsz == 0 or w == 0 or h == 0:
                    continue
                frames.append({"frame": fi, "offset": foff, "rle_bytes": fsz, "x": x, "y": y, "w": w, "h": h})
            anims.append(
                {
                    "slot": idx,
                    "frame_count": len(frames),
                    "tail_header_hex": raw[max_frames * 12 : hdr_sz].hex(),
                    "frames": frames,
                }
            )
        graphics["animations_lzs"][fn] = {
            "header_bytes": hdr_sz,
            "max_frames": max_frames,
            "transparent_key": 0,
            "encoding": "packbits_rle",
            "entry_count": len(anims),
            "entries": anims,
        }

    # Known BLK sprite sheets
    for fn, (tw, th, cnt, cols, planar, key) in BLK_SHEET_SPECS.items():
        graphics["blk_sheets"][fn] = {
            "size_bytes": os.path.getsize(os.path.join(data_dir, fn)),
            "tile_w": tw,
            "tile_h": th,
            "count": cnt,
            "sheet_cols": cols,
            "planar_4": planar,
            "transparent_key": key,
        }

    # Misc UI/cursor/font BLK files
    misc_meta = {
        "CURCE.BLK": "Cursor sprite bitmaps/indexed graphics (3080B)",
        "FRAME.BLK": "UI window frame border tiles (3200B = 50x 8x8 or 20x 16x10)",
        "MAP_BOX.BLK": "Minimap / map UI frame graphics (6144B)",
        "MARK.BLK": "Small 8x8 map marker graphic (64B)",
        "MASK.BLK": "Alpha/dither/shadow mask table or 64x32 mask (2048B)",
        "MOUSE.BLK": "Mouse cursor sprite frames with 4-byte headers (2600B)",
        "NAME.BLK": "Pre-rendered / canvas buffer for character name graphics (160000B = 320x500 or 400x400)",
        "PAUSE.BLK": "32x32 pause icon graphic (1024B)",
    }
    for fn, desc in misc_meta.items():
        p = os.path.join(data_dir, fn)
        graphics["misc_blk"][fn] = {"size_bytes": os.path.getsize(p), "description": desc}

    # Cutscene movies: OPEN, DIE, END, END1, DF_0D, DF_0E
    movies: Dict[str, Any] = {"movies": {}}
    for fn in ["OPEN.LZS", "DIE.LZS", "END.LZS", "END1.LZS", "DF_0D.LZS", "DF_0E.LZS"]:
        _, slots = read_lzs(os.path.join(data_dir, fn))
        s0 = slots[0][2]
        total_frames, extra_chunks, flags = struct.unpack_from("<HHH", s0, 0)
        chunks = []
        for idx in range(1, len(slots)):
            if slots[idx] is None:
                continue
            raw = slots[idx][2]
            start_f, f_cnt, payload_sz = struct.unpack_from("<HHI", raw, 0)
            frame_sizes = list(struct.unpack_from(f"<{f_cnt}H", raw, 8))
            chunks.append(
                {
                    "slot": idx,
                    "start_frame": start_f,
                    "frame_count": f_cnt,
                    "payload_bytes": payload_sz,
                    "frame_sizes": frame_sizes,
                }
            )
        movies["movies"][fn] = {
            "total_frames": total_frames,
            "extra_chunks_field": extra_chunks,
            "flags": flags,
            "header_palette_bytes": len(s0),
            "chunk_count": len(chunks),
            "chunks": chunks,
        }

    return graphics, movies


def parse_audio(game_dir: str, sys_list: List[str]) -> Dict[str, Any]:
    data_dir = os.path.join(game_dir, "DATA")

    # VOC.BLK: 256-entry header (2048B) + raw unsigned 8-bit PCM SFX
    voc = open(os.path.join(data_dir, "VOC.BLK"), "rb").read()
    sfx = []
    for i in range(256):
        hi, lo, sz, rate = struct.unpack_from("<HHHH", voc, i * 8)
        off = (hi << 16) | lo
        if sz > 0 and off < len(voc):
            sfx.append(
                {
                    "sfx_id": i,
                    "offset": off,
                    "size_bytes": sz,
                    "sample_rate_hz": rate,
                    "duration_ms": round(sz * 1000.0 / rate, 1) if rate else 0,
                    "format": "pcm_u8_mono",
                }
            )

    # XMIDI music banks: GM.LZS, LA.LZS, SB.LZS, PC.LZS
    bgm_banks = {}
    for fn, driver in [
        ("GM.LZS", "General MIDI (XMIDI)"),
        ("LA.LZS", "Roland MT-32 / LA (XMIDI)"),
        ("SB.LZS", "Sound Blaster / AdLib OPL2 (XMIDI)"),
        ("PC.LZS", "PC Speaker (XMIDI)"),
    ]:
        _, slots = read_lzs(os.path.join(data_dir, fn))
        tracks = []
        for i, s in enumerate(slots):
            if s is None:
                continue
            raw = s[2]
            title = sys_list[125 + i] if 125 + i < 150 and sys_list[125 + i] else None
            tracks.append(
                {
                    "track_id": i,
                    "title": title,
                    "size_bytes": len(raw),
                    "magic": raw[:4].decode("ascii", errors="replace"),
                }
            )
        bgm_banks[fn] = {"driver": driver, "track_count": len(tracks), "tracks": tracks}

    # MIDI.LZS: Miles Sound System .ADV drivers
    _, midi_slots = read_lzs(os.path.join(data_dir, "MIDI.LZS"))
    drivers = [
        {"slot": i, "size_bytes": len(s[2]), "head_hex": s[2][:8].hex()}
        for i, s in enumerate(midi_slots)
        if s is not None
    ]

    return {
        "sfx_bank": {"source": "DATA/VOC.BLK", "sfx_count": len(sfx), "entries": sfx},
        "bgm_banks": bgm_banks,
        "midi_drivers": {
            "source": "DATA/MIDI.LZS",
            "note": "Miles Sound System 16-bit DOS .ADV audio driver binaries (not needed for Web; use GM.LZS XMIDI -> WebAudio/MIDI)",
            "driver_count": len(drivers),
            "drivers": drivers,
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Parse all DFORCE files into a complete JSON spec.")
    parser.add_argument("--game", default=r"c:\Projects\DFORCE_Web\original\DFORCE")
    parser.add_argument("--out", default=r"c:\Projects\DFORCE_Web\spec")
    args = parser.parse_args()

    game_dir = args.game
    out_dir = args.out
    os.makedirs(out_dir, exist_ok=True)

    print("[1/8] Decoding FONT1616.BLK & NAME1616.BLK via ETen 16x15 bitmap matching...")
    decoder = ETenGlyphDecoder()
    font_chars, font_confs, font_exact = decoder.decode_blk(os.path.join(game_dir, "DATA", "FONT1616.BLK"))
    name_chars, name_confs, name_exact = decoder.decode_blk(os.path.join(game_dir, "DATA", "NAME1616.BLK"))
    print(f"      FONT1616: {len(font_chars)} glyphs ({font_exact} exact, avg_conf={np.mean(font_confs):.4f})")
    print(f"      NAME1616: {len(name_chars)} glyphs ({name_exact} exact, avg_conf={np.mean(name_confs):.4f})")

    write_json(
        os.path.join(out_dir, "text", "fonts.json"),
        {
            "FONT1616.BLK": {
                "glyph_size": "16x15_1bpp",
                "bytes_per_glyph": 30,
                "glyph_count": len(font_chars),
                "exact_matches": font_exact,
                "avg_confidence": round(float(np.mean(font_confs)), 4),
                "glyphs": [{"id": i, "char": font_chars[i], "confidence": font_confs[i]} for i in range(len(font_chars))],
            },
            "NAME1616.BLK": {
                "glyph_size": "16x15_1bpp",
                "bytes_per_glyph": 30,
                "glyph_count": len(name_chars),
                "exact_matches": name_exact,
                "avg_confidence": round(float(np.mean(name_confs)), 4),
                "glyphs": [{"id": i, "char": name_chars[i], "confidence": name_confs[i]} for i in range(len(name_chars))],
            },
            "FONT8X16.BLK": {"glyph_size": "8x16_1bpp", "bytes_per_glyph": 16, "glyph_count": 256},
            "FONT8X8.BLK": {"glyph_size": "8x8_1bpp", "bytes_per_glyph": 8, "glyph_count": 256},
        },
    )

    print("[2/8] Parsing root config, palettes, color & circle tables...")
    write_json(os.path.join(out_dir, "system", "root_config.json"), parse_root_and_config(game_dir))
    write_json(os.path.join(out_dir, "system", "palettes_and_tables.json"), parse_palettes_and_tables(game_dir))

    print("[3/8] Parsing SYS.TAB, TALK.BLK, NAME.TAB...")
    sys_list, sys_json = parse_sys_strings(game_dir, font_chars)
    write_json(os.path.join(out_dir, "text", "sys_strings.json"), sys_json)
    write_json(os.path.join(out_dir, "text", "dialogues.json"), parse_dialogues(game_dir, font_chars, sys_list))
    write_json(os.path.join(out_dir, "text", "name_input.json"), parse_name_input(game_dir, name_chars))

    print("[4/8] Parsing CHARACTE.TAB & CHR_TYPE.TAB...")
    write_json(os.path.join(out_dir, "gameplay", "characters.json"), parse_characters(game_dir, sys_list))
    write_json(os.path.join(out_dir, "gameplay", "stages.json"), parse_stages(game_dir, sys_list))

    print("[5/8] Parsing TMAP.BLK, MAP_TYPE.TAB/BLK, BIGMAP, SAVE.TAB...")
    write_json(os.path.join(out_dir, "gameplay", "maps.json"), parse_maps(game_dir))
    write_json(os.path.join(out_dir, "gameplay", "world_map.json"), parse_world_map(game_dir, sys_list))
    write_json(os.path.join(out_dir, "gameplay", "save_template.json"), parse_save_tab(game_dir))

    print("[6/8] Parsing graphic archives, BLK sheets, and cutscene movies...")
    graphics_json, movies_json = parse_graphics_and_movies(game_dir)
    write_json(os.path.join(out_dir, "assets", "graphics.json"), graphics_json)
    write_json(os.path.join(out_dir, "assets", "movies.json"), movies_json)

    print("[7/8] Parsing audio banks (VOC.BLK, GM/LA/SB/PC/MIDI.LZS)...")
    write_json(os.path.join(out_dir, "assets", "audio.json"), parse_audio(game_dir, sys_list))

    print("[8/8] Building master manifest.json covering 100% of files...")
    file_to_spec = {
        "DFORCE.EXE": "system/root_config.json",
        "DFORCE.ORI": "system/root_config.json",
        "SETUP.EXE": "system/root_config.json",
        "PLAY.BAT": "system/root_config.json",
        "inst.bat": "system/root_config.json",
        "SOUND.CFG": "system/root_config.json",
        "DATA/PASS.DOC": "system/root_config.json",
        "TAB/PAL.TAB": "system/palettes_and_tables.json",
        "TAB/COLOR.TAB": "system/palettes_and_tables.json",
        "TAB/CIRCLE.TAB": "system/palettes_and_tables.json",
        "TAB/SYS.TAB": "text/sys_strings.json",
        "DATA/TALK.BLK": "text/dialogues.json",
        "TAB/NAME.TAB": "text/name_input.json",
        "DATA/FONT1616.BLK": "text/fonts.json",
        "DATA/NAME1616.BLK": "text/fonts.json",
        "DATA/FONT8X16.BLK": "text/fonts.json",
        "DATA/FONT8X8.BLK": "text/fonts.json",
        "TAB/CHARACTE.TAB": "gameplay/characters.json",
        "TAB/CHR_TYPE.TAB": "gameplay/stages.json",
        "DATA/TMAP.BLK": "gameplay/maps.json",
        "TAB/MAP_TYPE.TAB": "gameplay/maps.json",
        "DATA/MAP_TYPE.BLK": "gameplay/maps.json",
        "TAB/BIGMAP.TAB": "gameplay/world_map.json",
        "TAB/TMAP.TAB": "gameplay/world_map.json",
        "DATA/BIGMAP.LZS": "gameplay/world_map.json",
        "TAB/SAVE.TAB": "gameplay/save_template.json",
        "DATA/VOC.BLK": "assets/audio.json",
        "DATA/GM.LZS": "assets/audio.json",
        "DATA/LA.LZS": "assets/audio.json",
        "DATA/SB.LZS": "assets/audio.json",
        "DATA/PC.LZS": "assets/audio.json",
        "DATA/MIDI.LZS": "assets/audio.json",
        "DATA/OPEN.LZS": "assets/movies.json",
        "DATA/DIE.LZS": "assets/movies.json",
        "DATA/END.LZS": "assets/movies.json",
        "DATA/END1.LZS": "assets/movies.json",
        "DATA/DF_0D.LZS": "assets/movies.json",
        "DATA/DF_0E.LZS": "assets/movies.json",
    }

    manifest_files = []
    for root, _, files in os.walk(game_dir):
        for fn in sorted(files):
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, game_dir).replace("\\", "/")
            spec_target = file_to_spec.get(rel, "assets/graphics.json")
            manifest_files.append(
                {
                    "path": rel,
                    "size_bytes": os.path.getsize(full),
                    "sha256": sha256_file(full),
                    "spec_file": spec_target,
                }
            )

    manifest_files.sort(key=lambda x: x["path"])
    write_json(
        os.path.join(out_dir, "manifest.json"),
        {
            "game": {
                "title_zh": "光明戰史",
                "title_en": "Dragon Force (DFORCE DOS)",
                "native_resolution": {"width": 360, "height": 240, "mode": "VGA Mode X 256-color"},
                "source_dir": game_dir,
            },
            "total_source_files": len(manifest_files),
            "spec_files": sorted(set(x["spec_file"] for x in manifest_files)),
            "files": manifest_files,
        },
    )
    print(f"DONE! Parsed all {len(manifest_files)} source files into {out_dir}")


if __name__ == "__main__":
    main()
