# 經典重製遊戲館（Classic Remake Collection）

收錄兩款經典 DOS / PC 時代名作的 HTML5 網頁重製版，可直接部署至 **GitHub Pages** 透過瀏覽器即開即玩。

## 收錄遊戲

| 遊戲名稱 | 資料夾 | 類型 | 說明 |
| --- | --- | --- | --- |
| **《魔島大富翁》HD 網頁版** | [`EMONEY/`](./EMONEY/) | 奇幻大富翁 / 策略棋盤 | Godot HTML5 / PWA 輸出，支援電腦與手機橫屏遊玩 |
| **《三國志英傑傳 REKO3》** | [`REKO3/`](./REKO3/) | 三國戰棋 RPG | 原生 16:10 高清像素重製，支援營帳、戰役與本地存檔 |

## 目錄結構

```text
.
├── index.html          # 經典重製遊戲館選單主頁
├── .nojekyll           # 關閉 GitHub Pages Jekyll 處理以確保靜態資源完整載入
├── EMONEY/             # 《魔島大富翁》HD 網頁版
└── REKO3/              # 《三國志英傑傳 REKO3》高清像素重製
```

## 部署到 GitHub Pages 步驟

1. 在 GitHub 建立一個新的 Repository（例如 `remake-games`）。
2. 將此資料夾內的所有檔案（包含 `index.html`、`.nojekyll`、`EMONEY/`、`REKO3/`）上傳至該 Repository 的 `main` 分支。
3. 前往 Repository 的 **Settings → Pages**。
4. 在 **Build and deployment → Source** 選擇 **Deploy from a branch**，分支選 `main`、資料夾選 `/ (root)` 後按 **Save**。
5. 等待約 1–2 分鐘，即可透過 `https://<你的帳號>.github.io/<Repository名稱>/` 開啟遊戲選單主頁！
