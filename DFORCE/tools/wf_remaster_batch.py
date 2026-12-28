"""Reusable run_workflow script for Style C (Modern Hand-Painted Fantasy SRPG) batch remastering."""

import json
import os
import re
import shutil

QUEUE_PATH = r"c:\Projects\DFORCE_Web\remaster_src\remaster_queue.json"
STYLE_C_CORE = (
    "Modern Hand-Painted Fantasy SRPG Illustration style (inspired by Vanillaware, Unicorn Overlord, "
    "and Granblue Fantasy). Rich painterly brushwork, luminous rim lighting, detailed metallic and "
    "fabric textures, crisp expressive details, cohesive vibrant fantasy color palette."
)


def build_prompt(cat: str, ref_path: str, fname: str) -> str:
    if cat in ("face1", "face2"):
        return (
            f"Edit/remaster the retro DOS RPG character portrait at {ref_path} into {STYLE_C_CORE} "
            "Faithfully preserve the exact character design, pose, facing direction, hair style/color, "
            "eye color, expression, armor/clothing, and accessories. Render as a 1:1 square character "
            "portrait on a clean, soft, unobtrusive painterly background with no text or watermark. "
            "Return ONLY the exact absolute file path of the saved image."
        )
    elif cat == "pcx360":
        return (
            f"Edit/remaster the retro 1995 DOS fantasy RPG full-screen illustration at {ref_path} into "
            f"{STYLE_C_CORE} Faithfully preserve the exact composition, characters, architecture, and "
            "mood (preserve any Traditional Chinese title calligraphy cleanly if present, remove small "
            "copyright footers). Aspect ratio 3:2 landscape. "
            "Return ONLY the exact absolute file path of the saved image."
        )
    elif cat == "story":
        return (
            f"Edit/remaster the retro 1995 DOS fantasy RPG cutscene illustration at {ref_path} into "
            f"{STYLE_C_CORE} Faithfully preserve the exact scene composition, characters, lighting, and "
            "dramatic storytelling atmosphere. Wide cinematic landscape aspect ratio (16:9 or 8:3). No text "
            "or UI overlays. Return ONLY the exact absolute file path of the saved image."
        )
    elif cat == "bg":
        return (
            f"Edit/remaster the retro 1995 DOS fantasy RPG town/interior/event background at {ref_path} into "
            f"{STYLE_C_CORE} Faithfully preserve the exact architecture, layout, objects, and atmosphere "
            "with lush hand-painted textures and warm atmospheric lighting. Wide landscape aspect ratio (16:9). "
            "No characters or text unless present in the original. "
            "Return ONLY the exact absolute file path of the saved image."
        )
    else:  # bmap1, bmap2
        return (
            f"Edit/remaster the retro 1995 DOS fantasy RPG tactical battle background at {ref_path} into "
            f"{STYLE_C_CORE} Faithfully preserve the exact terrain, sky, horizon, and environmental landmarks "
            "(if the original image is only handwritten placeholder text like '備用', generate a clean fantasy "
            "grassland/stone battlefield background instead). Wide landscape aspect ratio (16:9). No UI or text. "
            "Return ONLY the exact absolute file path of the saved image."
        )


def extract_path(text: str) -> str:
    if not text:
        return ""
    # Match Windows absolute path ending in .jpg/.jpeg/.png/.webp
    m = re.search(r"[A-Za-z]:\\[^\s`\"'<>|]+?\.(?:jpg|jpeg|png|webp)", text, re.IGNORECASE)
    if m:
        return m.group(0)
    m2 = re.search(r"[A-Za-z]:/[^\s`\"'<>|]+?\.(?:jpg|jpeg|png|webp)", text, re.IGNORECASE)
    if m2:
        return m2.group(0).replace("/", "\\")
    return text.strip().strip("`\"'")


queue = json.load(open(QUEUE_PATH, encoding="utf-8"))
categories = args.get("categories", ["pcx360", "story"])
concurrency = int(args.get("concurrency", 6))
limit = args.get("limit", None)

tasks = []
for cat in categories:
    for item in queue.get(cat, []):
        dst_jpg = os.path.splitext(item["dst"])[0] + ".jpg"
        if os.path.exists(item["dst"]) or os.path.exists(dst_jpg):
            continue
        tasks.append((cat, item))
if limit is not None:
    tasks = tasks[: int(limit)]

log(f"Starting Style C remaster: categories={categories}, pending={len(tasks)}, concurrency={concurrency}")

succeeded = []
failed = []


async def process_one(pair):
    cat, item = pair
    fname = item["file"]
    ref_path = item["ref"]
    dst_path = item["dst"]
    try:
        res = await agent(
            build_prompt(cat, ref_path, fname),
            schema={"type": "string"},
            role=f"Style C {cat}/{fname}",
            type_name="image-generator",
        )
        src_img = extract_path(res)
        if src_img and os.path.exists(src_img):
            dst_jpg = os.path.splitext(dst_path)[0] + os.path.splitext(src_img)[1].lower()
            os.makedirs(os.path.dirname(dst_jpg), exist_ok=True)
            shutil.copy2(src_img, dst_jpg)
            succeeded.append(f"{cat}/{fname}")
            return {"ok": True, "item": f"{cat}/{fname}", "dst": dst_jpg}
        else:
            failed.append(f"{cat}/{fname}: missing file from output={res[:120]}")
            return {"ok": False, "item": f"{cat}/{fname}", "err": res[:120]}
    except Exception as e:
        failed.append(f"{cat}/{fname}: {e}")
        return {"ok": False, "item": f"{cat}/{fname}", "err": str(e)}


# Run in waves of `concurrency`
for wave_idx in range(0, len(tasks), concurrency):
    wave = tasks[wave_idx : wave_idx + concurrency]
    phase(f"Wave {wave_idx // concurrency + 1} ({wave_idx + 1}-{wave_idx + len(wave)}/{len(tasks)})")
    await parallel(wave, process_one)
    log(f"Wave done: total succeeded={len(succeeded)}, failed={len(failed)}")

log(f"BATCH COMPLETE: succeeded={len(succeeded)}, failed={len(failed)}")
if failed:
    log("Failed items:", failed[:10])
