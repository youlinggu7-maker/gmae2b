// IRIS智慧農法：程式合成音效與配樂（Web Audio，不使用任何外部音檔）
// 每關的「聲音指紋」：調式、速度、主題旋律、環境聲。招牌音寫在各關的 sfx 方法裡。
export const LEVEL_AUDIO = {
  1: { name: '十格梯田', bpm: 76, root: 60, mode: [0, 2, 4, 7, 9], motif: [0, 1, 2, 4, 3, 2, 1, 0], bed: 'wind',
       chords: [[48, 55, 64], [45, 52, 60], [50, 57, 64], [43, 50, 57]], lead: 'pluck' },
  // 第二關：徵調 G、木琴、雨；招牌音「平行音程」（兩根水柱的音高差＝水位差）
  2: { name: '新田雨後觀察', bpm: 84, root: 67, mode: [0, 2, 5, 7, 9], motif: [0, 2, 3, 2, 4, 3, 1, 0], bed: 'wind',
       chords: [[55, 62, 71], [52, 59, 67], [57, 64, 69], [50, 57, 62]], lead: 'marimba' },
  // 第三關：商調 D、竹笛、炒茶鍋沙沙聲；招牌音「揉捻節奏」（一盤一拍，不合格的盤不出聲）
  3: { name: '高溫製茶坊', bpm: 80, root: 62, mode: [0, 2, 5, 7, 10], motif: [0, 1, 2, 1, 3, 2, 1, 0], bed: 'wok',
       chords: [[50, 57, 65], [48, 55, 62], [53, 60, 67], [45, 52, 60]], lead: 'flute' },
  // 第四關：角調 E、鋼片琴、齒輪聲；招牌音「每盒音高＝每盒茶量」
  4: { name: '茶葉分裝', bpm: 88, root: 64, mode: [0, 3, 5, 8, 10], motif: [0, 2, 1, 3, 2, 4, 3, 0], bed: 'gear',
       chords: [[52, 59, 67], [48, 55, 64], [50, 57, 65], [47, 54, 62]], lead: 'celesta' },
  // 第五關：羽調 A、低音古箏、秤的鈴聲；招牌音「秤鈴音高＝總重」
  5: { name: '透明茶盒', bpm: 78, root: 57, mode: [0, 3, 5, 7, 10], motif: [0, 1, 2, 4, 3, 1, 2, 0], bed: 'wind',
       chords: [[45, 52, 60], [43, 50, 59], [41, 48, 57], [40, 47, 55]], lead: 'zheng' },
  // 第六關：宮調 F、月琴、市集人聲；招牌音「顧客一人一聲鈴」（庫存賣完鈴聲就停，聽得到 min(需求, 庫存)）
  6: { name: '市集經營', bpm: 96, root: 65, mode: [0, 2, 4, 7, 9], motif: [0, 2, 4, 3, 2, 4, 1, 0], bed: 'market',
       chords: [[53, 60, 69], [50, 57, 65], [55, 62, 70], [48, 55, 64]], lead: 'yueqin' },
  // 第七關：宮調 C 慢版、音樂盒、翻帳本聲；招牌音「長條一根一個音，音高＝數值」（聽得出升降趨勢）＋前六關主題回顧
  7: { name: '十年帳本', bpm: 66, root: 60, mode: [0, 2, 4, 7, 9], motif: [0, 1, 2, 4, 2, 1, 0, 0], bed: 'wind',
       chords: [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], lead: 'musicbox' },
  // 第八關：羽調 D、72 bpm、二胡；招牌音是小綠葉蟬的細碎鳴叫；終章用二胡拉第一關主題
  8: { name: '東方美人茶', bpm: 72, root: 62, mode: [0, 3, 5, 7, 10], motif: [0, 2, 3, 2, 4, 3, 1, 0], bed: 'wind',
       chords: [[50, 57, 65], [46, 53, 62], [48, 55, 64], [45, 52, 60]], lead: 'erhu' },
};

const midiHz = m => 440 * 2 ** ((m - 69) / 12);

