// CAFEDAY 직접 제조 화면. 규칙과 저장은 day-core.js. 누르면 먼저 저장하고 그다음 움직인다(움직이는 도중 새로고침해도 마지막 단계부터)
{
const $ = i => document.getElementById(i), { Cafe, MENU, MILK, CUPS } = CafeDay, D = 'img/day/', g = window.__cafe = new Cafe({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) });
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let bought = false, busy = false, idle = 0, muted = false;
const NAME = { cup: '컵', shot: '샷', water: '물', milk: '우유' }, HELP = { cup: '먼저 컵을 놓아요', shot: '먼저 샷을 내려요', water: '물을 부어요', milk: '우유를 부어요', serve: '이제 건네요' };
const ICON = {
  cup: '<svg viewBox="0 0 32 26"><path d="M4 4h19v7a9 9 0 0 1-9 9h-1a9 9 0 0 1-9-9zM23 6h2a4 4 0 0 1 0 8h-3M9 24h10"/></svg>',
  shot: '<svg viewBox="0 0 32 26"><g fill="#6b3a20"><ellipse cx="21" cy="8.500" rx="7.500" ry="5.300" transform="rotate(28 21 8.500)"/><ellipse cx="11" cy="17.500" rx="7.500" ry="5.300" transform="rotate(-24 11 17.500)"/></g><path d="M15.500 5.500q5 .5 11 6.500M5 20q5-.5 12-5.500" stroke="#fff0d5" stroke-width="1.400"/></svg>',
  water: '<svg viewBox="0 0 32 26"><path d="M16 2c4.500 5.500 7 9 7 13a7 7 0 0 1-14 0c0-4 2.500-7.500 7-13z" fill="#cfe9f7"/><path d="M12.500 15.500a3.500 3.500 0 0 0 3 3.500" stroke-width="1.500"/></svg>',
  milk: '<svg viewBox="0 0 32 26"><path d="M13 2h6v5c0 2 3 3 3 6v9a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-9c0-3 3-4 3-6z" fill="#fff"/><path d="M10 14h12M13 5h6"/></svg>' };
const OK = '<svg viewBox="0 0 24 24"><path d="M5 13l5 5L20 6"/></svg>', COIN = '<svg class="coin" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="#c98a1c"/><circle cx="14" cy="13.300" r="12" fill="#f7c948"/><circle cx="14" cy="13.300" r="9.300" fill="#eeb52f"/><g fill="#fff0b8"><ellipse cx="14" cy="16.500" rx="4" ry="3.200"/><circle cx="8.800" cy="13" r="1.700"/><circle cx="12" cy="10" r="1.800"/><circle cx="16" cy="10" r="1.800"/><circle cx="19.200" cy="13" r="1.700"/></g></svg>';
const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.500h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17h2"/></svg>';
const head = () => `<span class="pill day">${CAL}${g.d.day}일차</span><span class="gap"></span>${BGM.button}<span class="pill dark" aria-label="가진 코인 ${g.d.coins}">${COIN}<span class="wallet">${g.d.coins}</span></span>`;
const pic = (n, cls, x, y, z, more = '') => `<img src="${D}${n}.webp" alt="" class="${cls}" style="--x:${x};--y:${y};--z:${z}" ${more}>`;

