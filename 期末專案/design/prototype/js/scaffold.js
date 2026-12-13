// IRIS智慧農法：鷹架元件（第三關起）。依 design/07-scaffold-fading.md：
//   帶著走（guided）→ 給框架（frame）→ 自己做（self）。同一步驟連錯兩次，自動補回一級，記錄 scaffold_restored。
import { THREE } from './core.js';

export function installScaffold(G) {
  const { $, AU } = G;
  G.scaf = { restored: [] };
  const restore = (step, from, to) => {
    G.scaf.restored.push(`${step}:${from}>${to}`);
    G.log('scaffold_restored', { step, from, to });
    G.toast('IRIS 來幫忙', '#296ca3');
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------------- 求助（第六關起）----------------
  // helpOnly＝true 時，IRIS 不主動給提示：答錯只說「再檢查一次」，學生按「求助」才看到提示，並記錄 help_used。
  G.scaf.helpOnly = false; G.scaf.help = [];
  let pending = '', pendingStep = '';
  G.enableHelp = () => {
    G.scaf.helpOnly = true;
    $('iris').insertAdjacentHTML('beforeend', '<button class="helpbtn tile" id="helpBtn">求助</button>');
    $('helpBtn').onclick = () => {
      G.scaf.help.push(pendingStep || G.phase); G.log('help_used', { step: pendingStep || G.phase, had: !!pending });
      AU.tick(); $('helpBtn').classList.remove('ready');
      G.say(pending || G.scaf.helpDefault || '先回委託帖和價格板找一找：這一步要用到哪些數量？');
    };
  };
  // 設定這一步「求助」時要給的提示（不會馬上顯示）
  G.setHelp = (html, step = G.phase) => { pending = html; pendingStep = step; };
  // 答錯時的提示：一般關卡直接說；求助模式只先存起來
  G.hint = (html, step = G.phase) => {
    if (!G.scaf.helpOnly) return G.say(html);
    G.setHelp(html, step);
    G.say('還不對，再檢查一次。需要提示的話，按「求助」。');
    $('helpBtn').classList.add('ready');
  };

  // ---------------- 資料卡 ----------------
  // slots: [{k, label, unit, answer, num}]；cards: [{v, label}]（給框架時用；v 對應 slot.answer；自己做時比對 num）
  // mode: 'frame'（點卡片放進格子）｜'self'（自己輸入數字）
  // hint(wrongSlots, placed) → IRIS 的追問
  G.dataCards = ({ step = 'data', title, slots, cards, mode = 'frame', hint }) => new Promise(res => {
    let cur = mode, tries = 0, streak = 0, guided = false, sel = null, selSlot = null;
    const placed = {}, typed = {}, firstWrong = [];
    G.log('datacards_start', { step, mode });
    const draw = (bad = []) => {
      let body;
      if (cur === 'self') {
        body = `<div class="slots">${slots.map(s => `<label class="slot self ${bad.includes(s.k) ? 'bad' : ''}"><span>${s.label}</span>
          <span><input data-k="${s.k}" inputmode="decimal" value="${esc(typed[s.k] ?? '')}" maxlength="6"> ${s.unit}</span></label>`).join('')}</div>`;
      } else {
        const used = new Set(Object.values(placed));
        body = `<div class="slots">${slots.map(s => {
          const c = cards.find(c => c.v === placed[s.k]);
          return `<button class="slot ${selSlot === s.k ? 'on' : ''} ${bad.includes(s.k) ? 'bad' : ''}" data-slot="${s.k}"><span>${s.label}</span><b>${c ? c.label : '？'}</b></button>`;
        }).join('')}</div>
        <div class="dcards">${cards.map(c => {
          const pulse = guided && slots.some(s => s.answer === c.v && placed[s.k] !== c.v);
          return `<button class="dcard ${sel === c.v ? 'on' : ''} ${used.has(c.v) ? 'used' : ''} ${pulse ? 'pulse' : ''}" data-card="${esc(c.v)}">${c.label}</button>`;
        }).join('')}</div>`;
      }
      const full = slots.every(s => cur === 'self' ? String(typed[s.k] ?? '').trim() !== '' : placed[s.k] !== undefined);
      const p = G.panel(`<div class="q">${title}</div>${body}
        <div class="note">${cur === 'self' ? '從委託帖找出數量，自己填進去。' : '點一張數字卡，再點它要放的格子。'}</div>
        <button class="btn" id="dcOk" ${full ? '' : 'disabled'}>放好了</button>`);
      p.oninput = e => { const k = e.target.dataset.k; if (!k) return; typed[k] = e.target.value; $('dcOk').disabled = !slots.every(s => String(typed[s.k] ?? '').trim() !== ''); };
      p.onclick = e => {
        const cb = e.target.closest('[data-card]'), sb = e.target.closest('[data-slot]');
        if (cb) {
          const v = cards.find(c => String(c.v) === cb.dataset.card).v;
          if (selSlot) { for (const k in placed) if (placed[k] === v) delete placed[k]; placed[selSlot] = v; G.log('card_place', { slot: selSlot, v }); selSlot = null; sel = null; AU.tick(); }
          else { sel = sel === v ? null : v; AU.tick(); }
          return draw();
        }
        if (sb) {
          const k = sb.dataset.slot;
          if (sel !== null) { for (const kk in placed) if (placed[kk] === sel) delete placed[kk]; placed[k] = sel; G.log('card_place', { slot: k, v: sel }); sel = null; AU.tick(); }
          else if (placed[k] !== undefined) { delete placed[k]; AU.unmark(); }
          else selSlot = selSlot === k ? null : k;
          return draw();
        }
        if (e.target.id === 'dcOk') submit();
      };
    };
    const submit = () => {
      tries++;
      const val = s => cur === 'self' ? Number(String(typed[s.k]).replace(/[^\d.]/g, '')) : placed[s.k];
      const want = s => cur === 'self' ? (s.num ?? s.answer) : s.answer;
      const wrong = slots.filter(s => val(s) !== want(s)).map(s => s.k);
      G.log('datacards_submit', { step, mode: cur, try: tries, wrong, values: Object.fromEntries(slots.map(s => [s.k, val(s)])) });
      if (tries === 1) firstWrong.push(...wrong);
      if (!wrong.length) { AU.goal(); G.panel(''); G.toast('資料整理好了！', '#296ca3'); return res({ tries, firstWrong, mode: cur, restored: cur !== mode || guided }); }
      AU.wrong(); streak++;
      G.hint(hint ? hint(slots.filter(s => wrong.includes(s.k)), cur) : '有些格子放錯了。回委託帖找一找，每個數量說的是誰？', step);
      if (streak >= 2) {
        streak = 0;
        if (cur === 'self') { restore(step, 'self', 'frame'); cur = 'frame'; G.say('改用數字卡試試看：點一張卡，再點它要放的格子。'); }
        else if (!guided) { restore(step, 'frame', 'guided'); guided = true; G.say(G.$('say').innerHTML + '<br>發亮的卡片是提示。'); }
      }
      if (cur !== 'self') wrong.forEach(k => delete placed[k]);
      draw(wrong);
    };
    draw();
  });

  // ---------------- 填表 ----------------
  // rows: [{k, label, unit, answer, opts?}]；連錯兩次，答錯的那幾列改成選項
  G.fillTable = ({ step = 'table', title, rows, hint, note = '' }) => new Promise(res => {
    let tries = 0, streak = 0, guided = false;
    const typed = {}, firstValues = {}, optRows = new Set();
    const optsOf = r => r.opts || [...new Set([r.answer, r.answer * 2, Math.max(1, r.answer - 1), r.answer + 10])].sort((a, b) => a - b);
    const done = {};
    const draw = (bad = []) => {
      const p = G.panel(`<div class="q">${title}</div>
        <table class="ftable">${rows.map(r => `<tr class="${bad.includes(r.k) ? 'bad' : ''} ${done[r.k] ? 'okrow' : ''}"><th>${r.label}</th><td>${
          done[r.k] ? `<b>${r.answer}</b>` : optRows.has(r.k)
            ? `<span class="opts">${optsOf(r).map(v => `<button class="opt ${String(typed[r.k]) === String(v) ? 'on' : ''}" data-k="${r.k}" data-v="${v}">${v}</button>`).join('')}</span>`
            : `<input data-k="${r.k}" inputmode="decimal" maxlength="6" value="${esc(typed[r.k] ?? '')}">`
        } ${r.unit}</td></tr>`).join('')}</table>
        ${note ? `<div class="note">${note}</div>` : ''}
        <button class="btn" id="ftOk">填好了</button>`);
      p.oninput = e => { const k = e.target.dataset.k; if (k) typed[k] = e.target.value; };
      p.onclick = e => {
        const b = e.target.closest('.opt[data-k]');
        if (b) { typed[b.dataset.k] = b.dataset.v; AU.tick(); return draw(bad.filter(k => k !== b.dataset.k)); }
        if (e.target.id === 'ftOk') submit();
      };
      const first = p.querySelector('input'); if (first && !first.value) first.focus({ preventScroll: true });
    };
    const submit = () => {
      const open = rows.filter(r => !done[r.k]);
      if (open.some(r => String(typed[r.k] ?? '').trim() === '')) { G.toast('還有格子沒填', '#d9534f'); return; }
      tries++;
      const num = r => Number(String(typed[r.k]).replace(/[^\d.]/g, ''));
      const wrong = open.filter(r => num(r) !== r.answer).map(r => r.k);
      for (const r of open) if (!(r.k in firstValues)) firstValues[r.k] = num(r);
      G.log('table_submit', { step, try: tries, wrong, values: Object.fromEntries(open.map(r => [r.k, num(r)])) });
      open.forEach(r => { if (!wrong.includes(r.k)) done[r.k] = true; });
      if (!wrong.length) { AU.goal(); G.panel(''); return res({ tries, firstValues, restored: guided }); }
      AU.wrong(); streak++;
      wrong.forEach(k => delete typed[k]);
      G.hint(hint ? hint(rows.filter(r => wrong.includes(r.k))) : '有幾格不對，再想一想。', step);
      if (streak >= 2 && !guided) { guided = true; restore(step, 'frame', 'guided'); G.say(G.$('say').innerHTML + '<br>改成選一選。'); }
      if (guided) wrong.forEach(k => optRows.add(k));
      draw(wrong);
    };
    draw();
  });

  // ---------------- 自己選表格欄位（第六關起）----------------
  // options: [{k, label}]；need: 一定要有的欄；needAny: [[a, b]]＝a、b 至少選一個；forbid: 用不到的欄。連錯兩次 → 帶著走（該選的欄發亮）
  G.pickColumns = ({ step = 'columns', title, options, need, needAny = [], forbid, hint, note = '點一下選欄位，再點一次取消。只選這次<b>用得到</b>的。', okText = '就用這些欄位' }) => new Promise(res => {
    const on = new Set(); let tries = 0, streak = 0, guided = false, first = null;
    G.log('columns_start', { step });
    const draw = (bad = []) => {
      const p = G.panel(`<div class="q">${title}</div>
        <div class="dcards">${options.map(o => `<button class="dcard ${on.has(o.k) ? 'on' : ''} ${guided && [...need, ...needAny.map(g => g[0])].includes(o.k) && !on.has(o.k) ? 'pulse' : ''} ${bad.includes(o.k) ? 'bad' : ''}" data-col="${o.k}">${o.label}</button>`).join('')}</div>
        <div class="note">${note}</div>
        <button class="btn" id="colOk" ${on.size ? '' : 'disabled'}>${okText}</button>`);
      p.onclick = e => {
        const b = e.target.closest('[data-col]');
        if (b) { const k = b.dataset.col; on.has(k) ? on.delete(k) : on.add(k); AU.tick(); return draw(); }
        if (e.target.id !== 'colOk') return;
        tries++;
        const missing = [...need.filter(k => !on.has(k)), ...needAny.filter(g => !g.some(k => on.has(k))).map(g => g[0])], extra = forbid.filter(k => on.has(k));
        if (!first) first = { chosen: [...on], missing, extra };
        G.log('columns_submit', { step, try: tries, chosen: [...on], missing, extra });
        if (!missing.length && !extra.length) { AU.goal(); G.panel(''); return res({ tries, first, chosen: [...on], restored: guided }); }
        AU.wrong(); streak++;
        G.hint(hint ? hint(missing, extra) : '有的欄位用不到，或少了要算的欄位。', step);
        if (streak >= 2 && !guided) { guided = true; restore(step, 'self', 'guided'); G.say('發亮的是一定要有的欄位。'); }
        extra.forEach(k => on.delete(k));
        draw(extra);
      };
    };
    draw();
  });

  // ---------------- 多列表格（第六關起）----------------
  // cols: [{k, label, unit}]；rows: [{label, given:{k:v}, ans:{k:v}}]（given 的欄直接顯示，ans 的欄要填）
  // opts(row, k) → 回補成選項時的選項。連錯兩次，答錯的格子改成選一選。
  G.gridTable = ({ step = 'grid', title, cols, rows, hint, opts, note = '' }) => new Promise(res => {
    let tries = 0, streak = 0, guided = false;
    const typed = {}, done = {}, firstValues = {}, optCells = new Set(), id = (i, k) => `${i}:${k}`;
    const draw = (bad = []) => {
      const cell = (r, i, c) => {
        const key = id(i, c.k);
        if (c.k in (r.given || {})) return `<td>${r.given[c.k]}</td>`;
        if (done[key]) return `<td class="okc"><b>${r.ans[c.k]}</b></td>`;
        const cls = bad.includes(key) ? 'bad' : '';
        if (optCells.has(key)) return `<td class="${cls}"><span class="opts">${opts(r, c.k).map(v => `<button class="opt ${String(typed[key]) === String(v) ? 'on' : ''}" data-cell="${key}" data-v="${v}">${v}</button>`).join('')}</span></td>`;
        return `<td class="${cls}"><input data-cell="${key}" inputmode="decimal" maxlength="7" value="${esc(typed[key] ?? '')}"></td>`;
      };
      const p = G.panel(`<div class="q">${title}</div>
        <table class="gtable"><tr><th></th>${cols.map(c => `<th>${c.label}${c.unit ? `<small>（${c.unit}）</small>` : ''}</th>`).join('')}</tr>
        ${rows.map((r, i) => `<tr><th>${r.label}</th>${cols.map(c => cell(r, i, c)).join('')}</tr>`).join('')}</table>
        ${note ? `<div class="note">${note}</div>` : ''}<button class="btn" id="gtOk">填好了</button>`);
      p.oninput = e => { const k = e.target.dataset.cell; if (k) typed[k] = e.target.value; };
      p.onclick = e => {
        const b = e.target.closest('.opt[data-cell]');
        if (b) { typed[b.dataset.cell] = b.dataset.v; AU.tick(); return draw(bad.filter(k => k !== b.dataset.cell)); }
        if (e.target.id === 'gtOk') submit();
      };
      const f = p.querySelector('input'); if (f && !f.value) f.focus({ preventScroll: true });
    };
    const submit = () => {
      const open = [];
      rows.forEach((r, i) => cols.forEach(c => { if (c.k in (r.ans || {}) && !done[id(i, c.k)]) open.push({ r, i, k: c.k, key: id(i, c.k) }); }));
      if (open.some(o => String(typed[o.key] ?? '').trim() === '')) { G.toast('還有格子沒填', '#d9534f'); return; }
      tries++;
      const num = o => Number(String(typed[o.key]).replace(/[^\d.]/g, ''));
      const wrong = open.filter(o => num(o) !== o.r.ans[o.k]);
      for (const o of open) if (!(o.key in firstValues)) firstValues[o.key] = num(o);
      G.log('grid_submit', { step, try: tries, wrong: wrong.map(o => o.key), values: Object.fromEntries(open.map(o => [o.key, num(o)])) });
      open.forEach(o => { if (!wrong.includes(o)) done[o.key] = true; });
      if (!wrong.length) { AU.goal(); G.panel(''); return res({ tries, firstValues, restored: guided }); }
      AU.wrong(); streak++;
      wrong.forEach(o => delete typed[o.key]);
      G.hint(hint ? hint(wrong) : '有幾格不對，再算一次。', step);
      if (streak >= 2 && !guided) { guided = true; restore(step, 'frame', 'guided'); G.say(G.$('say').innerHTML + '<br>答錯的格子改成選一選。'); }
      if (guided) wrong.forEach(o => optCells.add(o.key));
      draw(wrong.map(o => o.key));
    };
    draw();
  });

  // ---------------- 3D 文字標籤 ----------------
  G.label = (text, { size = 1, color = '#1a3348', bg = 'rgba(229,230,245,.92)', w = 256 } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = 96;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, fog: false, transparent: true }));
    sp.renderOrder = 10; sp.scale.set(1.1 * size * w / 256, .41 * size, 1);
    sp.setText = (t, col = color) => {
      const g = c.getContext('2d'); g.clearRect(0, 0, w, 96);
      sp.visible = !!t; if (!t) { tex.needsUpdate = true; return; }
      g.fillStyle = bg; g.beginPath(); g.roundRect(4, 8, w - 8, 80, 14); g.fill();
      g.strokeStyle = '#296ca3'; g.lineWidth = 5; g.stroke();
      g.fillStyle = col; g.font = 'bold 44px "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t, w / 2, 50); tex.needsUpdate = true;
    };
    sp.setText(text); G.scene.add(sp); return sp;
  };

  // 等使用者按下右下角的按鈕
  G.button = (html, id = 'actGo') => new Promise(res => { G.actions(`<button class="btn" id="${id}">${html}</button>`); $(id).onclick = () => { G.actions(''); AU.tick(); res(); }; });
}
