// 第一關｜十格梯田：和不變（M＋G＝10）
import { THREE, createGame, makeVariant, zh } from './core.js';

// 田地固定十塊（場景就是十塊田）；起始與目標的微霧田塊數、水塔容量每次重新產生。
// 條件：目標塊數的用水剛好放得進水塔，多改一塊就會缺水（水塔＝目標×10＋1～8 格）。
const TEMPLATES = [
  { id: 'L1-V1-direct', base: { start: 4, target: 6, tank: 62, order: 1, cup: 0 },
    gen: R => { const start = R.int(2, 5), target = R.int(start + 1, Math.min(8, start + 3)); return { start, target, tank: target * 10 + R.int(1, 8), order: R.int(0, 9999), cup: R.int(0, 2) }; },
    make: n => ({ sentences: [
      { t: '今年夏天會比較乾。', rel: false },
      { t: '圍籬已經固定，只能圍十塊田。', rel: true },
      { t: `請把微霧田從${zh(n.start)}塊增加到${zh(n.target)}塊。`, rel: true },
      { t: ['做好了，我請你喝新茶！', '做好了，我送你一包茶餅！', '做好了，來我家吃飯！'][n.cup], rel: false },
    ] }) },
  { id: 'L1-V2-reverse', base: { start: 3, target: 5, tank: 54, order: 2, cup: 0 },
    gen: R => { const start = R.int(2, 5), target = R.int(start + 1, Math.min(8, start + 3)); return { start, target, tank: target * 10 + R.int(1, 8), order: R.int(0, 9999), cup: R.int(0, 2) }; },
    make: n => ({ sentences: [
      { t: `微霧田現在有${zh(n.start)}塊，我想改成${zh(n.target)}塊。`, rel: true },
      { t: ['山上的茶花開了。', '今年的茶苗是從鄰村買的。', '早上的霧很濃。'][n.cup], rel: false },
      { t: '可是圍籬不能再移，田地一共就是十塊。', rel: true },
      { t: '水塔是去年剛裝好的。', rel: false },
    ] }) },
];
const V = makeVariant(1, TEMPLATES);
// 一開始是微霧田的田號（依種子打散）
const startM = (() => { let s = V.order + 1; const idx = [...Array(10).keys()]; for (let i = 9; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx.slice(0, V.start); })();
const CFG = {
  startM, startN: V.start,
  targetM: V.target, total: 10,
  tank: V.tank, waterPerM: 10,   // 每塊微霧田一季用 10 格
  yieldM: 30, yieldG: 18, yieldWilt: 8, pricePerKg: 5,
  reward: 600,
};
const SENTENCES = V.sentences;

const G = await createGame({
  level: 1, title: '十格梯田', season: '第 1 年・夏', env: 'assets/terrace_env.glb',
  intro: '<p>你是山上的小茶農。林阿嬤送來一張委託帖，請你幫她改造茶園。先讀懂委託，再動手。</p>',
  camera: { pos: [6.2, 7.4, 11.8], target: [0.6, 0.5, -0.9] },
  farmerStart: { x: 1.15, y: 0, z: 1.95 },
});
const { scene, AU, TL, S, $ } = G;
G.CFG = CFG; G.variant = V.tag; G.V = V;
S.predTotal = null; S.predG = null; S.converted = [];

// ---------------- 田地 ----------------
const COL = {
  soilM: new THREE.Color('#6b5444'), soilG: new THREE.Color('#6f9a7c'),
  teaM: new THREE.Color('#2f6e55'), teaG: new THREE.Color('#3f8466'), wilt: new THREE.Color('#a8904e'),
  straw: '#c9ae6a', grass: '#8fae86', metal: '#296ca3',
};
const XS = [-4, -2, 0, 2, 4];
const ROWS = [{ zt: .35, y0: -.9, y1: 1.3, stand: .95 }, { zt: 1.05, y0: 1.7, y1: 3.9, stand: -1.55 }];
const plots = [], pickables = [];
const mistTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function makePlot(i) {
  const r = Math.floor(i / 5), c = i % 5, R = ROWS[r];
  const x = XS[c], zc = -(R.y0 + R.y1) / 2, top = R.zt + .08;
  const g = new THREE.Group(); g.position.set(x, 0, zc); scene.add(g);
  const p = { i, r, c, x, zc, top, g, type: 'G', k: 0, wilted: false, zone: r + 1 };
  p.soil = new THREE.Mesh(new THREE.BoxGeometry(1.8, .08, 2.2), G.std(COL.soilG.clone()));
  p.soil.position.y = R.zt + .04; p.soil.receiveShadow = true; g.add(p.soil);
  p.bushes = [];
  const bushGeo = new THREE.IcosahedronGeometry(1, 1);
  for (const dz of [-.5, .5]) for (const dx of [-.55, 0, .55]) {
    const s = .9 + rnd() * .2;
    const b = new THREE.Mesh(bushGeo, G.std(COL.teaG.clone()));
    b.scale.set(.34 * s, .26 * s, .3 * s); b.position.set(dx, top + .2, dz); b.rotation.y = rnd() * 3;
    b.castShadow = b.receiveShadow = true; g.add(b); p.bushes.push(b);
  }
  p.straw = new THREE.Group(); g.add(p.straw);
  const strawMat = G.std(COL.straw);
  for (const dz of [-1, 0, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, .035, .24), strawMat); m.position.set(0, top + .018, dz); m.receiveShadow = true; p.straw.add(m); }
  const grassGeo = new THREE.ConeGeometry(.07, .18, 4), grassMat = G.std(COL.grass);
  for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(grassGeo, grassMat); m.position.set(rnd() * 1.6 - .8, top + .09, rnd() * 2 - 1); p.straw.add(m); }
  p.nozzle = new THREE.Group(); p.nozzle.position.y = top; g.add(p.nozzle);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .9, 6), G.std(COL.metal)); pole.position.y = .45; pole.castShadow = true;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 1), G.std(COL.metal)); head.position.y = .92;
  p.nozzle.add(pole, head);
  p.mist = [];
  for (let k = 0; k < 4; k++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0, depthWrite: false }));
    const a = k * 1.6; sp.position.set(.3 * Math.cos(a), top + .95 + .06 * k, .3 * Math.sin(a));
    sp.scale.setScalar(.55 + .1 * k); sp.userData.ph = k; g.add(sp); p.mist.push(sp);
  }
  p.frameMat = new THREE.MeshBasicMaterial({ color: '#35e9d1', transparent: true, opacity: 0, fog: false, depthWrite: false });
  p.frame = new THREE.Group(); g.add(p.frame);
  for (const [w, d, fx, fz] of [[1.96, .11, 0, -1.12], [1.96, .11, 0, 1.12], [.11, 2.34, -.95, 0], [.11, 2.34, .95, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .07, d), p.frameMat); m.position.set(fx, top + .08, fz); p.frame.add(m);
  }
  for (const m of [p.soil, ...p.bushes]) { m.userData.plot = i; pickables.push(m); }
  applyK(p); plots.push(p);
}
function applyK(p) {   // k：0＝草生田，1＝微霧田
  const k = p.k;
  p.soil.material.color.copy(COL.soilG).lerp(COL.soilM, k);
  for (const b of p.bushes) b.material.color.copy(COL.teaG).lerp(COL.teaM, k).lerp(COL.wilt, p.wilted ? 1 : 0);
  const s = Math.max(1 - k, .001); p.straw.scale.set(1, s, 1); p.straw.visible = k < .999;
  p.nozzle.scale.set(1, Math.max(k, .001), 1); p.nozzle.visible = k > .001;
  for (const m of p.mist) m.material.opacity = k * (p.wilted ? .1 : .55);
}
for (let i = 0; i < 10; i++) makePlot(i);
for (const i of CFG.startM) { plots[i].type = 'M'; plots[i].k = 1; applyK(plots[i]); }
const countM = () => plots.filter(p => p.type === 'M').length;

