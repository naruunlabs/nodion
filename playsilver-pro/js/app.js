
import { SILVER_GAMES, createSilverGame } from './games.js?v=1224d';
import { SilverVision, W, H } from './vision.js?v=1224c';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';
import { startLicense } from './license.js?v=1225a';

const STORE_KEY = 'naruunplay.silver.v3';
const state = {
  theme: 'bright',
  posture: 'seated', speed: 'slow', mode: 'auto',
  centerName: '노디온 데이케어센터',
  seniors: [
    { name: '김영순 어르신', armTopY: 140 },
    { name: '박철수 어르신', armTopY: 140 },
    { name: '이옥자 어르신', armTopY: 260 },
    { name: '최병호 어르신', armTopY: 140 }
  ],
  seniorIdx: 0, logs: []
};
try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) Object.assign(state, sv); } catch (e) {}
const save = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      theme: state.theme, posture: state.posture, speed: state.speed, mode: state.mode,
      centerName: state.centerName, seniors: state.seniors, seniorIdx: state.seniorIdx,
      logs: state.logs.slice(0, 100)
    }));
  } catch (e) {}
};

const $ = id => document.getElementById(id);
const uiLayer = $('uiLayer'), fxCv = $('fxCanvas'), fg = fxCv.getContext('2d');
const vision = new SilverVision($('video'));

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

const SLOTS = [
  { left: 56,  top: 132, w: 312, h: 238, cx: 212,  cy: 251 },
  { left: 56,  top: 396, w: 312, h: 238, cx: 212,  cy: 515 },
  { left: 912, top: 132, w: 312, h: 238, cx: 1068, cy: 251 },
  { left: 912, top: 396, w: 312, h: 238, cx: 1068, cy: 515 }
];
const TOUCH_S = 0.85, RESULT_S = 6;

const app = { phase: 'attract', t: 0, st: 0, presentT: 0, absentT: 0, hover: [0, 0, 0, 0], gi: -1, game: null, paused: false, result: null };

function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2300); }
function curSeniorObj() { return state.seniors.length ? state.seniors[state.seniorIdx % state.seniors.length] : { name: '참여 어르신', armTopY: 140 }; }
function curWho() {
  if (state.mode === 'group') return `${state.centerName} 어르신 모두`;
  const a = curSeniorObj().name;
  return vision.playerCount >= 2 && state.seniors.length >= 2 ? `${a} · ${state.seniors[(state.seniorIdx + 1) % state.seniors.length].name}` : a;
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
  $('cardSlots').innerHTML = SILVER_GAMES.map((G, i) => `
    <div class="spatial-card glass click-ok" id="sc${i}" data-i="${i}" style="left:${SLOTS[i].left}px;top:${SLOTS[i].top}px;--cc:${G.color}">
      <div class="card-art">
        <img src="${G.img}" alt="${G.name}" draggable="false">
        <div class="card-charge"><i id="sp${i}"></i></div>
      </div>
      <div class="card-foot">
        <span class="card-title">${G.name}</span>
        <span class="card-badge">${G.badge}</span>
      </div>
    </div>
  `).join('');
  $('cardSlots').querySelectorAll('.spatial-card').forEach(el => {
    el.onclick = () => startProgram(+el.dataset.i);
  });
}

