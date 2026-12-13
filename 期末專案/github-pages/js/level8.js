// 第八關｜東方美人茶：氣候與製茶建模（整合挑戰）
// 數學：表格比較、差、單位率（每 r 台斤茶菁做 1 台斤茶）、百分率（合格率）、成本收益、多條件決策。
// 閱讀鷹架（design/07-scaffold-fading.md 第 8 列）：自己標記條件、自己讀數據填表、自己判讀、自己選方案並說明證據；
//   IRIS「只追問，不給方法」：求助時只問問題（資料在哪裡？是誰的幾分之幾？），不告訴算法或答案。
// 所有溫度、濕度、著蜒指數、合格率、價格都是遊戲假設，不是真實農業預測（設計稿：不宣稱暖化必使品質下降、不把著蜒等同發酵）。
import { THREE, createGame, makeVariant } from './core.js';
import { installScaffold } from './scaffold.js';

// ---------------- 題目產生 ----------------
// 兩種氣候情境：甲＝乾熱（氣溫較高、濕度低、小綠葉蟬多 → 著蜒指數高、可賣特級；茶菁較少）
//              乙＝濕熱（濕度高、著蜒指數低、茶菁較多；但濕度高時萎凋慢，一般萎凋的合格率低）
// 製茶紀錄板：萎凋方式 × 天氣 → 合格率（只有合格的茶能賣）。加長萎凋要開風扇，多付電費。
// 條件：
//  1. 今年預報像甲 → 一般萎凋利潤較高；像乙 → 加長萎凋＋風扇利潤較高（差至少 50 元）。
//  2. 目標＝做對時的利潤往下取整到 50 元；選錯的萎凋方式一定達不到。
//  3. 所有台斤數都是整數：茶菁＝r×k，k 是 5 的倍數，合格率是 20% 的倍數。
const RATES = [[80, 60, 40, 80], [80, 40, 60, 100], [100, 60, 40, 80], [80, 60, 60, 100]];   // 乾熱一般、乾熱加長、濕熱一般、濕熱加長
function econ(n, scen, plan) {
  const k = scen === 'A' ? n.kA : n.kB, F = n.r * k, B = scen === 'A' ? n.BA : n.BB;
  const rate = n.rates[(scen === 'A' ? 0 : 2) + (plan === 'long' ? 1 : 0)];
  const made = k, ok = k * rate / 100, price = B >= 6 ? n.p1 : n.p2;
  const rev = ok * price, cost = n.w * F + (plan === 'long' ? n.c : 0);
  return { F, made, rate, ok, price, rev, cost, profit: rev - cost };
}
function finish(n) {
  const good = n.year === 'A' ? 'norm' : 'long', bad = good === 'norm' ? 'long' : 'norm';
  const g = econ(n, n.year, good), b = econ(n, n.year, bad);
  if (g.profit - b.profit < 50 || g.profit <= 0) return null;
  n.target = Math.floor(g.profit / 50) * 50;
  if (b.profit >= n.target) return null;
  n.good = good;
  return n;
}
const genL8 = R => {
  const r = R.pick([4, 5]), kA = R.pick([10, 15, 20, 25]), kB = kA + R.pick([5, 10, 15]);
  const TA = R.int(32, 35), TB = R.int(28, TA - 2);
  const n = {
    r, kA, kB, TA, TB, HA: R.int(55, 68), HB: R.int(80, 92), BA: R.int(6, 9), BB: R.int(2, 5),
    rates: R.pick(RATES), p1: R.pick([120, 150, 180, 200]), p2: R.pick([60, 80, 100]), w: R.pick([2, 3]), c: R.pick([100, 150, 200]),
    year: R() < .5 ? 'A' : 'B', yrs: R.int(30, 50), fl: R.int(8, 30) * 10,
  };
  return finish(n);
};
const BASE1 = finish({ r: 5, kA: 15, kB: 25, TA: 34, TB: 30, HA: 60, HB: 86, BA: 7, BB: 3, rates: RATES[0], p1: 150, p2: 80, w: 2, c: 150, year: 'B', yrs: 40, fl: 120 });
const BASE2 = finish({ r: 4, kA: 20, kB: 30, TA: 33, TB: 29, HA: 62, HB: 84, BA: 8, BB: 4, rates: RATES[1], p1: 180, p2: 100, w: 3, c: 200, year: 'A', yrs: 36, fl: 90 });
const SC = { A: '情境甲（乾熱）', B: '情境乙（濕熱）' };
const TEMPLATES = [
  { id: 'L8-V1-direct', base: BASE1, gen: genL8,
    make: n => ({ sentences: [
      { t: '張爺爺說：東方美人茶的蜂蜜香，來自茶葉還長在茶樹上時，被小綠葉蟬叮咬（著蜒）。', rel: true, role: 'bite' },
      { t: `著蜒指數 6 以上的茶算特級，每台斤賣 ${n.p1} 元；5 以下每台斤賣 ${n.p2} 元。只有合格的茶能賣。`, rel: true, role: 'price' },
      { t: `張爺爺做東方美人茶已經 ${n.yrs} 年了。`, rel: false },
      { t: `每 ${n.r} 台斤茶菁（剛採下的葉子），可以做成 1 台斤茶。`, rel: true, role: 'ratio' },
      { t: `製茶工錢是每台斤茶菁 ${n.w} 元；如果開風扇加長萎凋，還要多付 ${n.c} 元電費。`, rel: true, role: 'cost' },
      { t: `氣象站預報：今年夏天會像<b>${SC[n.year]}</b>。`, rel: true, role: 'forecast' },
      { t: `茶園旁邊的柚子樹，今年開了 ${n.fl} 朵花。`, rel: false },
      { t: `張爺爺希望今年扣掉所有花費，至少賺 ${n.target} 元。`, rel: true, role: 'target' },
    ] }) },
  { id: 'L8-V2-interleaved', base: BASE2, gen: genL8,
    make: n => ({ sentences: [
      { t: `今年的目標：做完茶、扣掉工錢和電費，至少要賺 ${n.target} 元。`, rel: true, role: 'target' },
      { t: `茶園旁邊的柚子樹，今年開了 ${n.fl} 朵花，香味飄到很遠。`, rel: false },
      { t: `做 1 台斤茶，要用掉 ${n.r} 台斤茶菁。`, rel: true, role: 'ratio' },
      { t: `氣象站說，今年夏天的天氣會和<b>${SC[n.year]}</b>差不多。`, rel: true, role: 'forecast' },
      { t: '東方美人茶特別的香氣，是小綠葉蟬在茶園裡叮咬茶葉（著蜒）留下的，不是在製茶坊裡產生的。', rel: true, role: 'bite' },
      { t: `只有合格的茶能賣：著蜒指數 5 以下，每台斤 ${n.p2} 元；6 以上算特級，每台斤 ${n.p1} 元。`, rel: true, role: 'price' },
      { t: `請人製茶，每台斤茶菁付 ${n.w} 元工錢；開風扇加長萎凋，另外要 ${n.c} 元電費。`, rel: true, role: 'cost' },
      { t: `張爺爺已經 ${n.yrs + 30} 歲了，還是每天上山。`, rel: false },
    ] }) },
];
const V = makeVariant(8, TEMPLATES);
const S8 = { A: { T: V.TA, H: V.HA, B: V.BA, F: V.r * V.kA }, B: { T: V.TB, H: V.HB, B: V.BB, F: V.r * V.kB } };
const REWARD = 500;

