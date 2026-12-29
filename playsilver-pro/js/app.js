
import { SILVER_GAMES, createSilverGame } from './games.js?v=1230a';
import { SilverVision, W, H, PCOL } from './vision.js?v=1230a';
import { createTags, createGather } from './crew.js?v=1230a';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';
import { createPicker } from './pick.js?v=1230a';
import { startLicense, LOCAL } from './license.js?v=1225a';

const STORE_KEY = 'naruunplay.silver.v3';
const state = {
  theme: 'bright',
  posture: 'seated', speed: 'slow', mode: 'auto',
  centerName: '노디온 데이케어센터',
  seniors: [
    { name: '김영순 어르신' },
    { name: '박철수 어르신' },
    { name: '이옥자 어르신' },
    { name: '최병호 어르신' }
  ],
  seniorIdx: 0, logs: []
};
try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) Object.assign(state, sv); } catch (e) {}
const save = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      theme: state.theme, posture: state.posture, speed: state.speed, mode: state.mode,
      centerName: state.centerName, seniors: state.seniors, seniorIdx: state.seniorIdx,
      logs: state.logs.slice(0, 600)
    }));
  } catch (e) {}
};

const $ = id => document.getElementById(id);
const uiLayer = $('uiLayer'), fxCv = $('fxCanvas'), fg = fxCv.getContext('2d');
const vision = new SilverVision($('video')), crew = vision.crew;
const tags = createTags($('tagLayer'), crew, PCOL, { onSwap: (a, b) => { keepReach([a, b]); toast('성함을 서로 바꿨습니다'); } });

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

let picker = null;
const RESULT_S = 6;

const app = { phase: 'attract', t: 0, st: 0, presentT: 0, absentT: 0, gi: -1, game: null, paused: false, gather: null, lastN: 0 };

function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2300); }

const today = () => new Date().toLocaleDateString('sv-SE');
const seniorAt = i => {
  const n = state.seniors.length; if (n <= i) return { name: `참여 어르신 ${i + 1}`, ri: -1 };
  const ri = (state.seniorIdx + i) % n; return { name: state.seniors[ri].name, ri };
};

const savedReach = ri => { const s = state.seniors[ri]; return s?.reachDay === today() ? s.reach : null; };
function keepReach(ks) { for (const k of ks) if (state.seniors[k.ri] && k.reach != null && !k.guess)
     Object.assign(state.seniors[k.ri], { reach: Math.round(k.reach * 100) / 100, reachDay: today() }); save(); }
crew.reachOf = i => savedReach(seniorAt(i).ri);
const headCount = () => state.mode === 'group' ? 1 : Math.max(1, Math.min(crew.max, crew.locked ? crew.team.length : app.lastN || vision.playerCount));
function curWho() {
  if (state.mode === 'group') return `${state.centerName} 어르신 모두`;
  if (crew.locked && crew.team.length) return crew.team.map(k => k.name).join(' · ');
  return Array.from({ length: headCount() }, (_, i) => seniorAt(i).name).join(' · ');
}
function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateHud({ sub, step = 0, totalSteps = 4, time = 0, rightCap = '진행', rightVal = '1 / 4' }) {
  $('playSub').textContent = sub;
  $('playTime').textContent = fmtClock(time);
  $('playRightCap').textContent = rightCap;
  $('playRightVal').textContent = rightVal;
  const dots = $('stepDots');
  if (dots.children.length !== totalSteps) {
    dots.innerHTML = Array.from({ length: totalSteps }, () => '<i></i>').join('');
  }
  [...dots.children].forEach((d, i) => {
    d.className = i < step ? 'done' : i === step ? 'cur' : '';
  });
}