// ---------- 컵과 액체. 04 시안의 컵 그림(512 좌표) 사이에 물감 층을 끼운다
const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`;
const SHOT = [[44, 18, 8], [196, 128, 62]], END = { ame: [[104, 52, 22], [205, 143, 78]], latte: [[202, 158, 112], [240, 220, 190]] }, LV = { shot: .2, full: .8 };
const cupArt = id => `<image href="${D}cup.webp" width="512" height="512"/><g class="liq" style="display:none"><clipPath id="${id}"><path/></clipPath><path class="body"/><g clip-path="url(#${id})" class="swirl"></g><ellipse class="top" cx="216"/><ellipse class="in" cx="216"/></g><g class="over" style="display:none"><image href="${D}cup.webp" width="512" height="512" opacity=".17"/><path d="M96 150L104 372" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".3"/><path d="M334 160L328 366" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".28"/><g fill="#d9a441"><ellipse cx="212" cy="244" rx="20" ry="14.500"/><ellipse cx="189" cy="229" rx="6.500" ry="8.500"/><ellipse cx="204" cy="216" rx="6.500" ry="9"/><ellipse cx="221" cy="216" rx="6.500" ry="9"/><ellipse cx="236" cy="229" rx="6.500" ry="8.500"/></g></g>`;
function fill(root, lv, menu, t) { // lv 높이 0~1 · t 0이면 샷, 1이면 완성 색
  const q = root.querySelector('.liq'); q.style.display = root.querySelector('.over').style.display = lv > .002 ? '' : 'none'; if (lv <= .002) return 0;
  const y = 408 - 283 * lv, rx = 137 + 9 * lv, ry = Math.min(29, 12 + 95 * lv), d = `M${216 - rx} ${y}L82 380Q86 406 130 411Q216 422 302 411Q346 406 350 380L${216 + rx} ${y}A${rx} ${ry} 0 0 1 ${216 - rx} ${y}Z`, e = END[menu];
  q.querySelector('clipPath path').setAttribute('d', d); const b = q.querySelector('.body'), top = q.querySelector('.top'), inn = q.querySelector('.in'); b.setAttribute('d', d); b.setAttribute('fill', mix(SHOT[0], e[0], t)); top.setAttribute('cy', y); top.setAttribute('rx', rx); top.setAttribute('ry', ry); top.setAttribute('fill', mix(SHOT[1], e[1], t)); inn.setAttribute('cy', y + 1); inn.setAttribute('rx', rx * .86); inn.setAttribute('ry', ry * .74); inn.setAttribute('fill', menu === 'latte' ? mix([176, 108, 50], [250, 238, 218], t) : mix([176, 108, 50], [140, 78, 36], t)); return y;
}
function swirl(root, menu, t) { // 물이나 우유가 퍼지는 모습: 처음엔 또렷하고 섞이면 사라진다
  const s = root.querySelector('.swirl'), a = Math.sin(Math.PI * Math.min(1, t)) * (menu === 'latte' ? .85 : .3); s.innerHTML = a < .02 ? '' : [0, 1, 2, 3, 4].map(i => `<ellipse cx="${216 + Math.sin(i * 2.4 + t * 5) * (30 + 70 * t)}" cy="${392 - i * 30 * t - 90 * t * (i % 2)}" rx="${34 + 50 * t + i * 5}" ry="${16 + 26 * t}" fill="${menu === 'latte' ? '#fffaf0' : '#d79a5c'}" opacity="${a * (1 - i * .13)}"/>`).join('');
}
const done = (menu, id) => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); t.setAttribute('viewBox', '50 58 446 400'); t.innerHTML = cupArt(id); fill(t, LV.full, menu, 1); return t.outerHTML; };

// ---------- 머신
const C = { x: 133.2, y: 158, s: .25 }, NOZ = 187.2, SPOT = { water: { img: 'water', tip: [71, 98], rest: [320, 239], s: .168, to: [212, 163], a: -48 }, milk: { img: 'milk_open', tip: [256, 126], rest: [36, 91], s: .2, to: [163, 160], a: 104 } };
const T = (o, x, y, a = 0) => `translate(${x} ${y}) rotate(${a}) scale(${o.s}) translate(${-o.tip[0]} ${-o.tip[1]})`;
function station() {
  const m = g.d.milk; $('st').innerHTML = `<image href="${D}machine.webp" x="69" y="4" width="252" height="319.200"/>
  <g role="button" tabindex="0" data-tool="shot" aria-label="머신, 샷"><rect x="72" y="4" width="238" height="164" fill="transparent"/></g>
  ${m ? '<path d="M0 163h72v7H0z" fill="#b87b45"/><path d="M0 170h72v4H0z" fill="#6f4124"/>' : ''}
  <g role="button" tabindex="0" data-tool="cup" aria-label="컵"><rect x="-6" y="${m ? 180 : 170}" width="78" height="${m ? 132 : 142}" fill="transparent"/><g class="g"><image href="${D}cup.webp" x="2" y="${m ? 184 : 176}" width="77" height="77"/><image href="${D}cup.webp" x="2" y="236" width="77" height="77"/></g></g>
  <g role="button" tabindex="0" data-tool="water" aria-label="물"><rect x="320" y="225" width="72" height="88" fill="transparent"/><g class="g"><image id="i-water" href="${D}water.webp" width="512" height="512" transform="${T(SPOT.water, ...SPOT.water.rest)}"/></g></g>
  ${m ? `<g role="button" tabindex="0" data-tool="milk" aria-label="우유"><rect x="0" y="50" width="70" height="116" fill="transparent"/><g class="g"><image id="i-milk" href="${D}milk.webp" width="512" height="512" transform="${T(SPOT.milk, ...SPOT.milk.rest)}"/></g></g>` : ''}
  <rect id="flow" width="0" height="0" rx="2"/><g id="cup" transform="translate(${C.x} ${C.y}) scale(${C.s})">${cupArt('ck')}</g><g id="pour"></g><g id="steam" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0"><path d="M176 172q-7-9 0-17t0-15"/><path d="M196 172q7-9 0-17t0-15"/></g>`;
}
const cupAt = (x, y, s, o = 1) => { $('cup').setAttribute('transform', `translate(${x} ${y}) scale(${s})`); $('cup').style.opacity = o; };
function pose() { const { step } = g.d, menu = g.order.menu, r = $('cup'); cupAt(C.x, C.y, C.s, step ? 1 : 0); r.style.display = step ? '' : 'none'; fill(r, step < 2 ? 0 : step < 3 ? LV.shot : LV.full, menu, step < 3 ? 0 : 1); swirl(r, menu, 1); $('steam').setAttribute('opacity', step === 3 ? .55 : 0); $('flow').setAttribute('width', 0); }
const run = (ms, fn) => new Promise(r => { const t0 = performance.now(), d = calm ? 40 : ms; let end = false; const stop = () => { if (!end) { end = true; fn(1); r(); } }; const f = n => { if (end) return; const t = Math.min(1, Math.max(0, (n - t0) / d)); t >= 1 ? stop() : (fn(t), requestAnimationFrame(f)); }; requestAnimationFrame(f); setTimeout(stop, d + 400); }); // 화면이 가려져 그림이 멈춰도 끝은 난다
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, flow = (x, y0, y1, w, c) => { const f = $('flow'); f.setAttribute('x', x - w / 2); f.setAttribute('y', y0); f.setAttribute('width', y1 > y0 ? w : 0); f.setAttribute('height', Math.max(0, y1 - y0)); f.setAttribute('fill', c); }, surf = y => C.y + y * C.s;
const ACT = {
  async cup() { $('cup').style.display = ''; fill($('cup'), 0, 'ame', 0); Snd.tone(900, .08, { v: .14 }); await run(520, t => { const e = ease(t); cupAt(lerp(2, C.x, e), lerp(236, C.y, e) - Math.sin(e * Math.PI) * 34, lerp(.15, C.s, e)); }); Snd.tone(1320, .14, { v: .16 }); Snd.tone(1760, .1, { at: .03, v: .07 }); },
  async shot() { Snd.noise(1.5, { type: 'bandpass', f: 420, v: .3, p: .6 }); await run(1300, t => { const l = Math.max(0, (t - .12) / .8), y = fill($('cup'), Math.min(1, l) * LV.shot, 'ame', 0); flow(NOZ + Math.sin(t * 40) * .25, 166, t > .94 ? 0 : t < .12 ? lerp(166, 258, t / .12) : surf(y || 405) + 2, 3.6, '#7a3b16'); }); flow(0, 0, 0, 0, '#000'); },
  async pour(k, menu) {
    const o = SPOT[k], src = $('i-' + k), im = src.cloneNode(); im.removeAttribute('id'); im.setAttribute('href', D + o.img + '.webp'); $('pour').append(im); src.style.opacity = 0; const go = e => im.setAttribute('transform', T(o, lerp(o.rest[0], o.to[0], e), lerp(o.rest[1], o.to[1], e) - Math.sin(e * Math.PI) * 22, o.a * Math.max(0, e * 1.5 - .5)));
    await run(430, t => go(ease(t))); Snd.noise(1.2, { type: 'bandpass', f: k === 'milk' ? 700 : 1300, v: .2, p: .7 });
    await run(1350, t => { const e = Math.min(1, t / .9), y = fill($('cup'), lerp(LV.shot, LV.full, e), menu, menu === 'latte' ? Math.max(0, e * 1.3 - .3) : e); swirl($('cup'), menu, t); flow(o.to[0] + (k === 'milk' ? 1.5 : -1.5), o.to[1], t > .92 ? 0 : surf(y) + 2, k === 'milk' ? 5 : 4.5, k === 'milk' ? '#fffaf0' : '#cfeaf8d0'); });
    flow(0, 0, 0, 0, '#000'); await run(360, t => go(1 - ease(t))); im.remove(); src.style.opacity = '';
  }
};
const lock = on => { busy = on; on ? $('serve').dataset.busy = 1 : delete $('serve').dataset.busy; };
async function use(tool) {
  if (busy || g.d.phase !== 'serve') return; Snd.on(); idle = 0; const menu = g.order.menu; if (!g.use(tool)) return nudge();
  $('say').classList.remove('on'); lock(true); hint(false); marks(true); await (ACT[tool] ? ACT[tool]() : ACT.pour(tool, menu)); lock(false); pose(); marks(); if (g.next === 'serve') Snd.tone(1046, .3, { v: .16 }); if (g.first) hint(true);
}
let sayT; function say(s) { const e = $('say'); e.textContent = s; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 1900); }
function nudge() { say(HELP[g.next]); Snd.tone(260, .1, { v: .12 }); hint(true); }
// 지금 할 도구 하나만 밝힌다
function hint(on) { document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); if (!on || g.d.phase !== 'serve') return; const n = g.next; if (n === 'serve') return $('give').classList.add('lit'); $('tools').querySelector(`[data-tool=${n}]`).classList.add('lit'); $('st').querySelector(n === 'shot' ? 'image' : `[data-tool=${n}] .g`).classList.add('lit'); }
const TOOLS = () => ['cup', 'shot', 'water', ...(g.d.milk ? ['milk'] : [])];
function marks(run) { const o = g.order, n = g.d.step; $('tools').querySelectorAll('.tool').forEach(b => { const i = o.steps.indexOf(b.dataset.tool), ok = i >= 0 && i < n; b.classList.toggle('did', ok); b.setAttribute('aria-label', NAME[b.dataset.tool] + (ok ? ' 완료' : '')); }); $('give').classList.toggle('ready', g.next === 'serve' && !run); }

