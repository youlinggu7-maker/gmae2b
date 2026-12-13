// IRIS智慧農法：作答紀錄上傳（先存在裝置上的佇列，再批次送到 Apps Script；斷線會自動補送）
const QKEY = 'iris_queue_v1';
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const loadQ = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch { return []; } };

export class Telemetry {
  constructor(endpoint) {
    this.endpoint = endpoint || '';
    this.buf = []; this.session = null; this.sending = false; this.fails = 0; this.nextTry = 0;
    this.queue = loadQ();
    this.onStatus = () => {};
    setInterval(() => this.flush(), 20000);   // 每 20 秒一批，全班同時玩也不會塞爆 Apps Script
    addEventListener('online', () => { this.fails = 0; this.flush(); });
    addEventListener('pagehide', () => this.beacon());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.beacon(); });
  }
  save() { try { localStorage.setItem(QKEY, JSON.stringify(this.queue.slice(-500))); } catch { /* 空間不足時放棄最舊的 */ } }
  start(session) { this.session = { ...session, sessionId: uuid() }; return this.session.sessionId; }
  setState(extra) { if (this.session) Object.assign(this.session, extra); }
  push(ev) { if (!this.session) return; this.buf.push(ev); if (this.buf.length >= 60) this.seal(); }
  seal() {
    if (!this.buf.length || !this.session) return;
    this.queue.push({ v: 1, batch: uuid(), kind: 'events', session: { ...this.session }, events: this.buf });
    this.buf = []; this.save();
  }
  summary(obj) { this.send('summary', obj); }
  // kind：summary（關卡摘要）、test（前後測）、survey（問卷）
  send(kind, obj) {
    if (!this.session) return;
    this.seal();
    this.queue.push({ v: 1, batch: uuid(), kind, session: { ...this.session }, [kind]: obj });
    this.save(); this.flush(true);
  }
  async flush(force = false) {
    this.seal();
    if (!this.endpoint) return this.report();
    if (this.sending || !this.queue.length) return this.report();
    if (!navigator.onLine) return this.report('offline');
    if (!force && Date.now() < this.nextTry) return this.report();
    this.sending = true;
    try {
      while (this.queue.length) {
        const b = this.queue[0];
        const r = await fetch(this.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) });
        const j = await r.json();
        if (!j.ok) {
          // 格式錯誤的資料丟掉，避免卡住整個佇列；其他錯誤（例如試算表暫時忙碌）留著重試
          if (/bad payload|unknown kind/.test(j.error || '')) { this.queue.shift(); this.save(); continue; }
          throw new Error(j.error || 'server error');
        }
        this.queue.shift(); this.save();
      }
      this.fails = 0;
    } catch (e) {
      this.fails++; this.lastError = String(e);
      this.nextTry = Date.now() + Math.min(120000, 5000 * 2 ** this.fails);
    } finally { this.sending = false; this.report(); }
  }
  // 關閉分頁時盡量送出（伺服器會依批次編號去重，之後重送也不會重複）
  beacon() {
    this.seal();
    if (!this.endpoint || !navigator.sendBeacon) return;
    for (const b of this.queue.slice(0, 5)) navigator.sendBeacon(this.endpoint, new Blob([JSON.stringify(b)], { type: 'text/plain;charset=utf-8' }));
  }
  pending() { return this.queue.length + (this.buf.length ? 1 : 0); }
  report(force) {
    const n = this.pending();
    const st = force || (!this.endpoint ? 'local' : n === 0 ? 'synced' : this.fails ? 'retry' : 'pending');
    this.onStatus(st, n);
  }
}
