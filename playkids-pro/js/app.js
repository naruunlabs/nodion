
import { KIDS_GAMES, createKidsGame } from './games.js?v=0102b';
import { KidsVision, W, H, PCOL } from './vision.js?v=0102b';
import { createTags, createGather } from './crew.js?v=0102b';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';
import { createPicker } from './pick.js?v=0102b';
import { startLicense, LOCAL } from './license.js?v=1225a';

const state = { age: 4, mode: 'auto' };
try { localStorage.removeItem('naruunplay.kids.v2'); } catch (e) {}

const $ = id => document.getElementById(id);
const uiLayer = $('uiLayer'), fxCv = $('fxCanvas'), fg = fxCv.getContext('2d');
const vision = new KidsVision($('video')), crew = vision.crew;
const tags = createTags($('tagLayer'), crew, PCOL);

let view = { s: 1, ox: 0, oy: 0 };
function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  uiLayer.style.transform = `translate(-50%,-50%) scale(${s})`;
  const dpr = window.devicePixelRatio || 1;
  fxCv.width = Math.round(innerWidth * dpr); fxCv.height = Math.round(innerHeight * dpr);
  view = { s: s * dpr, ox: (innerWidth - W * s) / 2 * dpr, oy: (innerHeight - H * s) / 2 * dpr };
}
addEventListener('resize', resize); resize();

let picker = null;
const RESULT_S = 6;

let stars = [];
function burst(x, y) {
  const cols = ['#FACC15', '#FF7A2F', '#34D399', '#38BDF8', '#F472B6'];
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * 2 * i / 22 + Math.random() * 0.25, v = 180 + Math.random() * 260;
    stars.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, r: 9 + Math.random() * 9, col: cols[i % cols.length], t: 0, rot: Math.random() * 6 });
  }
}

function word(name, x = W / 2, y = 320, w = 420) {
  const el = document.createElement('img');
  el.className = 'w-pop'; el.src = `./img/ui/w_${name}.webp`; el.alt = '';
  el.style.cssText = `left:${Math.max(w / 2 + 12, Math.min(W - w / 2 - 12, x))}px;top:${y}px;width:${w}px`;
  $('wordLayer').appendChild(el); setTimeout(() => el.remove(), 1500);
}

function scene(id) {
  const st = $('stage'); if (st.dataset.sc === id) return; st.dataset.sc = id;
  for (const el of st.querySelectorAll('.fr')) el.style.setProperty('--im', `url("${new URL(`./img/ui/fr_${id}_${el.classList.contains('b') ? 'bot' : 'top'}.webp`, location.href)}")`);
}

const app = { phase: 'attract', t: 0, st: 0, presentT: 0, absentT: 0, gi: -1, game: null, paused: false, gather: null };

function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200); }

function buildCards() {
  picker = createPicker({
    games: KIDS_GAMES, wrap: $('selectWrap'), vision,
    art: G => `<img class="bg" src="./img/card_${G.id}.jpg" alt="" draggable="false"><img class="tt t-${G.id}" src="./img/ui/t_${G.id}.webp" alt="" draggable="false">`,
    icons: ['<div class="si"><img class="c" src="./img/card_fruits.jpg" alt=""><i class="paw"></i></div>', '<div class="si"><i class="slot"></i><img class="c mv" src="./img/card_fruits.jpg" alt=""><i class="paw mv"></i></div>', '<div class="si"><img class="pal" src="./img/ui/p_tree.webp" alt=""></div>'],
    onGrab: () => sfx.pop(), onPut: at => { sfx.star(); burst(at.x, at.y); },
    say: G => speak(`${G.name}! 한 손을 번쩍 들면 시작해요!`, { priority: true }),
    onStart: startGame,
    size4: { w: 256, h: 150, ys: [192, 410] }, size6: { w: 216, h: 122, ys: [168, 326, 484] }
  });
  if (LOCAL) window.KP = { vision, app, picker, crew, state, tags, go, startGame };
}

