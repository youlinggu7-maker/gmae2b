// 第五關｜透明茶盒：積不變
// 數學：每盒的量變成兩倍、盒數變成一半時，總量不變（2×6＝4×3）。盒子透明，看得到每盒裡有幾包。
import { THREE, createGame, makeVariant } from './core.js';
import { installScaffold } from './scaffold.js';

// 三種語言版本；數字每次重新產生。
// 條件：盒數 ≤8、每盒 ≤8 台斤（桌上排得下、盒子不會太高）；總量不等於任何一盒的量（資料卡不會重複）；
//       中盒的容量是總量的因數，而且和原本、新的盒子都不一樣，中盒數 ≤8。
function midOf(R, p0, p1, total) {
  const ok = [];
  for (let d = 2; d <= 8; d++) if (total % d === 0 && d !== p0 && d !== p1 && total / d <= 8 && total / d >= 2) ok.push(d);
  return ok.length ? R.pick(ok) : null;
}
const genUp = R => {   // 小盒 → 大盒：每盒兩倍、盒數一半
  const p0 = R.int(2, 4), n0 = R.pick([4, 6, 8]), p1 = p0 * 2, n1 = n0 / 2, mid = midOf(R, p0, p1, p0 * n0);
  return mid && { p0, n0, p1, n1, mid, x: R.int(2, 9) };
};
const genDown = R => {   // 大盒 → 小盒：每盒一半、盒數兩倍
  const p0 = R.pick([4, 6, 8]), n0 = R.int(2, 4), p1 = p0 / 2, n1 = n0 * 2, mid = midOf(R, p0, p1, p0 * n0);
  return mid && { p0, n0, p1, n1, mid, x: R.int(2, 9) };
};
const TEMPLATES = [
  { id: 'L5-V1-direct', base: { p0: 2, n0: 6, p1: 4, n1: 3, mid: 3, x: 100 }, gen: R => { const n = genUp(R); return n && { ...n, x: n.x * 20 }; },
    make: n => ({ two: 'per', half: 'count', from: '小盒', to: '大盒', sentences: [
      { t: `原本用 ${n.n0} 個小盒，每盒裝 ${n.p0} 台斤。`, rel: true, role: 'orig' },
      { t: '大盒的蓋子是竹子做的。', rel: false },
      { t: '新的大盒，每盒可以裝原來的兩倍。', rel: true, role: 'two' },
      { t: '大盒的數量只要原來的一半。', rel: true, role: 'half' },
      { t: `去年賣出 ${n.x} 盒。`, rel: false },
    ], task: '換成大盒以後，茶葉的總量和原來一樣多嗎？', extra: `${n.x} 盒` }) },
  { id: 'L5-V2-reverse', base: { p0: 3, n0: 8, p1: 6, n1: 4, mid: 4, x: 2 }, gen: R => { const n = genUp(R); return n && { ...n, x: (n.x % 3) + 2 }; },
    make: n => ({ two: 'per', half: 'count', from: '小盒', to: '大盒', sentences: [
      { t: '新的大盒，每盒裝的茶是小盒的兩倍。', rel: true, role: 'two' },
      { t: `包裝紙要包 ${n.x} 層。`, rel: false },
      { t: '大盒只要小盒數量的一半。', rel: true, role: 'half' },
      { t: `原本是 ${n.n0} 個小盒，每盒 ${n.p0} 台斤。`, rel: true, role: 'orig' },
    ], task: '換成大盒以後，茶葉的總量和原來一樣多嗎？', extra: `${n.x} 層` }) },
  { id: 'L5-V3-reverse-direction', base: { p0: 8, n0: 3, p1: 4, n1: 6, mid: 6, x: 1 }, gen: genDown,
    make: n => ({ two: 'count', half: 'per', from: '大盒', to: '小盒', sentences: [
      { t: `原本用 ${n.n0} 個大盒，每盒裝 ${n.p0} 台斤。`, rel: true, role: 'orig' },
      { t: '客人想要小一點的盒子，每盒只裝原來的一半。', rel: true, role: 'half' },
      { t: `小盒上要畫 ${n.x} 隻小綠葉蟬。`, rel: false },
      { t: '盒子的數量要變成原來的兩倍。', rel: true, role: 'two' },
    ], task: '換成小盒以後，茶葉的總量和原來一樣多嗎？', extra: `${n.x} 隻` }) },
];
const V = makeVariant(5, TEMPLATES);
const TOTAL = V.p0 * V.n0, NMID = TOTAL / V.mid;
const FEE = 600, REWARD = 400;