function go(ph) {
  app.phase = ph; app.st = app.t; app.paused = false;
  if (ph !== 'calibrate') $('calOv').classList.remove('on');
  const isHome = ph === 'attract' || ph === 'select' || ph === 'calibrate';
  const inPlay = ph === 'play' || ph === 'count';
  $('selectTop').classList.toggle('on', isHome);
  $('playTop').classList.toggle('on', !isHome);
  $('selectWrap').classList.toggle('on', ph === 'attract' || ph === 'select');
  $('playWrap').classList.toggle('on', inPlay);
  $('centerOv').classList.toggle('on', ph === 'count' || ph === 'result');
  $('telemetryBar').classList.toggle('on', inPlay);
  $('homeDockRight').classList.toggle('on', isHome);
  $('homeDockLeft').classList.toggle('on', isHome);

  if (ph === 'attract' || ph === 'select') {
    app.hover = [0, 0, 0, 0]; app.game = null; $('playWrap').innerHTML = ''; $('centerOv').innerHTML = '';
    $('selectPrompt').textContent = ph === 'attract'
      ? '카메라 앞에 편하게 앉아 주세요'
      : '원하는 그림에 손을 올려 보세요';
    SILVER_GAMES.forEach((_, i) => {
      $('sc' + i)?.classList.remove('hovering');
      const bar = $('sp' + i); if (bar) bar.style.width = '0%';
    });
  }
  $('dkPause').textContent = '잠시 쉬기';
  $('dkReplay').hidden = ph !== 'play' || !app.game?.replay;
  $('dkSkip').textContent = app.game?.replay ? '단계 건너뛰기' : '다음';
  $('dkHint').hidden = ph !== 'play';
  $('dkSkip').hidden = ph !== 'play';
}

function startProgram(idx) {
  unlock();
  app.gi = idx;
  const G = SILVER_GAMES[idx];
  vision.setCalibration(curSeniorObj().armTopY);
  const m = state.mode === 'group' ? 'group' : (vision.playerCount >= 2 ? 'pair' : 'solo');
  $('playWrap').innerHTML = '';
  app.game = createSilverGame(G.id, { canPick: () => app.phase === 'play' && !app.paused, speed: state.speed, mode: m, posture: state.posture, vision, ui: $('playWrap'), hud: updateHud });
  sfx.ok();
  go('count');
  $('centerOv').innerHTML = `<div class="count-circle glass"><span class="cd-name">${G.name}</span><b id="cdNum">3</b></div>`;
}

function finishProgram() {
  const G = SILVER_GAMES[app.gi], r = app.game.result();
  const who = curWho(), now = new Date();
  const tm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const pLab = state.posture === 'seated' ? '앉아서' : '서서';
  state.logs.unshift({ time: tm, who, game: G.name, summary: `[${pLab}] ${r.summary}` });
  save(); renderDrawer();
  app.result = { ...r, who, game: G };
  sfx.clap(); speak(`${who}, 오늘도 정말 잘하셨습니다.`, { priority: true });
  go('result');
  $('centerOv').innerHTML = `
    <div class="res-panel glass">
      <div class="res-kicker">WELLNESS SESSION COMPLETE</div>
      <h2>${who}, 참 잘하셨습니다</h2>
      <p>${r.summary}</p>
      <div class="res-badge">활동 일지에 자동 기록되었습니다</div>
      <div class="res-cd" id="resCd">${RESULT_S}초 뒤 선택 화면으로 돌아갑니다</div>
    </div>
  `;
}