const G = await createGame({
  level: 8, title: '東方美人茶', season: '第 10 年・夏',
  env: 'assets/beauty_env.glb',
  intro: '<p>最後一個委託！張爺爺要做東方美人茶。先到氣象站和茶園比較兩種天氣情境，再到製茶坊決定萎凋方式，用證據說服張爺爺。</p><p class="sim">這一關 IRIS 只會<b>問你問題</b>，不告訴你怎麼算。所有數字都是遊戲假設，不是真實的農業預測。</p>',
  camera: { pos: [-2.0, 4.6, 8.4], target: [-3.0, 1.0, -0.6], minD: 5, maxD: 18, shift: .13, minPolar: .5, maxPolar: 1.25 },
  farmerStart: { x: -3.6, y: 0, z: 1.1 },
});
installScaffold(G);
G.enableHelp();
G.scaf.helpDefault = '這一步要用到哪些資料？它們在委託帖、看板，還是紀錄板上？';
const { scene, AU, TL, S, $, camera, controls } = G;
G.variant = V.tag; G.V = V;
const st = G.st = { grid: null, interp: [], diff: null, plan: null, ev: null, ledger: null, targetAns: null, claim: [], done: false };

// ---------------- 鏡頭移動 ----------------
async function panTo(x, z = -0.8, scale = 1, dur = 1.2) {
  const t0 = controls.target.clone(), p0 = camera.position.clone(), off = p0.clone().sub(t0);
  const t1 = new THREE.Vector3(x, 1.0, z), off1 = off.clone().setLength(Math.min(17, Math.max(5.5, 9.8 * scale)));
  await G.tween(dur, k => { const e = G.ease(k); controls.target.lerpVectors(t0, t1, e); camera.position.copy(controls.target).add(off.clone().lerp(off1, e)); });
}