const G = await createGame({
  level: 5, title: '透明茶盒', season: '第 2 年・冬', env: 'assets/workshop_env.glb',
  intro: '<p>製茶坊要換新的包裝盒。盒子是透明的，看得到裡面裝了幾包茶。換了盒子以後，茶的總量會不會變？</p>',
  camera: { pos: [3.4, 4.4, 4.8], target: [4.2, .9, -1.5], minD: 4.5, maxD: 12, shift: .13, minPolar: .5, maxPolar: 1.25 },
  farmerStart: { x: 1.0, y: 0, z: 1.6 },
});
installScaffold(G);
const { scene, AU, TL, S, $ } = G;
G.variant = V.tag; G.V = V;
const st = G.st = { read2: [], read2Tries: 0, data: null, pred: null, repackErr: 0, expr: null, exprTries: 0, exprRestored: false, mid: null };

// ---------------- 透明盒與茶包 ----------------
const TOP = .95, LAYER = .075;
const packGeo = new THREE.BoxGeometry(.2, .065, .3), packMat = G.std('#5f9a6c');
const glassMat = new THREE.MeshStandardMaterial({ color: '#dff1f7', transparent: true, opacity: .22, roughness: .05, depthWrite: false, side: THREE.DoubleSide });
const edgeMat = new THREE.LineBasicMaterial({ color: '#296ca3' }), selMat = new THREE.LineBasicMaterial({ color: '#35e9d1' });
let allBoxes = [];
function makeBox(cap, x, z, row) {
  const w = .5, d = .4, h = Math.ceil(cap / 2) * LAYER + .05;
  const g = new THREE.Group(); g.position.set(x, TOP, z); scene.add(g);
  const geo = new THREE.BoxGeometry(w, h, d);
  const shell = new THREE.Mesh(geo, glassMat); shell.position.y = h / 2; shell.renderOrder = 2; g.add(shell);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat); edges.position.y = h / 2; g.add(edges);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + .12, Math.max(h, .4) + .1, d + .12), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = Math.max(h, .4) / 2; g.add(hit);
  const lbl = G.label('', { size: .38, w: 200 }); lbl.position.set(x, TOP + h + .25, z);
  const b = { cap, x, z, h, g, edges, hit, lbl, packs: [], row }; hit.userData.box = b; allBoxes.push(b); return b;
}
function packPos(b, k) { return new THREE.Vector3(b.x + (k % 2 ? .11 : -.11), TOP + .04 + Math.floor(k / 2) * LAYER, b.z); }
function addPack(b) { const m = new THREE.Mesh(packGeo, packMat); m.castShadow = true; m.position.copy(packPos(b, b.packs.length)); scene.add(m); b.packs.push(m); }
function drawLbl(b) { b.lbl.setText(`${b.packs.length}／${b.cap}`); }
function rowX(n, i) { const sp = Math.min(.66, 4.8 / n); return 4.2 + (i - (n - 1) / 2) * sp; }
function removeBoxes(list) { for (const b of list) { scene.remove(b.g); scene.remove(b.lbl); b.packs.forEach(p => scene.remove(p)); } allBoxes = allBoxes.filter(b => !list.includes(b)); }

// ---------------- 秤重條 ----------------
const sum = row => allBoxes.filter(b => b.row === row).reduce((a, b) => a + b.packs.length, 0);
function scale() {
  const a = sum('orig'), b = sum('new'), max = TOTAL * 1.25;
  const bar = (v, mark) => `<div class="bar"><i style="width:${v / max * 100}%"></i>${mark ? `<s style="left:${TOTAL / max * 100}%"></s>` : ''}</div>`;
  G.goal(`<div class="k">秤重條（單位：台斤）</div>
    <div class="scale"><span>原本的${V.from}</span>${bar(a)}<b>${a}</b><span>新的${V.to}</span>${bar(b, true)}<b>${b}</b></div>
    <div class="sim">紅線：原本的總重 ${TOTAL} 台斤</div>`);
}