function update(dt, t) {
  vision.setCalibration(curSeniorObj().armTopY);
  const nP = vision.playerCount;

  $('aiBadgeTxt').textContent = vision.camOn
    ? (nP ? `AI 자세 인식 중 · ${nP}인` : 'AI 자세 인식 중')
    : (vision.err || 'AI 카메라 준비 중');
  $('playAiTxt').textContent = vision.camOn ? `AI 모션 추적 · ${curWho()}` : (vision.err || '카메라 준비 중');

  if (app.phase === 'attract') {
    if (nP > 0) {
      app.presentT += dt;
      if (app.presentT > 0.65) {
        app.presentT = 0; go('select'); sfx.ok();
        speak('안녕하세요. 원하시는 건강 케어 프로그램에 손을 올려 보세요.', { priority: true });
      }
    } else app.presentT = 0;
  } else if (app.phase === 'select') {
    if (nP === 0) { app.absentT += dt; if (app.absentT > 7) { app.absentT = 0; go('attract'); } } else app.absentT = 0;
    const hs = vision.hands();
    for (let i = 0; i < SILVER_GAMES.length; i++) {
      const s = SLOTS[i];
      const hit = hs.some(h => Math.abs(h.x - s.cx) < s.w / 2 + 18 && Math.abs(h.y - s.cy) < s.h / 2 + 14);
      if (hit) {
        app.hover[i] += dt;
        if (app.hover[i] >= TOUCH_S) { startProgram(i); return; }
      } else app.hover[i] = Math.max(0, app.hover[i] - dt * 2);
      const p = Math.min(1, app.hover[i] / TOUCH_S);
      $('sc' + i)?.classList.toggle('hovering', p > 0.05);
      const bar = $('sp' + i);
      if (bar) bar.style.width = `${Math.round(p * 100)}%`;
    }
  } else if (app.phase === 'count') {
    const left = 3 - (t - app.st);
    const el = $('cdNum'); if (el) el.textContent = String(Math.max(1, Math.ceil(left)));
    if (left <= 0) { sfx.ok(); go('play'); }
  } else if (app.phase === 'play') {
    if (!app.paused && app.game) { app.game.update(dt, t); if (app.game.done) finishProgram(); }
    const m = vision.getMetrics();
    $('telAngle').textContent = m.active ? `${m.angle}°` : '--°';
    $('telSym').textContent = m.active ? `${m.symmetry}%` : '--%';
    $('telRhythm').textContent = m.rhythm;
  } else if (app.phase === 'result') {
    const left = Math.max(0, Math.ceil(RESULT_S - (t - app.st)));
    const el = $('resCd'); if (el) el.textContent = `${left}초 뒤 선택 화면으로 돌아갑니다`;
    if (t - app.st >= RESULT_S) go(nP > 0 ? 'select' : 'attract');
  } else if (app.phase === 'calibrate') {
    const ry = vision.currentRawHandY();
    $('calMsg').textContent = `감지된 팔 높이: ${Math.round((1 - ry / H) * 100)}% — 편안한 높이에서 저장을 눌러 주세요.`;
  }
}

function drawFx(t) {
  fg.setTransform(1, 0, 0, 1, 0, 0);
  fg.clearRect(0, 0, fxCv.width, fxCv.height);
  fg.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  if (app.phase === 'calibrate') {
    const ry = vision.currentRawHandY();
    fg.strokeStyle = '#10B981'; fg.lineWidth = 4; fg.setLineDash([12, 8]);
    fg.beginPath(); fg.moveTo(0, ry); fg.lineTo(W, ry); fg.stroke(); fg.setLineDash([]);
    vision.drawBiometricSkeleton(fg, t);
    return;
  }
  if (app.phase === 'select' || app.phase === 'attract') {
    const maxP = Math.max(...app.hover) / TOUCH_S;
    vision.drawBiometricSkeleton(fg, t);
    vision.drawSelectTracking(fg, t, maxP);
  } else if (app.phase === 'play' || app.phase === 'count') {
    vision.drawBiometricSkeleton(fg, t);
    if (app.game?.drawFx) app.game.drawFx(fg, t);
    if (app.gi !== 0) vision.drawHands(fg, t);
  }
}

function renderDrawer() {
  applyTheme();
  const sr = curSeniorObj();
  const calTxt = sr.armTopY > 160 ? `보정 ${Math.round((1 - sr.armTopY / 580) * 100)}%` : '표준';
  $('dockSeniorName').textContent = curWho();
  $('dockPostureBtn').textContent = state.posture === 'seated' ? '앉은 자세' : '선 자세';
  $('dockCalBtn').textContent = `보정(${calTxt})`;
  $('dkVoice').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐';
  $('centerNameInp').value = state.centerName;
  $('repCenter').textContent = state.centerName;
  $('repDate').textContent = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
  $('logCount').textContent = state.logs.length;

  ['postureSeg', 'speedSeg', 'modeSeg'].forEach((sid, idx) => {
    const key = ['posture', 'speed', 'mode'][idx];
    $(sid)?.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === state[key]));
  });

  $('rosterChips').innerHTML = state.seniors.map((s, i) => `
    <span class="chip ${i === state.seniorIdx % Math.max(1, state.seniors.length) ? 'cur' : ''}" data-i="${i}">
      ${s.name}${s.armTopY > 160 ? ' (보정)' : ''} <button data-del="${i}" type="button">×</button>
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
    ? state.logs.slice(0, 20).map(l => `<tr><td>${l.time}</td><td>${l.who}</td><td>${l.game}</td><td>${l.summary}</td></tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:var(--txt-sub);padding:16px">아직 기록이 없습니다</td></tr>';
}

