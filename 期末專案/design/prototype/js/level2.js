// 第二關｜新田雨後觀察：差不變的成立條件
// 數學：雨前差＝A0−B0；雨後各增加 incA、incB → 差變成 (A0+incA)−(B0+incB)；
//       只有兩田增加一樣多時，差才不變。數值皆為遊戲模擬假設（「分」是遊戲中的土壤水分指數）。
import { THREE, createGame, makeVariant } from './core.js';

// 三種語言版本（直接語序、反向表述、條件先述／未知量位置改變）；數字每次重新產生。
// 條件：雨前差 12～25 分；原田增加得比新田多至少 5 分；兩場雨後原田仍在水柱刻度內（≤95）。
const genL2 = R => {
  const A = R.int(50, 70), d = R.int(12, 25), incA = R.int(10, 20), incB = R.int(2, 8);
  if (incA - incB < 5 || A + incA + 10 > 95 || incA - incB === d) return null;
  return { A, B: A - d, incA, incB, x: R.int(8, 20) };
};
const TEMPLATES = [
  { id: 'L2-V1-direct', base: { A: 60, B: 40, incA: 15, incB: 5, x: 0 }, gen: genL2,
    make: n => ({ sentences: [
      { t: '上個月，我在東邊山坡開了一塊新田。', rel: false },
      { t: `雨前，原田的土壤水分是 ${n.A} 分，新田是 ${n.B} 分。`, rel: true, role: 'before' },
      { t: '新田的土剛翻過，顏色比較淺。', rel: false },
      { t: `下了一場雨後，原田留下的水增加了 ${n.incA} 分，新田只增加 ${n.incB} 分。`, rel: true, role: 'inc' },
    ], task: '請幫我比一比：雨後兩塊田的水分差距，和雨前一樣嗎？' }) },
  { id: 'L2-V2-reverse', base: { A: 70, B: 50, incA: 18, incB: 6, x: 12 }, gen: genL2,
    make: n => ({ sentences: [
      { t: `雨前，新田的水分比原田少 ${n.A - n.B} 分，原田是 ${n.A} 分。`, rel: true, role: 'before' },
      { t: `原田旁邊的老茶樹已經種了 ${n.x} 年。`, rel: false },
      { t: `雨後，新田只增加 ${n.incB} 分，原田增加了 ${n.incA} 分。`, rel: true, role: 'inc' },
      { t: '下雨那天，山上起了大霧。', rel: false },
    ], task: `新田和原田的水分差距，雨後還是 ${n.A - n.B} 分嗎？` }) },
  { id: 'L2-V3-condition-first', base: { A: 55, B: 35, incA: 12, incB: 4, x: 15 }, gen: genL2,
    make: n => ({ sentences: [
      { t: `這場雨讓原田的水分增加 ${n.incA} 分，新田增加 ${n.incB} 分。`, rel: true, role: 'inc' },
      { t: `新田今年種了 ${n.x} 棵小茶苗。`, rel: false },
      { t: `雨前原田有 ${n.A} 分水，比新田多 ${n.A - n.B} 分。`, rel: true, role: 'before' },
      { t: '雨停之後，鳥都飛回來了。', rel: false },
    ], task: '雨後，原田比新田多多少分水？和雨前比，差距變了嗎？' }) },
];
const V = makeVariant(2, TEMPLATES);
const RAIN2 = 10;            // 第二場雨：保護好新田後，兩塊田都增加 10 分（遊戲假設）
const DECISIONS = [
  { v: 'cover', name: '草生覆蓋', cost: 300, desc: '在新田種草、鋪稻草，雨水不容易流走。', income: 200, protect: true },
  { v: 'assess', name: '專業評估', cost: 500, desc: '請專家來看坡地，再依建議處理。', income: 200, protect: true },
  { v: 'pause', name: '暫緩開墾', cost: 0, desc: '今年先不種新田，讓它長回野草。', income: 0, protect: true },
  { v: 'ditch', name: '只挖排水溝', cost: 100, desc: '挖一條溝把水引走，土還是裸露的。', income: 150, protect: false },
];
const INCOME_A = 600, REWARD = 400;