const fenceMat = new THREE.MeshBasicMaterial({ color: '#d9534f', transparent: true, opacity: 0, fog: false, depthWrite: false });
for (const [w, d, x, z] of [[11.2, .1, 0, 1.4], [11.2, .1, 0, -4.4], [.1, 5.8, -5.6, -1.5], [.1, 5.8, 5.6, -1.5]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, .12, d), fenceMat); m.position.set(x, .62, z); scene.add(m);
}

// ---------------- 小茶農路徑：圍籬只有中間入口（x=0） ----------------
const ZONE = [{ y: 0, z: 1.95 }, { y: ROWS[0].zt + .08, z: ROWS[0].stand }, { y: ROWS[1].zt + .08, z: ROWS[1].stand }];
let zone = 0;
async function walkTo(x, toZone) {
  const pts = []; let cx = G.F.x, cz = zone;
  while (cz !== toZone) {
    const nz = cz + Math.sign(toZone - cz);
    if ((cz === 0 || nz === 0) && Math.abs(cx) > .05) { pts.push({ x: 0, ...ZONE[cz] }); cx = 0; }
    pts.push({ x: cx, ...ZONE[nz], hop: true }); cz = nz;
  }
  pts.push({ x, ...ZONE[toZone] });
  await G.walk(pts); zone = toZone;
}

