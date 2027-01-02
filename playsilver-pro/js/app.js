
import { SILVER_GAMES, createSilverGame } from './games.js?v=0102b';
import { SilverVision, W, H, PCOL } from './vision.js?v=0102b';
import { createTags, createGather } from './crew.js?v=0102b';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';
import { createPicker } from './pick.js?v=0102b';
import { startLicense, LOCAL } from './license.js?v=1225a';

const STORE_KEY = 'naruunplay.silver.v3';
const state = {
  theme: 'bright',
  posture: 'seated', speed: 'slow', mode: 'auto'
};
try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) for (const k in state) if (sv[k]) state[k] = sv[k]; } catch (e) {}
const save = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      theme: state.theme, posture: state.posture, speed: state.speed, mode: state.mode
    }));
  } catch (e) {}
};
save();

const $ = id => document.getElementById(id);
const uiLayer = $('uiLayer'), fxCv = $('fxCanvas'), fg = fxCv.getContext('2d');
const vision = new SilverVision($('video')), crew = vision.crew;
const tags = createTags($('tagLayer'), crew, PCOL);

function applyTheme() {
  document.documentElement.dataset.theme = state.theme === 'dark' ? 'dark' : 'bright';
  $('themeSeg')?.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === state.theme));
}

let view = { s: 1, ox: 0, oy: 0 };
function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  uiLayer.style.transform = `translate(-50%,-50%) scale(${s})`;
  const dpr = window.devicePixelRatio || 1;
  fxCv.width = Math.round(innerWidth * dpr); fxCv.height = Math.round(innerHeight * dpr);
  view = { s: s * dpr, ox: (innerWidth - W * s) / 2 * dpr, oy: (innerHeight - H * s) / 2 * dpr };
}
addEventListener('resize', resize); resize();

const HAND = '<svg viewBox="0 0 48 48"><path d="M15 25V12a3 3 0 016 0v10V8a3 3 0 016 0v14V11a3 3 0 016 0v13-7a3 3 0 016 0v14c0 8-5 13-12 13-6 0-9-3-12-8l-6-9c-2-3 2-6 5-3z"/></svg>';
let picker = null;
const RESULT_S = 6;

const app = { phase: 'attract', t: 0, st: 0, presentT: 0, absentT: 0, gi: -1, game: null, paused: false, gather: null };

function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2300); }
function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateHud({ step = 0, totalSteps = 4, time = 0, rightCap = '진행', rightVal = '1 / 4' }) {
  $('playTime').textContent = fmtClock(time);
  $('playRightCap').textContent = rightCap;
  $('playRightVal').textContent = rightVal;
  const dots = $('stepDots');
  if (dots.children.length !== totalSteps) dots.innerHTML = '<i></i>'.repeat(totalSteps);
  [...dots.children].forEach((d, i) => { d.className = i < step ? 'ok' : i === step ? 'now' : ''; });
}

function word(name) {
  const el = document.createElement('img'); el.className = 'w-pop'; el.src = `./img/ui/w_${name}.webp`; el.alt = '';
  $('wordLayer').appendChild(el); setTimeout(() => el.remove(), 1900);
}

function scene(id) {
  const st = $('stage'); if (st.dataset.sc === id) return; st.dataset.sc = id;
  for (const el of st.querySelectorAll('.fr')) el.style.setProperty('--im', `url("${new URL(`./img/ui/fr_${id}_${el.classList.contains('b') ? 'bot' : 'top'}.webp`, location.href)}")`);
}
const ICON = { stretch: 'rosette', lantern: 'lantern', harvest: 'basket', market: 'basket' };

function buildSelectCards() {
  picker = createPicker({
    games: SILVER_GAMES, wrap: $('selectWrap'), vision,
    art: G => `<img class="bg" src="${G.img}" alt="" draggable="false"><img class="tt" src="./img/ui/t_${G.id}.webp" alt="" draggable="false">`,
    slot: '여기로<br>가져오세요',
    icons: ['<div class="si"><img class="c" src="./img/ui/scene_harvest.webp" alt=""><i class="paw">' + HAND + '</i></div>', '<div class="si"><i class="slot"></i><img class="c mv" src="./img/ui/scene_harvest.webp" alt=""><i class="paw mv">' + HAND + '</i></div>', '<div class="si"><img class="pal" src="./img/ui/u_right_up.webp" alt=""></div>'],
    onGrab: () => sfx.gentle(), onPut: () => sfx.ok(),
    say: G => speak(`${G.name}. 한 손을 들고 계시면 시작합니다.`, { priority: true }),
    onStart: startProgram,
    steps: [['그림에', '손 대기'], ['가운데로', '가져오기'], ['한 손 들기', '시작']],
    opt: { GRAB_S: 0.6, LOST_S: 1.3, DOWN_S: 0.8, UP: 0, HW: 165, HH: 115 },
    size4: { w: 270, h: 184, ys: [208, 428] }, size6: { w: 240, h: 134, ys: [176, 324, 472] }
  });
  if (LOCAL) window.KP = { vision, app, picker, crew, state, tags, go, startGame: startProgram };
}