export class GameAudio {
  constructor(level = 1) {
    this.L = LEVEL_AUDIO[level];
    this.muted = localStorage.getItem('iris_mute') === '1';
    this.phase = 'intro';
    this.step = 0;
    this.lastStep = 0;
  }
  deg(d, oct = 0) {   // 五聲音階第 d 級 → MIDI
    const m = this.L.mode, n = m.length, o = Math.floor(d / n), i = ((d % n) + n) % n;
    return this.L.root + 12 * (o + oct) + m[i];
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = C.createGain(); this.master.gain.value = this.muted ? 0 : .9;
    const comp = C.createDynamicsCompressor(); this.master.connect(comp); comp.connect(C.destination);
    this.music = C.createGain(); this.music.gain.value = .3; this.music.connect(this.master);
    this.sfx = C.createGain(); this.sfx.gain.value = .85; this.sfx.connect(this.master);
    // 殘響：用衰減雜訊做脈衝響應
    const len = C.sampleRate * 2.2, ir = C.createBuffer(2, len, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    this.rev = C.createConvolver(); this.rev.buffer = ir;
    const rg = C.createGain(); rg.gain.value = .35; this.rev.connect(rg); rg.connect(this.master);
    this.noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
    const nd = this.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.startBed();
    this.nextT = C.currentTime + .1;
    this.timer = setInterval(() => this.schedule(), 25);
  }
  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('iris_mute', this.muted ? '1' : '0');
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : .9, this.ctx.currentTime, .05);
    return this.muted;
  }
  setPhase(p) {
    this.phase = p;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // 讀題時音樂壓低，避免干擾閱讀
    this.music.gain.setTargetAtTime(p === 'read' || p === 'predict' ? .17 : .3, t, .6);
    this.cicadaGain.gain.setTargetAtTime(p === 'summer' ? .05 : 0, t, .5);
  }

  // ---------------- 樂器 ----------------
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec); }
  pluck(t, m, vel = .3, dest = this.music, dec = 1.3) {   // 揚琴／古箏質感
    const C = this.ctx, f = midiHz(m);
    const o1 = C.createOscillator(), o2 = C.createOscillator(), g = C.createGain(), lp = C.createBiquadFilter();
    o1.type = 'triangle'; o1.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
    const g2 = C.createGain(); g2.gain.value = .35;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(900, t + .35);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(dest); g.connect(this.revSend(.25));
    this.env(g, t, .004, vel, dec);
    o1.start(t); o2.start(t); o1.stop(t + dec + .1); o2.stop(t + dec + .1);
    return o1;
  }
  flute(t, m, dur, vel = .14, dest = this.music) {   // 竹笛：正弦＋顫音＋氣聲
    const C = this.ctx, f = midiHz(m);
    const o = C.createOscillator(), lfo = C.createOscillator(), lg = C.createGain(), g = C.createGain();
    o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.value = f * .006;
    lfo.connect(lg); lg.connect(o.frequency); o.connect(g);
    const n = this.noiseSrc(t, dur + .3), bp = C.createBiquadFilter(), ng = C.createGain();
    bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3; ng.gain.value = .25;
    n.connect(bp); bp.connect(ng); ng.connect(g);
    g.connect(dest); g.connect(this.revSend(.4));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .07);
    g.gain.setValueAtTime(vel, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .25);
    o.start(t); lfo.start(t); o.stop(t + dur + .3); lfo.stop(t + dur + .3);
  }
  erhu(t, m, dur, vel = .12, dest = this.music) {   // 二胡：鋸齒波＋帶通（琴筒共鳴）＋慢起的揉弦＋起音滑音
    const C = this.ctx, f = midiHz(m);
    const o = C.createOscillator(), lfo = C.createOscillator(), lg = C.createGain(), bp = C.createBiquadFilter(), lp = C.createBiquadFilter(), g = C.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.exponentialRampToValueAtTime(f, t + .08);
    lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .012, t + dur * .6);
    lfo.connect(lg); lg.connect(o.frequency);
    bp.type = 'peaking'; bp.frequency.value = 1100; bp.gain.value = 7; bp.Q.value = 1.2;
    lp.type = 'lowpass'; lp.frequency.value = 3200;
    o.connect(bp); bp.connect(lp); lp.connect(g); g.connect(dest); g.connect(this.revSend(.35));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .09); g.gain.setValueAtTime(vel * .85, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .2);
    o.start(t); lfo.start(t); o.stop(t + dur + .25); lfo.stop(t + dur + .25);
  }
  wood(t, f = 800, vel = .25, dest = this.music) {   // 木魚／梆子
    const C = this.ctx, o = C.createOscillator(), g = C.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + .06);
    o.connect(g); g.connect(dest); this.env(g, t, .002, vel, .09);
    o.start(t); o.stop(t + .15);
  }
  pad(t, notes, dur, vel = .05) {   // 山嵐長音
    const C = this.ctx, lp = C.createBiquadFilter(), g = C.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g); g.connect(this.music); g.connect(this.revSend(.5));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 1.5); g.gain.setValueAtTime(vel, t + dur - .5); g.gain.linearRampToValueAtTime(0, t + dur + 1.5);
    for (const m of notes) for (const det of [-7, 7]) {
      const o = C.createOscillator(); o.type = 'triangle'; o.frequency.value = midiHz(m); o.detune.value = det;
      o.connect(lp); o.start(t); o.stop(t + dur + 1.6);
    }
  }
  noiseSrc(t, dur) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(t, Math.random()); s.stop(t + dur); return s; }
  noiseHit(t, dur, type, f, q, vel, dest = this.sfx, f1) {
    const C = this.ctx, s = this.noiseSrc(t, dur + .05), fl = C.createBiquadFilter(), g = C.createGain();
    fl.type = type; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = q;
    s.connect(fl); fl.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + Math.min(.02, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  }
  sweep(t, f0, f1, dur, vel = .15, type = 'sine') {
    const C = this.ctx, o = C.createOscillator(), g = C.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(g); g.connect(this.sfx); this.env(g, t, .01, vel, dur);
    o.start(t); o.stop(t + dur + .05);
  }
  revSend(amt) { const g = this.ctx.createGain(); g.gain.value = amt; g.connect(this.rev); return g; }

  // ---------------- 環境聲 ----------------
  startBed() {
    const C = this.ctx, t = C.currentTime;
    // 山風：低通雜訊，濾波頻率緩慢起伏
    const s = C.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    const lfo = C.createOscillator(), lg = C.createGain(); lfo.frequency.value = .07; lg.gain.value = 180;
    lfo.connect(lg); lg.connect(lp.frequency);
    const g = C.createGain(); g.gain.value = .07;
    s.connect(lp); lp.connect(g); g.connect(this.music); s.start(t); lfo.start(t);
    // 夏天蟬聲：帶通雜訊＋快速振幅調變
    const c = C.createBufferSource(); c.buffer = this.noise; c.loop = true;
    const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4600; bp.Q.value = 6;
    const am = C.createGain(); am.gain.value = .5;
    const amO = C.createOscillator(), amG = C.createGain(); amO.frequency.value = 22; amG.gain.value = .5;
    amO.connect(amG); amG.connect(am.gain);
    this.cicadaGain = C.createGain(); this.cicadaGain.gain.value = 0;
    c.connect(bp); bp.connect(am); am.connect(this.cicadaGain); this.cicadaGain.connect(this.music);
    c.start(t); amO.start(t);
    this.nextBird = t + 3;
    if (this.L.bed === 'wok') {   // 炒茶鍋：帶通雜訊，緩慢起伏的沙沙聲
      const w = C.createBufferSource(); w.buffer = this.noise; w.loop = true;
      const bp2 = C.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.value = 2200; bp2.Q.value = .8;
      const wl = C.createOscillator(), wg = C.createGain(); wl.frequency.value = .35; wg.gain.value = .02;
      const g2 = C.createGain(); g2.gain.value = .03; wl.connect(wg); wg.connect(g2.gain);
      w.connect(bp2); bp2.connect(g2); g2.connect(this.music); w.start(t); wl.start(t);
    }
    if (this.L.bed === 'market') {   // 市集人聲：幾個人聲頻帶的雜訊，各自緩慢起伏，像遠處的交談
      for (const [f, r] of [[420, .23], [780, .31], [1250, .17]]) {
        const w = C.createBufferSource(); w.buffer = this.noise; w.loop = true;
        const bp2 = C.createBiquadFilter(); bp2.type = 'bandpass'; bp2.frequency.value = f; bp2.Q.value = 4;
        const wl = C.createOscillator(), wg = C.createGain(); wl.frequency.value = r; wg.gain.value = .018;
        const g2 = C.createGain(); g2.gain.value = .022; wl.connect(wg); wg.connect(g2.gain);
        w.connect(bp2); bp2.connect(g2); g2.connect(this.music); w.start(t, Math.random()); wl.start(t);
      }
    }
  }

  // ---------------- 配樂排程 ----------------
  schedule() {
    const C = this.ctx, L = this.L, stepDur = 60 / L.bpm / 2;
    while (this.nextT < C.currentTime + .12) {
      const t = this.nextT, s = this.step, inBar = s % 8, ph = this.phase;
      if (s % 16 === 0) this.pad(t, L.chords[(s / 16) % L.chords.length], stepDur * 16);
      const chord = L.chords[Math.floor(s / 16) % L.chords.length].map(m => m + 12);
      const active = ['operate', 'summer', 'measure', 'ruler', 'rain1', 'rain2', 'decide', 'batch', 'pack', 'repack', 'market', 'process'].includes(ph);
      if (active) {
        const pat = [0, null, 1, 2, null, 1, 3, null];
        const k = pat[inBar];
        if (k !== null) this.lead(t, k === 3 ? chord[0] + 12 : chord[k], .14);
        if (inBar === 0 || inBar === 4) this.wood(t, 760, ph === 'summer' ? .12 : .07);
        if (ph === 'summer' && inBar % 2 === 1) this.wood(t, 1100, .05);
        if (s % 32 === 16) L.motif.forEach((d, i) => this.flute(t + i * stepDur * 2, this.deg(d, 1), stepDur * 1.8));
      } else if (ph === 'read' || ph === 'predict' || ph === 'intro' || ph === 'reflect') {
        if (inBar === 0) this.lead(t, chord[0], .09);
        if (inBar === 6 && s % 16 === 6) this.lead(t, chord[2], .07);
      }
      if (L.bed === 'gear' && active && inBar % 2 === 1) this.wood(t, 1900, .025);   // 齒輪
      if (ph !== 'summer' && L.bed !== 'gear' && t > this.nextBird) {   // 偶爾的鳥鳴
        const f = 2400 + Math.random() * 1400;
        for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) this.sweepMusic(t + i * .13, f, f * 1.35, .09, .025);
        this.nextBird = t + 5 + Math.random() * 6;
      }
      this.nextT += stepDur; this.step++;
    }
  }
  sweepMusic(t, f0, f1, dur, vel) {
    const C = this.ctx, o = C.createOscillator(), g = C.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(g); g.connect(this.music); this.env(g, t, .005, vel, dur);
    o.start(t); o.stop(t + dur + .05);
  }

  // ---------------- 音效 ----------------
  get now() { return this.ctx ? this.ctx.currentTime + .01 : 0; }
  ok() { return !!this.ctx; }
  mark() { if (!this.ok()) return; const t = this.now; this.noiseHit(t, .16, 'highpass', 3000, .7, .18); this.pluck(t + .05, this.deg(7), .22, this.sfx, .8); }
  unmark() { if (!this.ok()) return; this.pluck(this.now, this.deg(2), .16, this.sfx, .5); }
  wrong() { if (!this.ok()) return; const t = this.now; this.wood(t, 620, .3, this.sfx); this.wood(t + .14, 520, .26, this.sfx); }
  goal() { if (!this.ok()) return; const t = this.now; [4, 5, 7].forEach((d, i) => this.pluck(t + i * .1, this.deg(d), .26, this.sfx)); this.flute(t + .3, this.deg(9), .5, .12, this.sfx); }
  tick() { if (!this.ok()) return; this.pluck(this.now, this.deg(9), .18, this.sfx, .35); }
  footstep() {
    if (!this.ok()) return; const t = this.now;
    if (t - this.lastStep < .2) return; this.lastStep = t;
    this.noiseHit(t, .06, 'lowpass', 700, .8, .1);
  }
  hop() { if (!this.ok()) return; this.sweep(this.now, 300, 760, .2, .12); }
  // 第一關招牌音「反向雙音」：M 的音往上一級、G 的音往下一級，一起一落
  convert(toM) {
    if (!this.ok()) return; const t = this.now, s = toM ? 1 : -1;
    this.pluck(t, this.deg(5), .24, this.sfx); this.pluck(t, this.deg(3), .2, this.sfx);
    this.pluck(t + .2, this.deg(5 + s), .26, this.sfx); this.pluck(t + .2, this.deg(3 - s), .22, this.sfx);
    if (toM) this.noiseHit(t + .35, .7, 'bandpass', 900, 1.2, .14, this.sfx, 2600);   // 噴霧
  }
  blocked() {
    if (!this.ok()) return; const t = this.now;
    this.wood(t, 220, .35, this.sfx); this.noiseHit(t, .18, 'lowpass', 260, 1, .3);
    for (let i = 0; i < 3; i++) this.wood(t + .18 + i * .08, 950, .12, this.sfx);
  }
  drain(dur = 2.8) { if (!this.ok()) return; this.noiseHit(this.now, dur, 'lowpass', 1400, 2, .12, this.sfx, 180); }
  wilt() {
    if (!this.ok()) return; const t = this.now, o = this.pluck(t, this.deg(2), .2, this.sfx, 1.2);
    o.frequency.exponentialRampToValueAtTime(midiHz(this.deg(2)) * .75, t + .8);
  }
  success() {
    if (!this.ok()) return; const t = this.now, sd = .16;
    this.L.motif.forEach((d, i) => this.flute(t + i * sd, this.deg(d, 1), sd * .9, .14, this.sfx));
    [0, 2, 4, 7].forEach((d, i) => this.pluck(t + 1.35 + i * .07, this.deg(d), .2, this.sfx, 1.6));
    for (let i = 0; i < 3; i++) { this.sweep(t + 1.7 + i * .12, 2600, 2700, .25, .07); this.sweep(t + 1.75 + i * .12, 3300, 3400, .2, .05); }
  }
  fail() {   // 溫和下行（羽調色彩），不懲罰
    if (!this.ok()) return; const t = this.now;
    [4, 3, 2, 0].forEach((d, i) => this.pluck(t + i * .32, this.deg(d) - 3, .18, this.sfx, 1.4));
  }
  // ---------------- 主奏切換 ----------------
  lead(t, m, vel, dest = this.music) {
    const k = this.L.lead;
    if (k === 'marimba') return this.marimba(t, m, vel, dest);
    if (k === 'celesta') return this.celesta(t, m, vel * .8, dest);
    if (k === 'flute') { this.flute(t, m, .22, vel * .7, dest); return null; }
    if (k === 'zheng') return this.pluck(t, m - 12, vel * 1.2, dest, 1.8);
    if (k === 'musicbox') return this.celesta(t, m + 12, vel * .7, dest);
    if (k === 'erhu') { this.erhu(t, m, .55, vel * .75, dest); return null; }
    if (k === 'yueqin') { this.pluck(t, m, vel, dest, .5); this.pluck(t + .07, m, vel * .5, dest, .4); return null; }   // 月琴：短促、帶輪指
    return this.pluck(t, m, vel, dest);
  }
  celesta(t, m, vel = .25, dest = this.music) {   // 鋼片琴：正弦＋不協和泛音，鈴般的尾音
    const C = this.ctx, f = midiHz(m), g = C.createGain();
    g.connect(dest); g.connect(this.revSend(.35));
    [[1, 1], [2.76, .3], [5.4, .12]].forEach(([r, a]) => {
      const o = C.createOscillator(), og = C.createGain(); o.type = 'sine'; o.frequency.value = f * r; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 1.4);
    });
    this.env(g, t, .002, vel, 1.2);
    return null;
  }
  marimba(t, m, vel = .3, dest = this.music) {   // 木琴：正弦＋高泛音，短促
    const C = this.ctx, f = midiHz(m), o1 = C.createOscillator(), o2 = C.createOscillator(), g = C.createGain(), g2 = C.createGain();
    o1.type = 'sine'; o1.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 4; g2.gain.value = .25;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest); g.connect(this.revSend(.2));
    this.env(g, t, .003, vel, .55);
    g2.gain.setValueAtTime(.25, t); g2.gain.exponentialRampToValueAtTime(.001, t + .08);
    o1.start(t); o2.start(t); o1.stop(t + .7); o2.stop(t + .7);
    return o1;
  }

  // ---------------- 第二關 ----------------
  rain(on, dur = 3) {   // 雨聲：開始時漸強、結束時漸弱
    if (!this.ok()) return;
    const C = this.ctx, t = C.currentTime;
    if (on) {
      const s = this.noiseSrc(t, dur + 2), hp = C.createBiquadFilter(), lp = C.createBiquadFilter(), g = C.createGain();
      hp.type = 'highpass'; hp.frequency.value = 600; lp.type = 'lowpass'; lp.frequency.value = 6000;
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.sfx);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .8); g.gain.setValueAtTime(.22, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 1.5);
      for (let i = 0; i < dur * 7; i++) this.noiseHit(t + Math.random() * dur, .03, 'bandpass', 2500 + Math.random() * 3000, 4, .05);
    }
  }
  levelHz(v) { return 196 * 2 ** (v / 40); }   // 水位（分）→ 音高：差 40 分＝差一個八度
  // 招牌音：兩根水柱各一個持續音，音高跟著水位。同增時音程不變；增加不同時音程拉開
  tones(getLevels, dur) {
    if (!this.ok()) return;
    const C = this.ctx, t = C.currentTime, [a, b] = getLevels();
    const mk = (v, pan) => {
      const o = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : null;
      o.type = 'triangle'; o.frequency.value = this.levelHz(v);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .3); g.gain.setValueAtTime(.08, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .6);
      if (p) { p.pan.value = pan; o.connect(g); g.connect(p); p.connect(this.sfx); } else { o.connect(g); g.connect(this.sfx); }
      o.start(t); o.stop(t + dur + .7); return o;
    };
    const oa = mk(a, -.5), ob = mk(b, .5);
    const iv = setInterval(() => {
      const [x, y] = getLevels(), now = C.currentTime;
      oa.frequency.setTargetAtTime(this.levelHz(x), now, .05); ob.frequency.setTargetAtTime(this.levelHz(y), now, .05);
    }, 60);
    setTimeout(() => clearInterval(iv), (dur + .8) * 1000);
  }
  fill(v) { if (!this.ok()) return; const t = this.now; this.noiseHit(t, .9, 'bandpass', 500, 2, .12, this.sfx, 1600); this.marimba(t + .9, 43 + Math.round(v / 40 * 12), .22, this.sfx); }
  rulerTick(len) { if (!this.ok()) return; const t = this.now; if (t - (this.lastTick || 0) < .05) return; this.lastTick = t; this.marimba(t, 72 + (len % 12), .08, this.sfx); }
  fit() { if (!this.ok()) return; const t = this.now; [0, 2, 4].forEach((d, i) => this.marimba(t + i * .08, this.deg(d, 1), .2, this.sfx)); }
  gap() { if (!this.ok()) return; const t = this.now; this.marimba(t, this.deg(2), .2, this.sfx); this.marimba(t + .15, this.deg(2) - 1, .2, this.sfx); }
  cover() { if (!this.ok()) return; const t = this.now; this.noiseHit(t, .5, 'highpass', 2500, .7, .14); for (let i = 0; i < 4; i++) this.marimba(t + .1 + i * .09, this.deg(i + 2), .12, this.sfx); }

  // ---------------- 第三關 ----------------
  // 揉捻：合格的盤一拍（竹笛＋木魚）；不合格的盤不出聲
  roll(i, good) {
    if (!this.ok() || !good) return; const t = this.now;
    this.wood(t, 680, .22, this.sfx); this.noiseHit(t, .18, 'bandpass', 1800, 1.2, .1);
    this.pluck(t + .02, this.deg(i % 5 + 5), .16, this.sfx, .6);
  }
  tray() { if (!this.ok()) return; const t = this.now; this.wood(t, 420, .25, this.sfx); this.noiseHit(t, .25, 'lowpass', 2400, 1, .08); }
  fan() { if (!this.ok()) return; this.noiseHit(this.now, 1.6, 'bandpass', 500, 1.5, .14, this.sfx, 1400); }

  // ---------------- 第四關 ----------------
  // 每盒音高＝每盒茶量：同一個重量永遠同一個音
  weightMidi(n) { return this.L.root + 12 + Math.round(n * 2); }
  drop(n) { if (!this.ok()) return; const t = this.now; this.noiseHit(t, .07, 'bandpass', 1200, 2, .12); this.celesta(t + .03, this.weightMidi(n), .22, this.sfx); }
  seal(n) { if (!this.ok()) return; const t = this.now; this.wood(t, 300, .3, this.sfx); this.celesta(t + .12, this.weightMidi(n), .25, this.sfx); this.celesta(t + .12, this.weightMidi(n) + 12, .12, this.sfx); }

  // ---------------- 第五關 ----------------
  // 秤鈴：音高＝總重（每 1 台斤高半音）
  bell(total) {
    if (!this.ok()) return; const t = this.now, m = 48 + total;
    this.celesta(t, m, .3, this.sfx); this.celesta(t + .01, m + 12, .1, this.sfx);
  }
  // ---------------- 第八關 ----------------
  // 小綠葉蟬：很細、很快的一串高音「嘶嘶」振動；n＝隻數（越多越密）
  hopper(n = 3) {
    if (!this.ok()) return; const t = this.now;
    for (let i = 0; i < Math.min(12, n); i++) {
      const t0 = t + Math.random() * .8, f = 5200 + Math.random() * 1800;
      for (let j = 0; j < 4; j++) this.sweep(t0 + j * .035, f, f * 1.08, .025, .018, 'square');
    }
  }
  // 萎凋：竹篩翻動的沙沙聲
  toss() { if (!this.ok()) return; const t = this.now; for (let i = 0; i < 3; i++) this.noiseHit(t + i * .12, .18, 'bandpass', 3000, 1.2, .07); }
  // 終章：二胡拉第一關的主題
  finale() {
    if (!this.ok()) return; const L1 = LEVEL_AUDIO[1], spb = 60 / 72;
    L1.motif.forEach((d, i) => { const n = L1.mode.length; this.erhu(this.now + i * spb * .9, L1.root + 12 * Math.floor(d / n) + L1.mode[d % n], spb * .85, .13, this.sfx); });
  }

  // ---------------- 第七關 ----------------
  page() { if (!this.ok()) return; const t = this.now; this.noiseHit(t, .35, 'bandpass', 1800, .8, .16, this.sfx, 5000); this.noiseHit(t + .18, .12, 'highpass', 4000, .7, .08); }
  // 長條：數值越大音越高（同一張圖用同一把尺：最小值到最大值對應兩個八度的五聲音階）
  barNote(v, max) { if (!this.ok()) return; const d = Math.round(Math.max(0, v) / Math.max(1, max) * 10); this.celesta(this.now, this.deg(d) + 12, .16, this.sfx); }
  // 回顧：前六關的主題旋律前四個音，用音樂盒依序播一次
  recap() {
    if (!this.ok()) return; let t = this.now;
    for (let lv = 1; lv <= 6; lv++) {
      const L = LEVEL_AUDIO[lv];
      L.motif.slice(0, 4).forEach(d => { const m = L.mode, n = m.length; this.celesta(t, L.root + 12 * (Math.floor(d / n) + 1) + m[d % n], .14, this.sfx); t += .17; });
      t += .12;
    }
  }

  // ---------------- 第六關 ----------------
  // 顧客買到茶：一人一聲攤位鈴（音高在五聲音階上輪流），加一聲銅板
  buy(i) {
    if (!this.ok()) return; const t = this.now;
    this.celesta(t, this.deg(5 + (i % 5)), .18, this.sfx);
    this.wood(t + .05, 2400, .06, this.sfx);
  }
  soldOut() { if (!this.ok()) return; const t = this.now; this.wood(t, 260, .2, this.sfx); this.noiseHit(t, .12, 'lowpass', 400, 1, .12); }
  coin(n = 3) { if (!this.ok()) return; const t = this.now; for (let i = 0; i < n; i++) this.wood(t + i * .06, 2600 + i * 180, .08, this.sfx); }
  stamp() { if (!this.ok()) return; const t = this.now; this.wood(t, 180, .35, this.sfx); this.noiseHit(t, .1, 'lowpass', 900, 1, .2); this.pluck(t + .1, this.deg(7), .2, this.sfx, .8); }
  pour(n) { if (!this.ok()) return; const t = this.now; for (let i = 0; i < n; i++) this.noiseHit(t + i * .07, .08, 'bandpass', 900 + i * 120, 2, .1); this.pluck(t + n * .07, this.deg(n) - 12, .18, this.sfx, 1.2); }
}