// ---------------- 介面 ----------------
G.hudx(`<div class="chip tile">水塔 <span class="bar"><i id="wbar"></i></span> <span id="wtxt"></span></div>`);
function updateHUD(waterLeft = null) {
  G.updateHUD();
  const M = countM(), need = M * CFG.waterPerM;
  const left = waterLeft ?? CFG.tank;
  $('wbar').style.width = Math.min(100, (waterLeft === null ? need : left) / CFG.tank * 100) + '%';
  $('wbar').classList.toggle('over', waterLeft === null && need > CFG.tank);
  $('wtxt').innerHTML = waterLeft === null ? `夏季預計用水 <b>${need}</b> / ${CFG.tank} 格` : `剩 <b>${Math.max(0, Math.round(left))}</b> 格`;
  if ($('cells')) {
    $('cells').innerHTML = 'M'.repeat(M).concat('G'.repeat(CFG.total - M)).split('').map(t => `<i class="${t.toLowerCase()}">${t}</i>`).join('');
    $('sum').innerHTML = `M ${M} ＋ G ${CFG.total - M} ＝ ${CFG.total}`;
  }
}
updateHUD();

async function convert(p) {
  G.F.busy = true;
  await walkTo(p.x, p.zone);
  G.setPose('observe'); await G.wait(.35);
  const to = p.type === 'G' ? 'M' : 'G';
  G.log('convert', { plot: p.i, to, M_after: countM() + (to === 'M' ? 1 : -1) });
  const k0 = p.k, k1 = to === 'M' ? 1 : 0;
  p.type = to;
  if (to === 'M') S.converted.push(p.i); else S.converted = S.converted.filter(i => i !== p.i);
  AU.convert(to === 'M');
  await G.tween(.8, k => { p.k = k0 + (k1 - k0) * G.ease(k); applyK(p); });
  updateHUD();
  const M = countM();
  TL.setState({ M });
  G.toast(`M ${M} ＋ G ${CFG.total - M} ＝ ${CFG.total}`, '#296ca3');
  if (M * CFG.waterPerM > CFG.tank) G.say(`微霧田 ${M} 塊，夏季要用 ${M * CFG.waterPerM} 格水，可是水塔只有 ${CFG.tank} 格……要不要再想想？`);
  else if (M === CFG.targetM) G.say(`微霧田變成 ${CFG.targetM} 塊了！看一看格子：草生田剩幾塊？總數有沒有變？`);
  else G.say(`現在微霧田 ${M} 塊、草生田 ${CFG.total - M} 塊。注意：改一塊，另一種就少一塊。`);
  G.setPose('front'); G.F.busy = false;
}
async function tryNewField() {
  if (G.F.busy || G.phase !== 'operate') return;
  G.F.busy = true; G.log('try_new_field');
  await walkTo(3.2, 0);
  G.setPose('observe');
  await G.tween(1.2, k => { fenceMat.opacity = Math.abs(Math.sin(k * Math.PI * 3)) * .9; });
  fenceMat.opacity = 0; AU.blocked();
  G.toast('圍籬固定，不能開新田！', '#d9534f');
  G.say('圍籬已經固定，只能圍<b>十塊田</b>。想多一塊微霧田，就只能把一塊草生田<b>改過來</b>。');
  G.setPose('front'); G.F.busy = false;
}
G.convert = i => convert(plots[i]);

