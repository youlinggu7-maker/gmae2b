// 第七關｜十年帳本：回顧與驗證
// 數學與閱讀：讀圖表的標題、單位、年份；自己決定要看哪些指標；用資料檢查別人說的話（收入≠利潤、庫存≠售出、乾旱與採收量）。
// 閱讀鷹架（design/07-scaffold-fading.md 第 7 列）：對象、條件、選指標都自己做；IRIS 只在按「求助」時提示。
// 帳本數字都是遊戲模擬資料，每次重新產生。
import { THREE, createGame, makeVariant } from './core.js';
import { installScaffold } from './scaffold.js';

// ---------------- 十年帳本產生器 ----------------
// 三句「說法」各自隨機是對或錯（至少一對一錯），帳本數字照著產生：
//  c1 收入最多的那年，賺的錢（利潤）也最多？　錯的版本：那年買了大設備，支出很高。
//  c2 最後三年庫存越來越多，代表茶賣得越來越好？　看售出量：對＝售出也一年比一年多；錯＝售出一年比一年少。
//  c3 乾旱的年份，採收量都比前一年少？　錯的版本：有一個乾旱年反而比前一年多。
const YEARS = 10;
function genL7(R) {
  // 先決定三句說法的對錯（至少一對一錯），再用同一組對錯重試產生帳本，對錯的比例才會平均
  const combos = ['100', '010', '001', '110', '101', '011'];
  const truth = R.pick(combos).split('').map(c => c === '1');
  for (let k = 0; k < 60; k++) { const n = genBook(R, truth); if (n) return n; }
  return null;
}
function genBook(R, truth) {
  // 乾旱年：2～3 個，第 2～9 年，不相鄰
  const nd = R.int(2, 3), dr = [];
  for (let k = 0; k < 50 && dr.length < nd; k++) { const y = R.int(2, 9); if (!dr.some(d => Math.abs(d - y) <= 1)) dr.push(y); }
  if (dr.length < nd) return null;
  dr.sort((a, b) => a - b);
  const exc = truth[2] ? 0 : R.pick(dr);   // 反例：這個乾旱年採收量反而比前一年多
  const yld = [], water = [];
  for (let y = 1; y <= YEARS; y++) {
    const prev = yld[y - 2] ?? R.int(100, 125);
    let v = y === 1 ? prev : dr.includes(y) ? (y === exc ? prev + R.int(4, 12) : prev - R.int(15, 35)) : prev + R.int(-6, 14);
    if (!dr.includes(y) && y > 1 && dr.includes(y - 1)) v = Math.max(v, prev + R.int(10, 25));   // 乾旱後回升
    v = Math.max(70, Math.min(175, v));
    if (dr.includes(y) && y !== exc && v >= prev) return null;
    if (y === exc && v <= prev) return null;
    yld.push(v); water.push(dr.includes(y) ? R.int(8, 28) : R.int(55, 92));
  }
  // 售出量與庫存：前 7 年庫存上下變動；最後 3 年庫存一直增加
  const sold = [], stock = []; let s = R.int(10, 25);
  for (let y = 1; y <= 7; y++) { const d = R.int(-12, 10); const v = Math.min(yld[y - 1], Math.max(40, yld[y - 1] - d)); s += yld[y - 1] - v; if (s < 5) return null; sold.push(v); stock.push(s); }
  const up = truth[1];
  let lo = -Infinity, hi = Infinity;
  for (let y = 8; y <= 10; y++) {
    const a = yld[y - 1] - 18, b = yld[y - 1] - 6;
    const min = up ? Math.max(a, lo + 1) : Math.max(40, Math.min(a, hi - 12)), max = up ? b : Math.min(b, hi - 2);
    if (min > max) return null;
    const v = R.int(min, max); sold.push(v); s += yld[y - 1] - v; stock.push(s); lo = v; hi = v;
  }
  // 收入、支出、利潤
  const price = Array.from({ length: YEARS }, () => R.pick([90, 100, 110, 120]));
  const rev = sold.map((v, i) => v * price[i]);
  const rMax = Math.max(...rev), rY = rev.indexOf(rMax) + 1;
  if (rev.filter(v => v > rMax - 300).length > 1) return null;   // 收入最多的那年要明顯
  const cost = rev.map(() => R.int(40, 70) * 100);
  const prof = () => rev.map((v, i) => v - cost[i]);
  const others = () => Math.max(...prof().filter((_, i) => i !== rY - 1));
  if (truth[0]) { const need = rev[rY - 1] - others() - R.int(2, 6) * 100; cost[rY - 1] = Math.min(cost[rY - 1], need); if (cost[rY - 1] < 3000) return null; }
  else cost[rY - 1] = rev[rY - 1] - (others() - R.int(3, 8) * 100);   // 那年買了大設備
  const p = prof(), pMax = Math.max(...p);
  if (p.filter(v => v === pMax).length > 1 || cost[rY - 1] > 16000 || Math.min(...p) < -3000) return null;
  if ((p.indexOf(pMax) + 1 === rY) !== truth[0]) return null;
  return { t: truth.map(Number).join(''), dr: dr.join('/'), exc, yld: yld.join('/'), water: water.join('/'), sold: sold.join('/'), stock: stock.join('/'), price: price.join('/'), cost: cost.join('/'), pages: R.int(60, 200) };
}
const BASE = { t: '011', dr: '3/7', exc: 0, yld: '112/120/88/110/124/128/101/132/140/150', water: '80/72/18/66/85/70/22/77/81/90',
  sold: '104/118/92/106/120/122/104/118/124/130', stock: '26/28/24/28/32/38/35/49/65/85', price: '100/100/110/100/110/120/120/110/100/100',
  cost: '5200/5800/4800/5000/6100/12000/5600/5400/5900/6200', pages: 120 };
