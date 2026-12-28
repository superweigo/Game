"""DFORCE (光明戰史) Web Asset Exporter.

Exports all DOS game assets into Web-ready formats under <out_dir>:
  - images/  : RGBA PNGs with true alpha transparency (sprites, portraits, tilesets,
               battle BGs/FGs, story scenes, title screens, battle & magic animations)
  - audio/sfx/: 108 standard .wav files (from DATA/VOC.BLK)
  - audio/bgm/: 27 standard .mid (SMF Type 0) files (converted from DATA/GM.LZS XMIDI)
  - assets_manifest.json : index of all exported Web assets
"""

import argparse
import json
import os
import struct
import sys
import wave
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image

sys.path.insert(0, r"c:\Projects\DFORCE_Mod\tools")
from dforce_tool import (
    ANIM_LZS_SPECS,
    BLK_SHEET_SPECS,
    LINEAR_LZS_SPECS,
    decode_rle,
    load_palettes,
    read_lzs,
)


# ---------------------------------------------------------------------------
# RGBA PNG helpers
# ---------------------------------------------------------------------------
def indices_to_rgba(arr: np.ndarray, pal_rgb: np.ndarray, transparent_key: Optional[int] = None) -> Image.Image:
    h, w = arr.shape
    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = pal_rgb[arr]
    if transparent_key is None:
        rgba[:, :, 3] = 255
    else:
        rgba[:, :, 3] = np.where(arr == transparent_key, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def save_rgba_png(arr: np.ndarray, pal_rgb: np.ndarray, path: str, transparent_key: Optional[int] = None) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = indices_to_rgba(arr, pal_rgb, transparent_key=transparent_key)
    im.save(path, optimize=True)


def detect_best_width(raw: bytes, candidates: List[Tuple[int, int]]) -> Tuple[int, int]:
    """Pick (w, h) with strongest vertical neighbor correlation (smooth image rows)."""
    best = candidates[0]
    best_score = -1.0
    arr1d = np.frombuffer(raw, dtype=np.uint8)
    for w, h in candidates:
        if w * h != len(arr1d):
            continue
        img = arr1d.reshape(h, w)
        # Fraction of vertically adjacent identical pixels
        score = float(np.mean(img[:-1, :] == img[1:, :]))
        if score > best_score:
            best_score = score
            best = (w, h)
    return best


# ---------------------------------------------------------------------------
# XMIDI (Miles Sound System) -> Standard MIDI File (SMF Type 0) Converter
# ---------------------------------------------------------------------------
def _encode_vlq(val: int) -> bytes:
    out = [val & 0x7F]
    val >>= 7
    while val:
        out.append((val & 0x7F) | 0x80)
        val >>= 7
    return bytes(reversed(out))


def _read_vlq(data: bytes, pos: int) -> Tuple[int, int]:
    val = 0
    while pos < len(data):
        b = data[pos]
        pos += 1
        val = (val << 7) | (b & 0x7F)
        if not (b & 0x80):
            break
    return val, pos


def _find_evnt_chunk(xmi: bytes) -> Optional[bytes]:
    """Locate the first EVNT chunk inside an XMIDI FORM/CAT container."""
    idx = xmi.find(b"EVNT")
    if idx < 0 or idx + 8 > len(xmi):
        return None
    sz = struct.unpack_from(">I", xmi, idx + 4)[0]
    return xmi[idx + 8 : idx + 8 + sz]


def xmidi_to_smf(xmi: bytes) -> bytes:
    """Convert Miles Sound System XMIDI to standard SMF Type 0 (.mid) at 120 ticks/sec."""
    evnt = _find_evnt_chunk(xmi)
    if evnt is None:
        raise ValueError("No EVNT chunk found in XMIDI")

    # XMIDI timebase is fixed at 120 ticks/sec -> ppqn=60 with tempo=500000us (120 BPM) = 120 ticks/sec!
    ppqn = 60
    events: List[Tuple[int, int, bytes]] = []  # (abs_tick, order, msg_bytes)
    order = 0

    def emit(tick: int, msg: bytes) -> None:
        nonlocal order
        events.append((tick, order, msg))
        order += 1

    # Default tempo 500,000 us/quarter (120 BPM * 60 ppqn = 120 ticks/sec)
    emit(0, b"\xFF\x51\x03\x07\xA1\x20")

    pos = 0
    n = len(evnt)
    cur_tick = 0

    while pos < n:
        b = evnt[pos]
        if b < 0x80:
            # XMIDI delta time: sum consecutive bytes < 0x80
            while pos < n and evnt[pos] < 0x80:
                cur_tick += evnt[pos]
                pos += 1
            continue

        status = b
        pos += 1
        cmd = status & 0xF0

        if cmd == 0x90:  # Note On + XMIDI VLQ duration!
            if pos + 2 > n:
                break
            note = evnt[pos]
            vel = evnt[pos + 1]
            pos += 2
            dur, pos = _read_vlq(evnt, pos)
            emit(cur_tick, bytes([status, note, vel]))
            emit(cur_tick + dur, bytes([0x80 | (status & 0x0F), note, 0]))
        elif cmd in (0x80, 0xA0, 0xB0, 0xE0):
            if pos + 2 > n:
                break
            d1, d2 = evnt[pos], evnt[pos + 1]
            pos += 2
            # Skip Miles-specific XMIDI controller extensions (110..120) that confuse GM synths
            if cmd == 0xB0 and 110 <= d1 <= 120:
                continue
            emit(cur_tick, bytes([status, d1, d2]))
        elif cmd in (0xC0, 0xD0):
            if pos + 1 > n:
                break
            d1 = evnt[pos]
            pos += 1
            emit(cur_tick, bytes([status, d1]))
        elif status == 0xFF:  # Meta event
            if pos >= n:
                break
            meta_type = evnt[pos]
            pos += 1
            mlen, pos = _read_vlq(evnt, pos)
            mdata = evnt[pos : pos + mlen]
            pos += mlen
            if meta_type == 0x2F:  # End of track
                break
            # Ignore XMIDI tempo meta since XMIDI always ticks at 120 Hz regardless of 0x51
            if meta_type == 0x51:
                continue
            emit(cur_tick, bytes([0xFF, meta_type]) + _encode_vlq(len(mdata)) + mdata)
        elif status in (0xF0, 0xF7):  # SysEx
            slen, pos = _read_vlq(evnt, pos)
            sdata = evnt[pos : pos + slen]
            pos += slen
            emit(cur_tick, bytes([status]) + _encode_vlq(len(sdata)) + sdata)
        else:
            break

    # Sort by tick, preserve order
    events.sort(key=lambda x: (x[0], x[1]))

    track_body = bytearray()
    last_tick = 0
    for tick, _, msg in events:
        dt = max(0, tick - last_tick)
        track_body.extend(_encode_vlq(dt))
        track_body.extend(msg)
        last_tick = tick
    # End of track
    track_body.extend(b"\x00\xFF\x2F\x00")

    header = b"MThd" + struct.pack(">IHHH", 6, 0, 1, ppqn)
    track = b"MTrk" + struct.pack(">I", len(track_body)) + bytes(track_body)
    return header + track


# ---------------------------------------------------------------------------
# Main Exporter
# ---------------------------------------------------------------------------
def export_all(game_dir: str, out_dir: str) -> None:
    pals = load_palettes(game_dir)
    pal0_rgb = np.array(pals[0], dtype=np.uint8).reshape(256, 3)
    data_dir = os.path.join(game_dir, "DATA")
    img_dir = os.path.join(out_dir, "images")
    sfx_dir = os.path.join(out_dir, "audio", "sfx")
    bgm_dir = os.path.join(out_dir, "audio", "bgm")

    manifest: Dict[str, Any] = {"images": {}, "sfx": [], "bgm": []}

    # 1. Linear LZS (FACE1/2, FACEBG1/2, BMAP1/2, BG, FG0/1) + STORY & WORD
    linear_all = dict(LINEAR_LZS_SPECS)
    linear_all["STORY.LZS"] = (320, 120, None)
    linear_all["WORD.LZS"] = (320, 120, 0)

    print("[1/6] Exporting linear LZS images (portraits, BGs, FGs, story, word)...")
    for fn, (w, h, key) in linear_all.items():
        stem = os.path.splitext(fn)[0].lower()
        _, slots = read_lzs(os.path.join(data_dir, fn))
        exported = []
        for idx, entry in enumerate(slots):
            if entry is None or len(entry[2]) != w * h:
                continue
            arr = np.frombuffer(entry[2], dtype=np.uint8).reshape(h, w)
            rel = f"images/{stem}/{stem}_{idx:02d}.png"
            save_rgba_png(arr, pal0_rgb, os.path.join(out_dir, rel), transparent_key=key)
            exported.append({"slot": idx, "path": rel, "w": w, "h": h})
        manifest["images"][fn] = exported
        print(f"      {fn:12s}: {len(exported):3d} PNGs ({w}x{h}, key={key})")

    # 2. PCX360.LZS (360x240 4-plane), MAP.LZS (31 tilesets), BIGMAP.LZS (8 chunks)
    print("[2/6] Exporting PCX360, MAP tilesets, and BIGMAP chunks...")
    _, pcx_slots = read_lzs(os.path.join(data_dir, "PCX360.LZS"))
    pcx_out = []
    cnt = 0
    for img_i in range(0, 64, 4):
        if pcx_slots[img_i] is None:
            break
        img = np.zeros((240, 360), dtype=np.uint8)
        for p in range(4):
            plane = np.frombuffer(pcx_slots[img_i + p][2], dtype=np.uint8).reshape(240, 90)
            img[:, p::4] = plane
        rel = f"images/pcx360/pcx360_{cnt:02d}.png"
        save_rgba_png(img, pal0_rgb, os.path.join(out_dir, rel), transparent_key=None)
        pcx_out.append({"index": cnt, "path": rel, "w": 360, "h": 240})
        cnt += 1
    manifest["images"]["PCX360.LZS"] = pcx_out

    _, map_slots = read_lzs(os.path.join(data_dir, "MAP.LZS"))
    map_out = []
    cols, rows = 8, 13
    for idx, entry in enumerate(map_slots):
        if entry is None:
            continue
        raw = entry[2]
        grid = np.zeros((rows * 24, cols * 24), dtype=np.uint8)
        for t in range(104):
            r, c = divmod(t, cols)
            grid[r * 24 : (r + 1) * 24, c * 24 : (c + 1) * 24] = np.frombuffer(
                raw[t * 576 : (t + 1) * 576], dtype=np.uint8
            ).reshape(24, 24)
        rel = f"images/map/map_{idx:02d}.png"
        save_rgba_png(grid, pal0_rgb, os.path.join(out_dir, rel), transparent_key=None)
        map_out.append({"map_id": idx, "path": rel, "w": 192, "h": 312, "tile_px": 24, "cols": 8, "rows": 13})
    manifest["images"]["MAP.LZS"] = map_out

    _, bm_slots = read_lzs(os.path.join(data_dir, "BIGMAP.LZS"))
    bm_out = []
    for idx, entry in enumerate(bm_slots):
        if entry is None:
            continue
        raw = entry[2]
        w, h = detect_best_width(raw, [(256, 128), (512, 64), (128, 256), (320, 102)])
        arr = np.frombuffer(raw[: w * h], dtype=np.uint8).reshape(h, w)
        rel = f"images/bigmap/bigmap_{idx:02d}.png"
        save_rgba_png(arr, pal0_rgb, os.path.join(out_dir, rel), transparent_key=None)
        bm_out.append({"slot": idx, "path": rel, "w": w, "h": h})
    manifest["images"]["BIGMAP.LZS"] = bm_out
    print(f"      PCX360: {len(pcx_out)}, MAP: {len(map_out)}, BIGMAP: {len(bm_out)} (detected {bm_out[0]['w']}x{bm_out[0]['h']})")

    # 3. Battle & Magic Animations (ACK1/2, MAGIC1/2)
    print("[3/6] Exporting battle & magic RLE animations (ACK1/2, MAGIC1/2)...")
    for fn, (hdr_sz, max_frames) in ANIM_LZS_SPECS.items():
        stem = os.path.splitext(fn)[0].lower()
        _, slots = read_lzs(os.path.join(data_dir, fn))
        anim_list = []
        total_frames = 0
        for idx, entry in enumerate(slots):
            if entry is None or len(entry[2]) < hdr_sz:
                continue
            raw = entry[2]
            frames_meta = []
            seen: Dict[Tuple[int, int], str] = {}
            for fi in range(max_frames):
                foff, fsz, x, y, w, h = struct.unpack_from("<6H", raw, fi * 12)
                if fsz == 0 or w == 0 or h == 0:
                    continue
                bkey = (foff, fsz)
                if bkey in seen:
                    rel = seen[bkey]
                else:
                    pix = decode_rle(raw[hdr_sz + foff : hdr_sz + foff + fsz])
                    if len(pix) != w * h:
                        continue
                    arr = np.frombuffer(pix, dtype=np.uint8).reshape(h, w)
                    rel = f"images/{stem}/{stem}_{idx:02d}/frame_{fi:02d}.png"
                    save_rgba_png(arr, pal0_rgb, os.path.join(out_dir, rel), transparent_key=0)
                    seen[bkey] = rel
                    total_frames += 1
                frames_meta.append({"frame": fi, "path": rel, "x": x, "y": y, "w": w, "h": h})
            anim_list.append({"slot": idx, "frames": frames_meta})
        manifest["images"][fn] = anim_list
        print(f"      {fn:12s}: {len(anim_list):2d} animations, {total_frames:3d} unique frame PNGs")

    # 4. BLK Sprite Sheets (CHR, ICON, BIGICON, 16X16, STAUT, FIRE) + PAUSE & MARK
    print("[4/6] Exporting BLK sprite & icon sheets...")
    sheets_out = {}
    for fn, (tw, th, cnt, cols, is_planar, key) in BLK_SHEET_SPECS.items():
        raw = open(os.path.join(data_dir, fn), "rb").read()
        rows_cnt = (cnt + cols - 1) // cols
        sheet = np.full((rows_cnt * th, cols * tw), key if key is not None else 0, dtype=np.uint8)
        tile_sz = tw * th
        for i in range(cnt):
            r, c = divmod(i, cols)
            chunk = raw[i * tile_sz : (i + 1) * tile_sz]
            if is_planar:
                plane_sz = tile_sz // 4
                tile = np.zeros((th, tw), dtype=np.uint8)
                for p in range(4):
                    tile[:, p::4] = np.frombuffer(
                        chunk[p * plane_sz : (p + 1) * plane_sz], dtype=np.uint8
                    ).reshape(th, tw // 4)
            else:
                tile = np.frombuffer(chunk, dtype=np.uint8).reshape(th, tw)
            sheet[r * th : (r + 1) * th, c * tw : (c + 1) * tw] = tile
        stem = os.path.splitext(fn)[0].lower()
        rel = f"images/sheets/{stem}.png"
        save_rgba_png(sheet, pal0_rgb, os.path.join(out_dir, rel), transparent_key=key)
        sheets_out[fn] = {
            "path": rel,
            "w": cols * tw,
            "h": rows_cnt * th,
            "tile_w": tw,
            "tile_h": th,
            "count": cnt,
            "cols": cols,
            "rows": rows_cnt,
        }

    # PAUSE.BLK (32x32, key=254) and MARK.BLK (8x8, key=0)
    for fn, w, h, key in [("PAUSE.BLK", 32, 32, 254), ("MARK.BLK", 8, 8, 0)]:
        raw = open(os.path.join(data_dir, fn), "rb").read()
        arr = np.frombuffer(raw[: w * h], dtype=np.uint8).reshape(h, w)
        stem = os.path.splitext(fn)[0].lower()
        rel = f"images/sheets/{stem}.png"
        save_rgba_png(arr, pal0_rgb, os.path.join(out_dir, rel), transparent_key=key)
        sheets_out[fn] = {"path": rel, "w": w, "h": h}

    manifest["images"]["BLK_SHEETS"] = sheets_out
    print(f"      Exported {len(sheets_out)} BLK sprite/icon sheets")

    # 5. SFX WAV export (DATA/VOC.BLK -> 108 WAV files)
    print("[5/6] Exporting 108 SFX from DATA/VOC.BLK to WAV...")
    os.makedirs(sfx_dir, exist_ok=True)
    voc = open(os.path.join(data_dir, "VOC.BLK"), "rb").read()
    for i in range(256):
        hi, lo, sz, rate = struct.unpack_from("<HHHH", voc, i * 8)
        off = (hi << 16) | lo
        if sz > 0 and off < len(voc):
            pcm = voc[off : off + sz]
            rel = f"audio/sfx/sfx_{i:03d}.wav"
            with wave.open(os.path.join(out_dir, rel), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(1)  # 8-bit unsigned PCM
                wf.setframerate(rate)
                wf.writeframes(pcm)
            manifest["sfx"].append(
                {"sfx_id": i, "path": rel, "sample_rate_hz": rate, "duration_ms": round(sz * 1000.0 / rate, 1)}
            )
    print(f"      Exported {len(manifest['sfx'])} WAV files")

    # 6. BGM MIDI export (DATA/GM.LZS -> 27 standard .mid files)
    print("[6/6] Converting 27 XMIDI BGM tracks from DATA/GM.LZS to Standard MIDI (.mid)...")
    os.makedirs(bgm_dir, exist_ok=True)
    _, gm_slots = read_lzs(os.path.join(data_dir, "GM.LZS"))
    for i, entry in enumerate(gm_slots):
        if entry is None:
            continue
        smf = xmidi_to_smf(entry[2])
        rel = f"audio/bgm/bgm_{i:02d}.mid"
        with open(os.path.join(out_dir, rel), "wb") as f:
            f.write(smf)
        manifest["bgm"].append({"track_id": i, "path": rel, "size_bytes": len(smf)})
    print(f"      Exported {len(manifest['bgm'])} MIDI files")

    with open(os.path.join(out_dir, "assets_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"DONE! Web assets exported to {out_dir}")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--game", default=r"c:\Projects\DFORCE_Web\original\DFORCE")
    p.add_argument("--out", default=r"c:\Projects\DFORCE_Web\public\assets")
    a = p.parse_args()
    export_all(a.game, a.out)