// 點田地
let hover = null;
G.onHover(e => { hover = G.phase === 'operate' ? (h => h ? plots[h.object.userData.plot] : null)(G.pick(e, pickables)) : null; return !!hover; });
G.onTap(e => {
  const h = G.pick(e, pickables); if (!h) return false;
  if (G.phase !== 'operate') { if (G.phase === 'read' || G.phase === 'predict') G.say('先完成上面的步驟，再動手改田喔。'); return true; }
  if (!G.F.busy) convert(plots[h.object.userData.plot]);
  return true;
});
G.onFrame((dt, el) => {
  for (const p of plots) {
    for (const m of p.mist) m.position.y = p.top + .95 + .06 * m.userData.ph + Math.sin(el * 1.5 + m.userData.ph) * .05;
    const want = G.phase === 'operate' ? (p === hover ? .95 : (p.type === 'G' ? .6 + .3 * Math.sin(el * 3) : 0)) : 0;
    p.frameMat.opacity += (want - p.frameMat.opacity) * .2;
  }
});

// ---------------- 紀錄摘要 ----------------
G.summaryBuilder = reflect => {
  const r = S.result || { M: countM(), G: CFG.total - countM(), wilt: 0, done: false };
  const distractors = G.distractorsMarked(SENTENCES);
  const mis = [];
  if (S.predG === 10 - CFG.startN) mis.push('G_unchanged');
  if (S.predTotal !== null && S.predTotal !== CFG.total) mis.push('total_changes');
  if (reflect === 'B') mis.push('reflect_B');
  if (reflect === 'C') mis.push('reflect_C');
  if (distractors) mis.push('distractor');
  if (r.wilt > 0) mis.push('over_water');
  return {
    distractor_marks: distractors, pred_total: S.predTotal, pred_G: S.predG, final_M: r.M, final_G: r.G, wilted: r.wilt,
    commission: !!r.done, reflect, reflect_correct: reflect === 'A', new_field_tries: G.LOG.filter(e => e.event === 'try_new_field').length,
    converts: G.LOG.filter(e => e.event === 'convert').length, misconceptions: mis.join(';'),
  };
};

// ================= 關卡流程 =================
await G.started;
await G.read({
  owner: '林阿嬤', sentences: SENTENCES,
  hint: (extra, missing) => {
    if (extra.length) return `「${extra[0].t}」這句有告訴我們<b>田的數量</b>之間的關係嗎？再想想。`;
    if (missing.length === 2) return '還沒圈到喔。找一找：哪一句說了「一共幾塊田」？哪一句說了「要變成幾塊」？';
    if (missing[0].t.includes('圍籬')) return '還少一句：有沒有一句告訴你<b>田地總數</b>不能變？';
    return '還少一句：有沒有一句告訴你微霧田<b>要從幾塊變成幾塊</b>？';
  },
});
G.goal(`<div class="k">目標（由你圈的句子產生）</div><div class="eq serif"><b>M</b>＋G＝10　<b>M</b> ${CFG.startN}→${CFG.targetM}</div><div class="cells" id="cells"></div><div class="sum" id="sum"></div>`);
updateHUD();

// 預測
G.setPhase('predict');
G.say('動手之前先預測：改完以後會怎樣？猜錯沒關係，等一下看結果。');
const gOpts = (() => { const s = new Set([10 - CFG.targetM, 10 - CFG.startN, CFG.targetM, Math.max(0, 10 - 2 * CFG.targetM + CFG.startN)]); for (let v = 1; s.size < 4; v++) s.add(v); return [...s].sort((a, b) => a - b); })();
const pred = await G.choose({
  groups: [
    { k: 't', q: '① 改完以後，田地總數是幾塊？', opts: [8, 10, 12].map(v => ({ v })) },
    { k: 'g', q: '② 草生田 G 會剩幾塊？', opts: gOpts.map(v => ({ v })) },
  ], okText: '預測好了，開始動手',
});
S.predTotal = pred.t; S.predG = pred.g;
G.log('predict', { t: pred.t, g: pred.g });

// 操作
G.setPhase('operate', { predTotal: S.predTotal, predG: S.predG });
G.say('點一塊<b>草生田（綠色、有稻草）</b>，小茶農會過去把它改成微霧田。改錯了？點微霧田可以改回來。');
G.actions(`<button class="btn ghost" id="newField">在圍籬外開新田？</button><button class="btn" id="toSummer">完成，進入夏天 ☀</button>`);
$('newField').onclick = tryNewField;
await new Promise(res => { $('toSummer').onclick = () => { if (!G.F.busy) res(); }; });

