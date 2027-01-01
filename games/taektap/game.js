// TAEKTAP 화면
{
const $ = i => document.getElementById(i), cv = $('c'), X = cv.getContext('2d'), { Game, BELT, COLS, ROWS, KIND, Link, FX } = BreakCore, num = n => n.toLocaleString('ko-KR');
const NAMES = ['board', 'gold', 'tile3', 'tile2', 'tile1', 'ice', 'pot', 'fist', 'fistg'], BGS = ['dojang', 'hanok', 'snow', 'dawn'], I = {}; for (const n of [...NAMES, ...BGS]) { I[n] = new Image(); I[n].src = `img/${n}.${BGS.includes(n) ? 'jpg' : 'webp'}`; }
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join(''), newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
let sv = { me: rid(), best: 0, bestB: 0, belt: 0, friends: [], fx: 0, seen: {} }; try { sv = Object.assign(sv, JSON.parse(localStorage.getItem('break-v1') || '{}')); } catch {} const store = () => { try { localStorage.setItem('break-v1', JSON.stringify(sv)); } catch {} }; store();
const rank = () => BreakCore.rank(sv);
const prizes = ['흰 도복','검은띠 도복','금사 자수띠','검은 도복','적염 격파','황금 도복','새벽 수련장','푸른 불꽃','용 문양 도복','명예의 전당','명예 문장'];
// 띠 그림: 매듭과 양 갈래 끝. 흰 띠는 어두운 윤곽, 검은 띠는 밝은 가장자리와 재봉선으로 구분한다
function beltArt(b) {
  const c=BELT[b][2], dark=b===5, edge=dark?'#f3d9a0':b===0?'#4a3a2c':'#2a1a10', seam=dark?'#d9b25c':b===0?'#a5937c':'#ffffff8c';
  const band='M6 13Q45 20 90 20T174 13L175 33Q135 40 90 40T5 33Z', l='M82 34 50 68 65 76 94 42Z', r='M98 34 130 68 115 76 86 42Z', k='M73 17Q90 11 107 17L110 41Q90 48 70 41Z';
  const part=(d,x='')=>`<path d="${d}" fill="${c}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"/>${x}`;
  return `<svg class="bart" viewBox="0 0 180 80" aria-hidden="true">${part(l,`<path d="M85 41 57 71" stroke="${seam}"/>`)}${part(r,`<path d="M95 41 123 71" stroke="${seam}"/>`)}${part(band,`<path fill="none" stroke="${seam}" d="M8 19Q45 26 90 26T172 19M8 27Q45 34 90 34T172 27"/><path fill="#0002" d="M5 29Q45 35 90 35T175 29L175 33Q135 40 90 40T5 33Z"/>`)}${part(k,`<path fill="none" stroke="${seam}" d="M76 23Q90 18 104 23M75 35Q90 41 105 35"/><path fill="#fff3" d="M76 19Q90 14 104 19L104 23Q90 18 76 23Z"/>`)}</svg>`.replaceAll('stroke="'+seam+'"','stroke="'+seam+'" stroke-width="1.5" stroke-dasharray="4 2.5"');
}
// 도복: 깃은 늘 검정, 허리띠는 화면에 크게 보여 주는 띠와 같은 색
function uniform(b, promoted=false) {
  const {level:l,name,left}=rank(), c=l>=8?'#23364b':l>=5?'#ffc349':l>=3?'#393846':'#fffdf7', deep=l>=8||l===3||l===4, B=BELT[b][2], be=b===5?'#f3d9a0':'#3a2b20', col='M33 5 48 43 63 5';
  const art=`<svg class="uni" viewBox="0 0 96 86" width="88" height="79" aria-hidden="true">
    <path fill="${c}" stroke="${deep?'#d8b26a':'#8d7250'}" stroke-width="1.8" stroke-linejoin="round" d="M35 5 18 13 2 46 17 54 26 38 22 82H74L70 38 79 54 94 46 78 13 61 5Z"/>
    <path fill="none" stroke="#0002" stroke-width="2" d="M26 38 29 24M70 38 67 24M48 46V82"/>
    <path fill="#d9a877" d="M38 4H58L48 30Z"/><path fill="#0003" d="M38 4H58L56 9H40Z"/>
    <path fill="none" stroke="${deep?'#e6c98d':'#8d7250'}" stroke-width="10.5" stroke-linejoin="round" d="${col}"/><path fill="none" stroke="#15151b" stroke-width="8.5" stroke-linejoin="round" d="${col}"/>
    <path fill="none" stroke="#15151b" stroke-width="8.5" d="M48 42 53 53"/>
    <g stroke-linejoin="round"><path fill="none" stroke="${be}" stroke-width="10.5" d="M23 55H73M47 57 38 76M49 57 58 76"/><path class="ob" stroke="${B}" stroke-width="7.5" fill="none" d="M24 55H72M47 57 38.6 74.6M49 57 57.4 74.6"/><path fill="${B}" stroke="${be}" stroke-width="1.5" d="M43 50H53V60H43Z"/></g>
    ${l>=2&&b===5?'<path stroke="#ffc753" stroke-width="2.4" d="M54 70l6-3m-4.500 6.500 6-3"/>':''}
    <text x="66" y="42" font-size="12" text-anchor="middle" fill="${l>=8?'#ffcb53':deep?'#ffb39f':'#b83c24'}">${l>=8?'龍':'◆'}</text>
    </svg>`;
  return `<div class="dan">${art}<div><strong>${promoted?'승단! ':''}${name}</strong><br>${prizes[Math.min(l,10)]}<br>${l?'다음 등급까지 '+num(left)+'개':'한 판에 180개 격파'}</div></div>`;
}
const beltHero = (b, label, note='') => `<div class="bh${b===5?' dk':''}">${label?`<small>${label}</small>`:''}${beltArt(b)}<strong>${BELT[b][0]}</strong>${note?`<span>${note}</span>`:''}</div>`;
let paused = false;
let W, H, S, g = null, state = 'title', T = 0, foe = null, parts = [], shards = [], pops = [], bolts = [], punch = null, shake = 0, stop = 0, flash = 0, red = 0, bg = 'dojang', old = null, fade = 1, beat = 0, bn = 0, hold = 0, cracks = {}, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TOP = () => 112, BOT = () => 43;
function size() { const r = Math.min(2, devicePixelRatio || 1); W = document.body.clientWidth; H = document.body.clientHeight; cv.width = W * r; cv.height = H * r; X.setTransform(r, 0, 0, r, 0, 0); S = Math.min(W / COLS * .90, (H - TOP() - BOT()) / ROWS * .88); }
addEventListener('resize', size); size();
const at = i => { const cw = W / COLS, ch = (H - TOP() - BOT()) / ROWS, c = i.slot % COLS, r = Math.floor(i.slot / COLS); return [cw * (c + .5) + i.jx * Math.max(0, cw - S) * .9, TOP() + ch * (r + .5) + i.jy * Math.max(0, ch - S) * .9]; };
const img = i => i.kind === 'wood' ? I.board : i.kind === 'tile' ? I['tile' + Math.min(i.hp,3)] : I[i.kind];
// ---------- 조각 미리 잘라 두기
const CUT = {};
function cutAll() {
  const mk = (src, poly, sy = 0, sh = 1) => { const w = src.width, h = src.height * sh, xs = poly.map(p => p[0] * w), ys = poly.map(p => p[1] * h), x0 = Math.max(0, Math.min(...xs)), y0 = Math.max(0, Math.min(...ys)), x1 = Math.min(w, Math.max(...xs)), y1 = Math.min(h, Math.max(...ys)), c = document.createElement('canvas'); if (x1 - x0 < 3 || y1 - y0 < 3) return null; c.width = x1 - x0; c.height = y1 - y0; const k = c.getContext('2d'); k.beginPath(); xs.forEach((x, i) => k[i ? 'lineTo' : 'moveTo'](x - x0, ys[i] - y0)); k.clip(); k.drawImage(src, -x0, -y0 - sy * src.height); k.strokeStyle = '#0005'; k.lineWidth = 3; k.stroke(); return { c, ox: (x0 + x1) / 2 / w - .5, oy: (y0 + y1) / 2 / src.height + sy - .5, w: c.width / w, h: c.height / w }; };
  const R = Math.random, jag = n => Array.from({ length: n + 1 }, (_, i) => [.5 + (i % 2 ? .055 : -.055) * (.5 + R()) + (R() - .5) * .04, i / n]);
  const halves = s => { const j = jag(9), q = .3 + R() * .4; return [mk(s, [[0, 0], ...j.filter(p => p[1] <= q + .06), [0, q]]), mk(s, [[0, q], ...j.filter(p => p[1] >= q - .06), [0, 1]]), mk(s, [...j, [1, 1], [1, 0]])]; };
  const radial = (s, n) => { const c = [.5 + (R() - .5) * .2, .5 + (R() - .5) * .2], a0 = R() * 6; return Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 6.283, b = a0 + (i + 1) / n * 6.283; return mk(s, [c, [c[0] + Math.cos(a) * .9, c[1] + Math.sin(a) * .9], [c[0] + Math.cos((a + b) / 2) * 1.1, c[1] + Math.sin((a + b) / 2) * 1.1], [c[0] + Math.cos(b) * .9, c[1] + Math.sin(b) * .9]]); }); };
  const bars = s => { const a = .3 + R() * .1, b = .62 + R() * .1; return [[0, a], [a, b], [b, 1]].map(([x, y]) => mk(s, [[x, 0], [y - .03, 0], [y + .02, .5], [y - .02, 1], [x + .02, 1], [x - .02, .5]], 0, .72)); };
  for (let v = 0; v < 3; v++) { (CUT.wood ||= []).push(halves(I.board).filter(Boolean)); (CUT.gold ||= []).push(halves(I.gold).filter(Boolean)); (CUT.ice ||= []).push(radial(I.ice, 8).filter(Boolean)); (CUT.pot ||= []).push(radial(I.pot, 6).filter(Boolean)); (CUT.tile ||= []).push(bars(I.tile1).filter(Boolean)); }
}
const DUST = { wood: ['#e2b06a', '#b9782f', '#f3d39a'], gold: ['#ffd24a', '#fff0b0', '#f0a010'], ice: ['#e8fbff', '#9fe0ff', '#ffffff'], tile: ['#59626e', '#8a939c', '#39414b'], pot: ['#b5532c', '#4a2a17', '#57a03a'] };
function burst(kind, x, y, w, src) {
  const L = CUT[kind] ? CUT[kind][Math.floor(Math.random() * 3)] : [], h = w * src.height / src.width, k = kind === 'tile' ? .8 : 1; for (const s of L) { if (shards.length > 64) shards.shift(); shards.push({ s, x: x + s.ox * w, y: y + s.oy * h, w: s.w * w, h: s.h * w, vx: s.ox * W * 1.5 * k + (Math.random() - .5) * 90, vy: s.oy * 420 - 170 - Math.random() * 160, a: 0, va: (Math.random() - .5) * 9 + s.ox * 7, f: Math.random() * 3, vf: 2 + Math.random() * 5, t: 1.25 }); }
  const n = still ? 6 : kind === 'ice' ? 22 : 15; for (let i = 0; i < n && parts.length < 260; i++) { const a = Math.random() * 6.3, v = 60 + Math.random() * 330, z = kind === 'wood' ? 2.6 : 1; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 110, w: (2 + Math.random() * 5) * z, h: 2 + Math.random() * 4, a, va: (Math.random() - .5) * 20, c: DUST[kind][i % 3], t: .5 + Math.random() * .5, g: 900 }); }
}
function deco(x, y) { // 꾸미기 효과
  if (sv.fx === 1 || rank().level >= 4) for (let i = 0; i < 22; i++) parts.push({ x: x + (Math.random() - .5) * S * .8, y: y + Math.random() * S * .4, vx: (Math.random() - .5) * 90, vy: -90 - Math.random() * 260, r: S * (.06 + Math.random() * .12), c: rank().level>=7 ? '55,180,255' : ['255,90,20', '255,160,40', '255,215,110'][i % 3], t: .35 + Math.random() * .4, g: -200, glow: 1 });
  if (sv.fx === 2) { const p = [[x + (Math.random() - .5) * S, -10]]; while (p[p.length - 1][1] < y) { const q = p[p.length - 1]; p.push([q[0] + (x - q[0]) * .25 + (Math.random() - .5) * 46, q[1] + 26 + Math.random() * 26]); } p[p.length - 1] = [x, y]; bolts.push({ p, t: .2 }); }
  if (sv.fx === 3) punch = { x, y, t: .2 };
}
const pop = (s, x, y, c, z = 1) => { if (pops.length > 9) pops.shift(); pops.push({ s, x, y, c, z, t: .8 }); }, banner = (s, c) => { pops = pops.filter(p => !p.big); pops.push({ s, x: W / 2, y: H * .40, c, z: 2.1, t: 1.5, big: 1 }); };
const SFX = {
  wood() { Snd.noise(.09, { f: 1500 + Math.random() * 500, type: 'bandpass', v: 1.1 }); Snd.tone(210, .12, { to: 70, v: .55, type: 'triangle' }); Snd.noise(.05, { f: 3800, type: 'highpass', v: .35 }); },
  tile() { Snd.noise(.10, { f: 2600, type: 'bandpass', v: .8 }); Snd.tone(620, .05, { to: 240, v: .3, type: 'square' }); Snd.noise(.16, { f: 1100, type: 'bandpass', v: .4, at: .04 }); },
  ice() { Snd.noise(.2, { f: 5200, type: 'highpass', v: .7 }); [2300, 3100, 2750].forEach((f, i) => Snd.tone(f, .12, { at: i * .025, v: .12 })); Snd.tone(150, .1, { to: 60, v: .4, type: 'triangle' }); },
  gold() { SFX.wood(); [784, 988, 1318].forEach((f, i) => Snd.tone(f, .3, { at: i * .05, v: .2 })); }, pot() { Snd.noise(.25, { f: 900, v: .8 }); Snd.tone(180, .4, { to: 90, v: .4, type: 'sawtooth' }); },
  miss() { Snd.tone(220, .3, { to: 110, v: .3, type: 'triangle' }); }, shout() { if (sv.fx >= 2) { Snd.tone(330, .28, { to: 720, v: .22, type: 'sawtooth' }); Snd.noise(.25, { f: 1500, type: 'bandpass', v: .5 }); } }
};
function events() { for (const e of g.events.splice(0)) {
  const i = e.it, [x, y] = i ? at(i) : [W / 2, H / 2], im = i && (i.kind === 'tile' ? I.tile1 : img(i)), w = i && wid(i);
  if (e.k === 'show') { if (!i.fever) { const n = sv.seen[i.kind] || 0; if (n < 3 && i.kind !== 'wood') { sv.seen[i.kind] = n + 1; i.tip = { gold: '보너스!', pot: '✕ 안 돼!' }[i.kind]; store(); } } }
  else if (e.k === 'break') { const k = i.kind; if (sv.bestB && g.broken===sv.bestB+1) banner('격파 신기록!', '#ffd35e'); burst(k, x, y, w, im);
    if(!still)impact={x,y,t:T};
    if(e.combo>1 && !still) {
      pops=pops.filter(p=>!p.combo);
      pops.push({s:e.combo+' COMBO',x:W*.5,y:Math.max(154,y-S*.54),c:'#ffbc20',z:1.55,t:.72,combo:true});
    } SFX[k](); deco(x, y); pop((i.giant?'대형! ':k==='gold'?'황금! ':'')+'+' + e.pts + (e.quick ? ' 빨라요' : ''), x, y - S * .3, e.quick ? '#9df5ff' : k === 'gold' ? '#ffe680' : '#fff', k === 'gold' ? 1.4 : 1); if (!still) shake = Math.max(shake, k === 'wood' ? 5 : 9); if (k === 'gold' || k === 'ice') stop = .045; if (e.combo % 10 === 0 && e.mult > 1 && !g.fever) { pop(`점수 ${e.mult}배`, W / 2, H * .3, '#ffd23c', 1.7); Snd.tone(523 * e.mult / 2, .3, { v: .2 }); } navigator.vibrate?.(12); }
  else if (e.k === 'crack') { if (i.kind === 'tile') { burst('tile', x, y - S * .1 * i.hp, w, im); SFX.tile(); } else { cracks[i.id] = mkCrack(); Snd.noise(.09, { f: 4200, type: 'highpass', v: .6 }); } i.hitT = .12; shake = still ? 0 : 4; }
  else if (e.k === 'miss') { SFX.miss(); red = 1; pop('놓쳤어요', x, y, '#ff9a86', 1.2); } else if (e.k === 'trap') { burst('pot', x, y, w, im); SFX.pot(); red = 1; shake = still ? 0 : 14; pop('화분이 깨졌어요!', x, y, '#ff9a86', 1.2); navigator.vibrate?.(120); }
  else if (e.k === 'belt') { banner(BELT[e.belt][0] + '!', '#fff'); $('bt').classList.remove('up'); void $('bt').offsetWidth; $('bt').classList.add('up'); [0, 4, 7, 12].forEach((n, k) => Snd.tone(523 * 2 ** (n / 12), .35, { at: k * .08, v: .22 })); SFX.shout(); setBg(e.belt);  }
  else if (e.k === 'fever') { banner('기합 시간!', '#ffd23c'); flash = 1; SFX.shout(); [0, 7, 12, 19].forEach((n, k) => Snd.tone(392 * 2 ** (n / 12), .3, { at: k * .06, v: .22 })); } else if (e.k === 'feverEnd') pop('다시 집중!', W / 2, H * .4, '#fff', 1.6);
  else if (e.k === 'over') finish();
} hud(); }
const wid = i => { const m = img(i), r = i.kind === 'tile' ? I.tile3 : m; return S * (i.giant ? 1.16 : 1) * r.width / Math.max(r.width, r.height); };
function mkCrack() { const a0 = Math.random() * 6; return Array.from({ length: 5 }, (_, i) => { const a = a0 + i * 1.257 + Math.random() * .5, p = [[0, 0]]; for (let k = 1; k < 5; k++) p.push([Math.cos(a) * k * .085 + (Math.random() - .5) * .06, Math.sin(a) * k * .085 + (Math.random() - .5) * .06]); return p; }); }
const sceneOf = b => rank().level >= 9 ? 'hanok' : rank().level >= 6 ? 'dawn' : sv.fx === 3 && sv.friends.length >= 5 ? 'dawn' : ['dojang', 'dojang', 'hanok', 'hanok', 'snow', 'snow'][b]; function setBg(b) { const n = sceneOf(b); if (n === bg) return; old = bg; bg = n; fade = 0; }
function beltBar() { const e = $('bt'), on = g && (state === 'play' || state === 'over'); e.hidden = !on; if (!on) return; e.classList.toggle('white',g.belt===0); const b = g.belt, c = BELT[b], n = BELT[b + 1], [t, bar, s] = e.children; t.textContent = c[0]; bar.style.background = c[2]; bar.firstChild.style.background = n ? n[2] : c[2]; bar.firstChild.style.width = n ? Math.min(100, (g.broken - c[1]) / (n[1] - c[1]) * 100) + '%' : '100%'; s.textContent = n ? `${Math.max(0, n[1] - g.broken)}` : ''; }
function hud() { beltBar(); $('sc').textContent = num(g ? g.score : 0); $('sub').textContent = !g || state === 'title' || state === 'end' ? '' : foe ? (g.score > foe.score ? '역전!' : `친구 ${num(foe.score)}`) : sv.bestB && g.broken>sv.bestB ? '신기록 '+num(g.broken) : sv.bestB && sv.bestB-g.broken<20 ? '경신까지 '+(sv.bestB-g.broken+1)+'개' : g.mult > 1 ? `×${g.mult}` : ''; [...$('lv').children].forEach((e, i) => e.className = g && i >= g.lives ? 'x' : ''); }
function tap(e) { Snd.on(); if (state !== 'play' || paused || hold > 0) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let q = null, d = S * .66; for (const i of g.items) { const [ix, iy] = at(i), k = Math.hypot(ix - x, iy - y); if (k < d) { d = k; q = i; } } if (q) { g.hit(q.id); events(); } else parts.push({ x, y, vx: 0, vy: 0, r: 16, c: '255,255,255', t: .16, g: 0, glow: 1 }); }
cv.addEventListener('pointerdown', tap); addEventListener('contextmenu', e => e.preventDefault());
function pauseGame() { if (state !== 'play' || paused) return; paused = true; BGM.stop(); $('pause').hidden = true; card('<div class="resume-card"><h2>일시정지</h2><button class="btn" id="resume">계속</button><button class="btn w" id="restart">다시</button></div>'); $('resume').onclick = resumeGame; $('restart').onclick = () => start(foe ? g.seed : newSeed(), foe); }
function resumeGame() { if (!paused || state !== 'play') return; paused = false; hold = .9; $('sheet').hidden = true; $('pause').hidden = false; BGM.start(); }
$('pause').onclick = pauseGame; document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && state === 'play') paused ? resumeGame() : pauseGame(); });
function start(seed, f) { paused = false; $('pause').hidden = false; BGM.start(); $('home').hidden = false; foe = f || null; g = new Game(seed,{legacy:!!f?.legacy}); window.__g = g; state = 'play'; parts = []; shards = []; pops = []; cracks = {}; bg = sceneOf(0); old = null; fade = 1; beat = 0; hold = .9; $('sheet').hidden = true; hud(); Snd.tone(98, .7, { v: .5 }); Snd.tone(196, .5, { v: .25 }); }
// ---------- 결과와 도전장
function stamp(id) { if (!id || id === sv.me || sv.friends.includes(id)) return ''; sv.friends.push(id); const n = sv.friends.length, k = FX.findIndex(f => f[1] === n); if (k > 0) sv.fx = k; store(); return k > 0 ? `<p class="new">${FX[k][0]} 효과 선물!</p>` : ''; }
const fxRow = () => `<div class="fx">${FX.map((f, i) => { const ok = sv.friends.length >= f[1]; return `<button data-fx="${i}" class="${sv.fx === i ? 'on' : ''}" ${ok ? '' : 'disabled'}>${f[0]}<small>${ok ? (i ? '✓' : '') : `친구 ${f[1]}명`}</small></button>`; }).join('')}</div>`;
function card(h) { $('card').innerHTML = h; $('sheet').hidden = false; $('card').querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { sv.fx = +b.dataset.fx; store(); $('card').querySelectorAll('[data-fx]').forEach(x => x.classList.toggle('on', x === b)); Snd.on(); bg = sceneOf(0); deco(W / 2, H * .25); }); }
let tt; const toast = s => { $('toast').firstChild.textContent = s; $('toast').className = 'on'; clearTimeout(tt); tt = setTimeout(() => $('toast').className = '', 2200); };
const say = r => { if (r === 'copied') toast('복사했어요. 카톡에 붙여넣기'); else if (r === 'fail') toast('크롬에서 열어 주세요'); };
const how = (a, b) => `<div class="how"><div><img src="img/board.webp" alt="">톡</div><div><img src="img/tile3.webp" alt="">×3</div><div><img src="img/ice.webp" alt="">×2</div><div class="no"><img src="img/pot.webp" alt="">✕</div></div>`;
function title() { paused = false; $('pause').hidden = true; BGM.stop(); g = null; state = 'title'; foe = null; hud(); $('home').hidden = true; card(`<h1>TAEKTAP</h1>${how()}${sv.best ? beltHero(sv.belt, '최고 띠', `최고 ${num(sv.best)}점`) : beltHero(0, '', `노란 띠까지 ${BELT[1][1]}개`)}${uniform(sv.best ? sv.belt : 0)}<button class="btn" id="go">시작</button>${sv.friends.length ? fxRow() : ''}`); $('go').onclick = () => { Snd.on(); start(newSeed()); }; }
function finish() {
  state = 'over'; $('pause').hidden = true; const rec = g.score > sv.best, b0 = sv.best; sv.best = Math.max(sv.best, g.score); const before=rank().level; BreakCore.credit(sv,g); store(); Snd.tone(196, .9, { to: 65, v: .4, type: 'triangle' }); const G = g, F = foe;
  setTimeout(() => { if (g !== G) return; state = 'end'; hud(); const won = F && G.score > F.score, tie = F && G.score === F.score, st = F ? stamp(F.from) : '', gap = F ? Math.abs(F.score - G.score) : 0;
    card(`${F ? `<h2>${won ? '이겼어요!' : tie ? '비겼어요!' : `아깝다! ${num(gap)}점 차`}</h2><div class="vs"><div class="${won ? 'win' : ''}">나<b>${num(G.score)}</b></div><div class="${won || tie ? '' : 'win'}">친구<b>${num(F.score)}</b></div></div>${st}` : `<div class="num"><b>${num(G.score)}</b><span>${rec ? '<em>최고!</em>' : ''}</span></div>`}
      ${beltHero(G.belt, '이번 판')}${uniform(G.belt, rank().level>before)}<div class="run-summary"><span>격파 <strong>${num(G.broken)}</strong></span><span>${BELT[G.belt + 1] ? `다음 띠 <strong>${BELT[G.belt + 1][1] - G.broken}</strong>개` : '검은 띠 달성'}</span></div><button class="btn" id="again">다시</button><button class="btn y" id="send">${F ? '결과 보내기' : '친구와 대결'}</button>${F ? '<button class="btn w" id="solo">혼자 하기</button>' : fxRow()}`);
    $('again').onclick = () => start(F ? G.seed : newSeed(), F); if ($('solo')) $('solo').onclick = () => start(newSeed());
    $('send').onclick = async () => { const o = F ? { title: 'TAEKTAP', text: `🥋 대결 결과! 나 ${num(G.score)}점, 너 ${num(F.score)}점. ${won ? '내가 이겼다!' : tie ? '비겼다!' : '네가 이겼어!'} 눌러서 도장 받아.`, url: Share.url(Link.result({ seed: G.seed, theirs: F.score, score: G.score, broken: G.broken, them: F.from, me: sv.me })+(F.legacy?"":".v2")) } : { title: 'TAEKTAP', text: `🥋 격파 ${G.broken}개, ${num(G.score)}점! 나를 이길 수 있어?`, url: Share.url(Link.challenge({ seed: G.seed, score: G.score, broken: G.broken, me: sv.me })+".v2") }; window.__sent = o; say(await Share.send(o)); }; }, 1100);
}
function open() { const l = Link.read(location.hash), full = location.href; if (l) history.replaceState(null, '', location.pathname + location.search); title(); if (!l) return;
  if (l.k === 'c') { if (l.from === sv.me) { card(`<h2>내 도전장</h2><div class="num"><b>${num(l.score)}</b></div><button class="btn" id="go">혼자 하기</button>`); $('go').onclick = () => { Snd.on(); start(newSeed()); }; return; }
    card(`<h2>친구의 도전!</h2><div class="num"><b>${num(l.score)}</b></div>${how()}<button class="btn" id="go">도전하기</button>`); $('go').onclick = () => { Snd.on(); start(l.seed, l); }; return; }
  const mine = l.to === sv.me, st = mine ? stamp(l.from) : '', win = l.mine > l.score, tie = l.mine === l.score; card(`<h2>${mine ? (win ? '이겼어요!' : tie ? '비겼어요!' : '친구가 이겼어요') : '대결 결과'}</h2><div class="vs"><div class="${win ? 'win' : ''}">${mine ? '나' : '도전장 보낸 사람'}<b>${num(l.mine)}</b></div><div class="${win || tie ? '' : 'win'}">${mine ? '친구' : '도전한 사람'}<b>${num(l.score)}</b></div></div>${st}${mine ? fxRow() : `<p>게임하던 곳에서 열어야 선물을 받아요</p>${Share.inKakao ? '<button class="btn y" id="out">인터넷 앱에서 열기</button>' : ''}`}<button class="btn" id="go">${mine ? '다시 붙기' : '시작'}</button>`);
  if ($('out')) $('out').onclick = () => Share.outside(full); $('go').onclick = () => { Snd.on(); mine ? start(l.seed, l) : start(newSeed()); }; }
