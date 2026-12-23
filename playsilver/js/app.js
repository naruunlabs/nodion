

import { SILVER_GAMES, createSilverGame, drawGlassTopHud } from './games.js';
import { SilverVision, W, H } from './vision.js';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';

const STORE_KEY = 'naruunplay.silver.v2';
const state = {
  posture: 'seated',
  speed: 'slow',
  mode: 'auto',
  centerName: '나른 데이케어센터',
  seniors: [
    { name: '김영순 어르신', armTopY: 140 },
    { name: '박철수 어르신', armTopY: 140 },
    { name: '이옥자 어르신', armTopY: 260 },
    { name: '최병호 어르신', armTopY: 140 }
  ],
  seniorIdx: 0,
  logs: []
};
try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) Object.assign(state, sv); } catch (e) {}
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify({ centerName: state.centerName, seniors: state.seniors, seniorIdx: state.seniorIdx, logs: state.logs.slice(0, 100) })); } catch (e) {} };

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const vision = new SilverVision($('video'));

let view = { s: 1, ox: 0, oy: 0, css: 1, cx: 0, cy: 0 };
function resize() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  const s = Math.min(innerWidth / W, innerHeight / H);
  view = { s: s * dpr, ox: (innerWidth - W * s) / 2 * dpr, oy: (innerHeight - H * s) / 2 * dpr, css: s, cx: (innerWidth - W * s) / 2, cy: (innerHeight - H * s) / 2 };
}
addEventListener('resize', resize); resize();

const SLOTS = [
  { x: 240, y: 245, w: 330, h: 175 },
  { x: 1040, y: 245, w: 330, h: 175 },
  { x: 240, y: 465, w: 330, h: 175 },
  { x: 1040, y: 465, w: 330, h: 175 }
];
const TOUCH_S = 0.9;
const RESULT_S = 6;

const app = {
  phase: 'attract',
  t: 0, st: 0, presentT: 0, absentT: 0,
  hover: [0, 0, 0, 0],
  gi: -1, game: null, paused: false, result: null
};

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400); }

function curSeniorObj() {
  if (!state.seniors.length) return { name: '참여 어르신', armTopY: 140 };
  return state.seniors[state.seniorIdx % state.seniors.length];
}
function curWho() {
  if (state.mode === 'group') return `${state.centerName} 어르신 모두`;
  const a = curSeniorObj().name;
  if (vision.playerCount >= 2 && state.seniors.length >= 2) {
    return `${a} · ${state.seniors[(state.seniorIdx + 1) % state.seniors.length].name}`;
  }
  return a;
}

function go(ph) {
  app.phase = ph; app.st = app.t; app.paused = false;
  if (ph !== 'calibrate') $('calOv').classList.remove('on');
  if (ph === 'attract' || ph === 'select') { app.hover = [0, 0, 0, 0]; app.game = null; }
  const inPlay = ph === 'play' || ph === 'count';
  $('dkPause').hidden = !inPlay;
  $('dkHint').hidden = ph !== 'play';
  $('dkSkip').hidden = ph !== 'play';
  $('dkStop').hidden = !inPlay && ph !== 'result';
  $('dkPause').textContent = '잠시 쉬기';
}

function startProgram(idx) {
  unlock();
  app.gi = idx;
  const G = SILVER_GAMES[idx];
  vision.setCalibration(curSeniorObj().armTopY);
  const m = state.mode === 'group' ? 'group' : (vision.playerCount >= 2 ? 'pair' : 'solo');
  app.game = createSilverGame(G.id, { speed: state.speed, mode: m, posture: state.posture, vision, who: curWho() });
  sfx.ok();
  go('count');
}

function finishProgram() {
  const G = SILVER_GAMES[app.gi], r = app.game.result();
  const who = curWho(), now = new Date();
  const tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const pLab = state.posture === 'seated' ? '앉아서' : '서서';
  state.logs.unshift({ time: tm, who, game: G.name, domain: G.domain, summary: `[${pLab}] ${r.summary}` });
  save(); renderDrawer();
  app.result = { ...r, who, game: G };
  sfx.clap();
  speak(`${who}, 오늘도 정말 잘하셨습니다.`, { priority: true });
  go('result');
}

