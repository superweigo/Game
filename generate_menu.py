"""
Auto-generate games.json for Classic Remake Collection.

Scans immediate subdirectories of this folder:
- Any subdirectory containing an `index.html` is automatically included in the menu.
- If a subdirectory also contains a `game.json`, its fields override auto-detected values.
- Otherwise, title, description, tags, and cover art are automatically inferred.

Usage:
    python generate_menu.py
"""

from __future__ import annotations

import html
import json
import os
import re
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
OUTPUT_FILE = ROOT_DIR / "games.json"

IGNORE_DIRS = {".git", ".github", "__pycache__", "node_modules", ".vscode"}

COVER_CANDIDATES = [
    ("wide", "cover.png"),
    ("wide", "cover.jpg"),
    ("wide", "cover.webp"),
    ("wide", "banner.png"),
    ("wide", "banner.jpg"),
    ("wide", "assets_hd/images/pcx360/pcx360_00.png"),
    ("square", "index.512x512.png"),
    ("square", "index.icon.png"),
    ("square", "icon.png"),
    ("square", "assets/cover.png"),
    ("square", "assets/cover.jpg"),
]

ACCENT_PRESETS = [
    {"bg": "radial-gradient(circle at 50% 45%, rgba(76, 141, 255, 0.34), transparent 64%), linear-gradient(135deg, #16204a 0%, #0e132c 55%, #1d1742 100%)"},
    {"bg": "radial-gradient(circle at 50% 45%, rgba(224, 90, 71, 0.32), transparent 64%), linear-gradient(135deg, #2d1418 0%, #16121f 55%, #2b1d12 100%)"},
    {"bg": "radial-gradient(circle at 50% 45%, rgba(145, 92, 255, 0.34), transparent 64%), linear-gradient(135deg, #1a153a 0%, #0f1328 55%, #2a183b 100%)"},
    {"bg": "radial-gradient(circle at 50% 45%, rgba(46, 196, 152, 0.30), transparent 64%), linear-gradient(135deg, #102a2a 0%, #0d1624 55%, #162a20 100%)"},
]


def extract_html_title(index_path: Path) -> str:
    try:
        text = index_path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return ""
    m = re.search(r"<title[^>]*>(.*?)</title>", text, flags=re.IGNORECASE | re.DOTALL)
    if not m:
        return ""
    return html.unescape(re.sub(r"\s+", " ", m.group(1)).strip())


def extract_readme_summary(readme_path: Path) -> str:
    if not readme_path.is_file():
        return ""
    try:
        lines = readme_path.read_text(encoding="utf-8", errors="ignore").splitlines()
    except OSError:
        return ""
    paragraph: list[str] = []
    for raw in lines:
        line = raw.strip()
        if not line:
            if paragraph:
                break
            continue
        if line.startswith("#") or line.startswith("```") or line.startswith("|") or line.startswith("- "):
            if paragraph:
                break
            continue
        paragraph.append(line)
    text = " ".join(paragraph)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"[`*_~]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > 110:
        text = text[:107].rstrip("，、。 ") + "…"
    return text


def detect_art(game_dir: Path, folder_name: str) -> dict:
    for mode, rel in COVER_CANDIDATES:
        candidate = game_dir / rel
        if candidate.is_file():
            return {
                "type": mode,
                "src": f"./{folder_name}/{rel}",
                "pixelated": mode == "square",
            }
    return {
        "type": "monogram",
        "text": folder_name[:4].upper(),
    }


def detect_tags(game_dir: Path) -> list[str]:
    tags: list[str] = []
    if (game_dir / "index.wasm").is_file():
        tags.append("Godot HTML5")
    if (game_dir / "assets_hd").is_dir():
        tags.append("HD 高清重製")
    if (game_dir / "index.manifest.json").is_file() or (game_dir / "manifest.json").is_file():
        tags.append("PWA 支援")
    if not tags:
        tags = ["HTML5 網頁版", "免安裝即玩"]
    return tags[:3]


def detect_note(game_dir: Path) -> str:
    wasm_path = game_dir / "index.wasm"
    pck_path = game_dir / "index.pck"
    if wasm_path.is_file() or pck_path.is_file():
        total_mb = 0.0
        for p in (wasm_path, pck_path):
            if p.is_file():
                total_mb += p.stat().st_size / (1024 * 1024)
        if total_mb >= 10:
            return f"首次啟動約需載入 {round(total_mb)} MB 資源\n載入後將自動快取加速"
    return "免安裝快速啟動 · 瀏覽器直接遊玩\n支援電腦與行動裝置"