addEventListener('hashchange', open);
$('mute').insertAdjacentHTML('beforebegin',BGM.button); BGM.show();
$('mute').onclick = () => { Snd.on(); $('wv').style.display = Snd.toggle() ? 'none' : ''; }; $('home').onclick = title;
// ---------- 그리기
function cover(n, a) { const m = I[n]; if (!m.width) return; const k = Math.max(W / m.width, H / m.height) * 1.03; X.globalAlpha = a; X.drawImage(m, (W - m.width * k) / 2, (H - m.height * k) * .5, m.width * k, m.height * k); X.globalAlpha = 1; }
function item(i) {
  const m = img(i); if (!m.width) return; const [x, y] = at(i), w = wid(i), h = w * m.height / m.width, a = i.age, left = i.life - a, inn = Math.min(1, a / .16), k = inn < 1 ? 1 - Math.pow(1 - inn, 3) * (1 - .0) + Math.sin(inn * 3.14) * .14 : 1, low = i.fever ? 0 : Math.max(0, 1 - left / (i.life * .35)), out = i.fever ? 1 : Math.min(1, left / .12), z = k * (.55 + .45 * out) * (1 - low * .10); if (i.hitT > 0) i.hitT -= .016;
  X.save(); X.translate(x + (low > 0 ? Math.sin(T * 46) * low * 2.6 : 0) + (i.hitT > 0 ? Math.sin(T * 90) * 4 : 0), y); X.scale(z, z); X.globalAlpha = Math.min(1, inn * 1.6) * out; X.fillStyle = '#0000004d'; X.beginPath(); X.ellipse(S * .04, h * .5, w * .46, S * .075, 0, 0, 7); X.fill(); X.rotate(i.rot * (i.kind === 'pot' || i.kind === 'tile' ? .06 : .22)); if(i.giant){X.shadowColor="#ff9b29";X.shadowBlur=14;} X.drawImage(m, -w / 2, -h / 2, w, h);
  if (cracks[i.id]) { X.lineWidth = 2.4; X.strokeStyle = '#fff'; X.shadowColor = '#2b83b0'; X.shadowBlur = 4; for (const p of cracks[i.id]) { X.beginPath(); p.forEach((q, n) => X[n ? 'lineTo' : 'moveTo'](q[0] * w, q[1] * w)); X.stroke(); } X.shadowBlur = 0; }
  X.restore();
  if (i.kind === 'tile' || i.kind === 'ice') {
    const sy = Math.min(H - 54, y + Math.min(h * .45,S * .43)*z);
    X.save(); X.translate(x,sy); X.scale(z,z);
    X.fillStyle='#061733f7'; X.strokeStyle='#82dcff'; X.lineWidth=2;
    X.beginPath(); X.roundRect(-21,-12,42,24,12); X.fill(); X.stroke();
    X.fillStyle='white'; X.font='900 18px Arial'; X.textAlign='center';
    X.fillText('×'+i.hp,0,6); X.restore();
  }
  if (low > 0 && i.kind !== 'pot') { X.lineWidth = 4; X.strokeStyle = `rgba(255,70,40,${low * .9})`; X.beginPath(); X.arc(x, y, S * .54, -1.57, -1.57 + 6.283 * Math.max(0, left / (i.life * .35))); X.stroke(); }
  if (i.tip) { X.font = '900 15px Pretendard,"Malgun Gothic",sans-serif'; X.textAlign = 'center'; const q = X.measureText(i.tip).width + 18, tx = Math.max(q / 2 + 4, Math.min(W - q / 2 - 4, x)), ty = y - S * .5; X.fillStyle = i.kind === 'pot' ? '#c02a1d' : '#1c120be8'; X.beginPath(); X.roundRect(tx - q / 2, ty - 13, q, 26, 9); X.fill(); X.fillStyle = '#fff'; X.fillText(i.tip, tx, ty + 5.5); }
}
let impact;
function flashHit(){
  if(!impact)return;
  const {x,y,t}=impact,u=(T-t)/.24;
  if(u>=1){impact=null;return}
  X.save(); X.translate(x,y);X.rotate(-.38);X.globalAlpha=1-u;
  X.shadowBlur=9;X.shadowColor='#ff7200';X.fillStyle='#ffcf29';
  for(let i=0;i<14;i++){
    X.rotate(Math.PI/7);const a=S*(.12+u*.55),b=S*(.51+.28*Math.cos(i*5)+u*.55);
    X.beginPath();X.moveTo(a,-3);X.lineTo(b,0);X.lineTo(a,3);X.fill()
  }
  X.lineWidth=3;X.strokeStyle='#fffbd7';X.beginPath();X.moveTo(-S*.81,0);X.lineTo(S*.81,0);X.stroke();X.restore();
}
function draw() {
  X.save(); if (shake > .3) X.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (fade < 1 && old) cover(old, 1); cover(bg, fade); const v = X.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#000000a0'); v.addColorStop(.16, '#00000030'); v.addColorStop(1, '#00000038'); X.fillStyle = v; X.fillRect(-20, -20, W + 40, H + 40);
  if (rank().level >= 9) {
    X.save(); X.strokeStyle='#e9bf65'; X.lineWidth=2; X.strokeRect(6,6,W-12,H-12);
    X.fillStyle='#ffe594'; X.font='bold 12px sans-serif'; X.textAlign='center';
    X.fillText('✦  '+rank().name+'  ✦',W/2,H-15); X.restore();
  }
  if (g && g.fever > 0) { X.fillStyle = `rgba(255,190,40,${.24 + .06 * Math.sin(T * 12)})`; X.fillRect(-20, -20, W + 40, H + 40); }
  if (g && (state === 'play' || state === 'over')) for (const i of g.items) item(i);
  for (const s of shards) { X.save(); X.globalAlpha = Math.min(1, s.t * 2.2); X.translate(s.x, s.y); X.rotate(s.a); X.scale(1, .35 + .65 * Math.abs(Math.cos(s.f * .5))); X.drawImage(s.s.c, -s.w / 2, -s.h / 2, s.w, s.h); X.restore(); }
  for (const p of parts) { X.globalAlpha = Math.min(1, p.t * 2.5); if (p.glow) { X.globalCompositeOperation = 'lighter'; const q = X.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); q.addColorStop(0, `rgba(${p.c},.9)`); q.addColorStop(1, `rgba(${p.c},0)`); X.fillStyle = q; X.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); X.globalCompositeOperation = 'source-over'; } else { X.save(); X.translate(p.x, p.y); X.rotate(p.a); X.fillStyle = p.c; X.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); X.restore(); } } X.globalAlpha = 1;
  for (const b of bolts) { X.globalAlpha = Math.min(1, b.t * 8); X.lineJoin = 'round'; for (const [w, c] of [[11, '#6fc3ff66'], [4.5, '#d8f1ff'], [2, '#fff']]) { X.lineWidth = w; X.strokeStyle = c; X.beginPath(); b.p.forEach((q, i) => X[i ? 'lineTo' : 'moveTo'](q[0], q[1])); X.stroke(); } } X.globalAlpha = 1;
  flashHit();
  if (punch) { const u = 1 - punch.t / .2, z = S * (1.5 - .55 * Math.min(1, u * 2.4)), m = I.fistg; X.globalAlpha = Math.min(1, punch.t * 9); X.drawImage(m, punch.x - z / 2, punch.y - z * m.height / m.width / 2, z, z * m.height / m.width); X.globalAlpha = 1; }
  X.textAlign = 'center'; X.lineJoin = 'round'; for (const p of pops) { const f = 19 * p.z, q = p.big ? Math.min(1, (1.5 - p.t) * 7) : 1, y = p.y - (p.big ? 0 : (0.8 - p.t) * 54); X.globalAlpha = Math.min(1, p.t * 3); X.font = `900 ${f * (p.big ? 1.5 - .5 * q : 1)}px Pretendard,"Malgun Gothic",sans-serif`; if(p.combo)X.font='italic 1000 30px Impact,Arial Black,sans-serif';
    const hw = X.measureText(p.s).width / 2 + 8, x = Math.max(hw, Math.min(W - hw, p.x)); X.lineWidth = f * .26; X.strokeStyle = '#1c120b'; X.strokeText(p.s, x, y); X.fillStyle = p.c; X.fillText(p.s, x, y); } X.globalAlpha = 1; X.restore();
  if (g && state === 'play') { const u = g.fever > 0 ? g.fever / g.c.feverTime : g.gauge / g.c.fever;
    X.save(); X.translate(12,H-36); X.lineWidth=2; X.strokeStyle='#ffbd47'; X.fillStyle='#1a0c0a';
    X.beginPath(); X.roundRect(0,0,W-24,26,13); X.fill(); X.stroke();
    const heat=X.createLinearGradient(0,4,0,23);heat.addColorStop(0,'#ff6b00');heat.addColorStop(.55,'#ffde31');heat.addColorStop(1,'#ef4300');
    X.shadowBlur=10;X.shadowColor='#ff6100';X.fillStyle=heat;
    if(u>.01){X.beginPath();X.roundRect(75,4,(W-104)*Math.min(1,u),18,9);X.fill()}
    X.font='italic 900 16px Malgun Gothic'; X.textAlign='left'; X.fillStyle='#ffe17b';X.fillText('🔥 기합',5,19); X.restore(); }
  if (red > 0) { const q = X.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .7); q.addColorStop(0, 'rgba(220,30,20,0)'); q.addColorStop(1, `rgba(220,30,20,${red * .75})`); X.fillStyle = q; X.fillRect(0, 0, W, H); } if (flash > 0) { X.fillStyle = `rgba(255,244,200,${flash * .55})`; X.fillRect(0, 0, W, H); }
}
let prev = performance.now();
function frame(n) {
  let dt = Math.min(.05, (n - prev) / 1000); prev = n; if (paused || document.hidden) { draw(); requestAnimationFrame(frame); return; } T += dt; if (stop > 0) { stop -= dt; dt *= .12; }
  if (hold > 0) hold -= dt; else if (state === 'play') { g.step(dt); events(); }
  fade = Math.min(1, fade + dt * 1.6); shake *= Math.pow(.0008, dt); red = Math.max(0, red - dt * 2.2); flash = Math.max(0, flash - dt * 2.4); if (punch && (punch.t -= dt) <= 0) punch = null; for (const b of bolts) b.t -= dt; bolts = bolts.filter(b => b.t > 0);
  for (const s of shards) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 1350 * dt; s.a += s.va * dt; s.f += s.vf * dt; } shards = shards.filter(s => s.t > 0 && s.y < H + 120); for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; if (p.va) p.a += p.va * dt; } parts = parts.filter(p => p.t > 0); for (const p of pops) p.t -= dt; pops = pops.filter(p => p.t > 0); draw(); requestAnimationFrame(frame);
}
bg = sceneOf(0); open(); requestAnimationFrame(frame); Promise.all(NAMES.map(n => I[n].decode().catch(() => {}))).then(() => { cutAll(); window.__ready = true; }); Object.assign(window, { __state: () => state, __at: at, __sv: sv, __start: start });
}
