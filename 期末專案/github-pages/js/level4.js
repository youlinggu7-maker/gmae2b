// 第四關｜茶葉分裝：商不變
// 數學：總量和盒數變成同樣的倍數時，每盒的量不變（12÷3＝24÷6）；兩者「增加一樣多」時就不一定（18÷9＝2）。
import { THREE, createGame, makeVariant } from './core.js';
import { installScaffold } from './scaffold.js';

// 三種語言版本；數字每次重新產生。
// 條件：每盒 3～5 台斤；這週總量和盒數是上週的 2 或 3 倍（盒數 ≤12、總量 ≤40，桌上排得下）；
//       反例「總量和盒數都多 add」時，每盒剛好是整數而且和上週不一樣（add＝n1×(每盒−q)÷(q−1)）。
const genL4 = R => {
  const per = R.int(3, 5), n1 = R.int(2, 5), k = R.pick([2, 3]);
  const t1 = per * n1, n2 = n1 * k, t2 = t1 * k;
  if (n2 > 12 || t2 > 40) return null;
  const adds = [];
  for (let q = 2; q < per; q++) { const add = n1 * (per - q) / (q - 1); if (Number.isInteger(add) && add >= 2 && n1 + add <= 12 && t1 + add <= 40 && add !== n2 - n1) adds.push(add); }
  if (!adds.length) return null;
  return { t1, n1, t2, n2, add: R.pick(adds), x: R.int(2, 9) };
};
const TEMPLATES = [
  { id: 'L4-V1-direct', base: { t1: 12, n1: 3, t2: 24, n2: 6, add: 6, x: 40 }, gen: R => { const n = genL4(R); return n && { ...n, x: n.x * 10 }; },
    make: n => ({ sentences: [
      { t: `上週我把 ${n.t1} 台斤茶葉平均裝成 ${n.n1} 盒。`, rel: true, role: 'w1' },
      { t: '盒子上要貼紅色的標籤。', rel: false },
      { t: `這週茶行訂了 ${n.t2} 台斤，也要平均裝，裝成 ${n.n2} 盒。`, rel: true, role: 'w2' },
      { t: `茶行老闆開車 ${n.x} 分鐘才到。`, rel: false },
    ],
    slots: [['w1t', '上週總量', `${n.t1} 台斤`, n.t1], ['w1n', '上週盒數', `${n.n1} 盒`, n.n1], ['w2t', '這週總量', `${n.t2} 台斤`, n.t2], ['w2n', '這週盒數', `${n.n2} 盒`, n.n2]],
    extra: [`${n.x} 分鐘`] }) },
  { id: 'L4-V2-reverse', base: { t1: 15, n1: 5, t2: 30, n2: 10, add: 5, x: 2 }, gen: genL4,
    make: n => ({ sentences: [
      { t: `這週茶行訂了 ${n.t2} 台斤，要平均裝成 ${n.n2} 盒。`, rel: true, role: 'w2' },
      { t: '新的標籤是阿美畫的。', rel: false },
      { t: `上週是把 ${n.t1} 台斤平均裝成 ${n.n1} 盒。`, rel: true, role: 'w1' },
      { t: `包裝桌有 ${n.x} 張。`, rel: false },
    ],
    slots: [['w1t', '上週總量', `${n.t1} 台斤`, n.t1], ['w1n', '上週盒數', `${n.n1} 盒`, n.n1], ['w2t', '這週總量', `${n.t2} 台斤`, n.t2], ['w2n', '這週盒數', `${n.n2} 盒`, n.n2]],
    extra: [`${n.x} 張`] }) },
  { id: 'L4-V3-unknown', base: { t1: 16, n1: 4, t2: 32, n2: 8, add: 8, x: 3 }, gen: R => { const n = genL4(R); return n && { ...n, x: (n.x % 5) + 1 }; },
    make: n => ({ perGiven: true, sentences: [
      { t: `上週裝了 ${n.n1} 盒，每盒都是 ${n.t1 / n.n1} 台斤。`, rel: true, role: 'w1' },
      { t: '倉庫的門漆成綠色。', rel: false },
      { t: `這週要把 ${n.t2} 台斤平均裝成 ${n.n2} 盒。`, rel: true, role: 'w2' },
      { t: `今天是星期 ${n.x}。`, rel: false },
    ],
    slots: [['w1p', '上週每盒', `${n.t1 / n.n1} 台斤`, n.t1 / n.n1], ['w1n', '上週盒數', `${n.n1} 盒`, n.n1], ['w2t', '這週總量', `${n.t2} 台斤`, n.t2], ['w2n', '這週盒數', `${n.n2} 盒`, n.n2]],
    extra: [`星期 ${n.x}`] }) },
];
const V = makeVariant(4, TEMPLATES);
const PER = V.t1 / V.n1, T3 = V.t1 + V.add, N3 = V.n1 + V.add, PER3 = T3 / N3;
const FEE = 600, REWARD = 400, RETURN_FEE = 50;

