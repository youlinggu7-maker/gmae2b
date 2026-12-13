// 第六關｜廟口市集：單價、需求、庫存、收入、成本與借款
// 數學：實際賣出＝需求和庫存中比較少的那一個（min）；收入＝單價×實際賣出；賺的錢＝收入－所有支出（含借款利息）。
// 閱讀鷹架（design/07-scaffold-fading.md）：多句＋價格板整合；對象與條件自己做；表格欄位自己選；IRIS 只在按「求助」時給提示。
// 價格、需求、費用都是遊戲模擬假設，不是真實市場數據。
import { THREE, createGame, makeVariant } from './core.js';
import { installScaffold } from './scaffold.js';

// ---------------- 題目產生 ----------------
// 條件：
//  1. 價格板三個單價，低價需求大於庫存、高價需求小於庫存；不辦試飲時「中間的單價」收入最多（反駁「越貴越好」「越便宜賣越多越好」）。
//  2. 錢箱夠付攤位費，但不夠再付試飲費 → 想辦試飲就要借款（收攤後連利息一起還）。
//  3. 在收入最多的單價，辦不辦試飲的利潤至少差 50 元（有時划算、有時不划算）。
//  4. 目標利潤＝做對時的利潤往下取整到 50；至少三種做法達不到。
//  5. 假如題：庫存很少（比高價的需求還少）時，收入最多的變成最高價。
const LOAN = 500;
function plansOf(n) {
  const P = [n.p1, n.p2, n.p3], D = [n.d1, n.d2, n.d3], out = [];
  for (let i = 0; i < 3; i++) for (const promo of [false, true]) {
    const sold = Math.min(D[i] + (promo ? n.add : 0), n.stock), rev = P[i] * sold;
    out.push({ i, promo, sold, rev, profit: rev - n.fee - (promo ? n.promo + n.interest : 0) });
  }
  return out;
}
const genL6 = R => {
  const [p1, p2, p3] = R.pick([[80, 100, 120], [90, 110, 130], [100, 120, 150], [80, 100, 130], [90, 120, 150]]);
  // 一半的題目辦試飲划算（中間單價的需求比庫存少一點，試飲能多賣），一半不划算（需求已經超過庫存，或試飲太貴）
  const worth = R() < .5, stock = R.int(16, 26), d1 = stock + R.int(6, 14), d3 = stock - R.int(5, 10);
  const d2 = worth ? stock - R.int(2, 4) : stock + R.int(-3, 3);
  if (d3 < 6) return null;
  const fee = R.pick([200, 300, 400]), add = R.int(4, 8), interest = R.pick([50, 100]);
  const extra = (Math.min(d2 + add, stock) - Math.min(d2, stock)) * p2;
  const promos = [100, 150, 200, 250, 300, 350, 400].filter(c => worth ? c + interest <= extra - 50 : c + interest >= extra + 50);
  if (!promos.length) return null;
  const promo = R.pick(promos);
  const cash = fee + 50 * R.int(0, promo / 50 - 1);
  const n = { p1, p2, p3, d1, d2, d3, stock, fee, promo, add, cash, interest, target: 0, s2: d3 - R.int(2, 4), x: R.int(6, 9) };
  if (n.s2 < 3) return null;
  const pl = plansOf(n), r = [0, 2, 4].map(k => pl[k].rev);
  if (!(r[1] > r[0] && r[1] > r[2])) return null;
  const mid = [pl[2], pl[3]], good = Math.max(mid[0].profit, mid[1].profit), bad = Math.min(mid[0].profit, mid[1].profit);
  if (good - bad < 50) return null;
  n.target = Math.floor(good / 50) * 50;
  if (n.target <= 0 || bad >= n.target || pl.filter(p => p.profit < n.target).length < 3) return null;
  return n;
};
const TEMPLATES = [
  { id: 'L6-V1-direct', base: { p1: 100, p2: 120, p3: 150, d1: 32, d2: 22, d3: 14, stock: 20, fee: 300, promo: 300, add: 6, cash: 450, interest: 50, target: 2100, s2: 11, x: 7 }, gen: genL6,
    make: n => ({ sentences: [
      { t: `這個星期天，廟口市集早上 ${n.x} 點開市。`, rel: false },
      { t: `你的倉庫裡，可以賣的茶有 ${n.stock} 台斤。`, rel: true, role: 'stock' },
      { t: `開市前要先付攤位費 ${n.fee} 元。`, rel: true, role: 'fee' },
      { t: `如果辦試飲，要花 ${n.promo} 元，每一種單價的需求都會多 ${n.add} 台斤。`, rel: true, role: 'promo' },
      { t: '隔壁攤賣的是竹筍。', rel: false },
      { t: `錢箱裡現在只有 ${n.cash} 元；錢不夠可以向農會借 ${LOAN} 元，收攤後要還 ${LOAN + n.interest} 元。`, rel: true, role: 'loan' },
      { t: `扣掉所有花費，這次至少要賺 ${n.target} 元。`, rel: true, role: 'target' },
    ] }) },
  { id: 'L6-V2-goal-first', base: { p1: 80, p2: 100, p3: 130, d1: 30, d2: 19, d3: 12, stock: 22, fee: 200, promo: 400, add: 5, cash: 300, interest: 100, target: 1700, s2: 9, x: 8 }, gen: genL6,
    make: n => ({ sentences: [
      { t: `李阿姨說：這次擺攤，扣掉所有花費，至少要賺 ${n.target} 元。`, rel: true, role: 'target' },
      { t: `去年市集來了 ${n.x * 100} 位客人。`, rel: false },
      { t: `擺攤要在開市前付攤位費，今年是 ${n.fee} 元。`, rel: true, role: 'fee' },
      { t: `農會可以借你 ${LOAN} 元，收攤後要還 ${LOAN + n.interest} 元；你的錢箱裡有 ${n.cash} 元。`, rel: true, role: 'loan' },
      { t: `辦一場試飲要 ${n.promo} 元，不管單價多少，需求都會增加 ${n.add} 台斤。`, rel: true, role: 'promo' },
      { t: '廟口的榕樹已經一百多歲了。', rel: false },
      { t: `倉庫裡能賣的茶，一共 ${n.stock} 台斤。`, rel: true, role: 'stock' },
    ] }) },
];
const V = makeVariant(6, TEMPLATES);
const P = [V.p1, V.p2, V.p3], D = [V.d1, V.d2, V.d3], PLANS = plansOf(V);
const sold0 = i => Math.min(D[i], V.stock), rev0 = i => P[i] * sold0(i);
const BEST = 1, REWARD = 400;