function go(ph) {
  app.phase = ph; app.st = app.t; app.paused = false;
  $('selectWrap').classList.toggle('on', ph === 'attract' || ph === 'select');
  $('playWrap').classList.toggle('on', ph === 'play' || ph === 'count');
  $('gatherWrap').classList.toggle('on', ph === 'gather');
  $('centerOv').classList.toggle('on', ph === 'count' || ph === 'result');
  scene(ph === 'attract' || ph === 'select' ? 'animals' : KIDS_GAMES[app.gi].id);
  document.body.dataset.ph = ph; dock(false);
  if (ph === 'attract' || ph === 'select') {
    $('wordLayer').innerHTML = '';
    app.game = null; app.gather = null; crew.release(); tags.clear(); $('playWrap').innerHTML = ''; $('centerOv').innerHTML = '';
    $('selectTop').textContent = ph === 'attract' ? '카메라 앞에 서 주세요!' : '하고 싶은 놀이를 가운데로 가져와요!';
    picker?.reset();
  }
  const inPlay = ph === 'play' || ph === 'count', wait = ph === 'gather';
  $('dkPause').hidden = !inPlay; $('dkHint').hidden = ph !== 'play'; $('dkSkip').hidden = ph !== 'play'; $('dkAll').hidden = !wait; $('dkExit').hidden = !inPlay && !wait && ph !== 'result';
  $('dkPause').textContent = '쉬기';
}

function startGame(idx, at = { x: W / 2, y: 330 }) {
  unlock(); app.gi = idx; sfx.go(); burst(at.x, at.y);
  if (crew.locked) crew.release();
  tags.clear();
  const seen = crew.list();
  if (state.mode === 'group') { begin(); return; }
  if (!seen.length) { crew.lockEmpty(); begin(); return; }
  if (seen.length === 1 && crew.list(true).length === 1) { crew.lock(seen); begin(); return; }
  app.gather = createGather({
    crew, tags, max: 3, measure: false, wait: 7, say: '손을 번쩍!',
    onReady: k => { sfx.pop(); burst(k.cx, Math.max(170, k.sy - k.size * 1.5)); },
    onDone: ks => { crew.lock(ks); begin(); }
  });
  $('gatherTitle').src = `./img/ui/t_${KIDS_GAMES[idx].id}.webp`; $('gatherTitle').alt = KIDS_GAMES[idx].name;
  go('gather'); speak('같이 놀 친구는 손을 번쩍 들어요!', { priority: true });
}
function begin() {
  const G = KIDS_GAMES[app.gi];
  app.gather = null;
  const m = state.mode === 'group' ? 'group' : crew.team.length >= 2 ? 'multi' : 'solo';
  $('playWrap').innerHTML = '';
  app.game = createKidsGame(G.id, { age: state.age, mode: m, crew, tags, vision, ui: $('playWrap'), burst, word });
  sfx.go(); go('count'); renderDrawer();
  $('centerOv').innerHTML = `<div class="count"><div class="c-sign"><b id="cdN">3</b></div><img class="c-title" src="./img/ui/t_${G.id}.webp" alt="${G.name}"></div>`;
}

function finishGame() {
  const G = KIDS_GAMES[app.gi], r = app.game.result(), many = crew.team.length > 1;
  sfx.star(); burst(W / 2 - 180, 260); burst(W / 2 + 180, 260);
  speak(many ? '모두 참 잘했어요!' : '참 잘했어요!', { priority: true });
  go('result');
  $('centerOv').innerHTML = `
    <div class="res-box">
      <img class="res-word" src="./img/ui/w_${many ? 'all' : 'good'}.webp" alt="${many ? '모두 해냈어요!' : '참 잘했어요!'}">
      <div class="res-star">${'<img src="./img/ui/star.webp" alt="">'.repeat(3)}</div>
      <p>${r.summary}</p>
      <div class="res-cd"><i style="animation-duration:${RESULT_S}s"></i></div>
      <small id="resCd">${RESULT_S}초 뒤 놀이 고르기로 돌아가요</small>
      <img class="res-medal" src="./img/ui/medal.webp" alt="">
      <img class="res-pal" src="./img/ui/p_giraffe.webp" alt="">
    </div>
  `;
  tags.clear();
}

