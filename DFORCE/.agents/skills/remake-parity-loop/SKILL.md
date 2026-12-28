---
name: remake-parity-loop
description: >-
  Autonomous game-remake parity loop that compares a Web/modern remake against
  the original game's binary files and parsed JSON specs, lists every difference
  across 8 domains (data, screens, formulas, animations, text, audio, UX, build),
  fixes all gaps iteratively without stopping, verifies each pass, and syncs to
  the target GitHub folder until 100% parity is achieved. Use whenever the user
  asks to "比對原版", "列出差異並修改", "做到100%與原版相同", "跑 parity", or
  "remake-parity-loop".
---

# Remake Parity Loop (原版 100% 對齊自動迭代流程)

Use this skill to systematically audit a game remake against its original source
files (DOS/retro binaries, archives, and parsed `spec/` JSONs), fix every
discrepancy in autonomous rounds, verify the result, and optionally sync to a
GitHub-ready folder — without asking the user to repeat commands between rounds.

---

## Inputs to Identify First

Before Round 1, locate:
1. **Original source / spec directory**: e.g. `original/`, `spec/` (`manifest.json`, `rules.json`, `characters.json`, `stages.json`, `maps.json`, `dialogues.json`, etc.).
2. **Remake directory**: e.g. `public/` (`index.html`, `js/`, `css/`, `assets/`, `assets_hd/`).
3. **GitHub sync target** (optional): e.g. `C:\Projects\Github\Game\<GAME_NAME>` if the user has an export folder.

---

## 8-Domain Parity Audit Checklist

In every audit round, check the remake against the original across all 8 domains:

1. **Binary & Spec Coverage**: Every original file accounted for in `spec/manifest.json`; no missing data tables or hardcoded dummy placeholders.
2. **Game Flow & Screens**: Title, New Game (gender/naming/intro), Story/Cutscenes, World Map, Towns/Shops/Inns, Party/Equipment, Pre-battle Deployment, Tactical Battle, Victory/Defeat, Ending, Music/SFX Room.
3. **Core Formulas & Tables**: Exact character stats, equipment usability flags, weapon ATK/DEF/range, spell range/AoE/MP/effects, spell learning tables on level-up, terrain movement cost & defense bonus matrices, EXP/level-up curves, enemy drops, shop buy/sell prices.
4. **Graphics & Animations**: HD override + original fallback (`hd_manifest.json`), sprite sheets & directional/acted frames, portrait backgrounds & blinking, battle backgrounds + foregrounds + frame-by-frame attack/magic animations with exact `(x, y, w, h)` offsets and original frame delays.
5. **Text, Fonts & Dialogues**: All system strings, dialogues, speaker portraits, control codes (`<CTRL_x>`), item descriptions, and OCR/encoding cleanup (zero garbled characters).
6. **Audio**: All original SFX (`.wav`) and BGM (`.mid`/WebAudio) wired to exact maps, menus, combat hits, spells, level-ups, and victory/defeat events.
7. **Controls, UX & Persistence**: Undo move (right-click/ESC), hover terrain info (coords, terrain name, move cost, defense %), camera pan/zoom, full `localStorage` save/load.
8. **Build & Deployment Readiness**: Zero broken asset URLs, valid JSON specs, zero JS syntax/runtime errors, `.nojekyll`/`.gitignore`/`README.md` ready for GitHub Pages.

---

## Autonomous Convergence Loop

Execute the following loop **automatically without pausing for user prompts** between rounds:

### Round N: Audit → Fix → Verify
1. **Audit & Diff Table**:
   - Inspect the original specs/binaries vs the current remake code.
   - Produce a numbered **Diff Table** with columns:
     `ID | Domain | Original Behavior | Current Remake | Severity (P0/P1/P2) | Action`
   - **P0**: Missing core screen/mechanic, wrong formula/table, broken asset/crash.
   - **P1**: Missing animation/audio/dialogue/UI polish present in the original.
   - **P2**: Minor visual/text/UX refinement.
2. **Fix All Open Gaps**:
   - Implement all P0 and P1 fixes (and P2 where straightforward) in clean, batched edits.
   - Never fake or stub data when the original spec or binary has the exact values — extract them first if missing.
3. **Verify**:
   - Start a temporary local HTTP server (bypassing system proxy for `127.0.0.1`) and verify every HTML/CSS/JS/JSON/asset endpoint returns `HTTP 200 OK` and non-empty payloads.
   - Validate all modified JSON files parse cleanly.
   - Check JS modules for syntax errors and missing imports/exports.
4. **Loop Condition**:
   - Re-check all 8 domains against the Diff Table.
   - If any P0 or P1 gap remains, **immediately start Round N+1**.
   - Stop ONLY when **0 P0/P1 gaps remain** (or if a gap is strictly blocked by external constraints such as API quota or missing source files, in which case document the exact blocker).

---

## Final Step: Sync & Report

1. If a GitHub target directory is configured (e.g. `C:\Projects\Github\Game\<GAME>`), sync the verified web files (`index.html`, `css/`, `js/`, `spec/`, `assets/`, `assets_hd/`, `tools/`, `README.md`, `.gitignore`, `.nojekyll`, `start_web.bat`) while excluding raw DOS executables and temp files.
2. Present a concise **Parity Report** summarizing:
   - Total rounds executed
   - Final Diff Table (all resolved items + any externally blocked items)
   - Verification results (HTTP 200 counts, JSON/JS checks)
   - Synced GitHub folder path and file/size summary.
