// FIREMELLOW · 캠핑여행 규칙(화면과 분리). 장소는 활동을 이어 붙인 자료일 뿐이고, 활동은 장소를 모른다
(function (root) {
  // ready: 아직 못 만든 곳은 false(열리지 않음) · steps: 활동과 목표 수 · sky: 늘 있는 비·바람 · bg/wide: 세로·가로 배경(없으면 호숫가 그림)
  const PLACES = [
    { id: 'lake', name: 'LAKE', ko: '호숫가', ready: true, sky: { rain: 0, wind: 0 }, steps: [{ act: 'gather', n: 4 }, { act: 'fire', n: 3 }, { act: 'keep', n: 20 }] },
    { id: 'forest', name: 'FOREST', ko: '숲속', ready: true, bg: 'img/forest.jpg', wide: 'img/forest-wide.webp', sky: { rain: 0, wind: 0 }, steps: [{ act: 'gather', n: 4 }, { act: 'fire', n: 2 }, { act: 'cook', n: 3 }] },
    { id: 'valley', name: 'VALLEY', ko: '계곡', ready: false, sky: { rain: 0, wind: 0 }, steps: [] },
    { id: 'river', name: 'RIVER', ko: '강변', ready: false, sky: { rain: 0, wind: 0 }, steps: [] },
    { id: 'coast', name: 'COAST', ko: '바닷가', ready: false, sky: { rain: 0, wind: 0 }, steps: [] }
  ];
  const CFG = { speed: 2.5, good: .55, show: 3, spots: 6, again: 3, side: 6.5, burn: 2.1 }, GIVE = ['split', 'twig', 'split', 'log'];
  // 활동: at = 지금까지 한 만큼, step = 시간이 흐를 때 할 일
  const ACTS = {
    gather: { at: m => m.got, step(m) { while (m.wood.length < Math.min(CFG.show, m.need - m.got)) m.drop(); } },
    fire: { at: m => m.lit.size, step(m, dt) { m.refill(dt); } },
    // 석쇠: 한 면이 노릇해지면(1) 뒤집고, 다른 면도 노릇해지면 꺼낸다. burn 을 넘기면 타서 그 꼬치만 새로 굽는다
    cook: { at: m => m.ate, step(m, dt) { const h = m.f.heat, v = h < .08 ? 0 : Math.min(1.15, .35 + h * .9); for (const c of m.food) if (c.on) { const a = m.look(c); c.p += dt / CFG.side * v; const b = m.look(c); if (a !== b) m.events.push({ k: b, i: c.i }); } m.refill(dt); } },
    keep: { at: m => m.kept, step(m, dt) { if (m.warm) m.kept += dt; m.refill(dt); } }
  };
  class Mission {
    constructor(fire, place) {
      this.f = fire; this.place = place; this.i = 0; this.stock = { twig: 0, split: 0, log: 0 }; this.wood = []; this.id = 0; this.over = false; this.events = []; this.wait = 0; this.reset();
      Object.assign(fire, { logs: [], heat: .12, ember: .5, wind: 0, damp: 0, auto: null, events: [] }); // 남은 불씨에서 시작한다
    }
    reset() { this.got = 0; this.lit = new Set(); this.kept = 0; this.ate = 0; this.food = [0, 1, 2].map(i => ({ i, on: false, side: 0, p: 0, out: false })); }
    get now() { return this.place.steps[this.i]; }
    get need() { return this.now.n; }
    get at() { return Math.min(this.need, ACTS[this.now.act].at(this)); }
    get warm() { return this.f.heat >= CFG.good; }
    get burn() { return CFG.burn; }
    get left() { return this.stock.twig + this.stock.split + this.stock.log; }
    // 꼬치 하나의 상태: wait 접시 · raw 굽는 중 · ready 노릇(지금 누를 때) · burnt 탐 · out 다 됨
    look(c) { return c.out ? 'out' : !c.on ? 'wait' : c.p >= CFG.burn ? 'burnt' : c.p >= 1 ? 'ready' : 'raw'; }
    put(i) { const c = this.food[i]; if (this.over || this.now.act !== 'cook' || !c || c.on || c.out) return false; c.on = true; this.events.push({ k: 'put', i }); return true; }
    turn(i) { const c = this.food[i], q = c && !this.over && this.now.act === 'cook' ? this.look(c) : 'wait'; if (q === 'ready') { if (c.side) { c.out = true; c.on = false; this.ate++; this.events.push({ k: 'eat', i }); return 'eat'; } c.side = 1; c.p = 0; this.events.push({ k: 'flip', i }); return 'flip'; } if (q === 'burnt') { Object.assign(c, { on: false, side: 0, p: 0 }); this.events.push({ k: 'trash', i }); return 'trash'; } return q === 'raw' ? 'early' : null; }
    drop() { const used = this.wood.map(w => w.spot); let s = this.id % CFG.spots; while (used.includes(s)) s = (s + 1) % CFG.spots; this.wood.push({ id: this.id, spot: s, type: GIVE[this.id % GIVE.length] }); this.id++; }
    refill(dt) { if (this.left + this.wood.length >= 2) { this.wait = CFG.again; return; } if ((this.wait -= dt) <= 0) { this.wait = CFG.again; this.drop(); } } // 장작이 떨어져 막히는 일이 없게
    grab(id) { const w = this.wood.find(w => w.id === id); if (!w || this.over) return null; this.wood.splice(this.wood.indexOf(w), 1); this.stock[w.type]++; this.got++; this.events.push({ k: 'grab', type: w.type }); return w.type; }
    take(type) { if (this.over || !(this.stock[type] > 0)) return false; this.stock[type]--; return true; }
    step(dt) {
      if (this.over) { this.f.step(dt); return; }
      this.f.step(dt * CFG.speed); for (const l of this.f.logs) if (l.ign >= 1) this.lit.add(l.id);
      ACTS[this.now.act].step(this, dt);
      if (this.at >= this.need) { this.events.push({ k: 'done', act: this.now.act }); if (this.i + 1 < this.place.steps.length) this.i++; else { this.over = true; this.wood = []; this.events.push({ k: 'win' }); } }
    }
  }
  // 여행 기록. 7박(camp-v2)·휴식(fire-v3) 기록과 섞지 않는다
  const KEY = 'fire-trip-v1';
  class Log {
    constructor(box) { this.box = box; this.d = { v: 1, done: {} }; try { const d = JSON.parse(box.getItem(KEY)); if (d && typeof d === 'object') { Object.assign(this.d, d); if (!d.done || typeof d.done !== 'object') this.d.done = {}; } } catch {} }
    done(id) { return !!this.d.done[id]; }
    open(id) { const i = PLACES.findIndex(p => p.id === id); return i === 0 || i > 0 && (this.done(PLACES[i - 1].id) || this.done(id)); }
    get next() { return PLACES.find(p => !this.done(p.id)) || null; }
    finish(id) { this.d.done[id] = (this.d.done[id] || 0) + 1; try { this.box.setItem(KEY, JSON.stringify(this.d)); } catch {} }
  }
  root.TripCore = { PLACES, ACTS, CFG, KEY, Mission, Log };
  if (typeof module !== 'undefined') module.exports = root.TripCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
