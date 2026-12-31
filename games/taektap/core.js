// 격파 규칙(화면 없음). 같은 씨앗이면 나오는 순서·자리·빠르기가 똑같다 → 도전장 대결이 공평하다
(function (root) {
  const COLS = 3, ROWS = 4, SLOTS = COLS * ROWS, rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const KIND = { wood: { hp: 1, pts: 10, life: 1 }, tile: { hp: 3, pts: 30, life: 1.45 }, ice: { hp: 2, pts: 20, life: 1.22 }, gold: { hp: 1, pts: 50, life: .74, free: 1 }, pot: { hp: 1, pts: 0, life: .95, trap: 1 } };
  const C = { lives: 3, fever: 25, feverTime: 5, rest: .7, gap0: .98, gap1: .25, life0: 2.3, life1: .7, ramp: 62 };
  const BELT = [['흰 띠', 0, '#f4f1ea'], ['노란 띠', 20, '#f2c230'], ['초록 띠', 45, '#3f9a52'], ['파란 띠', 80, '#2f6fc4'], ['빨간 띠', 125, '#cf3636'], ['검은 띠', 180, '#1c1c20']];
  const ease = t => 1 - Math.exp(-t / C.ramp * 1.55), gapAt = t => C.gap0 + (C.gap1 - C.gap0) * ease(t), lifeAt = t => C.life0 + (C.life1 - C.life0) * ease(t);
  class Game {
    constructor(seed, opt = {}) { this.seed = seed >>> 0; this.r = rnd(this.seed); this.c = Object.assign({}, C, opt); this.t = 0; this.next = .5; this.busy = Array(SLOTS).fill(0); this.items = []; this.id = 0; this.score = this.broken = this.combo = this.top = 0; this.lives = this.c.lives; this.fever = 0; this.rest = 0; this.gauge = 0; this.fevers = 0; this.events = []; this.over = false; this.fr = rnd(this.seed ^ 0x5bd1e995); this.fn = 0; this.n = 0; }
    get mult() { return Math.min(5, 1 + Math.floor(this.combo / 10)); }
    get belt() { let i = 0; while (i < BELT.length - 1 && this.broken >= BELT[i + 1][1]) i++; return i; }
    ev(k, o = {}) { this.events.push({ k, ...o }); }
    // 일정표: 앞사람이 얼마나 빨리 깼는지와 상관없이 시간만으로 정해진다
    plan() {
      const t = this.next, r = this.r, a = r(), b = r(), j = [r(), r(), r()]; this.n++;
      let k = 'wood'; if (this.n > 6) { const pot = t > 14 ? Math.min(.2, .1 + (t - 14) * .002) : 0, gold = .05, tile = t > 7 ? .16 : .05, ice = t > 20 ? .18 : 0; k = a < pot ? 'pot' : a < pot + gold ? 'gold' : a < pot + gold + tile ? 'tile' : a < pot + gold + tile + ice ? 'ice' : 'wood'; }
      const giant = !this.c.legacy && k === "tile" && t > 18 && j[2] < .22;
      const life = lifeAt(t) * KIND[k].life + (giant ? .48 : 0), free = []; for (let i = 0; i < SLOTS; i++) if (this.busy[i] <= t) free.push(i); this.next += gapAt(t) * (.8 + .4 * r()); if (!free.length) return null; const s = free[Math.floor(b * free.length)]; this.busy[s] = t + life + .28; return { giant, kind: k, slot: s, life, jx: j[0] - .5, jy: j[1] - .5, rot: j[2] - .5, at: t };
    }
    add(o) { const it = { id: ++this.id, hp: o.giant ? 5 : KIND[o.kind].hp, age: 0, ...o }; this.items.push(it); this.ev('show', { it }); return it; }
    step(dt) {
      if (this.over) return;
      if (this.fever > 0) { this.fever -= dt; this.fn -= dt; if (this.fn <= 0) { this.fn = .07; const used = new Set(this.items.map(i => i.slot)), free = []; for (let i = 0; i < SLOTS; i++) if (!used.has(i)) free.push(i); if (free.length > 2) this.add({ kind: 'wood', slot: free[Math.floor(this.fr() * free.length)], life: 9, jx: this.fr() - .5, jy: this.fr() - .5, rot: this.fr() - .5, fever: 1 }); } for (const i of this.items) i.age += dt; if (this.fever <= 0) { this.fever = 0; this.items = []; this.rest = this.c.rest; this.ev('feverEnd'); } return; }
      if (this.rest > 0) { this.rest -= dt; return; }
      this.t += dt; while (this.next <= this.t) { const o = this.plan(); if (o) this.add(o); }
      for (const i of this.items.slice()) { i.age = this.t - i.at; if (i.age < i.life) continue; this.items.splice(this.items.indexOf(i), 1); if (KIND[i.kind].trap || KIND[i.kind].free) this.ev('gone', { it: i }); else { this.ev('miss', { it: i }); this.hurt(); if (this.over) return; } }
    }
    hurt() { this.combo = this.gauge = 0; if (--this.lives <= 0) { this.over = true; this.ev('over'); } }
    hit(id) {
      const i = this.items.find(x => x.id === id); if (!i || this.over) return null; const K = KIND[i.kind];
      if (K.trap) { this.items.splice(this.items.indexOf(i), 1); this.ev('trap', { it: i }); this.hurt(); return 'trap'; }
      if (--i.hp > 0) { this.score += this.mult; this.ev('crack', { it: i }); return 'crack'; }
      this.items.splice(this.items.indexOf(i), 1); const b0 = this.belt; this.broken++; this.combo++; this.top = Math.max(this.top, this.combo); const quick = !i.fever && i.age < i.life * .38, pts = ((i.giant ? 90 : K.pts) + (quick ? 5 : 0)) * this.mult; this.score += pts; this.ev('break', { it: i, pts, quick, mult: this.mult, combo: this.combo });
      if (this.belt > b0) this.ev('belt', { belt: this.belt });
      if (!this.fever && ++this.gauge >= this.c.fever) { this.gauge = 0; this.fever = this.c.feverTime; this.fn = 0; this.fevers++; this.items = []; this.ev('fever'); }
      return 'break';
    }
  }
  // 도전장·결과 주소. 개인정보는 넣지 않는다(기기마다 뜻 없는 번호만)
  const enc = n => Math.max(0, Math.round(n)).toString(36), dec = s => parseInt(s, 36), ok = s => /^[0-9a-z]{1,12}$/.test(s);
  const Link = {
    challenge: o => `c=${[o.seed, o.score, o.broken].map(enc).join('.')}.${o.me}`, result: o => `r=${[o.seed, o.theirs, o.score, o.broken].map(enc).join('.')}.${o.them}.${o.me}`,
    read(h) { const m = /^#?([cr])=([0-9a-z.]+)$/.exec(h || ''); if (!m) return null; const p = m[2].split('.'); const legacy = !((p.length === (m[1] === "c" ? 5 : 7)) && p.at(-1) === "v2"); if (!legacy) p.pop(); if (!p.every(ok)) return null; if (m[1] === 'c' && p.length === 4) return { legacy, k: 'c', seed: dec(p[0]) >>> 0, score: dec(p[1]), broken: dec(p[2]), from: p[3] }; if (m[1] === 'r' && p.length === 6) return { legacy, k: 'r', seed: dec(p[0]) >>> 0, mine: dec(p[1]), score: dec(p[2]), broken: dec(p[3]), to: p[4], from: p[5] }; return null; }
  };
  const FX = [['기본', 0], ['불꽃', 1], ['번개', 3], ['황금 주먹', 5]];
  // 첫 검은띠를 딴 순간 이후의 격파만 누적. 최고 기록과 합산하지 않는다.
  const levels = [0,500,1500,3000,5000,8000,12000,18000,25000,35000];
  function rank(save) {
    if (!(save.bestB >= 180 || save.belt >= 5)) return {level:0, name:'1단 도전', left:180-save.bestB};
    const n = save.training || 0;
    const level = n >= 35000 ? 10+Math.floor((n-35000)/10000) : levels.findIndex(v=>v>n);
    return {level, name:level<10 ? level+'단' : 'LEGEND ★'+(level-9),
      left:(level<10 ? levels[level] : 35000+(level-9)*10000)-n};
  }
  function credit(save, game) {
    if (game.credited) return;
    game.credited = true;
    const add = rank(save).level ? game.broken : Math.max(0,game.broken-180);
    save.training = (save.training || 0) + add;
    save.bestB = Math.max(save.bestB,game.broken);
    save.belt = Math.max(save.belt,game.belt);
  }
  const api = { rank, credit, Game, KIND, C, BELT, COLS, ROWS, SLOTS, Link, FX, gapAt, lifeAt }; if (typeof module !== 'undefined') module.exports = api; else root.BreakCore = api;
})(this);
