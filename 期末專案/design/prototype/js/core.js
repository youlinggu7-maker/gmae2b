// IRIS智慧農法：所有關卡共用的核心（3D 場景、小茶農、介面、讀委託、結果頁、紀錄、音效）
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GameAudio } from './audio.js';
import { CONFIG } from './config.js';
import { Telemetry } from './telemetry.js';
import { LEVELS, Profile, Progress, endpoint } from './store.js';
export { THREE, CONFIG };
export { LEVELS, Profile, Progress, formFor } from './store.js';

const UI = `
<canvas id="view"></canvas>
<div id="hud">
  <a class="chip tile" id="home" href="index.html" title="回到茶山地圖">⌂ 地圖</a>
  <div class="chip tile serif" id="season"></div>
  <span id="hudx" style="display:contents"></span>
  <div class="chip tile" id="money"></div>
  <div class="chip tile" id="credit"></div>
  <button class="chip tile" id="mute" title="音效開關">♪ 開</button>
  <div class="chip tile" id="sync" title="作答紀錄上傳狀態">紀錄：本機</div>
</div>
<div id="scroll" class="tile hide">
  <h2 class="serif">茶山委託帖 <span id="owner"></span></h2>
  <div class="how">用標記筆圈出「說出數量或數量關係」的句子（不是每一句都要圈）。</div>
  <p id="text"></p>
  <div class="task" id="task"></div>
  <div class="row"><span class="pen" id="pen">✎ 已圈 0 句</span><button class="btn" id="markDone">圈好了</button></div>
</div>
<div id="goal" class="tile hide"></div>
<div id="iris"><div class="av">IRIS</div><div class="say tile" id="say">…</div></div>
<div id="panel" class="tile hide"></div>
<div id="actions"></div>
<div id="toast" class="tile"></div>
<div class="modal" id="intro"><div class="card tile">
  <h1 class="serif">IRIS智慧農法</h1>
  <p><b id="introTitle"></b>（原型）</p>
  <div id="introText"></div>
  <p style="font-size:.9em;color:#3d5266">操作：拖曳畫面可以轉動茶山；點一下地點，小茶農就會走過去。</p>
  <div class="row" style="justify-content:space-between">
    <span style="display:flex;gap:.8em;flex-wrap:wrap"><label>班級 <input id="cls" placeholder="例 601" maxlength="20" style="width:6em"></label><label>座號 <input id="sid" placeholder="例 12" maxlength="12" inputmode="numeric" style="width:5em"></label></span>
    <button class="btn" id="start" disabled>載入中…</button>
  </div>
</div></div>
<div class="modal hide" id="result"><div class="card tile" id="resultCard"></div></div>
<div id="err" class="hide"></div>`;