def normalize_art(art: dict, folder_name: str) -> dict:
    """Resolve relative paths inside game.json art config to root-relative ./<folder>/... paths."""
    result = dict(art)
    if "src" in result and isinstance(result["src"], str):
        src = result["src"]
        if not src.startswith(("./", "/", "http://", "https://")):
            result["src"] = f"./{folder_name}/{src}"
    if "images" in result and isinstance(result["images"], list):
        resolved = []
        for item in result["images"]:
            if isinstance(item, dict):
                copy_item = dict(item)
                src = copy_item.get("src", "")
                if src and not src.startswith(("./", "/", "http://", "https://")):
                    copy_item["src"] = f"./{folder_name}/{src}"
                resolved.append(copy_item)
        result["images"] = resolved
    return result


def detect_save_config(game_dir: Path, folder_name: str) -> dict:
    if (game_dir / "index.wasm").is_file():
        return {
            "type": "godot_idbfs",
            "dbName": "/userfs",
            "storeName": "FILE_DATA",
            "dbVersion": 21,
        }
    return {
        "type": "localStorage",
        "prefixes": [f"{folder_name.lower()}_"],
    }


def scan_game(game_dir: Path, fallback_idx: int) -> dict:
    folder_name = game_dir.name
    index_path = game_dir / "index.html"
    meta_path = game_dir / "game.json"

    custom: dict = {}
    if meta_path.is_file():
        try:
            custom = json.loads(meta_path.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"[warn] 無法解析 {meta_path}: {exc}")

    raw_title = extract_html_title(index_path)
    auto_title = raw_title or folder_name
    auto_subtitle = "HTML5 網頁重製版"
    for sep in ("—", "–", " - ", "｜", "|"):
        if sep in raw_title:
            left, right = raw_title.split(sep, 1)
            if left.strip() and right.strip():
                auto_title = left.strip()
                auto_subtitle = right.strip()
                break

    auto_desc = extract_readme_summary(game_dir / "README.md") or f"點擊下方按鈕即可在瀏覽器直接啟動《{auto_title}》。"
    art_cfg = normalize_art(custom["art"], folder_name) if "art" in custom else detect_art(game_dir, folder_name)
    stage_bg = custom.get("stageBackground") or ACCENT_PRESETS[fallback_idx % len(ACCENT_PRESETS)]["bg"]
    save_cfg = custom.get("save") or detect_save_config(game_dir, folder_name)

    return {
        "id": custom.get("id", folder_name.lower()),
        "folder": folder_name,
        "code": custom.get("code", folder_name.upper()),
        "title": custom.get("title", auto_title),
        "subtitle": custom.get("subtitle", auto_subtitle),
        "tags": custom.get("tags", detect_tags(game_dir)),
        "description": custom.get("description", auto_desc),
        "note": custom.get("note", detect_note(game_dir)),
        "href": f"./{folder_name}/index.html",
        "art": art_cfg,
        "stageBackground": stage_bg,
        "save": save_cfg,
        "order": int(custom.get("order", 100)),
    }


def build_games_json(root_dir: Path = ROOT_DIR, output_file: Path = OUTPUT_FILE) -> list[dict]:
    entries: list[Path] = []
    for child in sorted(root_dir.iterdir(), key=lambda p: p.name.lower()):
        if not child.is_dir():
            continue
        if child.name.startswith(".") or child.name in IGNORE_DIRS:
            continue
        if (child / "index.html").is_file():
            entries.append(child)

    games = [scan_game(game_dir, idx) for idx, game_dir in enumerate(entries)]
    games.sort(key=lambda g: (g["order"], g["folder"].lower()))

    for idx, game in enumerate(games, start=1):
        game["badge"] = f"REMAKE {idx:02d}"

    payload = {"games": games}
    new_text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"

    old_text = output_file.read_text(encoding="utf-8") if output_file.is_file() else ""
    if new_text != old_text:
        output_file.write_text(new_text, encoding="utf-8")
        print(f"[menu] 已更新 {output_file.name}（共收錄 {len(games)} 款遊戲：{', '.join(g['folder'] for g in games)}）")
    else:
        print(f"[menu] {output_file.name} 已是最新狀態（共 {len(games)} 款遊戲）")

    return games


if __name__ == "__main__":
    build_games_json()
