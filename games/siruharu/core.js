// 시루하루 규칙(화면 없음): 방 배치, 돌봄 상태, 두 고양이의 행동. 시간은 step(dt) 로만 흐르고, 앱을 닫은 동안에는 아무것도 줄지 않는다
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (v, to, dt, k) => v + (to - v) * (1 - Math.exp(-dt * k));
  const KEY = 'siruharu-v1';
  // ---------- 방: 세로 화면은 너비 1000, 가로 화면은 높이 1000 을 기준으로 놓는다
  function layout(w, h) {
    const tall = h >= w, W = tall ? 1000 : Math.round(1000 * w / h), H = tall ? Math.round(1000 * h / w) : 1000, hy = Math.round(H * (tall ? (H > 1500 ? .45 : .42) : .43)), F = H - hy, L = { W, H, hy, F, tall, u: tall ? w / 1000 : h / 1000 };
    const bx = tall ? 120 : Math.max(130, W * .1) + 92;
    L.sofa = { x: tall ? 255 : W * .23, y: hy + 62, w: tall ? 500 : 560, rx: tall ? 245 : 270, ry: 52 };
    L.cushion = { x: tall ? 735 : W * .63, y: hy + (tall ? 190 : 138), rx: 185, ry: 50, soft: 1 };
    L.post = { x: tall ? 560 : W * .41, y: hy + 46, rx: 44, ry: 24 };
    L.box = { x: tall ? 905 : W * .83, y: hy + (tall ? 66 : 62), rx: 88, ry: 34 };
    L.water = { x: bx, y: hy + F * (tall ? .37 : .33), rx: 62, ry: 24 };
    L.bowlS = { x: bx, y: hy + F * (tall ? .53 : .53), rx: 62, ry: 24 };
    L.bowlH = { x: bx, y: hy + F * (tall ? .68 : .735), rx: 52, ry: 20 };
    L.litter = { x: tall ? 845 : W - 335, y: hy + F * (tall ? .62 : .62), rx: 138, ry: 52 };
    L.bag = { x: tall ? 105 : 96, y: H - (tall ? 46 : 26), rx: 70, ry: 24 };
    L.wandHome = { x: W - (tall ? 110 : 80), y: H - (tall ? 46 : 30), rx: 60, ry: 20 };
    L.scale = y => .86 + .3 * clamp((y - hy) / F, 0, 1.1);
    L.solid = ['sofa', 'cushion', 'post', 'box', 'water', 'bowlS', 'bowlH', 'litter', 'bag', 'wandHome'];
    return L;
  }
  // ---------- 저장: 발견과 그릇 상태만. 날짜·시간은 적지 않는다
  const fresh = () => ({ v: 1, bowlS: 0, bowlH: 0, water: .45, litter: 1, met: 0, meals: 0, seen: {}, mute: 0 });
  function load(text) { const s = fresh(); try { const o = JSON.parse(text || '{}'); for (const k of ['bowlS', 'bowlH', 'water']) if (Number.isFinite(o[k])) s[k] = clamp(o[k], 0, 1); s.litter = o.litter === 0 ? 0 : 1; s.met = o.met ? 1 : 0; s.mute = o.mute ? 1 : 0; s.meals = Math.max(0, Math.floor(o.meals) || 0); if (o.seen && typeof o.seen === 'object') for (const k of ['tail', 'press', 'chase', 'blink']) if (o.seen[k]) s.seen[k] = 1; } catch {} return s; }

  const CAT = { siru: { s: .68, half: 165, deep: 42, walk: 135, run: 270, acc: 260, reach: 268, drink: 262, paw: 205 }, haru: { s: .395, half: 78, deep: 24, walk: 165, run: 560, acc: 1300, reach: 205, drink: 205, paw: 150 } };
  class World {
    constructor(L, save, rnd = Math.random) {
      this.L = L; this.save = save; this.r = rnd; this.t = 0; this.events = []; this.wand = { on: 0, x: 0, y: 0, h: 0, v: 0, still: 0, held: 0 }; this.hand = null; this.huntAt = 7; this.lastScene = '';
      const mk = (id, x, y, f) => ({ id, ...CAT[id], x, y, z: 0, f, want: f, tilt: 0, spd: 0, vx: 0, vy: 0, pose: 'sit', act: '', busy: 0, look: null, lid: 0, ear: 0, paw: null, chew: 0, wig: 0, air: 0, sleep: 0, tail: 'calm', last: [], g: null, purr: 0, pets: 0, petT: 0, stuck: 0, inside: '' });
      const c = L.cushion; this.siru = mk('siru', c.x, c.y, 1); this.siru.pose = 'lie'; this.siru.inside = 'cushion'; this.haru = mk('haru', L.tall ? 400 : c.x - 420, L.hy + L.F * (L.tall ? .42 : .55), 1); this.cats = [this.siru, this.haru];
      this.do(this.siru, 'rest', this.rest(this.siru, 26)); this.do(this.haru, 'sit', this.sitLook(this.haru, 9, () => this.tailTip()));
    }
    ev(k, o = {}) { this.events.push({ k, ...o }); }
    k(c) { return c.s * this.L.scale(c.y); }
    other(c) { return c === this.siru ? this.haru : this.siru; }
    relayout(L) { // 화면을 돌려도 두 고양이가 방 안의 같은 자리에 있게
      const o = this.L; this.L = L; for (const c of this.cats) { const q = c.inside && L[c.inside]; c.x = q ? q.x : clamp(c.x / o.W, .12, .88) * L.W; c.y = q ? q.y : L.hy + clamp((c.y - o.hy) / o.F, .15, .92) * L.F; if (!q || c.inside === 'litter') { c.inside = ''; c.z = 0; const p = this.free(c, c.x, c.y); c.x = p.x; c.y = p.y; } if (!c.inside) this.do(c, 'sit', this.sitLook(c, 2)); } this.wand.on = 0;
    }
    // ---------- 부딪힘과 길
    hit(c, x, y, skip, cat = true) {
      const L = this.L, k = L.scale(y) / 1, hx = c.half, hd = c.deep; if (x < hx * .8 || x > L.W - hx * .8 || y < L.hy + 40 + hd || y > L.H - 30) return 'wall';
      if (skip !== '*') for (const n of L.solid) { if (n === skip || n === c.inside) continue; const o = L[n], dx = (x - o.x) / (o.rx + hx * .82), dy = (y - o.y) / (o.ry + hd); if (n === 'sofa' || n === 'litter' ? dx ** 6 + dy ** 6 < 1 : dx * dx + dy * dy < 1) return n; }
      if (cat) { const o = this.other(c), m = c.act === 'watch' || c.act === 'chase' ? .74 : 1, dx = (x - o.x) / ((c.half + o.half) * m), dy = (y - o.y) / (c.deep + o.deep + 14); if (dx * dx + dy * dy < 1) return 'cat'; }
      return '';
    }
    free(c, x, y) { if (!this.hit(c, x, y)) return { x, y }; for (let r = 30; r < 1200; r += 30) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, p = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * .6 }; if (!this.hit(c, p.x, p.y)) return p; } return { x: this.L.W / 2, y: this.L.hy + this.L.F * .6 }; }
    path(c, tx, ty, skip) {
      const G = 36, L = this.L, nx = Math.ceil(L.W / G), ny = Math.ceil(L.F / G), id = (i, j) => j * nx + i, P = (i, j) => [i * G + G / 2, L.hy + j * G + G / 2], ci = v => clamp(Math.floor(v / G), 0, nx - 1), cj = v => clamp(Math.floor((v - L.hy) / G), 0, ny - 1);
      const s = id(ci(c.x), cj(c.y)), e = id(ci(tx), cj(ty)), g = new Float64Array(nx * ny).fill(1e9), from = new Int32Array(nx * ny).fill(-1), done = new Uint8Array(nx * ny), open = [s]; g[s] = 0; const h = n => Math.hypot(n % nx - e % nx, Math.floor(n / nx) - Math.floor(e / nx));
      const start = this.hit(c, c.x, c.y, skip), so = start === 'cat' ? this.other(c) : this.L[start], dep = (x, y) => so ? Math.hypot((x - so.x) / ((so.rx || so.half) + c.half), (y - so.y) / ((so.ry || so.deep) + c.deep)) : 9, d0 = dep(c.x, c.y) - .01, bad = n => { const [x, y] = P(n % nx, Math.floor(n / nx)), q = this.hit(c, x, y, skip); return q && n !== e && !(q === start && g[n] < 1e9 && 0) ? (q === start && dep(x, y) > d0 ? 6 : (q === 'cat' || q === 'cushion') && Math.hypot(x - c.x, y - c.y) < 46 ? 9 : 1e9) : 0; }; // 이미 닿아 있으면 더 파고들지 않고 벗어나는 쪽으로만
      while (open.length) { let b = 0; for (let i = 1; i < open.length; i++) if (g[open[i]] + h(open[i]) < g[open[b]] + h(open[b])) b = i; const n = open.splice(b, 1)[0]; if (n === e) break; if (done[n]) continue; done[n] = 1; const i = n % nx, j = Math.floor(n / nx);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (!dx && !dy) continue; const a = i + dx, d = j + dy; if (a < 0 || d < 0 || a >= nx || d >= ny) continue; const m = id(a, d); if (done[m]) continue; const q = bad(m); if (q >= 1e9) continue; const w = g[n] + Math.hypot(dx, dy * 1.25) + q; if (w < g[m]) { g[m] = w; from[m] = n; open.push(m); } } }
      if (g[e] >= 1e9) return null; const R = [[tx, ty]]; for (let n = from[e]; n >= 0 && n !== s; n = from[n]) R.unshift(P(n % nx, Math.floor(n / nx)));
      const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14); let on = start && this.hit(c, a[0], a[1], skip) === start; for (let i = 1; i < n; i++) { const q = this.hit(c, lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), skip); if (!q) on = false; else if (q !== start || !on || dep(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)) < d0) return false; } return true; }; // 이미 밟고 있던 것에서는 벗어나기만 한다
      const O = []; let p = [c.x, c.y], i = 0; while (i < R.length) { let j = R.length - 1; while (j > i && !clear(p, R[j])) j--; O.push(R[j]); p = R[j]; i = j + 1; } return O;
    }
    // ---------- 몸 움직임(행동 안에서 쓰는 조각들)
    *wait(t, fn) { for (let s = 0; s < t;) { const dt = yield; s += dt; if (fn && fn(s, dt) === false) return; } }
    *up(c) { c.paw = null; c.chew = 0; c.wig = 0; if (c.sleep) { c.sleep = 0; yield* this.wait(.8); } const low = c.pose !== 'stand'; if (c.pose === 'lie' || c.pose === 'curl') { c.pose = 'stretch'; yield* this.wait(c.id === 'siru' ? 1.3 : .7); } c.pose = 'stand'; c.lid = 0; if (low) yield* this.wait(c.id === 'siru' ? .55 : .25); }
    *go(c, tx, ty, o = {}) {
      yield* this.up(c); if (c.inside === 'cushion') c.leaving = 1; let P = null, n = 0, block = 0, dot = 0;
      for (let tries = 0; ;) {
        const aim = typeof tx === 'function' ? tx() : null, gx = aim ? aim.x : tx, gy = aim ? aim.y : ty; if (!P || (aim && (dot -= .1) < 0)) { dot = 3; P = this.path(c, gx, gy, o.skip); c.mat = 0; if (!P && !o.skip && (P = this.path(c, gx, gy, 'cushion'))) c.mat = 1; /* 다른 길이 없으면 납작한 방석을 밟고 간다 */ n = 0; if (!P) { c.spd = 0; if (++tries > 3) return false; yield* this.wait(.5); continue; } }
        const [px, py] = P[n], dx = px - c.x, dy = py - c.y, d = Math.hypot(dx, dy), end = n === P.length - 1; if (d < (end ? 5 : 14)) { if (end) break; n++; continue; } if (o.until && o.until()) break;
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * .25) c.want = Math.sign(dx); const turn = Math.abs(c.want - c.f), top = (o.run ? c.run : o.slow ? c.walk * .45 : c.walk) * (turn > .5 ? .22 : 1), left = end ? d : 999, tar = Math.min(top, Math.sqrt(2 * c.acc * Math.max(left, 1))); const dt = yield;
        c.spd += clamp(tar - c.spd, -c.acc * 2.2 * dt, c.acc * dt); const q = Math.min(d, c.spd * dt), nx = c.x + dx / d * q, ny = c.y + dy / d * q, h = this.hit(c, nx, ny, '*');
        const O = this.other(c), gap = (x, y) => Math.hypot((x - O.x) / (c.half + O.half), (y - O.y) / (c.deep + O.deep)); if (h === 'cat' && (this.hit(c, c.x, c.y, '*') !== 'cat' || (!o.face && gap(nx, ny) < gap(c.x, c.y) - .0005))) { c.spd = ease(c.spd, 0, dt, 14); c.vx = c.vy = 0; block += dt; if (block > .7 + (c.id === 'siru' ? .5 : 0)) { block = 0; P = null; if (++tries > 4) { c.spd = 0; return false; } } continue; }
        c.vx = (nx - c.x) / dt; c.vy = (ny - c.y) / dt; c.x = nx; c.y = ny; c.tilt = ease(c.tilt, clamp(c.vy / (Math.abs(c.vx) + 60), -.6, .6), dt, 5);
      }
      c.spd = 0; c.vx = c.vy = 0; if (o.face) { c.want = o.face; yield* this.wait(.5, () => Math.abs(c.f - c.want) > .05); } return true;
    }
    *hop(c, x, y, z, T = .42) { const x0 = c.x, y0 = c.y, z0 = c.z; c.pose = 'crouch'; yield* this.wait(.22); c.pose = 'leap'; c.air = 1; const d = Math.hypot(x - x0, y - y0), up = 26 + d * .16; yield* this.wait(T, s => { const u = Math.min(1, s / T); c.x = lerp(x0, x, u); c.y = lerp(y0, y, u); c.z = lerp(z0, z, u) + up * 4 * u * (1 - u); }); c.x = x; c.y = y; c.z = z; c.air = 0; c.pose = 'land'; yield* this.wait(.14); }
    near(p, c, r) { return Math.hypot((p.x - c.x), (p.y - c.y) * 1.6) < r; }
    tailTip() { const c = this.siru, k = this.k(c); return { x: c.x - c.f * 446 * k, y: c.y + 78 * k, h: 16 }; }
    headAt(c) { const k = this.k(c), lo = c.pose === 'lie' || c.sleep ? .5 : 1; return { x: c.x + c.f * (c.pose === 'sit' ? 60 : 200) * k, y: c.y, h: (c.id === 'siru' ? 330 : 300) * k * lo + c.z }; }
    // ---------- 행동
    do(c, name, g) { c.act = name; c.g = g; c.busy = 0; c.spd = 0; c.vx = c.vy = 0; c.paw = null; c.chew = 0; c.wig = 0; c.purr = 0; c.tail = 'calm'; if (!c.sleep) c.lid = 0; if (c.air) { c.air = 0; c.z = 0; } c.look = null; c.last.push(name); if (c.last.length > 4) c.last.shift(); }
    *blink(c, slow) { const T = slow ? 1.9 : .2; yield* this.wait(T, s => { c.lid = Math.sin(Math.min(1, s / T) * Math.PI) ** (slow ? .6 : 1); }); c.lid = 0; }
    *rest(c, t) { c.pose = 'lie'; c.tail = 'lazy'; const o = this.other(c); yield* this.wait(t, s => { c.lid = s % 9 > 6.2 ? .45 : .12; c.look = s % 11 > 7 ? { ...this.headAt(o) } : null; }); }
    *sitLook(c, t, at) { if (c.pose !== 'sit') yield* this.up(c); c.pose = 'sit'; yield* this.wait(t, s => { c.look = at ? at() : s % 5 < 2.4 ? this.headAt(this.other(c)) : null; }); }
    *groom(c, t = 6) { c.pose = 'sit'; yield* this.wait(.7); const p = { u: 0, lick: 0 }; c.paw = { kind: 'face', w: 0, u: 0 }; yield* this.wait(t, (s, dt) => { c.paw.w = ease(c.paw.w, s > t - .5 ? 0 : 1, dt, 7); c.paw.u = s; c.lid = .85 * c.paw.w; }); c.paw = null; c.lid = 0; yield* this.wait(.4); }
    *reach(c, n, d, run) { const b = this.L[n], p = this.free(c, b.x + b.rx + c.half + 30, b.y); if (!(yield* this.go(c, p.x, p.y, { run }))) return false; return yield* this.go(c, b.x + d, b.y - 3, { skip: n, face: -1 }); }
    *eat(c) {
      const n = c.id === 'siru' ? 'bowlS' : 'bowlH', b = this.L[n]; if (c.id === 'siru') { c.ear = 1; yield* this.wait(1.1, () => { c.look = { x: b.x, y: b.y, h: 20 }; }); } else if (!c.sleep) { c.ear = 1; yield* this.wait(.15); }
      const k = c.s * this.L.scale(b.y); if (!(yield* this.reach(c, n, c.reach * k, c.id === 'haru'))) return; c.busy = 1; c.pose = 'eat'; c.look = null; yield* this.wait(c.id === 'siru' ? .8 : .4); let m = 0;
      yield* this.wait(30, (s, dt) => { c.chew = s; c.lid = .55; this.save[n] = Math.max(0, this.save[n] - dt / (c.id === 'siru' ? 11 : 8)); if ((m -= dt) < 0) { m = .42; this.ev('crunch', { c }); } return this.save[n] > 0; });
      c.chew = 0; c.lid = 0; this.save.meals++; this.ev('ate', { c }); this.ev('save'); c.pose = 'stand'; yield* this.wait(.5); c.busy = 0; const q = this.free(c, b.x + c.reach * k + 130, b.y + (c.id === 'siru' ? 30 : 46)); yield* this.go(c, q.x, q.y); yield* this.groom(c, 7);
    }
    *drink(c) { const b = this.L.water, k = c.s * this.L.scale(b.y); if (!(yield* this.reach(c, 'water', c.drink * k))) return; c.busy = 1; c.pose = 'eat'; yield* this.wait(.6); let m = 0; yield* this.wait(5, (s, dt) => { c.chew = s * 1.3; c.lid = .4; this.save.water = Math.max(.12, this.save.water - dt * .012); if ((m -= dt) < 0) { m = .3; this.ev('lap', { c }); } }); c.chew = 0; c.lid = 0; c.pose = 'stand'; c.busy = 0; this.ev('save'); yield* this.wait(.5); }
    *litter(c) { // 모래에 들어가는 것은 몸이 작은 하루만(시루 큰 몸 그림은 다음 그림을 받은 뒤)
      const b = this.L.litter, x = b.x - b.rx - c.half - 40; if (!(yield* this.go(c, x, b.y, { face: 1 }))) return; c.busy = 1; c.inside = 'litter'; yield* this.hop(c, b.x - 10, b.y, 14); c.pose = 'stand'; yield* this.wait(.5); c.paw = { kind: 'dig', w: 0, u: 0 }; yield* this.wait(1.6, (s, dt) => { c.paw.w = ease(c.paw.w, s < 1.3 ? 1 : 0, dt, 9); c.paw.u = s; }); c.paw = null; c.pose = 'squat'; yield* this.wait(3.4, s => { c.lid = .35; }); c.lid = 0; this.save.litter = 1; this.ev('save'); c.want = -1; c.pose = 'stand'; yield* this.wait(.5); c.paw = { kind: 'dig', w: 0, u: 0 }; yield* this.wait(1.5, (s, dt) => { c.paw.w = ease(c.paw.w, s < 1.2 ? 1 : 0, dt, 9); c.paw.u = s; }); c.paw = null; yield* this.hop(c, x, b.y, 0); c.inside = ''; c.busy = 0; c.pose = 'stand';
    }
    *peek(c) { const b = this.L.litter, p = [[b.x - b.rx - c.half - 22, b.y], [b.x - 70, b.y + b.ry + c.deep + 18], [b.x - 70, b.y - b.ry - c.deep - 18]].find(q => !this.hit(c, ...q) && this.path(c, ...q)); if (p) yield* this.go(c, ...p, { face: 1, run: 1 }); else { yield* this.up(c); c.want = Math.sign(b.x - c.x) || 1; yield* this.wait(.4); } c.pose = 'peek'; yield* this.wait(2.6, s => { c.look = { x: b.x, y: b.y, h: 10 }; c.wig = s > 1.4 ? .3 : 0; }); c.pose = 'sit'; yield* this.wait(1.2); }
    *nap(c) { // 시안 그림 그대로 잠든다. 시루는 머리가 왼쪽, 하루는 오른쪽이라 뒤집지 않는다
      const L = this.L, cu = L.cushion, o = this.other(c), use = c.id === 'siru' && !this.near(cu, o, 260), f = c.id === 'siru' ? -1 : 1; if (use) { if (!(yield* this.toCushion(c))) return; } else { const p = this.spot(c, 0, 1); if (!(yield* this.go(c, p.x, p.y))) return; } c.want = f; yield* this.wait(.6); c.pose = 'lie'; yield* this.wait(1.3, s => { c.lid = Math.min(.9, s * .6); }); c.pose = 'curl'; c.lid = 1; yield* this.wait(1); c.sleep = 1; yield* this.wait(26 + this.r() * 24); c.sleep = 0; yield* this.wait(.9); c.pose = 'lie'; c.lid = .5; yield* this.wait(1.2); c.lid = 0; yield* this.up(c);
    }
    *toCushion(c) { const q = this.L.cushion; if (c.inside === 'cushion') return true; if (this.hit(c, q.x, q.y, 'cushion') === 'cat') { yield* this.sitLook(c, 3); return false; } if (!(yield* this.go(c, q.x, q.y, { skip: 'cushion' }))) return false; c.inside = 'cushion'; return true; }
    *window(c) { const ok = yield* this.toCushion(c); if (!ok) return; c.want = 1; yield* this.wait(.5); yield* this.rest(c, 16 + this.r() * 12); }
    *stroll(c, run) { const p = this.spot(c); yield* this.go(c, p.x, p.y, { run }); yield* this.wait(.4); }
    *zoom(c) { for (let i = 0; i < 2; i++) { const p = this.spot(c, 330); if (!(yield* this.go(c, p.x, p.y, { run: 1 }))) return; yield* this.wait(.15); } c.pose = 'crouch'; c.wig = .6; yield* this.wait(.7); c.wig = 0; }
    *scratch(c) { // 기둥 옆에 선다. 납작한 방석 가장자리는 밟고 지나가도 된다
      const o = this.other(c); if (['window', 'nap', 'scratch'].includes(o.act) && o.inside !== 'cushion') return; // 시루가 방석으로 가는 중이면 길을 비운다
      const b = this.L.post, R = b.rx + c.half * 1.02 + 6, side = [1, -1].find(d => !this.hit(c, b.x + d * R, b.y + 46, 'cushion')); if (!side || !(yield* this.go(c, b.x + side * R, b.y + 46, { face: -side, skip: 'cushion' }))) return; c.pose = 'rear'; yield* this.wait(.5); c.paw = { kind: 'scratch', w: 0, u: 0 }; let m = 0; yield* this.wait(3, (s, dt) => { c.paw.w = ease(c.paw.w, s < 2.6 ? 1 : 0, dt, 8); c.paw.u = s; c.ear = .4; if ((m -= dt) < 0) { m = .3; this.ev('scratch', { c }); } }); c.paw = null; c.ear = 0; c.pose = 'stand'; yield* this.wait(.5); }
    spot(c, far = 0, rug = 0) { const L = this.L; for (let i = 0; i < 80; i++) { const x = rug ? L.W * lerp(.32, .6, this.r()) : lerp(c.half, L.W - c.half, this.r()), y = L.hy + L.F * (rug ? lerp(.5, .85, this.r()) : lerp(.3, .93, this.r())); if (!this.hit(c, x, y) && (i > 50 || Math.hypot(x - c.x, y - c.y) > far) && !(this.near(this.other(c), { x, y }, 330) && i < 50)) return { x, y }; } return this.free(c, L.W / 2, L.hy + L.F * .5); }
    // 꼬리 사냥: 몸을 낮추고 → 엉덩이를 흔들고 → 한 발로 톡. 낚싯대가 움직이면 그쪽으로 방향을 튼다
    *hunt(c) {
      const s = this.siru, tip = () => this.tailTip(), side = () => { const t = tip(), k = c.s * this.L.scale(t.y + 8); return { x: t.x - s.f * 236 * k, y: t.y + 10 }; }, off = () => s.pose !== 'lie' || s.sleep, p = side(), ok = (x, y) => !this.hit(c, x, y, 'cushion', false), gap = [105, 70, 40].find(g => ok(p.x - s.f * g, p.y + 12)); if (!gap || !ok(p.x, p.y)) return; // 꼬리 옆에 자리가 없으면 그만둔다
      s.hunted = 1;
      c.look = tip(); if (!(yield* this.go(c, p.x - s.f * gap, p.y + 12, { skip: 'cushion', face: s.f }))) return; if (off()) return; c.pose = 'crouch'; c.look = tip(); yield* this.wait(1.2); yield* this.wait(1.3, t => { c.wig = Math.min(1, t * 2); c.look = tip(); }); c.wig = 0; if (off()) return;
      const q = side(); yield* this.creep(c, q.x, q.y); c.pose = 'crouch'; c.paw = { kind: 'tap', w: 0, u: 0, at: tip() }; yield* this.wait(.34, (t, dt) => { c.paw.w = ease(c.paw.w, 1, dt, 16); c.paw.at = tip(); }); this.ev('tap'); s.flick = 1; s.ear = 1; s.lookT = 1.6; yield* this.wait(.3, (t, dt) => { c.paw.w = ease(c.paw.w, 0, dt, 12); }); c.paw = null; c.ear = .5;
      if (!this.save.seen.tail) { this.save.seen.tail = 1; this.ev('found', { id: 'tail' }); this.ev('save'); } yield* this.wait(1.1); c.ear = 0; c.pose = 'sit'; yield* this.wait(1.4, () => { c.look = this.headAt(s); }); const o = this.spot(c, 260); yield* this.go(c, o.x, o.y, { run: 1 });
    }
    *creep(c, x, y) { c.pose = 'stalk'; for (let g = 0; g < 4;) { const d = Math.hypot(x - c.x, y - c.y); if (d < 4) break; const dt = yield; g += dt; c.spd = 62; const q = Math.min(d, 62 * dt); c.vx = (x - c.x) / d * 62; c.vy = (y - c.y) / d * 62; c.x += (x - c.x) / d * q; c.y += (y - c.y) / d * q; } c.spd = 0; c.vx = c.vy = 0; }
    // 놀이: 하루는 움직이는 깃털을 쫓고, 시루는 멈춘 깃털을 누른다
    feather() { const w = this.wand; return { x: w.x, y: clamp(w.y, this.L.hy + 90, this.L.H - 40), h: w.h }; }
    beside(c) { // 깃털 옆자리. 멈춘 깃털 쪽으로 시루가 오면 하루는 그 자리를 비켜 준다
      const f = this.feather(), k = this.k(c), d = c.x < f.x ? -1 : 1, me = c.id === 'siru', R = me ? 225 : 175, s = this.siru, o = !me && s.act === 'watch' && !s.sleep && this.wand.still > .5 ? this.beside(s) : null;
      const bad = (x, y) => this.hit(c, x, y, '', false) || (o && ((x - o.x) / ((c.half + s.half) * .76)) ** 2 + ((y - o.y) / (c.deep + s.deep + 16)) ** 2 < 1);
      for (const dy of [0, -30, 30, -60, 60, 90]) for (const q of [d, -d]) { const p = { x: f.x + q * (R - Math.abs(dy) * .3) * k, y: f.y + dy }; if (!bad(p.x, p.y)) return p; } return this.free(c, f.x + d * R * k, f.y + (o ? 120 : 0)); }
    *chase(c) {
      const w = this.wand; for (let n = 0; w.on && n < 40; n++) { const f = this.feather();
        if (!this.near(this.beside(c), c, 70)) { yield* this.go(c, () => this.beside(c), 0, { run: 1, until: () => !w.on || this.near(this.beside(c), c, 46) }); if (!w.on) break; }
        const g = this.feather(); c.want = Math.sign(g.x - c.x) || 1; c.look = g;
        if (w.still < .5) { c.pose = 'crouch'; c.wig = 1; yield* this.wait(.28 + this.r() * .3, () => { c.look = this.feather(); }); c.wig = 0; if (!w.on) break; const h = this.feather(), up = h.h > 70 || this.r() < .35, p = this.beside(c); c.want = Math.sign(h.x - c.x) || 1; this.ev('pounce', { c }); if (!this.save.seen.chase) { this.save.seen.chase = 1; this.ev('save'); }
          if (up) { c.pose = 'rear'; c.paw = { kind: 'bat', w: 0, u: 0 }; yield* this.wait(.75, (s, dt) => { c.paw.w = ease(c.paw.w, s < .55 ? 1 : 0, dt, 15); c.paw.u = s; c.paw.at = this.feather(); }); c.paw = null; } else if (!this.hit(c, p.x, p.y) && Math.hypot(p.x - c.x, p.y - c.y) < 280) { yield* this.hop(c, p.x, p.y, 0, .3); c.paw = { kind: 'bat', w: 1, u: 0, at: this.feather() }; yield* this.wait(.35, (s, dt) => { c.paw.w = ease(c.paw.w, 0, dt, 9); c.paw.u = s; }); c.paw = null; } }
        else { c.pose = 'sit'; yield* this.wait(.5, () => { c.look = this.feather(); return w.on && w.still > .4; }); } }
      c.paw = null; c.pose = 'sit'; yield* this.wait(1.2);
    }
    *watch(c) { // 시루: 눈과 고개로만 쫓다가 깃털이 멈추면 다가가 앞발로 꾹
      const w = this.wand; if (c.sleep) { yield* this.wait(1.5); c.sleep = 0; yield* this.wait(.8); c.pose = 'lie'; } for (let g = 0; w.on && g < 90;) { const dt = yield; g += dt; c.look = this.feather(); c.lid = .08; if (w.still < .9) { if (c.pose === 'stand') c.pose = 'sit'; continue; }
        const near = () => this.near(this.beside(c), c, 72); if (!near()) { const moved = () => !w.on || w.still < .25; if (!(yield* this.go(c, () => this.beside(c), 0, { until: () => moved() || this.near(this.beside(c), c, 24) }))) { c.pose = 'sit'; yield* this.wait(1.2); if (!near() || moved()) continue; } if (moved() || !near()) { c.pose = 'sit'; continue; } }
        const f = this.feather(); c.want = Math.sign(f.x - c.x) || 1; c.pose = 'sit'; yield* this.wait(.55, () => { c.look = this.feather(); }); if (!w.on || w.still < .25) continue; c.paw = { kind: 'press', w: 0, u: 0, at: this.feather() }; yield* this.wait(1.7, (s, d) => { c.paw.w = ease(c.paw.w, s < 1.3 && w.on ? 1 : 0, d, s < .5 ? 6 : 8); c.paw.at = this.feather(); }); c.paw = null; if (!this.save.seen.press) { this.save.seen.press = 1; this.ev('save'); } this.ev('press', { c }); yield* this.blink(c, 1); yield* this.wait(1.6, () => w.still > .25); }
      c.paw = null; yield* this.wait(1);
    }
    *petted(c) { // 쓰다듬기: 시루는 느린 눈인사, 하루는 손끝을 따라간다. 오래 만지면 자연스레 몸을 돌린다
      if (c.sleep) { c.ear = .7; c.purr = 1; yield* this.wait(1.6); c.ear = 0; return; } if (c.pose === 'stand' || c.pose === 'stretch') c.pose = 'sit'; let idle = 0;
      if (c.pets > 6) { c.ear = .6; yield* this.wait(.5); c.pets = 0; c.want = -Math.sign(c.f); const p = this.spot(c, 240); yield* this.go(c, p.x, p.y, { slow: c.id === 'siru' }); return; }
      c.purr = 1; if (c.id === 'siru') { c.tail = 'lazy'; yield* this.wait(.35); yield* this.blink(c, 1); if (!this.save.seen.blink) { this.save.seen.blink = 1; this.ev('save'); } yield* this.wait(1.6, s => { c.lid = .5; }); c.lid = 0; }
      else { yield* this.wait(6, (s, dt) => { if (this.hand) { c.look = { x: this.hand.x, y: c.y + 30, h: Math.max(20, c.y + 30 - this.hand.y) }; idle = 0; if (Math.abs(this.hand.x - c.x) > 40) c.want = Math.sign(this.hand.x - c.x); } else idle += dt; return idle < .9; }); }
    }
    // ---------- 손
    pour(which) { const n = which, was = this.save[n]; this.save[n] = Math.min(1, was + .5); if (!this.save.met) this.save.met = 1; this.ev('pour', { n }); this.ev('save'); return was < 1; }
    fillWater() { if (this.save.water > .92) { this.ev('ripple'); return false; } this.save.water = 1; this.ev('water'); this.ev('save'); return true; }
    scoop() { if (!this.save.litter || this.haru.inside === 'litter') return false; this.save.litter = 0; this.ev('scoop'); this.ev('save'); this.cleanT = this.t; const h = this.haru; if (!h.busy && !h.sleep && !this.wand.on) this.do(h, 'peek', this.peek(h)); return true; }
    pet(c) { if (c.busy || c.air || this.wand.on) return; c.pets++; c.petT = 0; this.ev('pet', { c }); if (c.act !== 'petted' || (c.sleep && !c.ear)) this.do(c, 'petted', this.petted(c)); }
    moveWand(x, y, held = 1) { const w = this.wand; if (!w.on) { w.on = 1; w.x = x; w.y = y; w.still = 0; w.idle = 0; w.v = 0; } w.tx = x; w.ty = y; w.held = held; }
    // ---------- 흐름
    pick(c) {
      const S = this.save, o = this.other(c), n = c.id === 'siru' ? 'bowlS' : 'bowlH', calm = this.wand.on ? 0 : 1; if (S[n] > .05 && !(c.failT > this.t)) return ['eat', this.eat(c)]; if (c.failT > this.t) return ['stroll', this.stroll(c)]; if (this.wand.on) return c.id === 'siru' ? ['watch', this.watch(c)] : ['chase', this.chase(c)];
      const A = c.id === 'siru' ? [['window', 5, () => this.window(c)], ['nap', 3, () => this.nap(c)], ['groom', 2, () => this.groom(c)], ['drink', S.water > .15 ? 1 : 0, () => this.drink(c)], ['stroll', 2, () => this.stroll(c)], ['sit', 2, () => this.sitLook(c, 6)], ['scratch', 1, () => this.scratch(c)]]
        : [['stroll', 3, () => this.stroll(c)], ['zoom', 2, () => this.zoom(c)], ['nap', 1.6, () => this.nap(c)], ['groom', 1.6, () => this.groom(c, 5)], ['drink', S.water > .15 ? 1 : 0, () => this.drink(c)], ['sit', 2.4, () => this.sitLook(c, 4)], ['scratch', 1.4, () => this.scratch(c)], ['litter', !S.litter && S.meals && this.t - (this.cleanT || 0) > 50 ? 1.5 : 0, () => this.litter(c)]];
      const B = A.map(([k, w, f]) => [k, c.last.includes(k) ? 0 : k === o.act ? (k === 'nap' ? 0 : w * .08) : w, f]), sum = B.reduce((s, b) => s + b[1], 0); let q = this.r() * sum; for (const b of B) if ((q -= b[1]) < 0) return [b[0], b[2]()]; return ['sit', this.sitLook(c, 4)];
    }
    step(dt) {
      this.t += dt; const S = this.siru, H = this.haru, w = this.wand;
      if (w.on) { const px = w.x, py = w.y; w.x = ease(w.x, w.tx, dt, 11); w.y = ease(w.y, w.ty, dt, 11); const v = Math.hypot(w.x - px, w.y - py) / dt; w.v = ease(w.v, v, dt, 12); w.still = w.v < 70 ? w.still + dt : 0; w.h = ease(w.h, w.held ? 46 : 8, dt, 6); w.idle = w.held ? 0 : w.idle + dt; if (w.idle > 7) { w.on = 0; this.ev('wandHome'); } }
      for (const c of this.cats) { const n = c.id === 'siru' ? 'bowlS' : 'bowlH', free = !c.busy && !c.air; c.petT += dt; if (c.petT > 9) c.pets = 0;
        if (free && this.save[n] > .05 && c.act !== 'eat' && !(c.failT > this.t)) this.do(c, 'eat', this.eat(c));
        else if (free && w.on && w.held && !['eat', 'chase', 'watch'].includes(c.act) && !(c.failT > this.t) && !(c.id === 'haru' && c.sleep && w.still > .2)) this.do(c, c.id === 'siru' ? 'watch' : 'chase', c.id === 'siru' ? this.watch(c) : this.chase(c)); }
      const calm = !w.on && !H.busy && !H.sleep && !H.air && ['sit', 'stroll', 'zoom', 'groom'].includes(H.act); if (this.t > this.huntAt && calm && S.pose === 'lie' && !S.sleep && S.inside === 'cushion' && Math.abs(S.f) > .9 && ['rest', 'window'].includes(S.act) && this.lastScene !== S.g) { this.lastScene = S.g; this.huntAt = this.t + 75 + this.r() * 60; this.do(H, 'hunt', this.hunt(H)); }
      for (const c of this.cats) { if (!c.g) { const [n, g] = this.pick(c); this.do(c, n, g); } if (!c.g.started) { c.g.started = 1; c.g.next(); } const was = c.act, t0 = this.t, q = c.g.next(dt); if (q.done) { if (was === 'eat' && this.save[c.id === 'siru' ? 'bowlS' : 'bowlH'] > .05) c.failT = this.t + 3; c.g = null; c.spd = 0; c.vx = c.vy = 0; }
        c.f = clamp(c.f + clamp(c.want - c.f, -dt * (c.id === 'siru' ? 3.6 : 6), dt * (c.id === 'siru' ? 3.6 : 6)), -1, 1); if (c.spd < 5) c.tilt = ease(c.tilt, 0, dt, 5); if (c.ear > 0 && c.act !== 'petted') c.ear = Math.max(0, c.ear - dt * .7);
        if (c.leaving) { const k = this.L.cushion; c.leaving = 0; if (c.inside === 'cushion') c.exit = 1; } if (c.exit && !this.over(c, 'cushion')) { c.exit = 0; c.inside = ''; } if (c.exit && c.pose === 'lie' && c.act !== 'hunt') c.exit = 0; const cz = c.inside === 'cushion' && this.over(c, 'cushion', .72) ? 20 : 0; if (!c.air && c.inside !== 'litter') c.z = ease(c.z, cz, dt, 10); }
    }
    over(c, n, k = 1) { const o = this.L[n], dx = (c.x - o.x) / (o.rx + c.half * .82), dy = (c.y - o.y) / (o.ry + c.deep); return dx * dx + dy * dy < k * k; }
  }
  const api = { KEY, layout, fresh, load, World, CAT, clamp, lerp, ease }; if (typeof module !== 'undefined') module.exports = api; else root.SiruCore = api;
})(this);