const G = await createGame({
  level: 2, title: '新田雨後觀察', season: '第 1 年・秋', env: 'assets/slope_env.glb',
  intro: '<p>陳叔叔在山坡上開了一塊新田，想知道它和原來的田有什麼不同。到雨量站幫他測量、比較，再決定怎麼照顧新田。</p>',
  camera: { pos: [1.0, 5.2, 10.5], target: [0, 1.2, 0.2], minD: 7, maxD: 18, shift: .13 },
  farmerStart: { x: 1.6, y: 0, z: 4.0 },
});
const { scene, AU, TL, S, $ } = G;
G.variant = V.tag;
G.V = V;
const st = G.st = { A: 0, B: 0, measured: {}, decision: null, rulerTries: {}, rulerValues: {}, predA: null, predB: null, changeAns: null, diffBAns: null };

// ---------------- 文字標籤（永遠看得到） ----------------
function label(text, { size = 1, color = '#1a3348', bg = 'rgba(229,230,245,.92)' } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, fog: false, transparent: true }));
  sp.renderOrder = 10; sp.scale.set(1.1 * size, .41 * size, 1);
  sp.setText = (t, col = color) => {
    const g = c.getContext('2d'); g.clearRect(0, 0, 256, 96);
    if (!t) { tex.needsUpdate = true; return; }
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 8, 248, 80, 14); g.fill();
    g.strokeStyle = '#296ca3'; g.lineWidth = 5; g.stroke();
    g.fillStyle = col; g.font = 'bold 44px "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, 128, 50); tex.needsUpdate = true;
  };
  sp.setText(text); scene.add(sp); return sp;
}

// ---------------- 田地 ----------------
const COL = { tea: '#2f6e55', seed: '#4f9a6c', soilA: '#6b5444', bare: '#a8865f', straw: '#c9ae6a', grass: '#8fae86', mud: '#8a6a45' };
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pickables = [];
// 原田（平台頂面 y=0.5）
const fieldA = new THREE.Group(); fieldA.position.set(-3.3, .5, -1.1); scene.add(fieldA);
const soilA = new THREE.Mesh(new THREE.BoxGeometry(4.2, .06, 3.4), G.std(COL.soilA)); soilA.position.y = .03; soilA.receiveShadow = true; fieldA.add(soilA);
const bushGeo = new THREE.IcosahedronGeometry(1, 1);
for (const dz of [-1.1, 0, 1.1]) for (const dx of [-1.6, -.8, 0, .8, 1.6]) {
  const s = .9 + rnd() * .2, b = new THREE.Mesh(bushGeo, G.std(COL.tea));
  b.scale.set(.36 * s, .28 * s, .32 * s); b.position.set(dx, .26, dz); b.castShadow = b.receiveShadow = true; fieldA.add(b); pickables.push(b);
}
pickables.push(soilA); [soilA, ...fieldA.children].forEach(m => m.userData.field = 'A');
// 新田（斜坡：前低後高）
const slopeAng = Math.atan2(1.15, 3.4), slopeLen = Math.hypot(3.4, 1.15);
const fieldB = new THREE.Group(); fieldB.position.set(3.3, .625 + .03, -1.1); fieldB.rotation.x = slopeAng; scene.add(fieldB);
const soilB = new THREE.Mesh(new THREE.BoxGeometry(4.2, .05, slopeLen), G.std(COL.bare)); soilB.receiveShadow = true; fieldB.add(soilB);
soilB.userData.field = 'B'; pickables.push(soilB);
const seedlings = new THREE.Group(); fieldB.add(seedlings);
for (const dz of [-1.1, 0, 1.1]) for (const dx of [-1.6, -.8, 0, .8, 1.6]) {
  const b = new THREE.Mesh(bushGeo, G.std(COL.seed)); b.scale.set(.16, .14, .16); b.position.set(dx, .12, dz); b.castShadow = true; seedlings.add(b);
}
const cover = new THREE.Group(); cover.scale.y = .001; cover.visible = false; fieldB.add(cover);
const strawStrips = new THREE.Group(); cover.add(strawStrips);
for (const dz of [-.55, .55, 1.6, -1.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.9, .03, .28), G.std(COL.straw)); m.position.set(0, .04, dz); strawStrips.add(m); }
const tuftGeo = new THREE.ConeGeometry(.08, .22, 4), tuftMat = G.std(COL.grass);
for (let k = 0; k < 46; k++) { const m = new THREE.Mesh(tuftGeo, tuftMat); m.position.set(rnd() * 4 - 2, .12, rnd() * 3.4 - 1.7); cover.add(m); }
// 逕流（只在新田裸露時下雨才出現）
const runTex = (() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d');
  for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(120,85,50,.9)'; g.fillRect(8, y, 16, 9); }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
})();
const runMat = new THREE.MeshBasicMaterial({ map: runTex, transparent: true, opacity: 0, depthWrite: false });
for (const dx of [-1.3, 0, 1.2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.22, slopeLen), runMat); m.rotation.x = -Math.PI / 2; m.position.set(dx, .04, 0); fieldB.add(m); }
const mud = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: COL.mud, transparent: true, opacity: 0, depthWrite: false }));
mud.rotation.x = -Math.PI / 2; mud.scale.set(1.9, .55, 1); mud.position.set(3.3, .035, 1.15); scene.add(mud);