const TEMPLATES = [
  { id: 'L7-V1-direct', base: BASE, gen: genL7,
    make: n => { const d = dataOf(n); return { sentences: [
      { t: '年底了，合作社要每一戶交一份茶園的十年報告。', rel: false },
      { t: `黃老闆說：「第 ${d.rY} 年的收入最多，所以那一年賺的錢也最多。」`, rel: true, role: 'c1' },
      { t: `帳本一共有 ${n.pages} 頁，封面是藍色的。`, rel: false },
      { t: '李阿姨說：「最後三年，倉庫的庫存一年比一年多，代表茶賣得越來越好。」', rel: true, role: 'c2' },
      { t: '陳叔叔說：「只要是乾旱的年份，採收量都比前一年少。」', rel: true, role: 'c3' },
    ] }; } },
  { id: 'L7-V2-reverse', base: { ...BASE, pages: 88 }, gen: genL7,
    make: n => { const d = dataOf(n); return { sentences: [
      { t: '陳叔叔說：「十年來，乾旱那幾年的採收量，每次都比前一年少。」', rel: true, role: 'c3' },
      { t: `合作社的辦公室在廟口旁邊，走路 ${Math.round(n.pages / 20)} 分鐘。`, rel: false },
      { t: `黃老闆說：「賺最多錢的一定是第 ${d.rY} 年，因為那一年收入最多。」`, rel: true, role: 'c1' },
      { t: '李阿姨說：「第 8 年到第 10 年庫存越來越多，表示生意越來越好。」', rel: true, role: 'c2' },
      { t: '報告交出去以後，合作社會請大家吃湯圓。', rel: false },
    ] }; } },
];
function dataOf(n) {
  const arr = s => String(s).split('/').map(Number);
  const d = { yld: arr(n.yld), water: arr(n.water), sold: arr(n.sold), stock: arr(n.stock), price: arr(n.price), cost: arr(n.cost), dr: arr(n.dr) };
  d.rev = d.sold.map((v, i) => v * d.price[i]);
  d.profit = d.rev.map((v, i) => v - d.cost[i]);
  d.weather = Array.from({ length: YEARS }, (_, i) => d.dr.includes(i + 1) ? 1 : 0);
  d.rY = d.rev.indexOf(Math.max(...d.rev)) + 1;
  d.pY = d.profit.indexOf(Math.max(...d.profit)) + 1;
  d.exc = d.dr.find(y => d.yld[y - 1] > d.yld[y - 2]) || 0;
  // 三句說法對不對，一律由帳本數字算出來（不會和資料不一致）
  d.truth = [d.pY === d.rY, d.sold[7] < d.sold[8] && d.sold[8] < d.sold[9], !d.exc];
  return d;
}
const V = makeVariant(7, TEMPLATES);
const D = dataOf(V);
const FEE = 600, REWARD = 400;