function go(ph) {
  app.phase = ph; app.st = app.t; app.paused = false;
  const isHome = ph === 'attract' || ph === 'select', wait = ph === 'gather', inPlay = ph === 'play' || ph === 'count', G = SILVER_GAMES[app.gi];
  document.body.dataset.ph = ph; scene(isHome ? 'stretch' : G.id); dock(false);
  if (!isHome) for (const id of ['ptTitle', 'gatherTitle']) { $(id).src = `./img/ui/t_${G.id}.webp`; $(id).alt = G.name; }
  if (!isHome) $('ptIcon').src = `./img/ui/${ICON[G.id]}.webp`;
  $('selectTop').classList.toggle('on', isHome);
  $('aiBadgeTxt').hidden = !isHome;
  $('playTop').classList.toggle('on', inPlay);
  $('gatherWrap').classList.toggle('on', wait);
  $('selectWrap').classList.toggle('on', isHome);
  $('playWrap').classList.toggle('on', inPlay);
  $('centerOv').classList.toggle('on', ph === 'count' || ph === 'result');

  if (isHome) {
    $('wordLayer').innerHTML = '';
    app.game = null; app.gather = null; crew.release(); tags.clear(); $('playWrap').innerHTML = ''; $('centerOv').innerHTML = '';
    $('selectPrompt').textContent = ph === 'attract'
      ? '카메라 앞에 편하게 앉아 주세요'
      : '원하는 그림을 가운데로 가져오세요';
    picker.reset();
  }
  $('dkPause').textContent = '잠시 쉬기';
  $('dkReplay').hidden = ph !== 'play' || !app.game?.replay;
  $('dkSkip').textContent = app.game?.replay ? '단계 건너뛰기' : '다음';
  $('dkAll').hidden = !wait; $('dkPause').hidden = !inPlay; $('dkStop').hidden = isHome || ph === 'result';
  $('dockPostureBtn').hidden = !isHome;
  $('dkHint').hidden = ph !== 'play';
  $('dkSkip').hidden = ph !== 'play';
}

function startProgram(idx) {
  unlock(); app.gi = idx; sfx.ok();
  if (crew.locked) crew.release();
  tags.clear();
  crew.max = state.mode === 'trio' ? 3 : 2;
  const seen = crew.list();
  if (state.mode === 'group') { begin(); return; }
  if (!seen.length) { crew.lockEmpty(); begin(); return; }
  app.gather = createGather({
    crew, tags, max: crew.max, measure: true, wait: 12, say: '손을 들어 주세요',
    onReady: () => sfx.ok(), onDone: ks => { crew.lock(ks); begin(); }
  });
  go('gather'); speak(seen.length > 1 ? '함께하실 분은 한 손을 편한 만큼 들어 주세요.' : '한 손을 편한 만큼 들어 주세요.', { priority: true });
}
function begin() {
  const G = SILVER_GAMES[app.gi];
  app.gather = null;
  const m = state.mode === 'group' ? 'group' : crew.team.length >= 2 ? 'multi' : 'solo';
  $('playWrap').innerHTML = '';
  app.game = createSilverGame(G.id, { canPick: () => app.phase === 'play' && !app.paused, speed: state.speed, mode: m, crew, tags, vision, ui: $('playWrap'), hud: updateHud, word });
  go('count'); renderDrawer();
  $('centerOv').innerHTML = `<div class="count"><div class="c-lamp"><b id="cdNum">3</b></div><img class="c-title" src="./img/ui/t_${G.id}.webp" alt="${G.name}"></div>`;
}