const G = await createGame({
  level: 6, title: '廟口市集', season: '第 3 年・春', env: 'assets/market_env.glb',
  intro: '<p>廟口市集開張了！李阿姨幫茶園留了一個攤位。讀懂價格板和李阿姨的提醒，訂一個好單價，看看這次能賺多少。</p><p class="sim">這一關 IRIS 不會主動提示，需要時按「求助」。</p>',
  camera: { pos: [1.2, 4.9, 8.6], target: [0.2, 1.05, 0.2], minD: 5.5, maxD: 16, shift: .13, minPolar: .5, maxPolar: 1.25 },
  farmerStart: { x: -2.8, y: 0, z: 2.3 },
});
installScaffold(G);
G.enableHelp();
const { scene, AU, TL, S, $ } = G;
G.variant = V.tag; G.V = V;
const st = G.st = { cond: [], condTries: 0, pred: null, cols: null, grid: null, price: null, promoT: null, promo: false, loan: false, ledger: null, targetAns: null, whatif: [], plan: null };

// ---------------- 攤位：茶包、價格板、招牌 ----------------
const TOP = 1.0;
const packGeo = new THREE.BoxGeometry(.2, .14, .16), packMat = G.std('#5f9a6c');
let packs = [];
function stockUp(n) {
  packs.forEach(p => scene.remove(p)); packs = [];
  const perRow = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const row = i < perRow ? 0 : 1, col = row ? i - perRow : i, cnt = row ? n - perRow : perRow;
    const m = new THREE.Mesh(packGeo, packMat); m.castShadow = true;
    m.position.set((col - (cnt - 1) / 2) * .3, TOP + .07, row ? -.48 : -.18); scene.add(m); packs.push(m);
  }
}
const lblStock = G.label('', { size: .7, w: 300 }); lblStock.position.set(-1.2, 1.45, .35);
const lblSold = G.label('', { size: .7, w: 300, color: '#1f7a4d' }); lblSold.position.set(1.2, 1.45, .35);
const boardRows = P.map((p, i) => { const l = G.label(`${p} 元 → 需求 ${D[i]}`, { size: .42, w: 400, bg: 'rgba(253,246,227,.96)' }); l.position.set(3.1, 2.0 - i * .32, .42); return l; });
const boardHead = G.label('價格板（台斤）', { size: .4, w: 330, bg: 'rgba(253,246,227,.96)' }); boardHead.position.set(3.1, 2.36, .42);
const signFarm = G.label('農會', { size: .5, w: 160 }); signFarm.position.set(-6.3, 2.25, .1);
const signBamboo = G.label('竹筍', { size: .45, w: 160 }); signBamboo.position.set(6.4, 2.15, .1);
function markBoard(i) { boardRows.forEach((l, k) => l.setText(`${P[k]} 元 → 需求 ${D[k]}${k === i && st.promo ? `＋${V.add}` : ''}`, k === i ? '#c0392b' : '#1a3348')); }
stockUp(V.stock);
const showStock = sold => { lblStock.setText(`庫存 ${V.stock - sold} 台斤`); lblSold.setText(sold ? `已賣出 ${sold} 台斤` : ''); };
showStock(0);