const nameA = label('原田', { size: .9 }); nameA.position.set(-3.3, 1.75, .9);
const nameB = label('新田', { size: .9 }); nameB.position.set(3.3, 1.75, .9);

// ---------------- 雨量站：兩根水柱 ----------------
const K = .025, BASE = .15, TZ = 2.35, TX = { A: -.55, B: .55 };
const lv = { A: 0, B: 0 };          // 目前顯示的水位（分）
const tubes = {};
for (const k of ['A', 'B']) {
  const g = new THREE.Group(); g.position.set(TX[k], BASE, TZ); scene.add(g);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 100 * K, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: '#e5e6f5', transparent: true, opacity: .28, roughness: .1, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.y = 50 * K; g.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, 1, 20), new THREE.MeshStandardMaterial({ color: k === 'A' ? '#296ca3' : '#3b86b8', roughness: .3 }));
  g.add(water);
  for (let v = 10; v <= 100; v += 10) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(v % 50 ? .12 : .2, .015, .02), new THREE.MeshBasicMaterial({ color: '#1a3348', fog: false }));
    t.position.set(k === 'A' ? -.2 : .2, v * K, .2); g.add(t);
  }
  const cap = label(k === 'A' ? '原田' : '新田', { size: .55 }); cap.position.set(TX[k], BASE - .25, TZ + .3);
  const val = label('', { size: .7 }); val.position.set(TX[k] + (k === 'A' ? -.75 : .75), BASE, TZ);
  tubes[k] = { g, water, val };
}
const scaleLbl = [0, 50, 100].map(v => { const s = label(String(v), { size: .4 }); s.position.set(-1.0, BASE + v * K, TZ); return s; });
function setLevel(k, v) {
  lv[k] = v; const t = tubes[k];
  t.water.scale.y = Math.max(v * K, .001); t.water.position.y = v * K / 2;
  t.water.visible = v > .2;
  t.val.position.y = BASE + v * K; t.val.setText(v > .2 ? `${Math.round(v)} 分` : '');
}
setLevel('A', 0); setLevel('B', 0);