// 指標
const IND = [
  { k: 'weather', s: '天氣', label: '天氣（乾旱年）', unit: '', color: '#d9a441' },
  { k: 'water', s: '水塔', label: '水塔餘量', unit: '格', color: '#3b86b8' },
  { k: 'yld', s: '採收', label: '採收量', unit: '台斤', color: '#3d8a5a' },
  { k: 'sold', s: '售出', label: '售出量', unit: '台斤', color: '#e07b39' },
  { k: 'stock', s: '庫存', label: '庫存', unit: '台斤', color: '#8a6b4f' },
  { k: 'rev', s: '收入', label: '收入', unit: '元', color: '#296ca3' },
  { k: 'cost', s: '支出', label: '支出', unit: '元', color: '#c0392b' },
  { k: 'profit', s: '利潤', label: '利潤（賺的錢）', unit: '元', color: '#7b4fb0' },
];
const ind = k => IND.find(i => i.k === k);

const G = await createGame({
  level: 7, title: '十年帳本', season: '第 10 年・冬', env: 'assets/workshop_env.glb',
  intro: '<p>十年過去了！林阿嬤拿出茶園的十年帳本。合作社要大家交一份報告，可是有人說的話不一定對。用帳本裡的資料一句一句檢查。</p><p class="sim">這一關 IRIS 不會主動提示，需要時按「求助」。</p>',
  camera: { pos: [4.2, 4.3, 4.6], target: [4.2, 1.15, -1.5], minD: 4.5, maxD: 12, shift: .13, minPolar: .5, maxPolar: 1.25 },
  farmerStart: { x: 1.0, y: 0, z: 1.6 },
});
installScaffold(G);
G.enableHelp();
const { scene, AU, TL, S, $ } = G;
G.variant = V.tag; G.V = V; G.D = D;
const st = G.st = { chart: null, tapLow: [], claims: {}, final: null };