function finishProgram() {
  const G = SILVER_GAMES[app.gi], r = app.game.result(), many = crew.team.length > 1;
  sfx.clap(); speak(many ? '모두 오늘도 정말 잘하셨습니다.' : '오늘도 정말 잘하셨습니다.', { priority: true });
  go('result');
  $('centerOv').innerHTML = `
    <div class="res-panel">
      <img class="res-branch" src="./img/ui/branch.webp" alt="">
      <img class="res-word" src="./img/ui/w_${many ? 'all' : 'good'}.webp" alt="${many ? '모두 잘하셨어요' : '참 잘하셨어요'}">
      <p>${r.summary}</p>
      <div class="res-cd"><i style="animation-duration:${RESULT_S}s"></i></div>
      <small id="resCd">${RESULT_S}초 뒤 선택 화면으로 돌아갑니다</small>
      <img class="res-rosette" src="./img/ui/rosette.webp" alt="">
      <img class="res-pal" src="./img/ui/g_clap.webp" alt="">
    </div>
  `;
  tags.clear();
}

function update(dt, t) {
  const nP = vision.playerCount;

  $('aiBadgeTxt').textContent = vision.camOn
    ? (nP ? `${nP}분 함께` : '자세 인식 중')
    : (vision.err || '카메라 준비 중');

  if (app.phase === 'attract') {
    if (nP > 0) {
      app.presentT += dt;
      if (app.presentT > 0.65) {
        app.presentT = 0; go('select'); sfx.ok();
        speak('안녕하세요. 원하시는 프로그램 그림을 가운데로 가져와 보세요.', { priority: true });
      }
    } else app.presentT = 0;
  } else if (app.phase === 'select') {
    if (nP === 0) { app.absentT += dt; if (app.absentT > 7) { app.absentT = 0; go('attract'); } } else app.absentT = 0;
    picker.update(dt, true);
  } else if (app.phase === 'gather') {
    app.gather?.update(dt);
    const l = app.gather?.left; if (app.gather) $('gatherCd').textContent = l == null ? '아프지 않은 높이까지만 드시면 됩니다' : `${Math.ceil(l)}초 뒤에 시작합니다`;
    if (nP === 0) { app.absentT += dt; if (app.absentT > 9) { app.absentT = 0; go('attract'); } } else app.absentT = 0;
  } else if (app.phase === 'count') {
    const left = 3 - (t - app.st);
    const el = $('cdNum'); if (el) el.textContent = String(Math.max(1, Math.ceil(left)));
    if (left <= 0) { sfx.ok(); go('play'); }
  } else if (app.phase === 'play') {
    if (!app.paused && app.game) { app.game.update(dt, t); if (app.game.done) finishProgram(); }
  } else if (app.phase === 'result') {
    const left = Math.max(0, Math.ceil(RESULT_S - (t - app.st)));
    const el = $('resCd'); if (el) el.textContent = `${left}초 뒤 선택 화면으로 돌아갑니다`;
    if (t - app.st >= RESULT_S) go(nP > 0 ? 'select' : 'attract');
  }
}

function drawFx(t) {
  fg.setTransform(1, 0, 0, 1, 0, 0);
  fg.clearRect(0, 0, fxCv.width, fxCv.height);
  fg.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  if (app.phase === 'select' || app.phase === 'attract') {
    vision.drawBiometricSkeleton(fg);
    vision.drawHands(fg);
  } else if (app.phase === 'gather') {
    vision.drawBiometricSkeleton(fg);
  } else if (app.phase === 'play' || app.phase === 'count') {
    vision.drawBiometricSkeleton(fg);
    if (app.game?.drawFx) app.game.drawFx(fg, t);
    if (app.gi !== 0) vision.drawHands(fg);
  }
}

function renderDrawer() {
  applyTheme();
  $('dockPostureBtn').textContent = state.posture === 'seated' ? '앉은 자세' : '선 자세';
  $('dkVoice').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐';
  $('fpsInfo').textContent = vision.camOn ? `지금 ${vision.playerCount}명 · 1초에 ${Math.round(crew.fps)}번 인식` : '카메라가 꺼져 있습니다';

  ['postureSeg', 'speedSeg', 'modeSeg'].forEach((sid, idx) => {
    const key = ['posture', 'speed', 'mode'][idx];
    $(sid)?.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === state[key]));
  });
}