// 夏天
G.setPhase('summer', { M: countM() }); AU.drain(3.2);
G.actions('');
const camHome = G.camera.position.clone(); G.controls.autoRotate = true; G.controls.autoRotateSpeed = 1.2;
G.say('夏天來了，天氣很乾……');
const M = countM(), need = M * CFG.waterPerM;
const okCount = Math.min(M, Math.floor(CFG.tank / CFG.waterPerM));
const late = [...S.converted].reverse();     // 最後改的田最先缺水
const wiltSet = new Set(late.filter(i => plots[i].type === 'M').slice(0, M - okCount));
if (wiltSet.size < M - okCount) plots.filter(p => p.type === 'M' && !wiltSet.has(p.i)).slice(0, M - okCount - wiltSet.size).forEach(p => wiltSet.add(p.i));
const sun0 = G.sun.color.clone(), hot = new THREE.Color('#ffd9a0');
await G.tween(3.2, k => {
  G.sun.color.copy(sun0).lerp(hot, Math.sin(Math.PI * k));
  updateHUD(CFG.tank - Math.min(need, CFG.tank) * k);
  if (k > .6) for (const i of wiltSet) { if (!plots[i].wilted) AU.wilt(); plots[i].wilted = true; applyK(plots[i]); }
});
G.sun.color.copy(sun0); G.controls.autoRotate = false;
const camFrom = G.camera.position.clone();
await G.tween(.8, k => G.camera.position.lerpVectors(camFrom, camHome, G.ease(k)));
const wilt = wiltSet.size, Gn = CFG.total - M;
const kg = (M - wilt) * CFG.yieldM + wilt * CFG.yieldWilt + Gn * CFG.yieldG;
const income = kg * CFG.pricePerKg;
const done = M === CFG.targetM && wilt === 0;
S.money += income + (done ? CFG.reward : 0);
if (done) S.credit = Math.min(5, S.credit + 1);
updateHUD(CFG.tank - Math.min(need, CFG.tank));
G.log('summer_result', { M, G: Gn, wilt, kg, income, commission: done });
if (done) G.setPose('wave');
AU.setPhase('reflect'); if (done) AU.success(); else AU.fail();
G.say(done ? '委託完成！阿嬤很開心。回答 IRIS 的問題吧。' : '夏天結束了。看看結果，想一想哪裡可以改。');
TL.setState({ M, done });
S.result = { M, G: Gn, wilt, done };

const tick = (a, b) => a === b ? `<span class="ok">✔ 答對了</span>` : `<span class="ng">✘ 實際是 ${b}</span>`;
G.result({
  title: '夏天結束', done,
  body: `<ul>
    <li>微霧田 ${M} 塊、草生田 ${Gn} 塊，合起來 <b>${M + Gn}</b> 塊。</li>
    <li>夏季用水 ${need} 格／水塔 ${CFG.tank} 格${wilt ? `，<span class="ng">水不夠，${wilt} 塊微霧田的茶樹枯黃</span>` : '，水夠用'}。</li>
    <li>收成 ${kg} 公斤，收入 $${income.toLocaleString()}。</li>
    <li>委託：${done ? `<span class="ok">完成！阿嬤多給 $${CFG.reward}，信用 +1★</span>` : `<span class="ng">沒有完成</span>（阿嬤要的是微霧田 ${CFG.targetM} 塊、而且茶樹都健康）`}</li></ul>
    <h3>你的預測</h3>
    <p>田地總數：你猜 ${S.predTotal}　${tick(S.predTotal, M + Gn)}</p>
    <p>草生田剩：你猜 ${S.predG}　${tick(S.predG, Gn)}</p>`,
  question: '不管怎麼改，微霧田＋草生田一直是幾塊？為什麼？',
  options: [{ v: 'A', label: '10 塊，因為圍籬固定只能圍十塊田' }, { v: 'B', label: '會變，要看改了幾塊' }, { v: 'C', label: `${CFG.targetM} 塊，因為阿嬤說要${zh(CFG.targetM)}塊` }],
  correct: 'A',
  ok: '一塊草生田改成微霧田：M 多 1、G 少 1，<b>總和不變</b>。這就是「和不變」。',
  ng: '想一想：改一塊田的時候，M 多了 1，G 怎麼了？兩個合起來呢？',
});