const G = await createGame({
  level: 4, title: '茶葉分裝', season: '第 2 年・秋', env: 'assets/workshop_env.glb',
  intro: '<p>茶行的黃老闆每週都來訂茶。每一盒都要裝得一樣重，不然會被退貨。幫製茶坊把茶葉平均分裝！</p>',
  camera: { pos: [3.4, 4.6, 5.0], target: [4.2, .85, -1.6], minD: 4.5, maxD: 12, shift: .13, minPolar: .5, maxPolar: 1.25 },
  farmerStart: { x: 1.0, y: 0, z: 1.6 },
});
installScaffold(G);
const { scene, AU, TL, S, $ } = G;
G.variant = V.tag; G.V = V;
const st = G.st = { data: null, pred: null, returns: 0, times: null, timesTries: 0, expr: null, exprTries: 0, counterPred: null, packs: [] };

// ---------------- 包裝桌：茶包堆、紙盒 ----------------
const TOP = .95, PILE_Z = -2.45;
const packGeo = new THREE.BoxGeometry(.16, .12, .16), packMat = G.std('#5f9a6c');
const boxMat = G.std('#c8a678'), boxIn = G.std('#a8865f');
let pile = [], boxes = [];
function clearTable() {
  for (const p of pile) scene.remove(p);
  for (const b of boxes) { scene.remove(b.g); b.lbl.setText(''); scene.remove(b.lbl); b.packs.forEach(p => scene.remove(p)); }
  pile = []; boxes = [];
}
function pilePos(i) { const c = i % 12, l = Math.floor(i / 12); return new THREE.Vector3(2.0 + c * .38, TOP + .06 + l * .125, PILE_Z + (l % 2) * .04); }
function packPos(b, k) { const l = Math.floor(k / 4), q = k % 4; return new THREE.Vector3(b.x + (q % 2 ? .1 : -.1), TOP + .07 + l * .125, b.z + (q > 1 ? .1 : -.1)); }
function setup(total, n) {
  clearTable();
  for (let i = 0; i < total; i++) { const m = new THREE.Mesh(packGeo, packMat); m.position.copy(pilePos(i)); m.castShadow = true; scene.add(m); pile.push(m); }
  const perRow = n > 6 ? Math.ceil(n / 2) : n, sp = Math.min(.8, 4.6 / perRow);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow), col = i % perRow, rowN = row ? n - perRow : perRow;
    const x = 4.2 + (col - (rowN - 1) / 2) * sp, z = n > 6 ? (row ? -.95 : -1.75) : -1.3;
    const g = new THREE.Group(); g.position.set(x, TOP, z); scene.add(g);
    const w = Math.min(.6, sp - .08), d = .5, h = .17;
    const bot = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), boxIn); bot.position.y = .015; g.add(bot);
    for (const [px, pz, sx, sz] of [[0, -d / 2, w, .03], [0, d / 2, w, .03], [-w / 2, 0, .03, d], [w / 2, 0, .03, d]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), boxMat); m.position.set(px, h / 2, pz); m.castShadow = true; g.add(m);
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w + .1, .6, d + .1), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = .3; g.add(hit);
    const lbl = G.label('0', { size: .42, w: 200 }); lbl.position.set(x, TOP + .78, z + .1);
    const b = { i, x, z, g, hit, lbl, packs: [] }; hit.userData.box = b; boxes.push(b);
  }
}
function drawLabel(b) { b.lbl.setText(`${b.packs.length} 台斤`); }
async function put(b) {
  if (!pile.length) { G.toast('茶葉都分完了', '#296ca3'); return false; }
  const m = pile.pop(), from = m.position.clone(), to = packPos(b, b.packs.length);
  b.packs.push(m); drawLabel(b); AU.drop(b.packs.length);
  G.tween(.25, k => { m.position.lerpVectors(from, to, k); m.position.y += Math.sin(Math.PI * k) * .35; });
  return true;
}
function resetPack() {
  const all = boxes.flatMap(b => b.packs);
  for (const b of boxes) { b.packs = []; drawLabel(b); }
  for (const m of all) { m.position.copy(pilePos(pile.length)); pile.push(m); }
  AU.tick(); G.log('pack_reset');
}

