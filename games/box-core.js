// 한 상자 더 · 규칙(화면과 분리). 브라우저와 node 시뮬레이션이 같이 쓴다.
(function (root) {
  const CFG = {
    half: 5, limit: 14, limitTime: 1.6, fall: 0.42,
    torque: 1.7, top: 0.05,           // 기울기 = 무게중심 쏠림 × torque × (1 + 높이 × top)
    crane: 1.15, craneUp: 0.1, craneMax: 2.6,
    wave: 1.5, waveUp: 0.8, waveMax: 9,
    snap: 0.24, greed: 1, maxExtra: 5, fullBonus: 10, hard: 0.12
  };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  class Game {
    constructor(seed, cfg) {
      this.c = Object.assign({}, CFG, cfg); this.r = rng(seed);
      this.boxes = []; this.t = 0; this.tilt = 0; this.vel = 0; this.phase = this.r() * 6; this.wp = this.r() * 6;
      this.count = 0; this.ship = 0; this.score = 0; this.combo = 0;
      this.falling = null; this.danger = 0; this.over = null; this.id = 0; this.wait = 0; this.events = []; this.dock();
      this.next = this.make(); this.spawn();
    }
    make() {
      const heavy = this.r() < (this.ship > 1 ? 0.4 : 0.2), wide = this.ship > 2 && this.r() < 0.25;
      const g = this.r(), air = this.ship > 2 && this.r() < 0.18;
      if (air) return { id: ++this.id, w: 1.7, h: 1, m: -1, hue: 5, gold: 0 }; // 풍선 상자: 놓은 쪽을 들어 올린다
      return { id: ++this.id, w: wide ? 2.4 : 1.7, h: 1, m: heavy ? 2 : 1, hue: Math.floor(this.r() * 5),
        gold: this.ship > 1 && g < 0.5 ? (g < 0.25 ? -1 : 1) : 0 };
    }
    spawn() { this.cur = this.next; this.next = this.make(); }
    get speed() { return Math.min(this.c.craneMax, this.c.crane + (this.ship - 1) * this.c.craneUp); }
    get waveAmp() { return Math.min(this.c.waveMax, this.c.wave + (this.ship - 1) * this.c.waveUp); }
    get craneX() { return Math.sin(this.phase) * (this.half - 0.2); }
    balance() { let s = 0, m = 0, y = 0; for (const b of this.boxes) { s += b.m * b.x; m += b.m; y += b.m * (b.y + .5); } return s * this.c.torque * (1 + Math.min(this.ship - 1, 20) * this.c.hard) * (1 + Math.max(0, y / Math.max(1, m)) * this.c.top); }
    // x 자리에 놓으면 어디에 어떻게 멈추는지
    land(box, x, list) {
      const H = this.half, path = []; let floor = Infinity, perfect = false;
      for (let k = 0; k < 8; k++) {
        if (Math.abs(x) > H) { path.push({ x, y: -3 }); return { sea: true, path, x, y: -3 }; }
        const hit = list.filter(b => Math.abs(b.x - x) < (b.w + box.w) / 2 - 0.06);
        const y = hit.reduce((v, b) => Math.max(v, b.y + b.h), 0);
        if (y > floor) { path.push({ x: path.length ? path[path.length - 1].x : x, y: floor }); const q = path[path.length - 1]; return { path, x: q.x, y: q.y, perfect: false }; }
        const on = hit.filter(b => b.y + b.h > y - 0.01);
        let lo = -H, hi = H;
        if (y > 0) { lo = Math.min(...on.map(b => b.x - b.w / 2)); hi = Math.max(...on.map(b => b.x + b.w / 2)); }
        if (y > 0 && on.length === 1 && Math.abs(on[0].x - x) < this.c.snap && this.free(box, on[0].x, y, list)) { x = on[0].x; perfect = k === 0; }
        path.push({ x, y });
        if (x >= lo && x <= hi) return { path, x, y, perfect };
        floor = y; x = x > hi ? hi + box.w / 2 + 0.02 : lo - box.w / 2 - 0.02;
      }
      return { path, x, y: floor, perfect: false };
    }
    free(box, x, y, list) { return !list.some(b => Math.abs(b.x - x) < (b.w + box.w) / 2 - 0.06 && b.y + b.h > y + 0.01); }
    rest(box, x, list) { return list.reduce((v, b) => Math.abs(b.x - x) < (b.w + box.w) / 2 - 0.06 ? Math.max(v, b.y + b.h) : v, 0); }
    local(x, y) { return x + y * Math.sin(this.tilt * Math.PI / 180) * 0.6; }
    aim(box, x) { const a = this.land(box, x, this.boxes); return this.land(box, this.local(x, Math.max(0, a.path[0].y)), this.boxes); }
    after() { const l = this.preview(); if (l.sea) return { l, bad: true }; this.boxes.push(Object.assign({}, this.cur, { x: l.x, y: l.y })); const b = Math.abs(this.balance()); this.boxes.pop(); return { l, b, bad: b > this.c.limit * .85, good: b < this.c.limit * .5 }; }
    preview() { return this.aim(this.cur, this.craneX); }
    drop() {
      if (this.over || this.falling || this.wait > 0 || this.away || this.extra >= this.c.maxExtra) return false;
      this.falling = { box: this.cur, x: this.craneX, t: 0 }; this.events.push({ k: 'drop' }); return true;
    }
    settle() {
      const { box, x } = this.falling; this.falling = null;
      const l = this.aim(box, x);
      this.last = { box, l };
      if (l.sea) { this.events.push({ k: 'sea', box, l }); this.over = 'sea'; return; }
      box.x = l.x; box.y = l.y; this.boxes.push(box); this.count++; this.loaded++;
      this.vel += box.m * box.x * 0.9;
      let pts = 1; const gold = box.gold && box.x * box.gold > this.half - 2.1;
      if (l.perfect) { this.combo = Math.min(5, this.combo + 1); pts += this.combo; } else this.combo = 0;
      if (gold) pts += 3;
      if (this.loaded > this.goal) { this.extra++; pts += this.extra * this.c.greed; }
      this.hold += pts; this.events.push({ k: 'land', box, l, pts, gold, perfect: l.perfect, combo: this.combo, extra: this.extra, full: this.loaded === this.goal });
      this.wait = this.extra >= this.c.maxExtra ? 0.9 : 0.25; this.spawn();
      if (this.queued) { this.queued = false; this.sail(); }
    }
    // 부두에 배가 들어온다. 배마다 실을 개수와 크기가 다르다
    dock() {
      this.ship++; const n = this.ship - 1; this.boxes = []; this.loaded = 0; this.hold = 0; this.extra = 0; this.danger = 0; this.tilt = 0; this.vel = 0; this.combo = 0; this.queued = false;
      this.goal = Math.min(8, 3 + Math.ceil(n * 0.7)); this.half = [5, 4.6, 4.2, 4.6, 3.8][n % 5]; this.away = 0; this.wait = n ? 1.1 : 0.2;
    }
    get ready() { return this.loaded >= this.goal && !this.over && !this.away; }
    sail() { // 출항: 이 배에 모은 점수를 확정한다
      if (this.ready && this.falling) { this.queued = true; return false; } // 떨어지는 중이면 내려앉은 뒤 출항
      if (!this.ready) return false;
      const full = this.extra >= this.c.maxExtra, got = this.hold + 5 + (full ? this.c.fullBonus : 0); this.score += got; this.away = 1.5; this.events.push({ k: 'sail', got, full, extra: this.extra, ship: this.ship }); return true;
    }
    step(dt) {
      if (this.over) return; this.t += dt;
      if (this.away) { this.tilt *= 1 - dt * 3; if ((this.away -= dt) <= 0) this.dock(); return; }
      if (this.wait > 0) this.wait -= dt;
      this.phase += this.speed * dt; this.wp += dt * (0.8 + this.ship * 0.02);
      const target = this.balance() + Math.sin(this.wp) * this.waveAmp;
      this.vel += ((target - this.tilt) * 7 - this.vel * 3.2) * dt; this.tilt += this.vel * dt;
      this.tilt = Math.max(-28, Math.min(28, this.tilt));
      if (this.falling) { this.falling.t += dt; if (this.falling.t >= this.c.fall) this.settle(); }
      if (this.over) return;
      if (Math.abs(this.tilt) > this.c.limit) { this.danger += dt; if (this.danger >= this.c.limitTime) { this.over = 'tilt'; this.events.push({ k: 'capsize' }); } }
      else { this.danger = Math.max(0, this.danger - dt * 2); if (this.extra >= this.c.maxExtra && this.wait <= 0) this.sail(); }
    }
  }
  root.BoxCore = { Game, CFG, rng };
  if (typeof module !== 'undefined') module.exports = root.BoxCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
