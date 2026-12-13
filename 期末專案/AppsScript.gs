/** 茶園守護隊成績接收器
 * 部署成「網頁應用程式」後，把網址填入 index.html 的 APPS_SCRIPT_URL。
 * 第一次收到資料時會建立欄位標題，之後依標題名稱追加資料列。
 */
const SHEET_NAME = "遊戲成績";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonReply({ ok: false, message: "沒有收到資料" });
    }
    const record = JSON.parse(e.postData.contents);
    if (!record || typeof record !== "object" || !record.student_seat) {
      return jsonReply({ ok: false, message: "資料格式錯誤或缺少座號" });
    }

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);
    if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

    const keys = Object.keys(record);
    let headers = sheet.getLastColumn() > 0
      ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].filter(String)
      : [];
    const newHeaders = keys.filter(key => !headers.includes(key));
    if (headers.length === 0) {
      headers = keys;
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#E5E6F5");
    } else if (newHeaders.length) {
      const start = headers.length + 1;
      sheet.getRange(1, start, 1, newHeaders.length).setValues([newHeaders]);
      headers = headers.concat(newHeaders);
    }

    const row = headers.map(key => record[key] === undefined ? "" : record[key]);
    sheet.appendRow(row);
    return jsonReply({ ok: true, message: "資料已儲存" });
  } catch (error) {
    return jsonReply({ ok: false, message: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function jsonReply(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
