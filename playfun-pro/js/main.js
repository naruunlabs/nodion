

import { Camera, Tracker, Sim, mapPlayer, CAM_W, CAM_H } from './pose.js';
import { C, CAM, PCOL, PNAME, PSHORT, W, H, bg, glass, txt, eb, ring, rr, skeleton, measure, tag, clamp, dist, FX, Shards } from './ui.js';
import { drawScene } from './scenes.js';
import { unlock, snd } from './sound.js';
import * as music from './music.js';
import Break from './games/break.js';
import SpeedKick from './games/speedkick.js';
import Race from './games/race.js';
import Wall from './games/wall.js';
import Fight from './games/fight.js';
import Dodge from './games/dodge.js';
import JumpRace from './games/jumprace.js';
import Escape from './games/escape.js';
import Bubble from './games/bubble.js';
import Keeper from './games/keeper.js';
import { GAME_IDS, TRIAL_GAMES, ZONE, saveZone, resetZone } from './config.js';
import { startLicense, LOCAL } from './license.js';
import * as usage from './usage.js';
import { spr, put, num, numW, isNum } from './sprites.js';

const ALL_GAMES = [Break, SpeedKick, Fight, Wall, Race, Dodge, JumpRace, Escape, Bubble, Keeper];
const MUSIC_MAP = { bubble: 'jumprace', keeper: 'break' };

const GAMES = GAME_IDS ? GAME_IDS.map(id => ALL_GAMES.find(G => G.id === id)).filter(Boolean) : ALL_GAMES;
const ANIMALS = ['호랑이', '토끼', '곰', '용', '여우', '펭귄', '사자', '고래', '부엉이', '치타'];
const VERSION = '0.2.8';
const RESULT_S = 5;
const SPIN_S = 2.6;

const CARD_COL = { break: '#FF8A1F', jumprace: '#FACC15', wall: '#2DD4BF', speedkick: '#A78BFA', fight: '#F472B6', race: '#A3E635', dodge: '#DF33EB', escape: '#4ADE80', bubble: '#D946EF', keeper: '#84CC16' };
const colOf = G => CARD_COL[G.id] || C.lit;

const Q = new URLSearchParams(location.search);

const STORE = { name: (LOCAL && Q.get('store')) || '', lic: (LOCAL && Q.get('lic')) || 'beta', logo: Q.get('logo') || null };
const imgPlay = new Image(); imgPlay.src = './img/nodionplay-fun-w.png';
const imgStore = STORE.logo ? Object.assign(new Image(), { src: STORE.logo }) : null;

const cv = document.getElementById('cv');
const g = cv.getContext('2d');
let view = { s: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  const s = Math.min(innerWidth / W, innerHeight / H);
  view = { s: s * dpr, ox: (innerWidth - W * s) / 2 * dpr, oy: (innerHeight - H * s) / 2 * dpr, css: s, cx: (innerWidth - W * s) / 2, cy: (innerHeight - H * s) / 2 };
}
addEventListener('resize', resize); resize();

const tracker = new Tracker();
let cam = null, sim = null;
const perf = { frame: 16, ai: 0 };
const app = {
  state: 'boot', t: 0, st: 0, game: null, gi: -1, slots: [], result: null,
  hover: { i: -1, t: 0 }, lock: false, presentT: 0, absentT: 0, active: 0, help: false, mouse: null, fps: 60, spinT: 0
};
function go(s) {
  if (app.state === 'play' && s !== 'result') usage.endRound('left', null);
  if (s === 'play') usage.beginRound(GAMES[app.gi].id, app.slots.length, ZONE);
  app.state = s; app.st = app.t;
  if (s === 'attract') { app.spinT = 0; pickReset(); dp.pos = Math.round(dp.pos); }
  if (s !== 'count' && s !== 'play') tracker.unlock();
}
window.NP = { app, tracker, music };

const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function loadBest() { try { return JSON.parse(localStorage.getItem('naruunplay.best.' + today())) || {}; } catch (e) { return {}; } }
function saveBest(b) { try { localStorage.setItem('naruunplay.best.' + today(), JSON.stringify(b)); } catch (e) {} }

function makeEnv(slots) {
  const solo = slots.length === 1;
  const lane = s => solo ? { x: 0, y: 0, w: W, h: H } : (s === slots[0] ? { x: 0, y: 0, w: 639, h: H } : { x: 641, y: 0, w: 639, h: H });
  const region = s => solo ? [0, CAM_W] : (s === slots[0] ? [0, CAM_W / 2] : [CAM_W / 2, CAM_W]);
  return {
    slots, solo, lane, region, snd, sim, log: usage.log,
    pl: s => tracker.pl[s],
    map: (s, o = {}) => mapPlayer(tracker.pl[s], o.lane || lane(s), { ...o, region: region(s) }),
    events: s => tracker.pl[s].events,
    present: s => tracker.pl[s].present
  };
}
function startGame(i) {
  app.gi = i;

  app.slots = tracker.slots().filter(s => app.t - tracker.pl[s].lastSeen < 0.25);
  if (!app.slots.length) app.slots = tracker.slots().slice(0, 1);
  if (!app.slots.length) app.slots = ['p1'];
  tracker.lock(app.slots);
  app.game = GAMES[i].create(makeEnv(app.slots));

  selFx.sh = {}; selBurst(GAMES[i].id);
  const sc = colOf(GAMES[i]);
  selFx.wave(640, CY, 620, sc, 0.7, 30); selFx.wave(640, CY, 420, '#FFFFFF', 0.55, 16); selFx.glow(640, CY, 420, sc, 0.6);
  selShards.burst(640, CY, SEL_COL[GAMES[i].id] || [sc, '#FFFFFF'], 46, 900, 1.4);
  dp.selT = -9;
  snd.pick(); snd.big?.();
  go('count');
}

function musicTick() {
  const s = app.state;
  if (s === 'attract') music.follow('lobby', app.t - app.st > 300 ? 0.35 : 0.7);
  else if (s === 'select') music.follow('lobby');
  else if (s === 'play') { const id = GAMES[app.gi].id; music.follow(MUSIC_MAP[id] || id, 1, app.game.hurry ? 1.08 : 1); }
  else if (s === 'result') music.follow('result', 1.2);
  else music.follow(null);
}

for (const k of ['big', 'bad', 'ok']) { const f = snd[k]; snd[k] = () => { music.duck(0.25); f(); }; }

function update(dt, t) {
  const slots = tracker.slots();
  if (app.state === 'attract') {
    app.spinT += dt;
    if (app.spinT > SPIN_S) { app.spinT = 0; dp.pos = Math.round(dp.pos) + 1; }
    dp.shown += (dp.pos - dp.shown) * Math.min(1, dt * 4);
    selFx.update(dt); selShards.update(dt); selBitsUpdate(dt);
    if (app.lock) {
      if (!slots.length) { app.absentT += dt; if (app.absentT > 1) app.lock = false; } else app.absentT = 0;
      for (const s of slots) { const P = tracker.pl[s].P; if (P[15].y < P[0].y || P[16].y < P[0].y) app.lock = false; }
    } else {
      app.presentT = slots.length ? app.presentT + dt : 0;
      if (app.presentT > 1.2) { app.presentT = 0; app.hover = { i: -1, t: 0 }; app.active = t; snd.pick(); go('select'); }
    }
  } else if (app.state === 'select') {
    if (pickUpdate(dt, t)) return;
    if (t - app.active > 10) { app.lock = true; app.absentT = 0; pickReset(); go('attract'); }
    if (!slots.length && !sim) { app.absentT += dt; if (app.absentT > 2) { pickReset(); go('attract'); } } else app.absentT = 0;
  } else if (app.state === 'count') {
    selFx.update(dt); selShards.update(dt); selBitsUpdate(dt);
    const left = 3 - (t - app.st);
    if (Math.ceil(left) !== Math.ceil(left + dt) && left > 0) snd.count();
    if (left <= 0) { snd.go(); go('play'); }
  } else if (app.state === 'play') {
    app.game.update(dt, t);
    if (app.game.done) finish();
    if (!slots.length) { app.absentT += dt; if (app.absentT > 6) go('attract'); } else app.absentT = 0;
  } else if (app.state === 'result') {
    if (t - app.st > RESULT_S) { if (slots.length) { app.active = t; app.hover = { i: -1, t: 0 }; go('select'); } else go('attract'); }
  }
}
function finish() {
  const r = app.game.result();
  const G = GAMES[app.gi];
  const best = loadBest();
  r.newRec = {};
  for (const s of Object.keys(r.record || {})) {
    const rec = r.record[s];
    const cur = best[G.id];
    const better = !cur || (G.lowerBetter ? rec.score < cur.score : rec.score > cur.score);
    if (better && rec.score > 0) {
      best[G.id] = { score: rec.score, text: rec.text, animal: ANIMALS[Math.floor(Math.random() * ANIMALS.length)] };
      r.newRec[s] = true;
    }
  }
  saveBest(best);
  app.result = r;
  usage.endRound('done', r);
  if (!music.has('result')) snd.win();
  go('result');
}