// ---------------- 氣象站看板、茶園看板 ----------------
const SX = -6.2;
const L = (t, x, y, z, o = {}) => { const l = G.label(t, o); l.position.set(x, y, z); return l; };
for (const [s, bx, col] of [['A', SX - .85, '#b5651d'], ['B', SX + .85, '#296ca3']]) {
  L(s === 'A' ? '情境甲・乾熱' : '情境乙・濕熱', bx, 2.3, .4, { size: .6, w: 330, color: col, bg: 'rgba(253,246,227,.97)' });
  L(`氣溫 ${S8[s].T} °C`, bx, 1.95, .4, { size: .6, w: 300, bg: 'rgba(253,246,227,.97)' });
  L(`濕度 ${S8[s].H} %`, bx, 1.6, .4, { size: .6, w: 300, bg: 'rgba(253,246,227,.97)' });
}
L('氣象站', SX, 3.35, .4, { size: .5, w: 200 });
for (const [s, x, col] of [['A', -1.9, '#b5651d'], ['B', 1.9, '#296ca3']]) {
  L(s === 'A' ? '甲・乾熱的茶園' : '乙・濕熱的茶園', x, 2.2, .5, { size: .62, w: 340, color: col });
  L(`著蜒指數 ${S8[s].B}`, x, 1.83, .5, { size: .62, w: 280 });
  L(`茶菁 ${S8[s].F} 台斤`, x, 1.46, .5, { size: .62, w: 280 });
}
L('製茶坊', 6.1, 3.0, .2, { size: .5, w: 200 });
// 製茶紀錄板（合格率）
const R8 = V.rates;
L('製茶紀錄板：合格率（遊戲假設）', 6.1, 2.4, -2.05, { size: .5, w: 780, bg: 'rgba(253,246,227,.97)' });
L('天氣　｜一般萎凋｜加長萎凋＋風扇', 6.1, 2.08, -2.05, { size: .48, w: 720, bg: 'rgba(253,246,227,.97)' });
L(`乾熱　｜　${R8[0]}%　｜　${R8[1]}%`, 6.1, 1.78, -2.05, { size: .48, w: 720, color: '#b5651d', bg: 'rgba(253,246,227,.97)' });
L(`濕熱　｜　${R8[2]}%　｜　${R8[3]}%`, 6.1, 1.48, -2.05, { size: .48, w: 720, color: '#296ca3', bg: 'rgba(253,246,227,.97)' });
L('濕度高時，茶菁的水分不容易散掉', 6.1, 1.18, -2.05, { size: .42, w: 760, color: '#3d5266', bg: 'rgba(253,246,227,.97)' });

// ---------------- 小綠葉蟬（數量跟著蜒指數）與濕氣 ----------------
const bugGeo = new THREE.BoxGeometry(.12, .07, .17), bugMat = new THREE.MeshStandardMaterial({ color: '#9be15d', emissive: '#4a7a1a', emissiveIntensity: .4 });
const bugs = [];
for (const [s, x0] of [['A', -3.2], ['B', .6]]) {
  for (let i = 0; i < S8[s].B * 2; i++) {
    const m = new THREE.Mesh(bugGeo, bugMat);
    const home = new THREE.Vector3(x0 + Math.random() * 2.6, .62, -.3 - Math.random() * 2.4);
    m.position.copy(home); scene.add(m); bugs.push({ m, home, ph: Math.random() * 6, sp: 1.5 + Math.random() * 2 });
  }
}
const mistMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .22, depthWrite: false });
const mist = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.35 + Math.random() * .3, 8, 6), mistMat); m.position.set(.7 + Math.random() * 2.5, .5 + Math.random() * .6, -.2 - Math.random() * 3); scene.add(m); return m; });
G.onFrame((dt, el) => {
  for (const b of bugs) {
    const k = (el * b.sp + b.ph) % 3;
    if (k < .5) { const a = k / .5; b.m.position.set(b.home.x + Math.sin(b.ph) * .25 * a, b.home.y + Math.sin(a * Math.PI) * .25, b.home.z + Math.cos(b.ph) * .2 * a); }
    else if (k > 2.9) { b.ph += 1.3; b.home.x += Math.sin(b.ph) * .25; b.home.z += Math.cos(b.ph) * .2; b.home.x = THREE.MathUtils.clamp(b.home.x, b.home.x < 0 ? -3.3 : .5, b.home.x < 0 ? -.5 : 3.3); b.home.z = THREE.MathUtils.clamp(b.home.z, -2.8, -.2); }
  }
  mist.forEach((m, i) => { m.position.y = .6 + Math.sin(el * .4 + i) * .15; });
});