export async function createGame(opt) {
  document.body.insertAdjacentHTML('afterbegin', UI);
  const $ = id => document.getElementById(id);
  const G = { opt, $, level: opt.level, LOG: [], phase: 'intro', frames: [], tapHandlers: [], hoverHandlers: [] };
  window.__game = G;
  const T0 = performance.now();
  // 進關時的資金＝起始資金＋其他各關最好一次的收支（不含這一關，重玩才不會重複計算）
  const w0 = Progress.wallet(opt.level);
  G.S = { money: w0.money, credit: w0.credit, marks: new Set(), firstAction: null, summarySent: false };
  G.entry = { ...w0 };

  // ---------- 紀錄 ----------
  const TL = G.TL = new Telemetry(endpoint());
  TL.onStatus = (st, n) => {
    const el = $('sync'); if (!el) return;
    el.textContent = { local: '紀錄：本機', synced: '☁ 已同步', pending: `☁ 傳送中 ${n}`, retry: `☁ 重試中 ${n}`, offline: `☁ 離線，已暫存 ${n}` }[st];
    el.style.color = st === 'retry' || st === 'offline' ? '#d9534f' : '';
  };
  G.log = (event, detail = '') => {
    const e = { t: Math.round(performance.now() - T0), ts: new Date().toISOString(), phase: G.phase, event, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) };
    G.LOG.push(e); TL.push(e);
    if (event === 'phase_start') TL.flush();
  };
  TL.flush();
  const AU = G.AU = new GameAudio(opt.level);
  G.setPhase = (p, detail = '') => { G.phase = p; G.log('phase_start', detail); AU.setPhase(p); };

  // ---------- 3D ----------
  const canvas = $('view');
  const renderer = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = G.scene = new THREE.Scene();
  const FOG = new THREE.Color('#d3dae3');
  scene.background = FOG.clone();
  scene.fog = new THREE.Fog(FOG, 26, 85);   // 霧只在遠景，近處互動區保持清楚
  const cam = opt.camera;
  const camera = G.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  camera.position.set(...cam.pos);
  const controls = G.controls = new OrbitControls(camera, canvas);
  controls.target.set(...cam.target);
  Object.assign(controls, { enablePan: false, enableDamping: true, minDistance: cam.minD ?? 8, maxDistance: cam.maxD ?? 22, minPolarAngle: cam.minPolar ?? .45, maxPolarAngle: cam.maxPolar ?? 1.2 });
  scene.add(new THREE.HemisphereLight('#eef0fa', '#7a9a84', 2.4));
  const sun = G.sun = new THREE.DirectionalLight('#fff8ea', 2.8);
  sun.position.set(-8, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -0.0008; scene.add(sun);
  G.std = c => new THREE.MeshStandardMaterial({ color: c, roughness: .95, flatShading: true });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 1.2 ? 55 : 42;
    // 橫向螢幕時把 3D 畫面往右推，讓左側的委託帖不會擋住場景
    if (cam.shift && w / h >= 1.2) camera.setViewOffset(w, h, -w * cam.shift, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    G.layoutGoal();
  }
  addEventListener('resize', resize);

  // ---------- 補間動畫 ----------
  const tweens = [];
  G.tween = (dur, fn) => new Promise(res => tweens.push({ dur, t: 0, fn, res }));
  G.ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  G.wait = s => G.tween(s, () => {});
  G.onFrame = fn => G.frames.push(fn);

  // ---------- 小茶農 ----------
  const texLoader = new THREE.TextureLoader();
  const SPR = {}, SPR_K = 1.35 / 440;
  const loadSprite = name => new Promise(res => texLoader.load(`assets/farmer_${name}.png`, t => {
    t.colorSpace = THREE.SRGBColorSpace;
    const f = t.clone(); f.wrapS = THREE.RepeatWrapping; f.repeat.x = -1; f.offset.x = 1; f.needsUpdate = true;
    SPR[name] = { t, f, w: t.image.width, h: t.image.height }; res();
  }));
  const farmerMat = new THREE.SpriteMaterial({ transparent: true, alphaTest: .4 });
  const farmer = new THREE.Sprite(farmerMat); farmer.center.set(.5, 0); scene.add(farmer);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(.36, 20), new THREE.MeshBasicMaterial({ color: '#1d2a22', transparent: true, opacity: .3, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.scale.set(1, .55, 1); scene.add(blob);
  const F = G.F = { x: 0, y: 0, z: 0, pose: 'front', flip: false, busy: false, ...(opt.farmerStart || {}) };
  G.setPose = (name, flip = F.flip) => {
    const s = SPR[name]; if (!s) return;
    F.pose = name; F.flip = flip; farmerMat.map = flip ? s.f : s.t; farmerMat.needsUpdate = true;
    farmer.scale.set(s.w * SPR_K, s.h * SPR_K, 1);
  };
  G.placeFarmer = () => { farmer.position.set(F.x, F.y, F.z); blob.position.set(F.x, F.y + .02, F.z + .05); };
  const screenX = (x, y, z) => new THREE.Vector3(x, y, z).project(camera).x;
  // 沿著路徑點移動；hop:true 代表跳上／跳下高低差
  G.walk = async pts => {
    for (const p of pts) {
      const sx = F.x, sy = F.y, sz = F.z;
      const dist = Math.hypot(p.x - sx, p.z - sz);
      if (dist < .02 && Math.abs(p.y - sy) < .02) continue;
      const flip = screenX(p.x, p.y, p.z) > screenX(sx, sy, sz) + .001;   // 原圖面向左；往右走才翻轉
      if (p.hop) {
        G.setPose('jump', flip); AU.hop();
        await G.tween(.5, k => { const e = G.ease(k); F.x = sx + (p.x - sx) * e; F.z = sz + (p.z - sz) * e; F.y = sy + (p.y - sy) * e + Math.sin(Math.PI * k) * .55; G.placeFarmer(); });
      } else {
        const frames = ['walk1', 'walk2', 'walk3', 'walk2'];
        await G.tween(Math.max(dist / 2.4, .15), (k, el) => {
          F.x = sx + (p.x - sx) * k; F.z = sz + (p.z - sz) * k; F.y = sy + (p.y - sy) * k; G.placeFarmer();
          const fr = frames[Math.floor(el * 9) % 4];
          if (fr !== F.pose || flip !== F.flip) { if (fr !== F.pose) AU.footstep(); G.setPose(fr, flip); }
        });
      }
    }
    G.setPose('front', false);
  };

  // ---------- 點擊／拖曳 ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  G.ray = e => {
    const r = canvas.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera); return ray;
  };
  G.pick = (e, objs) => G.ray(e).intersectObjects(objs, false)[0] || null;
  G.onTap = fn => G.tapHandlers.push(fn);
  G.onHover = fn => G.hoverHandlers.push(fn);
  G.dragger = null;   // 關卡可設定 { test(e) → bool, move(e), end(e) }
  let down = null;
  canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (G.dragger && G.dragger.test(e)) { G.dragging = true; controls.enabled = false; canvas.setPointerCapture(e.pointerId); }
  });
  canvas.addEventListener('pointermove', e => {
    if (G.dragging) { G.dragger.move(e); return; }
    if (e.pointerType === 'mouse') { let any = false; for (const h of G.hoverHandlers) any = h(e) || any; canvas.style.cursor = any ? 'pointer' : 'grab'; }
  });
  canvas.addEventListener('pointerup', e => {
    if (G.dragging) { G.dragging = false; controls.enabled = true; G.dragger.end(e); down = null; return; }
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 10 || dt > 500) return;
    for (const h of G.tapHandlers) if (h(e)) break;
  });

  // ---------- 介面 ----------
  G.say = html => { $('say').innerHTML = html; };
  let toastTimer;
  G.toast = (txt, color = '#1a3348') => { const t = $('toast'); t.textContent = txt; t.style.color = color; t.style.opacity = 1; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.opacity = 0, 1500); };
  G.panel = html => {
    const p = $('panel'); p.innerHTML = html; p.classList.toggle('hide', !html); p.onclick = null;
    // 面板和 IRIS 對話框重疊時，把對話框往上移
    const ir = $('iris'); ir.style.bottom = '12px'; p.style.left = ''; p.style.transform = '';
    if (html) {
      const a = p.getBoundingClientRect(), b = ir.getBoundingClientRect();
      if (a.left < b.right && a.right > b.left) {
        const room = innerWidth - b.right - 24;   // 先試著把面板放到對話框右邊
        if (a.width <= room) { p.style.left = (b.right + 12 + (room - a.width) / 2) + 'px'; p.style.transform = 'none'; }
        else ir.style.bottom = (p.offsetHeight + 22) + 'px';
      }
    }
    return p;
  };
  G.actions = html => { $('actions').innerHTML = html; };
  G.goal = html => { $('goal').innerHTML = html; $('goal').classList.toggle('hide', !html); G.layoutGoal(); };
  G.hudx = html => { $('hudx').innerHTML = html; };
  G.layoutGoal = () => { const s = $('scroll'); $('goal').style.top = (s.classList.contains('hide') ? 12 : s.offsetTop + s.offsetHeight + 10) + 'px'; };
  G.updateHUD = () => {
    $('season').textContent = opt.season;
    $('money').textContent = '資金 $' + G.S.money.toLocaleString();
    $('credit').textContent = '信用 ' + '★'.repeat(G.S.credit) + '☆'.repeat(Math.max(0, 5 - G.S.credit));
  };
  const showMute = () => $('mute').textContent = AU.muted ? '♪ 關' : '♪ 開';
  showMute();
  $('mute').onclick = () => { AU.toggleMute(); showMute(); G.log('mute', AU.muted ? 'on' : 'off'); };
  // 選項面板：opts = [{k, v, label}]；回傳 Promise，選完並按確認後 resolve
  G.choose = ({ q, note = '', groups, okText = '確定' }) => new Promise(res => {
    const sel = {};
    const draw = () => {
      G.panel(groups.map(gr => `<div class="q">${gr.q}</div><div class="opts">${gr.opts.map(o =>
        `<button class="opt ${sel[gr.k] === o.v ? 'on' : ''}" data-k="${gr.k}" data-v="${o.v}">${o.label ?? o.v}</button>`).join('')}</div>`).join('') +
        (note ? `<div class="note">${note}</div>` : '') +
        `<button class="btn" id="chooseOk" ${groups.every(gr => sel[gr.k] !== undefined) ? '' : 'disabled'}>${okText}</button>`);
      $('panel').onclick = e => {
        const b = e.target.closest('.opt');
        if (b) { const gr = groups.find(g => g.k === b.dataset.k); const o = gr.opts.find(o => String(o.v) === b.dataset.v); sel[gr.k] = o.v; G.log('choose', { k: gr.k, v: o.v }); AU.tick(); draw(); }
        if (e.target.id === 'chooseOk') { G.panel(''); res(sel); }
      };
    };
    draw();
  });

  // ---------- 讀委託（標記筆） ----------
  // sentences: [{t, rel}]；hint(extra, missing) 回傳 IRIS 的追問
  G.read = ({ owner, sentences, task = '', hint }) => new Promise(resolve => {
    G.setPhase('read');
    document.body.classList.add('reading');
    $('owner').textContent = '— ' + owner;
    $('scroll').classList.remove('hide');
    $('text').innerHTML = sentences.map((s, i) => `<span class="s" data-i="${i}">${s.t}</span>`).join('');
    $('task').innerHTML = task;
    G.layoutGoal();
    G.say(`${owner}的委託帖到了！先讀一讀，用<b>標記筆</b>點一下說出數量或數量關係的句子。`);
    $('text').onclick = e => {
      const el = e.target.closest('.s'); if (!el || G.phase !== 'read') return;
      const i = +el.dataset.i;
      if (G.S.firstAction === null) { G.S.firstAction = performance.now() - (G.S.startPerf || T0); G.log('first_action', String(Math.round(G.S.firstAction))); }
      if (G.S.marks.has(i)) { G.S.marks.delete(i); el.classList.remove('mk'); G.log('unmark', String(i)); AU.unmark(); }
      else { G.S.marks.add(i); el.classList.add('mk'); G.log('mark', String(i)); AU.mark(); }
      $('pen').textContent = `✎ 已圈 ${G.S.marks.size} 句`;
    };
    let tries = 0;
    $('markDone').onclick = () => {
      if (G.phase !== 'read') return;
      tries++;
      const want = sentences.map((s, i) => s.rel ? i : -1).filter(i => i >= 0);
      const missing = want.filter(i => !G.S.marks.has(i));
      const extra = [...G.S.marks].filter(i => !sentences[i].rel);
      G.log('mark_submit', { try: tries, marks: [...G.S.marks], missing, extra });
      if (!missing.length && !extra.length) {
        G.log('read_done', { tries });
        document.body.classList.remove('reading');
        // 讀完後縮小委託帖：只留下圈到的句子和任務，讓出畫面
        $('scroll').querySelector('.how').classList.add('hide');
        $('scroll').querySelector('.row').classList.add('hide');
        $('text').innerHTML = sentences.filter(s => s.rel).map(s => `<span class="s mk">${s.t}</span>`).join(' ');
        G.layoutGoal();
        G.toast('目標產生！', '#296ca3'); AU.goal();
        return resolve(tries);
      }
      AU.wrong();
      extra.forEach(i => document.querySelector(`.s[data-i="${i}"]`).classList.add('bad'));
      setTimeout(() => document.querySelectorAll('.s.bad').forEach(e => e.classList.remove('bad')), 450);
      (G.hint || G.say)(hint(extra.map(i => sentences[i]), missing.map(i => sentences[i])), 'read');
    };
  });
  G.distractorsMarked = sentences => new Set(G.LOG.filter(e => e.event === 'mark' && !sentences[+e.detail].rel).map(e => e.detail)).size;

  // ---------- 結果與反思 ----------
  G.summaryBuilder = () => ({});
  G.sendSummary = reflect => {
    if (G.S.summarySent || !G.S.startedAt) return;
    G.S.summarySent = true;
    const base = {
      started_at: G.S.startedAt, duration_s: Math.round((Date.now() - new Date(G.S.startedAt).getTime()) / 1000),
      first_action_ms: Math.round(G.S.firstAction || 0), mark_tries: G.LOG.filter(e => e.event === 'mark_submit').length,
      variant: G.variant || '',
    };
    TL.summary({ ...base, ...G.summaryBuilder(reflect) });
  };
  // r: { title, body(html), question, options:[{v,label}], correct, ok, ng, done(bool) }
  G.result = r => {
    G.phase = 'reflect';
    const rec = Progress.complete(opt.level, { commission: !!r.done, delta: G.S.money - G.entry.money, creditDelta: G.S.credit - G.entry.credit });
    Progress.backup(TL);
    G.log('progress', rec);
    const nextL = LEVELS.find(l => l.id === opt.level + 1), canNext = nextL && nextL.ready && Progress.unlocked(nextL.id);
    const tries = (Progress.level(opt.level) || {}).tries || 0;
    const lockNote = !nextL || Progress.passed(opt.level) ? '' : `<p class="sim">完成委託就能前往下一關；再挑戰 ${CONFIG.unlockAfterTries - tries} 次也會開放。</p>`;
    const practiceNote = rec.practice ? '<p class="sim">這次是練習：帳本保留你之前比較好的那一次成績。</p>' : '';
    $('resultCard').innerHTML = `<h1 class="serif">${r.title}</h1>${r.body}${practiceNote}${lockNote}
      <h3>IRIS 想問你</h3><p>${r.question}</p>
      <div class="opts" id="refl" style="justify-content:flex-start">${r.options.map(o => `<button class="opt" data-v="${o.v}">${o.label}</button>`).join('')}</div>
      <p id="reflFb"></p>
      <div class="row"><button class="btn ghost" id="csv">下載紀錄 CSV</button><button class="btn ghost" id="again">再玩一次</button>
      <a class="btn" id="next" href="${(canNext ? nextL.page : 'index.html') + location.search}">${canNext ? '下一關 →' : '回到地圖'}</a></div>`;
    $('result').classList.remove('hide');
    $('refl').onclick = e => {
      const b = e.target.closest('.opt'); if (!b) return;
      document.querySelectorAll('#refl .opt').forEach(o => o.classList.toggle('on', o === b));
      G.log('reflect', b.dataset.v); if (b.dataset.v === r.correct) AU.goal(); else AU.tick();
      G.sendSummary(b.dataset.v);
      $('reflFb').innerHTML = b.dataset.v === r.correct ? `<span class="ok">對！</span>${r.ok}` : r.ng;
    };
    const leave = () => { G.sendSummary(''); TL.seal(); TL.save(); };
    $('csv').onclick = G.downloadCSV;
    $('again').onclick = () => { G.log('replay'); leave(); location.reload(); };
    $('next').onclick = () => { G.log('leave_next'); leave(); };
  };
  G.downloadCSV = () => {
    const sid = (($('cls').value ? $('cls').value + '-' : '') + ($('sid').value || 'anon')).replace(/[^\w\-一-鿿]/g, '');
    const rows = [['student', 'level', 't_ms', 'phase', 'event', 'detail'], ...G.LOG.map(e => [sid, opt.level, e.t, e.phase, e.event, e.detail])];
    const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `IRIS_L${opt.level}_${sid}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); G.log('csv_download');
  };

  // ---------- 主迴圈 ----------
  const clock = new THREE.Clock(); let el = 0;
  // G._loop：測試用，可在瀏覽器在背景、不會自動更新畫面時手動推進
  renderer.setAnimationLoop(G._loop = () => {
    const dt = Math.min(clock.getDelta(), .05); el += dt;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i]; tw.t += dt; const k = Math.min(tw.t / tw.dur, 1);
      tw.fn(k, tw.t); if (k >= 1) { tweens.splice(i, 1); tw.res(); }
    }
    for (const f of G.frames) f(dt, el);
    controls.update();
    renderer.render(scene, camera);
  });

  // ---------- 載入 ----------
  G.fail = msg => { const e = $('err'); e.classList.remove('hide'); e.innerHTML = msg; };
  try {
    if (!renderer.getContext()) throw new Error('no webgl');
    resize();
    const [gltf] = await Promise.all([
      new GLTFLoader().loadAsync(opt.env),
      ...['front', 'walk1', 'walk2', 'walk3', 'observe', 'jump', 'wave', 'pick'].map(loadSprite),
    ]);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      o.material.flatShading = true; o.material.needsUpdate = true;
      const big = /ground|mountain/.test(o.name);
      o.castShadow = !big; o.receiveShadow = true;
    });
    scene.add(gltf.scene); G.env = gltf.scene;
  } catch (err) {
    console.error(err);
    G.fail('<div><b>無法載入 3D 茶山</b><br>請確認瀏覽器支援 WebGL，並用網址（http）開啟，而不是直接開檔案。<br><small>' + err.message + '</small></div>');
    throw err;
  }
  G.setPose('front'); G.placeFarmer(); G.updateHUD();
  G.say('嗨，我是 IRIS，你的智慧農法助手。按「開始」吧！');

  // 開場：填班級座號 → 開始
  $('introTitle').textContent = `第${'一二三四五六七八'[opt.level - 1]}關｜${opt.title}`;
  $('introText').innerHTML = opt.intro;
  const prof = Profile.get();
  $('cls').value = prof.cls || localStorage.getItem('iris_class') || ''; $('sid').value = prof.seat || '';
  $('start').disabled = false; $('start').textContent = '開始';
  G.started = new Promise(res => {
    $('start').onclick = async () => {
      const cls = $('cls').value.trim(), seat = $('sid').value.trim();
      if (TL.endpoint && CONFIG.requireSeat && (!cls || !seat)) { (cls ? $('sid') : $('cls')).focus(); G.toast('請填班級和座號', '#d9534f'); return; }
      AU.init();   // 音效要在按鈕事件裡啟動
      Profile.set({ cls, seat }); localStorage.setItem('iris_class', cls);
      // 這台裝置上沒有這位學生的進度（例如換了平板）→ 先向後台還原
      if (!Object.keys(Progress.get().levels).length && !Object.keys(Progress.get().tests).length) {
        $('start').disabled = true; $('start').textContent = '讀取存檔…';
        await Progress.restore();
      }
      const w = Progress.wallet(opt.level);   // 換了學生或還原後，重新計算資金
      Object.assign(G.S, w); G.entry = { ...w }; G.updateHUD();
      $('intro').classList.add('hide');
      G.S.startedAt = new Date().toISOString(); G.S.startPerf = performance.now();
      TL.start({ classCode: cls, seat, level: opt.level });
      G.log('start', { cls, seat, variant: G.variant || '' });
      res();
    };
  });
  return G;
}

// ---------------- 題目產生器 ----------------
// 可重現的亂數（mulberry32）：同一個種子一定產生同一組數字，研究時可以從紀錄重現學生看到的題目。
export function rng(seed) {
  let a = seed >>> 0;
  const R = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  R.int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
  R.pick = arr => arr[Math.floor(R() * arr.length)];
  R.shuffle = arr => { const b = [...arr]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  return R;
}
export const zh = n => n <= 10 ? '零一二三四五六七八九十'[n] : n < 20 ? '十' + '零一二三四五六七八九'[n - 10] : String(n);

// templates: [{ id, base:{數字…}, gen(R) → {數字…} 或 null（不合條件，重抽）, make(n) → { sentences, task, … } }]
// 模式（config.js 的 variantMode）：
//   'random'（預設）：每次進關輪替語句版本，數字重新亂數產生，而且不會和上一次一樣。
//   'fixed'：每次都是第一版的固定數字（研究需要所有學生同一題時用）。
// 網址參數（老師預覽、重現題目）：?variant=2 指定語句版本；?seed=abc 指定亂數種子；?fixed 看固定版。
export function makeVariant(level, templates) {
  const q = new URLSearchParams(location.search);
  const force = +q.get('variant'), seedQ = q.get('seed');
  const fixed = q.has('fixed') || (CONFIG.variantMode === 'fixed' && !seedQ);
  const key = 'iris_play_' + level, count = +(localStorage.getItem(key) || 0);
  localStorage.setItem(key, String(count + 1));
  const ti = force >= 1 && force <= templates.length ? force - 1 : fixed ? 0 : count % templates.length;
  const T = templates[ti];
  let n = T.base, seed = 0;
  if (!fixed) {
    const lastKey = 'iris_last_' + level, last = localStorage.getItem(lastKey);
    seed = seedQ ? parseInt(seedQ, 36) || 1 : crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
    for (let k = 0; k < 200; k++, seed = (seed + 7919) & 0x7fffffff) {
      const c = T.gen(rng(seed));
      if (!c) continue;
      n = c;
      if (seedQ || JSON.stringify(c) !== last) break;
    }
    localStorage.setItem(lastKey, JSON.stringify(n));
  }
  const V = { ...n, ...T.make(n), id: T.id, seed: seed.toString(36) };
  // 紀錄用：版本｜種子｜數字（後台 summary 的 variant 欄）
  V.tag = `${T.id}|${fixed ? 'fixed' : 's=' + V.seed}|${Object.entries(n).map(([k, v]) => k + '=' + v).join(',')}`;
  return V;
}