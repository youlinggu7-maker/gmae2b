// 第三關｜高溫製茶坊：百分率、部分量、成本
// 數學：可以賣的量＝總量×比例（70×80%＝56）。把總量平均分成 10 盤，80%＝10 盤中的 8 盤。
// 所有比例、價格、設備效果都是遊戲模擬假設。
import { THREE, createGame, makeVariant } from './core.js';
import { installScaffold } from './scaffold.js';

// 三種語言版本；數字每次重新產生。
// 條件：總量是 10 的倍數（才能平均分成 10 盤）；可以賣 60～80%（壞盤 2～4 盤）；
//       設備費和「多賣的錢」至少差 50 元，一半的題目划算、一半不划算。
const genL3 = R => {
  const total = R.pick([40, 50, 60, 70, 80, 90]), pct = R.pick([60, 70, 80]), pct2 = Math.min(90, pct + R.pick([10, 20]));
  const price = R.pick([40, 50, 60, 70, 80, 90]);
  const extraY = total / 10 * (pct2 - pct) / 10 * price;
  const worth = R() < .5;
  const cost = worth ? extraY - 50 * R.int(1, 3) : extraY + 50 * R.int(1, 3);
  // 總量和百分率的數字不能一樣（不然分不出學生是不是把 % 當成台斤）
  if (cost < 100 || cost === price || total === pct || total - total * pct / 100 === pct) return null;
  return { total, pct, pct2, price, cost, x: R.int(3, 9) };
};
const TEMPLATES = [
  { id: 'L3-V1-direct', base: { total: 70, pct: 80, pct2: 90, price: 50, cost: 300, x: 5 }, gen: genL3,
    make: n => ({ sentences: [
      { t: `王師傅今天早上 ${n.x} 點就起床了。`, rel: false },
      { t: `這批茶菁一共 ${n.total} 台斤。`, rel: true, role: 'total' },
      { t: `依照本局模擬設定，現在又熱又濕，只有 ${n.pct}% 能做成可以賣的茶。`, rel: true, role: 'pct' },
      { t: '製茶坊是爺爺那一代蓋的。', rel: false },
      { t: `做好的茶，每台斤可以賣 ${n.price} 元。`, rel: true, role: 'price' },
    ],
    task: `請幫我算算可以賣幾台斤，再決定要不要花 ${n.cost} 元裝除濕通風機。`,
    cards: [`${n.total} 台斤`, `${n.pct}%`, `${n.price} 元`, `${n.x} 點`, `${n.cost} 元`].map(v => [v, v]) }) },
  { id: 'L3-V2-reverse', base: { total: 60, pct: 70, pct2: 80, price: 60, cost: 400, x: 6 }, gen: genL3,
    make: n => ({ sentences: [
      { t: `依照本局模擬設定，這種天氣做的茶，有 ${100 - n.pct}% 會做壞、不能賣。`, rel: true, role: 'pct' },
      { t: '茶菁是昨天下午採的。', rel: false },
      { t: `這批茶菁一共 ${n.total} 台斤。`, rel: true, role: 'total' },
      { t: `做好的茶，每台斤可以賣 ${n.price} 元。`, rel: true, role: 'price' },
      { t: `來採茶的阿姨有 ${n.x} 位。`, rel: false },
    ],
    task: `可以賣的茶有幾台斤？要不要花 ${n.cost} 元裝除濕通風機？`,
    cards: [`${n.total} 台斤`, `${100 - n.pct}%`, `${n.pct}%`, `${n.price} 元`, `${n.x} 位`, `${n.cost} 元`].map(v => [v, v]) }) },
  { id: 'L3-V3-condition-first', base: { total: 50, pct: 80, pct2: 90, price: 80, cost: 300, x: 3 }, gen: genL3,
    make: n => ({ sentences: [
      { t: `依照本局模擬設定，這種溫度和濕度下，做好的茶只有 ${n.pct}% 可以賣。`, rel: true, role: 'pct' },
      { t: `可以賣的茶，每台斤賣 ${n.price} 元。`, rel: true, role: 'price' },
      { t: `師傅養的狗叫小黑，今年 ${n.x} 歲。`, rel: false },
      { t: `今天採回來的茶菁有 ${n.total} 台斤。`, rel: true, role: 'total' },
    ],
    task: `可以賣幾台斤？要不要花 ${n.cost} 元裝除濕通風機？`,
    cards: [`${n.total} 台斤`, `${n.pct}%`, `${n.price} 元`, `${n.x} 歲`, `${n.cost} 元`].map(v => [v, v]) }) },
];
const V = makeVariant(3, TEMPLATES);
const PER = V.total / 10, GOOD = V.pct / 10, SELL = PER * GOOD;
const GOOD2 = V.pct2 / 10, EXTRA = PER * (GOOD2 - GOOD), EXTRA_Y = EXTRA * V.price, WORTH = EXTRA_Y > V.cost;
const BAD_AT = { 1: [6], 2: [3, 8], 3: [2, 5, 8], 4: [1, 3, 6, 8] };
const FEE = 600, REWARD = 400;

