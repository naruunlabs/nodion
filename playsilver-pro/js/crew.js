

const W = 1280, H = 720, FULL = 1.35;
const FRONT = 0.6;
const HOLD_S = 0.5, AWAY_S = 3;
const CAND = 4;

function body(L) {
  const v = i => L[i].v ?? 1, cx = (L[11].x + L[12].x) / 2, sy = (L[11].y + L[12].y) / 2;
  const sh = Math.hypot(L[11].x - L[12].x, L[11].y - L[12].y);
  const hip = Math.min(v(23), v(24)) > 0.5 ? Math.hypot((L[23].x + L[24].x) / 2 - cx, (L[23].y + L[24].y) / 2 - sy) * 0.6 : 0;
  return { L, cx, sy, size: Math.max(sh, hip), ok: Math.min(v(11), v(12)) > 0.4 && cx > 20 && cx < W - 20 };
}

export class Crew {
  constructor(max = 3) {
    this.max = max; this.tracks = []; this.team = []; this.locked = false; this.adopt = false; this.nid = 1;
    this.reachOf = () => FULL;
    this.fps = 0; this.last = 0;
  }

  feed(raw, now) {
    const t = now / 1000, dt = this.last ? Math.min(0.5, t - this.last) : 0.05; this.last = t;
    this.fps += (1 / Math.max(0.005, dt) - this.fps) * 0.05;
    let D = raw.map(body).filter(o => o.ok && o.size > 18);
    const big = Math.max(0, ...D.map(o => o.size));
    D = D.filter(o => o.size >= big * FRONT);

    const pairs = [];
    for (const k of this.tracks) for (const o of D) {
      const d = Math.hypot(o.cx - k.cx, o.sy - k.sy), gap = t - k.seen;
      if (d < k.size * (gap > AWAY_S ? 5 : 1.5 + gap * 2)) pairs.push({ k, o, d });
    }
    pairs.sort((a, b) => a.d - b.d);
    const usedK = new Set(), usedD = new Set();
    for (const { k, o } of pairs) {
      if (usedK.has(k) || usedD.has(o)) continue;
      usedK.add(k); usedD.add(o); this._see(k, o, t, dt);
    }
    if (!this.locked || this.adopt) for (const o of D.sort((a, b) => b.size - a.size)) {
      if (usedD.has(o) || this.tracks.length >= (this.adopt ? 1 : CAND)) continue;
      const k = { id: this.nid++, cx: o.cx, sy: o.sy, size: o.size, energy: 0, pts: null, tops: [], c: -1, name: '', ri: -1, reach: null, upT: 0, r: null, ready: false };
      this._see(k, o, t, dt); this.tracks.push(k);
      if (this.adopt) { k.c = 0; k.name = this.adopt.name || ''; k.ri = this.adopt.ri ?? -1; k.reach = this.adopt.reach ?? null; this.team = [k]; this.adopt = null; }
    }
    if (!this.locked) this.tracks = this.tracks.filter(k => t - k.seen < 0.7);
    this.tick(t);
  }

  _see(k, o, t, dt) {
    k.L = o.L; k.seen = t; o.L.k = k;
    k.cx += (o.cx - k.cx) * 0.5; k.sy += (o.sy - k.sy) * 0.5;
    k.size += (o.size - k.size) * (o.size > k.size ? 0.2 : 0.04);

    const P = [0, 11, 12, 15, 16, 25, 26].map(i => o.L[i]);
    if (!k.pts) k.pts = P.map(p => ({ x: p.x, y: p.y }));
    let sum = 0, w = 0;
    P.forEach((p, i) => {
      const q = k.pts[i], x = q.x + (p.x - q.x) * 0.55, y = q.y + (p.y - q.y) * 0.55;
      if ((p.v ?? 1) > 0.45) { sum += Math.hypot(x - q.x, y - q.y); w++; }
      q.x = x; q.y = y;
    });
    const e = w ? sum / w / k.size / Math.max(0.01, dt) : 0;
    k.energy += (e - k.energy) * Math.min(1, dt * 7);
    k.tops.push([t, o.sy]); while (k.tops.length && t - k.tops[0][0] > 6) k.tops.shift();
  }