// ---------- 손님
const seat = who => { const c = 'var(--c)', im = (n, x, w, b, cls = '') => `<img class="${cls}" src="${n}" alt="" style="left:calc(${x}cqw - ${c}*${w / 2});width:calc(${c}*${w});bottom:calc(${c}*${b})">`, paw = (n, x, w, d) => `<img class="paw" src="${D}${n}_paw.webp" alt="" style="left:calc(${x}cqw + ${c}*${d});width:calc(${c}*${w})">`, P = document.body.classList.contains('wide') ? [38, 74] : [27, 55];
  if (who === 'pair') return { cats: im(D + 'siru_wait.webp', P[0], .95, -.3, 's w') + im(D + 'siru_happy.webp', P[0], .9, -.3, 's h') + im(D + 'haru_wait.webp', P[1], .45, -.1, 'w') + im(D + 'haru_happy.webp', P[1], .485, -.1, 'h'), paws: paw('siru', P[0], .15, -.22) + paw('siru', P[0], .15, .03) + paw('haru', P[1], .085, -.055) + paw('haru', P[1], .085, .06).replace('class="paw"', 'class="paw w"') };
  return { cats: im(`img/who_${who === 'cheese' ? 'granny' : 'cat'}.webp`, (P[0] + P[1]) / 2, who === 'cheese' ? .86 : .9, 0), paws: '' }; };