// ---------------- 製茶坊：竹篩上的茶葉、風扇、成品茶罐 ----------------
const leafMat = new THREE.MeshStandardMaterial({ color: '#4f9a3c', roughness: .9 });
const leafGeo = new THREE.CylinderGeometry(.07, .07, .015, 6);
const trays = [];
for (const h of [.5, .95, 1.4]) for (const [x, z] of [[4.75, -.8], [5.25, -1.2]]) trays.push([x, h + .03, z]);
const leaves = [];
for (const [x, y, z] of trays) for (let i = 0; i < 9; i++) {
  const a = Math.random() * Math.PI * 2, d = Math.random() * .26;
  const m = new THREE.Mesh(leafGeo, leafMat); m.position.set(x + Math.cos(a) * d, y, z + Math.sin(a) * d); m.rotation.y = Math.random() * 3; m.visible = false; scene.add(m); leaves.push(m);
}
const fan = new THREE.Group(); fan.position.set(5.85, 1.0, -.3); fan.rotation.y = .7; scene.add(fan);
fan.add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, 1.0, 6), G.std('#5d4634'))).position.y = -.5;
const blades = new THREE.Group(); fan.add(blades);
for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.06, .32, .015), G.std('#9aa7ad')); b.position.y = .16; const p = new THREE.Group(); p.rotation.z = i * Math.PI * 2 / 3; p.add(b); blades.add(p); }
blades.add(new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), G.std('#296ca3')));
let fanOn = false; G.onFrame(dt => { if (fanOn) blades.rotation.z += dt * 14; });
const jarGeo = new THREE.CylinderGeometry(.06, .07, .16, 8), jarMat = G.std('#c08a3e');

// ---------------- 紀錄摘要 ----------------
const myPlan = () => econ(V, V.year, st.plan || V.good);
G.summaryBuilder = reflect => {
  const distractors = G.distractorsMarked(V.sentences), mis = [];
  if (st.grid && st.grid.tries > 1) mis.push('data_read');
  if (st.grid) {
    const fv = st.grid.firstValues;
    if (fv['0:T'] === S8.B.T || fv['1:T'] === S8.A.T || fv['0:B'] === S8.B.B) mis.push('scenario_swap');
  }
  const i0 = st.interp[0];
  if (i0) {
    if (i0.bite !== 'garden') mis.push('bite_as_ferment');
    if (i0.grade !== 'A') mis.push('grade_read');
  }
  if (st.diff && st.diff.tries > 1) mis.push('diff_wrong');
  if (st.plan && st.plan !== V.good) mis.push(st.plan === 'long' ? 'fan_always' : 'humidity_ignored');
  if (st.ev) {
    if (st.ev.first.extra.length) mis.push('evidence_irrelevant');
    if (st.ev.first.missing.length) mis.push('evidence_missing');
  }
  const E = myPlan(), f = st.ledger && st.ledger.firstValues;
  if (f) {
    if (f.made === E.F * V.r) mis.push('ratio_multiply');
    if (f.ok === E.F * E.rate / 100) mis.push('pct_of_leaves');
    if (f.rev === E.made * E.price) mis.push('sell_unqualified');
    if (f.profit === f.rev && f.rev) mis.push('revenue_as_profit');
    else if (st.plan === 'long' && f.cost === V.w * E.F) mis.push('miss_fan');
    else if (f.cost !== E.cost) mis.push('miss_cost');
  }
  if (st.targetAns !== null && st.targetAns !== (E.profit >= V.target)) mis.push('target_misread');
  const c0 = st.claim[0];
  if (c0 === 'A') mis.push('claim_overreach');
  if (c0 === 'C') mis.push('claim_quantity_as_quality');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!st.done, reflect, reflect_correct: reflect === 'A', misconceptions: [...new Set(mis)].join(';'),
    extra: JSON.stringify({ year: V.year, good: V.good, grid: st.grid && { tries: st.grid.tries, first: st.grid.firstValues }, interp: st.interp, diff: st.diff && st.diff.tries, plan: st.plan, ev: st.ev && st.ev.first, ledger: st.ledger && { tries: st.ledger.tries, first: st.ledger.firstValues }, result: st.plan ? myPlan() : null, targetAns: st.targetAns, claim: st.claim, help: G.scaf.help, scaffold_restored: G.scaf.restored }),
  };
};