function draw(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  CAM.on = drawCam();
  if (app.state === 'boot') bg(g, 'flow');
  else if (app.state === 'attract' || app.state === 'select') drawSelect(t);
  else if (app.state === 'count') { app.game.draw(g, t); drawCount(t); }
  else if (app.state === 'play') {
    app.game.draw(g, t);
    const e = t - app.st, im = spr('w_go');
    if (e < 0.7 && im && GAMES[app.gi].id !== 'escape') { g.save(); g.globalAlpha = Math.min(1, (0.7 - e) * 5); put(g, im, 640, 360, 420 * (0.6 + 0.4 * backOut(e / 0.2)) * (1 + Math.max(0, e - 0.5) * 2)); g.restore(); }
  }
  else if (app.state === 'result') drawResult(t);
  if (app.zone) drawZone();
  if (app.help) drawHelp();
  g.restore();
}

function drawCam() {
  const v = cam && cam.video;
  if (!v || v.readyState < 2 || !v.videoWidth) return false;
  const sc = H / v.videoHeight, w = v.videoWidth * sc, x = (W - w) / 2;
  g.save(); g.translate(x + w, 0); g.scale(-1, 1);

  const b = ZONE.bright || 1;
  if (b !== 1) g.filter = `brightness(${b}) contrast(1.06) saturate(1.1)`;
  g.drawImage(v, 0, 0, w, H);
  g.filter = 'none';
  g.restore();
  return true;
}
function liveSkeletons(alpha = 0.22, w = 4) {
  for (const s of tracker.slots()) {
    const m = mapPlayer(tracker.pl[s], { x: 0, y: 0, w: W, h: H }, {});
    if (m) skeleton(g, m.P, PCOL[s], { w, alpha });
  }
}

function standCheck(s) {
  const pl = tracker.pl[s];
  if (!pl.present || !pl.P) return null;
  const P = pl.P, vis = i => P[i].v ?? 1;
  if (Math.min(vis(27), vis(28)) < 0.5 || Math.max(P[27].y, P[28].y) > CAM_H - 6) return ['뒤로 조금 · 발까지 보이게', C.amber];
  if (vis(0) < 0.5 || P[0].y < 10) return ['뒤로 조금 · 머리까지 보이게', C.amber];
  if (pl.torso < 60) return ['앞으로 조금 와 주세요', C.amber];
  return ['잘 서 있어요', C.lime];
}

function clip(s, size, maxW) {
  if (measure(g, s, size) <= maxW) return s;
  while (s.length > 1 && measure(g, s + '…', size) > maxW) s = s.slice(0, -1);
  return s + '…';
}
function titleBlock() {
  let x = 60;
  const y = 44;
  if (imgStore && imgStore.complete && imgStore.naturalWidth) {
    const w = 40 * imgStore.naturalWidth / imgStore.naturalHeight;
    g.drawImage(imgStore, x, y, w, 40); x += w + 12;
  }

  const name = STORE.name && STORE.name !== '노디온플레이' ? STORE.name : '';
  if (name) txt(g, clip(name, 24, 400 - (x - 60)), x, y + 21, { size: 24, base: 'middle' });
  const ly = name ? y + 50 : y;
  if (imgPlay.complete && imgPlay.naturalWidth) {
    const w = 20 * imgPlay.naturalWidth / imgPlay.naturalHeight;
    g.drawImage(imgPlay, 58, ly, w, 20);
    txt(g, 'v' + VERSION, 58 + w + 8, ly + 16, { size: 14, w: 700, num: true, color: C.muted });
  } else txt(g, 'NODION PLAY v' + VERSION, 60, ly + 16, { size: 14, w: 700, num: true, color: C.muted });
}

function wrap(s, size, maxW) {
  const lines = []; let cur = '';
  const fits = t => measure(g, t, size, 700) <= maxW;
  for (const word of s.split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (fits(next)) { cur = next; continue; }
    if (cur) lines.push(cur);
    cur = '';
    for (const ch of word) { if (!fits(cur + ch) && cur) { lines.push(cur); cur = ch; } else cur += ch; }
  }
  if (cur) lines.push(cur);
  return lines;
}

const DRAG = { GRAB_S: 0.3, STILL: 0.18, HSTEP: 0.95, OUT_S: 0.25, TOP: 0.6, BOTTOM: 1.3, SIDE: 2.4, START_S: 1.0, UP: 0.3 };
const NG = GAMES.length;
const wrapI = i => ((i % NG) + NG) % NG;
const dp = { ph: 'none', armT: 0, ax: 0, ay: 0, lx: 0, ly: 0, outT: 0, pos: 0, shown: 0, snap: null, lastR: 0, tx: null, ty: null, upT: 0, mouse: null, selT: -9 };

const selFx = new FX(), selShards = new Shards();

const SEL_KIND = { break: 'board', jumprace: 'fire', wall: 'brick', escape: 'gem', bubble: 'orb', keeper: 'ball' };
const SEL_COL = { break: ['#F5C16C', '#E39A3B', '#FFE3A8'], jumprace: ['#FF7A1A', '#FACC15', '#FFF3B0'], wall: ['#FF6B81', '#E11D74', '#FFFFFF'], escape: ['#F472B6', '#4ADE80', '#FFFFFF'], bubble: ['#F472B6', '#22D3EE', '#FACC15', '#FFFFFF'], keeper: ['#84CC16', '#FFFFFF', '#FACC15'] };
let selBits = [];
function selBurst(id) {
  const kind = SEL_KIND[id];
  selBits = [];
  if (!kind) return;
  for (let n = 0; n < 14; n++) {
    const a = Math.PI * 2 * n / 14 + Math.random() * 0.3, v = 430 + Math.random() * 260;
    selBits.push({ kind, x: 640 + Math.cos(a) * 170, y: CY + Math.sin(a) * 80, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - 190, r: a, vr: (Math.random() - 0.5) * 9, w: 36 + Math.random() * 26, t: 0 });
  }
}
function selBitsUpdate(dt) {
  if (!selBits.length) return;
  for (const b of selBits) { b.t += dt; b.vy += (b.kind === 'fire' ? -200 : 1100) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; }
  selBits = selBits.filter(b => b.t < 1);
}
function selBitsDraw() {
  for (const b of selBits) {
    g.save(); g.globalAlpha = Math.min(1, (1 - b.t) * 3); g.translate(b.x, b.y);
    if (b.kind === 'fire') {
      const r = b.w * 1.1 * (1 - b.t * 0.7), f = g.createRadialGradient(0, 0, 0, 0, 0, r);
      f.addColorStop(0, '#FFF7C2'); f.addColorStop(0.35, '#FFC21A'); f.addColorStop(0.7, 'rgba(255,90,20,.75)'); f.addColorStop(1, 'rgba(255,60,0,0)');
      g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2);
    } else if (b.kind === 'brick') {
      g.rotate(b.r); rr(g, -b.w / 2, -b.w * 0.28, b.w, b.w * 0.56, 6); g.fillStyle = '#FF5C7A'; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.stroke();
    } else if (b.kind === 'orb') {
      const r = b.w * 0.52;
      const og = g.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      og.addColorStop(0, '#FFFFFF'); og.addColorStop(0.5, '#F472B6'); og.addColorStop(1, '#22D3EE');
      g.fillStyle = og; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.5; g.stroke();
    } else if (b.kind === 'ball') {
      const r = b.w * 0.45; g.rotate(b.r);
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#1E293B'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#1E293B'; g.beginPath(); g.arc(0, 0, r * 0.34, 0, Math.PI * 2); g.fill();
    } else { g.rotate(b.r); put(g, spr(b.kind), 0, 0, b.kind === 'board' ? b.w * 1.5 : b.w); }
    g.restore();
  }
}
window.NP.pick = dp;
const pickIdx = () => wrapI(Math.round(dp.shown));
function pickReset() { dp.ph = 'none'; dp.snap = null; dp.tx = null; dp.upT = 0; dp.mouse = null; }
function pickHands() {
  const out = [];
  for (const s of tracker.slots()) {
    const P = tracker.pl[s].P, sw = dist(P[11], P[12]);
    if (sw < 20) continue;
    const cx = (P[11].x + P[12].x) / 2, shY = (P[11].y + P[12].y) / 2;
    for (const [wi, ei] of [[15, 13], [16, 14]]) {
      const w = P[wi], e = P[ei];
      if ((w.v ?? 1) < 0.5) continue;
      const z = w.y >= shY - DRAG.TOP * sw && w.y <= shY + DRAG.BOTTOM * sw && Math.abs(w.x - cx) <= DRAG.SIDE * sw && w.y <= e.y + 0.15 * sw;
      const up = w.y < P[0].y - DRAG.UP * sw;
      out.push({ x: w.x * W / CAM_W, y: w.y * H / CAM_H, z, up, sw: sw * W / CAM_W, slot: s });
    }
  }
  return out;
}
function pickRelease() { dp.ph = 'none'; dp.snap = Math.round(dp.pos); dp.tx = null; }
function pickUpdate(dt, t) {
  const hs = pickHands();
  let h = null;
  if (dp.ph !== 'none' && dp.tx != null) {
    let best = 1e9;
    for (const c of hs) { const d = Math.hypot(c.x - dp.tx, c.y - dp.ty); if (d < best && d < c.sw * 1.2) { best = d; h = c; } }
  } else h = hs.find(c => c.z) || null;
  const z = !!(h && h.z);
  if (h) { dp.tx = h.x; dp.ty = h.y; }
  if (dp.ph === 'none') {
    if (z) { dp.ph = 'arm'; dp.armT = t; dp.ax = h.x; dp.ay = h.y; }
  } else if (dp.ph === 'arm') {
    if (!z) { dp.ph = 'none'; dp.tx = null; }
    else if (Math.hypot(h.x - dp.ax, h.y - dp.ay) > DRAG.STILL * h.sw) { dp.armT = t; dp.ax = h.x; dp.ay = h.y; }
    else if (t - dp.armT >= DRAG.GRAB_S) { dp.ph = 'grab'; dp.lx = h.x; dp.ly = h.y; dp.outT = 0; dp.snap = null; snd.pick(); app.active = t; }
  } else if (dp.ph === 'grab') {
    if (!z) { if (!dp.outT) dp.outT = t; if (t - dp.outT > DRAG.OUT_S) pickRelease(); }
    else {
      dp.outT = 0; app.active = t;
      const dx = h.x - dp.lx, dy = h.y - dp.ly; dp.lx = h.x; dp.ly = h.y;
      if (Math.abs(dy) <= Math.abs(dx) * 1.2) dp.pos -= dx / (DRAG.HSTEP * h.sw);
    }
  }

  if (dp.ph !== 'grab' && dp.snap != null && !dp.mouse) {
    dp.pos += (dp.snap - dp.pos) * Math.min(1, dt * 11);
    if (Math.abs(dp.snap - dp.pos) < 0.003) {
      dp.pos = dp.snap = wrapI(dp.snap); dp.shown = dp.pos; dp.snap = null; snd.select();
      dp.selT = t;
      const sc = colOf(GAMES[pickIdx()]), sid = GAMES[pickIdx()].id;
      selBurst(sid);
      selFx.wave(640, CY, 300, sc, 0.55, 16); selFx.wave(640, CY, 220, '#FFFFFF', 0.45, 8); selFx.glow(640, CY, 260, sc, 0.4);
      selShards.burst(640, CY - 60, SEL_COL[sid] || [sc, sc, '#FFFFFF', C.lime], 30, 620, 1);
    }
  }
  selFx.update(dt); selShards.update(dt); selBitsUpdate(dt);
  const r = Math.round(dp.pos); if (r !== dp.lastR) { dp.lastR = r; snd.tick(); }
  dp.shown += (dp.pos - dp.shown) * Math.min(1, dt * 14);

  if (dp.ph === 'none' && dp.snap == null && hs.some(c => c.up)) {
    dp.upT += dt; app.active = t;
    if (dp.upT >= DRAG.START_S) { const i = pickIdx(); pickReset(); startGame(i); return true; }
  } else dp.upT = Math.max(0, dp.upT - dt * 2);
  return false;
}

