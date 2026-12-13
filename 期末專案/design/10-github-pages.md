# 用 GitHub Pages 發布遊戲（老師操作，約 15 分鐘）

發布後會得到一個網址，例如 `https://你的帳號.github.io/iris-farm/`，任何平板或電腦用瀏覽器打開就能玩。免費。

> 這台電腦沒有安裝 git，所以下面用 **GitHub 網頁上傳**，不需要安裝任何程式。

## 步驟 0：產生發布資料夾（已經做好；之後改了遊戲再做一次）

在 PowerShell 執行：

```powershell
& "C:\game2b\期末專案\design\deploy\build_site.ps1"
```

會產生 `C:\game2b\期末專案\github-pages\`，裡面只有遊戲需要的檔案（約 2 MB）。後台程式、設計文件、Blender 檔都不會放進去。

**如果已經部署 Apps Script 後台**：先把收件網址填進 `design\prototype\js\config.js` 的 `endpoint`，再執行上面的指令。也可以發布後在 GitHub 網頁上直接改（見步驟 4）。

## 步驟 1：建立 GitHub 帳號與儲存庫

1. 到 github.com 登入（沒有帳號就先註冊；建議用學校或研究專用的 email）。
2. 右上角 **＋ → New repository**。
3. Repository name：例如 `iris-farm`。**不要用學校名稱或學生資訊**，這個名稱會出現在網址裡。
4. 選 **Public**。免費帳號的 GitHub Pages 需要公開儲存庫。
5. 其他選項都不要勾（不要勾 Add a README），按 **Create repository**。

## 步驟 2：上傳檔案

1. 在新儲存庫的頁面，點 **uploading an existing file**。
2. 打開檔案總管，進入 `C:\game2b\期末專案\github-pages\`，**全選裡面的所有檔案和資料夾**（`assets`、`css`、`js`、`.nojekyll`、`index.html` 等），拖進瀏覽器的上傳區。
   - 要拖的是資料夾「裡面的東西」，不是 `github-pages` 這個資料夾本身。
   - 請用 Chrome 或 Edge，才能連同資料夾一起拖曳。
3. 等清單出現全部檔案後，下方 Commit changes 按 **Commit changes**。
4. 上傳完成後，儲存庫首頁應該直接看到 `index.html`、`assets/`、`js/` 等。如果只看到一個 `github-pages` 資料夾，代表拖錯層了，請刪掉重來。

## 步驟 3：開啟 GitHub Pages

1. 儲存庫上方 **Settings → 左側 Pages**。
2. Build and deployment → Source 選 **Deploy from a branch**。
3. Branch 選 **main**、資料夾選 **/(root)**，按 **Save**。
4. 等 1–3 分鐘，重新整理這一頁，上方會出現網址：`https://你的帳號.github.io/iris-farm/`。
5. 打開網址，應該看到「你是誰？」的茶山地圖。可以用班級 `test`、座號 `1` 試玩一下。

## 步驟 4：之後要更新遊戲

- **只改設定**（例如填收件網址、開放後測）：在 GitHub 儲存庫點進 `js/config.js` → 右上角鉛筆圖示 → 修改 → **Commit changes**。
- **遊戲程式有更新**：
  1. 先執行步驟 0 的指令。
  2. 到儲存庫首頁 **Add file → Upload files**，把 `github-pages` 裡面的檔案再拖一次。同名檔案會被覆蓋。
  3. 按 Commit changes。
- 更新後約 1–3 分鐘生效。學生的平板若還是舊畫面，請重新整理（必要時清除瀏覽器快取）。
- 注意：如果你在 GitHub 網頁上改過 `config.js`，之後重新上傳時要確認本機的 `config.js` 也是同樣的設定，否則會被蓋回去。

## 上課前檢查

- [ ] 用學生要用的那款平板打開網址，玩到第一關的田地出現。
- [ ] 學校網路能連到 `github.io` 和 `cdn.jsdelivr.net`（3D 程式庫從這裡載入）。
- [ ] 有設定後台的話：試玩一輪，看試算表有沒有新的一列。
- [ ] 把網址做成 QR code 或短網址，方便學生輸入。

## 隱私與安全

- 儲存庫是**公開**的：任何人都看得到遊戲程式碼，包括 `config.js` 裡的收件網址。
  - 收件網址只能寫入，讀不到任何學生的作答。
  - 但有人可以用它送出假資料，或讀到某個班級座號的遊戲進度（不含作答內容）。
  - 正式研究若擔心這點，可以在每學期結束後重新部署一個新的收件網址。
- **不要**把學生資料、座號對照表、試算表匯出檔放進這個儲存庫。
- 教師儀表板不在這個儲存庫裡，它的網址仍然只有你知道，而且要用教師帳號登入。
- 遊戲網址本身公開沒有關係：學生只輸入班級和座號，不輸入姓名。

## 常見問題

| 狀況 | 處理 |
|---|---|
| 打開網址是 404 | 等 3 分鐘再試；確認 Settings → Pages 已選 main / (root)；確認 `index.html` 在儲存庫首頁，不在子資料夾裡 |
| 地圖出現了，但關卡顯示「無法載入 3D 茶山」 | 學校網路可能擋了 `cdn.jsdelivr.net`；請資訊組開放，或請 Claude 把 3D 程式庫改成放在儲存庫裡 |
| 改了 config.js 卻沒效果 | 等 1–3 分鐘，平板重新整理；仍不行就清除快取 |
| 想換網址名稱 | Settings → General → Repository name 改名，網址會跟著變 |