function buildSelectCards() {
  picker = createPicker({
    games: SILVER_GAMES, wrap: $('selectWrap'), vision,
    art: G => `<img src="${G.img}" alt="${G.name}" draggable="false">`,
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
  const isHome = ph === 'attract' || ph === 'select', wait = ph === 'gather';
  const inPlay = ph === 'play' || ph === 'count';
  $('selectTop').classList.toggle('on', isHome);
  $('playTop').classList.toggle('on', !isHome && !wait);
  $('gatherWrap').classList.toggle('on', wait);
  $('selectWrap').classList.toggle('on', ph === 'attract' || ph === 'select');
  $('playWrap').classList.toggle('on', inPlay);
  $('centerOv').classList.toggle('on', ph === 'count' || ph === 'result');
  $('telemetryBar').classList.toggle('on', inPlay || wait);
  $('homeDockRight').classList.toggle('on', isHome);
  $('homeDockLeft').classList.toggle('on', isHome);

  if (ph === 'attract' || ph === 'select') {
    app.game = null; app.gather = null; crew.release(); tags.clear(); $('playWrap').innerHTML = ''; $('centerOv').innerHTML = '';
    $('selectPrompt').textContent = ph === 'attract'
      ? '카메라 앞에 편하게 앉아 주세요'
      : '원하는 그림을 가운데로 가져오세요';
    picker.reset();
  }
  $('dkPause').textContent = '잠시 쉬기';
  $('dkReplay').hidden = ph !== 'play' || !app.game?.replay;
  $('dkSkip').textContent = app.game?.replay ? '단계 건너뛰기' : '다음';
  $('dkAll').hidden = !wait; $('dkPause').hidden = wait;
  $('dkHint').hidden = ph !== 'play';
  $('dkSkip').hidden = ph !== 'play';
}

function startProgram(idx) {
  unlock(); app.gi = idx; sfx.ok();
  if (crew.locked) crew.release();
  tags.clear();
  crew.max = state.mode === 'trio' ? 3 : 2;
  const seen = crew.list(), one = seniorAt(0), r = savedReach(one.ri);
  if (state.mode === 'group') { begin(); return; }
  if (!seen.length) { crew.lockEmpty({ ...one, reach: r }); begin(); return; }
  if (seen.length === 1 && crew.list(true).length === 1 && r != null) { Object.assign(seen[0], one, { reach: r }); crew.lock(seen); begin(); return; }
  app.gather = createGather({
    crew, tags, max: crew.max, measure: true, wait: 12, nameOf: seniorAt, say: '손을 들어 주세요',
    onReady: () => sfx.ok(), onDone: ks => { crew.lock(ks); keepReach(ks); begin(); }
  });
  $('gatherName').textContent = SILVER_GAMES[idx].name;
  go('gather'); speak(seen.length > 1 ? '함께하실 분은 한 손을 편한 만큼 들어 주세요.' : '한 손을 편한 만큼 들어 주세요.', { priority: true });
}
function begin() {
  const G = SILVER_GAMES[app.gi];
  app.gather = null; app.lastN = state.mode === 'group' ? 0 : Math.max(1, crew.team.length);
  const m = state.mode === 'group' ? 'group' : crew.team.length >= 2 ? 'multi' : 'solo';
  $('playWrap').innerHTML = '';
  app.game = createSilverGame(G.id, { canPick: () => app.phase === 'play' && !app.paused, speed: state.speed, mode: m, crew, tags, vision, ui: $('playWrap'), hud: updateHud });
  go('count'); renderDrawer();
  $('centerOv').innerHTML = `<div class="count-circle glass"><span class="cd-name">${G.name}</span><b id="cdNum">3</b></div>`;
}

function finishProgram() {
  const G = SILVER_GAMES[app.gi], r = app.game.result(), many = crew.team.length > 1;
  const who = curWho(), now = new Date();
  const tm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const pLab = state.posture === 'seated' ? '앉아서' : '서서';

  const per = r.per ? r.per.map(p => ({ who: p.k.name, text: `${p.text} (${crew.team.length}인 함께)` })) : [{ who, text: r.summary }];
  state.logs.unshift(...per.map(p => ({ date: today(), time: tm, who: p.who, game: G.name, summary: `[${pLab}] ${p.text}` })));
  save(); renderDrawer();
  sfx.clap(); speak(many ? '모두 오늘도 정말 잘하셨습니다.' : `${who}, 오늘도 정말 잘하셨습니다.`, { priority: true });
  go('result');
  $('centerOv').innerHTML = `
    <div class="res-panel glass">
      <h2>${many ? '모두 참 잘하셨습니다' : `${who}, 참 잘하셨습니다`}</h2>
      ${many ? `<div class="res-who">${crew.team.map(k => `<span style="--pc:${PCOL[k.c]}">${esc(k.name)}</span>`).join('')}</div>` : ''}
      <p>${r.summary}</p>
      <div class="res-badge">활동 일지에 자동 기록되었습니다</div>
      <div class="res-cd" id="resCd">${RESULT_S}초 뒤 선택 화면으로 돌아갑니다</div>
    </div>
  `;
  tags.clear();
}

function update(dt, t) {
  const nP = vision.playerCount;

  $('aiBadgeTxt').textContent = vision.camOn
    ? (nP ? `AI 자세 인식 중 · ${nP}인` : 'AI 자세 인식 중')
    : (vision.err || 'AI 카메라 준비 중');
  $('playAiTxt').textContent = vision.camOn ? (crew.team.length > 1 ? 'AI 모션 추적' : `AI 모션 추적 · ${curWho()}`) : (vision.err || '카메라 준비 중');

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
    vision.drawBiometricSkeleton(fg, t);
    vision.drawSelectTracking(fg, t);
  } else if (app.phase === 'gather') {
    vision.drawBiometricSkeleton(fg, t);
  } else if (app.phase === 'play' || app.phase === 'count') {
    vision.drawBiometricSkeleton(fg, t);
    if (app.game?.drawFx) app.game.drawFx(fg, t);
    if (app.gi !== 0) vision.drawHands(fg, t);
  }
}

const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderDrawer() {
  applyTheme();
  $('dockSeniorName').textContent = curWho();
  $('dockPostureBtn').textContent = state.posture === 'seated' ? '앉은 자세' : '선 자세';
  $('dkVoice').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐';
  $('centerNameInp').value = state.centerName;
  $('repCenter').textContent = state.centerName;
  $('repDate').textContent = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
  $('logCount').textContent = state.logs.length;
  $('fpsInfo').textContent = vision.camOn ? `지금 ${vision.playerCount}명 · 1초에 ${Math.round(crew.fps)}번 인식` : '카메라가 꺼져 있습니다';

  ['postureSeg', 'speedSeg', 'modeSeg'].forEach((sid, idx) => {
    const key = ['posture', 'speed', 'mode'][idx];
    $(sid)?.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === state[key]));
  });

  $('rosterChips').innerHTML = state.seniors.map((s, i) => `
    <span class="chip ${i === state.seniorIdx % Math.max(1, state.seniors.length) ? 'cur' : ''}" data-i="${i}">
      ${esc(s.name)}${s.reachDay === today() ? ` · 팔 ${s.reach > 1 ? '높이' : s.reach > 0.4 ? '중간' : '낮게'}` : ''} <button data-del="${i}" type="button">×</button>
    </span>
  `).join('');
  $('rosterChips').querySelectorAll('.chip').forEach(el => {
    el.onclick = e => {
      if (e.target.dataset.del != null) { state.seniors.splice(+e.target.dataset.del, 1); state.seniorIdx = 0; }
      else state.seniorIdx = +el.dataset.i;
      save(); renderDrawer();
    };
  });
  $('logTbody').innerHTML = state.logs.length
    ? state.logs.slice(0, 60).map(l => `<tr><td>${l.date ? esc(l.date.slice(5).replace('-', '/')) + ' ' : ''}${esc(l.time)}</td><td>${esc(l.who)}</td><td>${l.game}</td><td>${l.summary}</td></tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:var(--txt-sub);padding:16px">아직 기록이 없습니다</td></tr>';
}

const openDrawer = () => { renderDrawer(); $('drawerBg').classList.add('on'); };
$('dockMenuBtn').onclick = openDrawer;
$('playMenuBtn').onclick = openDrawer;
$('drawerClose').onclick = () => $('drawerBg').classList.remove('on');
$('drawerBg').onclick = e => { if (e.target === $('drawerBg')) $('drawerBg').classList.remove('on'); };

$('dockSeniorNext').onclick = () => {
  unlock(); if (!state.seniors.length) return;
  state.seniorIdx = (state.seniorIdx + headCount()) % state.seniors.length;
  save(); renderDrawer();
  toast(`다음 어르신: ${curWho()}`);
  speak(`다음은 ${curWho()} 차례입니다.`, { priority: true });
};
$('dockPostureBtn').onclick = () => {
  state.posture = state.posture === 'seated' ? 'standing' : 'seated';
  save(); renderDrawer();
  toast(state.posture === 'seated' ? '앉은 자세 모드로 전환했습니다' : '선 자세 모드로 전환했습니다');
};
$('dockCalBtn').onclick = () => { for (const s of state.seniors) { delete s.reach; delete s.reachDay; } save(); renderDrawer(); toast('다음 시작 때 팔 높이를 다시 잽니다.'); };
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

$('centerNameInp').oninput = e => { state.centerName = e.target.value.trim() || '노디온 데이케어센터'; save(); renderDrawer(); };
const addSenior = () => { const v = $('addSeniorInp').value.trim(); if (!v) return; state.seniors.push({ name: v }); $('addSeniorInp').value = ''; save(); renderDrawer(); };
$('addSeniorBtn').onclick = addSenior; $('addSeniorInp').onkeydown = e => { if (e.key === 'Enter') addSenior(); };
$('printLogBtn').onclick = () => window.print();
$('clearLogBtn').onclick = () => { state.logs = []; save(); renderDrawer(); toast('기록을 비웠습니다.'); };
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
  if (Math.floor(t) !== app.sec) { app.sec = Math.floor(t); $('dockSeniorName').textContent = curWho(); if ($('drawerBg').classList.contains('on')) $('fpsInfo').textContent = `지금 ${vision.playerCount}명 · 1초에 ${Math.round(crew.fps)}번 인식`; }
  drawFx(t);
  requestAnimationFrame(frame);
}

crew.max = state.mode === 'trio' ? 3 : 2;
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