// ---------------- 顧客 ----------------
const COLORS = ['#c0392b', '#296ca3', '#d9a441', '#3d8a5a', '#7b4fb0', '#e07b39', '#5a6b7c'];
const bodyGeo = new THREE.CylinderGeometry(.13, .17, .5, 8), headGeo = new THREE.IcosahedronGeometry(.13, 1), hatGeo = new THREE.ConeGeometry(.22, .14, 10);
const skin = G.std('#e9c9a6'), hatMat = G.std('#d8c48a');
function customer(k) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(bodyGeo, G.std(COLORS[k % COLORS.length])); b.position.y = .25; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(headGeo, skin); h.position.y = .63; g.add(h);
  if (k % 3 === 0) { const c = new THREE.Mesh(hatGeo, hatMat); c.position.y = .76; g.add(c); }
  g.position.set(10, 0, 1.3); scene.add(g); return g;
}
const walkTo = (g, x, z, dur) => { const x0 = g.position.x, z0 = g.position.z; return G.tween(dur, k => { g.position.x = x0 + (x - x0) * k; g.position.z = z0 + (z - z0) * k; g.position.y = Math.abs(Math.sin(k * dur * 9)) * .05; }); };
// 開市：demand 位顧客陸續來；有庫存就買 1 台斤（鈴聲），賣完了就空手離開
async function runMarket(demand) {
  let sold = 0, rev = 0; const price = P[st.price], all = [];
  for (let k = 0; k < demand; k++) {
    all.push((async () => {
      const g = customer(k), x = (k % 3 - 1) * .35;
      await walkTo(g, x, .82, 1.1);
      if (sold < V.stock) {
        sold++; rev += price; const s = sold;
        const pk = packs.pop(); AU.buy(s);
        if (pk) { const a = pk.position.clone(), b = new THREE.Vector3(x, .55, .82); G.tween(.3, e => { pk.position.lerpVectors(a, b, e); pk.position.y += Math.sin(Math.PI * e) * .4; }).then(() => { scene.remove(pk); g.add(pk); pk.position.set(.16, .35, 0); }); }
        showStock(s); cash.revenue = rev; drawCash();
      } else {
        AU.soldOut();
        const l = G.label('賣完了', { size: .38, w: 200, color: '#d9534f' }); l.position.set(x, 1.15, .82);
        setTimeout(() => scene.remove(l), 700);
      }
      await G.wait(.25);
      await walkTo(g, -10, 1.55, 1.6); scene.remove(g);
    })());
    await G.wait(.2);
  }
  await Promise.all(all);
  return { sold, rev };
}

