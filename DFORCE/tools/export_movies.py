"""Export DFORCE cutscene movies (OPEN, DIE, END, END1) to compact .dfmov files for Web Canvas playback."""

import os
import struct
import sys
from typing import List

sys.path.insert(0, r"c:\Projects\DFORCE_Mod\tools")
from dforce_tool import read_lzs

GAME_DIR = r"c:\Projects\DFORCE_Web\original\DFORCE\DATA"
OUT_DIR = r"c:\Projects\DFORCE_Web\public\assets\movies"


def verify_delta_frame(frame: bytes) -> bool:
    """Verify a 0x0042 Deluxe Paint delta-RLE frame parses cleanly without overrunning."""
    i = 4
    n = len(frame)
    while i < n:
        b = frame[i]
        i += 1
        if b == 0:
            if i + 2 > n:
                return False
            i += 2
        elif b < 0x80:
            if i + b > n:
                return False
            i += b
        elif b == 0x80:
            if i + 2 > n:
                return False
            w = struct.unpack_from("<H", frame, i)[0]
            i += 2
            if w == 0:
                break
            elif w >= 0xC000:
                if i + 1 > n:
                    return False
                i += 1
            elif w >= 0x8000:
                cnt = w & 0x3FFF
                if i + cnt > n:
                    return False
                i += cnt
    return True


def export_movie(lzs_name: str, out_name: str) -> None:
    _, slots = read_lzs(os.path.join(GAME_DIR, lzs_name))
    s0 = slots[0][2]
    # Convert 6-bit VGA palette (bytes 0..767, Note: bytes 0..7 are header so color 0..2 are black/dark)
    pal = bytearray(768)
    for idx in range(8, 768):
        v = min(63, s0[idx])
        pal[idx] = min(255, (v << 2) | (v >> 4))

    frames: List[bytes] = []
    for s in slots[1:]:
        if s is None:
            continue
        raw = s[2]
        _, f_cnt, _ = struct.unpack_from("<HHI", raw, 0)
        fsizes = struct.unpack_from(f"<{f_cnt}H", raw, 8)
        off = 8 + f_cnt * 2
        for sz in fsizes:
            blob = raw[off : off + sz]
            off += sz
            if len(blob) >= 7 and verify_delta_frame(blob):
                frames.append(blob)

    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = os.path.join(OUT_DIR, out_name)
    with open(out_path, "wb") as fp:
        fp.write(b"DFMV")
        fp.write(struct.pack("<HHH", 320, 200, len(frames)))
        fp.write(pal)
        for blob in frames:
            fp.write(struct.pack("<H", len(blob)))
        for blob in frames:
            fp.write(blob)

    print(f"  {lzs_name:10s} -> {out_name:12s} ({len(frames):3d} frames, {os.path.getsize(out_path):7,d} bytes)")


def main() -> None:
    print("Exporting DFORCE cutscene movies...")
    for src, dst in [
        ("OPEN.LZS", "open.dfmov"),
        ("DIE.LZS", "die.dfmov"),
        ("END.LZS", "end.dfmov"),
        ("END1.LZS", "end1.dfmov"),
        ("DF_0D.LZS", "df_0d.dfmov"),
        ("DF_0E.LZS", "df_0e.dfmov"),
    ]:
        export_movie(src, dst)


if __name__ == "__main__":
    main()