let dockT = 0;
function dock(on) { $('dock').classList.toggle('open', on); $('dkTog').setAttribute('aria-expanded', on); clearTimeout(dockT); if (on) dockT = setTimeout(() => dock(false), 9000); }
$('dkTog').onclick = () => dock(!$('dock').classList.contains('open'));
$('dkMore').addEventListener('pointerdown', () => dock(true));
const openDrawer = () => { dock(false); renderDrawer(); $('drawerBg').classList.add('on'); };
$('dockMenuBtn').onclick = openDrawer;
$('drawerClose').onclick = () => $('drawerBg').classList.remove('on');
$('drawerBg').onclick = e => { if (e.target === $('drawerBg')) $('drawerBg').classList.remove('on'); };

$('dockPostureBtn').onclick = () => {
  state.posture = state.posture === 'seated' ? 'standing' : 'seated';
  save(); renderDrawer();
  toast(state.posture === 'seated' ? '앉은 자세 모드로 전환했습니다' : '선 자세 모드로 전환했습니다');
};
$('dkAll').onclick = () => app.gather?.all();

$('dkPause').onclick = () => { app.paused = !app.paused; $('dkPause').textContent = app.paused ? '계속하기' : '잠시 쉬기'; };
$('dkReplay').onclick = () => { if (!app.paused) app.game?.replay?.(); };
$('dkHint').onclick = () => { if (!app.paused) app.game?.hint(); };
$('dkSkip').onclick = () => { if (app.phase === 'play' && !app.paused) app.game?.skip(); };
$('dkStop').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');
$('dkVoice').onclick = () => { unlock(); setVoice(!voiceOn); renderDrawer(); };
function bindSeg(id, key) {
  $(id)?.querySelectorAll('button').forEach(b => b.onclick = () => {
    state[key] = b.dataset.v;
    if (key === 'mode' && !crew.locked) crew.max = state.mode === 'trio' ? 3 : 2;
    save(); renderDrawer();
  });
}
bindSeg('themeSeg', 'theme');
bindSeg('postureSeg', 'posture');
bindSeg('speedSeg', 'speed');
bindSeg('modeSeg', 'mode');

$('fsBtn').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); };

addEventListener('keydown', e => {
  if (locked) return;
  if ($('drawerBg').classList.contains('on')) return;
  if (e.code === 'Space' && app.phase === 'play') { e.preventDefault(); $('dkPause').click(); }
  else if (e.key === 'h' || e.key === 'H') $('dkHint').click();
  else if (e.key === 'n' || e.key === 'N') $('dkSkip').click();
  else if (e.key === 'Escape') $('dkStop').click();
  else if (/^[1-4]$/.test(e.key) && (app.phase === 'attract' || app.phase === 'select')) startProgram(+e.key - 1);
});

let last = performance.now();
function frame(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; app.t = t;
  if (locked) { requestAnimationFrame(frame); return; }
  vision.update(now);
  update(dt, t);
  tags.update(app.phase === 'gather' ? crew.list(true) : (app.phase === 'play' || app.phase === 'count') && crew.team.length > 1 ? crew.team : [], dt);
  if (Math.floor(t) !== app.sec) { app.sec = Math.floor(t); if ($('drawerBg').classList.contains('on')) $('fpsInfo').textContent = `지금 ${vision.playerCount}명 · 1초에 ${Math.round(crew.fps)}번 인식`; }
  drawFx(t);
  requestAnimationFrame(frame);
}

crew.max = state.mode === 'trio' ? 3 : 2;

addEventListener('load', () => {
  const ids = SILVER_GAMES.map(g => g.id), mv = ['both_up', 'open', 'right_up', 'left_up', 'shoulder', 'clap', 'tilt'];
  for (const n of [...ids.flatMap(i => [`t_${i}`, `fr_${i}_top`, `fr_${i}_bot`]), ...mv.flatMap(i => ['g_' + i, 'u_' + i]), 'w_good', 'w_all', 'w_nice', 'w_packed', 'peach', 'greenapple', 'orange', 'grape', 'apple', 'milk', 'bread', 'egg', 'broccoli', 'fish', 'basket', 'basket_front', 'lantern', 'rosette', 'branch']) new Image().src = `./img/ui/${n}.webp`;
});
buildSelectCards();
go('attract');
renderDrawer();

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
    vision.startCamera().then(() => { if (locked) vision.stopCamera(); renderDrawer(); }).catch(() => { renderDrawer(); toast(vision.err || '카메라를 허용해 주세요'); });
    if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  }
});