// ================= 關卡流程 =================
await G.started;
AU.hopper(4);
G.setHelp('哪幾句說的是「在什麼條件下，會怎麼樣」？哪幾句和今年做茶、賣茶、賺錢有關？', 'read');
await G.read({
  owner: '張爺爺', sentences: V.sentences,
  task: '先到<b>氣象站</b>和<b>茶園</b>，比較兩種天氣情境；再到<b>製茶坊</b>決定萎凋方式，並說出你的證據。<div class="sim">數字都是遊戲假設。</div>',
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」會改變今年做茶或賺錢的結果嗎？`;
    return { bite: '香氣是從哪裡來的？有一句說了。', price: '茶要怎麼賣、賣多少錢？', ratio: '茶菁和做好的茶，數量有什麼關係？', cost: '做茶要花哪些錢？', forecast: '今年的天氣會像哪一種情境？', target: '張爺爺希望賺多少？' }[missing[0].role] + '你找到那一句了嗎？';
  },
});
G.say('委託帖在左上角。先去氣象站看看。');

// ---------- 氣象站與茶園：到現場讀數據、自己填數據表 ----------
const COLS = [{ k: 'T', label: '氣溫', unit: '°C' }, { k: 'H', label: '濕度', unit: '%' }, { k: 'B', label: '著蜒指數', unit: '' }, { k: 'F', label: '茶菁', unit: '台斤' }];
const ROWS = cols => ['A', 'B'].map(s => ({ label: SC[s], ans: Object.fromEntries(cols.map(c => [c.k, S8[s][c.k]])) }));
const optsOf = (row, k) => [...new Set([S8.A[k], S8.B[k], row.ans[k] + (k === 'F' ? V.r * 5 : 2)])].sort((a, b) => a - b);
const merge = (a, b) => ({ tries: Math.max(a.tries, b.tries), parts: [a.tries, b.tries], firstValues: { ...a.firstValues, ...b.firstValues }, restored: a.restored || b.restored });
G.setPhase('station');
G.F.busy = true;
await Promise.all([G.walk([{ x: -5.5, y: 0, z: 1.0 }]), panTo(SX, -.4, .75)]);
G.setPose('observe'); AU.tick(); G.F.busy = false;
G.say('氣象站有兩塊看板。把兩種情境的資料記進數據表。');
G.setPhase('data');
G.setHelp('這一格的資料在哪一塊看板上？是甲還是乙？單位是什麼？');
const g1 = await G.gridTable({
  step: 'data_station', title: '數據表①：氣象站', cols: COLS.slice(0, 2), rows: ROWS(COLS.slice(0, 2)), opts: optsOf,
  hint: wrong => `有 ${wrong.length} 格和看板不一樣。那一格是哪一個情境？你看的是哪一塊看板？`,
});
G.setPhase('garden');
G.F.busy = true;
await Promise.all([G.walk([{ x: -.2, y: 0, z: 1.0 }]), panTo(0, -1.0, .85)]);
G.setPose('observe'); AU.hopper(S8.A.B + S8.B.B); G.F.busy = false;
G.say('兩塊茶園：左邊是甲（乾熱），右邊是乙（濕熱）。小綠葉蟬在哪一邊比較多？');
G.setPhase('data');
const g2 = await G.gridTable({
  step: 'data_garden', title: '數據表②：茶園', cols: COLS.slice(2), rows: ROWS(COLS.slice(2)), opts: optsOf,
  hint: wrong => `有 ${wrong.length} 格和看板不一樣。那一格是哪一塊茶園？單位是什麼？`,
});
// 兩張表的作答鍵都是「列:欄」（例 0:T），合併成一張數據表的紀錄
st.grid = merge(g1, g2);
G.goal(`<div class="k">你的數據表（遊戲假設）</div><table class="dtable"><tr><th></th>${COLS.map(c => `<th>${c.label}</th>`).join('')}</tr>
  ${['A', 'B'].map(s => `<tr><th>${s === 'A' ? '甲 乾熱' : '乙 濕熱'}</th>${COLS.map(c => `<td>${S8[s][c.k]}${c.unit === '°C' ? '°' : c.unit === '%' ? '%' : ''}</td>`).join('')}</tr>`).join('')}</table>`);

// ---------- 判讀條件（自己做）----------
G.setPhase('interpret');
G.say('數據表整理好了（在左邊）。比一比兩種情境，回答下面的問題。');
G.setHelp('委託帖哪一句說到「著蜒」發生在哪裡？特級要看哪一個數字，要幾以上？');
let itries = 0;
while (true) {
  itries++;
  const a = await G.choose({ groups: [
    { k: 'bite', q: '① 小綠葉蟬叮咬（著蜒）是在什麼時候發生的？', opts: [{ v: 'factory', label: '在製茶坊萎凋、發酵的時候' }, { v: 'garden', label: '茶葉還長在茶樹上的時候' }, { v: 'jar', label: '茶裝進茶罐以後' }] },
    { k: 'grade', q: '② 哪一個情境的茶，可以賣特級的價錢？', opts: [{ v: 'A', label: '甲（乾熱）' }, { v: 'B', label: '乙（濕熱）' }, { v: 'both', label: '兩個都可以' }, { v: 'none', label: '兩個都不行' }] },
  ] });
  st.interp.push(a); G.log('interpret', { ...a, try: itries });
  if (a.bite === 'garden' && a.grade === 'A') { AU.goal(); break; }
  AU.wrong();
  if (itries >= 2) {
    G.scaf.restored.push('interpret:self>frame'); G.log('scaffold_restored', { step: 'interpret', from: 'self', to: 'frame' });
    G.say(`IRIS 問：委託帖說香氣來自「茶葉還長在茶樹上時」被叮咬，那是在茶園還是製茶坊？甲的著蜒指數 ${S8.A.B}、乙是 ${S8.B.B}，哪一個是「6 以上」？`);
  } else G.hint(a.bite !== 'garden' ? '委託帖說，著蜒發生在什麼地方？那時茶葉採下來了嗎？' : '特級要「著蜒指數幾以上」？甲和乙各是多少？', 'interpret');
}
G.setHelp('「多幾台斤」「高多少」是在比較兩個數的什麼？先找到兩個數在哪裡。');
st.diff = await G.fillTable({
  step: 'diff', title: '比較兩個情境',
  rows: [{ k: 'dF', label: '乙的茶菁比甲多', unit: '台斤', answer: S8.B.F - S8.A.F }, { k: 'dB', label: '甲的著蜒指數比乙高', unit: '', answer: S8.A.B - S8.B.B }],
  hint: () => '你用的是數據表裡的哪兩個數？「多多少」要怎麼比？',
});
G.say(`乙的茶菁比較多，但甲的著蜒指數比較高、可以賣特級。<b>哪一種天氣比較好，要看條件。</b>`);
await G.wait(2);

// ---------- 製茶坊：決定萎凋方式＋說明證據 ----------
G.setPhase('decide');
G.F.busy = true;
await Promise.all([G.walk([{ x: 3.4, y: 0, z: 1.0 }, { x: 4.9, y: 0, z: .75 }]), panTo(5.6, -1.0, .8)]);
G.setPose('front'); G.F.busy = false;
G.say('這是製茶紀錄板。今年要用哪一種萎凋方式？想一想今年的天氣。');
G.goal(`<div class="k">製茶紀錄板：合格率（遊戲假設）</div><table class="dtable"><tr><th>天氣</th><th>一般萎凋</th><th>加長萎凋＋風扇</th></tr>
  <tr><th>乾熱</th><td>${R8[0]}%</td><td>${R8[1]}%</td></tr><tr><th>濕熱</th><td>${R8[2]}%</td><td>${R8[3]}%</td></tr></table><div class="sim">加長萎凋要多付 ${V.c} 元電費；只有合格的茶能賣。</div>`);
G.setHelp('今年的天氣會像哪一種情境？那種天氣，兩種做法的合格率各是多少？多付的電費值不值得？');
const pc = await G.choose({ groups: [{ k: 'p', q: '今年要用哪一種萎凋方式？', opts: [{ v: 'norm', label: '一般萎凋（不開風扇）' }, { v: 'long', label: `加長萎凋＋開風扇（多 ${V.c} 元電費）` }] }], okText: '就這樣做' });
st.plan = pc.p; G.log('plan', { plan: st.plan, good: V.good, year: V.year });
G.setPhase('evidence');
G.setHelp('你是根據什麼做決定的？哪些資料和今年的天氣、合格率、花費有關？');
st.ev = await G.pickColumns({
  step: 'evidence', title: '說明證據：你的選擇是根據哪些資料？（全部選出來）',
  options: [
    { k: 'forecast', label: `預報：今年像${SC[V.year]}` }, { k: 'rate', label: '紀錄板的合格率' }, { k: 'hum', label: `${V.year === 'A' ? '甲' : '乙'}的濕度 ${S8[V.year].H}%` },
    { k: 'fan', label: `風扇電費 ${V.c} 元` }, { k: 'years', label: `張爺爺做茶 ${V.yrs} 年` }, { k: 'flower', label: `柚子樹開了 ${V.fl} 朵花` },
  ],
  need: ['forecast', 'rate'], forbid: ['years', 'flower'],
  note: '點一下選證據，再點一次取消。只選和你的決定<b>有關</b>的資料。', okText: '這些就是我的證據',
  hint: (missing, extra) => extra.length ? '這個資料會改變合格率或花費嗎？' : '你怎麼知道今年是哪一種天氣？合格率是從哪裡看到的？',
});

// ---------- 製茶（動畫，不顯示數字）----------
G.setPhase('process');
G.goal('');
G.say(st.plan === 'long' ? '開風扇，加長萎凋……' : '一般萎凋，讓茶菁慢慢散掉水分……');
leaves.forEach(l => { l.visible = true; });
if (st.plan === 'long') { fanOn = true; AU.fan(); }
const green = new THREE.Color('#4f9a3c'), amber = new THREE.Color('#b0823a'), dull = new THREE.Color('#6f7f4a');
const E = myPlan();
const endColor = E.rate >= 80 ? amber : dull;
for (let i = 0; i < 4; i++) {
  AU.toss();
  await G.tween(1.0, k => { leafMat.color.lerpColors(green, endColor, (i + k) / 4); leaves.forEach((l, j) => { l.position.y += Math.sin((k + j) * 9) * .0015; }); });
}
fanOn = false;
G.say(E.rate >= 80 ? '茶葉散發出蜂蜜般的香氣。' : '有一部分茶葉的水分沒有散好……');
await G.wait(1.4);

// ---------- 結算（自己做）----------
G.setPhase('ledger');
G.setHelp('每一格要用到哪些資料？「做成的茶」和「合格的茶」差在哪裡？只有合格的茶能賣嗎？');
st.ledger = await G.fillTable({
  step: 'ledger', title: `今年的結算（${SC[V.year]}，${st.plan === 'long' ? '加長萎凋＋風扇' : '一般萎凋'}）`,
  rows: [
    { k: 'made', label: '做成的茶', unit: '台斤', answer: E.made },
    { k: 'ok', label: '合格的茶', unit: '台斤', answer: E.ok },
    { k: 'rev', label: '賣茶收入', unit: '元', answer: E.rev },
    { k: 'cost', label: '所有花費', unit: '元', answer: E.cost },
    { k: 'profit', label: '今年賺了', unit: '元', answer: E.profit },
  ],
  hint: wrong => ({
    made: `今年採了幾台斤茶菁？幾台斤茶菁才能做成 1 台斤茶？`,
    ok: '合格率是「哪一個量」的百分之幾？今年的天氣和做法，合格率是多少？',
    rev: '能賣的是哪些茶？著蜒指數是多少，可以賣什麼價？',
    cost: '工錢是按什麼算的？你有沒有開風扇？',
    profit: '賺的錢，是收入扣掉什麼？',
  }[wrong[0].k]),
});
// 成品茶罐
const nJar = Math.min(24, E.ok);
for (let i = 0; i < nJar; i++) { const j = new THREE.Mesh(jarGeo, jarMat); j.position.set(6.1 + (i % 8) * .12, .93, -.15 - Math.floor(i / 8) * .15); j.castShadow = true; scene.add(j); }
L(`合格的茶 ${E.ok} 台斤`, 6.5, 1.45, -.3, { size: .42, w: 300 });
AU.coin(4);
G.setPhase('target');
const ta = await G.choose({ groups: [{ k: 't', q: `張爺爺希望「扣掉所有花費，至少賺 ${V.target} 元」。達成了嗎？`, opts: [{ v: true, label: '達成了' }, { v: false, label: '沒有達成' }] }] });
st.targetAns = ta.t; const met = E.profit >= V.target;
if (ta.t === met) AU.goal(); else AU.wrong();
G.say(met ? `今年賺了 ${E.profit} 元，達成張爺爺的目標！` : `今年賺了 ${E.profit} 元，沒有達到 ${V.target} 元。換另一種萎凋方式會怎樣？`);
await G.wait(1.8);

// ---------- 這些資料能下多強的結論？----------
G.setPhase('claim');
G.setHelp('這次的資料是真實測量的嗎？比較了幾種情境？哪一個情境的著蜒指數比較高？');
let ctries = 0;
while (true) {
  ctries++;
  const c = await G.choose({ groups: [{ k: 'c', q: '鄰居說：「天氣越來越熱，東方美人茶一定會越來越差。」<br>只憑這次的資料，可以這樣說嗎？', opts: [
    { v: 'A', label: '可以，資料證明了天氣熱，茶就比較差' },
    { v: 'B', label: `不能這樣說：這只是兩種遊戲假設的情境，而且這次比較熱的甲，著蜒指數反而比較高` },
    { v: 'C', label: '不能說，因為熱的時候茶菁比較少，茶比較少就是品質比較差' },
  ] }], okText: '回答' });
  st.claim.push(c.c); G.log('claim', { c: c.c, try: ctries });
  if (c.c === 'B') { AU.goal(); break; }
  AU.wrong();
  if (ctries >= 2) { G.say('IRIS 問：這些數字是遊戲假設，還是真實測量？甲的氣溫比較高，著蜒指數是比較高還是比較低？「茶比較少」和「品質比較差」是同一件事嗎？'); }
  else G.hint(c.c === 'A' ? '這次的資料是怎麼來的？甲比較熱，它的著蜒指數比乙高還是低？' : '「數量少」和「品質差」是同一件事嗎？', 'claim');
}

// ---------- 結果 ----------
const done = st.plan === V.good && met;
st.done = done;
S.money += Math.max(0, E.profit) + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD(); TL.setState({ done });
G.log('result', { commission: done, plan: st.plan, good: V.good, profit: E.profit, target: V.target });
const other = econ(V, V.year, st.plan === 'long' ? 'norm' : 'long');
if (done) G.setPose('wave');
AU.setPhase('reflect'); AU.finale();
G.say(done ? '張爺爺：好香的東方美人茶！你用資料說服了我。' : '張爺爺：茶做好了，不過還可以更好……');
G.result({
  title: '東方美人茶', done,
  body: `<ul>
    <li>今年像${SC[V.year]}。你選「${st.plan === 'long' ? '加長萎凋＋風扇' : '一般萎凋'}」：合格率 ${E.rate}%，合格的茶 ${E.ok} 台斤，賺了 <b>${E.profit} 元</b>。</li>
    <li>如果選另一種做法：合格率 ${other.rate}%，會賺 ${other.profit} 元。${st.plan === V.good ? '<span class="ok">你的選擇比較好 ✔</span>' : '<span class="ng">另一種做法比較好</span>'}</li>
    <li>乾熱的甲：茶菁少，但著蜒指數高，可以賣特級。濕熱的乙：茶菁多，但濕度高，萎凋要加長才合格。<b>天氣不同，最好的做法也不同。</b></li>
    <li>委託：${done ? `<span class="ok">完成！張爺爺多給 $${REWARD}，信用 +1★</span>` : '<span class="ng">沒有完成</span>（要選對萎凋方式，並達到目標）'}</li></ul>
    ${G.scaf.help.length ? `<p class="sim">這一關你按了 ${G.scaf.help.length} 次「求助」。</p>` : ''}
    <p class="sim">這一關的溫度、濕度、著蜒指數、合格率和價格都是遊戲假設，用來練習「看條件做決定」，不是真實的農業預測。回到茶山地圖，看看「後測與問卷」開放了沒有。</p>`,
  question: '同一種茶，為什麼天氣不同，萎凋的方式也要跟著改？',
  options: [
    { v: 'A', label: '因為濕度改變了，同一種做法的合格率也會改變；條件變了，最好的做法也跟著變' },
    { v: 'B', label: '因為天氣越熱，茶一定越差，所以都要開風扇' },
    { v: 'C', label: '因為開風扇做的茶，一定比較好' },
  ],
  correct: 'A',
  ok: '對！做決定前先看條件：今年的天氣是哪一種？在那種天氣下，每一種做法的結果是什麼？花費值不值得？這就是用數學「建模」。',
  ng: '回頭看製茶紀錄板：乾熱時，一般萎凋的合格率比較高；濕熱時，加長萎凋比較高。同一種做法，在不同條件下結果不一樣，所以沒有「一定比較好」的做法。',
});
