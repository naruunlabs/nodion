// 작은 카페 · 규칙(화면과 분리)
(function (root) {
  const N = 6, MORE = 1, STAR3 = 3;
  const ING = { coffee: '커피', water: '물', milk: '우유', choco: '초코', berry: '딸기' };
  const MENU = {
    ame: { name: '아메리카노', need: { coffee: 2, water: 4 } },
    latte: { name: '카페라떼', need: { coffee: 2, milk: 4 } },
    mocha: { name: '카페모카', need: { coffee: 2, milk: 2, choco: 2 } },
    berry: { name: '딸기라떼', need: { berry: 3, milk: 3 } }
  };
  const SHAPES = [
    [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 1]],
    [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 1], [1, 1], [2, 1], [2, 0]], [[0, 0], [0, 1], [0, 2], [1, 1]]
  ];
  const W = [1, 2, 2, 3, 3, 2, 2, 2, 2, 3, 1, 1, 1, 1, 1];
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // 1~3일은 정해진 손님, 그 뒤는 무작위
  const GUESTS = ['granny', 'student', 'traveler', 'painter', 'cat'];
  function plan(day, r, dog) {
    if (day === 1) return { guests: [['granny', 'ame'], ['student', 'latte']], ings: ['coffee', 'water', 'milk'], turns: 12, tut: true };
    if (day === 2) return { guests: [['traveler', 'mocha'], ['granny', 'ame'], ['student', 'latte']], ings: ['coffee', 'water', 'milk', 'choco'], turns: 12 };
    if (day === 3) return { guests: [['student', 'berry'], ['traveler', 'mocha'], ['granny', 'latte']], ings: ['coffee', 'milk', 'choco', 'berry'], turns: 12 };
    const who = GUESTS.concat(dog ? 'dog' : []).map(g => [r(), g]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    const m = Object.keys(MENU), guests = who.map(g => [g, m[Math.floor(r() * m.length)]]);
    guests[Math.floor(r() * 3)][2] = 6; // 급한 손님: 여섯 번 안에 내면 보너스
    const ings = Object.keys(ING).filter(i => guests.some(g => MENU[g[1]].need[i]));
    return { guests, ings, turns: 12 };
  }
  class Day {
    constructor(day, seed, opt) {
      this.o = Object.assign({ refill: 'all', help: true, perk: null }, opt); this.day = day; this.seed = seed >>> 0; this.r = rng(this.seed);
      const p = Object.assign(plan(day, this.r, this.o.dog), this.o.plan); this.turns = p.turns; this.ings = p.ings;
      this.guests = p.guests.map(([id, menu, rush]) => ({ id, menu, rush: rush || 0, left: Object.assign({}, MENU[menu].need), done: false }));
      this.b = Array.from({ length: N }, () => Array(N).fill(null)); this.score = 0; this.bonus = { drink: 0, clean: 0, multi: 0, rush: 0, fast: 0 }; this.used = 0; this.focus = Math.max(0, this.guests.findIndex(g => g.rush)); this.over = false;
      this.perk = this.o.perk; if (this.perk === 'more') { this.turns += MORE; this.perk = null; } this.opts = []; this.deck = day > 1 && !this.o.old; this.bag = []; if (this.deck) this.turns++; this.deal();
      if (p.tut && this.o.tut !== false) { // 첫날 첫 수: 두 칸만 채우면 아메리카노가 완성된다
        this.tut = { k: 0, r: 3, c: 4 }; this.b[3] = ['coffee', 'coffee', 'water', 'water', null, null]; this.opts = [{ cells: SHAPES[1], ing: 'water' }, { cells: SHAPES[3], ing: 'milk' }, { cells: SHAPES[2], ing: 'coffee' }];
      }
    }
    needOf(i) { return this.guests.reduce((s, g) => s + (g.left[i] || 0), 0); }
    make(ing) { let s = W.reduce((a, b) => a + b, 0) * this.r(), k = 0; while ((s -= W[k]) > 0) k++; return { cells: SHAPES[Math.min(k, SHAPES.length - 1)], ing: ing || this.ings[Math.floor(this.r() * this.ings.length)] }; }
    // 둘째 날부터: 나오는 재료가 씨앗으로만 정해진다(놓은 자리와 상관없음). 그래서 같은 도전장이면 두 사람에게 똑같이 나온다
    draw(not) {
      if (!this.bag.length) { for (const g of this.guests) for (const i in MENU[g.menu].need) for (let k = 0; k < MENU[g.menu].need[i]; k += 2) this.bag.push(i); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
      const k = this.bag.findIndex(i => !not.includes(i)); return this.bag.splice(Math.max(0, k), 1)[0];
    }
    deal(slot) {
      if (this.deck) { const L = []; for (let k = 0; k < 3; k++) L.push(this.make(this.draw(L.map(o => o.ing)))); if (!L.some(o => o.cells.length < 4)) L[Math.floor(this.r() * 3)].cells = SHAPES[Math.floor(this.r() * 3)]; this.opts = L; return; }
      if (slot == null || this.o.refill === 'all') this.opts = [this.make(), this.make(), this.make()]; else this.opts[slot] = this.make();
      if (this.o.help) { // 셋 중 하나는 놓을 수 있고, 하나는 필요한 재료
        const need = this.ings.filter(i => this.needOf(i) > this.onBoard(i));
        if (need.length && !this.opts.some(o => need.includes(o.ing))) this.opts[slot || 0].ing = need[Math.floor(this.r() * need.length)];
        for (let k = 0; k < 30 && !this.opts.some(o => this.anyFit(o)); k++) this.opts[slot || 0].cells = this.make().cells;
      }
    }
    onBoard(i) { let n = 0; for (const row of this.b) for (const c of row) n += c === i; return n; }
    fits(o, r, c) { return o.cells.every(([y, x]) => r + y >= 0 && c + x >= 0 && r + y < N && c + x < N && !this.b[r + y][c + x]); }
    anyFit(o) { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (this.fits(o, r, c)) return true; return false; }
    full(b) { const rows = [], cols = []; for (let i = 0; i < N; i++) { if (b[i].every(Boolean)) rows.push(i); if (b.every(r => r[i])) cols.push(i); } return { rows, cols }; }
    get stars() { const n = this.guests.filter(g => g.done).length; return !n ? 0 : n < this.guests.length ? 1 : this.turns >= STAR3 ? 3 : 2; }
    // 도움말: 지금 놓기 좋은 자리 하나
    best() {
      let top = null; this.opts.forEach((o, k) => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (this.fits(o, r, c)) {
        const b = this.b.map(x => x.slice()); for (const [y, x] of o.cells) b[r + y][c + x] = o.ing; const { rows, cols } = this.full(b), got = {}; let s = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (rows.includes(y) || cols.includes(x)) { got[b[y][x]] = (got[b[y][x]] || 0) + 1; s += 6; }
        for (const i in got) s += 6 * Math.min(got[i], this.needOf(i)); for (const y of rows) b[y].fill(null); for (const x of cols) for (const q of b) q[x] = null;
        for (let i = 0; i < N; i++) { let a = 0, e = 0; for (let j = 0; j < N; j++) { a += !!b[i][j]; e += !!b[j][i]; } s += (a * a + e * e) * .25; }
        s += 2.2 * Math.min(o.cells.length, Math.max(0, this.needOf(o.ing) - this.onBoard(o.ing))); if (!top || s > top.s) top = { s, k, r, c };
      } }); return top;
    }
    place(k, r, c) {
      if (this.tut) { if (k !== this.tut.k || r !== this.tut.r || c !== this.tut.c) return null; this.tut = null; }
      const o = this.opts[k]; if (this.over || !o || !this.fits(o, r, c)) return null;
      for (const [y, x] of o.cells) this.b[r + y][c + x] = o.ing;
      const { rows, cols } = this.full(this.b), cells = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (rows.includes(y) || cols.includes(x)) cells.push([y, x, this.b[y][x]]);
      const pours = [], served = [];
      for (const [y, x, ing] of cells) { this.b[y][x] = null; pours.push({ y, x, ing, to: this.pour(ing) }); }
      this.guests.forEach((g, i) => { if (!g.done && Object.values(g.left).every(v => v <= 0)) { g.done = true; served.push(i); } });
      if (served.length && this.guests[this.focus].done) this.focus = Math.max(0, this.guests.findIndex(g => !g.done));
      this.turns--; this.used++; const all = this.guests.every(g => g.done);
      const lines = rows.length + cols.length, gain = []; const add = (key, n, why) => { if (n) { this.bonus[key] += n; this.score += n; gain.push([n, why]); } };
      for (const i of served) add('drink', 100, MENU[this.guests[i].menu].name + ' 완성'); if (served.some(i => this.guests[i].rush >= this.used)) add('rush', 60, '급한 손님 먼저');
      if (lines && pours.every(p => p.to >= 0)) add('clean', 30, '버린 재료 없음'); if (lines > 1) add('multi', 50, '두 줄 한 번에');
      if (all) add('fast', this.turns * 20, `남은 횟수 ${this.turns}번`);
      if (this.turns <= 0 || all) this.over = true;
      else { this.deal(k); if (!this.opts.some(o => this.anyFit(o))) this.over = true; }
      return { cells, pours, served, lines, gain, all };
    }
    pour(ing) { const order = [this.focus, ...this.guests.keys()]; for (const i of order) { const g = this.guests[i]; if (g && g.left[ing] > 0) { g.left[ing]--; return i; } } return -1; }
    usePerk(ing) { // 재료 바꾸기: 지금 나온 세 블록을 원하는 재료로
      if (this.perk !== 'swap' || this.over || !this.ings.includes(ing)) return false;
      for (const o of this.opts) o.ing = ing; this.perk = null; return true;
    }
  }
  // 도전장·결과 주소. 개인정보는 넣지 않는다(기기마다 뜻 없는 번호만). how = 날(2~4)·준비물·강아지 손님
  const PK = [null, 'more', 'swap'], GIFT = [['예쁜 컵', 1], ['네온 간판', 3], ['단골 강아지', 5]];
  const enc = n => Math.max(0, Math.round(n)).toString(36), dec = s => parseInt(s, 36), ok = s => /^[0-9a-z]{1,12}$/.test(s);
  const how = d => Math.min(d.day, 4) * 6 + Math.max(0, PK.indexOf(d.o.perk)) * 2 + (d.o.dog ? 1 : 0);
  const redo = (seed, h) => new Day(Math.floor(h / 6), seed, { perk: PK[Math.floor(h % 6 / 2)], dog: !!(h % 2) });
  // 점수가 같으면 재료를 적게 놓은 쪽이 이긴다: 1 이김, 0 비김, -1 짐
  const versus = (a, b) => Math.sign(a.score - b.score) || Math.sign(b.used - a.used);
  const Link = {
    challenge: o => `c=${[o.seed, o.how, o.score, o.used].map(enc).join('.')}.${o.me}`, result: o => `r=${[o.seed, o.how, o.theirs.score, o.theirs.used, o.score, o.used].map(enc).join('.')}.${o.them}.${o.me}`,
    read(h) {
      const m = /^#?([cr])=([0-9a-z.]+)$/.exec(h || ''); if (!m) return null; const p = m[2].split('.'), n = p.map(dec); if (!p.every(ok) || p.length !== (m[1] === 'c' ? 5 : 8) || n[1] < 12 || n[1] > 29) return null;
      return m[1] === 'c' ? { k: 'c', seed: n[0] >>> 0, how: n[1], score: n[2], used: n[3], from: p[4] } : { k: 'r', seed: n[0] >>> 0, how: n[1], mine: { score: n[2], used: n[3] }, score: n[4], used: n[5], to: p[6], from: p[7] };
    }
  };
  root.CafeCore = { Link, how, redo, versus, GIFT, Day, MENU, ING, SHAPES, GUESTS, N, STAR3, rng };
  if (typeof module !== 'undefined') module.exports = root.CafeCore;
})(typeof globalThis !== 'undefined' ? globalThis : this);
