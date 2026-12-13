// IRIS智慧農法：前測／後測頁（test.html?type=pre 或 post）
// 測驗中不顯示對錯與分數；作答存在裝置上（重新整理不會遺失），交卷後上傳。
import { CONFIG, Profile, Progress, formFor, endpoint } from './store.js';
import { Telemetry } from './telemetry.js';
import { FORMS, flatten, score, SURVEY, LIKERT, OPEN } from './tests.js';
const N_ITEMS = flatten('A').length;   // A、B 卷題數相同

const qs = new URLSearchParams(location.search);
const TYPE = qs.get('type') === 'post' ? 'post' : 'pre';
const NAME = TYPE === 'pre' ? '前測' : '後測';
const KEY = 'iris_test_' + TYPE;
const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const back = () => { const q = new URLSearchParams(location.search); q.delete('type'); q.delete('retake'); const t = q.toString().replace(/=(&|$)/g, '$1'); return 'index.html' + (t ? '?' + t : ''); };

const TL = new Telemetry(endpoint());
let toastT;
const toast = (t, c = '#d9534f') => { const e = document.getElementById('toast'); e.textContent = t; e.style.color = c; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => e.style.opacity = 0, 1600); };

let S = (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
let items = [], shownAt = 0;

// 確認身分後才檢查：後測是否開放、是否已經寫過（進度依班級＋座號分開存）
function blocked() {
  const msg = (h, p) => { app.innerHTML = `<div class="card tile"><h2>${h}</h2><p>${p}</p><div class="nav"><a class="btn" href="${back()}">回到地圖</a></div></div>`; return true; };
  if (TYPE === 'post' && !Progress.postOpen()) return msg('後測還沒開放', '完成八個關卡後，或老師開放後，才能做後測。');
  const done = Progress.test(TYPE);
  if (done && !qs.has('retake')) return msg(`你已經完成${NAME}了`, `謝謝你！完成時間：${esc(new Date(done.at).toLocaleString())}`);
  return false;
}

function start() {
  const p = Profile.get();
  app.innerHTML = `<header class="tile"><h1 class="serif">IRIS智慧農法｜${NAME}</h1></header>
    <div class="card tile">
      <h2>開始之前</h2>
      <p>這不是考試，不會算成績。老師想知道你${TYPE === 'pre' ? '玩遊戲之前' : '玩完遊戲之後'}的想法。</p>
      <ul style="padding-left:1.2em">
        <li>一共 ${N_ITEMS} 題，都和「社區用水」有關。每題選一個答案。</li>
        <li>左邊是情境，請先讀完再回答。可以按「上一題」回去修改。</li>
        <li>做完會先讓你檢查，再交卷。大約 25 到 30 分鐘。</li>
      </ul>
      <div class="nav" style="align-items:center">
        <span style="display:flex;gap:.8em;flex-wrap:wrap"><label>班級 <input type="text" id="cls" maxlength="20" placeholder="例 601" value="${esc(p.cls || '')}"></label>
        <label>座號 <input type="text" id="sid" maxlength="12" inputmode="numeric" placeholder="例 12" value="${esc(p.seat || '')}"></label></span>
        <button class="btn" id="go">${S && S.answers && Object.keys(S.answers).length ? '繼續作答' : '開始'}</button>
      </div>
    </div>`;
  document.getElementById('go').onclick = async () => {
    const cls = document.getElementById('cls').value.trim(), seat = document.getElementById('sid').value.trim();
    if (CONFIG.requireSeat && (!cls || !seat)) { toast('請填班級和座號'); return; }
    Profile.set({ cls, seat }); localStorage.setItem('iris_class', cls);
    if (!Object.keys(Progress.get().tests).length) { document.getElementById('go').textContent = '讀取存檔…'; await Progress.restore(); }
    if (blocked()) return;
    const form = formFor(TYPE, seat);
    if (!S || S.form !== form || S.seat !== seat || S.cls !== cls) S = { form, seat, cls, answers: {}, times: {}, idx: 0, startedAt: new Date().toISOString(), changes: 0 };
    save();
    TL.start({ classCode: cls, seat, level: TYPE === 'pre' ? 0 : 9 });
    TL.push(ev('test_start', { type: TYPE, form }));
    items = flatten(S.form);
    show(S.idx);
  };
}

const T0 = performance.now();
const ev = (event, detail = '', phase = 'test') => ({ t: Math.round(performance.now() - T0), ts: new Date().toISOString(), phase, event, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });

// 情境文字；有表格的情境，表格放在第一句後面
function passageHTML(p) {
  const ps = p.text.map(t => `<p>${esc(t)}</p>`);
  if (p.table) ps.splice(1, 0, `<table class="ptable"><tr>${p.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${p.table.rows.map(r => `<tr>${r.map((v, j) => j ? `<td>${esc(v)}</td>` : `<th>${esc(v)}</th>`).join('')}</tr>`).join('')}</table>`);
  return ps.join('');
}

function show(i) {
  S.idx = i; save();
  const it = items[i], n = items.length, answered = Object.keys(S.answers).length;
  shownAt = performance.now();
  app.innerHTML = `<header class="tile"><h1 class="serif">${NAME} <span>第 ${i + 1} / ${n} 題　已作答 ${answered} 題</span></h1><div class="bar2"><i style="width:${answered / n * 100}%"></i></div></header>
    <div class="main">
      <div class="card tile passage"><h2>情境 ${'一二三四五六'[+it.passage.id[1] - 1]}</h2>${passageHTML(it.passage)}</div>
      <div class="card tile">
        <div class="q">${i + 1}. ${esc(it.q)}</div>
        ${it.choices.map((c, j) => `<button class="choice ${S.answers[it.id] === c.k ? 'on' : ''}" data-k="${c.k}"><b>${'ABCD'[j]}</b>${esc(c.t)}</button>`).join('')}
        <div class="nav"><button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>← 上一題</button>
        ${i < n - 1 ? '<button class="btn" id="next">下一題 →</button>' : '<button class="btn" id="review">檢查並交卷</button>'}</div>
      </div>
    </div>`;
  app.querySelectorAll('.choice').forEach(b => b.onclick = () => {
    const prevK = S.answers[it.id];
    S.answers[it.id] = b.dataset.k;
    S.times[it.id] = (S.times[it.id] || 0) + Math.round(performance.now() - shownAt); shownAt = performance.now();
    if (prevK && prevK !== b.dataset.k) S.changes++;
    save();
    TL.push(ev('answer', { item: it.id, k: b.dataset.k, changed: !!prevK && prevK !== b.dataset.k }));
    app.querySelectorAll('.choice').forEach(x => x.classList.toggle('on', x === b));
    const a = Object.keys(S.answers).length;
    app.querySelector('header span').textContent = `第 ${i + 1} / ${n} 題　已作答 ${a} 題`;
    app.querySelector('.bar2 i').style.width = a / n * 100 + '%';
  });
  const leave = () => { S.times[it.id] = (S.times[it.id] || 0) + Math.round(performance.now() - shownAt); shownAt = performance.now(); };
  document.getElementById('prev').onclick = () => { leave(); show(i - 1); };
  const nx = document.getElementById('next'); if (nx) nx.onclick = () => { leave(); show(i + 1); };
  const rv = document.getElementById('review'); if (rv) rv.onclick = () => { leave(); review(); };
  window.scrollTo(0, 0);
}

function review() {
  const miss = items.filter(it => !S.answers[it.id]).length;
  app.innerHTML = `<header class="tile"><h1 class="serif">${NAME}｜交卷前檢查</h1></header>
    <div class="card tile">
      <p>點題號可以回去看或修改。藍色＝已作答。</p>
      <div class="grid">${items.map((it, j) => `<button class="${S.answers[it.id] ? 'done' : ''}" data-i="${j}">${j + 1}</button>`).join('')}</div>
      ${miss ? `<p class="warn">還有 ${miss} 題沒有作答。</p>` : `<p class="ok">${items.length} 題都作答了。</p>`}
      <div class="nav"><button class="btn ghost" id="back">回到第 ${S.idx + 1} 題</button><button class="btn" id="submit" ${miss ? 'disabled' : ''}>確定交卷</button></div>
    </div>`;
  app.querySelectorAll('.grid button').forEach(b => b.onclick = () => show(+b.dataset.i));
  document.getElementById('back').onclick = () => show(S.idx);
  document.getElementById('submit').onclick = submit;
}

function submit() {
  const sc = score(S.form, S.answers);
  const dur = Math.round((Date.now() - new Date(S.startedAt).getTime()) / 1000);
  TL.push(ev('test_submit', { total: sc.total }));
  TL.send('test', { type: TYPE, form: S.form, started_at: S.startedAt, duration_s: dur, answer_changes: S.changes, ...sc,
    answers: JSON.stringify(S.answers), item_times: JSON.stringify(S.times) });
  Progress.saveTest(TYPE, { form: S.form, total: sc.total });
  Progress.backup(TL);
  localStorage.removeItem(KEY);
  if (TYPE === 'post') survey(); else finish();
}

function survey() {
  app.innerHTML = `<header class="tile"><h1 class="serif">最後幾個問題：你覺得這個遊戲怎麼樣？</h1></header>
    <div class="card tile">
      <p>照你真實的感覺選，沒有對錯。</p>
      <table class="lk"><tr><th></th>${LIKERT.map(l => `<th>${l}</th>`).join('')}</tr>
      ${SURVEY.map(s => `<tr><td>${esc(s.t)}</td>${LIKERT.map((l, j) => `<td><input type="radio" name="${s.id}" value="${j + 1}" aria-label="${esc(s.t)} ${l}"></td>`).join('')}</tr>`).join('')}</table>
      ${OPEN.map(o => `<label><b>${esc(o.t)}</b>（可以不寫）<textarea id="${o.id}" maxlength="300"></textarea></label>`).join('')}
      <div class="nav"><span></span><button class="btn" id="send">送出</button></div>
    </div>`;
  document.getElementById('send').onclick = () => {
    const r = {};
    for (const s of SURVEY) { const v = app.querySelector(`input[name="${s.id}"]:checked`); if (!v) { toast('每一題都要選一個喔'); return; } r[s.id] = +v.value; }
    for (const o of OPEN) r[o.id] = document.getElementById(o.id).value.trim().slice(0, 300);
    TL.send('survey', r);
    Progress.saveTest('survey', { sent: true });
    Progress.backup(TL);
    finish();
  };
}

function finish() {
  app.innerHTML = `<div class="card tile"><h2 class="serif" style="font-size:1.6em">完成了，謝謝你！</h2>
    <p>${TYPE === 'pre' ? '現在可以開始第一關「十格梯田」了。' : '你完成了 IRIS智慧農法的所有挑戰。'}</p>
    <p id="st" style="color:#3d5266"></p>
    <div class="nav"><span></span><a class="btn" href="${back()}">回到地圖</a></div></div>`;
  const st = document.getElementById('st');
  TL.onStatus = (s, n) => { st.textContent = { local: '作答已存在這台裝置。', synced: '作答已上傳給老師。', pending: '正在上傳…', retry: `網路不穩，稍後自動重傳（${n}）。請先不要關掉這個頁面。`, offline: `目前離線，已暫存（${n}），連上網路後會自動上傳。` }[s]; };
  TL.flush(true);
}

start();