  tick(t) {
    for (const k of this.tracks) { const g = t - k.seen; if (g > HOLD_S) { k.L = null; k.energy = 0; } k.away = g > AWAY_S; }
  }

  list(all = false) {
    let a = this.locked ? this.team : [...this.tracks].sort((p, q) => q.size - p.size).slice(0, all ? CAND : this.max);
    a = a.filter(k => k.L).sort((p, q) => p.cx - q.cx);
    if (!this.locked) a.forEach((k, i) => { k.pre = this.reachOf(i); });
    return a;
  }

  lock(ks) {
    this.team = [...ks].sort((a, b) => a.cx - b.cx); this.tracks = [...this.team]; this.locked = true; this.adopt = null;
    const free = [0, 1, 2].filter(c => !this.team.some(k => k.c === c));
    for (const k of this.team) if (k.c < 0) k.c = free.shift() ?? 0;
  }
  lockEmpty(who = {}) { this.team = []; this.tracks = []; this.locked = true; this.adopt = who; }
  release() { this.locked = false; this.adopt = null; this.team = []; for (const k of this.tracks) { k.c = -1; k.ready = false; k.upT = 0; k.r = null; k.best = null; k.reach = null; k.guess = false; } }
  active() { return this.team.filter(k => !k.away); }
  swap(a, b) { for (const f of ['name', 'ri']) [a[f], b[f]] = [b[f], a[f]]; }

  half(k) {
    const T = this.team, i = T.indexOf(k), lo = i > 0 ? (T[i - 1].cx + k.cx) / 2 : 24, hi = i >= 0 && i < T.length - 1 ? (T[i + 1].cx + k.cx) / 2 : W - 24;
    return Math.max(62, Math.min(k.cx - lo, hi - k.cx, k.size * 2.1));
  }

  spot(k, kx, up, { r = 50, top = 170, bot = 600 } = {}) {
    return { x: Math.max(r + 10, Math.min(W - r - 10, k.cx + kx * this.half(k))), y: Math.max(top + r, Math.min(bot - r, k.sy - up * k.size)) };
  }
}

export function liftY(k, y) {
  const reach = k ? k.reach ?? k.pre ?? FULL : FULL;
  if (!k || reach >= 1.15) return y;
  const top = k.sy - reach * k.size, bot = k.sy + 1.1 * k.size, full = k.sy - FULL * k.size;
  if (y >= bot) return y;
  return Math.max(60, full + (y - top) / (bot - top) * (bot - full));
}

export function createTags(layer, crew, cols, { onSwap } = {}) {
  const map = new Map(); let sel = null, opt = { at: 'head', minY: 96 };
  const root = document.createElement('div'); root.className = 'tags'; layer.appendChild(root);
  function get(k) {
    let e = map.get(k.id); if (e) return e;
    const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<span class="tg-n"></span><span class="tg-b"><i></i></span><span class="tg-m"></span>';
    root.appendChild(el);
    e = { el, n: el.children[0], b: el.children[1].firstChild, m: el.children[2], x: k.cx, y: 0, p: null, msg: '', st: '' };
    el.onclick = () => {
      if (!crew.locked && !k.ready) return;
      if (sel && sel !== k) { const a = sel; sel = null; map.get(a.id)?.el.classList.remove('sel'); crew.swap(a, k); onSwap?.(a, k); }
      else { sel = sel === k ? null : k; el.classList.toggle('sel', sel === k); }
    };
    map.set(k.id, e); return e;
  }
  return {
    set(k, o) { const e = get(k); Object.assign(e, o); },
    mode(o) { opt = { at: 'head', minY: 96, ...o }; },
    clear() { map.clear(); root.innerHTML = ''; sel = null; },
    clearState() { for (const e of map.values()) { e.p = null; e.msg = ''; e.st = ''; } },
    update(list, dt) {
      const live = new Set(list.map(k => k.id));
      for (const [id, e] of map) if (!live.has(id)) { e.el.remove(); map.delete(id); }
      for (const k of list) {
        const e = get(k), nose = k.L ? k.L[0].y : k.sy - k.size * 0.75, q = Math.min(1, dt * 9);
        const ty = opt.at === 'chest' ? Math.min(opt.maxY ?? 580, k.sy + k.size * (opt.off ?? 0.95)) : opt.at === 'fix' ? opt.yOf(k) : Math.max(opt.minY, Math.min(nose, k.sy - k.size * 0.6) - k.size * 1.0 - 34);
        e.x += (k.cx - e.x) * q; e.y = e.y ? e.y + (ty - e.y) * q : ty;
        e.el.style.transform = `translate(${Math.max(96, Math.min(W - 96, e.x))}px,${e.y}px) translate(-50%,-50%)`;
        e.el.style.setProperty('--pc', k.c >= 0 ? cols[k.c] : '#94A3B8');
        e.el.className = `tag${k.away ? ' away' : ''}${e.st ? ' ' + e.st : ''}${sel === k ? ' sel' : ''}${k.c < 0 ? ' wait' : ''}${e.p == null ? ' nobar' : ''}`;
        const nm = opt.names === false ? '' : k.name || '', ms = k.away ? '쉬는 중' : e.msg;
        if (e.n.textContent !== nm) e.n.textContent = nm;
        if (e.m.textContent !== ms) e.m.textContent = ms;
        e.b.style.width = `${Math.min(1, e.p ?? 0) * 100}%`;
      }
    }
  };
}