function update(dt, t) {
  const nP = vision.playerCount;
  $('statusChip').hidden = app.phase !== 'attract' && app.phase !== 'select';
  $('statusChip').textContent = nP ? `${nP}명 함께` : '어서 와요!';
  for (const q of stars) { q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += 5 * dt; }
  stars = stars.filter(q => q.t < 0.95);

  if (app.phase === 'attract') {
    if (nP > 0) {
      app.presentT += dt;
      if (app.presentT > 0.6) { app.presentT = 0; go('select'); sfx.pop(); speak('반가워요! 하고 싶은 놀이 카드를 가운데로 가져와 보세요!', { priority: true }); }
    } else app.presentT = 0;
  } else if (app.phase === 'select') {
    if (nP === 0) { app.absentT += dt; if (app.absentT > 6) { app.absentT = 0; go('attract'); } } else app.absentT = 0;
    picker.update(dt, true);
  } else if (app.phase === 'gather') {
    app.gather?.update(dt);
    const l = app.gather?.left; if (app.gather) $('gatherCd').textContent = l == null ? '손을 든 친구만 함께해요' : `${Math.ceil(l)}초 뒤에 시작해요`;
    if (nP === 0) { app.absentT += dt; if (app.absentT > 8) { app.absentT = 0; go('attract'); } } else app.absentT = 0;
  } else if (app.phase === 'count') {
    const left = 3 - (t - app.st);
    const el = $('cdN'); if (el) el.textContent = String(Math.max(1, Math.ceil(left)));
    if (left <= 0) { sfx.go(); go('play'); word('go', W / 2, 330, 460); }
  } else if (app.phase === 'play') {
    if (!app.paused && app.game) { app.game.update(dt, t); if (app.game.done) finishGame(); }
  } else if (app.phase === 'result') {
    const left = Math.max(0, Math.ceil(RESULT_S - (t - app.st)));
    const el = $('resCd'); if (el) el.textContent = `${left}초 뒤 놀이 고르기로 돌아가요`;
    if (t - app.st >= RESULT_S) go(nP > 0 ? 'select' : 'attract');
  }
}

function drawFx(t) {
  fg.setTransform(1, 0, 0, 1, 0, 0);
  fg.clearRect(0, 0, fxCv.width, fxCv.height);
  fg.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  if (app.phase !== 'attract' && app.phase !== 'result') { vision.drawBones(fg); if (app.phase !== 'gather') vision.drawHands(fg, t); }
  for (const q of stars) {
    fg.save(); fg.globalAlpha = Math.max(0, 1 - q.t / 0.95); fg.translate(q.x, q.y); fg.rotate(q.rot);
    fg.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? q.r * 0.45 : q.r;
      i ? fg.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : fg.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    fg.closePath(); fg.shadowColor=q.col; fg.shadowBlur=10; fg.fillStyle = q.col; fg.fill(); fg.strokeStyle = '#fff'; fg.lineWidth = 2; fg.stroke();
    fg.restore();
  }
}

function renderDrawer() {
  $('fpsInfo').textContent = vision.camOn ? `지금 ${vision.playerCount}명 · 1초에 ${Math.round(crew.fps)}번 인식` : '카메라가 꺼져 있어요';
  $('dkVoice').textContent = voiceOn ? '음성 켜짐' : '음소거';
}