// ---------------- 3D 長條圖（包裝桌上）----------------
const TOP = .95, X0 = 2.05, DX = .5;
const xOf = y => X0 + (y - 1) * DX;
let rows = [], tapRow = null, tapResolve = null;
const yearLbls = Array.from({ length: YEARS }, (_, i) => { const l = G.label(`${i + 1}`, { size: .5, w: 120 }); l.position.set(xOf(i + 1), TOP + .1, -.2); return l; });
const yearHead = G.label('第幾年', { size: .45, w: 210 }); yearHead.position.set(X0 - .62, TOP + .1, -.2);
function clearRows() { for (const r of rows) { r.objs.forEach(o => scene.remove(o)); } rows = []; if (glow) { scene.remove(glow); glow = null; } }
async function showSeries(keys, { sound = true } = {}) {
  clearRows(); AU.page();
  const zs = { 1: [-1.4], 2: [-.95, -2.05], 3: [-.8, -1.6, -2.4] }[keys.length] || keys.map((_, i) => -.7 - i * .7);
  // 從前面看過去：越後排的長條越高，才不會被前排擋住
  const HS = { 1: [1.1], 2: [.7, 1.3], 3: [.5, .95, 1.4] }[keys.length] || keys.map(() => .8);
  for (const [ri, k] of keys.entries()) {
    const I = ind(k), vals = D[k], max = Math.max(...vals.map(v => Math.abs(v)), 1), z = zs[ri], H = HS[ri];
    const row = { k, z, bars: [], objs: [], max };
    const title = G.label(`${I.label}${I.unit ? `（${I.unit}）` : ''}`, { size: .55, w: 460, color: I.color }); title.position.set(xOf(5.5), TOP + H + .5, z);
    row.objs.push(title);
    for (let y = 1; y <= YEARS; y++) {
      const v = vals[y - 1];
      if (k === 'weather') {
        const l = G.label(v ? '乾旱' : '正常', { size: .42, w: 150, color: v ? '#c0392b' : '#3d5266', bg: v ? 'rgba(255,224,178,.95)' : 'rgba(229,230,245,.85)' });
        l.position.set(xOf(y), TOP + .3, z); row.objs.push(l); row.bars.push(null); continue;
      }
      const h = Math.max(.02, Math.abs(v) / max * H);
      const m = new THREE.Mesh(new THREE.BoxGeometry(.3, 1, .3), G.std(v < 0 ? '#9b9b9b' : I.color));
      m.position.set(xOf(y), TOP, z); m.scale.y = .001; m.castShadow = true; scene.add(m);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(.44, Math.max(h, .3) + .2, .44), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(xOf(y), TOP + Math.max(h, .3) / 2, z); hit.userData = { k, y }; scene.add(hit);
      const lbl = G.label(String(v), { size: .4, w: 190 }); lbl.position.set(xOf(y), TOP + h + .17, z); lbl.visible = false;
      row.bars.push({ m, hit, lbl, h }); row.objs.push(m, hit, lbl);
    }
    rows.push(row);
    // 一根一根長出來，一根一個音（音高＝數值）
    for (let y = 1; y <= YEARS; y++) {
      const b = row.bars[y - 1]; if (!b) continue;
      if (sound) AU.barNote(vals[y - 1], max);
      await G.tween(.09, e => { b.m.scale.y = Math.max(.001, b.h * e); b.m.position.y = TOP + b.h * e / 2; });
      b.lbl.visible = true;
    }
    await G.wait(.15);
  }
  ledger(keys);
}
function ledger(keys) {
  if (!keys.length) { G.goal(''); return; }
  G.goal(`<div class="k">十年帳本（只列你選的資料）</div>
    <table class="dtable" style="font-size:.8em"><tr><th>年</th>${Array.from({ length: YEARS }, (_, i) => `<th>${i + 1}</th>`).join('')}</tr>
    ${keys.map(k => `<tr><th style="color:${ind(k).color};white-space:nowrap">■${ind(k).s}</th>${D[k].map(v => `<td>${k === 'weather' ? (v ? '旱' : '') : v}</td>`).join('')}</tr>`).join('')}</table>
    <div class="sim">帳本數字是本局模擬資料。每一列的單位不一樣，長條的高度只能和同一列比。</div>`);
}
// 點長條：tapBar('profit') → 回傳年份
const tapBar = k => new Promise(res => { tapRow = k; tapResolve = res; });
G.onTap(e => {
  if (!tapRow) return false;
  const row = rows.find(r => r.k === tapRow); if (!row) return false;
  const h = G.pick(e, row.bars.filter(Boolean).map(b => b.hit)); if (!h) return false;
  const y = h.object.userData.y, r = tapResolve; tapRow = null; tapResolve = null;
  AU.tick(); G.log('tap_bar', { k: row.k, y }); r(y); return true;
});
G.onHover(e => !!tapRow && !!G.pick(e, (rows.find(r => r.k === tapRow)?.bars || []).filter(Boolean).map(b => b.hit)));
let glow = null;
function flash(k, y) {
  const b = rows.find(r => r.k === k)?.bars[y - 1]; if (!b) return;
  if (glow) scene.remove(glow);
  glow = new THREE.Mesh(new THREE.BoxGeometry(.38, b.h + .08, .38), new THREE.MeshBasicMaterial({ color: '#35e9d1', transparent: true, opacity: .45, depthWrite: false }));
  glow.position.set(xOf(y), TOP + b.h / 2, b.m.position.z); scene.add(glow);
}