function update(dt, t) {
  vision.setCalibration(curSeniorObj().armTopY);
  const nP = vision.playerCount;
  if (app.phase === 'attract') {
    if (nP > 0) {
      app.presentT += dt;
      if (app.presentT > 0.7) {
        app.presentT = 0; go('select'); sfx.ok();
        speak('안녕하세요. 원하시는 건강 케어 프로그램에 손을 올려 보세요.', { priority: true });
      }
    } else app.presentT = 0;
  } else if (app.phase === 'select') {
    if (nP === 0) { app.absentT += dt; if (app.absentT > 7) { app.absentT = 0; go('attract'); } }
    else app.absentT = 0;
    const hs = vision.hands();
    for (let i = 0; i < SILVER_GAMES.length; i++) {
      const s = SLOTS[i];
      const hit = hs.some(h => Math.abs(h.x - s.x) < s.w / 2 + 26 && Math.abs(h.y - s.y) < s.h / 2 + 26);
      if (hit) {
        app.hover[i] += dt;
        if (app.hover[i] >= TOUCH_S) { startProgram(i); return; }
      } else app.hover[i] = Math.max(0, app.hover[i] - dt * 2);
    }
  } else if (app.phase === 'count') {
    if (3 - (t - app.st) <= 0) { sfx.ok(); go('play'); }
  } else if (app.phase === 'play') {
    if (!app.paused && app.game) {
      app.game.update(dt, t);
      if (app.game.done) finishProgram();
    }
  } else if (app.phase === 'result') {
    if (t - app.st >= RESULT_S) go(nP > 0 ? 'select' : 'attract');
  }
}

