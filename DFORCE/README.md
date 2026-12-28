# 《光明戰史》（Dragon Force / DFORCE）Web HD 重製版

1995 年台灣經典 DOS 戰棋 RPG《光明戰史》（精訊資訊）的 **純前端 HTML5 Canvas + Web Audio API 重製版**。所有關卡、地圖、角色、裝備、法術、地形規則、對話、音效與音樂均由原版 `DFORCE` 檔案逆向解析為結構化 JSON 規格驅動，並支援 **風格 C（現代奇幻手繪厚塗插畫）HD 圖資無縫覆寫**。

## 特色與原版對齊項目
- **完整資料驅動**：
  - 91 名角色（`CHARACTE.TAB`）、51 個戰場關卡（`CHR_TYPE.TAB`）、31 張 `36×36` 戰場地圖與地形表（`TMAP.BLK` + `MAP_TYPE.TAB`）
  - 71 件武器／道具表、18 種法術 × 40 個等級表、12 組法術習得等級表、5×10 地形移動與防禦加成矩陣、180×10 動畫影格延遲表（反組譯自 `DFORCE.ORI` F-PC Forth 執行檔）
  - 749 筆系統字串（`SYS.TAB`）、1,290 筆劇情與商店道具說明（`TALK.BLK`）、43 組原版注音選字表（`NAME.TAB`）
- **原版戰鬥演出與系統**：
  - 創角流程：男女勇者選擇 + 原版注音選字命名
  - 大地圖（`BIGMAP.TAB` 44 個據點）、城鎮武器道具店（含原版店主介紹與買賣價）、旅店休息、部隊整編與 `equip_flags` 裝備相容檢核、出征人數配置
  - 戰場真實動畫：`BMAP` 戰鬥背景 + `FG` 前景 + `ACK1/2` 攻擊動畫影格 + `MAGIC1/2` 魔法特效影格
  - 支援取消移動（右鍵／ESC）、敵人掉落物、升級自動習得法術、異常狀態與 `localStorage` 存檔
- **零依賴原版音訊**：
  - 108 筆原版 `VOC.BLK` 轉標準 `.wav` 音效
  - 27 首原版 `GM.LZS`（Miles XMIDI）轉標準 `.mid` 並由內建 Web Audio 多聲部合成器直接播放（附完整音樂欣賞室）

## 遊玩方式

### 1. GitHub Pages 線上遊玩
直接將本資料夾上傳至 GitHub，於 Repo **Settings → Pages → Source** 選擇 `main` 分支的 `/ (root)`，即可透過 `https://<your-username>.github.io/<repo-name>/` 立即遊玩。

### 2. 本機遊玩（免安裝 Node.js）
雙擊 `start_web.bat`，或於本資料夾執行：
```bash
python -m http.server 8080
```
用瀏覽器開啟 `http://localhost:8080`。

## 目錄結構
- `index.html`, `css/`, `js/` — Web 戰棋引擎與 UI
- `spec/` — 由原版 69 個檔案解析而成的 16 份完整 JSON 規格檔
- `assets/` — 轉出的透明背景 RGBA PNG、108 筆 WAV 音效、27 首標準 MIDI
- `assets_hd/` — 風格 C HD 重繪圖資與 `hd_manifest.json`（引擎會優先載入此目錄）
- `tools/` — Python 規格解析、素材匯出與風格 C 批次重繪工具
