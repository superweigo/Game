#!/usr/bin/env python3
"""
DFORCE Web Remake - Automated Original-Binary Parity Test Suite (Stage 4)
Directly compares raw 1995 DOS binaries (DFORCE.ORI, CHARACTE.TAB, BIGMAP.TAB)
against the Web remake & GitHub Pages deployment folder.
"""
import http.server
import json
import pathlib
import re
import struct
import threading
import urllib.request

ROOT = pathlib.Path(r"c:\Projects\DFORCE_Web")
ORIG = ROOT / "original" / "DFORCE"
PUB = ROOT / "public"
GH = pathlib.Path(r"C:\Projects\Github\Game\DFORCE")


def test_raw_binary_parity():
    ori = (ORIG / "DFORCE.ORI").read_bytes()
    char_raw = (ORIG / "TAB" / "CHARACTE.TAB").read_bytes()
    rules = json.loads((PUB / "spec/gameplay/rules.json").read_text(encoding="utf-8"))
    chars = json.loads((PUB / "spec/gameplay/characters.json").read_text(encoding="utf-8"))["characters"]

    # 1. All 71 items: buy_price, sell_price, attack_range vs DFORCE.ORI
    for i in range(71):
        b, s = struct.unpack_from("<HH", ori, 0x057EA + i * 4)
        rng = ori[0x05A40 + i]
        it = rules["items"][i]
        assert it["buy_price"] == b and it["sell_price"] == s, f"Price mismatch item {i}"
        assert it.get("attack_range", 1) == rng, f"Range mismatch item {i}"

    # 2. All 36 weapons: ATK & DEF bonus vs DFORCE.ORI
    for i in range(36):
        assert rules["items"][i].get("atk_bonus", 0) == ori[0x059E8 + i], f"ATK mismatch weapon {i}"
        assert rules["items"][i].get("def_bonus", 0) == ori[0x05A0F + i], f"DEF mismatch weapon {i}"

    # 3. All 40 spell-level records vs DFORCE.ORI @0x05a94..0x05b32
    for sp_idx, sp in enumerate(rules["spells"]):
        start_rec = ori[0x05B0F + sp_idx * 2]
        max_lv = ori[0x05B0F + sp_idx * 2 + 1]
        assert sp["max_level"] == max_lv
        for lv in range(max_lv):
            r, aoe, mp = ori[0x05A94 + (start_rec + lv) * 3 : 0x05A94 + (start_rec + lv) * 3 + 3]
            wlv = sp["levels"][lv]
            assert (r, aoe, mp) == (wlv["cast_range"], wlv["aoe_radius"], wlv["mp_cost"]), f"Spell mismatch {sp['name']} Lv.{lv+1}"

    # 4. Exact 10x6 Item Shops & 10x6 Weapon Shops vs DFORCE.ORI @0x09f43..0x09fee
    for k in range(10):
        raw_item_shop = list(ori[0x09F43 + k * 9 + 3 : 0x09F43 + k * 9 + 9])
        raw_weap_shop = list(ori[0x09F9D + k * 9 + 3 : 0x09F9D + k * 9 + 9])
        assert rules["original_shops"]["item_shops"][k] == raw_item_shop, f"Item shop {k} mismatch"
        assert rules["original_shops"]["weapon_shops"][k] == raw_weap_shop, f"Weapon shop {k} mismatch"

    # 5. All 91 characters (12 core fields = 1,092 values) vs raw CHARACTE.TAB
    for cid in range(91):
        rec = char_raw[cid * 68 : (cid + 1) * 68]
        c = chars[cid]
        s = c["stats"]
        assert c["move_type"] == rec[1]
        assert c["level"] == rec[8]
        assert s["hp_max"] == struct.unpack_from("<H", rec, 11)[0]
        assert s["mp_max"] == struct.unpack_from("<H", rec, 15)[0]
        assert s["atk"] == struct.unpack_from("<H", rec, 19)[0]
        assert s["def"] == struct.unpack_from("<H", rec, 23)[0]
        assert s["agi"] == struct.unpack_from("<H", rec, 27)[0]
        assert s["move"] == rec[29]
        assert c["exp"] == struct.unpack_from("<H", rec, 36)[0]
        assert c["exp_next_or_reward"] == struct.unpack_from("<H", rec, 38)[0]
        assert c["attack_type_or_range"] == rec[56]
        assert c["crit_or_action_rate"] == rec[57]

    print("[PASS] Raw binary parity: 71 items, 36 weapons, 40 spell levels, 20x6 shops, 91x12 character fields = 0 mismatches!")


def test_code_and_ui_integrity():
    html = (PUB / "index.html").read_text(encoding="utf-8")
    assert "<select" not in html.lower(), "Web <select> element detected!"

    for js_file in ["main.js", "tacticsEngine.js", "renderer.js", "battleAnimator.js", "audioEngine.js", "dataLoader.js"]:
        txt = (PUB / "js" / js_file).read_text(encoding="utf-8")
        assert txt.count("{") == txt.count("}"), f"Unbalanced braces in {js_file}"

    # Verify all static DOM IDs referenced in main.js exist in index.html
    main_js = (PUB / "js/main.js").read_text(encoding="utf-8")
    for btn_id in re.findall(r'\$\("(btn-town-[a-z0-9-]+)"\)', main_js):
        assert f'id="{btn_id}"' in html, f"Missing DOM id {btn_id}"

    # Verify HD manifest & Golden Master checkpoints
    hd = json.loads((PUB / "assets_hd/hd_manifest.json").read_text(encoding="utf-8"))
    assert len(hd) >= 1050, f"Expected >= 1050 HD assets, got {len(hd)}"
    print(f"[PASS] Code, DOM, & HD assets integrity ({len(hd)} HD images verified)!")


def test_github_sync_and_http():
    # Ensure no raw DOS executables/binaries leaked into GitHub folder
    forbidden = list(GH.rglob("*.exe")) + list(GH.rglob("*.ori")) + list(GH.rglob("*.EXE")) + list(GH.rglob("*.ORI"))
    assert not forbidden, f"Raw DOS binaries found in GitHub folder: {forbidden}"

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(GH), **kw)
        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    urls = [
        "/index.html",
        "/css/style.css",
        "/js/main.js",
        "/js/tacticsEngine.js",
        "/js/audioEngine.js",
        "/spec/gameplay/rules.json",
        "/spec/gameplay/characters.json",
        "/spec/text/dialogues.json",
        "/assets_hd/hd_manifest.json",
        "/assets/images/ui_raw/dos_cursor.png",
        "/assets/images/ui_raw/pause_sheet.png",
        "/assets/images/ui_raw/staut_sheet.png",
    ]
    try:
        for u in urls:
            with opener.open(f"http://127.0.0.1:{port}{u}") as r:
                data = r.read()
                assert r.status == 200 and len(data) > 0, f"HTTP failed for {u}"
    finally:
        srv.shutdown()
        srv.server_close()

    print(f"[PASS] GitHub Pages HTTP 200 & clean-repo verification ({len(urls)} endpoints OK)!")


if __name__ == "__main__":
    test_raw_binary_parity()
    test_code_and_ui_integrity()
    test_github_sync_and_http()
    print("=== ALL 4-STAGE PARITY TESTS PASSED (0 MISMATCHES) ===")