const G = await createGame({
  level: 3, title: '高溫製茶坊', season: '第 2 年・夏', env: 'assets/workshop_env.glb',
  intro: '<p>夏天又熱又濕，王師傅的製茶坊有一批茶菁要做成茶。幫他算一算能賣多少，再決定要不要買新設備。</p>',
  camera: { pos: [-1.4, 4.6, 5.4], target: [-3.6, 1.0, -2.4], minD: 5, maxD: 14, shift: .13, minPolar: .5, maxPolar: 1.25 },
  farmerStart: { x: .6, y: 0, z: 1.8 },
});
installScaffold(G);
const { scene, AU, TL, S } = G;
G.variant = V.tag; G.V = V;
const st = G.st = { pred: null, data: null, table: null, table2: null, decision: null, scaffold: G.scaf };
const gauges = h => G.hudx(`<div class="chip tile">🌡 33°C</div><div class="chip tile" style="color:${h > 75 ? '#d9534f' : ''}">💧 濕度 ${h}%</div>`);
gauges(85);

// ---------------- 茶菁簍與托盤 ----------------
const leafMat = () => G.std('#4f9a6c');
const baskets = [[-1.6, -1.6], [-1.0, -2.2], [-2.0, -2.4]].map(([x, z]) => {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), leafMat()); m.scale.set(1, .45, 1); m.position.set(x, .58, z); m.castShadow = true; scene.add(m); return m;
});
const RACK = [-5.6, -3.0], SHELF = [.35, .75, 1.15, 1.55, 1.95];
const trays = [];
for (let i = 0; i < 10; i++) {
  const g = new THREE.Group(); g.position.set(RACK[Math.floor(i / 5)], SHELF[i % 5], -4.05); g.visible = false; scene.add(g);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(.44, .4, .06, 18), G.std('#c9ae6a')); plate.position.y = .03; plate.castShadow = true; g.add(plate);
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(.36, 1), leafMat()); leaf.scale.set(1, .16, 1); leaf.position.y = .09; g.add(leaf);
  const x = G.label('✗', { size: .75, color: '#d9534f', w: 96 }); x.position.set(g.position.x + .55, g.position.y + .2, -3.55); x.visible = false;
  trays.push({ g, leaf, x, good: true });
}
const rackLbl = RACK.map(x => { const l = G.label('', { size: .6, w: 320 }); l.position.set(x, 2.65, -4.0); return l; });
// 除濕通風機（裝了才出現）
const unit = new THREE.Group(); unit.position.set(-4.3, 2.75, -4.82); unit.visible = false; scene.add(unit);
const ub = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .22), G.std('#296ca3')); unit.add(ub);
const blades = new THREE.Group(); blades.position.z = .13; unit.add(blades);
for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .1, .02), G.std('#e5e6f5')); b.rotation.z = k * Math.PI / 4; blades.add(b); }
let spin = 0; G.onFrame(dt => { blades.rotation.z += dt * spin; });

