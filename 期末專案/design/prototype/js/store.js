// IRIS智慧農法：關卡清單、玩家資料與進度（不需要 3D）
// 進度依「班級＋座號」分開存（同一台平板多人共用不會混在一起），並備份到後台試算表，換裝置可以還原。
import { CONFIG } from './config.js';
export { CONFIG };

export const LEVELS = [
  { id: 1, title: '十格梯田', math: '和不變', page: 'level1.html', ready: true },
  { id: 2, title: '新田雨後觀察', math: '差不變', page: 'level2.html', ready: true },
  { id: 3, title: '高溫製茶坊', math: '百分率與成本', page: 'level3.html', ready: true },
  { id: 4, title: '茶葉分裝', math: '商不變', page: 'level4.html', ready: true },
  { id: 5, title: '透明茶盒', math: '積不變', page: 'level5.html', ready: true },
  { id: 6, title: '廟口市集', math: '收入、成本與借款', page: 'level6.html', ready: true },
  { id: 7, title: '十年帳本', math: '讀圖表、檢查說法', page: 'level7.html', ready: true },
  { id: 8, title: '東方美人茶', math: '多條件建模', page: 'level8.html', ready: true },
];
export const START = { money: 1850, credit: 3 };

const qs = () => new URLSearchParams(location.search);
// 收件網址：config.js；開發測試時可用 ?endpoint=（只限本機網址）
export function endpoint() {
  const dev = qs().get('endpoint');
  return dev && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(dev) ? dev : CONFIG.endpoint;
}

// ---------------- 玩家 ----------------
export const Profile = {
  get() { try { return JSON.parse(localStorage.getItem('iris_profile')) || { cls: '', seat: '' }; } catch { return { cls: '', seat: '' }; } },
  set(p) { localStorage.setItem('iris_profile', JSON.stringify({ cls: String(p.cls || '').trim(), seat: String(p.seat || '').trim() })); },
  clear() { localStorage.removeItem('iris_profile'); },
  key(p = Profile.get()) { return p.cls && p.seat ? `iris_progress:${p.cls}:${p.seat}` : 'iris_progress:guest'; },
};

// ---------------- 進度 ----------------
// 資料：{ v:2, levels:{ [id]:{ best:{commission, delta, creditDelta, at}, tries } }, tests:{ pre, post, survey }, updatedAt }
// 資金＝起始資金＋每關「最好一次」的收支；重玩只有更好時才會取代，所以重玩不會一直累積資金。
const empty = () => ({ v: 2, levels: {}, tests: {}, updatedAt: '' });
const better = (a, b) => !b || (a.commission && !b.commission) || (a.commission === b.commission && a.delta > b.delta);