// ---------------- 三句說法 ----------------
const fmt = n => n.toLocaleString();
const rY = D.rY, pY = D.pY;
const CLAIMS = {
  c1: {
    who: '黃老闆', text: `第 ${rY} 年的收入最多，所以那一年賺的錢也最多。`, truth: D.truth[0],
    need: ['rev'], needAny: [['profit', 'cost']], forbid: ['weather', 'water'],
    helpCols: '這句話說的是「收入」和「賺的錢」。賺的錢要看哪一個？',
    evidence: D.truth[0]
      ? `第 ${rY} 年收入 ${fmt(D.rev[rY - 1])} 元最多，利潤 ${fmt(D.profit[rY - 1])} 元也是十年最多`
      : `第 ${rY} 年收入雖然最多，但支出 ${fmt(D.cost[rY - 1])} 元，利潤只有 ${fmt(D.profit[rY - 1])} 元；利潤最多的是第 ${pY} 年（${fmt(D.profit[pY - 1])} 元）`,
    wrong: [{ v: 'rev', label: `第 ${rY} 年收入 ${fmt(D.rev[rY - 1])} 元，比其他年都多`, mis: 'revenue_as_profit' },
      { v: 'sold', label: `第 ${D.sold.indexOf(Math.max(...D.sold)) + 1} 年售出量 ${Math.max(...D.sold)} 台斤最多`, mis: 'sold_as_profit' }],
  },
  c2: {
    who: '李阿姨', text: '最後三年庫存一年比一年多，代表茶賣得越來越好。', truth: D.truth[1],
    need: ['stock', 'sold'], needAny: [], forbid: ['weather', 'water'],
    helpCols: '「賣得好不好」要看哪一個？庫存是「還沒賣掉」的茶。',
    evidence: `第 8～10 年售出量 ${D.sold.slice(7).join('、')} 台斤，${D.truth[1] ? '一年比一年多' : '一年比一年少'}`,
    wrong: [{ v: 'stock', label: `第 8～10 年庫存 ${D.stock.slice(7).join('、')} 台斤，一年比一年多`, mis: 'stock_as_sales' },
      { v: 'yld', label: `第 8～10 年採收量 ${D.yld.slice(7).join('、')} 台斤`, mis: 'yield_as_sales' }],
  },
  c3: {
    who: '陳叔叔', text: '只要是乾旱的年份，採收量都比前一年少。', truth: D.truth[2],
    need: ['weather', 'yld'], needAny: [], forbid: ['rev', 'cost', 'profit'],
    helpCols: '要知道哪幾年乾旱，還要看那幾年的採收量。',
    evidence: D.truth[2]
      ? `乾旱的第 ${D.dr.join('、')} 年，採收量都比前一年少（${D.dr.map(y => `${D.yld[y - 2]}→${D.yld[y - 1]}`).join('、')}）`
      : `第 ${D.exc} 年乾旱，採收量 ${D.yld[D.exc - 1]} 台斤，比前一年的 ${D.yld[D.exc - 2]} 台斤多`,
    wrong: [{ v: 'water', label: `乾旱的第 ${D.dr.join('、')} 年，水塔餘量都很低`, mis: 'water_as_yield' },
      { v: 'profit', label: `第 ${D.profit.indexOf(Math.min(...D.profit)) + 1} 年利潤最少`, mis: 'irrelevant_evidence' }],
  },
};

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const distractors = G.distractorsMarked(V.sentences), mis = [];
  for (const [id, c] of Object.entries(st.claims)) {
    if (c.cols && c.cols.first.extra.length) mis.push('indicator_irrelevant');
    if (c.cols && c.cols.first.missing.length) mis.push('indicator_missing_' + id);
    const f = c.answers[0]; if (!f) continue;
    if (f.judge !== CLAIMS[id].truth) mis.push('judge_wrong_' + id);
    const w = CLAIMS[id].wrong.find(x => x.v === f.why); if (w) mis.push(w.mis);
  }
  if (st.chart && st.chart.what !== 'yld') mis.push('chart_title');
  if (st.chart && st.chart.unit !== '台斤') mis.push('chart_unit');
  if (st.tapLow.length && st.tapLow[0] !== D.yld.indexOf(Math.min(...D.yld)) + 1) mis.push('chart_read');
  if (st.final && st.final !== 'profit') mis.push('final_indicator');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!st.done, reflect, reflect_correct: reflect === 'A', misconceptions: [...new Set(mis)].join(';'),
    extra: JSON.stringify({ truth: D.truth, chart: st.chart, tapLow: st.tapLow, claims: Object.fromEntries(Object.entries(st.claims).map(([k, c]) => [k, { cols: c.cols && c.cols.first, tries: c.answers.length, first: c.answers[0], tap: c.tap }])), final: st.final, help: G.scaf.help, scaffold_restored: G.scaf.restored }),
  };
};