const LOVE = '<svg id="love" viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z" fill="#e8687c" stroke="#fff" stroke-width="1.500"/></svg>';
function guest(o, into) { const s = seat(o.who); $('guest').className = ''; $('guest').innerHTML = `<div class="seat">${s.cats}</div>${s.paws}<div id="sill"></div>${LOVE}<div id="note"><b>${o.name}</b>${done(o.menu, 'cn')}</div>`; $('guest').setAttribute('aria-label', `${o.who === 'pair' ? '시루와 하루' : o.who === 'cheese' ? '치즈 고양이' : '삼색 고양이'}, ${o.name} 한 잔`); mood(false); if (into) { void $('guest').offsetWidth; $('guest').classList.add('in'); } }
function mood(happy) { $('guest').classList.toggle('happy', happy); $('guest').querySelectorAll('.w').forEach(e => e.hidden = happy); $('guest').querySelectorAll('.h').forEach(e => e.hidden = !happy); }
function wallet() { document.querySelectorAll('.wallet').forEach(e => e.textContent = g.d.coins); }
async function give() {
  if (busy || g.d.phase !== 'serve') return; Snd.on(); idle = 0; const r = g.serve(); if (!r) return nudge(); // 저장은 여기서 한 번만 된다
  lock(true); hint(false); $('steam').setAttribute('opacity', 0); $('give').classList.remove('ready'); await run(480, t => { const e = ease(t); cupAt(C.x, C.y - 190 * e, C.s, 1 - Math.max(0, e * 2 - 1)); });
  mood(true); [0, 4, 7, 12].forEach((n, i) => Snd.tone(523 * 2 ** (n / 12), .25, { at: i * .08, v: .18 })); $('love').animate([{ opacity: 0, transform: 'translateY(26px) scale(.5)' }, { opacity: 1, transform: 'none', offset: .3 }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 1400 });
  const a = $('guest').getBoundingClientRect(), z = $('serve').querySelector('.wallet').getBoundingClientRect(), q = document.body.getBoundingClientRect().left, f = document.createElement('div'); f.className = 'fly'; f.innerHTML = COIN + '+' + r.pay; $('serve').append(f); const p = (x, y) => `translate(${x - q}px,${y}px)`;
  f.animate([{ transform: p(a.left + a.width * .4, a.bottom - 40), opacity: 0 }, { transform: p(a.left + a.width * .4, a.bottom - 80), opacity: 1, offset: .25 }, { transform: p(z.left - 40, z.top), opacity: 1 }], { duration: calm ? 200 : 900, easing: 'ease-in', fill: 'both' }); await new Promise(k => setTimeout(k, calm ? 250 : 900)); f.remove(); wallet(); Snd.tone(1568, .16, { v: .16 }); await new Promise(k => setTimeout(k, calm ? 300 : 750)); lock(false);
  if (r.last) return show(); serving(true);
}
function serving(into) { station(); guest(g.order, into); $('tools').innerHTML = TOOLS().map(k => `<button class="tool" data-tool="${k}">${ICON[k]}<span>${NAME[k]}</span><em>${OK}</em></button>`).join(''); pose(); marks(); idle = 0; hint(g.first); }