let dockT = 0;
function dock(on) { $('dock').classList.toggle('open', on); $('dkTog').setAttribute('aria-expanded', on); clearTimeout(dockT); if (on) dockT = setTimeout(() => dock(false), 8000); }
$('dkTog').onclick = () => dock(!$('dock').classList.contains('open'));
$('dkMore').addEventListener('pointerdown', () => dock(true));
$('dkMenu').onclick = () => { dock(false); renderDrawer(); $('drawerBg').classList.add('on'); };
$('drawerClose').onclick = () => $('drawerBg').classList.remove('on');
$('drawerBg').onclick = e => { if (e.target === $('drawerBg')) $('drawerBg').classList.remove('on'); };
$('dkAll').onclick = () => app.gather?.all();
$('dkPause').onclick = () => { app.paused = !app.paused; $('dkPause').textContent = app.paused ? '계속' : '쉬기'; };
$('dkHint').onclick = () => app.game?.hint();
$('dkSkip').onclick = () => app.game?.skip();
$('dkExit').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');
$('dkVoice').onclick = () => { unlock(); setVoice(!voiceOn); renderDrawer(); };
$('ageSeg').querySelectorAll('button').forEach(b => b.onclick = () => { state.age = +b.dataset.v; $('ageSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
$('modeSeg').querySelectorAll('button').forEach(b => b.onclick = () => { state.mode = b.dataset.v; $('modeSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderDrawer(); });
$('fsBtn').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); };

addEventListener('keydown', e => {
  if (locked) return;
  if ($('drawerBg').classList.contains('on')) return;
  if (e.code === 'Space' && app.phase === 'play') { e.preventDefault(); $('dkPause').click(); }
  else if (e.key === 'h' || e.key === 'H') $('dkHint').click();
  else if (e.key === 'n' || e.key === 'N') $('dkSkip').click();
  else if (e.key === 'Escape') $('dkExit').click();
  else if (/^[1-4]$/.test(e.key) && (app.phase === 'attract' || app.phase === 'select')) startGame(+e.key - 1);
});

let last = performance.now();
function frame(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; app.t = t;
  if (locked) { requestAnimationFrame(frame); return; }
  vision.update(now, dt);
  update(dt, t);
  tags.update(app.phase === 'gather' ? crew.list(true) : (app.phase === 'play' || app.phase === 'count') && crew.team.length > 1 && state.mode !== 'group' ? crew.team : [], dt);
  if (Math.floor(t) !== app.sec) { app.sec = Math.floor(t); if ($('drawerBg').classList.contains('on')) $('fpsInfo').textContent = `지금 ${vision.playerCount}명 · 1초에 ${Math.round(crew.fps)}번 인식`; }
  drawFx(t);
  requestAnimationFrame(frame);
}

buildCards();
renderDrawer();
scene('animals'); document.body.dataset.ph = 'attract';

addEventListener('load', () => {
  const ids = KIDS_GAMES.map(g => g.id);
  for (const n of [...ids.flatMap(i => [`t_${i}`, `fr_${i}_top`, `fr_${i}_bot`]), ...['apple', 'banana', 'grape', 'melon'].map(i => 'f_' + i), ...['giraffe', 'eagle', 'waist', 'heart', 'frog', 'tree'].map(i => 'p_' + i), ...['good', 'all', 'found', 'ice', 'arrive', 'go', 'ding', 'pop'].map(i => 'w_' + i), 'q1', 'q2', 'q3', 'q4', 'q5', 'ox_O', 'ox_X', 'king', 'basket', 'star', 'medal', 'sign_round', 'sign_wide']) new Image().src = `./img/ui/${n}.webp`;
});

let locked = true, looping = false;
function setLocked(on) {
  locked = on; $('boot').hidden = !on;
  for (const el of document.querySelectorAll('body > :not(#boot):not(script)')) el.inert = on;
}
function lockScreen(title, msg) {
  $('bootTitle').textContent = title; $('bootMsg').textContent = msg;
  if (locked) return;
  $('drawerBg').classList.remove('on'); vision.stopCamera(); go('attract');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  setLocked(true);
}
setLocked(true);
startLicense({
  gate: { box: $('gate'), input: $('gateKey'), button: $('gateBtn'), err: $('gateErr') },
  busy: () => !locked && !app.paused && (app.phase === 'count' || app.phase === 'play'),
  onNeedKey: () => { $('bootTitle').textContent = '라이선스 키를 입력해 주세요'; $('bootMsg').textContent = '처음 한 번만 입력하면 다음부터는 바로 시작됩니다.'; },
  onLock: () => lockScreen('지금은 이용할 수 없어요', '아래 안내를 확인해 주세요.'),
  onGrant: () => {
    setLocked(false);
    vision.startCamera().then(() => { if (locked) vision.stopCamera(); }).catch(() => toast(vision.err || '카메라를 허용해 주세요'));
    if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  }
});