// ---------------- 重新裝盒 ----------------
let sel = null, repackOn = false;
function select(b) { if (sel) sel.edges.material = edgeMat; sel = b; if (b) b.edges.material = selMat; }
async function pour(src, dst) {
  const n = Math.min(src.packs.length, dst.cap - dst.packs.length);
  if (!n) { AU.wrong(); G.toast(dst.packs.length >= dst.cap ? '這一盒已經滿了' : '這一盒是空的', '#d9534f'); return; }
  const moving = src.packs.splice(src.packs.length - n, n);
  AU.pour(n); G.log('pour', { from: src.row, to: dst.row, n });
  const starts = moving.map(m => m.position.clone());
  const ends = moving.map((m, k) => packPos(dst, dst.packs.length + k));
  dst.packs.push(...moving); drawLbl(src); drawLbl(dst); scale();
  await G.tween(.35, k => moving.forEach((m, i) => { m.position.lerpVectors(starts[i], ends[i], k); m.position.y += Math.sin(Math.PI * k) * .4; }));
  if (dst.packs.length === dst.cap) AU.tick();
}
G.onTap(e => {
  if (!repackOn) return false;
  const h = G.pick(e, allBoxes.map(b => b.hit)); if (!h) return false;
  const b = h.object.userData.box;
  if (!sel) { if (b.packs.length) { select(b); AU.tick(); } else G.toast('先點一盒有茶的', '#296ca3'); }
  else if (sel === b) select(null);
  else { const s = sel; select(null); pour(s, b); }
  return true;
});
G.onHover(e => repackOn && !!G.pick(e, allBoxes.map(b => b.hit)));

function repack() {
  return new Promise(async res => {
    G.F.busy = true; await G.walk([{ x: 4.2, y: 0, z: .45 }]); G.setPose('pick'); G.F.busy = false;
    repackOn = true; scale();
    AU.bell(TOTAL); G.toast(`叮！原本的總重 ${TOTAL} 台斤`, '#296ca3');
    const p = G.panel(`<div class="q">把茶從原本的${V.from}倒進新的${V.to}</div>
      <div class="note">先點一盒有茶的，再點要倒進去的盒子。倒錯了可以倒回來。</div>
      <button class="btn" id="rpOk">裝好了，秤重</button>`);
    p.onclick = () => {};
    $('rpOk').onclick = async () => {
      const left = sum('orig'), notFull = allBoxes.filter(b => b.row === 'new' && b.packs.length < b.cap).length;
      G.log('repack_check', { left, notFull });
      if (left || notFull) {
        st.repackErr++; AU.wrong();
        G.say(left ? `原本的${V.from}裡還有 <b>${left} 台斤</b>。全部都要換到新的${V.to}。` : `有 ${notFull} 個新的${V.to}<b>沒有裝滿</b>。每個${V.to}都要裝 ${V.p1} 台斤。`);
        return;
      }
      repackOn = false; select(null); G.panel('');
      AU.bell(sum('new')); G.toast(`叮！新的總重 ${sum('new')} 台斤`, '#1f7a4d');
      G.setPose('front'); res();
    };
  });
}

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const distractors = G.distractorsMarked(V.sentences), mis = [];
  const first = st.read2[0] || {};
  if (first.half === 'total') mis.push('half_total');
  if (first.two === 'total') mis.push('double_total');
  if (st.pred === 'more') mis.push('bigger_more');
  if (st.repackErr) mis.push('repack_error');
  if (st.exprTries > 1) mis.push('expr_error');
  if (st.data && st.data.firstWrong.length) mis.push('object_slot');
  if (reflect === 'C') mis.push('add_model');
  if (reflect === 'B') mis.push('reflect_B');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!st.done, reflect, reflect_correct: reflect === 'A', misconceptions: mis.join(';'),
    extra: JSON.stringify({ read2: st.read2, pred: st.pred, data: st.data, repackErr: st.repackErr, expr: st.expr, exprTries: st.exprTries, mid: st.mid, scaffold_restored: G.scaf.restored }),
  };
};

