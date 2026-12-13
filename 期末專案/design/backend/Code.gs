/**
 * IRIS智慧農法：學生作答收件 + 教師儀表板（Google Apps Script，綁定在試算表上）
 *
 * 部署兩次（見「部署說明.md」）：
 *   1. 收件網址：執行身分「我」，存取權「任何人」→ 遊戲把資料 POST 到這裡（只能寫，不能讀）
 *   2. 教師儀表板：執行身分「存取網頁應用程式的使用者」，存取權「只有我自己」或「任何擁有 Google 帳戶的使用者」
 *      → 只有「教師名單」裡的 email 看得到資料
 * 第一次使用：在編輯器選 setup 執行一次（會建立工作表並把你加入教師名單）。
 */

const SHEETS = {
  events:  ['received_at', 'session_id', 'class', 'seat', 'level', 't_ms', 'client_time', 'phase', 'event', 'detail'],
  summary: ['received_at', 'session_id', 'class', 'seat', 'level', 'started_at', 'duration_s', 'first_action_ms',
            'mark_tries', 'distractor_marks', 'pred_total', 'pred_G', 'final_M', 'final_G', 'wilted', 'commission',
            'reflect', 'reflect_correct', 'new_field_tries', 'converts', 'misconceptions',
            // 第二關起：題目版本、各關專屬的作答細節（JSON 文字）
            'variant', 'extra'],
  live:    ['session_id', 'class', 'seat', 'level', 'phase', 'last_event', 'last_time', 'M', 'done'],
  // 前測／後測：總分、六個題組（四種不變＋收入與利潤＋圖表與條件，各 4 題）、四項閱讀能力（各 6 題）
  // money、data 是 2026-12-12 加的題組，放在最後面，舊試算表執行 setup 會自動補上欄位
  tests:   ['received_at', 'session_id', 'class', 'seat', 'type', 'form', 'started_at', 'duration_s', 'answer_changes',
            'total', 'sum', 'diff', 'prod', 'quot', 'relation', 'object', 'condition', 'represent', 'answers', 'item_times', 'money', 'data'],
  survey:  ['received_at', 'session_id', 'class', 'seat', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'like', 'improve'],
  // 遊戲存檔（一位學生一列，換裝置時還原用；只含關卡進度，不含作答內容）
  progress: ['key', 'class', 'seat', 'updated_at', 'data'],
};
const MAX_EVENTS = 300, MAX_STR = 500, MAX_EXTRA = 20000;   // 試算表一格上限約 50000 字

// ---------- 第一次設定 ----------
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) { sh.appendRow(SHEETS[name]); sh.setFrozenRows(1); }
    // 舊版試算表：欄位變多時補上新的標題（只往後加，不動既有資料）
    else if (sh.getLastColumn() < SHEETS[name].length) sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
  });
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SHEET_ID', ss.getId());
  const me = Session.getEffectiveUser().getEmail();
  const list = getTeachers_();
  if (me && list.indexOf(me) < 0) list.push(me);
  props.setProperty('TEACHERS', list.join(','));
  Logger.log('完成。教師名單：' + list.join(', '));
}

/** 在編輯器執行：addTeacher('someone@gmail.com') 的寫法不方便，所以改成修改下面這行再執行 */
function addTeacher() {
  const email = 'teacher@example.com';   // ← 改成要加入的老師 email
  const list = getTeachers_();
  if (list.indexOf(email) < 0) list.push(email);
  PropertiesService.getScriptProperties().setProperty('TEACHERS', list.join(','));
  Logger.log('教師名單：' + list.join(', '));
}

function getTeachers_() {
  return (PropertiesService.getScriptProperties().getProperty('TEACHERS') || '')
    .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
}
function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