// ---------------- 差距尺 ----------------
const ruler = new THREE.Group(); ruler.visible = false; scene.add(ruler);
const rMat = new THREE.MeshBasicMaterial({ color: '#f2c94c', fog: false });
const bar = new THREE.Mesh(new THREE.BoxGeometry(.07, 1, .07), rMat); ruler.add(bar);
const armTop = new THREE.Mesh(new THREE.BoxGeometry(.42, .05, .05), rMat); armTop.position.x = -.21; ruler.add(armTop);
const armBot = new THREE.Mesh(new THREE.BoxGeometry(.42, .05, .05), rMat); armBot.position.x = .21; ruler.add(armBot);
const knob = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshBasicMaterial({ color: '#35e9d1', fog: false })); ruler.add(knob);
const knobHit = new THREE.Mesh(new THREE.SphereGeometry(.38, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); ruler.add(knobHit);
const ticks = [];
for (let v = 5; v <= 100; v += 5) { const t = new THREE.Mesh(new THREE.BoxGeometry(v % 10 ? .08 : .14, .012, .08), new THREE.MeshBasicMaterial({ color: '#1a3348', fog: false })); ruler.add(t); ticks.push({ t, v }); }
const gapBox = new THREE.Mesh(new THREE.BoxGeometry(.3, 1, .3), new THREE.MeshBasicMaterial({ color: '#d9534f', transparent: true, opacity: 0, fog: false, depthWrite: false }));
gapBox.position.set(TX.B, 0, TZ); scene.add(gapBox);
const rLbl = label('', { size: .75, color: '#296ca3' });
const R = { len: 0, active: false };
function drawRuler() {
  const top = BASE + lv.A * K, L = R.len * K, bot = top - L;
  ruler.position.set(0, 0, TZ + .02);
  bar.scale.y = Math.max(L, .001); bar.position.y = top - L / 2;
  armTop.position.y = top; armBot.position.y = bot; knob.position.y = bot; knobHit.position.y = bot;
  for (const { t, v } of ticks) { t.visible = v <= R.len; t.position.set(-.06, top - v * K, 0); }
  rLbl.position.set(0, top - L / 2, TZ + .5); rLbl.setText(`${R.len} 分`);
  // 尺的下端和新田水面之間的空隙（紅色）
  const gap = (top - L) - (BASE + lv.B * K);
  gapBox.scale.y = Math.max(Math.abs(gap), .001); gapBox.position.y = (top - L + BASE + lv.B * K) / 2;
  if ($('rval')) $('rval').textContent = `${R.len} 分`;
}
function setLen(n) { const m = Math.max(0, Math.min(Math.round(lv.A), Math.round(n))); if (m !== R.len) AU.rulerTick(m); R.len = m; drawRuler(); }
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -TZ), hitP = new THREE.Vector3();
G.dragger = {
  test: e => R.active && !!G.pick(e, [knobHit]),
  move: e => { if (G.ray(e).ray.intersectPlane(dragPlane, hitP)) setLen((BASE + lv.A * K - hitP.y) / K); },
  end: () => G.log('ruler_drag', String(R.len)),
};

// 量差距：回傳嘗試次數（答對才結束）
function measureRuler(target, stage) {
  return new Promise(res => {
    R.active = true; ruler.visible = true; drawRuler();
    st.rulerTries[stage] = 0; st.rulerValues[stage] = [];
    const p = G.panel(`<div class="q">差距尺：拖動青色圓球對準<b>新田的水面</b>（也可以用按鈕）</div>
      <div class="ruler"><button class="opt" data-d="-5">−5</button><button class="opt" data-d="-1">−1</button><span class="val" id="rval">${R.len} 分</span><button class="opt" data-d="1">＋1</button><button class="opt" data-d="5">＋5</button></div>
      <button class="btn" id="rOk">量好了</button>`);
    p.onclick = e => {
      const b = e.target.closest('[data-d]'); if (b) { setLen(R.len + +b.dataset.d); return; }
      if (e.target.id !== 'rOk') return;
      st.rulerTries[stage]++; st.rulerValues[stage].push(R.len);
      G.log('ruler_submit', { stage, len: R.len, target, try: st.rulerTries[stage] });
      if (R.len === target) { R.active = false; G.panel(''); AU.fit(); G.toast(`差距 ${target} 分`, '#296ca3'); return res(st.rulerTries[stage]); }
      AU.gap(); flashGap();
      if (stage === 'after1' && R.len === V.incA - V.incB) G.say(`${V.incA}−${V.incB} 算的是兩塊田<b>增加量</b>的差。尺要量的是兩根水柱<b>水面</b>之間的距離喔。`);
      else if (R.len > target) G.say('尺拉太長了，下端已經低過新田的水面。往上收一點。');
      else G.say('尺的下端還沒碰到新田的水面，再往下拉。看紅色的空隙。');
      if (st.rulerTries[stage] >= 3) G.say(G.$('say').innerHTML + ' 提示：新田水面在右邊水柱旁的數字。');
    };
  });
}
async function flashGap() { await G.tween(1, k => { gapBox.material.opacity = Math.abs(Math.sin(k * Math.PI * 3)) * .7; }); gapBox.material.opacity = 0; }