// ---------------- 錢箱帳（goal 面板）----------------
const cash = { start: V.cash, loan: 0, fee: 0, promo: 0, revenue: null, repay: 0, showRev: false };
function drawCash() {
  const row = (name, v, sign) => v ? `<tr><td>${name}</td><td class="${sign > 0 ? 'pos' : 'neg'}">${sign > 0 ? '＋' : '－'}${v}</td></tr>` : '';
  const known = cash.start + cash.loan - cash.fee - cash.promo - cash.repay;
  G.goal(`<div class="k">錢箱帳（元）</div><table class="dtable cash">
    <tr><td>開市前錢箱</td><td>${cash.start}</td></tr>
    ${row('向農會借款', cash.loan, 1)}${row('付攤位費', cash.fee, -1)}${row('付試飲費', cash.promo, -1)}
    ${cash.revenue === null ? '' : `<tr><td>賣茶收入</td><td class="pos">${cash.showRev ? '＋' + cash.revenue : '<span class="q">？</span>'}</td></tr>`}
    ${row('還農會', cash.repay, -1)}
    ${cash.showRev ? `<tr class="sum"><td>現在錢箱</td><td>${known + cash.revenue}</td></tr>` : cash.revenue === null ? `<tr class="sum"><td>現在錢箱</td><td>${known}</td></tr>` : ''}
    </table><div class="sim">價格、需求、費用都是本局模擬假設。</div>`);
}

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const distractors = G.distractorsMarked(V.sentences), mis = [];
  const c0 = st.cond[0] || {};
  if (c0.sold === 'demand' || (st.grid && Object.entries(st.grid.firstValues).some(([k, v]) => k.endsWith(':sold') && v === D[+k[0]] && D[+k[0]] !== sold0(+k[0])))) mis.push('demand_as_sold');
  if (c0.sold === 'sum') mis.push('add_all');
  if (c0.loan && c0.loan !== 'after') mis.push('loan_time');
  if (c0.fee && c0.fee !== 'before') mis.push('fee_time');
  if (st.pred === 2) mis.push('price_always_up');
  if (st.pred === 0) mis.push('cheap_sells_more');
  if (st.cols && st.cols.first.extra.length) mis.push('column_distractor');
  if (st.promo && PLANS[st.price * 2 + 1].sold === PLANS[st.price * 2].sold) mis.push('promo_no_effect');
  const L = st.ledger && st.ledger.firstValues, plan = st.plan;
  if (L && plan) {
    if (L.profit === plan.rev) mis.push('revenue_as_profit');
    else if (L.profit === cash.start + cash.loan + plan.rev - cash.fee - cash.promo - cash.repay) mis.push('balance_as_profit');
    else if (st.loan && L.profit === plan.rev - V.fee - V.promo) mis.push('loan_free');
    else if (st.loan && L.profit === plan.rev - V.fee - V.promo - LOAN - V.interest) mis.push('loan_full_cost');
    else if (L.profit !== plan.profit) mis.push('miss_cost');
  }
  if (st.targetAns !== null && plan && st.targetAns !== (plan.profit >= V.target)) mis.push('target_misread');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!st.done, reflect, reflect_correct: reflect === 'A', misconceptions: mis.join(';'),
    extra: JSON.stringify({ cond: st.cond, pred: st.pred, cols: st.cols, grid: st.grid, price: st.price, promoT: st.promoT, promo: st.promo, loan: st.loan, ledger: st.ledger, targetAns: st.targetAns, whatif: st.whatif, plan: st.plan, help: G.scaf.help, scaffold_restored: G.scaf.restored }),
  };
};

// ================= 關卡流程 =================
await G.started;
const board = `<table class="pboard"><tr><th>單價（每台斤）</th>${P.map(p => `<td>${p} 元</td>`).join('')}</tr><tr><th>預估需求</th>${D.map(d => `<td>${d} 台斤</td>`).join('')}</tr></table>
  幫茶園訂單價、決定要不要辦試飲，達成李阿姨的目標。`;
