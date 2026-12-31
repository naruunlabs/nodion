// FIREMELLOW · 규칙(화면과 분리)
(function (root) {
  const TYPES = {
    twig:  { name: '잔가지',  dur: 28,  ign: 1.6, pow: 0.42, ember: 0.05, crackle: 1.6 },
    split: { name: '쪼갠 장작', dur: 120, ign: 5,   pow: 0.50, ember: 0.22, crackle: 2.2 },
    log:   { name: '통나무',  dur: 330, ign: 13,  pow: 0.40, ember: 0.50, crackle: 0.8 }
  };
  const MAX = 9, LEVEL = { low: 0.24, mid: 0.68, high: 1.25 };
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  class Fire {
    constructor() { this.logs = []; this.heat = 0.06; this.ember = 0.18; this.wind = 0; this.t = 0; this.auto = null; this.autoWait = 0; this.id = 0; this.ash = 0; this.damp = 0; this.events = []; }
    add(type, c) { // c: 1 = 한가운데, 0 = 가장자리
      if (this.logs.length >= MAX) { const old = this.logs.filter(l => l.fuel < 0.3).sort((a, b) => a.fuel - b.fuel)[0]; if (!old) return null; this.burnOut(old); }
      const l = { id: ++this.id, type, c: Math.max(0, Math.min(1, c)), ign: 0, fuel: 1, flame: 0, char: 0 }; this.logs.push(l); this.events.push({ k: 'add', log: l }); return l;
    }
    burnOut(l) { this.logs.splice(this.logs.indexOf(l), 1); this.ember = Math.min(1.2, this.ember + TYPES[l.type].ember * l.fuel); this.ash = Math.min(1, this.ash + 0.06); this.events.push({ k: 'ash', log: l }); }
    blow() { this.wind = 1; }
    step(dt) {
      this.t += dt; this.wind = Math.max(0, this.wind - dt / 3.5);
      const src = 0.25 + this.heat * 0.9 + this.ember * 0.8 + this.wind * 0.6; let p = 0;
      for (const l of [...this.logs]) {
        const T = TYPES[l.type];
        if (l.ign < 1) { l.ign = Math.min(1, l.ign + dt * src * (0.45 + 0.75 * l.c) / T.ign); if (l.ign >= 1) this.events.push({ k: 'lit', log: l }); }
        const on = ss(0.35, 1, l.ign), use = on * dt / T.dur * (0.6 + 0.65 * l.c) * (1 + this.wind * 0.8);
        l.fuel -= use; this.ember = Math.min(1.2, this.ember + use * T.ember);
        l.flame = on * ss(0, 0.22, l.fuel) * (0.7 + 0.5 * l.c); l.char = Math.max(l.char, Math.min(1, l.ign * 0.5 + (1 - l.fuel) * 0.9));
        p += T.pow * l.flame;
        if (l.fuel <= 0) { l.fuel = 0; this.burnOut(l); }
      }
      this.ember = Math.max(0.12, this.ember * Math.exp(-dt / 260)); this.ash = Math.max(0, this.ash - dt / 4000);
      const tgt = p * (1 - this.damp) * (1 + this.wind * 0.45) + this.ember * 0.12;
      this.heat += (tgt - this.heat) * (1 - Math.exp(-dt / 2.2));
      if (this.auto) this.tend(dt);
    }
    tend(dt) { // 가만히 보기: 원하는 불 크기를 지킨다
      if ((this.autoWait -= dt) > 0) return; this.autoWait = 4;
      const want = LEVEL[this.auto]; let soon = 0; // 곧 낼 불의 세기(타는 중 + 붙는 중)
      for (const l of this.logs) if (l.fuel > 0.2) soon += TYPES[l.type].pow * (0.7 + 0.5 * l.c);
      if (soon < want * 0.92) this.add(want - soon < 0.35 ? 'log' : 'split', 0.35 + 0.5 * ((this.id * 0.618) % 1));
    }
  }
  root.FireCore = { Fire, TYPES, LEVEL, MAX };
  if (typeof module !== 'undefined') module.exports = root.FireCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