// ---------------- 雨 ----------------
const N = 700, rainPos = new Float32Array(N * 6);
for (let i = 0; i < N; i++) { const x = rnd() * 14 - 7, y = rnd() * 9, z = rnd() * 9 - 5; rainPos.set([x, y, z, x, y - .35, z], i * 6); }
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#cfd9e8', transparent: true, opacity: .7 }));
rain.visible = false; scene.add(rain);
let runoffOn = false;
G.onFrame((dt, el) => {
  if (rain.visible) {
    const a = rainGeo.attributes.position.array;
    for (let i = 0; i < N; i++) { const o = i * 6; let y = a[o + 1] - dt * 11; if (y < 0) y += 9; a[o + 1] = y; a[o + 4] = y - .35; }
    rainGeo.attributes.position.needsUpdate = true;
  }
  runTex.offset.y -= dt * (runoffOn ? 1.6 : 0);
  runMat.opacity += ((runoffOn ? .85 : 0) - runMat.opacity) * .05;
  knob.scale.setScalar(R.active ? 1 + .15 * Math.sin(el * 5) : 1);
});
async function doRain(incA, incB, bare, dur = 3.5) {
  const a0 = lv.A, b0 = lv.B;
  rain.visible = true; runoffOn = bare; AU.rain(true, dur);
  AU.tones(() => [lv.A, lv.B], dur);
  const sun0 = G.sun.intensity;
  await G.tween(dur, k => {
    const e = G.ease(Math.min(1, k * 1.1));
    setLevel('A', a0 + incA * e); setLevel('B', b0 + incB * e);
    G.sun.intensity = sun0 * (1 - .45 * Math.sin(Math.PI * k));
    if (ruler.visible) drawRuler();
    if (bare) mud.material.opacity = Math.min(.75, k * .9);
  });
  setLevel('A', a0 + incA); setLevel('B', b0 + incB); if (ruler.visible) drawRuler();
  rain.visible = false; runoffOn = false; G.sun.intensity = sun0;
}

// ---------------- 數據表 ----------------
const T = { before: {}, after1: {}, after2: {} };
function table() {
  const c = (r, k) => T[r][k] === undefined ? '<td class="q">?</td>' : `<td>${T[r][k]}</td>`;
  G.goal(`<div class="k">陳叔叔的雨量紀錄（單位：分）</div>
    <table class="dtable"><tr><th></th><th>原田</th><th>新田</th><th>差距</th></tr>
    <tr><th>雨前</th>${c('before', 'A')}${c('before', 'B')}${c('before', 'D')}</tr>
    <tr><th>第一場雨後</th>${c('after1', 'A')}${c('after1', 'B')}${c('after1', 'D')}</tr>
    <tr><th>第二場雨後</th>${c('after2', 'A')}${c('after2', 'B')}${c('after2', 'D')}</tr></table>
    <div class="sim">數值是遊戲模擬假設，不代表所有坡地都一樣。</div>`);
}

// ---------------- 測量雨前水分（走到田邊的水分計） ----------------
const STAND = { A: { x: -2.6, y: 0, z: 1.45 }, B: { x: 4.0, y: 0, z: 1.45 } };
async function measure(k) {
  if (st.measured[k]) return;
  if (G.F.busy) { st.queued = k; return; }   // 正在走路時點另一塊田：走完再去
  G.F.busy = true;
  await G.walk([STAND[k]]);
  G.setPose('observe'); G.log('measure', k);
  const v = k === 'A' ? V.A : V.B; AU.fill(v);
  await G.tween(1.1, e => setLevel(k, v * G.ease(e)));
  st.measured[k] = true; T.before[k] = v; table();
  G.setPose('front'); G.F.busy = false;
  if (st.queued && st.queued !== k) { const q = st.queued; st.queued = null; measure(q); }
}
const sensors = [];
for (const [k, x] of [['A', -3.3], ['B', 3.3]]) {
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 1.4, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(x, .7, .89); hit.userData.field = k; scene.add(hit); sensors.push(hit);
}
const ring = new THREE.Mesh(new THREE.TorusGeometry(.35, .04, 8, 24), new THREE.MeshBasicMaterial({ color: '#35e9d1', fog: false, transparent: true }));
ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
let hoverField = null;
G.onHover(e => { const h = G.phase === 'measure' ? G.pick(e, [...sensors, ...pickables]) : null; hoverField = h ? h.object.userData.field : null; return !!hoverField; });
G.measure = measure; G.setLen = setLen; G.R = R;
G.onTap(e => {
  const h = G.pick(e, [...sensors, ...pickables]); if (!h) return false;
  if (G.phase === 'measure') measure(h.object.userData.field);
  else if (G.phase === 'read' || G.phase === 'predict') G.say('先完成上面的步驟喔。');
  return true;
});
G.onFrame((dt, el) => {
  const want = G.phase === 'measure' ? ['A', 'B'].find(k => !st.measured[k]) : null;
  ring.visible = !!want;
  if (want) { ring.position.set(want === 'A' ? -3.3 : 3.3, .05, .89); ring.scale.setScalar(1 + .15 * Math.sin(el * 4)); ring.material.opacity = hoverField === want ? 1 : .7; }
});

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const dec = DECISIONS.find(d => d.v === st.decision);
  const expectB = dec && !dec.protect ? 'bigger' : 'same';
  const distractors = G.distractorsMarked(V.sentences);
  const mis = [];
  if (st.predA === 'same') mis.push('same_rain_same_change');
  if ((st.rulerValues.after1 || []).includes(V.incA - V.incB)) mis.push('diff_of_increase');
  if (st.changeAns === (V.A + V.incA) - (V.B + V.incB)) mis.push('change_vs_diff');
  if (st.predB && st.predB !== expectB) mis.push('predB_wrong');
  if ((st.rulerTries.before || 0) >= 3) mis.push('ruler_misalign');
  if (dec && !dec.protect) mis.push('bare_slope');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  return {
    distractor_marks: distractors, commission: !!(dec && dec.protect), reflect, reflect_correct: reflect === 'A',
    misconceptions: mis.join(';'),
    extra: JSON.stringify({ predA: st.predA, predB: st.predB, ruler: st.rulerValues, change: st.changeAns, diffB: st.diffBAns, decision: st.decision }),
  };
};