function setGood(i, good) {
  const t = trays[i]; t.good = good;
  t.leaf.material.color.set(good ? '#4f9a6c' : '#5a3a22'); t.x.visible = !good;
}
async function fillTrays() {
  G.F.busy = true;
  await G.walk([{ x: -1.2, y: 0, z: -.7 }]); G.setPose('pick'); await G.wait(.4);
  await G.walk([{ x: -1.6, y: 0, z: -3.1 }]); G.setPose('pick');
  for (let i = 0; i < 10; i++) {
    const t = trays[i]; setGood(i, true); t.g.visible = true; t.g.scale.setScalar(.01); AU.tray();
    baskets.forEach(b => b.scale.set(1 - i * .08, .45 - i * .03, 1 - i * .08));
    await G.tween(.22, k => t.g.scale.setScalar(Math.max(.01, G.ease(k))));
  }
  baskets.forEach(b => b.visible = false);
  rackLbl.forEach(l => l.setText(`每盤 ${PER} 台斤`));
  G.setPose('front'); G.F.busy = false;
}
// 揉捻：一盤一拍；不合格的盤變褐色、打叉，而且不出聲
async function rollAll(goodCount) {
  const bad = BAD_AT[10 - goodCount] || [];
  G.F.busy = true; G.setPose('observe');
  for (let i = 0; i < 10; i++) {
    const t = trays[i], good = !bad.includes(i);
    AU.roll(i, good);
    await G.tween(.42, k => { t.g.scale.set(1 + .25 * Math.sin(Math.PI * k), 1 - .3 * Math.sin(Math.PI * k), 1 + .25 * Math.sin(Math.PI * k)); if (k > .5 && !good) setGood(i, false); });
    t.g.scale.setScalar(1);
  }
  G.setPose('front'); G.F.busy = false;
  G.log('roll', { good: goodCount, bad });
}

// ---------------- 帳本 ----------------
const L = { b1: {}, b2: {} };
function ledger() {
  const c = v => v === undefined ? '<td class="q">?</td>' : `<td>${v}</td>`;
  G.goal(`<div class="k">王師傅的製茶紀錄</div>
    <table class="dtable"><tr><th></th><th>每盤</th><th>合格盤數</th><th>可以賣</th></tr>
    <tr><th>第一批</th>${c(L.b1.per)}${c(L.b1.good)}${c(L.b1.sell)}</tr>
    <tr><th>第二批</th>${c(L.b2.per)}${c(L.b2.good)}${c(L.b2.sell)}</tr></table>
    <div class="sim">單位：台斤。比例、價格、設備效果都是本局模擬假設。</div>`);
}

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const distractors = G.distractorsMarked(V.sentences), mis = [];
  if (st.pred === V.pct) mis.push('pct_as_amount');
  if (st.pred === V.total - SELL) mis.push('loss_confusion');
  if (st.pred === V.total) mis.push('ignore_pct');
  if (st.data && st.data.firstWrong.length) mis.push('object_slot');
  if (st.table && st.table.tries > 1) mis.push('table_error');
  if (st.decision && (st.decision === 'buy') !== WORTH) mis.push('decision_mismatch');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!st.decision && (st.decision === 'buy') === WORTH, reflect, reflect_correct: reflect === 'A',
    misconceptions: mis.join(';'),
    extra: JSON.stringify({ pred: st.pred, data: st.data, table: st.table, table2: st.table2, decision: st.decision, scaffold_restored: G.scaf.restored }),
  };
};

