# 小小夢魔｜月光市集數學夜航

一個零依賴的 HTML5 數學教學原型，適合直接部署到 GitHub Pages、Netlify 或任何靜態網站主機。

## 本機預覽

直接開啟 `index.html` 即可；也可以在此資料夾啟動任一靜態伺服器。

## 遊戲內容

- 短版一題、完整版兩題四則運算多步驟文字題
- 選擇運算並輸入步驟結果，完成任務取得 KEY
- 記錄運算選擇、步驟答案、提示、錯誤與修正
- 結尾顯示學習歷程摘要，可下載 JSON 紀錄
- 月光市集低多邊形風格介面與平板響應式版面
- 響應式設計，支援桌面與手機
- 無外部圖片、框架或後端依賴

## 部署

將本資料夾內容推送到 GitHub Pages，或把資料夾拖到 Netlify Drop 即可。

## Godot Web 版本

`godot/` 已包含 Godot 4 專案原始碼。請以 Godot 4.x 開啟 `godot/project.godot`，加入 Web export preset 後輸出到 `web/`。目前環境沒有 Godot executable，因此尚未產生 Godot 的 `.wasm`／`.pck` 匯出檔；根目錄 HTML 版本仍可直接遊玩。

本原型不建立學生帳號或傳送資料；歷程只保存在當前頁面，需由玩家下載後交給教師。正式課堂使用前應先由教師確認資料處理方式。

設計與流程文件：

- `project-state.yaml`
- `project-brief.md`
- `game-design-tournament.md`
- `requirements.md`
- `decision-log.md`
- `change-log.md`
- `prototype-spec-moonlight-market.md`
- `visual-direction-moonlit-low-poly.md`
