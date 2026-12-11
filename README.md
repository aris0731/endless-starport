# 無盡星港（本機版）

即時 3D 艦隊遊戲：寫實軍事科幻船艦戰鬥、多艦編隊、炮塔追蹤、近防曳光、垂直發射追蹤飛彈、磁軌炮與 BOSS 戰，搭配掛機收益、夥伴招募、裝備、市集、公會與商店／通行證的平台商業模式模擬（無真實付款）。進度保存在本機，離線收益上限 12 小時。

## 玩法

- **手動操控（預設）**：WASD／方向鍵或左下虛擬搖桿移動旗艦——靠近敵艦火力加成、橫移閃避敵火；點擊敵艦集火鎖定（6 秒傷害 +30%）；空白鍵或「主炮齊射」按鈕齊射；Q／E／R 施放技能。開啟 **AUTO** 後艦隊自動移動、齊射與施放技能掛機。
- **三選一強化**：每擊破 5 艘敵艦或 BOSS，暫停戰鬥從三張強化卡選一項（火力、護盾、飛彈、暴擊、修復、資源、閃避、補給），可疊加並顯示於戰場左上。AUTO 時自動隨機選取不中斷掛機。
- **劇情抉擇**：6 章短劇情隨星域推進解鎖，對話呈現、二選一抉擇影響資源、永久艦隊增益與後續文本，進度存入本機存檔。

## 下載

每次推送到 `main` 或手動執行 GitHub Actions 後，最新建置會發布在 repo 的 **Releases → 「無盡星港 最新建置下載」**，包含：

- `EndlessStarport-1.0.0-win-x64.exe`：Windows 免安裝版，下載後直接執行。
- `EndlessStarport-unsigned.ipa`：iOS 未簽名安裝包，需側載（見下方）。

也可以在 **Actions** 頁面開啟最新一次成功建置，下載 artifacts 中的 `.exe` / `.ipa`。

## Windows .exe

- 免安裝（portable），雙擊即可在本機遊玩，存檔保存在本機使用者資料中。
- 本檔**未經程式碼簽名**，Windows SmartScreen 可能跳出「Windows 已保護您的電腦」提示：點「其他資訊」→「仍要執行」即可。若公司或學校電腦封鎖未簽名程式，請改用瀏覽器或聯絡管理員。

## iOS IPA（側載）

下載到的是 **unsigned（未簽名）IPA**，iPhone 無法直接點開安裝，必須用你自己的 Apple ID 重新簽名側載。常用方式：

### Sideloadly（Windows / macOS）

1. 電腦安裝 iTunes（Windows 需官方版或 Apple Devices）與 [Sideloadly](https://sideloadly.io/)。
2. iPhone 用傳輸線連接電腦並信任此電腦。
3. 開啟 Sideloadly，把 `EndlessStarport-unsigned.ipa` 拖入，輸入你的 Apple ID，按 Start。
4. 安裝後到 iPhone「設定 → 一般 → VPN 與裝置管理」信任你的開發者憑證。

### AltStore

1. 電腦安裝 AltServer，iPhone 安裝 AltStore（依 AltStore 官方步驟）。
2. 在 AltStore 的 My Apps 頁面用「+」選擇下載的 `.ipa` 安裝。

### 簽名限制（重要）

- 免費 Apple ID 簽名的 App 約 **7 天到期**，到期後需重新側載或用 Sideloadly / AltStore 續簽（存檔通常保留，但建議續簽前不要刪除 App）。
- 免費帳號同時側載的 App 數量有限（一般為 3 個）。
- 若有付費 Apple Developer 帳號，可改用 TestFlight 或 Ad Hoc 發布，效期較長；本專案的 CI 目前產出的是未簽名 IPA，不含任何憑證。

## 本機開發

需要 Node.js 22 以上。

```bash
npm ci            # 安裝依賴
npm run build     # 建置 web bundle 到 www/
npm start         # 以 Electron 在本機啟動遊戲
npm run check     # 語法檢查
```

Windows 打包（在 Windows 上執行）：

```bash
npm run dist:win  # 產出 release/EndlessStarport-1.0.0-win-x64.exe
```

iOS 打包（需要 macOS + Xcode；CI 已自動處理）：

```bash
npm run build
npx cap add ios --packagemanager SPM   # 只需第一次，產生 ios/ 工程
npx cap sync ios
```

之後用 Xcode 開啟 `ios/App/App.xcodeproj` 即可簽名執行；CI 則以無簽名方式建置並打包 unsigned IPA。

## 專案結構

- `src/`：遊戲原始碼（`game.js` 系統與介面、`scene3d.js` Three.js 3D 戰場、`index.html`、`style.css`）
- `scripts/build.mjs`：以 esbuild 把原始碼建置到 `www/`（不進版控）
- `electron/`：Windows / 桌面版 Electron 主程序
- `capacitor.config.json`：iOS（Capacitor）設定，web 目錄為 `www/`
- `.github/workflows/build.yml`：推送 `main` 或手動觸發時，在 Windows 建置 `.exe`、在 macOS 建置 unsigned `.ipa`，並發布到固定 Release 供下載