// ================= 關卡流程 =================
await G.started;
await G.read({
  owner: '王師傅', sentences: V.sentences, task: V.task,
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」說的是<b>茶</b>的數量嗎？${/\d/.test(extra[0].t) ? '有數字不一定是我們要的資料喔。' : ''}`;
    const r = missing[0].role;
    return r === 'total' ? '還少一句：哪一句說了<b>茶菁一共有多少</b>？' : r === 'pct' ? '還少一句：哪一句說了有<b>多少比例</b>可以賣（或不能賣）？' : '還少一句：哪一句說了茶<b>一台斤賣多少錢</b>？';
  },
});

// 資料卡（給框架）
G.setPhase('data');
G.say('把委託帖裡的數量，放進對的格子。每個數量說的是<b>誰</b>？<b>單位</b>是什麼？');
const cardOf = id => V.cards.find(c => c[0] === id);
const pctCard = V.cards.find(c => c[1] === V.pct + '%')[0];
st.data = await G.dataCards({
  step: 'data', title: '整理委託帖的資料', mode: 'frame',
  slots: [
    { k: 'total', label: '茶菁總量', unit: '台斤', answer: V.cards.find(c => c[1] === V.total + ' 台斤')[0], num: V.total },
    { k: 'pct', label: '可以賣的比例', unit: '%', answer: pctCard, num: V.pct },
    { k: 'price', label: '每台斤售價', unit: '元', answer: V.cards.find(c => c[1] === V.price + ' 元')[0], num: V.price },
  ],
  cards: V.cards.map(([v, label]) => ({ v, label })),
  hint: (wrong) => {
    const k = wrong[0].k;
    if (k === 'pct' && V.cards.some(c => c[1] === (100 - V.pct) + '%')) return `${100 - V.pct}% 是<b>做壞、不能賣</b>的。那<b>可以賣</b>的是百分之幾？`;
    return k === 'total' ? '茶菁<b>一共</b>有多少？單位是台斤。' : k === 'pct' ? '「可以賣的比例」是一個百分比（%）。' : '「每台斤售價」的單位是元。設備的錢不是茶的售價喔。';
  },
});
void cardOf;

// 預測
G.setPhase('predict');
G.say('先猜一猜，等一下做茶時驗證。猜錯沒關係！');
const pOpts = [...new Set([SELL, V.pct, V.total - SELL, V.total])].sort((a, b) => a - b);
const p1 = await G.choose({ groups: [{ k: 'p', q: '依照委託帖，這批茶大約可以賣幾台斤？', opts: pOpts.map(v => ({ v, label: `${v} 台斤` })) }], okText: '猜好了，開始做茶' });
st.pred = p1.p; G.log('predict', { v: p1.p, correct: SELL });

// 第一批：分盤＋揉捻
G.setPhase('batch', 'b1');
G.say(`把 ${V.total} 台斤茶菁<b>平均</b>分到 10 個托盤，放上烘架。`);
await G.button('開始分盤 🧺');
await fillTrays();
G.say(`10 個托盤，每盤 ${PER} 台斤。接著揉捻：一盤一拍，<b>聽</b>聽看有幾拍。`);
await G.button('開始揉捻 ♪');
await rollAll(GOOD);
G.say('有些盤子因為濕度太高，做壞了（褐色、打叉），那幾拍<b>沒有聲音</b>。把結果記下來。');
ledger();
G.setPhase('table', 'b1');
st.table = await G.fillTable({
  step: 'table1', title: '第一批的紀錄',
  rows: [
    { k: 'per', label: '每盤幾台斤？', unit: '台斤', answer: PER },
    { k: 'good', label: '合格的有幾盤？', unit: '盤', answer: GOOD },
    { k: 'sell', label: '可以賣幾台斤？', unit: '台斤', answer: SELL, opts: [...new Set([SELL, V.pct, V.total - SELL, V.total])].sort((a, b) => a - b) },
  ],
  hint: wrong => {
    const k = wrong[0].k;
    return k === 'per' ? `${V.total} 台斤平均分成 10 盤，一盤是多少？` : k === 'good' ? '數一數沒有打叉的盤子。' : '合格的盤數 × 每盤的台斤數＝？';
  },
});
L.b1 = { per: PER, good: GOOD, sell: SELL }; ledger();
G.say(`對！${V.total} 台斤的 ${V.pct}%，就是 10 盤中的 ${GOOD} 盤：${GOOD}×${PER}＝<b>${SELL} 台斤</b>。`);
AU.goal(); await G.wait(1.8);

// 決策：要不要裝設備
G.setPhase('decide');
G.say(`依照本局模擬設定，裝了除濕通風機（$${V.cost}），可以賣的比例會變成 <b>${V.pct2}%</b>。先算算看，划不划算？`);
st.table2 = await G.fillTable({
  step: 'table2', title: `裝了設備以後（可以賣 ${V.pct2}%）`,
  rows: [
    { k: 'good2', label: '合格的會有幾盤？', unit: '盤', answer: GOOD2 },
    { k: 'extra', label: '比原來多賣幾台斤？', unit: '台斤', answer: EXTRA },
    { k: 'extraY', label: '多賣的茶值多少元？', unit: '元', answer: EXTRA_Y, opts: [...new Set([EXTRA_Y, V.cost, EXTRA * 10, SELL * V.price])].sort((a, b) => a - b) },
  ],
  note: `設備要花 $${V.cost}。`,
  hint: wrong => {
    const k = wrong[0].k;
    return k === 'good2' ? `${V.pct2}% 就是 10 盤中的幾盤？` : k === 'extra' ? `多了幾盤合格？每盤 ${PER} 台斤。` : `多賣的台斤數 × 每台斤 ${V.price} 元＝？`;
  },
});
const dec = await new Promise(res => {
  let sel = null;
  const draw = () => {
    const p = G.panel(`<div class="q">多賣的茶值 $${EXTRA_Y}，設備要 $${V.cost}。要不要裝？</div>
      <div class="cards">
        <button class="card2 ${sel === 'buy' ? 'on' : ''}" data-v="buy"><b>裝除濕通風機</b><small>花費 $${V.cost}</small><br>第二批可以賣 ${V.pct2}%</button>
        <button class="card2 ${sel === 'skip' ? 'on' : ''}" data-v="skip"><b>先不要裝</b><small>花費 $0</small><br>第二批還是 ${V.pct}%</button></div>
      <div class="note">效果是本局模擬假設。</div>
      <button class="btn" id="decOk" ${sel ? '' : 'disabled'}>決定</button>`);
    p.onclick = e => {
      const b = e.target.closest('.card2'); if (b) { sel = b.dataset.v; AU.tick(); G.log('choose', { k: 'decision', v: sel }); draw(); }
      if (e.target.id === 'decOk' && sel) { G.panel(''); res(sel); }
    };
  };
  draw();
});
st.decision = dec; G.log('decision', { v: dec, worth: WORTH });
const buy = dec === 'buy';
if (buy) {
  G.F.busy = true; await G.walk([{ x: -1.6, y: 0, z: -3.1 }]); G.setPose('pick');
  unit.visible = true; AU.fan(); spin = 8;
  await G.tween(1.2, k => unit.scale.setScalar(Math.max(.01, G.ease(k))));
  gauges(65); G.setPose('front'); G.F.busy = false;
}

// 第二批
G.setPhase('batch', 'b2');
G.say(buy ? '通風機轉起來了，濕度降到 65%。做第二批茶！' : '沒有裝設備，濕度還是很高。做第二批茶！');
await G.button('揉捻第二批 ♪');
trays.forEach((t, i) => setGood(i, true));
const g2 = buy ? GOOD2 : GOOD;
await rollAll(g2);
L.b2 = { per: PER, good: g2, sell: PER * g2 }; ledger();

// 結果
const done = buy === WORTH;
S.money += FEE + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD();
TL.setState({ done });
const masterGain = PER * g2 * V.price - (buy ? V.cost : 0);
G.log('result', { decision: dec, worth: WORTH, commission: done, sell1: SELL, sell2: PER * g2 });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '王師傅：算得真清楚！謝謝你。回答 IRIS 的問題吧。' : '王師傅：嗯……這樣好像不太划算。下次再算一次看看？');
const verdict = WORTH ? `多賣的 $${EXTRA_Y} 比設備費 $${V.cost} 多，<b>裝了划算</b>` : `多賣的 $${EXTRA_Y} 比設備費 $${V.cost} 少，<b>裝了不划算</b>`;
G.result({
  title: '製茶坊的帳本', done,
  body: `<ul>
    <li>第一批：${V.total} 台斤的 ${V.pct}% ＝ 10 盤中的 ${GOOD} 盤 ＝ <b>${SELL} 台斤</b>可以賣。</li>
    <li>設備：${verdict}。你選了「${buy ? '裝除濕通風機' : '先不要裝'}」。</li>
    <li>第二批可以賣 <b>${PER * g2} 台斤</b>，王師傅這批的收入扣掉設備費是 $${masterGain.toLocaleString()}。</li>
    <li>委託：${done ? `<span class="ok">完成！王師傅付你 $${FEE}，再多給 $${REWARD}，信用 +1★</span>` : `<span class="ng">沒有完成</span>（王師傅付你工錢 $${FEE}）`}</li></ul>
    <h3>你的預測</h3><p>你猜可以賣 ${st.pred} 台斤　${st.pred === SELL ? '<span class="ok">✔ 答對了</span>' : `<span class="ng">✘ 實際是 ${SELL} 台斤</span>`}</p>
    ${done ? '' : '<p>按「再玩一次」，先算出多賣的茶值多少錢，再和設備費比一比。</p>'}
    <p class="sim">比例、價格、設備效果都是本局模擬假設，不代表真實製茶數據。</p>`,
  question: `「${V.total} 台斤的茶菁，${V.pct}% 可以賣」是什麼意思？`,
  options: [
    { v: 'A', label: `${V.total} 台斤平均分成 10 份，其中 ${GOOD} 份可以賣` },
    { v: 'B', label: `可以賣 ${V.pct} 台斤` },
    { v: 'C', label: `有 ${V.pct}% 的茶做壞了` },
  ],
  correct: 'A',
  ok: `${V.pct}% 是「全部的 100 份裡占 ${V.pct} 份」，也就是 10 份中的 ${GOOD} 份。${V.total} 台斤分成 10 份，每份 ${PER} 台斤，${GOOD} 份就是 ${SELL} 台斤。`,
  ng: `回頭看托盤：${V.total} 台斤分成 10 盤，${V.pct}% 是其中幾盤？${V.pct}% 說的是「比例」，不是台斤數。`,
});