function drawSurroundCards(t, idle) {
  const sr = curSeniorObj();
  const calTxt = sr.armTopY > 160 ? `보정 ${Math.round((1 - sr.armTopY / 580) * 100)}%` : '표준';
  drawGlassTopHud(g, {
    sub: idle ? 'STANDBY · SIT IN FRONT OF CAMERA' : 'SELECT WELLNESS PROGRAM',
    title: idle ? '카메라 앞에 편안히 앉으시면 시작됩니다' : '원하시는 프로그램에 손을 뻗어 주세요',
    rightLabel: `팔 높이 ${calTxt}`,
    rightVal: vision.playerCount ? `${vision.playerCount}인 인식` : '대기 중',
    who: curWho()
  });

  SILVER_GAMES.forEach((G, i) => {
    const s = SLOTS[i], p = Math.min(1, app.hover[i] / TOUCH_S);
    const sc = 1 + p * 0.06;
    g.save(); g.translate(s.x, s.y); g.scale(sc, sc);
    const x0 = -s.w / 2, y0 = -s.h / 2;
    if (p > 0) { g.shadowColor = G.color; g.shadowBlur = 32; }
    rr(g, x0, y0, s.w, s.h, 24);
    g.fillStyle = p > 0 ? 'rgba(18,38,58,.92)' : 'rgba(13,25,40,.8)'; g.fill(); g.shadowBlur = 0;
    g.strokeStyle = p > 0 ? G.color : 'rgba(255,255,255,.2)'; g.lineWidth = p > 0 ? 4 : 1.8; g.stroke();

    rr(g, x0 + 14, y0 + 22, 6, s.h - 44, 3); g.fillStyle = G.color; g.fill();

    g.fillStyle = G.color; g.font = '800 12px Archivo,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(G.en, x0 + 34, y0 + 40);
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(x0 + s.w - 34, y0 + 36, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = G.color; g.font = '900 16px Archivo,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(`0${i + 1}`, x0 + s.w - 34, y0 + 37);

    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#FFFFFF'; g.font = '900 28px "Noto Sans KR",sans-serif';
    g.fillText(G.name, x0 + 34, y0 + 84);
    g.fillStyle = '#CBD5E1'; g.font = '700 15px "Noto Sans KR",sans-serif';
    g.fillText(G.desc, x0 + 34, y0 + 118);
    g.fillStyle = '#94A3B8'; g.font = '700 13px "Noto Sans KR",sans-serif';
    g.fillText(G.domain, x0 + 34, y0 + 146);

    if (p > 0.02) {
      rr(g, x0 + 24, y0 + s.h - 14, (s.w - 48) * p, 6, 3);
      g.fillStyle = G.color; g.fill();
    }
    g.restore();
  });

  if (!idle) vision.drawHands(g, t);
}

function drawCount(t) {
  const G = SILVER_GAMES[app.gi], left = Math.max(0.01, 3 - (t - app.st)), n = Math.ceil(left);
  g.fillStyle = 'rgba(7,17,30,.52)'; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = 370, R = 110;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = 'rgba(13,25,40,.88)'; g.fill();
  g.strokeStyle = G.color; g.lineWidth = 8; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#5EEAD4'; g.font = '900 32px "Noto Sans KR",sans-serif';
  g.fillText(G.name, cx, 200);
  g.fillStyle = '#FFFFFF'; g.font = '900 116px Archivo,sans-serif';
  g.fillText(String(n), cx, cy + 4);
}

function drawResult(t) {
  const e = t - app.st, r = app.result;
  g.fillStyle = 'rgba(7,17,30,.58)'; g.fillRect(0, 0, W, H);
  const cw = 600, ch = 390, x = W / 2 - cw / 2, y = 155;
  rr(g, x, y, cw, ch, 28); g.fillStyle = 'rgba(13,25,40,.92)'; g.fill();
  g.strokeStyle = '#2DD4BF'; g.lineWidth = 3; g.stroke();

  const cx = W / 2, cy = y + 96, R = 52;
  const rg = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  rg.addColorStop(0, '#2DD4BF'); rg.addColorStop(1, '#FBBF24');
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.strokeStyle = rg; g.lineWidth = 10; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#FFFFFF'; g.font = '900 24px Archivo,sans-serif'; g.fillText('100%', cx, cy);

  g.fillStyle = '#5EEAD4'; g.font = '800 13px Archivo,sans-serif';
  g.fillText('WELLNESS SESSION COMPLETE', cx, y + 174);
  g.fillStyle = '#FFFFFF'; g.font = '900 34px "Noto Sans KR",sans-serif';
  g.fillText(`${r.who}, 참 잘하셨습니다`, cx, y + 220);
  g.fillStyle = '#CBD5E1'; g.font = '700 20px "Noto Sans KR",sans-serif';
  g.fillText(r.summary, cx, y + 268);
  rr(g, x + 56, y + 300, cw - 112, 48, 12); g.fillStyle = 'rgba(45,212,191,.14)'; g.fill();
  g.fillStyle = '#5EEAD4'; g.font = '800 16px "Noto Sans KR",sans-serif';
  g.fillText('참여 일지에 자동 기록되었습니다', cx, y + 324);

  const left = Math.max(0, Math.ceil(RESULT_S - e));
  g.fillStyle = '#94A3B8'; g.font = '700 17px "Noto Sans KR",sans-serif';
  g.fillText(`${left}초 뒤 프로그램 선택으로 돌아갑니다`, cx, y + ch + 36);
}

function drawCalibrate() {
  vision.drawBackdrop(g);
  drawGlassTopHud(g, { sub: 'RANGE CALIBRATION', title: '어르신 팔 높이 맞춤 보정', rightLabel: 'TARGET', rightVal: curSeniorObj().name });
  const ry = vision.currentRawHandY();
  g.save();
  g.strokeStyle = '#2DD4BF'; g.lineWidth = 5; g.setLineDash([12, 8]);
  g.beginPath(); g.moveTo(0, ry); g.lineTo(W, ry); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#5EEAD4'; g.font = '900 24px "Noto Sans KR",sans-serif'; g.textAlign = 'center';
  g.fillText(`현재 감지 높이 ${Math.round((1 - ry / H) * 100)}%`, W / 2, Math.max(125, ry - 18));
  g.restore();
  $('calMsg').textContent = `감지된 팔 높이: ${Math.round((1 - ry / H) * 100)}% — 무리 없이 편한 높이에서 [이 높이로 저장]을 눌러 주세요.`;
}

function draw(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#07111E'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();

  if (app.phase === 'calibrate') drawCalibrate();
  else if (app.phase === 'attract' || app.phase === 'select') {
    vision.drawBackdrop(g);
    drawSurroundCards(t, app.phase === 'attract');
  } else if (app.phase === 'count') {
    app.game.draw(g, t);
    drawCount(t);
  } else if (app.phase === 'play') {
    app.game.draw(g, t);
    if (app.paused) {
      g.fillStyle = 'rgba(7,17,30,.64)'; g.fillRect(0, 0, W, H);
      g.font = '900 44px "Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('잠시 쉬어가는 시간입니다', W / 2, H / 2);
    }
  } else if (app.phase === 'result') {
    vision.drawBackdrop(g);
    drawResult(t);
  }
  g.restore();
}

cv.addEventListener('pointerdown', e => {
  unlock();
  if (app.phase !== 'attract' && app.phase !== 'select') return;
  const x = (e.clientX - view.cx) / view.css, y = (e.clientY - view.cy) / view.css;
  for (let i = 0; i < SLOTS.length; i++) {
    const s = SLOTS[i];
    if (Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.h / 2) { startProgram(i); return; }
  }
});

function renderDrawer() {
  $('centerNameInp').value = state.centerName;
  $('repCenter').textContent = state.centerName;
  $('repDate').textContent = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
  $('logCount').textContent = state.logs.length;
  $('dkSenior').textContent = `${curSeniorObj().name} · 다음 ▶`;
  $('dkVoice').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐';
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
    : '<tr><td colspan="4" style="text-align:center;color:#94A3B8;padding:16px">아직 기록이 없습니다</td></tr>';
}

$('dkMenu').onclick = () => { renderDrawer(); $('drawerBg').classList.add('on'); };
$('drawerClose').onclick = () => $('drawerBg').classList.remove('on');
$('drawerBg').onclick = e => { if (e.target === $('drawerBg')) $('drawerBg').classList.remove('on'); };
$('dkSenior').onclick = () => {
  unlock();
  if (!state.seniors.length) return;
  state.seniorIdx = (state.seniorIdx + 1) % state.seniors.length;
  save(); renderDrawer();
  toast(`다음 어르신: ${curWho()}`);
  speak(`다음은 ${curWho()} 차례입니다.`, { priority: true });
};
$('dkPause').onclick = () => { app.paused = !app.paused; $('dkPause').textContent = app.paused ? '계속하기' : '잠시 쉬기'; };
$('dkHint').onclick = () => app.game?.hint();
$('dkSkip').onclick = () => app.game?.skip();
$('dkStop').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');
$('dkVoice').onclick = () => { unlock(); setVoice(!voiceOn); renderDrawer(); };

$('dkCal').onclick = () => {
  unlock(); go('calibrate'); $('calOv').classList.add('on');
  speak('편안하게 올릴 수 있는 높이까지 팔을 들어 주세요.', { priority: true });
};
$('calSaveBtn').onclick = () => {
  curSeniorObj().armTopY = Math.max(120, Math.min(440, Math.round(vision.currentRawHandY())));
  save(); renderDrawer(); go(vision.playerCount > 0 ? 'select' : 'attract');
  toast(`${curSeniorObj().name} 팔 높이 보정이 저장되었습니다.`);
  speak('팔 높이 보정이 완료되었습니다.', { priority: true });
};
$('calResetBtn').onclick = () => { curSeniorObj().armTopY = 140; save(); renderDrawer(); toast('표준 높이로 초기화되었습니다.'); };
$('calCloseBtn').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');

function bindSeg(id, key) {
  $(id).querySelectorAll('button').forEach(b => b.onclick = () => {
    state[key] = b.dataset.v;
    $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    renderDrawer();
  });
}
bindSeg('postureSeg', 'posture');
bindSeg('speedSeg', 'speed');
bindSeg('modeSeg', 'mode');

$('centerNameInp').oninput = e => { state.centerName = e.target.value.trim() || '나른 데이케어센터'; save(); renderDrawer(); };
const addSenior = () => { const v = $('addSeniorInp').value.trim(); if (!v) return; state.seniors.push({ name: v, armTopY: 140 }); $('addSeniorInp').value = ''; save(); renderDrawer(); };
$('addSeniorBtn').onclick = addSenior;
$('addSeniorInp').onkeydown = e => { if (e.key === 'Enter') addSenior(); };
$('printLogBtn').onclick = () => window.print();
$('clearLogBtn').onclick = () => { state.logs = []; save(); renderDrawer(); toast('활동 기록을 비웠습니다.'); };

const fsBtn = $('fsBtn');
fsBtn.onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); };
document.addEventListener('fullscreenchange', () => { fsBtn.hidden = !!document.fullscreenElement; });
cv.addEventListener('dblclick', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); });

addEventListener('keydown', e => {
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
  vision.update(now);
  update(dt, t);
  draw(t);
  requestAnimationFrame(frame);
}

renderDrawer();
vision.startCamera().catch(() => toast(vision.err || '카메라를 허용해 주세요'));
requestAnimationFrame(frame);