// ================= 關卡流程 =================
await G.started;
await G.read({
  owner: '陳叔叔', sentences: V.sentences, task: V.task,
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」有告訴我們兩塊田<b>水分</b>的數量嗎？${/\d|十/.test(extra[0].t) ? '有數字不一定是我們要的資料喔。' : ''}`;
    if (missing.length === 2) return '還沒圈到喔。找一找：哪一句說了<b>雨前</b>的水分？哪一句說了<b>雨後各增加多少</b>？';
    return missing[0].role === 'before' ? '還少一句：哪一句告訴你<b>雨前</b>兩塊田的水分？' : '還少一句：哪一句告訴你雨後兩塊田<b>各增加多少</b>？';
  },
});
table();

// 預測（第一場雨）
G.setPhase('predict');
G.say('先猜一猜，等一下用雨量站驗證。猜錯沒關係！');
const p1 = await G.choose({
  groups: [{ k: 'a', q: `這場雨，原田增加 ${V.incA} 分、新田增加 ${V.incB} 分。雨後兩塊田的水分差距會？`, opts: [{ v: 'bigger', label: '變大' }, { v: 'same', label: '一樣' }, { v: 'smaller', label: '變小' }] }],
  okText: '預測好了，去雨量站',
});
st.predA = p1.a; G.log('predict', { stage: 'rain1', v: p1.a });

// 測量雨前水分
G.setPhase('measure');
G.say('點<b>原田</b>和<b>新田</b>旁邊亮青色圈的水分計，小茶農會去測量雨前的水分。');
await new Promise(res => { const iv = setInterval(() => { if (st.measured.A && st.measured.B && !G.F.busy) { clearInterval(iv); res(); } }, 200); });
await G.walk([{ x: 1.5, y: 0, z: 3.4 }]);

// 量雨前差距
G.setPhase('ruler', 'before');
G.say('雨量站的兩根水柱顯示雨前水分。拖動<b>差距尺</b>下端的青色圓球，往下拉到新田的水面。');
await measureRuler(V.A - V.B, 'before');
T.before.D = V.A - V.B; table();

// 第一場雨
G.setPhase('rain1');
G.say(`要下雨了！注意看：原田會增加 ${V.incA} 分，新田增加 ${V.incB} 分。差距尺會跟著原田的水面一起移動。`);
G.actions('<button class="btn" id="rainGo">開始下雨 🌧</button>');
await new Promise(res => { $('rainGo').onclick = res; });
G.actions('');
await doRain(V.incA, V.incB, true);
const A1 = V.A + V.incA, B1 = V.B + V.incB, D1 = A1 - B1;
T.after1.A = A1; T.after1.B = B1; table();
AU.gap(); flashGap();
G.say('咦？差距尺<b>對不準</b>新田的水面了（紅色空隙）。新田表面的土還是裸露的，雨水流走了一些。再量一次雨後的差距！');
await G.wait(1.2);
G.setPhase('ruler', 'after1');
await measureRuler(D1, 'after1');
T.after1.D = D1; table();

// 差距變了多少
const chg = V.incA - V.incB;
const optsChg = [...new Set([chg, V.incA, D1, 0])].sort((a, b) => a - b);
const c1 = await G.choose({ groups: [{ k: 'c', q: `差距從 ${V.A - V.B} 分變成 ${D1} 分，變大了幾分？`, opts: optsChg.map(v => ({ v, label: `${v} 分` })) }] });
st.changeAns = c1.c; G.log('change_answer', { v: c1.c, correct: chg });
if (c1.c === chg) { AU.goal(); G.say(`對！原田多增加了 ${V.incA}−${V.incB}＝${chg} 分，所以差距變大 ${chg} 分。兩塊田<b>增加得不一樣多</b>，差距就會變。`); }
else { AU.tick(); G.say(`再看一次表格：雨前差 ${V.A - V.B}、雨後差 ${D1}，${D1}−${V.A - V.B}＝${chg}。原田比新田多增加了 ${V.incA}−${V.incB}＝${chg} 分。`); }
await G.wait(2.2);

// 決定怎麼照顧新田
G.setPhase('decide');
G.say('新田的土裸露，雨水會帶走泥土。要怎麼照顧新田？每個方法都有花費。');
const dec = await new Promise(res => {
  let sel = null;
  const draw = () => {
    const p = G.panel(`<div class="q">選一個照顧新田的方法</div>
      <div class="cards">${DECISIONS.map(d => `<button class="card2 ${sel === d.v ? 'on' : ''}" data-v="${d.v}"><b>${d.name}</b><small>花費 $${d.cost}</small><br>${d.desc}</button>`).join('')}</div>
      <div class="note">效果是遊戲模擬假設，不代表所有坡地結果都一樣。</div>
      <button class="btn" id="decOk" ${sel ? '' : 'disabled'}>決定</button>`);
    p.onclick = e => {
      const b = e.target.closest('.card2'); if (b) { sel = b.dataset.v; AU.tick(); G.log('choose', { k: 'decision', v: sel }); draw(); }
      if (e.target.id === 'decOk' && sel) { G.panel(''); res(DECISIONS.find(d => d.v === sel)); }
    };
  };
  draw();
});
st.decision = dec.v; S.money -= dec.cost; G.updateHUD(); G.log('decision', { v: dec.v, cost: dec.cost });
G.F.busy = true;
await G.walk([STAND.B]); G.setPose('pick');
if (dec.v === 'assess') { G.say('評估員：這塊坡地的土比較鬆，建議先做<b>草生覆蓋</b>。（已包含在評估費用中）'); await G.wait(1.5); }
if (dec.v === 'cover' || dec.v === 'assess') {
  cover.visible = true; AU.cover();
  await G.tween(1, k => { cover.scale.y = Math.max(k, .001); mud.material.opacity = .75 * (1 - k); });
} else if (dec.v === 'pause') {
  strawStrips.visible = false; cover.visible = true; AU.cover();
  await G.tween(1, k => { cover.scale.y = Math.max(k, .001); seedlings.scale.setScalar(Math.max(1 - k, .001)); mud.material.opacity = .75 * (1 - k); });
} else {
  AU.tick(); G.say('挖好排水溝了，但新田的土還是裸露的。');
  await G.wait(1);
}
G.setPose('front'); G.F.busy = false;
const protect = dec.protect, incB2 = protect ? RAIN2 : 5;

// 第二場雨的預測
G.setPhase('predict', 'rain2');
const q2 = protect ? `又要下雨了。新田有草覆蓋後，這次兩塊田都會增加 ${RAIN2} 分。差距會？`
                   : `又要下雨了。這次原田增加 ${RAIN2} 分，新田因為土還是裸露、只增加 5 分。差距會？`;
const p2 = await G.choose({ groups: [{ k: 'b', q: q2, opts: [{ v: 'bigger', label: '變大' }, { v: 'same', label: '一樣' }, { v: 'smaller', label: '變小' }] }], okText: '開始下雨 🌧' });
st.predB = p2.b; G.log('predict', { stage: 'rain2', v: p2.b });

G.setPhase('rain2');
G.say('看好差距尺！');
await doRain(RAIN2, incB2, !protect);
const A2 = A1 + RAIN2, B2 = B1 + incB2, D2 = A2 - B2;
T.after2.A = A2; T.after2.B = B2; table();
if (D2 === D1) {
  AU.fit(); G.toast('差距尺剛好對準！差不變', '#1f7a4d');
  G.say(`兩塊田都增加 ${RAIN2} 分，差距尺跟著原田往上移，下端<b>剛好</b>對準新田的水面。`);
} else {
  AU.gap(); flashGap(); G.toast('又對不準了！', '#d9534f');
  G.say(`原田增加 ${RAIN2} 分、新田只增加 5 分，差距又變大了 ${D2 - D1} 分。裸露的坡地留不住雨水。`);
}
await G.wait(1.6);
const c2 = await G.choose({ groups: [{ k: 'd', q: '第二場雨後，兩塊田的差距是幾分？', opts: [...new Set([D1 - 5, D1, D2, D1 + 10])].sort((a, b) => a - b).map(v => ({ v, label: `${v} 分` })) }] });
st.diffBAns = c2.d; G.log('diff_answer', { v: c2.d, correct: D2 });
T.after2.D = D2; table();
if (c2.d === D2) AU.goal(); else AU.tick();

// 結果
const done = protect;
const income = INCOME_A + dec.income;
S.money += income + (done ? REWARD : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
G.updateHUD();
TL.setState({ done });
G.log('result', { decision: dec.v, income, commission: done, D0: V.A - V.B, D1, D2 });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '陳叔叔：謝謝你！新田保護好了。回答 IRIS 的問題吧。' : '陳叔叔：新田的土一直被雨水帶走……下次要不要換個方法？');
const yes = (a, b) => a === b ? '<span class="ok">✔ 答對了</span>' : `<span class="ng">✘ 實際是「${{ bigger: '變大', same: '一樣', smaller: '變小' }[b]}」</span>`;
G.result({
  title: '秋天的雨量報告', done,
  body: `<ul>
    <li>雨前差距 <b>${V.A - V.B}</b> 分 → 第一場雨後 <b>${D1}</b> 分（原田多增加 ${chg} 分，差距變大）。</li>
    <li>第二場雨後 <b>${D2}</b> 分：${D2 === D1 ? '兩塊田增加一樣多，<b>差距不變</b>。' : '兩塊田增加不一樣多，差距又變了。'}</li>
    <li>照顧新田：${dec.name}（花費 $${dec.cost}）。收入 $${income.toLocaleString()}。</li>
    <li>委託：${done ? `<span class="ok">完成！陳叔叔多給 $${REWARD}，信用 +1★</span>` : '<span class="ng">沒有完成</span>（新田的土還是裸露，雨水和泥土一直流走）'}</li></ul>
    <h3>你的預測</h3>
    <p>第一場雨後差距：你猜「${{ bigger: '變大', same: '一樣', smaller: '變小' }[st.predA]}」　${yes(st.predA, 'bigger')}</p>
    <p>第二場雨後差距：你猜「${{ bigger: '變大', same: '一樣', smaller: '變小' }[st.predB]}」　${yes(st.predB, D2 === D1 ? 'same' : 'bigger')}</p>
    ${done ? '' : '<p>想看看差距<b>不變</b>是什麼樣子？按「再玩一次」，試試保護新田土壤的方法。</p>'}
    <p class="sim">本關數值是遊戲模擬假設。</p>`,
  question: '什麼時候，兩塊田的水分差距會保持不變？',
  options: [{ v: 'A', label: '兩塊田增加一樣多的時候' }, { v: 'B', label: '只要是下同一場雨' }, { v: 'C', label: '兩塊田的水都有變多的時候' }],
  correct: 'A',
  ok: `第一場雨，兩塊田增加得不一樣多（${V.incA} 和 ${V.incB}），差距就變了；兩塊田增加一樣多時，差距才不變。這就是「差不變」的條件。`,
  ng: '回頭看表格：第一場雨也是同一場雨、兩塊田的水也都變多了，差距卻變了。差距不變的那一次，有什麼不一樣？',
});