let packActive = false;
G.onHover(e => packActive && !!G.pick(e, boxes.map(b => b.hit)));
// 分裝：直到每盒一樣重而且茶葉分完
function pack(total, n, stage) {
  return new Promise(async res => {
    setup(total, n); boxes.forEach(drawLabel);
    G.F.busy = true; await G.walk([{ x: 4.2, y: 0, z: .45 }]); G.setPose('pick'); G.F.busy = false;
    let returns = 0, active = true;
    const tap = e => {
      if (!active) return false;
      const h = G.pick(e, boxes.map(b => b.hit)); if (!h) return false;
      put(h.object.userData.box); G.log('pack_put', { stage, box: h.object.userData.box.i });
      return true;
    };
    G.tapHandlers.unshift(tap);
    packActive = true;
    const panel = () => G.panel(`<div class="q">${total} 台斤平均裝進 ${n} 盒</div>
      <div class="note">點盒子放一包（1 台斤），或按「每盒各放一包」。</div>
      <div class="opts"><button class="opt" id="pkRound">每盒各放一包</button><button class="opt" id="pkReset">全部倒回</button><button class="btn" id="pkSeal">封箱交貨</button></div>`);
    const p = panel();
    p.onclick = async e => {
      if (e.target.id === 'pkRound') { for (const b of boxes) { if (!pile.length) break; put(b); } G.log('pack_round', stage); }
      if (e.target.id === 'pkReset') resetPack();
      if (e.target.id !== 'pkSeal') return;
      const counts = boxes.map(b => b.packs.length);
      G.log('pack_seal', { stage, counts, left: pile.length });
      if (pile.length) { AU.wrong(); G.say(`桌上還有 <b>${pile.length} 台斤</b>沒裝。全部都要裝進盒子裡喔。`); return; }
      if (new Set(counts).size > 1) {
        returns++; AU.wrong(); G.toast('茶行退貨：盒子不一樣重！', '#d9534f');
        G.say(`黃老闆：「這幾盒有 ${[...new Set(counts)].join('、')} 台斤，不一樣重，我不收。」把多的移到少的盒子，或全部倒回重來。`);
        return;
      }
      active = false; packActive = false; G.tapHandlers.splice(G.tapHandlers.indexOf(tap), 1);
      G.panel(''); AU.seal(counts[0]); G.toast(`每盒 ${counts[0]} 台斤，交貨！`, '#1f7a4d');
      G.setPose('front');
      st.packs.push({ stage, returns });
      res({ per: counts[0], returns });
    };
  });
}

// ---------------- 帳本 ----------------
const L = {};
function ledger() {
  const r = (k, name) => L[k] ? `<tr><th>${name}</th><td>${L[k].t}</td><td>${L[k].n}</td><td>${L[k].per ?? '<span class="q">?</span>'}</td></tr>` : '';
  G.goal(`<div class="k">分裝紀錄</div>
    <table class="dtable"><tr><th></th><th>總量（台斤）</th><th>盒數</th><th>每盒（台斤）</th></tr>${r('w1', '上週')}${r('w2', '這週')}${r('w3', '下一批')}</table>`);
}

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const distractors = G.distractorsMarked(V.sentences), mis = [];
  if (st.pred === 'more') mis.push('total_only');
  if (st.counterPred === 'same') mis.push('same_add_same_quot');
  if (st.timesTries > 1) mis.push('times_error');
  if (st.exprTries > 1) mis.push('expr_error');
  if (st.returns > 0) mis.push('uneven_pack');
  if (st.data && st.data.firstWrong.length) mis.push('object_slot');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!st.done, reflect, reflect_correct: reflect === 'A', misconceptions: mis.join(';'),
    extra: JSON.stringify({ pred: st.pred, counterPred: st.counterPred, returns: st.returns, timesTries: st.timesTries, expr: st.expr, exprTries: st.exprTries, data: st.data, scaffold_restored: G.scaf.restored }),
  };
};

