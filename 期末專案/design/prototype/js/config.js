// IRIS智慧農法：遊戲設定（老師可以改這個檔案）
export const CONFIG = {
  // 部署 Apps Script「收件網址」後，把網址貼在引號裡（以 /exec 結尾）。
  // 留空＝不上傳，紀錄只存在這台裝置，結尾可下載 CSV。
  endpoint: '',
  // 有設定收件網址時，是否一定要填班級與座號才能開始
  requireSeat: true,
  // 題目數據：'random'＝每次進關（含重玩）都重新產生數字、輪替語句版本，而且不會和上一次一樣；
  //           'fixed'＝每次都是第一版的固定數字（研究需要所有學生同一題時用）。
  // 每次用到的版本、亂數種子與數字都會記在紀錄的 variant 欄；網址加 ?seed=種子 可以重現同一題。
  variantMode: 'random',
  // 前測／後測
  requirePretest: true,     // true＝要先做完前測才能玩第一關
  postTestOpen: false,      // false＝第八關完成後才開放後測；true＝現在就開放（老師決定施測時間）
  testForms: { pre: 'A', post: 'B' },   // 前測用 A 卷、後測用 B 卷
  counterbalance: false,    // true＝座號雙數的學生前測用 B 卷、後測用 A 卷（研究用的對抗平衡）
  // 解鎖下一關：完成委託就解鎖；沒完成的話，挑戰滿這個次數也會解鎖（避免學生卡關）
  unlockAfterTries: 2,
  // true＝所有關卡一開始就能玩（老師備課、展示用）；false＝要依序過關
  unlockAll: false,
};
