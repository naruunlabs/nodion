// 캠핑 모드 화면. 불과 배경은 fire.html 이 그리고, 여기서는 게임 표시와 단추를 맡는다
window.CampUI = function (api) {
  const { Camp, GEAR, FOOD, CFG } = CampCore, { f } = api, $ = i => document.getElementById(i), KEY = 'camp-v2';
  let g = null, sv = { night: 1, gear: { fan: 1, tarp: 1, screen: 1 }, score: 0, best: 0 }, paused = true, warn = 0, last = '';
  try { sv = Object.assign(sv, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
  const S = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}${x}</svg>`;
  const GI = { fan: S('<path d="M12 20 3 9a13 13 0 0 1 18 0zM12 20V6M12 20 7.500 7M12 20l4.500-13"/>'), tarp: S('<path d="M2 11 12 4l10 7M5 9v11M19 9v11M9 14v3M15 14v3"/>'), screen: S('<path d="M3 6l5-2v15l-5 2zM8 4l8 2v15l-8-2M16 6l5-2v15l-5 2"/>'), axe: S('<path d="M6 21 15 7M12 4l8 5c-1 3-4 4-6 3l-5-3z"/>'), kettle: S('<path d="M6 10h11l1 9H5zM17 12l4-2M8 10a4 4 0 0 1 7 0M11.500 6V4"/>'), lantern: S('<path d="M8 8h8l1 11H7zM9 8a3 3 0 0 1 6 0M12 11v4M6 21h12"/>'), skewer: S('<path d="M4 20 20 4"/><circle cx="9" cy="15" r="2.500"/><circle cx="14" cy="10" r="2.500"/>') };
  // 음식: 생것 → 노릇 → 탄 그림 세 장을 겹쳐 두고 익은 만큼 서서히 바꾼다
  const ST = ['raw', 'golden', 'burnt'], food = k => ST.map(n => `<img src="img/f${k}_${n}.webp" alt="" draggable="false">`).join(''), cl = v => Math.max(0, Math.min(1, v));
  const cook = (b, p) => { const m = b.firstChild.children; if (m.length < 3) return; m[1].style.opacity = cl((p - .25) / .7) ** 1.3; m[2].style.opacity = cl((p - CFG.golden - .22) / (CFG.burnt - CFG.golden - .22)); };
  for (const n of ['raccoon', 'lantern', ...[0, 1, 2].flatMap(k => ST.map(z => `f${k}_${z}`))]) new Image().src = `img/${n}.webp`;
  const el = document.createElement('div'); el.id = 'camp'; el.hidden = true; el.innerHTML = `
  <div id="c-top"><div class="cr"><b id="c-n"></b><span id="c-t"></span><b id="c-s"></b></div><div class="cr"><span>온기</span><div class="cb"><i id="c-w"></i></div></div></div>
  <div id="c-sky" hidden></div><div id="c-gear"></div>
  <div id="c-props"></div><div id="c-near" hidden><b>가까이: 빨리 익어요</b><b>조금 멀리: 천천히 익어요</b></div><div id="c-sk"></div><button id="c-thief" hidden aria-label="너구리 쫓기"><img src="img/raccoon.webp" alt="" draggable="false"><em></em></button><button id="c-pick" hidden><img alt=""><em>줍기</em></button>
  <div id="c-say"></div><div id="c-bar"><u></u><i></i><span>약함</span><span>강함</span></div>`;
  document.body.append(el); const sh = document.createElement('div'); sh.id = 'c-sheet'; sh.hidden = true; document.body.append(sh);
  const MAX = 2, pct = h => Math.min(97, Math.max(2, h / MAX * 100));
  function gear() { $('c-gear').innerHTML = Object.keys(g.gear).filter(k => !GEAR[k].passive).map(k => `<button data-g="${k}" class="${g.left[k] ? '' : 'out'}" aria-label="${GEAR[k].name}, ${GEAR[k].say}">${GI[k]}<span>${GEAR[k].name}</span><b>${g.left[k]}</b></button>`).join(''); }
  function stock() { document.querySelectorAll('.wood').forEach(b => { const n = g.stock[b.dataset.t]; b.dataset.n = n; b.style.opacity = n ? 1 : .4; }); }
  function say() { // 지금 할 일 한 가지만
    const w = g.hit, can = k => g.left[k] > 0, q = g.sk.map(d => d.near == null ? '' : g.done(d)), idle = g.sk.findIndex(d => d.near == null && d.wait <= 0);
    if (g.thief) return ['너구리다! 눌러서 쫓으세요', 1, can('lantern') ? 'lantern' : '']; if (w === 'rain') return can('tarp') ? ['비가 와요! 타프를 누르세요', 1, 'tarp'] : ['비에 불이 약해져요. 장작을 더!', 1]; if (w === 'wind') return can('screen') ? ['바람이 세요! 바람막이를 누르세요', 1, 'screen'] : ['바람에 장작이 빨리 타요', 1];
    if (q.includes('golden')) return ['노릇해요! 꼬치를 누르세요', 2]; if (g.warm < 40 && can('kettle')) return ['온기가 낮아요. 주전자를 누르세요', 1, 'kettle']; if (q.includes('burnt')) return ['탔어요. 눌러서 치우세요', 1];
    if (g.state === 'low') return g.f.heat < g.lo * .6 && can('fan') ? ['불이 꺼져 가요. 부채를 누르세요', 1, 'fan'] : [f.logs.some(l => l.ign < .8) ? '장작에 불이 붙는 중이에요' : '불이 약해요. 장작을 넣으세요', 1];
    if (g.state === 'high') return ['불이 너무 세요. 잠시 기다리세요', 1]; if (idle >= 0) return [`${FOOD[g.sk[idle].k]} 꼬치를 불 옆에 끌어다 놓으세요`, 0]; if (g.pick) return ['나무가 보여요. 눌러서 주우세요', 0]; return ['딱 좋아요! 이대로 지키세요', 0];
  }
  // 꼬치: 접시(왼쪽 위)에서 불 옆으로 끌어다 꽂는다. 불과의 거리가 굽는 세기가 된다
  let sk = [], hold = null; const SZ = 78;
  function skewers() { $('c-sk').innerHTML = ''; sk = g.sk.map((d, i) => { const e = document.createElement('button'); e.className = 'sk'; e.dataset.i = i; e.innerHTML = '<span class="fd"></span><em></em>'; $('c-sk').append(e); return { e, x: 0, y: 0, key: '' }; }); sk.forEach((_, i) => plate(i)); }
  const plate = i => { sk[i].x = 12 + SZ / 2 + i * (SZ + 4); sk[i].y = 148; };
  const nearOf = (x, y) => { const { cx, cy, U } = api.geo(); return 1 - (Math.hypot(x - cx, (y - (cy - U * .55)) * .8) - U * .55) / (U * 1.35); };
  $('c-sk').addEventListener('pointerdown', e => { const b = e.target.closest('.sk'); if (!b || paused || g.over || hold) return; e.preventDefault(); Snd.on(); const i = +b.dataset.i; if (g.sk[i].wait > 0) return; hold = { i, id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
  addEventListener('pointermove', e => { if (!hold || e.pointerId !== hold.id) return; if (!hold.on && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 8) return; hold.on = true; const q = sk[hold.i]; q.x = e.clientX - api.geo().OX; q.y = e.clientY - 26; const n = nearOf(q.x, q.y); g.sk[hold.i].near = n > 0 ? Math.min(1, n) : null; $('c-near').hidden = false; draw(); });
  const let_go = e => { if (!hold || e.pointerId !== hold.id) return; const { i, on } = hold, d = g.sk[i], q = g.done(d); hold = null; $('c-near').hidden = true; if (paused || g.over) return;
    if (on && e.type === 'pointerup' && d.near != null) { const { cx, cy, U } = api.geo(), s = sk[i]; if (Math.abs(s.x - cx) < U * .55) s.x = cx + (s.x < cx ? -1 : 1) * U * .55; s.y = Math.min(s.y, cy + U * .1); g.hang(i, Math.max(.05, nearOf(s.x, s.y))); Snd.tone(240, .1, { v: .3, type: 'triangle' }); }
    else if (on || q !== 'raw') { const got = g.take2(i); plate(i); if (on && got === 'raw' && d.p > .05) api.pop('덜 익었어요. 다시 꽂으면 이어서 익어요'); } else api.pop(d.near == null ? '꼬치를 불 옆으로 끌어다 놓으세요' : '아직 덜 익었어요'); events(); draw(); };
  addEventListener('pointerup', let_go); addEventListener('pointercancel', let_go);
  const PR = {}; for (const [k, n] of [['thief', 'lantern']]) { const e = document.createElement('div'); e.className = 'pr ' + n; e.innerHTML = `<img src="img/${n}.webp" alt="">`; e.hidden = true; $('c-props').append(e); PR[k] = e; }
  function props() { const { cx, cy, U } = api.geo(); // 쓴 장비가 화면에 실제로 보인다
    const put = (k, x, y, w, h) => { const e = PR[k], on = g.shield[k] > 0; e.hidden = !on; if (!on) return; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${Math.min(1, g.shield[k] / 2)}`; };
    put('thief', cx + U * 1.28, cy - U * .95, U * .76, U * 1.1); }
  function draw() {
    $('c-n').textContent = `${g.night}번째 밤`; $('c-t').textContent = `아침까지 ${Math.max(0, Math.ceil(CFG.len - g.t))}초`; $('c-s').textContent = `${sv.score + g.score}점`; const w = $('c-w'); w.style.width = g.warm + '%'; w.style.background = g.warm < 35 ? '#ff5a4a' : '#ffb14a';
    const u = $('c-bar').children; u[0].style.left = pct(g.lo) + '%'; u[0].style.width = pct(g.hi) - pct(g.lo) + '%'; u[1].style.left = pct(f.heat) + '%'; u[1].style.background = g.state === 'good' ? '#fff' : '#ff6a4a';
    const [t, lv, k] = say(), e = $('c-say'); if (e.textContent !== t) e.textContent = t; e.className = lv === 1 ? 'bad' : lv === 2 ? 'gold' : ''; document.querySelectorAll('#c-gear button').forEach(b => b.classList.toggle('now', b.dataset.g === k));
    const sky = $('c-sky'), z = g.soon || g.now; sky.hidden = !z; if (z) { const n = z.k === 'rain' ? '비' : '센 바람', s = g.shield[z.k]; sky.textContent = s > 0 && g.now ? `${n}, 막는 중 ${Math.ceil(s)}초` : g.soon ? `${Math.ceil(z.at - g.t)}초 뒤 ${n}` : `${n} ${Math.ceil(z.at + z.len - g.t)}초`; }
    g.sk.forEach((d, i) => { const v = sk[i], b = v.e, z = g.done(d), st = d.wait > 0 ? 'wait' : d.near == null && !(hold && hold.i === i) ? 'plate' : z, cx = api.geo().cx, key = d.k + st + (d.near > .6) + (d.p > 0); cook(b, d.p); if (d.wait > 0 || d.near == null && !(hold && hold.i === i)) plate(i); b.style.transform = `translate(${v.x - SZ / 2}px,${v.y - SZ / 2}px)`; b.style.setProperty('--p', st === 'plate' && !d.p ? 0 : Math.min(1, d.p / CFG.burnt) * 100 + '%'); b.firstChild.classList.toggle('fl', v.x > cx);
      if (key !== v.key) { v.key = key; b.className = 'sk ' + st; if (v.k !== d.k) { v.k = d.k; b.firstChild.innerHTML = food(d.k); } cook(b, d.p); b.lastChild.textContent = { wait: '', plate: d.p > 0 ? '덜 익음' : FOOD[d.k], raw: d.near > .6 ? '센 불' : '은은한 불', golden: '지금!', burnt: '탔어요' }[st]; } });
    const th = $('c-thief'); th.hidden = !g.thief; if (g.thief) th.lastElementChild.textContent = `쫓기 ${Math.ceil(g.thief.t)}`; props(); const q = $('c-pick'); q.hidden = !g.pick; if (g.pick) { q.style.left = g.pick.side < 0 ? '4%' : 'auto'; q.style.right = g.pick.side > 0 ? '4%' : 'auto'; q.children[0].src = api.icon[g.pick.give]; }
  }
  const good = () => [0, 4, 7].forEach((n, i) => Snd.tone(523 * 2 ** (n / 12), .2, { at: i * .06, v: .2 }));
  function events() { for (const e of g.events.splice(0)) {
    if (e.k === 'soon') { Snd.tone(330, .2, { v: .2 }); Snd.tone(262, .3, { at: .16, v: .2 }); } if (e.k === 'golden') { Snd.tone(880, .12, { v: .22 }); Snd.tone(1175, .2, { at: .1, v: .22 }); } if (e.k === 'eat') { good(); api.pop('+100 · 온기 +10'); } if (e.k === 'thief') { Snd.tone(180, .16, { v: .3, type: 'square' }); Snd.tone(150, .2, { at: .2, v: .3, type: 'square' }); } if (e.k === 'shoo') { Snd.tone(500, .2, { to: 1200, v: .2 }); api.pop('너구리를 쫓았어요 +20'); } if (e.k === 'steal') { Snd.tone(300, .4, { to: 120, v: .25 }); api.pop(`너구리가 ${e.what}${e.what === '쪼갠 장작' ? '을' : '를'} 훔쳐 갔어요`); stock(); } if (e.k === 'trash') api.pop('까맣게 타서 버렸어요'); if (e.k === 'grab') { Snd.tone(300, .1, { v: .25, type: 'triangle' }); api.pop(e.give === 'log' ? '통나무 +1' : '쪼갠 장작 +1, 잔가지 +1'); stock(); }
    if (e.k === 'use') { Snd.tone(440, .15, { to: 700, v: .22 }); api.pop({ fan: '불이 살아났어요', tarp: `비를 ${CFG.shield}초 막아요`, screen: `바람을 ${CFG.shield}초 막아요`, axe: '쪼갠 장작 +3', kettle: '온기 +30', lantern: `너구리를 ${CFG.lantern}초 막아요` }[e.g]); if (e.g === 'fan') api.spark(40); gear(); stock(); }
    if (e.k === 'win') { good(); setTimeout(win, 2600); } if (e.k === 'lose') { Snd.tone(220, .6, { to: 90, v: .25 }); setTimeout(lose, 1600); }
  } }
  const sheet = h => { sh.innerHTML = `<div>${h}</div>`; sh.hidden = false; }, card = (k, n) => `<button class="gc" data-pick="${k}">${GI[k]}<span><b>${GEAR[k].name}${n ? ` <small>${GEAR[k].passive ? '하나 더' : `하룻밤 ${n}번 → ${n + 1}번`}</small>` : ' <small>새 장비</small>'}</b>${GEAR[k].say}</span></button>`;
  function win() {
    sv.score += g.score; sv.best = Math.max(sv.best, sv.score); const n = g.night, row = `<p>요리 ${g.cooked}개 +${g.cooked * 100} · 무사히 아침 +200 · 남은 온기 +${Math.round(g.warm) * 2}</p>`;
    if (n >= CFG.nights) { const s = sv.score; sv = { night: 1, gear: { fan: 1, tarp: 1, screen: 1 }, score: 0, best: sv.best }; store(); sheet(`<h2>7박 캠핑을 해냈어요!</h2>${row}<p class="big">${s}점</p><p>최고 ${sv.best}점</p><button class="go" id="c-a">처음부터 다시</button>`); $('c-a').onclick = ready; return; }
    sv.night = n + 1; store(); sheet(`<h2>${n}번째 밤을 버텼어요</h2>${row}<p>가져갈 장비를 하나 고르세요.</p>${g.choices().map(k => card(k, g.gear[k])).join('')}`); sh.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { const k = b.dataset.pick; sv.gear[k] = (sv.gear[k] || 0) + 1; store(); Snd.tone(660, .2, { v: .2 }); ready(); });
  }
  function lose() { sheet(`<h2>너무 추워서 철수했어요</h2><p>${g.night}번째 밤 ${Math.floor(g.t)}초까지 버텼어요. 불을 초록 칸에 두면 온기가 차요.</p><button class="go" id="c-a">이 밤 다시 하기</button><button class="go alt" id="c-b">첫날부터 다시</button>`); $('c-a').onclick = ready; $('c-b').onclick = () => { sv = { night: 1, gear: { fan: 1, tarp: 1, screen: 1 }, score: 0, best: sv.best }; store(); ready(); }; }
  function reset() { g = new Camp(f, { night: sv.night, gear: sv.gear, seed: Math.random() * 1e9 }); window.__c = g; api.place(); paused = true; last = ''; hold = null; gear(); stock(); skewers(); draw(); }
  function ready() { reset(); const n = sv.night, sky = [...new Set(g.sky.map(w => w.k === 'rain' ? '비' : '센 바람'))].join('와 ');
    sheet(n === 1 ? `<h2>아침까지 불을 지키세요</h2><ul><li><i style="background:#5fbf6a"></i>불 세기를 <b>초록 칸</b>에 두면 온기가 차요</li><li><i style="background:#ffb14a"></i><b>온기</b>가 0이 되면 철수해요</li><li><i style="background:#e2a55c"></i><b>꼬치</b>를 불 옆에 꽂고, 노릇할 때 누르면 +100점</li><li><i style="background:#8fb7e8"></i>비에는 <b>타프</b>, 바람에는 <b>바람막이</b>를 누르세요</li></ul><button class="go" id="c-a">첫 밤 시작</button>` : `<h2>${n}번째 밤</h2><p>오늘 날씨: ${sky}</p>${n === 2 ? '<p>오늘부터 <b>너구리</b>가 음식을 노려요. 나타나면 누르세요.</p>' : ''}<p>내 장비: ${Object.keys(sv.gear).map(k => `${GEAR[k].name} ${sv.gear[k]}${GEAR[k].passive ? '개' : '번'}`).join(', ')}</p><button class="go" id="c-a">밤 시작</button>`);
    $('c-a').onclick = () => { Snd.on(); sh.hidden = true; paused = false; }; }
  el.addEventListener('click', e => { if (!g || paused) return; const b = e.target.closest('button'); if (!b) return; Snd.on(); if (b.dataset.g) { const k = b.dataset.g; if (!g.use(k)) api.pop('오늘 밤에는 다 썼어요'); } else if (b.id === 'c-thief') g.shoo(); else if (b.id === 'c-pick') g.grab(); events(); draw(); });
  return {
    get on() { return !!g; }, get rain() { return g && g.now && g.now.k === 'rain' && !g.over ? (g.shield.rain ? .35 : .8) : 0; }, get sky() { const k = g && !g.over && g.now ? g.now.k : '', s = q => g ? Math.min(1, g.shield[q] / 1.2) : 0; return { rain: k === 'rain' ? .95 : 0, wind: k === 'wind' ? 1 : 0, tarp: s('rain'), wall: s('wind') }; }, get dawn() { return g ? g.t / CFG.len : 0; }, saved: () => sv.night,
    start() { document.body.classList.add('camping'); el.hidden = false; ready(); },
    take(t) { if (paused || g.over) return false; if (g.stock[t] <= 0) { api.pop('다 썼어요. 나타나는 나무를 주우세요'); return false; } return true; }, used(t) { g.take(t); stock(); },
    step(dt) { if (paused) return; g.step(dt); events(); if (g.warm < 30 && !g.over && (warn -= dt) <= 0) { warn = 1; Snd.tone(196, .12, { v: .15 }); } if (!g.over) draw(); }
  };
};