// ================= 關卡流程 =================
await G.started;
AU.recap();
G.setHelp('圈「說出數量關係」的句子：誰說了哪兩個東西有什麼關係（收入和賺錢、庫存和賣得好、乾旱和採收量）。', 'read');
await G.read({
  owner: '林阿嬤', sentences: V.sentences, task: '報告要寫出每一句話<b>對不對</b>，還要附上帳本裡的<b>證據</b>。',
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」是要檢查的說法嗎？${/\d/.test(extra[0].t) ? '有數字不一定是要用的資料。' : ''}`;
    return `還少一句：${CLAIMS[missing[0].role].who}說了什麼？`;
  },
});
G.say('三句說法都找到了。先看看帳本裡的圖怎麼讀。');

// ---------- 讀圖表（標題、單位、年份）----------
G.setPhase('chart');
G.F.busy = true; await G.walk([{ x: 1.0, y: 0, z: .4 }]); G.setPose('observe'); G.F.busy = false;
await showSeries(['yld']);
G.say('<b>聽</b>：長條一根一個音，數字越大，音越高。');
G.setHelp('看長條圖左邊的標題：括號裡是單位。年份寫在每根長條前面。');
const lowY = D.yld.indexOf(Math.min(...D.yld)) + 1;
let ctries = 0;
while (true) {
  ctries++;
  const a = await G.choose({ groups: [
    { k: 'what', q: '① 這張圖記的是什麼？', opts: [{ v: 'yld', label: '每年採收的茶' }, { v: 'sold', label: '每年賣出的茶' }, { v: 'rev', label: '每年收到的錢' }] },
    { k: 'unit', q: '② 單位是？', opts: [{ v: '台斤', label: '台斤' }, { v: '元', label: '元' }, { v: '格', label: '格' }] },
  ] });
  if (!st.chart) st.chart = a; G.log('chart_read', { ...a, try: ctries });   // 紀錄第一次的作答
  if (a.what === 'yld' && a.unit === '台斤') { AU.goal(); break; }
  AU.wrong();
  if (ctries >= 2) { G.scaf.restored.push('chart:self>frame'); G.log('scaffold_restored', { step: 'chart', from: 'self', to: 'frame' }); G.say('IRIS 來幫忙：圖的標題寫「採收量（台斤）」：記的是每年採收的茶，單位是台斤。'); }
  else G.hint('再看一次長條圖的標題和括號。', 'chart');
}
G.say('現在<b>點一下</b>採收量最少的那一年的長條。');
G.setHelp('找最矮的那一根，或看帳本表格裡最小的數字。');
while (true) {
  const y = await tapBar('yld'); st.tapLow.push(y); flash('yld', y);
  if (y === lowY) { AU.goal(); G.say(`對！第 ${y} 年採收量 ${D.yld[y - 1]} 台斤，是十年最少。`); break; }
  AU.wrong();
  if (st.tapLow.length >= 2) { G.say(`IRIS 來幫忙：最矮的是第 ${lowY} 年（${D.yld[lowY - 1]} 台斤）。點它。`); flash('yld', lowY); }
  else G.hint(`第 ${y} 年是 ${D.yld[y - 1]} 台斤。有沒有更矮的？`, 'chart');
}
await G.wait(1.2);

// ---------- 一句一句檢查 ----------
const order = ['c1', 'c2', 'c3'];
let firstRight = 0;
for (const id of order) {
  const C = CLAIMS[id], rec = st.claims[id] = { cols: null, answers: [], tap: null };
  G.setPhase('columns', id);
  clearRows(); G.goal('');
  G.say(`${C.who}說：「${C.text}」要看帳本的哪些資料，才能檢查這句話？`);
  G.setHelp(C.helpCols);
  rec.cols = await G.pickColumns({
    step: 'columns_' + id, title: `檢查${C.who}的話：要看哪些資料？`, options: IND.map(i => ({ k: i.k, label: i.label })),
    need: C.need, needAny: C.needAny, forbid: C.forbid,
    hint: (missing, extra) => extra.length ? `「${ind(extra[0]).label}」和這句話有關嗎？` : `還少了一種資料。${C.helpCols}`,
  });
  G.setPhase('evidence', id);
  // 桌上最多擺三張圖：先擺這句話一定要看的資料
  const prio = [...C.need, ...C.needAny.flat(), ...IND.map(i => i.k)];
  await showSeries([...new Set(prio)].filter(k => rec.cols.chosen.includes(k)).slice(0, 3));
  if (rec.cols.chosen.length > 3) G.toast('桌上一次只擺三張圖，其他的看左邊的帳本表', '#296ca3');
  if (id === 'c1' && rec.cols.chosen.includes('profit')) {
    G.say('<b>點一下</b>利潤（賺的錢）最多的那一年。');
    G.setHelp('利潤那一列，找最高的長條。');
    rec.tap = await tapBar('profit'); flash('profit', rec.tap);
    if (rec.tap === pY) AU.goal(); else { AU.wrong(); G.say(`第 ${rec.tap} 年利潤 ${fmt(D.profit[rec.tap - 1])} 元。最高的是第 ${pY} 年（${fmt(D.profit[pY - 1])} 元）。`); flash('profit', pY); await G.wait(1.5); }
  }
  G.setPhase('judge', id);
  G.setHelp(C.truth ? '資料和這句話說的一樣嗎？找出能證明的那一列數字。' : '找一找有沒有<b>反例</b>：只要有一年不符合，這句話就不對。');
  const whys = [{ v: 'ok', label: C.evidence }, ...C.wrong.map(w => ({ v: w.v, label: w.label }))];
  const shuffled = [whys[1], whys[0], whys[2]];
  while (true) {
    const a = await G.choose({ groups: [
      { k: 'judge', q: `${C.who}說：「${C.text}」這句話對嗎？`, opts: [{ v: true, label: '對' }, { v: false, label: '不對' }] },
      { k: 'why', q: '證據是哪一個？', opts: shuffled },
    ], okText: '寫進報告' });
    rec.answers.push(a); G.log('claim_answer', { id, ...a, truth: C.truth, try: rec.answers.length });
    if (a.judge === C.truth && a.why === 'ok') { AU.goal(); if (rec.answers.length === 1) firstRight++; break; }
    AU.wrong();
    if (rec.answers.length >= 2) {
      G.scaf.restored.push(`judge_${id}:self>frame`); G.log('scaffold_restored', { step: 'judge_' + id, from: 'self', to: 'frame' });
      G.say(`IRIS 來幫忙：${C.evidence}。所以這句話${C.truth ? '對' : '不對'}。`);
    } else G.hint(a.why !== 'ok' ? '這個證據和這句話說的是同一件事嗎？' : '證據選對了。再看一次：資料和這句話說的一樣嗎？', 'judge');
  }
  G.say(`${C.who}的話${C.truth ? '<b>對</b>' : '<b>不對</b>'}：${C.evidence}。`);
  await G.wait(1.8);
}

// ---------- 報告結論 ----------
G.setPhase('final');
clearRows();
G.setHelp('茶園有沒有賺錢，要看收入扣掉支出以後剩多少。');
const fin = await G.choose({ groups: [{ k: 'f', q: '報告最後一句：要說茶園這十年經營得好不好，最該看哪一種資料？', opts: [
  { v: 'profit', label: '每年的利潤（賺的錢）' }, { v: 'rev', label: '每年的收入' }, { v: 'stock', label: '倉庫的庫存' }, { v: 'yld', label: '每年的採收量' }] }], okText: '交出報告' });
st.final = fin.f; G.log('final', fin.f);
if (fin.f === 'profit') AU.goal(); else AU.wrong();
await showSeries(['rev', 'cost', 'profit'], { sound: false });
const total = D.profit.reduce((a, b) => a + b, 0);
G.say(`十年的利潤加起來是 <b>${fmt(total)} 元</b>。收入多不一定賺得多，還要看支出。`);
await G.wait(1.6);

// ---------- 結果 ----------
const done = firstRight >= 2;
st.done = done;
S.money += FEE + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD(); TL.setState({ done });
G.log('result', { commission: done, firstRight, truth: D.truth });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '林阿嬤：這份報告寫得有憑有據！回答 IRIS 的問題吧。' : '林阿嬤：報告交出去了，不過有幾句改了好幾次……下次再試試。');
G.result({
  title: '十年報告', done,
  body: `<ul>
    ${order.map(id => { const C = CLAIMS[id], a = st.claims[id].answers; return `<li>${C.who}：「${C.text}」→ <b>${C.truth ? '對' : '不對'}</b>。${C.evidence}。${a.length === 1 ? '<span class="ok">一次就答對</span>' : `<span class="ng">試了 ${a.length} 次</span>`}</li>`; }).join('')}
    <li>報告結論：你選「${{ profit: '利潤', rev: '收入', stock: '庫存', yld: '採收量' }[st.final]}」${st.final === 'profit' ? '<span class="ok">✔</span>' : '<span class="ng">（最該看的是利潤）</span>'}。十年利潤合計 ${fmt(total)} 元。</li>
    <li>委託：${done ? `<span class="ok">完成！工錢 $${FEE}，林阿嬤多給 $${REWARD}，信用 +1★</span>` : `<span class="ng">沒有完成</span>（工錢 $${FEE}；三句說法要有兩句一次就判斷對）`}</li></ul>
    ${G.scaf.help.length ? `<p class="sim">這一關你按了 ${G.scaf.help.length} 次「求助」。</p>` : ''}
    <p class="sim">帳本數字是本局模擬資料，每次重玩都不一樣。</p>`,
  question: '為什麼檢查一句話，常常要看兩種以上的資料？',
  options: [
    { v: 'A', label: '因為一句話常常說兩件事的關係，例如收入和賺的錢、庫存和賣得好不好' },
    { v: 'B', label: '因為資料越多，答案就越正確' },
    { v: 'C', label: '因為長條越高就代表越好，要多看幾張圖' },
  ],
  correct: 'A',
  ok: `每一句說法都把兩件事連在一起。要用資料分別看這兩件事，才知道它們是不是真的有那樣的關係。只要找到一個反例，說法就不成立。`,
  ng: '回想黃老闆的話：只看「收入」，看不出「賺的錢」。資料不是越多越好，而是要選和這句話有關的那幾種；不同單位的長條也不能直接比高度。',
});