G.setHelp('圈「說出數量」的句子：庫存、費用、借款、目標。只說地點、時間、別的攤位的句子不用圈。', 'read');
await G.read({
  owner: '李阿姨', sentences: V.sentences, task: board,
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」和這次<b>賣茶賺錢</b>有關嗎？${/\d|一百/.test(extra[0].t) ? '有數字不一定是要用的資料。' : ''}`;
    const r = missing[0].role;
    return { stock: '還少一句：倉庫裡有<b>多少茶</b>可以賣？', fee: '還少一句：擺攤要先付什麼錢？', promo: '還少一句：<b>試飲</b>要花多少、有什麼效果？', loan: '還少一句：錢箱有多少錢、<b>不夠怎麼辦</b>？', target: '還少一句：這次<b>至少要賺多少</b>？' }[r];
  },
});
G.say('委託帖和價格板都在左上角。這一關 IRIS 只在你按「求助」時給提示。');
drawCash();

// ---------- 判讀條件（自己做）----------
G.setPhase('interpret');
G.setHelp('回去讀委託帖：「攤位費」是什麼時候付？「借」的錢什麼時候還、還多少？價格板上的需求是「預估」的。');
while (true) {
  st.condTries++;
  const a = await G.choose({
    groups: [
      { k: 'sold', q: '① 市集上真的能賣出幾台斤茶，要看什麼？', opts: [{ v: 'demand', label: '只看價格板上的預估需求' }, { v: 'stock', label: '只看倉庫的庫存' }, { v: 'min', label: '需求和庫存，比較少的那個' }, { v: 'sum', label: '需求和庫存加起來' }] },
      { k: 'fee', q: '② 攤位費什麼時候付？', opts: [{ v: 'before', label: '開市前' }, { v: 'after', label: '收攤後' }, { v: 'sold', label: '賣完茶才付' }] },
      { k: 'loan', q: '③ 向農會借錢的話，什麼時候還、還多少？', opts: [{ v: 'before', label: `開市前還 ${LOAN} 元` }, { v: 'after', label: `收攤後還 ${LOAN + V.interest} 元` }, { v: 'after0', label: `收攤後還 ${LOAN} 元` }, { v: 'never', label: '不用還' }] },
    ], okText: '確定',
  });
  st.cond.push(a); G.log('interpret', { ...a, try: st.condTries });
  const bad = ['sold', 'fee', 'loan'].filter(k => a[k] !== { sold: 'min', fee: 'before', loan: 'after' }[k]);
  if (!bad.length) { AU.goal(); break; }
  AU.wrong();
  const hint = { sold: '想一想：客人想買 30 台斤，可是倉庫只有 20 台斤，能賣出幾台斤？', fee: `委託帖說「<b>開市前</b>要先付攤位費」。`, loan: `委託帖說借 ${LOAN} 元，「<b>收攤後</b>要還 ${LOAN + V.interest} 元」。多還的 ${V.interest} 元是借錢的代價。` }[bad[0]];
  if (st.condTries >= 2) { G.scaf.restored.push('interpret:self>frame'); G.log('scaffold_restored', { step: 'interpret', from: 'self', to: 'frame' }); G.say(`IRIS 來幫忙：${hint}`); }
  else G.hint(`第 ${['sold', 'fee', 'loan'].indexOf(bad[0]) + 1} 題再想想。${hint}`, 'interpret');
}
G.say('條件都找到了：<b>真的賣出＝需求和庫存中比較少的</b>；攤位費開市前付；借款收攤後連利息一起還。');

// ---------- 預測 ----------
G.setPhase('predict');
const pr = await G.choose({ groups: [{ k: 'p', q: '先猜：不辦試飲的話，訂哪一個單價，賣茶的收入最多？', opts: P.map((p, i) => ({ v: i, label: `${p} 元` })) }], okText: '猜好了，來算算看' });
st.pred = pr.p; G.log('predict', { v: pr.p, correct: BEST });

// ---------- 自己選欄位、填試算表 ----------
G.setPhase('columns');
G.say('做一張試算表，比一比三個單價。先決定表格要有哪些欄位。');
G.setHelp('要算「收入」，需要知道單價和<b>真的賣出幾台斤</b>。市集開幾點、隔壁賣什麼，用不到。');
const COLS = [{ k: 'price', label: '單價' }, { k: 'demand', label: '預估需求' }, { k: 'stock', label: '庫存' }, { k: 'sold', label: '實際賣出' }, { k: 'rev', label: '收入' }, { k: 'hour', label: '開市時間' }, { k: 'stall', label: '隔壁攤位' }];
st.cols = await G.pickColumns({
  step: 'columns', title: '試算表要有哪些欄位？', options: COLS, need: ['price', 'sold', 'rev'], forbid: ['hour', 'stall'],
  hint: (missing, extra) => extra.length ? `「${COLS.find(c => c.k === extra[0]).label}」會影響賣茶的收入嗎？` : `少了「${COLS.find(c => c.k === missing[0]).label}」。收入要怎麼算？`,
});
const chosen = COLS.filter(c => st.cols.chosen.includes(c.k));
G.setPhase('table');
G.say('填試算表：每個單價<b>真的</b>能賣出幾台斤？收入是多少？');
G.setHelp(`實際賣出：需求和庫存（${V.stock} 台斤）比一比，取比較少的。收入＝單價×實際賣出。`);
const giveCols = chosen.filter(c => ['price', 'demand', 'stock'].includes(c.k));
st.grid = await G.gridTable({
  step: 'table', title: '不辦試飲的試算表',
  cols: [...giveCols.map(c => ({ k: c.k, label: c.label, unit: c.k === 'price' ? '元' : '台斤' })), { k: 'sold', label: '實際賣出', unit: '台斤' }, { k: 'rev', label: '收入', unit: '元' }],
  rows: P.map((p, i) => ({ label: `方案 ${'甲乙丙'[i]}`, given: { price: p, demand: D[i], stock: V.stock }, ans: { sold: sold0(i), rev: rev0(i) } })),
  opts: (r, k) => [...new Set(k === 'sold' ? [r.ans.sold, r.given.demand, V.stock, r.given.demand + V.stock] : [r.ans.rev, r.given.price * r.given.demand, r.given.price * V.stock, r.given.price + r.ans.sold])].sort((a, b) => a - b),
  hint: wrong => wrong[0].k === 'sold' ? '「實際賣出」不會比庫存多，也不會比需求多。' : '收入＝單價 ×「實際賣出」（不是預估需求）。',
});
G.say(`算出來了：${P.map((p, i) => `${p} 元收入 ${rev0(i)} 元`).join('、')}。<b>${P[BEST]} 元</b>的收入最多。${st.pred === BEST ? '你猜對了！' : ''}`);
await G.wait(1.2);

// ---------- 決定單價、試飲、借款 ----------
G.setPhase('decide');
const pc = await G.choose({ groups: [{ k: 'i', q: '要訂哪一個單價？', opts: P.map((p, i) => ({ v: i, label: `${p} 元（收入 ${rev0(i)} 元）` })) }], okText: '就訂這個價' });
st.price = pc.i; G.log('decision', { k: 'price', v: pc.i });
markBoard(st.price);
const i0 = st.price, Dp = D[i0] + V.add, soldP = Math.min(Dp, V.stock);
G.say(`單價 ${P[i0]} 元。要不要辦試飲？先算一算辦了會多賣多少。`);
G.setHelp(`辦試飲後需求是 ${D[i0]}＋${V.add}。可是庫存只有 ${V.stock} 台斤，真的能多賣嗎？`);
st.promoT = await G.fillTable({
  step: 'promo', title: `單價 ${P[i0]} 元，如果辦試飲`,
  rows: [
    { k: 'd', label: '辦試飲後的預估需求', unit: '台斤', answer: Dp },
    { k: 's', label: '實際賣出', unit: '台斤', answer: soldP, opts: [...new Set([soldP, Dp, V.stock, sold0(i0)])].sort((a, b) => a - b) },
    { k: 'x', label: '比不辦多賣的錢', unit: '元', answer: (soldP - sold0(i0)) * P[i0], opts: [...new Set([(soldP - sold0(i0)) * P[i0], V.add * P[i0], soldP * P[i0], 0])].sort((a, b) => a - b) },
  ],
  note: `辦試飲要付 ${V.promo} 元；錢箱 ${V.cash} 元不夠付攤位費加試飲費，還要向農會借款（多還 ${V.interest} 元）。`,
  hint: w => w[0].k === 'd' ? `需求會多 ${V.add} 台斤。` : w[0].k === 's' ? `實際賣出不能超過庫存 ${V.stock} 台斤。` : '多賣的台斤數 × 單價。如果沒有多賣，就是 0 元。',
});
const extraY = (soldP - sold0(i0)) * P[i0];
const dec = await new Promise(res => {
  let sel = null;
  const draw = () => {
    const p = G.panel(`<div class="q">多賣的錢是 $${extraY}，辦試飲要花 $${V.promo}，借款還要多還 $${V.interest}。</div>
      <div class="cards">
        <button class="card2 ${sel === 'promo' ? 'on' : ''}" data-v="promo"><b>辦試飲（要借款）</b><small>試飲 $${V.promo}＋利息 $${V.interest}</small><br>需求 ${D[i0]}＋${V.add} 台斤</button>
        <button class="card2 ${sel === 'none' ? 'on' : ''}" data-v="none"><b>不辦試飲</b><small>花費 $0</small><br>需求 ${D[i0]} 台斤</button></div>
      <button class="btn" id="decOk" ${sel ? '' : 'disabled'}>決定</button>`);
    p.onclick = e => {
      const b = e.target.closest('.card2'); if (b) { sel = b.dataset.v; AU.tick(); G.log('choose', { k: 'promo', v: sel }); draw(); }
      if (e.target.id === 'decOk' && sel) { G.panel(''); res(sel); }
    };
  };
  draw();
});
st.promo = dec === 'promo'; G.log('decision', { k: 'promo', v: dec, extraY, cost: V.promo + V.interest });
markBoard(st.price);

// 開市前：付攤位費（不夠就借款）
G.F.busy = true;
if (st.promo) {
  G.say(`錢箱 ${V.cash} 元，攤位費 ${V.fee}＋試飲 ${V.promo}＝${V.fee + V.promo} 元，不夠。先到<b>農會</b>借 ${LOAN} 元。`);
  await G.walk([{ x: -4.6, y: 0, z: 1.2 }, { x: -6.3, y: 0, z: .55 }]); G.setPose('pick');
  AU.stamp(); cash.loan = LOAN; st.loan = true; drawCash(); G.toast(`借到 ${LOAN} 元，收攤後還 ${LOAN + V.interest} 元`, '#296ca3'); G.log('loan', { amount: LOAN, repay: LOAN + V.interest });
  await G.wait(1.2);
}
await G.walk([{ x: -2.75, y: 0, z: .5 }]); G.setPose('front');
AU.coin(); cash.fee = V.fee; drawCash(); G.toast(`付攤位費 ${V.fee} 元`, '#d9534f'); await G.wait(.8);
if (st.promo) { AU.coin(); cash.promo = V.promo; drawCash(); G.toast(`付試飲費 ${V.promo} 元`, '#d9534f'); await G.wait(.8); }
G.F.busy = false;

// ---------- 開市 ----------
G.setPhase('market');
const demand = D[st.price] + (st.promo ? V.add : 0);
G.say(`開市了！今天預估有 <b>${demand} 位</b>客人，每人買 1 台斤。<b>聽</b>：買到茶的客人會響一聲鈴。`);
await G.button('開市 🏮');
cash.revenue = 0; drawCash();
const mk = await runMarket(demand);
st.plan = PLANS[st.price * 2 + (st.promo ? 1 : 0)];
G.log('market', { demand, sold: mk.sold, rev: mk.rev });
G.say(mk.sold < demand ? `鈴聲響了 <b>${mk.sold} 聲</b>就停了：茶賣完了，後面 ${demand - mk.sold} 位客人買不到。` : `來了 ${demand} 位客人，鈴聲響了 ${mk.sold} 聲，倉庫還剩 ${V.stock - mk.sold} 台斤。`);
await G.wait(1.6);
if (st.loan) { G.F.busy = true; await G.walk([{ x: -4.6, y: 0, z: 1.2 }, { x: -6.3, y: 0, z: .55 }]); G.setPose('pick'); AU.coin(5); cash.repay = LOAN + V.interest; drawCash(); G.toast(`收攤，還農會 ${LOAN + V.interest} 元`, '#d9534f'); await G.wait(1); await G.walk([{ x: -2.75, y: 0, z: .5 }]); G.setPose('front'); G.F.busy = false; }

// ---------- 結算錢箱 ----------
G.setPhase('ledger');
const endCash = V.cash + cash.loan + mk.rev - cash.fee - cash.promo - cash.repay, profit = endCash - V.cash;
G.say('收攤了！把錢箱帳算清楚：這次到底<b>賺了多少</b>？');
G.setHelp(`收入＝單價 ${P[st.price]} × 賣出 ${mk.sold}。賺了多少＝收攤後的錢箱 − 開市前的錢箱（${V.cash} 元）。借來的錢已經還了，不是賺的。`);
st.ledger = await G.fillTable({
  step: 'ledger', title: '收攤結算（元）',
  rows: [
    { k: 'rev', label: '賣茶收入', unit: '元', answer: mk.rev, opts: [...new Set([mk.rev, P[st.price] * demand, P[st.price] + mk.sold])].sort((a, b) => a - b) },
    { k: 'end', label: '收攤後的錢箱', unit: '元', answer: endCash, opts: [...new Set([endCash, endCash + cash.repay, mk.rev, V.cash + mk.rev])].sort((a, b) => a - b) },
    { k: 'profit', label: '這次賺了多少', unit: '元', answer: profit, opts: [...new Set([profit, mk.rev, endCash, mk.rev - V.fee])].sort((a, b) => a - b) },
  ],
  hint: w => w[0].k === 'rev' ? '收入＝單價 × <b>實際賣出</b>的台斤數。' : w[0].k === 'end' ? '從開市前的錢箱開始，加上收到的錢，減掉付出去的錢。' : '賺的錢不是收入。和開市前比，錢箱多了多少？',
});
cash.showRev = true; drawCash();
AU.coin(4);
const met = profit >= V.target;
const ta = await G.choose({ groups: [{ k: 't', q: `李阿姨的目標是「扣掉所有花費，至少賺 ${V.target} 元」。達成了嗎？`, opts: [{ v: 'yes', label: '達成了' }, { v: 'no', label: '沒有達成' }] }] });
st.targetAns = ta.t === 'yes'; G.log('target_answer', { v: ta.t, met, profit });
if (st.targetAns === met) AU.goal(); else AU.wrong();
G.say(`這次賺了 <b>${profit} 元</b>，目標是 ${V.target} 元：${met ? '達成了！' : `還差 ${V.target - profit} 元。`}`);
await G.wait(1.6);

// ---------- 假如：庫存很少 ----------
G.setPhase('whatif');
G.say(`假如下一次倉庫只剩 <b>${V.s2} 台斤</b>，價格板一樣。`);
G.setHelp(`庫存 ${V.s2} 台斤比每一種單價的需求都少，所以每一種單價都只能賣出 ${V.s2} 台斤。那收入要看什麼？`);
while (true) {
  const w = await G.choose({ groups: [{ k: 'w', q: `庫存只有 ${V.s2} 台斤時，不辦試飲，哪一個單價收入最多？`, opts: P.map((p, i) => ({ v: i, label: `${p} 元` })) }] });
  st.whatif.push(w.w); G.log('whatif', { v: w.w, try: st.whatif.length });
  if (w.w === 2) { AU.goal(); break; }
  AU.wrong();
  if (st.whatif.length >= 2) { G.scaf.restored.push('whatif:self>frame'); G.log('scaffold_restored', { step: 'whatif', from: 'self', to: 'frame' }); G.say(`IRIS 來幫忙：每一種單價都只能賣出 ${V.s2} 台斤，${P.map(p => `${p}×${V.s2}＝${p * V.s2}`).join('、')}。`); }
  else G.hint(`${V.s2} 台斤和每個需求比一比，每一種單價真的能賣出幾台斤？`, 'whatif');
}
G.say(`對！庫存很少時，每個單價都只賣得出 ${V.s2} 台斤，單價最高的 ${P[2]} 元收入最多。<b>哪個單價最好，要看庫存和需求。</b>`);
await G.wait(1.8);

// ---------- 結果 ----------
const done = met;
st.done = done;
S.money += profit + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD(); TL.setState({ done });
G.log('result', { commission: done, price: P[st.price], promo: st.promo, loan: st.loan, sold: mk.sold, rev: mk.rev, profit, target: V.target });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '李阿姨：算得真仔細，下次市集還給你留攤位！回答 IRIS 的問題吧。' : '李阿姨：這次沒賺到目標……下次再算算看。');
const bestPlan = PLANS.reduce((a, b) => b.profit > a.profit ? b : a);
G.result({
  title: '市集收攤', done,
  body: `<ul>
    <li>單價 ${P[st.price]} 元${st.promo ? `、辦試飲（借款 ${LOAN} 元，收攤後還 ${LOAN + V.interest} 元）` : '、不辦試飲'}：需求 ${demand} 台斤、庫存 ${V.stock} 台斤，<b>實際賣出 ${mk.sold} 台斤</b>。</li>
    <li>收入 ${P[st.price]}×${mk.sold}＝${mk.rev} 元；扣掉攤位費 ${V.fee}${st.promo ? `、試飲 ${V.promo}、利息 ${V.interest}` : ''}，<b>賺了 ${profit} 元</b>。</li>
    <li>六種做法裡賺最多的是：單價 ${P[bestPlan.i]} 元、${bestPlan.promo ? '辦試飲' : '不辦試飲'}，賺 ${bestPlan.profit} 元。</li>
    <li>委託：${done ? `<span class="ok">完成！李阿姨多給 $${REWARD}，信用 +1★</span>` : `<span class="ng">沒有完成</span>（目標是賺 ${V.target} 元）`}</li></ul>
    <h3>你的預測</h3><p>收入最多的單價：你猜 ${P[st.pred]} 元　${st.pred === BEST ? '<span class="ok">✔ 答對了</span>' : `<span class="ng">✘ 實際是 ${P[BEST]} 元</span>`}</p>
    ${G.scaf.help.length ? `<p class="sim">這一關你按了 ${G.scaf.help.length} 次「求助」。</p>` : ''}
    <p class="sim">價格、需求、費用都是本局模擬假設，不是真實市場數據。</p>`,
  question: '單價訂得越高，收入一定越多嗎？',
  options: [
    { v: 'A', label: '不一定：收入＝單價×實際賣出，實際賣出要看需求和庫存哪個比較少' },
    { v: 'B', label: '一定，因為每台斤賣得比較貴' },
    { v: 'C', label: '不一定，收入就是賺到的錢，要看花了多少' },
  ],
  correct: 'A',
  ok: `價格板上單價越高，需求越少。${P[0]} 元時需求 ${D[0]} 台斤，可是庫存只有 ${V.stock} 台斤，只能賣 ${sold0(0)} 台斤；${P[2]} 元時只賣得出 ${sold0(2)} 台斤。收入要用「實際賣出」來算。`,
  ng: `回頭看試算表：${P[2]} 元最貴，收入卻是 ${rev0(2)} 元，比 ${P[BEST]} 元的 ${rev0(BEST)} 元少。另外，「收入」和「賺的錢」不一樣，賺的錢還要扣掉花費。`,
});