export const Progress = {
  get() {
    try { const p = JSON.parse(localStorage.getItem(Profile.key())); if (p && p.v === 2) return p; } catch { /* 壞資料就重來 */ }
    return empty();
  },
  put(p) { p.updatedAt = new Date().toISOString(); localStorage.setItem(Profile.key(), JSON.stringify(p)); },
  clear() { localStorage.removeItem(Profile.key()); },
  // 帳本：不含 exclude 這一關（進關卡時用，避免把這一關的舊成績重算一次）
  wallet(exclude = 0) {
    const lv = Progress.get().levels;
    let money = START.money, credit = START.credit;
    for (const [id, r] of Object.entries(lv)) if (+id !== exclude && r.best) { money += r.best.delta; credit += r.best.creditDelta; }
    return { money, credit: Math.max(0, Math.min(5, credit)) };
  },
  // 回傳 { replaced, practice }：practice＝這次沒有比之前好，只當練習
  complete(level, res) {
    const p = Progress.get(), r = p.levels[level] || { tries: 0 };
    const rec = { commission: !!res.commission, delta: Math.round(res.delta), creditDelta: res.creditDelta, at: new Date().toISOString() };
    const hadBest = !!r.best, replaced = better(rec, r.best);
    r.tries = (r.tries || 0) + 1;
    if (replaced) r.best = rec;
    p.levels[level] = r; Progress.put(p);
    return { replaced, practice: hadBest && !replaced };
  },
  level(id) { return Progress.get().levels[id] || null; },
  // 過關：完成委託，或已經挑戰 unlockAfterTries 次（不讓學生卡死）
  passed(id) { const r = Progress.level(id); return !!r && (!!(r.best && r.best.commission) || r.tries >= CONFIG.unlockAfterTries); },
  unlocked(id) {
    if (CONFIG.unlockAll || qs().has('unlock')) return true;
    if (id === 1) return !CONFIG.requirePretest || !!Progress.test('pre');
    return Progress.passed(id - 1);
  },
  test(type) { return Progress.get().tests[type] || null; },
  saveTest(type, data) { const p = Progress.get(); p.tests[type] = { ...data, at: new Date().toISOString() }; Progress.put(p); },
  postOpen() { return CONFIG.postTestOpen || CONFIG.unlockAll || qs().has('unlock') || Progress.passed(8); },

  // ---------- 雲端備份與還原 ----------
  // 把目前進度送到後台（用遊戲已開始的 Telemetry，斷線時會排隊補送）
  backup(TL) { TL.send('progress', { data: JSON.stringify(Progress.get()) }); },
  // 換裝置時：用班級＋座號向後台要進度，和這台裝置上的合併（每關取較好的成績）
  async restore() {
    const me = Profile.get(), ep = endpoint();
    if (!ep || !me.cls || !me.seat) return 'local';
    if (!navigator.onLine) return 'offline';
    try {
      const body = { v: 1, batch: 'get-' + Date.now().toString(36) + Math.random().toString(36).slice(2), kind: 'progress_get', session: { classCode: me.cls, seat: me.seat } };
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!j.ok) return 'error';
      if (!j.progress) return 'none';
      const cloud = JSON.parse(j.progress);
      if (!cloud || cloud.v !== 2) return 'none';
      Progress.put(merge(Progress.get(), cloud));
      return 'restored';
    } catch { return 'error'; }
  },
};
function merge(a, b) {
  const out = empty();
  for (const id of new Set([...Object.keys(a.levels), ...Object.keys(b.levels)])) {
    const x = a.levels[id] || { tries: 0 }, y = b.levels[id] || { tries: 0 };
    out.levels[id] = { tries: Math.max(x.tries || 0, y.tries || 0), best: y.best && better(y.best, x.best) ? y.best : (x.best || null) };
  }
  for (const t of new Set([...Object.keys(a.tests), ...Object.keys(b.tests)])) {
    const x = a.tests[t], y = b.tests[t];
    out.tests[t] = !x ? y : !y ? x : (new Date(y.at) > new Date(x.at) ? y : x);
  }
  return out;
}

// 舊版（只存一份、不分學生）的進度：第一次載入時搬到目前這位學生名下
(() => {
  const old = localStorage.getItem('iris_progress'); if (!old) return;
  try {
    const o = JSON.parse(old), p = Progress.get();
    for (const [id, d] of Object.entries(o.done || {})) if (!p.levels[id]) p.levels[id] = { tries: 1, best: { commission: !!d.commission, delta: 0, creditDelta: d.commission ? 1 : 0, at: d.at } };
    for (const [t, d] of Object.entries(o.tests || {})) if (!p.tests[t]) p.tests[t] = d;
    Progress.put(p);
  } catch { /* 忽略 */ }
  localStorage.removeItem('iris_progress');
})();

// 這位學生這次要寫哪一卷
export function formFor(type, seat) {
  const f = CONFIG.testForms[type];
  if (!CONFIG.counterbalance || !(+seat % 2 === 0 && +seat > 0)) return f;
  return f === 'A' ? 'B' : 'A';
}