const openDrawer = () => { renderDrawer(); $('drawerBg').classList.add('on'); };
$('dockMenuBtn').onclick = openDrawer;
$('playMenuBtn').onclick = openDrawer;
$('drawerClose').onclick = () => $('drawerBg').classList.remove('on');
$('drawerBg').onclick = e => { if (e.target === $('drawerBg')) $('drawerBg').classList.remove('on'); };

$('dockSeniorNext').onclick = () => {
  unlock(); if (!state.seniors.length) return;
  state.seniorIdx = (state.seniorIdx + 1) % state.seniors.length;
  save(); renderDrawer();
  toast(`다음 어르신: ${curWho()}`);
  speak(`다음은 ${curWho()} 차례입니다.`, { priority: true });
};
$('dockPostureBtn').onclick = () => {
  state.posture = state.posture === 'seated' ? 'standing' : 'seated';
  save(); renderDrawer();
  toast(state.posture === 'seated' ? '앉은 자세 모드로 전환했습니다' : '선 자세 모드로 전환했습니다');
};
$('dockCalBtn').onclick = () => {
  unlock(); go('calibrate'); $('calOv').classList.add('on');
  speak('편안하게 올릴 수 있는 높이까지 팔을 들어 주세요.', { priority: true });
};

$('dkPause').onclick = () => { app.paused = !app.paused; $('dkPause').textContent = app.paused ? '계속하기' : '잠시 쉬기'; };
$('dkReplay').onclick = () => { if (!app.paused) app.game?.replay?.(); };
$('dkHint').onclick = () => { if (!app.paused) app.game?.hint(); };
$('dkSkip').onclick = () => { if (app.phase === 'play' && !app.paused) app.game?.skip(); };
$('dkStop').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');
$('dkVoice').onclick = () => { unlock(); setVoice(!voiceOn); renderDrawer(); };
$('calSaveBtn').onclick = () => { curSeniorObj().armTopY = Math.max(120, Math.min(440, Math.round(vision.currentRawHandY()))); save(); renderDrawer(); go(vision.playerCount > 0 ? 'select' : 'attract'); toast('팔 높이 맞춤 보정이 저장되었습니다.'); };
$('calResetBtn').onclick = () => { curSeniorObj().armTopY = 140; save(); renderDrawer(); toast('표준 높이로 초기화되었습니다.'); };
$('calCloseBtn').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');

function bindSeg(id, key) {
  $(id)?.querySelectorAll('button').forEach(b => b.onclick = () => {
    state[key] = b.dataset.v;
    save(); renderDrawer();
  });
}
bindSeg('themeSeg', 'theme');
bindSeg('postureSeg', 'posture');
bindSeg('speedSeg', 'speed');
bindSeg('modeSeg', 'mode');

$('centerNameInp').oninput = e => { state.centerName = e.target.value.trim() || '노디온 데이케어센터'; save(); renderDrawer(); };
const addSenior = () => { const v = $('addSeniorInp').value.trim(); if (!v) return; state.seniors.push({ name: v, armTopY: 140 }); $('addSeniorInp').value = ''; save(); renderDrawer(); };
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
  drawFx(t);
  requestAnimationFrame(frame);
}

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
  onNeedKey: () => { $('bootTitle').textContent = '라이선스 키를 입력해 주세요'; $('bootMsg').textContent = '처음 한 번만 입력하면 다음부터는 저절로 시작됩니다.'; },
  onLock: () => lockScreen('지금은 이용할 수 없어요', '아래 안내를 확인해 주세요.'),
  onGrant: () => {
    setLocked(false);
    vision.startCamera().then(() => { if (locked) vision.stopCamera(); renderDrawer(); }).catch(() => { renderDrawer(); toast(vision.err || '카메라를 허용해 주세요'); });
    if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  }
});