// ---------- 문 여는 화면과 마감
function front() {
  const wide = document.body.classList.contains('wide'), go = '<button class="big" id="open">영업 시작</button>', art = wide // 가로는 넓은 가게 안 그림에 앉힌다
    ? `<div class="hall"><h1 id="sign">${ICON.cup}CAFEDAY</h1><div class="duo">${pic('siru_wait', 'sh', 0, 0, 0)}${pic('haru_wait', 'sh', 0, 0, 0)}</div>${go}</div>`
    : `<div class="back" style="background-image:url(${D}front.jpg)"></div><div class="art" style="background-image:url(${D}front.jpg)"><h1 id="sign">CAFEDAY</h1>${pic('siru_wait', 'foot sh', 104, 648, 206)}${pic('haru_wait', 'foot sh', 328, 645, 84)}${go}</div>`;
  $('front').innerHTML = `${art}<div class="head">${g.d.day > 1 || g.d.coins ? head() : `<span class="gap"></span>${BGM.button}`}</div><a id="puzzle" href="puzzle.html">블록 퍼즐</a>`;
  $('open').onclick = () => { if (!g.start()) return; Snd.on(); BGM.start(); Snd.tone(1046, .3, { v: .18 }); Snd.tone(1318, .4, { at: .12, v: .18 }); show(true); };
}
// 창턱의 하루: 고개만 → 앞발 → 올라앉기 → 나란히 잠
const PERCH = {
  low: () => peek(104), paws: () => peek(68) + [177, 201].map(x => pic('haru_paw', 'foot sh', x, 304, 20)).join(''),
  sit: () => pic('haru_wait', 'foot sh', 140, 290, 78), nap: () => pic('haru_sleep', 'foot sh', 118, 292, 118) };
