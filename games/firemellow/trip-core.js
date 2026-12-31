// FIREMELLOW · 캠핑여행 규칙(화면과 분리). 장소는 활동을 이어 붙인 자료일 뿐이고, 활동은 장소를 모른다
(function (root) {
  // show: 한 번에 놓이는 장작(없으면 CFG.show) · ready: 아직 못 만든 곳은 false(열리지 않음) · steps: 활동과 목표 수 · sky: 늘 있는 비·바람 · bg/wide: 세로·가로 배경(없으면 호숫가 그림)
  const PLACES = [
    { id: 'lake', name: 'LAKE', ko: '호숫가', ready: true, sky: { rain: 0, wind: 0 }, steps: [{ act: 'gather', n: 4, show: 4 }, { act: 'fire', n: 3 }, { act: 'keep', n: 20 }] },
    { id: 'forest', name: 'FOREST', ko: '숲속', ready: true, bg: 'img/forest.jpg', wide: 'img/forest-wide.webp', sky: { rain: 0, wind: 0 }, steps: [{ act: 'gather', n: 4 }, { act: 'fire', n: 2 }, { act: 'cook', n: 3 }] },
    { id: 'valley', name: 'VALLEY', ko: '계곡', ready: true, bg: 'img/valley.jpg', wide: 'img/valley-wide.webp', sky: { rain: .85, wind: 0 }, steps: [{ act: 'tarp', n: 4 }, { act: 'gather', n: 3 }, { act: 'fire', n: 2 }, { act: 'keep', n: 24, pool: 1 }] },
    { id: 'river', name: 'RIVER', ko: '강변', ready: true, bg: 'img/river.jpg', wide: 'img/river-wide.webp', water: true, sky: { rain: 0, wind: 0 }, steps: [{ act: 'fish', n: 2 }, { act: 'gather', n: 3 }, { act: 'fire', n: 2 }, { act: 'cook', n: 2, food: 'fish' }] },
    { id: 'coast', name: 'COAST', ko: '바닷가', ready: true, bg: 'img/coast.jpg', wide: 'img/coast-wide.webp', sea: true, sky: { rain: 0, wind: .22 }, steps: [{ act: 'tent', n: 4 }, { act: 'gather', n: 3 }, { act: 'fire', n: 2 }, { act: 'keep', n: 24, gust: 1 }] }
  ];
  const CFG = { speed: 2.5, good: .55, show: 3, spots: 6, again: 3, side: 6.5, burn: 2.1, fill: 6, leak: 1.7, blow: 6, shield: 3.2, cast: .9, bite: 2.2, land: 1.1, reel: .5, pull: .2 }, GIVE = ['split', 'twig', 'split', 'log'];
  // 활동: at = 지금까지 한 만큼, step = 시간이 흐를 때 할 일
  const ACTS = {
    gather: { at: m => m.got, step(m) { while (m.wood.length < Math.min(m.now.show || CFG.show, m.need - m.got)) m.drop(); } },
    fire: { at: m => m.lit.size, step(m, dt) { m.refill(dt); } },
    // 석쇠: 한 면이 노릇해지면(1) 뒤집고, 다른 면도 노릇해지면 꺼낸다. burn 을 넘기면 타서 그 꼬치만 새로 굽는다
    cook: { at: m => m.ate, step(m, dt) { const h = m.f.heat, v = h < .08 ? 0 : Math.min(1.15, .35 + h * .9); for (const c of m.food) if (c.on) { const a = m.look(c); c.p += dt / CFG.side * v; const b = m.look(c); if (a !== b) m.events.push({ k: b, i: c.i }); } m.refill(dt); } },
    // 타프: 모서리 넷을 차례로 묶는다. 다 묶으면 비가 불에 닿지 않는다
    tarp: { at: m => m.tied, step() {} },
    tent: { at: m => m.pitched, step() {} },
    // pool: 비가 오면 타프에 물이 고인다. 1이 되면 눌러서 털고, leak 까지 두면 불에 떨어진다(실패는 없고 불만 약해진다)
    // 낚시: cast 던지기 → wait 기다리기(가끔 톡톡 건드린다) → bite 찌가 쏙(이때 누른다) → reel 누르고 있으면 감긴다 → land 건짐. 놓쳐도 다시 문다
    fish: { at: m => m.caught, step(m, dt) { const l = m.line; l.t += dt; if (l.s === 'cast' && l.t >= CFG.cast) m.cast('wait'); else if (l.s === 'wait') { if (l.nib && l.t > l.nib) { l.nib = 0; m.events.push({ k: 'nibble' }); } if (l.t >= l.wait) { m.cast('bite'); m.events.push({ k: 'bite' }); } } else if (l.s === 'bite' && l.t >= CFG.bite) { m.cast('wait'); m.events.push({ k: 'miss' }); } else if (l.s === 'reel') { if (l.hold) l.p += CFG.reel * dt; if (l.p >= 1) { m.cast('land'); m.events.push({ k: 'land' }); } } else if (l.s === 'land' && l.t >= CFG.land) { m.caught++; m.events.push({ k: 'catch' }); m.cast('cast'); } } },
    keep: { at: m => m.kept, step(m, dt) { if (m.warm) m.kept += dt; m.refill(dt); if (m.now.pool) { const a = m.pool; m.pool = Math.min(CFG.leak, a + dt / CFG.fill); if (a < 1 && m.pool >= 1) m.events.push({ k: 'full' }); if (a < CFG.leak && m.pool >= CFG.leak) m.events.push({ k: 'leak' }); }
      // gust: 돌풍이 온다. 1이 되면 눌러서 바람막이를 세우고, 세운 동안은 바람이 막힌다. 두면 불만 약해진다
      if (m.now.gust) { if (m.shield > 0) m.shield -= dt; else { const a = m.gust; m.gust = Math.min(CFG.leak, a + dt / CFG.blow); if (a < 1 && m.gust >= 1) m.events.push({ k: 'gust' }); } } } }
  };
  class Mission {
    constructor(fire, place) {
      this.f = fire; this.place = place; this.i = 0; this.stock = { twig: 0, split: 0, log: 0 }; this.wood = []; this.id = 0; this.over = false; this.events = []; this.wait = 0; this.tied = 0; this.pitched = 0; this.pool = 0; this.gust = 0; this.shield = 0; this.reset();
      Object.assign(fire, { logs: [], heat: .12, ember: .5, wind: 0, damp: 0, auto: null, events: [] }); // 남은 불씨에서 시작한다
    }
    reset() { this.got = 0; this.lit = new Set(); this.kept = 0; this.ate = 0; this.caught = 0; this.line = null; this.bites = 0; this.cast('cast'); const c = this.place.steps.find(s => s.act === 'cook'); this.food = Array.from({ length: c ? c.n : 3 }, (_, i) => ({ i, on: false, side: 0, p: 0, out: false })); }
    get now() { return this.place.steps[this.i]; }
    get need() { return this.now.n; }
    get at() { return Math.min(this.need, ACTS[this.now.act].at(this)); }
    get warm() { return this.f.heat >= CFG.good; }
    get wet() { if (this.gust >= CFG.leak && !this.over) return .7; return !this.place.sky.rain || this.over ? 0 : this.pool >= CFG.leak ? .7 : this.tied < 4 ? .5 : 0; } // 불이 비나 돌풍에 약해지는 정도
    get burn() { return CFG.burn; }
    get leak() { return CFG.leak; }
    get left() { return this.stock.twig + this.stock.split + this.stock.log; }
    // 꼬치 하나의 상태: wait 접시 · raw 굽는 중 · ready 노릇(지금 누를 때) · burnt 탐 · out 다 됨
    look(c) { return c.out ? 'out' : !c.on ? 'wait' : c.p >= CFG.burn ? 'burnt' : c.p >= 1 ? 'ready' : 'raw'; }
    put(i) { const c = this.food[i]; if (this.over || this.now.act !== 'cook' || !c || c.on || c.out) return false; c.on = true; this.events.push({ k: 'put', i }); return true; }
    turn(i) { const c = this.food[i], q = c && !this.over && this.now.act === 'cook' ? this.look(c) : 'wait'; if (q === 'ready') { if (c.side) { c.out = true; c.on = false; this.ate++; this.events.push({ k: 'eat', i }); return 'eat'; } c.side = 1; c.p = 0; this.events.push({ k: 'flip', i }); return 'flip'; } if (q === 'burnt') { Object.assign(c, { on: false, side: 0, p: 0 }); this.events.push({ k: 'trash', i }); return 'trash'; } return q === 'raw' ? 'early' : null; }
    cast(s) { const k = this.bites, l = this.line = { s, t: 0, p: 0, hold: false, wait: 0, nib: 0 }; if (s === 'wait') { l.wait = 1.8 + (k * 7919 % 5) * .55; l.nib = k % 2 ? l.wait * .5 : 0; this.bites++; } }
    // 누르기: 물었을 때면 걸리고, 감는 중이면 조금씩 감긴다. 너무 일러도 벌은 없다
    hook() { if (this.over || this.now.act !== 'fish') return null; const l = this.line; if (l.s === 'bite') { this.cast('reel'); this.line.hold = true; this.events.push({ k: 'hook' }); return 'hook'; } if (l.s === 'reel') { l.p += CFG.pull; l.hold = true; return 'reel'; } return l.s === 'wait' ? 'early' : null; }
    loose() { if (this.line) this.line.hold = false; }
    tie() { if (this.over || this.now.act !== 'tarp' || this.tied >= this.need) return false; this.tied++; this.events.push({ k: 'tie', i: this.tied - 1 }); return true; }
    pitch() { if (this.over || this.now.act !== 'tent' || this.pitched >= this.need) return false; this.pitched++; this.events.push({ k: 'tie', i: this.pitched - 1 }); return true; }
    block() { if (this.over || this.gust < 1) return false; this.gust = 0; this.shield = CFG.shield; this.events.push({ k: 'block' }); return true; }
    pour() { if (this.over || this.pool < 1) return false; this.pool = 0; this.events.push({ k: 'pour' }); return true; }
    drop() { const used = this.wood.map(w => w.spot); let s = this.id % CFG.spots; while (used.includes(s)) s = (s + 1) % CFG.spots; this.wood.push({ id: this.id, spot: s, type: GIVE[this.id % GIVE.length] }); this.id++; }
    refill(dt) { if (this.left + this.wood.length >= 2) { this.wait = CFG.again; return; } if ((this.wait -= dt) <= 0) { this.wait = CFG.again; this.drop(); } } // 장작이 떨어져 막히는 일이 없게
    grab(id) { const w = this.wood.find(w => w.id === id); if (!w || this.over) return null; this.wood.splice(this.wood.indexOf(w), 1); this.stock[w.type]++; this.got++; this.events.push({ k: 'grab', type: w.type }); return w.type; }
    take(type) { if (this.over || !(this.stock[type] > 0)) return false; this.stock[type]--; return true; }
    step(dt) {
      if (this.over) { this.f.step(dt); return; }
      this.f.damp += (this.wet - this.f.damp) * Math.min(1, dt * 2); this.f.step(dt * CFG.speed); for (const l of this.f.logs) if (l.ign >= 1) this.lit.add(l.id);
      ACTS[this.now.act].step(this, dt);
      if (this.at >= this.need) { this.events.push({ k: 'done', act: this.now.act }); if (this.i + 1 < this.place.steps.length) this.i++; else { this.over = true; this.wood = []; this.pool = 0; this.gust = 0; this.f.damp = 0; this.events.push({ k: 'win' }); } }
    }
  }
  // 여행 기록. 7박(camp-v2)·휴식(fire-v3) 기록과 섞지 않는다
  const KEY = 'fire-trip-v1';
  class Log {
    // all: 모든 곳을 잠금 없이 연다(시운전용). 끝낸 기록은 그대로 따로 남는다
    constructor(box, all) { this.box = box; this.all = !!all; this.d = { v: 1, done: {} }; try { const d = JSON.parse(box.getItem(KEY)); if (d && typeof d === 'object') { Object.assign(this.d, d); if (!d.done || typeof d.done !== 'object') this.d.done = {}; } } catch {} }
    done(id) { return !!this.d.done[id]; }
    open(id) { const i = PLACES.findIndex(p => p.id === id); return this.all && i >= 0 || i === 0 || i > 0 && (this.done(PLACES[i - 1].id) || this.done(id)); }
    get next() { return PLACES.find(p => !this.done(p.id)) || null; }
    finish(id) { this.d.done[id] = (this.d.done[id] || 0) + 1; try { this.box.setItem(KEY, JSON.stringify(this.d)); } catch {} }
  }
  root.TripCore = { PLACES, ACTS, CFG, KEY, Mission, Log };
  if (typeof module !== 'undefined') module.exports = root.TripCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