// ---------- 收件（學生端） ----------
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.v !== 1 || !body.batch || !body.session) return json_({ ok: false, error: 'bad payload' });
    // 同一批資料重送時只收一次（平板斷線重試）
    const cache = CacheService.getScriptCache();
    const key = 'b_' + String(body.batch).slice(0, 60);
    if (cache.get(key)) return json_({ ok: true, dup: true });

    const s = body.session, now = new Date();
    const sid = clean_(s.sessionId, 60), cls = clean_(s.classCode, 20), seat = clean_(s.seat, 12), lv = Number(s.level) || 0;
    // 讀取存檔（換裝置時）：只回傳關卡進度
    if (body.kind === 'progress_get') return json_({ ok: true, progress: getProgress_(cls, seat) });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const ss = ss_();
      if (body.kind === 'events' && Array.isArray(body.events)) {
        const rows = body.events.slice(0, MAX_EVENTS).map(ev => [now, sid, cls, seat, lv, Number(ev.t) || 0,
          clean_(ev.ts, 40), clean_(ev.phase, 30), clean_(ev.event, 40), clean_(ev.detail, MAX_STR)]);
        if (rows.length) {
          const sh = ss.getSheetByName('events');
          sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
          const last = body.events[Math.min(body.events.length, MAX_EVENTS) - 1];
          upsertLive_(ss, [sid, cls, seat, lv, clean_(last.phase, 30), clean_(last.event, 40), now,
            Number(s.M) || '', s.done ? 'Y' : '']);
        }
      } else if (body.kind === 'summary' && body.summary) {
        const m = body.summary;
        const row = SHEETS.summary.map(h => {
          if (h === 'received_at') return now;
          if (h === 'session_id') return sid;
          if (h === 'class') return cls;
          if (h === 'seat') return seat;
          if (h === 'level') return lv;
          const v = m[h];
          // extra（各關作答細節 JSON）比較長，給到 MAX_EXTRA；其他欄位最多 MAX_STR 字
          return typeof v === 'number' || typeof v === 'boolean' ? v : clean_(v, h === 'extra' ? MAX_EXTRA : MAX_STR);
        });
        ss.getSheetByName('summary').appendRow(row);
        upsertLive_(ss, [sid, cls, seat, lv, 'finished', 'summary', now, Number(m.final_M) || '', m.commission ? 'Y' : '']);
      } else if (body.kind === 'progress' && body.progress) {
        if (!cls || !seat) return json_({ ok: false, error: 'bad payload' });
        const key = cls + '|' + seat;
        let sh = ss.getSheetByName('progress');
        if (!sh) { sh = ss.insertSheet('progress'); sh.appendRow(SHEETS.progress); sh.setFrozenRows(1); }
        const row = [key, cls, seat, now, clean_(body.progress.data, 20000)];
        const hit = sh.getRange('A:A').createTextFinder(key).matchEntireCell(true).findNext();
        if (hit) sh.getRange(hit.getRow(), 1, 1, row.length).setValues([row]); else sh.appendRow(row);
      } else if ((body.kind === 'test' || body.kind === 'survey') && body[body.kind]) {
        const m = body[body.kind], name = body.kind === 'test' ? 'tests' : 'survey';
        const row = SHEETS[name].map(h => {
          if (h === 'received_at') return now;
          if (h === 'session_id') return sid;
          if (h === 'class') return cls;
          if (h === 'seat') return seat;
          const v = m[h];
          return typeof v === 'number' ? v : clean_(v, h === 'answers' || h === 'item_times' ? 1500 : MAX_STR);
        });
        let sh = ss.getSheetByName(name);
        if (!sh) { sh = ss.insertSheet(name); sh.appendRow(SHEETS[name]); sh.setFrozenRows(1); }   // 舊版試算表沒有這張表
        sh.appendRow(row);
        upsertLive_(ss, [sid, cls, seat, lv, 'finished', body.kind, now, '', '']);
      } else {
        return json_({ ok: false, error: 'unknown kind' });
      }
    } finally { lock.releaseLock(); }
    cache.put(key, '1', 21600);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err).slice(0, 200) });
  }
}

function getProgress_(cls, seat) {
  if (!cls || !seat) return '';
  const sh = ss_().getSheetByName('progress');
  if (!sh) return '';
  const hit = sh.getRange('A:A').createTextFinder(cls + '|' + seat).matchEntireCell(true).findNext();
  return hit ? String(sh.getRange(hit.getRow(), 5).getValue()) : '';
}

function upsertLive_(ss, row) {
  const sh = ss.getSheetByName('live');
  const hit = sh.getRange('A:A').createTextFinder(row[0]).matchEntireCell(true).findNext();
  if (hit) sh.getRange(hit.getRow(), 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

// 防止試算表公式注入、限制長度
function clean_(v, max) {
  let s = v === undefined || v === null ? '' : String(v);
  s = s.replace(/[\u0000-\u001f]/g, ' ').slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------- 教師儀表板 ----------
function doGet() {
  if (!isTeacher_()) {
    return HtmlService.createHtmlOutput(
      '<div style="font-family:sans-serif;padding:2em;line-height:1.8"><h2>沒有權限</h2>' +
      '<p>這個頁面只開放給教師名單中的 Google 帳號。</p><p>目前登入：' +
      (Session.getActiveUser().getEmail() || '（未登入或無法辨識）') + '</p></div>');
  }
  return HtmlService.createHtmlOutputFromFile('Dashboard').setTitle('IRIS智慧農法｜教師儀表板')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function isTeacher_() {
  const email = (Session.getActiveUser().getEmail() || '').toLowerCase();
  return !!email && getTeachers_().indexOf(email) >= 0;
}

/** 儀表板呼叫：回傳 summary、live（每個伺服器函式都再檢查一次教師身分） */
function getDashboardData(filter) {
  if (!isTeacher_()) throw new Error('沒有權限');
  filter = filter || {};
  const ss = ss_();
  const read = name => {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return [];
    const vals = sh.getRange(2, 1, sh.getLastRow() - 1, SHEETS[name].length).getValues();
    return vals.map(r => {
      const o = {};
      SHEETS[name].forEach((h, i) => { o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
      return o;
    });
  };
  const day = filter.date || '';   // yyyy-mm-dd（依台灣時間）
  const tz = Session.getScriptTimeZone() || 'Asia/Taipei';
  const sameDay = iso => !day || Utilities.formatDate(new Date(iso), tz, 'yyyy-MM-dd') === day;
  const pass = o => (!filter.classCode || String(o.class) === filter.classCode) &&
                    (!filter.level || Number(o.level) === Number(filter.level));
  const summary = read('summary').filter(o => pass(o) && sameDay(o.received_at));
  const live = read('live').filter(o => pass(o) && sameDay(o.last_time));
  const classes = Array.from(new Set(read('live').map(o => String(o.class)).filter(Boolean))).sort();
  // 前後測通常在不同天施測，所以只依班級篩選、不依日期
  const byCls = o => !filter.classCode || String(o.class) === filter.classCode;
  const tests = read('tests').filter(byCls), survey = read('survey').filter(byCls);
  return { summary, live, tests, survey, classes, user: Session.getActiveUser().getEmail(), now: new Date().toISOString() };
}