const peek = down => `<div class="clip at" style="--x:140;--y:150;--z:110;height:calc(139*var(--a))"><img src="${D}haru_wait.webp" alt="" style="width:calc(94*var(--a));margin:calc(${139 - 143 + down - 10}*var(--a)) auto 0"></div>`;
function closing() {
  const d = g.d, can = !d.milk; $('close').innerHTML = `<div class="back" style="background-image:url(${D}close.jpg)"></div><div class="art" data-perch="${g.perch}" style="background-image:url(${D}close.jpg)">${PERCH[g.perch]()}${pic('siru_sleep', 'foot sh', 222, 294, 232)}</div><div class="desk ${d.milk && bought ? 'got' : ''}">
    <div id="paper"><h2>영업 마감</h2><p>${ICON.cup.replace('<svg', '<svg fill="none" stroke="#452a20" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"')}${d.sold}잔</p><p>${COIN}+${d.sold * CafeDay.PRICE}</p>${g.perch === 'sit' ? '<small>어제는 앞발만 닿던 곳에,<br>오늘은 하루가 앉았다.</small>' : ''}</div>
    ${can ? `<div id="item"><img src="${D}milk.webp" alt=""><span>우유</span><span>${COIN}${MILK}</span></div><button class="big" id="buy" ${g.canBuy ? '' : 'disabled'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h3l3 11h10l3-8H6"/><circle cx="9" cy="19" r="1.500"/><circle cx="17" cy="19" r="1.500"/></svg>우유 사기</button>` : ''}
    ${!can && bought ? `<div id="item"><img src="${D}milk.webp" alt=""><span>우유</span><span style="color:var(--ok)">✓</span></div>` : ''}<button class="big ${can ? 'alt' : 'big1'}" id="next">다음 날 ›</button></div><div class="head">${head()}</div>`;
  if ($('buy')) $('buy').onclick = () => { if (!g.buy()) return; Snd.on(); bought = true; [0, 7, 12].forEach((n, i) => Snd.tone(659 * 2 ** (n / 12), .2, { at: i * .07, v: .18 })); show(); };
  $('next').onclick = () => { if (!g.tomorrow()) return; bought = false; Snd.on(); Snd.tone(784, .2, { v: .16 }); show(); };
}
function fitArt() { const w = document.body.clientWidth, h = document.body.clientHeight, side = w / h > .62, a = side ? h / 1024 : Math.max(w / 507, h / 1024), wide = w > h * 1.05, was = document.body.classList.contains('wide'); document.body.style.setProperty('--a', a + 'px'); document.body.classList.toggle('side', side); document.body.classList.toggle('short', !side && h < 955 * a); document.body.classList.toggle('wide', wide); return was !== wide; }
function show(into) {
  const p = g.d.phase; fitArt(); $('front').innerHTML = $('close').innerHTML = $('serve').querySelector('.head').innerHTML = ''; /* 소리 단추는 보이는 화면에 하나만 */ for (const k of ['front', 'serve', 'close']) $(k).hidden = k !== (p === 'closed' ? 'close' : p); if (p === 'front') front(); else if (p === 'closed') closing(); else { $('serve').querySelector('.head').innerHTML = head(); serving(into); } BGM.show(); quiet();
}
// 음표 단추 하나로 음악과 효과음을 함께 끄고 켠다
function quiet() { const b = document.querySelector('.scr:not([hidden]) .music'); if (!b) return; const off = b.getAttribute('aria-pressed') === 'false'; if (off !== Snd.muted) Snd.toggle(); b.setAttribute('aria-label', '소리'); }
document.addEventListener('click', e => { if (e.target.closest('.music')) setTimeout(quiet); });
$('tools').addEventListener('click', e => { const b = e.target.closest('.tool'); if (b) use(b.dataset.tool); });
$('st').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (!b) return; if (e.detail) b.blur(); use(b.dataset.tool); });
$('st').addEventListener('keydown', e => { const b = e.target.closest('[data-tool]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) use(b.dataset.tool); } });
$('give').onclick = give; addEventListener('pointerdown', () => { idle = 0; if (g.d.phase === 'serve') BGM.start(); });
setInterval(() => { if (g.d.phase !== 'serve' || busy || document.hidden) return; if (++idle === 4) hint(true); }, 1000);
addEventListener('resize', () => { if (!fitArt() || busy) return; g.d.phase === 'serve' ? guest(g.order) : show(); });
for (const n of ['siru_happy', 'haru_happy', 'siru_sleep', 'haru_sleep', 'milk', 'milk_open', 'close', 'water', 'cup', 'machine']) new Image().src = D + n + (n === 'close' ? '.jpg' : '.webp');
show();
}
