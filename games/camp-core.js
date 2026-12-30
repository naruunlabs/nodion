// 오늘의 불씨 · 캠핑 모드 규칙(화면과 분리)
(function (root) {
  const GEAR = {
    fan: { name: '부채', say: '작아진 불을 확 살려요' },
    tarp: { name: '타프', say: '비를 막아요' },
    screen: { name: '바람막이', say: '센 바람을 막아요' },
    axe: { name: '도끼', say: '쪼갠 장작 3개를 만들어요' },
    kettle: { name: '주전자', say: '따뜻한 차로 온기를 30 채워요' },
    lantern: { name: '랜턴', say: '너구리를 쫓고 한동안 막아요' },
    skewer: { name: '꼬챙이', say: '음식을 하나 더 같이 구워요', passive: true }
  };
  const FOOD = ['마시멜로', '소시지', '옥수수'], CFG = { K: 4, len: 70, nights: 7, golden: 1, burnt: 1.5, cook: 8, shield: 15, lantern: 25, thief: 5, warn: 4, cold: 10, hot: 4, heal: 2.2, pick: 13, storm: .8, storm0: 1 };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  class Camp {
    constructor(fire, o = {}) {
      this.c = Object.assign({}, CFG, o.cfg); this.f = fire; this.night = o.night || 1; this.gear = Object.assign({}, o.gear || { fan: 1, tarp: 1, screen: 1 }); this.left = Object.assign({}, this.gear); this.r = rng(o.seed == null ? 1 : o.seed);
      const n = this.night; this.t = 0; this.warm = 100; this.over = null; this.events = []; this.score = 0; this.cooked = 0; this.shield = { rain: 0, wind: 0, thief: 0 };
      this.lo = .55 + .04 * (n - 1); this.hi = this.lo + Math.max(.42, .72 - .05 * (n - 1)); // 딱 좋은 불 크기
      this.stock = { twig: 5, split: 4, log: 1 + (n > 3) }; this.sk = Array.from({ length: 1 + (this.gear.skewer || 0) }, (_, i) => ({ k: i % 3, p: 0, near: null, wait: 0 })); this.thief = null; this.thiefT = n < 2 ? 1e9 : 20 + this.r() * 10; this.pick = null; this.pickT = 7;
      const kinds = n === 1 ? ['rain'] : n === 2 ? ['wind', 'rain'] : n < 6 ? ['rain', 'wind', 'rain'] : ['wind', 'rain', 'wind', 'rain']; if (n > 1 && this.r() < .5) kinds.reverse();
      const gap = (this.c.len - 22) / kinds.length; this.sky = kinds.map((k, i) => ({ k, at: 16 + i * gap + this.r() * Math.max(0, gap - 16), len: 8 + Math.min(4, n) })); this.now = null; this.soon = null;
      Object.assign(fire, { logs: [], heat: .5, ember: .4, wind: 0, damp: 0, auto: null, events: [] });
      for (const c of [.8, .55]) { const l = fire.add('split', c); l.ign = 1; l.fuel = .85; }
    }
    get state() { const h = this.f.heat; return h < this.lo ? 'low' : h > this.hi ? 'high' : 'good'; }
    take(type) { if (this.over || this.stock[type] <= 0) return false; this.stock[type]--; return true; }
    grab() { if (!this.pick || this.over) return null; const g = this.pick.give; this.stock[g]++; if (g === 'split') this.stock.twig++; this.pick = null; this.pickT = this.c.pick * (.75 + this.r() * .5); this.events.push({ k: 'grab', give: g }); return g; }
    done(d) { return d.p >= this.c.burnt ? 'burnt' : d.p >= this.c.golden ? 'golden' : 'raw'; }
    hang(i, near) { const d = this.sk[i]; if (this.over || !d || d.wait > 0) return false; d.near = Math.max(0, Math.min(1, near)); return true; } // near: 1 = 불 바로 앞, 0 = 멀리
    take2(i) { // 불에서 거두기: 노릇하면 먹고, 덜 익었으면 접시로, 탔으면 버린다
      const d = this.sk[i]; if (this.over || !d || d.wait > 0) return null; const q = this.done(d); d.near = null; if (q === 'raw') return 'raw';
      if (q === 'golden') { this.score += 100; this.cooked++; this.warm = Math.min(100, this.warm + 10); } this.events.push({ k: q === 'golden' ? 'eat' : 'trash' }); d.p = 0; d.wait = 4; d.k = (d.k + 1) % 3; return q;
    }
    shoo() { if (!this.thief || this.over) return false; this.thief = null; this.thiefT = 16 + this.r() * 12; this.score += 20; this.events.push({ k: 'shoo' }); return true; }
    use(g) {
      if (this.over || !(this.left[g] > 0)) return false; if (GEAR[g].passive) return false; this.left[g]--;
      if (g === 'fan') { for (const l of this.f.logs) l.ign = Math.min(1, l.ign + .6); this.f.ember = Math.min(1.2, this.f.ember + .35); this.f.heat += .3; } if (g === 'tarp') this.shield.rain = this.c.shield; if (g === 'screen') this.shield.wind = this.c.shield;
      if (g === 'axe') this.stock.split += 3; if (g === 'kettle') this.warm = Math.min(100, this.warm + 30); if (g === 'lantern') { this.shield.thief = this.c.lantern; this.thief = null; } this.events.push({ k: 'use', g }); return true;
    }
    choices() { const a = Object.keys(GEAR).filter(g => g !== 'skewer' || (this.gear.skewer || 0) < 2).map(g => [this.r() + (this.gear[g] ? .25 : 0), g]).sort((x, y) => x[0] - y[0]).slice(0, 3).map(x => x[1]); return a; }
    step(dt) {
      if (this.over) { this.f.step(dt * 1.5); return; } this.t += dt; const c = this.c;
      this.now = this.sky.find(w => this.t >= w.at && this.t < w.at + w.len) || null; const s = this.sky.find(w => this.t >= w.at - c.warn && this.t < w.at) || null; if (s && s !== this.soon) this.events.push({ k: 'soon', w: s.k }); this.soon = s;
      for (const k in this.shield) this.shield[k] = Math.max(0, this.shield[k] - dt); const hit = this.now && !this.shield[this.now.k] ? this.now.k : null; this.hit = hit;
      this.f.damp += ((hit === 'rain' ? .5 : 0) - this.f.damp) * Math.min(1, dt * 2); if (hit === 'wind') this.f.wind = 1; this.f.step(dt * c.K);
      const h = this.f.heat, st = this.state; if (st === 'low') this.warm -= dt * c.cold * Math.min(1, .35 + (this.lo - h) / this.lo * 1.3); else if (st === 'high') this.warm -= dt * c.hot * Math.min(1, .3 + (h - this.hi)); else this.warm += dt * c.heal; if (hit) this.warm -= dt * (c.storm0 + c.storm * this.night); this.warm = Math.min(100, this.warm); // 막지 못한 비바람은 온기를 빼앗는다
      for (const d of this.sk) { if (d.wait > 0) { d.wait -= dt; continue; } if (d.near == null) continue; const q = this.done(d); d.p += dt / c.cook * Math.max(.2, Math.min(1.8, h)) * (.5 + d.near * 1.1); const z = this.done(d); if (z !== q) this.events.push({ k: z }); }
      if (this.thief) { if ((this.thief.t -= dt) <= 0) { const d = this.sk.filter(x => x.near != null && this.done(x) !== 'burnt').sort((x, y) => y.p - x.p)[0]; let what = '쪼갠 장작'; if (d) { what = FOOD[d.k]; d.p = 0; d.near = null; d.wait = 3; } else this.stock.split = Math.max(0, this.stock.split - 1); this.thief = null; this.thiefT = 16 + this.r() * 12; this.events.push({ k: 'steal', what }); } }
      else if (!this.shield.thief && (this.thiefT -= dt) <= 0) { this.thief = { t: c.thief }; this.events.push({ k: 'thief' }); }
      if (this.pick) { if ((this.pick.t -= dt) <= 0) { this.pick = null; this.pickT = c.pick * .7; } } else if ((this.pickT -= dt) <= 0) { this.pick = { t: 6, side: this.r() < .5 ? -1 : 1, give: this.r() < .22 ? 'log' : 'split' }; this.events.push({ k: 'pick' }); }
      if (this.warm <= 0) { this.warm = 0; this.over = 'cold'; this.events.push({ k: 'lose' }); } else if (this.t >= c.len) { this.over = 'dawn'; this.score += 200 + Math.round(this.warm) * 2; this.events.push({ k: 'win' }); }
    }
  }
  root.CampCore = { Camp, GEAR, FOOD, CFG };
  if (typeof module !== 'undefined') module.exports = root.CampCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