// ================= 關卡流程 =================
await G.started;
await G.read({
  owner: '王師傅', sentences: V.sentences, task: V.task,
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」說的是茶的<b>數量</b>嗎？`;
    const r = missing[0].role;
    return r === 'orig' ? '還少一句：<b>原本</b>是怎麼裝的？' : r === 'two' ? '還少一句：哪一句有「<b>兩倍</b>」？' : '還少一句：哪一句有「<b>一半</b>」？';
  },
});

// 判讀條件：「兩倍」「一半」說的是誰（給框架）
G.setPhase('interpret');
G.say('「兩倍」和「一半」是什麼東西的兩倍、一半？讀清楚再選。');
const WHO = [{ v: 'per', label: '每盒裝的量' }, { v: 'count', label: '盒子的數量' }, { v: 'total', label: '茶葉的總量' }];
while (true) {
  st.read2Tries++;
  const a = await G.choose({ groups: [{ k: 'two', q: '「兩倍」說的是？', opts: WHO }, { k: 'half', q: '「一半」說的是？', opts: WHO }] });
  st.read2.push(a); G.log('interpret', { ...a, try: st.read2Tries });
  if (a.two === V.two && a.half === V.half) { AU.goal(); break; }
  AU.wrong();
  const bad = a.two !== V.two ? 'two' : 'half', s = V.sentences.find(x => x.role === bad).t.replace(/。$/, '');
  if (st.read2Tries >= 2) {
    G.scaf.restored.push('interpret:frame>guided'); G.log('scaffold_restored', { step: 'interpret', from: 'frame', to: 'guided' });
    G.say(`再讀一次：「${s}」${V[bad] === 'per' ? '說的是<b>每一盒</b>裝多少。' : '說的是<b>盒子有幾個</b>。'}`);
  } else G.say(`再讀一次：「${s}」。是什麼東西變成${bad === 'two' ? '兩倍' : '一半'}？${a[bad] === 'total' ? '委託帖問的就是總量會不會變，所以不是它喔。' : ''}`);
}
G.say(`對！${V.two === 'per' ? '每盒的量變兩倍，盒數變一半' : '每盒的量變一半，盒數變兩倍'}。`);

// 資料卡（自己做）
G.setPhase('data');
const lbl = s => s;
st.data = await G.dataCards({
  step: 'data', title: '算出新的包裝，自己填進去', mode: 'self',
  slots: [
    { k: 'p0', label: `原本${V.from}每盒`, unit: '台斤', answer: `${V.p0} 台斤`, num: V.p0 },
    { k: 'n0', label: `原本${V.from}盒數`, unit: '盒', answer: `${V.n0} 盒`, num: V.n0 },
    { k: 'p1', label: `新${V.to}每盒`, unit: '台斤', answer: `${V.p1} 台斤`, num: V.p1 },
    { k: 'n1', label: `新${V.to}盒數`, unit: '盒', answer: `${V.n1} 盒`, num: V.n1 },
  ],
  cards: [`${V.p0} 台斤`, `${V.n0} 盒`, `${V.p1} 台斤`, `${V.n1} 盒`, `${TOTAL} 台斤`, V.extra].map(v => ({ v, label: lbl(v) })),
  hint: (wrong, mode) => {
    const k = wrong[0].k;
    if (k === 'p1') return `新${V.to}每盒是原來的${V.two === 'per' ? '兩倍' : '一半'}：${V.p0} 的${V.two === 'per' ? '兩倍' : '一半'}是多少？`;
    if (k === 'n1') return `新${V.to}的盒數是原來的${V.two === 'count' ? '兩倍' : '一半'}：${V.n0} 的${V.two === 'count' ? '兩倍' : '一半'}是多少？`;
    return mode === 'self' ? '原本的每盒和盒數，委託帖上直接寫了。' : '原本的數量在委託帖上直接寫了。';
  },
});
G.say('資料整理好了。');

// 預測
G.setPhase('predict');
const p1 = await G.choose({ groups: [{ k: 'p', q: `換成${V.to}以後，茶葉的總量會？`, opts: [{ v: 'more', label: '變多' }, { v: 'same', label: '一樣' }, { v: 'less', label: '變少' }] }], okText: '猜好了，開始換盒子' });
st.pred = p1.p; G.log('predict', { v: p1.p });

// 擺出盒子，動手換
const orig = [], neu = [];
for (let i = 0; i < V.n0; i++) { const b = makeBox(V.p0, rowX(V.n0, i), -2.05, 'orig'); for (let k = 0; k < V.p0; k++) addPack(b); drawLbl(b); orig.push(b); }
for (let i = 0; i < V.n1; i++) { const b = makeBox(V.p1, rowX(V.n1, i), -1.05, 'new'); drawLbl(b); neu.push(b); }
G.setPhase('repack');
G.say(`後排是原本的 ${V.n0} 個${V.from}（每盒 ${V.p0} 台斤），前排是新的 ${V.n1} 個${V.to}（每盒裝 ${V.p1} 台斤）。<b>聽</b>：秤鈴的音高就是總重。`);
await repack();
G.say(`兩次的秤鈴是<b>同一個音</b>：總重都是 ${TOTAL} 台斤！`);
await G.wait(1.4);

// 算式（自己做；連錯兩次改成選項）
G.setPhase('expr');
const okExpr = (a, b, c, d) => {
  const L = [a, b].sort().join(), R = [c, d].sort().join(), X = [V.p0, V.n0].sort().join(), Y = [V.p1, V.n1].sort().join();
  return (L === X && R === Y) || (L === Y && R === X);
};
await new Promise(res => {
  const draw = () => {
    const p = G.panel(`<div class="q">用一個算式說明「兩種包裝的總量一樣」</div>
      <div class="expr"><input id="e1" inputmode="numeric" maxlength="3">×<input id="e2" inputmode="numeric" maxlength="3">＝<input id="e3" inputmode="numeric" maxlength="3">×<input id="e4" inputmode="numeric" maxlength="3"></div>
      <div class="note">每盒的量 × 盒數＝總量</div><button class="btn" id="exOk">寫好了</button>`);
    $('exOk').onclick = () => {
      const v = [1, 2, 3, 4].map(i => Number($('e' + i).value));
      if (v.some(x => !x)) { G.toast('四個格子都要填', '#d9534f'); return; }
      st.exprTries++; const ok = okExpr(...v); G.log('expr_submit', { v, ok, try: st.exprTries });
      if (ok) { st.expr = v.join(','); AU.goal(); G.panel(''); return res(); }
      AU.wrong();
      G.say(v[0] + v[1] === v[2] + v[3] ? '這是加法的想法。總量是「每盒的量 <b>×</b> 盒數」喔。' : `左邊放原本的「每盒 × 盒數」，右邊放新的「每盒 × 盒數」。`);
      if (st.exprTries >= 2) {
        st.exprRestored = true; G.scaf.restored.push('expr:self>frame'); G.log('scaffold_restored', { step: 'expr', from: 'self', to: 'frame' }); G.toast('IRIS 來幫忙', '#296ca3');
        G.choose({ groups: [{ k: 'e', q: '選一個正確的算式', opts: [
          { v: 'A', label: `${V.p0}×${V.n0}＝${V.p1}×${V.n1}` }, { v: 'B', label: `${V.p0}×${V.n0}＝${V.p1}×${V.n0}` },
          { v: 'C', label: `${V.p0}＋${V.n0}＝${V.p1}＋${V.n1}` }, { v: 'D', label: `${V.p0}×${V.n1}＝${V.p1}×${V.n0}` }] }] })
          .then(function again(a) {
            G.log('expr_choose', a.e); st.exprTries++;
            if (a.e === 'A') { st.expr = 'choose:A'; AU.goal(); return res(); }
            AU.wrong(); G.say('原本的「每盒 × 盒數」要等於新的「每盒 × 盒數」。');
            return G.choose({ groups: [{ k: 'e', q: '再選一次', opts: [{ v: 'A', label: `${V.p0}×${V.n0}＝${V.p1}×${V.n1}` }, { v: 'B', label: `${V.p0}×${V.n0}＝${V.p1}×${V.n0}` }, { v: 'C', label: `${V.p0}＋${V.n0}＝${V.p1}＋${V.n1}` }, { v: 'D', label: `${V.p0}×${V.n1}＝${V.p1}×${V.n0}` }] }] }).then(again);
          });
      }
    };
  };
  draw();
});
G.say(`${V.p0}×${V.n0}＝${V.p1}×${V.n1}＝${TOTAL}。一個數變兩倍、另一個數變一半，積不變。`);
await G.wait(1.6);

// 延伸：中盒
G.setPhase('extend');
G.say(`王師傅又找到一種中盒，每盒裝 <b>${V.mid} 台斤</b>。${TOTAL} 台斤要裝幾個中盒？`);
st.mid = await G.fillTable({
  step: 'mid', title: `中盒每盒 ${V.mid} 台斤`,
  rows: [{ k: 'm', label: `${TOTAL} 台斤要裝幾個中盒？`, unit: '盒', answer: NMID, opts: [...new Set([NMID, NMID + 1, TOTAL - V.mid, V.mid])].filter(x => x > 0).sort((a, b) => a - b) }],
  hint: () => `每盒 ${V.mid} 台斤，幾盒才會是 ${TOTAL} 台斤？□×${V.mid}＝${TOTAL}`,
});
removeBoxes(orig);
const mids = [];
for (let i = 0; i < NMID; i++) mids.push(makeBox(V.mid, rowX(NMID, i), -2.05, 'mid'));
for (const m of mids) {
  for (let k = 0; k < V.mid; k++) {
    const src = neu.find(b => b.packs.length); if (!src) break;
    const pk = src.packs.pop(); drawLbl(src);
    const from = pk.position.clone(), to = packPos(m, m.packs.length); m.packs.push(pk); drawLbl(m);
    AU.drop(m.packs.length);
    await G.tween(.18, e => { pk.position.lerpVectors(from, to, e); pk.position.y += Math.sin(Math.PI * e) * .3; });
  }
}
AU.bell(mids.reduce((a, b) => a + b.packs.length, 0));
G.say(`${V.mid}×${NMID}＝${TOTAL}，秤鈴還是同一個音！`);
await G.wait(1.6);

// 結果
const done = st.repackErr <= 1 && !st.exprRestored;
st.done = done;
S.money += FEE + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD(); TL.setState({ done });
G.log('result', { commission: done, repackErr: st.repackErr, exprTries: st.exprTries });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '王師傅：新盒子很好看，茶一點都沒少！回答 IRIS 的問題吧。' : '王師傅：盒子換好了，不過過程有點亂……下次再試試。');
const nm = { more: '變多', same: '一樣', less: '變少' };
G.result({
  title: '新包裝上市', done,
  body: `<ul>
    <li>原本 ${V.n0} 個${V.from} × 每盒 ${V.p0} 台斤 ＝ <b>${TOTAL} 台斤</b>。</li>
    <li>換成 ${V.n1} 個${V.to} × 每盒 ${V.p1} 台斤 ＝ <b>${TOTAL} 台斤</b>。</li>
    <li>中盒：${NMID} 盒 × ${V.mid} 台斤 ＝ ${TOTAL} 台斤。</li>
    <li>委託：${done ? `<span class="ok">完成！工錢 $${FEE}，王師傅多給 $${REWARD}，信用 +1★</span>` : `<span class="ng">沒有完成</span>（工錢 $${FEE}）${st.exprRestored ? '：算式是 IRIS 幫忙才完成的' : '：裝盒時出錯太多次'}`}</li></ul>
    <h3>你的預測</h3><p>總量：你猜「${nm[st.pred]}」　${st.pred === 'same' ? '<span class="ok">✔ 答對了</span>' : '<span class="ng">✘ 實際是「一樣」</span>'}</p>`,
  question: '為什麼換了盒子，茶葉的總量還是一樣？',
  options: [
    { v: 'A', label: `每盒的量變成${V.two === 'per' ? '兩倍' : '一半'}、盒數變成${V.two === 'per' ? '一半' : '兩倍'}，乘起來一樣` },
    { v: 'B', label: V.two === 'per' ? '盒子變大，所以茶變多了一點' : '盒子變小，所以茶變少了一點' },
    { v: 'C', label: `盒數${V.n1 > V.n0 ? '多' : '少'}了 ${Math.abs(V.n1 - V.n0)} 個，每盒${V.p1 > V.p0 ? '多' : '少'}了 ${Math.abs(V.p1 - V.p0)} 台斤，加減一樣` },
  ],
  correct: 'A',
  ok: `總量＝每盒的量×盒數。一個乘數變兩倍、另一個乘數變一半，積不變：${V.p0}×${V.n0}＝${V.p1}×${V.n1}。`,
  ng: `用透明盒想一想：${V.n1} 個${V.to}，每盒 ${V.p1} 台斤，總共是幾台斤？「增加幾個、減少幾個」用加減法想，可是總量是用乘法算的。`,
});