const CW = 380, CH = 200;

const CARD_LINE = { break: '송판을 발로 차서 격파!', jumprace: '제자리 점프로 결승선까지!', wall: '구멍 모양대로 자세 잡기!', escape: '뛰고 숙이고 피해라!', bubble: '양손으로 버블을 팡팡!', keeper: '날아오는 슛을 막아내라!' };
function drawPosterCard(G, held, center) {
  const col = colOf(G), t = app.t, s = center ? 1 : 0;
  g.save(); g.shadowColor = center ? col : 'rgba(0,0,0,.5)'; g.shadowBlur = held ? 55 : center ? 34 : 14; rr(g, 0, 0, CW, CH, 22); g.fillStyle = col; g.fill(); g.restore();
  g.save(); rr(g, 0, 0, CW, CH, 22); g.clip();
  const bg2 = g.createLinearGradient(0, 0, CW, CH);
  if (G.id === 'bubble') { bg2.addColorStop(0, '#581C87'); bg2.addColorStop(0.55, '#9D174D'); bg2.addColorStop(1, '#1E1B4B'); }
  else { bg2.addColorStop(0, '#065F46'); bg2.addColorStop(0.55, '#15803D'); bg2.addColorStop(1, '#052E16'); }
  g.fillStyle = bg2; g.fillRect(0, 0, CW, CH);
  if (G.id === 'bubble') {
    for (const [bx, by, br, c1, c2] of [[245, 58, 30, '#CFFAFE', '#22D3EE'], [334, 134, 38, '#FBCFE8', '#F472B6'], [290, 96, 48, '#FEF08A', '#FACC15'], [216, 146, 22, '#ECFCCB', '#A3E635']]) {
      const yy = by + s * Math.sin(t * 3 + bx) * 7;
      const rg = g.createRadialGradient(bx - br * 0.3, yy - br * 0.3, 4, bx, yy, br);
      rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.45, c1); rg.addColorStop(1, c2);
      g.fillStyle = rg; g.beginPath(); g.arc(bx, yy, br, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.stroke();
    }
  } else {

    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(210 + k * 28, 30); g.lineTo(210 + k * 28, 175); g.stroke(); }
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(208, 178); g.lineTo(208, 32); g.lineTo(364, 32); g.lineTo(364, 178); g.stroke();
    const bx = 294 + s * Math.sin(t * 3.5) * 14, by = 98 + s * Math.cos(t * 3.5) * 10, br = 44;
    g.save(); g.translate(bx, by); g.rotate(s * t * 3);
    const rg = g.createRadialGradient(-12, -12, 4, 0, 0, br); rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(1, '#CBD5E1');
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, br, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0F172A'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#0F172A'; g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.beginPath(); g.arc(Math.cos(a) * 34, Math.sin(a) * 34, 10, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
  const sh = g.createLinearGradient(0, 115, 0, CH); sh.addColorStop(0, 'rgba(4,12,24,0)'); sh.addColorStop(1, 'rgba(4,12,24,.88)');
  g.fillStyle = sh; g.fillRect(0, 115, CW, CH - 115);
  if (center) {
    const x = ((t % 3.2) / 0.9) * (CW + 160) - 100;
    if (x < CW + 100) { g.save(); g.transform(1, 0, -0.35, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(x, 0, 46, CH); g.restore(); }
  }
  g.restore();
  rr(g, 2, 2, CW - 4, CH - 4, 20); g.strokeStyle = '#FFFFFF'; g.lineWidth = center ? 6 : 4; g.stroke();
  rr(g, -3, -3, CW + 6, CH + 6, 25); g.strokeStyle = held ? '#FFFFFF' : col; g.lineWidth = center ? 6 : 3; g.stroke();

  g.save(); g.lineJoin = 'round'; g.font = "900 44px 'Noto Sans KR',sans-serif";
  const words = G.name.split(' ');
  words.forEach((w, idx) => {
    const yy = 66 + idx * 48;
    g.strokeStyle = '#0B1440'; g.lineWidth = 12; g.strokeText(w, 22, yy);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.strokeText(w, 22, yy);
    const tg = g.createLinearGradient(0, yy - 34, 0, yy + 6);
    tg.addColorStop(0, '#FFF7C2'); tg.addColorStop(0.5, G.id === 'bubble' ? '#F472B6' : '#BEF264'); tg.addColorStop(1, col);
    g.fillStyle = tg; g.fillText(w, 22, yy);
  });
  g.font = "900 20px 'Noto Sans KR',sans-serif"; g.strokeStyle = 'rgba(4,12,24,.9)'; g.lineWidth = 6; g.strokeText(CARD_LINE[G.id], 22, 180); g.fillStyle = '#FFFFFF'; g.fillText(CARD_LINE[G.id], 22, 180);
  g.restore();
  if (!center) { rr(g, -5, -5, CW + 10, CH + 10, 26); g.fillStyle = 'rgba(4,12,24,.38)'; g.fill(); }
}
function cardHero(id, t, on) {
  const wave = on ? Math.sin(t * 2.7) : 0;
  if (id === 'bubble') {
    put(g, spr('orb_pink'), 265, 58 + wave * 9, 74);
    put(g, spr('orb_blue'), 329, 116 - wave * 9, 84);
    put(g, spr('orb_star'), 291, 95 + wave * 5, 100 + wave * 5);
    put(g, spr('orb_blue'), 342, 44 - wave * 8, 35);
    return;
  }
  if (id === 'keeper') {
    g.save(); g.translate(316, 80 + wave * 4); g.rotate(0.38 + wave * 0.12);
    put(g, spr('mitt_blue'), 0, 0, 108); g.restore();
    g.save(); g.translate(271, 104 - wave * 9); g.rotate(on ? t * 1.3 : 0);
    put(g, spr('foot_ball'), 0, 0, 96); g.restore();
    return;
  }
  const s = on ? 1 : 0;
  if (id === 'break') {
    const hit = on ? Math.max(0, 1 - (t % 1.6) / 0.35) : 0;
    g.save(); g.translate(296, 92); g.rotate(0.1 + Math.sin(hit * 22) * 0.07 * hit); put(g, spr('board'), 0, 0, 178 * (1 + hit * 0.1)); g.restore();
  } else if (id === 'jumprace') {
    put(g, spr('car2'), 252, 104 + s * Math.sin(t * 2.1) * 7, 72);
    put(g, spr('car'), 324, 92 + s * Math.sin(t * 2.1 + 2.4) * 9, 100);
  } else if (id === 'wall') {
    const k = on ? 0.9 + 0.1 * ((t % 1.8) / 1.8) : 1;
    put(g, spr('wall'), 302, 90, 160 * k);
  } else if (id === 'escape') {
    g.save(); g.translate(284, 152 - s * Math.abs(Math.sin(t * 7)) * 4); g.rotate(-0.1 + s * Math.sin(t * 7) * 0.02); put(g, spr('log'), 0, 0, 176); g.restore();
    const f = on ? ['bat0', 'bat1', 'bat2', 'bat1'][Math.floor(t * 14) % 4] : 'bat1';
    put(g, spr(f), 306, 58 - s * Math.cos(t * 22) * 4, 150);
  }
}
function drawCard(G, i, held, center) {
  if ((G.id === 'bubble' || G.id === 'keeper') && !(spr('card_' + G.id) && spr('title_' + G.id) &&
      (G.id === 'bubble' ? spr('orb_star') : spr('foot_ball')))) { drawPosterCard(G, held, center); return; }
  const art = spr('card_' + G.id), logo = spr('title_' + G.id);
  if (art && logo) {
    const col = colOf(G), t = app.t;
    g.save(); g.shadowColor = center ? col : 'rgba(0,0,0,.5)'; g.shadowBlur = held ? 55 : center ? 34 : 14; rr(g, 0, 0, CW, CH, 22); g.fillStyle = col; g.fill(); g.restore();
    g.save(); rr(g, 0, 0, CW, CH, 22); g.clip();
    const z = center ? 1.04 + 0.03 * Math.sin(t * 1.3) : 1.02;
    g.drawImage(art, CW / 2 - CW * z / 2, CH / 2 - CH * z / 2, CW * z, CH * z);
    const sh = g.createLinearGradient(0, 110, 0, CH); sh.addColorStop(0, 'rgba(4,12,24,0)'); sh.addColorStop(1, 'rgba(4,12,24,.88)');
    g.fillStyle = sh; g.fillRect(0, 110, CW, CH - 110);
    if (center) {
      const x = ((t % 3.2) / 0.9) * (CW + 160) - 100;
      if (x < CW + 100) { g.save(); g.transform(1, 0, -0.35, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x, 0, 46, CH); g.restore(); }
    }
    g.restore();
    rr(g, 2, 2, CW - 4, CH - 4, 20); g.strokeStyle = '#FFFFFF'; g.lineWidth = center ? 6 : 4; g.stroke();
    rr(g, -3, -3, CW + 6, CH + 6, 25); g.strokeStyle = held ? '#FFFFFF' : col; g.lineWidth = center ? 6 : 3; g.stroke();
    if (!center) { g.save(); rr(g, -5, -5, CW + 10, CH + 10, 26); g.clip(); cardHero(G.id, t, false); g.restore(); }
    else { g.save(); g.translate(292, 100); g.scale(1.24, 1.24); g.translate(-280, -108); cardHero(G.id, t, true); g.restore(); }
    const lw = Math.min(G.id === 'break' ? 176 : 214, 112 * logo.width / logo.height);
    put(g, logo, 14 + lw / 2, 78, lw * (center ? 1 + 0.02 * Math.sin(t * 4) : 1));
    g.save(); g.lineJoin = 'round'; g.font = "900 20px 'Noto Sans KR',sans-serif"; g.strokeStyle = 'rgba(4,12,24,.9)'; g.lineWidth = 6; g.strokeText(CARD_LINE[G.id], 22, 180); g.fillStyle = '#FFFFFF'; g.fillText(CARD_LINE[G.id], 22, 180); g.restore();
    if (!center) { rr(g, -5, -5, CW + 10, CH + 10, 26); g.fillStyle = 'rgba(4,12,24,.38)'; g.fill(); }
    return;
  }
  const r = { x: 0, y: 0, w: CW, h: CH }, col = colOf(G);
  g.save();
  g.shadowColor = col; g.shadowBlur = held ? 50 : center ? 30 : 0;
  rr(g, r.x, r.y, r.w, r.h, 20);
  g.fillStyle = center ? 'rgba(10,24,40,.88)' : (CAM.on ? 'rgba(10,24,40,.62)' : 'rgba(10,24,40,.86)'); g.fill();
  g.restore();
  g.save(); rr(g, r.x, r.y, r.w, r.h, 20); g.clip();
  const lg = g.createLinearGradient(0, 0, 230, 0);
  lg.addColorStop(0, col + (center ? '55' : '33')); lg.addColorStop(1, col + '00');
  g.fillStyle = lg; g.fillRect(0, 0, 230, r.h);
  g.fillStyle = col; g.fillRect(0, 0, 8, r.h);
  drawScene(g, G.id, 14, 6, col, 0.74);
  g.restore();
  rr(g, r.x, r.y, r.w, r.h, 20); g.strokeStyle = held ? '#FFFFFF' : center ? col : col + '88'; g.lineWidth = held ? 4 : center ? 3 : 1.5; g.stroke();
  const tx = 160;
  eb(g, G.en, tx, 50);
  txt(g, G.name, tx, 96, { size: 36, color: center ? '#FFFFFF' : C.ink });
  wrap(G.how, 17, r.w - tx - 18).forEach((ln, k) => txt(g, ln, tx, 132 + k * 23, { size: 17, w: 700, color: C.muted }));
  txt(g, '0' + (i + 1), r.w - 18, r.h - 16, { size: 14, w: 800, num: true, color: col, align: 'right' });
}
const CY = 380, CS = 1.0;
const cardPos = d => { const ad = Math.abs(d); return { x: 640 + Math.sign(d) * (Math.min(1, ad) * 400 + Math.max(0, ad - 1) * 220), s: CS - 0.24 * Math.min(1, ad) - 0.15 * Math.max(0, Math.min(1, ad - 1)), a: Math.max(0, 1 - 0.25 * ad - 0.75 * Math.max(0, ad - 1)) }; };
function drawSelect(t) {
  const idle = app.state === 'attract';
  bg(g, 'flow');
  if (!CAM.on) liveSkeletons(0.12);

  const partial = !tracker.slots().length && tracker.raw && tracker.raw.length && app.t - tracker.rawT < 0.5;
  if (partial) for (const L of tracker.raw) skeleton(g, L, C.muted, { w: 4, alpha: 0.7, head: false });
  titleBlock();
  const slots = tracker.slots();
  if (idle) {
    eb(g, 'STEP ON THE PAD', 1220, 60, 'right');
    txt(g, '화면 앞에 서 보세요', 1220, 108, { size: 44, align: 'right' });
    if (!slots.length) txt(g, '혼자 서면 1인 게임 · 둘이 서면 자동으로 대결', 1220, 148, { size: 20, w: 700, color: C.muted, align: 'right' });
    if (!slots.length) drawBest();
  } else {
    eb(g, 'SELECT GAME', 1220, 60, 'right');
    txt(g, guideStep(slots) === 2 ? '이 게임이면 한 손을 머리 위로 번쩍!' : '손을 앞으로 내밀고 옆으로 밀어 골라요', 1220, 102, { size: 32, align: 'right' });
  }
  let bx = 1220;
  const badge = (s, col, filled) => {
    const w = measure(g, s, 18, 700) + (filled ? 32 : 46);
    bx -= w;
    rr(g, bx, 120, w, 36, 999);
    g.fillStyle = filled ? 'rgba(94,234,212,.12)' : 'rgba(12,33,54,.82)'; g.fill();
    g.strokeStyle = filled ? C.lit : C.line; g.lineWidth = 1.5; g.stroke();
    if (!filled) { g.beginPath(); g.arc(bx + 18, 138, 5, 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
    txt(g, s, bx + (filled ? w / 2 : 30), 139, { size: 18, w: 700, color: filled ? C.lit : C.ink, align: filled ? 'center' : 'left', base: 'middle' });
    bx -= 8;
  };
  if (slots.length) badge(slots.length >= 2 ? '2인 대결' : '1인 게임', null, true);
  for (const s of [...slots].reverse()) badge(PSHORT[s] + ' 인식', PCOL[s], false);

  const c = pickIdx(), held = dp.ph === 'grab' || !!(dp.mouse && dp.mouse.moved);
  const list = GAMES.map((G, i) => { let d = ((i - dp.shown) % NG + NG) % NG; if (d >= NG / 2) d -= NG; return { G, i, d }; })
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  for (const { G, i, d } of list) {
    const p = cardPos(d);
    if (p.a <= 0.01) continue;
    g.save(); g.globalAlpha = p.a;
    const sp = app.t - dp.selT, pulse = i === c && sp < 0.4 ? 1 + 0.14 * Math.sin(Math.PI * sp / 0.4) : 1;
    g.translate(p.x, CY); g.scale(p.s * (held && i === c ? 1.04 : 1) * pulse, p.s * pulse); g.translate(-CW / 2, -CH / 2);
    drawCard(G, i, held && i === c, i === c && Math.abs(d) < 0.5);
    g.restore();
  }
  selFx.drawGlow(g); selFx.drawWaves(g); selShards.draw(g); selBitsDraw();
  const since = app.t - dp.selT;
  if (since < 1.6 && dp.ph !== 'grab' && !(dp.upT > 0)) {
    const p = cardPos(0), a = since < 1.2 ? 1 : 1 - (since - 1.2) / 0.4;
    const k = since < 0.2 ? 1 + 0.5 * Math.sin(Math.PI * since / 0.2) : 1;
    g.save(); g.globalAlpha = a;
    const lab = '✓ ' + GAMES[pickIdx()].name + ' 선택!', sz = Math.round(30 * k), w = measure(g, lab, sz) + 44;
    const ly = CY - CH / 2 * p.s - sz - 40;
    rr(g, 640 - w / 2, ly, w, sz + 26, 999); g.fillStyle = colOf(GAMES[pickIdx()]); g.fill();
    txt(g, lab, 640, ly + (sz + 26) / 2 + 1, { size: sz, color: '#05202a', align: 'center', base: 'middle' });
    g.restore();
  }

  if (dp.upT > 0) {

    const k = Math.min(1, dp.upT / DRAG.START_S), bw = CW + 34, bh = CH + 34, len = 2 * (bw + bh) - 8 * 34 + 2 * Math.PI * 34;
    g.save(); g.lineCap = 'round';
    rr(g, 640 - bw / 2, CY - bh / 2, bw, bh, 34); g.strokeStyle = 'rgba(5,13,24,.85)'; g.lineWidth = 22; g.stroke();
    g.setLineDash([len * k, len]); g.strokeStyle = '#FACC15'; g.lineWidth = 14; g.shadowColor = '#FACC15'; g.shadowBlur = 24; g.stroke();
    g.restore();
    const lab = '손 들고 있으면 시작!', sz = Math.round(32 + 6 * k), lw = measure(g, lab, sz) + 52, ly = CY + CH / 2 + 24;
    rr(g, 640 - lw / 2, ly, lw, 56, 28); g.fillStyle = '#FACC15'; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.stroke();
    txt(g, lab, 640, ly + 30, { size: sz, color: '#2B1500', align: 'center', base: 'middle' });
    for (const hnd of pickHands()) if (hnd.up) {
      g.beginPath(); g.arc(hnd.x, hnd.y, 46, 0, Math.PI * 2); g.strokeStyle = 'rgba(5,13,24,.7)'; g.lineWidth = 18; g.stroke();
      ring(g, hnd.x, hnd.y, 46, k, '#FACC15', 11);
    }
  }
  if (CAM.on) liveSkeletons(0.6, 4);

  const hs = pickHands();
  for (const hnd of hs) {
    if (dp.ph !== 'none' && dp.tx != null && Math.hypot(hnd.x - dp.tx, hnd.y - dp.ty) < 1) continue;
    g.save(); g.globalAlpha = hnd.z || hnd.up ? 0.9 : 0.35;
    g.beginPath(); g.arc(hnd.x, hnd.y, 9, 0, Math.PI * 2); g.fillStyle = PCOL[hnd.slot]; g.fill();
    g.restore();
  }
  if (dp.tx != null && dp.ph !== 'none') {
    const x = dp.tx, y = dp.ty, r = 28;
    g.save(); g.translate(x, y); g.shadowColor = '#00e1ff'; g.shadowBlur = 12; g.lineCap = 'round';
    if (dp.ph === 'arm') {
      const p = Math.min(1, (t - dp.armT) / DRAG.GRAB_S);
      g.strokeStyle = 'rgba(111,242,255,.25)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#7ff5ff'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); g.stroke();
      const k = r * (1.9 - 0.7 * p); g.lineWidth = 2.5; g.strokeStyle = 'rgba(111,242,255,.85)';
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.moveTo(k, -7); g.lineTo(k, 0); g.lineTo(k - 7, 0); g.stroke(); g.restore(); }
    } else {
      g.fillStyle = 'rgba(120,245,255,.18)'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#e9fdff'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      g.save(); g.rotate(t * 2.5); g.strokeStyle = 'rgba(111,242,255,.7)'; g.lineWidth = 2; g.setLineDash([5, 7]); g.beginPath(); g.arc(0, 0, r * 1.45, 0, Math.PI * 2); g.stroke(); g.restore();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
      const a = (t * 4.5) % 1; g.fillStyle = `rgba(191,248,255,${1 - a})`;
      for (const s of [-1, 1]) { const axx = s * (r * 1.8 + a * 12); g.beginPath(); g.moveTo(axx + s * 10, 0); g.lineTo(axx, -9); g.lineTo(axx, 9); g.closePath(); g.fill(); }
      txt(g, 'GRAB', 0, -r * 1.75, { size: 14, w: 800, num: true, color: '#bff8ff', align: 'center' });
    }
    g.restore();
  }

  let warn = partial ? '뒤로 2~3걸음 · 발끝까지 보이게' : null;
  for (const s of slots) { const ck = standCheck(s); if (ck && ck[1] === C.amber) { warn = ck[0]; break; } }
  drawGuide(t, guideStep(slots), idle && !slots.length ? 392 : 225);
  const msg = warn || (dp.ph === 'grab' ? '잡았어요! 옆으로 밀고 · 손을 내리면 선택' : null);
  if (msg && !(dp.upT > 0)) {
    const mc = warn ? C.amber : C.lit, mw = measure(g, msg, 24) + 44;
    rr(g, 640 - mw / 2, 506, mw, 48, 999); g.fillStyle = 'rgba(5,13,24,.9)'; g.fill(); g.strokeStyle = mc; g.lineWidth = 3; g.stroke();
    txt(g, msg, 640, 531, { size: 24, align: 'center', base: 'middle', color: mc });
  }
  if (!idle) {
    const left = Math.max(0, 10 - (app.t - app.active));
    txt(g, Math.ceil(left) + '초 동안 안 고르면 카드가 다시 혼자 돌아요', 60, 112, { size: 15, w: 700, color: C.muted });
  }
  if (!CAM.on && !sim) txt(g, '카메라 화면을 기다리는 중…', 640, 300, { size: 22, w: 700, color: C.muted, align: 'center' });
}

const STEPS = [['발판 위에', '서기'], ['손 내밀고', '옆으로 밀기'], ['한 손 번쩍!', '게임 시작']];
const guideStep = slots => !slots.length ? 0 : app.state === 'select' && dp.ph !== 'grab' && (dp.upT > 0 || dp.selT > app.st) ? 2 : 1;
function drawGuide(t, now, x0) {
  const w = 264, h = 132, y = 568;
  STEPS.forEach((tx, i) => {
    const x = x0 + i * (w + 19), on = i === now, done = i < now;
    g.save();
    if (on) { g.shadowColor = '#FACC15'; g.shadowBlur = 16 + 10 * Math.sin(t * 5); }
    rr(g, x, y, w, h, 24); g.fillStyle = on ? '#12355C' : 'rgba(8,24,42,.9)'; g.fill(); g.shadowBlur = 0;
    g.strokeStyle = on ? '#FACC15' : done ? '#4ADE80' : 'rgba(255,255,255,.35)'; g.lineWidth = on ? 6 : 3; g.stroke();
    g.globalAlpha = on ? 1 : 0.62;
    stepMan(i, x + 62, y + 14, on ? t : 0.9);
    tx.forEach((ln, k) => txt(g, ln, x + 122, y + 66 + k * 33, { size: 25, w: 900, color: on && k ? '#FDE047' : '#FFFFFF' }));
    g.globalAlpha = 1;
    g.beginPath(); g.arc(x + 136, y + 24, 14, 0, Math.PI * 2); g.fillStyle = on ? '#FACC15' : done ? '#4ADE80' : '#8CA3B8'; g.fill();
    txt(g, done ? '✓' : String(i + 1), x + 136, y + 25, { size: 18, w: 900, num: !done, color: '#05202A', align: 'center', base: 'middle' });
    if (i < 2) { const ax = x + w + 9.5; g.beginPath(); g.moveTo(ax - 6, y + h / 2 - 11); g.lineTo(ax + 7, y + h / 2); g.lineTo(ax - 6, y + h / 2 + 11); g.closePath(); g.fillStyle = done ? '#4ADE80' : '#FFFFFF'; g.fill(); }
    g.restore();
  });
}

function stepMan(i, cx, y, t) {
  const p = (t % 2.4) / 2.4, ease = v => v * v * (3 - 2 * v);
  const line = (pts, col, lw) => { g.beginPath(); pts.forEach((q, n) => n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
  g.save(); g.lineCap = g.lineJoin = 'round';
  let mx = cx, lift = 0;
  if (i === 0) {
    const k = ease(Math.min(1, p / 0.5)); mx = cx - 26 * (1 - k); lift = p < 0.5 ? Math.abs(Math.sin(p * 4 * Math.PI)) * 5 : 0;
    const lit = p > 0.5;
    g.beginPath(); g.ellipse(cx, y + 100, 40, 9, 0, 0, Math.PI * 2); g.fillStyle = lit ? '#22D3EE' : '#1F5F7A'; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.5; g.stroke();
  }
  const hy = y + 22 - lift, sh = hy + 24, hip = hy + 48, ft = y + 99 - lift;
  let L = [[mx - 11, sh], [mx - 19, sh + 14], [mx - 17, sh + 28]], Rr = [[mx + 11, sh], [mx + 19, sh + 14], [mx + 17, sh + 28]];
  let hand = null;
  if (i === 1) {
    const sw = Math.sin(p * Math.PI * 2) * 24; hand = [cx + sw, sh + 12];
    Rr = [[mx + 11, sh], [cx + 18 + sw * 0.35, sh + 19], hand];
  } else if (i === 2) {
    const k = ease(Math.min(1, p / 0.25)); hand = [mx + 17 + 11 * k, sh + 28 - 58 * k];
    Rr = [[mx + 11, sh], [mx + 19 + 6 * k, sh + 14 - 24 * k], hand];
  }
  for (const [col, lw] of [['#05101C', 15], ['#FFFFFF', 9]]) {
    line([[mx - 6, hip], [mx - 10, ft]], col, lw); line([[mx + 6, hip], [mx + 10, ft]], col, lw);
    line([[mx, sh + 4], [mx, hip - 4]], col, lw + 13); line(L, col, lw - 1);
    if (i !== 1) line(Rr, col, lw - 1);
    g.beginPath(); g.arc(mx, hy, 13 + (lw > 10 ? 3 : 0), 0, Math.PI * 2); g.fillStyle = col; g.fill();
  }
  if (i === 1) {
    rr(g, hand[0] - 21, hand[1] - 15, 42, 29, 6); g.fillStyle = '#F97316'; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.stroke();
    line(Rr, '#05101C', 14); line(Rr, '#FDE047', 8);
    for (const sd of [-1, 1]) { const ax = cx + sd * 50; line([[ax - sd * 5, hand[1] - 8], [ax + sd * 3, hand[1]], [ax - sd * 5, hand[1] + 8]], '#22D3EE', 4); }
  }
  if (i === 2) {
    line(Rr, '#FDE047', 8);
    const k = Math.max(0, Math.min(1, (p - 0.25) / 0.55));
    if (k > 0) { g.beginPath(); g.arc(hand[0], hand[1], 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.strokeStyle = '#FACC15'; g.lineWidth = 5; g.stroke(); }
  }
  g.restore();
}

function drawBest() {
  const rh = GAMES.length > 4 ? 31 : 38;
  const x = 60, w = 300, h = 82 + GAMES.length * rh, y = Math.min(466, 700 - h);
  glass(g, x, y, w, h, 16, 'rgba(10,24,40,.72)');
  eb(g, "TODAY'S BEST", x + 22, y + 30);
  txt(g, '오늘의 최고 기록', x + 22, y + 56, { size: 20 });
  const best = loadBest();
  GAMES.forEach((G, i) => {
    const yy = y + 90 + i * rh, b = best[G.id], col = colOf(G);
    g.beginPath(); g.arc(x + 36, yy, 11, 0, Math.PI * 2); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    txt(g, b ? b.animal[0] : '·', x + 36, yy + 1, { size: 13, color: b ? col : C.muted, align: 'center', base: 'middle' });
    txt(g, G.name, x + 56, yy + 1, { size: 16, w: 700, base: 'middle' });
    txt(g, b ? b.text : '—', x + w - 22, yy + 1, { size: 18, w: 800, num: true, align: 'right', base: 'middle', color: b ? C.ink : C.muted });
  });
}
function drawCount(t) {
  const left = 3 - (t - app.st);
  g.fillStyle = 'rgba(5,13,24,.3)'; g.fillRect(0, 0, W, H);
  const G = GAMES[app.gi];
  const logo = spr('title_' + G.id);
  if (logo) put(g, logo, 640, 200, Math.min(440, 205 * logo.width / logo.height) * (1 + 0.03 * Math.sin(t * 5)));
  else {
    eb(g, G.en, 640, 222, 'center');
    txt(g, G.name, 640, 284, { size: 52, align: 'center' });
  }
  const n = Math.max(1, Math.ceil(left));
  selFx.drawGlow(g); selFx.drawWaves(g); selShards.draw(g); selBitsDraw();
  const f = 1 - (left % 1 || 1);
  if (!num(g, String(n), 640, 424, 250 * (f < 0.16 ? 1.7 - 0.7 * backOut(f / 0.16) : 1 - (f - 0.16) * 0.16))) txt(g, n, 640, 424, { size: 120, w: 800, num: true, align: 'center', base: 'middle' });
  const hw = measure(g, G.hint, 20, 700) + 48;
  rr(g, 640 - hw / 2, 548, hw, 44, 22); g.fillStyle = 'rgba(5,13,24,.82)'; g.fill();
  txt(g, G.hint, 640, 577, { size: 20, w: 700, color: C.ink, align: 'center' });
}

const CONF = Array.from({ length: 70 }, (_, i) => ({ x: (i * 197) % 1280, v: 150 + (i * 53) % 190, p: (i * 91) % 760, w: 10 + i % 9, c: ['#FACC15', '#F472B6', '#38BDF8', '#A3E635', '#FB923C', '#FFFFFF'][i % 6], s: 2 + i % 5 }));
const backOut = k => { k = Math.max(0, Math.min(1, k)) - 1; return Math.max(0, k * k * (2.7 * k + 1.7) + 1); };
let _grey = null;
function greyStar(st) {
  if (!_grey) { _grey = document.createElement('canvas'); _grey.width = st.width; _grey.height = st.height; const c = _grey.getContext('2d'); c.drawImage(st, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#7F93AA'; c.fillRect(0, 0, st.width, st.height); }
  return _grey;
}
function drawResult(t) {
  bg(g, 'flow');
  const r = app.result, G = GAMES[app.gi], e = t - app.st, col = colOf(G);

  g.save(); g.translate(640, 330); g.rotate(t * 0.12); g.globalAlpha = 0.2; g.fillStyle = col;
  for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -110); g.lineTo(900, 110); g.closePath(); g.fill(); }
  g.restore();

  g.save();
  for (const p of CONF) { const y = (p.p + p.v * e) % 780 - 40; g.save(); g.translate(p.x + Math.sin(t * p.s + p.p) * 18, y); g.rotate(t * p.s); g.scale(1, Math.cos(t * p.s * 1.7)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * 0.66); g.restore(); }
  g.restore();
  titleBlock();
  const keys = Object.keys(r.cards), two = keys.length > 1;
  const hk = backOut(e / 0.35), ty = 98;
  const won = two && r.winner;
  const word = won ? 'w_win' : r.title === '무승부' ? 'w_draw' : r.title === '완주!' ? 'w_goal' : /끝!$/.test(r.title || '') ? 'w_end' : null;
  if (word && spr(word)) {
    const im = spr(word), h = 124 * hk, w = h * im.width / im.height;
    if (won) {
      const ph = 92 * hk, pw = ph * 1.5;
      rr(g, 640 - (w + pw + 16) / 2, ty - ph / 2, pw, ph, ph / 2); g.fillStyle = PCOL[r.winner]; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.stroke();
      txt(g, PSHORT[r.winner], 640 - (w + pw + 16) / 2 + pw / 2, ty + 3, { size: Math.max(1, Math.round(56 * hk)), w: 900, num: true, align: 'center', base: 'middle' });
      put(g, im, 640 + (pw + 16) / 2, ty, w);
    } else put(g, im, 640, ty, w);
  } else {
    const s = r.title || '끝!';
    g.save(); g.translate(640, ty); g.scale(hk, hk); g.font = "900 60px 'Noto Sans KR',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 24; g.strokeText(s, 0, 0); g.strokeStyle = '#0B1440'; g.lineWidth = 14; g.strokeText(s, 0, 0);
    const y2 = g.createLinearGradient(0, -30, 0, 30); y2.addColorStop(0, '#FFE81A'); y2.addColorStop(1, '#FF7A00'); g.fillStyle = y2; g.fillText(s, 0, 0); g.restore();
  }
  const cw = 440, ch = 392, gap = 56, x0 = 640 - (keys.length * cw + (keys.length - 1) * gap) / 2;
  keys.forEach((s, i) => {
    const c = r.cards[s], x = x0 + i * (cw + gap), y = 182, win = !two || r.winner === s, pc = two ? PCOL[s] : col;
    g.save(); g.shadowColor = win ? pc : 'rgba(0,0,0,.5)'; g.shadowBlur = win ? 36 : 14; rr(g, x, y, cw, ch, 30); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
    rr(g, x + 7, y + 7, cw - 14, ch - 14, 24); g.fillStyle = pc; g.fill();
    const lg = g.createLinearGradient(0, y, 0, y + ch); lg.addColorStop(0, '#173A5E'); lg.addColorStop(1, '#0A1B30');
    rr(g, x + 15, y + 15, cw - 30, ch - 30, 18); g.fillStyle = lg; g.fill();
    rr(g, x + 30, y - 18, 150, 42, 21); g.fillStyle = pc; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.stroke();
    txt(g, PNAME[s], x + 105, y + 4, { size: 19, w: 900, num: true, align: 'center', base: 'middle', color: '#05202A' });

    for (let k = 0; k < 3; k++) {
      const sx = x + cw / 2 + (k - 1) * 104, sy = y + 82 - (k === 1 ? 12 : 0), sz = k === 1 ? 104 : 88, st = spr('star');
      if (!st) continue;
      g.save(); g.globalAlpha = 0.3; put(g, greyStar(st), sx, sy, sz); g.restore();
      const q = (e - 0.6 - k * 0.3) / 0.28;
      if (k < c.stars && q > 0) { g.save(); g.translate(sx, sy); const z = q < 1 ? 2.2 - 1.2 * backOut(q) : 1 + 0.03 * Math.sin(t * 5 + k); g.scale(z, z); g.rotate((1 - Math.min(1, q)) * 0.7); g.globalAlpha = Math.min(1, q * 2); put(g, st, 0, 0, sz); g.restore(); }
    }

    const v = parseFloat(c.big), dec = (String(c.big).split('.')[1] || '').length, shown = isNum(String(c.big)) && isFinite(v) ? (v * Math.min(1, e / 0.8)).toFixed(dec) : null;
    const nh = 112, uw = measure(g, c.unit, 26, 900), nw = shown ? numW(String(c.big), nh) : 0, bx = x + cw / 2 - (nw + 10 + uw) / 2;
    if (shown && num(g, shown, bx, y + 198, nh, 'left')) txt(g, c.unit, bx + nw + 10, y + 232, { size: 26, w: 900 });
    else txt(g, c.big + ' ' + c.unit, x + cw / 2, y + 220, { size: 60, w: 900, align: 'center' });
    c.rows.forEach(([lab, val], k) => {
      const n3 = c.rows.length > 2, rh = n3 ? 32 : 43, ry = y + (n3 ? 262 : 268) + k * (rh + (n3 ? 5 : 7));
      rr(g, x + 32, ry, cw - 64, rh, rh / 3); g.fillStyle = 'rgba(255,255,255,.1)'; g.fill();
      txt(g, lab, x + 50, ry + rh / 2 + 1, { size: n3 ? 18 : 20, w: 900, color: '#CFE3F5', base: 'middle' });
      txt(g, val, x + cw - 50, ry + rh / 2 + 1, { size: n3 ? 21 : 25, w: 900, num: true, align: 'right', base: 'middle', color: '#FDE68A' });
    });
    if (two && r.winner === s) put(g, spr('trophy'), x + (i ? cw + 62 : -62), y + ch - 80 + Math.sin(t * 4) * 4, 150 * backOut((e - 0.3) / 0.35));
    if (r.newRec && r.newRec[s] && spr('w_new')) { g.save(); g.translate(x + cw - 50, y + 4); g.rotate(0.12 + Math.sin(t * 6) * 0.03); put(g, spr('w_new'), 0, 0, 178 * backOut((e - 1) / 0.35)); g.restore(); }
  });
  if (!two && r.cards[keys[0]].stars === 3) for (const d of [-1, 1]) put(g, spr('trophy'), 640 + d * 360, 420 + Math.sin(t * 4 + d) * 8, 190 * backOut((e - 1.3) / 0.4));
  const left = Math.max(0, RESULT_S - e), msg = Math.ceil(left) + '초 뒤 게임 고르기로', mw = measure(g, msg, 20, 700) + 90;
  rr(g, 640 - mw / 2, 624, mw, 50, 25); g.fillStyle = 'rgba(5,13,24,.82)'; g.fill();
  ring(g, 640 - mw / 2 + 28, 649, 14, left / RESULT_S, C.lit, 5);
  txt(g, msg, 640 - mw / 2 + 56, 650, { size: 20, w: 700, base: 'middle' });
}
function drawHelp() {
  glass(g, 130, 110, 1020, 500, 18, 'rgba(5,13,24,.95)');
  eb(g, 'KEYBOARD TEST', 170, 160);
  txt(g, '키보드 시험 모드 · 카메라 없이 흐름 확인', 170, 200, { size: 28 });
  const rows = [
    ['P1', 'A·D 옆으로 · W 점프 · S 숙이기 · Q 발차기 · E 주먹'],
    ['', 'R 필살기(누르고 있기) · F 달리기 켜기/끄기 · G 무릎 높이 · Z 벽 자세 맞추기'],
    ['P2', 'J·L 옆으로 · I 점프 · K 숙이기 · U 발차기 · O 주먹'],
    ['', 'P 필살기 · ; 달리기 · H 무릎 높이 · M 벽 자세 맞추기'],
    ['사람', '` 키: P1 들어오기/나가기 · Tab: P2 들어오기/나가기 · B: 뒤쪽 구경꾼'],
    ['화면', '숫자 게임 바로 시작 · Enter 다음 · Esc 대기 · C 구역 점검(밝기 - = · 음악 , .) · 두 번 클릭 전체 화면'],
    ['', 'F1 이 안내 닫기']
  ];
  rows.forEach(([a, b], i) => {
    txt(g, a, 170, 256 + i * 48, { size: 18, w: 800, num: true, color: a === 'P1' ? C.blue : a === 'P2' ? C.red : C.lit });
    txt(g, b, 250, 256 + i * 48, { size: 18, w: 700 });
  });
}

function zoneKey(e) {
  const k = e.key;
  if (k === 'ArrowUp') ZONE.footLine = Math.max(0, ZONE.footLine - 10);
  else if (k === 'ArrowDown') ZONE.footLine = Math.min(CAM_H, ZONE.footLine + 10);
  else if (k === '[') ZONE.minTorso = Math.max(20, ZONE.minTorso - 5);
  else if (k === ']') ZONE.minTorso = Math.min(200, ZONE.minTorso + 5);
  else if (k === '-') ZONE.bright = Math.max(0.8, Math.round((ZONE.bright - 0.1) * 10) / 10);
  else if (k === '=' || k === '+') ZONE.bright = Math.min(2.2, Math.round((ZONE.bright + 0.1) * 10) / 10);
  else if (k === ',' || k === '.') { music.setVolume(music.volume() + (k === '.' ? 0.1 : -0.1)); return true; }
  else if (k === '0') { resetZone(); return true; }
  else return false;
  saveZone(); return true;
}
function drawZone() {
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H);
  if (ZONE.footLine) {
    g.setLineDash([10, 8]); g.strokeStyle = C.amber; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, ZONE.footLine); g.lineTo(W, ZONE.footLine); g.stroke(); g.setLineDash([]);
    txt(g, '발 기준선 · 이 선 아래에 발이 있어야 플레이어', 20, ZONE.footLine - 10, { size: 16, w: 800, color: C.amber });
  }
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, ZONE.xMargin, H); g.fillRect(W - ZONE.xMargin, 0, ZONE.xMargin, H);
  let nOk = 0, nNo = 0;
  for (const o of tracker.seen || []) {
    const col = o.ok ? (o.slot ? PCOL[o.slot] : C.lime) : 'rgba(170,180,195,.9)';
    skeleton(g, o.L, col, { w: o.ok ? 5 : 3, alpha: 0.95, head: false });
    const hy = Math.min(...[0, 11, 12].map(i => o.L[i].y)) - 18;
    const label = (o.ok ? (o.slot ? PSHORT[o.slot] + ' 플레이어' : '플레이어') : '제외 · ' + o.why) + ' · 몸통 ' + Math.round(o.torso);
    const w = measure(g, label, 15, 800) + 20;
    tag(g, label, o.hx - w / 2, Math.max(8, hy - 24), o.ok ? C.lime : C.muted, { size: 15 });
    o.ok ? nOk++ : nNo++;
  }
  glass(g, 20, 20, 660, 182, 14, 'rgba(5,13,24,.92)');
  eb(g, 'ZONE CHECK', 40, 52);
  txt(g, `플레이어 ${nOk}명 · 제외 ${nNo}명` + (tracker.locked ? ` · 판 진행 중(${tracker.locked.length}인 고정)` : ''), 40, 86, { size: 22 });
  txt(g, `발 기준선 ${ZONE.footLine || '끔'} (↑↓) · 최소 몸통 ${ZONE.minTorso} ([ ]) · 밝기 ${ZONE.bright.toFixed(1)} (- =) · 0 처음값`, 40, 118, { size: 16, w: 700, color: C.muted });
  txt(g, `음악 ${music.volume() ? Math.round(music.volume() * 100) + '%' : '끔'} (, .) · C 키로 닫기 · 값은 이 PC 에 저장됩니다`, 40, 146, { size: 15, w: 700, color: C.muted });
  const fps = 1000 / perf.frame;
  txt(g, `속도 1초 ${fps.toFixed(0)}장면 · 몸 인식 ${perf.ai.toFixed(0)}ms` + (fps < 12 ? ' · 느림' : ''), 40, 180, { size: 20, w: 800, color: fps < 12 ? C.miss : C.lime });
}

addEventListener('keydown', e => {
  unlock();
  if (e.key === 'F1') { e.preventDefault(); app.help = !app.help; return; }
  if (e.key === 'c' || e.key === 'C') { app.zone = !app.zone; return; }
  if (app.zone && zoneKey(e)) { e.preventDefault(); return; }
  if (sim && sim.key(e, true, app.t)) { e.preventDefault(); return; }
  if (e.key === 'Escape') { app.lock = false; go('attract'); return; }
  if (e.key === 'Enter') {
    if (app.state === 'attract') { app.active = app.t; go('select'); }
    else if (app.state === 'select') { const i = pickIdx(); pickReset(); startGame(i); }
    else if (app.state === 'result') { app.active = app.t; go('select'); }
    else if (app.state === 'play') { app.game.done = true; }
    return;
  }
  if (app.state === 'select' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { dp.snap = Math.round(dp.snap ?? dp.pos) + (e.key === 'ArrowRight' ? 1 : -1); app.active = app.t; return; }
  if (/^[1-9]$/.test(e.key) && +e.key <= GAMES.length && (app.state === 'select' || app.state === 'attract' || app.state === 'result')) startGame(+e.key - 1);
});
addEventListener('keyup', e => { if (sim) sim.key(e, false, app.t); });
const toLogical = e => ({ x: (e.clientX - view.cx) / view.css, y: (e.clientY - view.cy) / view.css });
cv.addEventListener('pointermove', e => {
  if (app.state !== 'select' || !dp.mouse) return;
  const p = toLogical(e), dx = p.x - dp.mouse.lx; dp.mouse.lx = p.x;
  if (Math.abs(p.x - dp.mouse.x0) > 8) dp.mouse.moved = true;
  if (dp.mouse.moved) { dp.pos -= dx / 250; app.active = app.t; }
});
const mouseUp = e => {
  if (app.state !== 'select' || !dp.mouse) return;
  const m = dp.mouse; dp.mouse = null;
  if (m.moved) { dp.snap = Math.round(dp.pos); return; }
  const p = toLogical(e), cp = cardPos(0), half = CW / 2 * cp.s;
  if (Math.abs(p.x - cp.x) < half && Math.abs(p.y - CY) < CH / 2 * cp.s) { const i = pickIdx(); pickReset(); startGame(i); }
  else if (Math.abs(p.y - CY) < CH / 2 * cp.s) { dp.snap = Math.round(dp.pos) + (p.x > cp.x ? 1 : -1); app.active = app.t; }
};
cv.addEventListener('pointerup', mouseUp);
cv.addEventListener('pointerleave', () => { if (dp.mouse) { dp.mouse = null; dp.snap = Math.round(dp.pos); } });
cv.addEventListener('pointerdown', e => {
  unlock();
  const p = toLogical(e);
  if (app.state === 'select') { dp.mouse = { x0: p.x, lx: p.x, moved: false }; dp.snap = null; }
  else if (app.state === 'attract') { app.active = app.t; go('select'); }
});

const fsBtn = document.getElementById('fsBtn');
const isFull = () => !!document.fullscreenElement;
function enterFull() { if (!isFull()) document.documentElement.requestFullscreen?.().catch(() => {}); }
let fsAuto = true;
function autoFull() { if (fsAuto) { fsAuto = false; enterFull(); } }
addEventListener('pointerdown', () => { unlock(); autoFull(); }, true);
addEventListener('keydown', e => { unlock(); if (e.key !== 'Escape' && e.key !== 'F11') autoFull(); }, true);
let fsIdle = 0;
function fsShow() {
  fsBtn.hidden = isFull(); document.body.classList.remove('idle');
  clearTimeout(fsIdle); fsIdle = setTimeout(() => document.body.classList.add('idle'), 3000);
}
fsBtn.onclick = e => { e.stopPropagation(); fsAuto = false; enterFull(); };
document.addEventListener('fullscreenchange', fsShow);
addEventListener('pointermove', fsShow); fsShow();
cv.addEventListener('dblclick', () => { fsAuto = false; if (!isFull()) enterFull(); else document.exitFullscreen?.(); });

const boot = document.getElementById('boot'), bootMsg = document.getElementById('bootMsg');

function bootSay(state, title, msg) {
  boot.dataset.s = state; boot.style.display = '';
  document.getElementById('bootTitle').textContent = title; bootMsg.textContent = msg;
}
const KEY_SAY = ['key', '라이선스 키를 입력해 주세요', '처음 한 번만 입력하면 다음부터는 바로 시작됩니다.'];
document.getElementById('bootVer').textContent = 'v' + VERSION;
function run() {
  let last = performance.now(), errs = 0;
  const frame = now => {

    const t = now / 1000, real = (now - last) / 1000, dt = Math.min(1, real); last = now; app.t = t;

    try { step1(now, t, real, dt); errs = 0; } catch (e) {
      if (errs++ % 60 === 0) console.error('계산 오류', e);
      tracker.clearEvents();
      if (errs === 30 && app.state !== 'attract') { try { go('attract'); } catch (_) { app.state = 'attract'; } }
      if (errs === 120 && cam && !sim) { errs = 0; cam.load(cam.kind).catch(() => {}); }
    }
    try { musicTick(); } catch (e) {}
    try { draw(t); } catch (e) { console.error('그리기 오류', e); if (g.reset) g.reset(); }
    requestAnimationFrame(frame);
  };
  function step1(now, t, real, dt) {
    let persons = null;
    const d0 = performance.now();
    if (sim) persons = sim.frame(t, Math.min(0.05, dt)); else if (cam) persons = cam.detect(now);
    const ai = persons ? performance.now() - d0 : null;
    if (persons) { tracker.feed(persons, t); perf.ai += (ai - perf.ai) * 0.1; }
    else tracker.tick(t);
    if (app.state === 'play') usage.frame(real * 1000, ai);
    if (real > 0 && real < 1) perf.frame += (real * 1000 - perf.frame) * 0.1;
    const n = Math.max(1, Math.ceil(dt / 0.05 - 1e-6)), step = dt / n;
    for (let i = 1; i <= n; i++) {
      app.t = t - (n - i) * step;
      update(step, app.t);
      tracker.clearEvents();
    }
  }
  requestAnimationFrame(frame);
}
function startSim() {
  sim = new Sim(); window.NP_SIM = sim;
  boot.style.display = 'none';
  go('attract'); app.help = true;
}
let camTry = 0;
const againSoon = (f, ms) => { clearTimeout(camTry); camTry = setTimeout(f, ms); };

let camDown = false, camBusy = false;
async function watchCam() {
  if (sim || !cam || !cam.lm || camBusy || document.hidden) { if (cam && document.hidden) cam.newAt = cam.okAt = performance.now(); return; }
  if (!camDown && !cam.stalled(performance.now())) return;
  if (!boot.style.display && !camDown) return;
  if (!camDown) { camDown = true; if (app.state !== 'attract') go('attract'); bootSay('err', '카메라 연결이 끊겼어요', '카메라 선을 확인해 주세요. 다시 연결되면 저절로 이어집니다.'); }
  camBusy = true;
  try { await cam.start(document.getElementById('video')); camDown = false; boot.style.display = 'none'; go('attract'); } catch (e) {}
  camBusy = false;
}
setInterval(watchCam, 3000);
async function startCam() {
  clearTimeout(camTry);
  let camOn = false;
  try {
    bootSay('load', '카메라를 켜고 있어요', '카메라 사용을 묻는 창이 뜨면 [허용]을 눌러 주세요.');
    cam = new Camera();
    await cam.start(document.getElementById('video'));
    camOn = true;
    bootSay('load', '게임을 준비하고 있어요', '처음 한 번은 10초쯤 걸립니다.');
    await cam.load('full');
    boot.style.display = 'none';
    go('attract');
  } catch (e) {
    console.error(e);
    cam?.stop(); cam = null;
    if (!(e && e.name === 'NotAllowedError')) againSoon(startCam, 15000);
    if (camOn) bootSay('err', '게임을 불러오지 못했어요', '인터넷 연결을 확인해 주세요. 15초마다 저절로 다시 시도합니다.');
    else if (e && e.name === 'NotAllowedError') bootSay('err', '카메라 사용이 막혀 있어요', '주소창 왼쪽 단추에서 카메라를 [허용]으로 바꾼 뒤 다시 시도해 주세요.');
    else bootSay('err', '카메라를 찾지 못했어요', '카메라가 잘 꽂혀 있는지, 다른 프로그램이 쓰고 있지 않은지 확인한 뒤 다시 시도해 주세요.');
  }
}
document.getElementById('retryBtn').onclick = () => camDown ? watchCam() : startCam();
const simBtn = document.getElementById('simBtn');
simBtn.hidden = !LOCAL;
simBtn.onclick = () => { if (LOCAL) { unlock(); startSim(); } };

const bornAt = Date.now(), NIGHT = { FROM: 3, TO: 6, UP_MS: 3 * 3600000, IDLE_S: 600 };
async function nightReload(now = new Date()) {
  const h = now.getHours();
  if (sim || h < NIGHT.FROM || h >= NIGHT.TO || now.getTime() - bornAt < NIGHT.UP_MS) return false;
  if (app.state !== 'attract' && app.state !== 'boot') return false;
  if (tracker.slots().length || app.t - app.st < NIGHT.IDLE_S) return false;
  try { const r = await fetch('./index.html?alive=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return false; } catch (e) { return false; }
  location.reload(); return true;
}
setInterval(() => nightReload(), 5 * 60000);
let granted = false;
usage.startUsage({ version: VERSION, busy: () => app.state === 'count' || app.state === 'play', idleMs: () => app.state === 'attract' ? (app.t - app.st) * 1000 : 0 });
unlock();
document.fonts.load('800 20px Archivo').catch(() => {}).finally(() => {
  run();
  if (LOCAL && Q.has('boot')) {
    const k = Q.get('boot');
    if (k === 'key') { bootSay(...KEY_SAY); document.getElementById('gate').hidden = false; simBtn.hidden = true; }
    else if (k === 'err') bootSay('err', '카메라를 찾지 못했어요', '카메라가 잘 꽂혀 있는지, 다른 프로그램이 쓰고 있지 않은지 확인한 뒤 다시 시도해 주세요.');
    else bootSay('load', '게임을 준비하고 있어요', '처음 한 번은 10초쯤 걸립니다.');
    return;
  }
  bootSay('load', '라이선스 확인 중', '잠시만 기다려 주세요.');
  startLicense({
    gate: { box: document.getElementById('gate'), input: document.getElementById('gateKey'), button: document.getElementById('gateBtn'), err: document.getElementById('gateErr') },
    busy: () => app.state === 'count' || app.state === 'play',
    onGrant: info => {
      if (info.store) STORE.name = info.store;
      if (!info.local) STORE.lic = info.lic;
      if (granted) { if (cam || sim) { boot.style.display = 'none'; go('attract'); } else startCam(); return; }
      granted = true;
      if (LOCAL && Q.has('sim')) startSim(); else startCam();
    },
    onNeedKey: () => bootSay(...KEY_SAY),
    onRenew: info => { if (info.store) STORE.name = info.store; STORE.lic = info.lic; },
    onLock: () => { go('attract'); bootSay(...KEY_SAY); }
  });
});
music.preload(['lobby', ...new Set(GAMES.map(G => MUSIC_MAP[G.id] || G.id).filter(id => ['break', 'jumprace', 'wall', 'escape'].includes(id))), 'result']);