export function createGather({ crew, tags, max, measure, wait, nameOf, say, onReady, onDone }) {
  const LOW = measure ? -0.1 : 0.45, HOLD = measure ? 1.0 : 0.45;
  let first = 0, all = 0, n = 0, over = false;
  tags.mode({ minY: 178, names: false });
  function names() { crew.tracks.filter(k => k.ready).sort((a, b) => a.cx - b.cx).forEach((k, i) => { if (!k.fixed) Object.assign(k, nameOf(i)); }); }
  function ready(k) { k.ready = true; k.c = [0, 1, 2].find(c => !crew.tracks.some(q => q !== k && q.ready && q.c === c)) ?? 0; n++; names(); onReady(k, n); }
  function end(ks) { if (over) return; over = true; tags.clearState(); onDone(ks); }
  return {
    get left() { return first ? Math.max(0, wait - first) : null; },
    all() { crew.list().forEach(k => { if (!k.ready) { if (measure) { k.reach = Math.max(0.5, k.best ?? 0); k.guess = true; } ready(k); } }); end(crew.tracks.filter(k => k.ready)); },
    update(dt) {
      if (over) return;
      const seen = crew.list(true), up = seen.filter(k => k.ready);
      for (const k of seen) {
        const ys = [15, 16].filter(i => (k.L[i].v ?? 1) > 0.4).map(i => k.L[i].y), r = ys.length ? (k.sy - Math.min(...ys)) / k.size : -9;
        if (r > (k.best ?? -9)) k.best = Math.min(FULL, r);
        if (k.ready) { if (measure && r > k.reach) k.reach += (Math.min(FULL, r) - k.reach) * Math.min(1, dt * 4); }
        else if (r > LOW && up.length < max) {
          if (measure && (k.r == null || Math.abs(r - k.r) > 0.16)) { k.r = r; k.upT = 0; }
          k.upT += dt;
          if (k.upT >= HOLD) { if (measure) k.reach = Math.min(FULL, Math.max(k.r, r)); ready(k); }
        } else k.upT = Math.max(0, k.upT - dt);
        tags.set(k, k.ready ? { p: null, msg: '준비 ✓', st: 'done' } : { p: k.upT / HOLD, msg: say, st: '' });
      }
      const rd = crew.tracks.filter(k => k.ready);
      if (rd.length) first += dt; else first = 0;
      all = rd.length && (rd.length >= max || seen.every(k => k.ready)) ? all + dt : 0;
      if (all > (rd.length > 1 ? 1.0 : 1.8) || (rd.length && first > wait)) end(rd);
    }
  };
}

export function createPace(grace) {
  let t = 0;
  return { reset() { t = 0; }, get late() { return t > grace; }, step(dt, some) { if (some) t += dt; return t > grace; } };
}
