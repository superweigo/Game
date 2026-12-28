# 經典重製遊戲館（Classic Remake Collection）

收錄經典 DOS / PC 時代名作的 HTML5 網頁重製版，支援**自動偵測新遊戲資料夾並生成選單**，可直接部署至 **GitHub Pages** 透過瀏覽器即開即玩。

## 收錄遊戲

| 遊戲名稱 | 資料夾 | 類型 | 說明 |
| --- | --- | --- | --- |
| **《魔島大富翁》HD 網頁版** | [`EMONEY/`](./EMONEY/) | 奇幻大富翁 / 策略棋盤 | Godot HTML5 / PWA 輸出，支援電腦與手機橫屏遊玩 |
| **《三國志英傑傳 REKO3》** | [`REKO3/`](./REKO3/) | 三國戰棋 RPG | 原生 16:10 高清像素重製，支援營帳、戰役與本地存檔 |
| **《光明戰史 DFORCE》** | [`DFORCE/`](./DFORCE/) | 經典戰棋 RPG | 純前端 HD 重製版，含原版注音創角與 27 首 MIDI 樂曲 |

## 新增遊戲方式（免改主頁！）

本專案採用「**動態主頁 (`index.html`) + 自動掃描 (`generate_menu.py`) + GitHub Actions**」架構：

1. **直接把新遊戲資料夾放進本目錄**（資料夾內只要有 `index.html` 即可）。
2. **本機測試**：雙擊 `start_local_arcade.bat`，伺服器會在啟動與每次重新整理主頁時自動掃描資料夾並更新 `games.json`。
3. **推送到 GitHub**：直接推上去後，`.github/workflows/auto-menu.yml` 會自動執行 `generate_menu.py` 並更新 `games.json`，完全不需要手動修改 `index.html`！

### 選填：自訂卡片資訊 (`game.json`)
如果沒有放 `game.json`，系統會自動從該遊戲的 `index.html` `<title>`、`README.md` 與常見封面圖檔擷取資訊。若想微調卡片標題、簡介、標籤或封面，只需在該遊戲資料夾內放一個 `game.json` 即可（可參考 `EMONEY/game.json`、`DFORCE/game.json`）。