// ================= 關卡流程 =================
await G.started;
await G.read({
  owner: '黃老闆', sentences: V.sentences, task: '這週每盒裝的茶，和上週一樣多嗎？',
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」和<b>茶葉怎麼裝</b>有關嗎？`;
    return missing[0].role === 'w1' ? '還少一句：<b>上週</b>是怎麼裝的？' : '還少一句：<b>這週</b>要怎麼裝？';
  },
});

// 資料卡（給框架）
G.setPhase('data');
G.say('把數量放進對的格子。注意：哪些是<b>上週</b>的、哪些是<b>這週</b>的？');
const cards = [...V.slots.map(s => ({ v: s[2], label: s[2] })), ...V.extra.map(x => ({ v: x, label: x }))];
st.data = await G.dataCards({
  step: 'data', title: '整理委託帖的資料', mode: 'frame',
  slots: V.slots.map(([k, label, card, num]) => ({ k, label, unit: card.replace(/[\d\s]/g, ''), answer: card, num })),
  cards: cards.sort((a, b) => parseFloat(a.label) - parseFloat(b.label) || a.label.localeCompare(b.label)),
  hint: wrong => {
    const k = wrong[0].k;
    return k.startsWith('w1') ? '<b>上週</b>的數量在哪一句？「台斤」是茶的重量，「盒」是盒子的數量。' : '<b>這週</b>的數量在哪一句？「台斤」是茶的重量，「盒」是盒子的數量。';
  },
});
L.w1 = { t: V.t1, n: V.n1 }; L.w2 = { t: V.t2, n: V.n2 }; ledger();

// 預測（不重複數字）
G.setPhase('predict');
G.say('先猜一猜，等一下分裝時驗證。');
const p1 = await G.choose({ groups: [{ k: 'p', q: '依照委託帖，這週每盒的茶會比上週？', opts: [{ v: 'more', label: '多' }, { v: 'same', label: '一樣' }, { v: 'less', label: '少' }] }], okText: '猜好了，開始分裝' });
st.pred = p1.p; G.log('predict', { stage: 'w2', v: p1.p });

// 上週
G.setPhase('pack', 'w1');
G.say(`先照上週的方法裝：${V.t1} 台斤平均裝進 ${V.n1} 盒。<b>聽</b>：放進去的聲音，音高就是那一盒的重量。`);
const r1 = await pack(V.t1, V.n1, 'w1'); st.returns += r1.returns;
L.w1.per = r1.per; ledger();
await G.wait(.8);
// 這週
G.setPhase('pack', 'w2');
G.say(`換這週：${V.t2} 台斤平均裝進 ${V.n2} 盒。`);
const r2 = await pack(V.t2, V.n2, 'w2'); st.returns += r2.returns;
L.w2.per = r2.per; ledger();
G.say(`每盒都是 <b>${PER} 台斤</b>，和上週一樣！封箱的聲音也是同一個音。`);
await G.wait(1.6);

// 判讀條件（給框架）
G.setPhase('times');
const tOpts = [1, 2, 3, 4].map(v => ({ v, label: `${v} 倍` }));
const k2 = V.t2 / V.t1;
while (true) {
  st.timesTries++;
  const a = await G.choose({
    groups: [
      { k: 't', q: `總量：${V.t1} 台斤 → ${V.t2} 台斤，變成幾倍？`, opts: tOpts },
      { k: 'n', q: `盒數：${V.n1} 盒 → ${V.n2} 盒，變成幾倍？`, opts: tOpts },
      { k: 'p', q: '所以每盒的茶？', opts: [{ v: 'same', label: '一樣' }, { v: 'x', label: `也變成 ${k2} 倍` }, { v: 'half', label: '變一半' }] },
    ],
  });
  G.log('times_answer', { ...a, try: st.timesTries });
  if (a.t === k2 && a.n === k2 && a.p === 'same') { AU.goal(); st.times = a; break; }
  AU.wrong();
  if (st.timesTries >= 2) { G.log('scaffold_restored', { step: 'times', from: 'frame', to: 'guided' }); G.scaf.restored.push('times:frame>guided'); }
  G.say(st.timesTries >= 2 ? `${V.t1}×${k2}＝${V.t2}，${V.n1}×${k2}＝${V.n2}：總量和盒數都變成 <b>${k2} 倍</b>。每盒的茶看分裝結果：${PER} 台斤和 ${PER} 台斤。再選一次。`
    : a.t !== k2 || a.n !== k2 ? '想一想：幾乘以幾會變成新的數？' : '看帳本：兩次每盒各是幾台斤？');
}
G.say(`對！總量和盒數<b>都變成 ${k2} 倍</b>，每盒的茶就一樣多。`);

// 算式（給框架）
const EX = [
  { v: 'A', label: `${V.t1}÷${V.n1}＝${V.t2}÷${V.n2}` }, { v: 'B', label: `${V.t1}÷${V.n1}＝${V.t2}÷${V.n1}` },
  { v: 'C', label: `${V.t1}×${V.n1}＝${V.t2}×${V.n2}` }, { v: 'D', label: `${V.t2}－${V.t1}＝${V.n2}－${V.n1}` },
];
while (true) {
  st.exprTries++;
  const a = await G.choose({ groups: [{ k: 'e', q: '哪一個算式能說明「兩次每盒一樣多」？', opts: EX }] });
  G.log('expr_answer', { v: a.e, try: st.exprTries });
  if (a.e === 'A') { st.expr = a.e; AU.goal(); break; }
  AU.wrong();
  G.say(a.e === 'B' ? `這週是裝成 ${V.n2} 盒，不是 ${V.n1} 盒喔。` : a.e === 'C' ? '平均分裝，每盒的量要用<b>除法</b>算。' : '這是兩個數各增加多少，不是每盒的量。每盒的量要用除法算。');
}
G.say(`${V.t1}÷${V.n1}＝${V.t2}÷${V.n2}＝${PER}。被除數和除數乘以同一個數，商不變。`);
await G.wait(1.6);

// 反例：總量和盒數「增加一樣多」
G.setPhase('predict', 'counter');
L.w3 = { t: T3, n: N3 }; ledger();
G.say('黃老闆又來了！');
const p3 = await G.choose({ groups: [{ k: 'c', q: `下一批是 ${T3} 台斤，要平均裝成 ${N3} 盒（總量和盒數都比上週<b>多 ${V.add}</b>）。每盒會和上週一樣嗎？`, opts: [{ v: 'same', label: '一樣' }, { v: 'diff', label: '不一樣' }] }], okText: '猜好了，開始分裝' });
st.counterPred = p3.c; G.log('predict', { stage: 'counter', v: p3.c });
G.setPhase('pack', 'w3');
const r3 = await pack(T3, N3, 'w3'); st.returns += r3.returns;
L.w3.per = r3.per; ledger();
G.say(`每盒只有 <b>${PER3} 台斤</b>，和上週的 ${PER} 台斤不一樣！總量和盒數<b>增加一樣多</b>，每盒的量不一定不變。`);
await G.wait(1.8);

// 結果
const done = st.returns <= 1 && (st.timesTries === 1 || st.counterPred === 'diff');
st.done = done;
S.money += Math.max(0, FEE - RETURN_FEE * st.returns) + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD(); TL.setState({ done });
G.log('result', { commission: done, returns: st.returns });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '黃老闆：每盒都一樣重，下次還找你！回答 IRIS 的問題吧。' : '黃老闆：今天的貨退了好幾次……下次再加油。');
G.result({
  title: '分裝帳本', done,
  body: `<ul>
    <li>上週 ${V.t1}÷${V.n1}＝<b>${PER}</b>，這週 ${V.t2}÷${V.n2}＝<b>${PER}</b>：總量和盒數都變成 ${k2} 倍，每盒一樣。</li>
    <li>下一批 ${T3}÷${N3}＝<b>${PER3}</b>：總量和盒數都多 ${V.add}，每盒就不一樣了。</li>
    <li>被退貨 ${st.returns} 次${st.returns ? `（每次運費 $${RETURN_FEE}）` : ''}。</li>
    <li>委託：${done ? `<span class="ok">完成！工錢 $${FEE - RETURN_FEE * st.returns}，黃老闆多給 $${REWARD}，信用 +1★</span>` : `<span class="ng">沒有完成</span>（工錢 $${Math.max(0, FEE - RETURN_FEE * st.returns)}）`}</li></ul>
    <h3>你的預測</h3>
    <p>這週每盒：你猜「${{ more: '多', same: '一樣', less: '少' }[st.pred]}」　${st.pred === 'same' ? '<span class="ok">✔ 答對了</span>' : '<span class="ng">✘ 實際是「一樣」</span>'}</p>
    <p>下一批每盒：你猜「${{ same: '一樣', diff: '不一樣' }[st.counterPred]}」　${st.counterPred === 'diff' ? '<span class="ok">✔ 答對了</span>' : '<span class="ng">✘ 實際是「不一樣」</span>'}</p>`,
  question: '什麼時候，每盒裝的茶會一樣多？',
  options: [{ v: 'A', label: '總量和盒數變成同樣的倍數' }, { v: 'B', label: '總量和盒數都變多' }, { v: 'C', label: '總量和盒數增加一樣多' }],
  correct: 'A',
  ok: `${V.t1}→${V.t2}、${V.n1}→${V.n2} 都是 ${k2} 倍，每盒不變；${V.t1}→${T3}、${V.n1}→${N3} 都多 ${V.add}，每盒就變了。這就是「商不變」：被除數和除數乘以（或除以）同一個數。`,
  ng: `看帳本的下一批：總量和盒數都變多、也都多了 ${V.add}，每盒卻變了。每盒一樣多的那兩次，總量和盒數是怎麼變的？`,
});
