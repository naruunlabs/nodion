

import { KIDS_GAMES, createKidsGame } from './games.js';
import { KidsVision, W, H, PCOL } from './vision.js';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';

const STORE_KEY = 'naruunplay.kids.v2';
const state = {
  age: 4,
  mode: 'auto',
  className: '햇살반',
  kids: ['민준', '서윤', '도윤', '하은', '지호'],
  kidIdx: 0,
  logs: []
};
try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) Object.assign(state, sv); } catch (e) {}
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify({ className: state.className, kids: state.kids, kidIdx: state.kidIdx, logs: state.logs.slice(0, 60) })); } catch (e) {} };

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const vision = new KidsVision($('video'));

let view = { s: 1, ox: 0, oy: 0, css: 1, cx: 0, cy: 0 };
function resize() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  const s = Math.min(innerWidth / W, innerHeight / H);
  view = { s: s * dpr, ox: (innerWidth - W * s) / 2 * dpr, oy: (innerHeight - H * s) / 2 * dpr, css: s, cx: (innerWidth - W * s) / 2, cy: (innerHeight - H * s) / 2 };
}
addEventListener('resize', resize); resize();

const CARD_IMG = {};
for (const G of KIDS_GAMES) {
  const im = new Image(); im.src = `./img/card_${G.id}.jpg`;
  im.decode().then(() => { CARD_IMG[G.id] = im; }).catch(() => {});
}

const SLOTS = [
  { x: 255, y: 240, w: 345, h: 196 },
  { x: 1025, y: 240, w: 345, h: 196 },
  { x: 255, y: 492, w: 345, h: 196 },
  { x: 1025, y: 492, w: 345, h: 196 }
];
const TOUCH_S = 0.85;
const RESULT_S = 6;
const CONF = Array.from({ length: 65 }, (_, i) => ({ x: (i * 197) % W, v: 130 + (i * 53) % 170, p: (i * 91) % 740, w: 10 + i % 8, c: ['#FACC15', '#FF7A2F', '#38BDF8', '#34D399', '#F472B6', '#FFFFFF'][i % 6], s: 2 + i % 4 }));

const app = {
  phase: 'attract',
  t: 0, st: 0, presentT: 0, absentT: 0,
  hover: [0, 0, 0, 0],
  gi: -1, game: null, paused: false, result: null
};

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200); }

function curKid() {
  if (state.mode === 'group') return `${state.className} 모두`;
  if (!state.kids.length) return '우리 친구';
  const a = state.kids[state.kidIdx % state.kids.length];
  if (vision.playerCount >= 2 && state.kids.length >= 2) {
    return `${a} · ${state.kids[(state.kidIdx + 1) % state.kids.length]}`;
  }
  return a;
}

function go(ph) {
  app.phase = ph; app.st = app.t; app.paused = false;
  if (ph === 'select' || ph === 'attract') { app.hover = [0, 0, 0, 0]; app.game = null; }
  const inPlay = ph === 'play' || ph === 'count';
  $('dkPause').hidden = !inPlay;
  $('dkHint').hidden = ph !== 'play';
  $('dkSkip').hidden = ph !== 'play';
  $('dkExit').hidden = !inPlay && ph !== 'result';
  $('dkPause').textContent = '⏸ 쉬기';
}

function startGame(idx) {
  unlock();
  app.gi = idx;
  const G = KIDS_GAMES[idx];
  const m = state.mode === 'group' ? 'group' : (vision.playerCount >= 2 ? 'pair' : 'solo');
  app.game = createKidsGame(G.id, { age: state.age, mode: m, vision });
  sfx.go();
  go('count');
}

function finishGame() {
  const G = KIDS_GAMES[app.gi], r = app.game.result();
  const who = curKid(), now = new Date();
  const tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  state.logs.unshift({ time: tm, who, game: G.name, nuri: G.nuri, summary: r.summary });
  save(); renderDrawer();
  app.result = { ...r, who, game: G };
  sfx.star();
  speak(`${who}, 참 잘했어요!`, { priority: true });
  go('result');
}

function update(dt, t) {
  const nP = vision.playerCount;
  if (app.phase === 'attract') {
    if (nP > 0) {
      app.presentT += dt;
      if (app.presentT > 0.6) {
        app.presentT = 0; go('select');
        sfx.pop(); speak('반가워요! 하고 싶은 놀이에 손을 뻗어 보세요!', { priority: true });
      }
    } else app.presentT = 0;
  } else if (app.phase === 'select') {
    if (nP === 0) { app.absentT += dt; if (app.absentT > 6) { app.absentT = 0; go('attract'); } }
    else app.absentT = 0;
    const hs = vision.hands();
    for (let i = 0; i < KIDS_GAMES.length; i++) {
      const s = SLOTS[i];
      const hit = hs.some(h => Math.abs(h.x - s.x) < s.w / 2 + 24 && Math.abs(h.y - s.y) < s.h / 2 + 24);
      if (hit) {
        app.hover[i] += dt;
        if (app.hover[i] >= TOUCH_S) { startGame(i); return; }
      } else app.hover[i] = Math.max(0, app.hover[i] - dt * 2.2);
    }
  } else if (app.phase === 'count') {
    const left = 3 - (t - app.st);
    if (left <= 0) { sfx.go(); go('play'); }
  } else if (app.phase === 'play') {
    if (!app.paused && app.game) {
      app.game.update(dt, t);
      if (app.game.done) finishGame();
    }
  } else if (app.phase === 'result') {
    if (t - app.st >= RESULT_S) go(nP > 0 ? 'select' : 'attract');
  }
}

function drawSurroundCards(t, idle) {

  rr(g, 28, 22, 272, 54, 27);
  g.fillStyle = 'rgba(12,26,46,.76)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#FF7A2F'; g.beginPath(); g.arc(54, 49, 12, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFFFFF'; g.font = '900 17px Archivo,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('NARUUN PLAY KIDS', 76, 50);

  const msg = idle ? '카메라 앞에 서면 놀이가 시작돼요!' : '손을 뻗어 하고 싶은 놀이를 잡아요!';
  g.save();
  g.font = '400 32px "Jua","Noto Sans KR",sans-serif';
  const mw = g.measureText(msg).width + 64;
  rr(g, W / 2 - mw / 2, 20, mw, 58, 29);
  g.fillStyle = idle ? 'rgba(12,26,46,.8)' : 'rgba(255,253,245,.95)'; g.fill();
  g.strokeStyle = idle ? '#38BDF8' : '#FF7A2F'; g.lineWidth = 4; g.stroke();
  g.fillStyle = idle ? '#FFFFFF' : '#C2410C'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(msg, W / 2, 50);
  g.restore();

  const nP = vision.playerCount;
  const sub = `${state.className} · ${curKid()} · 만 ${state.age}세` + (nP ? ` · ${nP >= 2 ? '2인 인식' : '1인 인식'}` : '');
  g.save(); g.font = '800 17px "Noto Sans KR",sans-serif';
  const sw = g.measureText(sub).width + 36;
  rr(g, W / 2 - sw / 2, 86, sw, 34, 17);
  g.fillStyle = 'rgba(12,26,46,.74)'; g.fill();
  g.fillStyle = nP ? '#5EEAD4' : '#CBD5E1'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(sub, W / 2, 103);
  g.restore();

  KIDS_GAMES.forEach((G, i) => {
    const s = SLOTS[i], p = Math.min(1, app.hover[i] / TOUCH_S);
    const bob = Math.sin(t * 2.4 + i * 1.4) * 5;
    const sc = 1 + p * 0.09;
    g.save();
    g.translate(s.x, s.y + bob); g.scale(sc, sc);
    const x0 = -s.w / 2, y0 = -s.h / 2;
    g.shadowColor = p > 0 ? G.color : 'rgba(0,0,0,.45)'; g.shadowBlur = p > 0 ? 36 : 18;
    rr(g, x0, y0, s.w, s.h, 26); g.fillStyle = '#FFFFFF'; g.fill(); g.shadowBlur = 0;

    g.save(); rr(g, x0 + 5, y0 + 5, s.w - 10, s.h - 10, 22); g.clip();
    const im = CARD_IMG[G.id];
    if (im) g.drawImage(im, x0 + 5, y0 + 5, s.w - 10, s.h - 10);
    else { g.fillStyle = G.color; g.fillRect(x0 + 5, y0 + 5, s.w - 10, s.h - 10); }
    const sh = g.createLinearGradient(0, y0 + 70, 0, y0 + s.h);
    sh.addColorStop(0, 'rgba(8,18,34,0)'); sh.addColorStop(1, 'rgba(8,18,34,.86)');
    g.fillStyle = sh; g.fillRect(x0, y0 + 70, s.w, s.h - 70);
    g.restore();

    rr(g, x0, y0, s.w, s.h, 26); g.strokeStyle = p > 0 ? '#FACC15' : G.color; g.lineWidth = p > 0 ? 7 : 5; g.stroke();

    g.font = '900 14px "Noto Sans KR",sans-serif';
    const bw = g.measureText(G.nuri).width + 22;
    rr(g, x0 + 14, y0 + 14, bw, 28, 14); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill();
    g.fillStyle = G.tc; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(G.nuri, x0 + 25, y0 + 28);

    g.font = '400 32px "Jua","Noto Sans KR",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.lineJoin = 'round'; g.strokeStyle = '#0B162C'; g.lineWidth = 8; g.strokeText(G.name, x0 + 18, y0 + s.h - 22);
    g.fillStyle = '#FFFFFF'; g.fillText(G.name, x0 + 18, y0 + s.h - 22);

    if (p > 0.02) {
      rr(g, x0 + 18, y0 + s.h - 14, (s.w - 36) * p, 9, 5);
      g.fillStyle = '#FACC15'; g.fill();
    }
    g.restore();
  });

  if (!idle) vision.drawHands(g, t);
}

function drawCount(t) {
  const G = KIDS_GAMES[app.gi], left = Math.max(0.01, 3 - (t - app.st)), n = Math.ceil(left);
  g.fillStyle = 'rgba(8,18,34,.35)'; g.fillRect(0, 0, W, H);
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = '400 54px "Jua","Noto Sans KR",sans-serif';
  g.strokeStyle = '#0B162C'; g.lineWidth = 14; g.strokeText(G.name, W / 2, 210);
  g.fillStyle = '#FEF08A'; g.fillText(G.name, W / 2, 210);
  const f = 1 - (left % 1 || 1), sc = 1 + (1 - Math.min(1, f / 0.25)) * 0.45;
  g.translate(W / 2, 390); g.scale(sc, sc);
  g.font = '900 170px Archivo,sans-serif';
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 22; g.strokeText(String(n), 0, 0);
  g.strokeStyle = '#0B162C'; g.lineWidth = 12; g.strokeText(String(n), 0, 0);
  g.fillStyle = '#FF9838'; g.fillText(String(n), 0, 0);
  g.restore();
}

function drawResult(t) {
  const e = t - app.st, r = app.result;
  g.fillStyle = 'rgba(8,20,38,.48)'; g.fillRect(0, 0, W, H);

  for (const p of CONF) {
    const y = (p.p + p.v * e) % 760 - 30;
    g.save(); g.translate(p.x + Math.sin(t * p.s + p.p) * 18, y); g.rotate(t * p.s);
    g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * 0.65); g.restore();
  }
  const cw = 580, ch = 370, x = W / 2 - cw / 2, y = 165;
  rr(g, x, y, cw, ch, 34); g.fillStyle = '#FFFDF5'; g.fill();
  g.strokeStyle = '#FBBF24'; g.lineWidth = 8; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '64px sans-serif'; g.fillText('⭐ ⭐ ⭐', W / 2, y + 76);
  g.font = '400 44px "Jua","Noto Sans KR",sans-serif'; g.fillStyle = '#C2410C';
  g.fillText(`${r.who}, 참 잘했어요!`, W / 2, y + 158);
  g.font = '800 22px "Noto Sans KR",sans-serif'; g.fillStyle = '#334155';
  g.fillText(r.summary, W / 2, y + 220);
  rr(g, x + 46, y + 258, cw - 92, 68, 16); g.fillStyle = '#FEF3C7'; g.fill();
  g.font = '800 18px "Noto Sans KR",sans-serif'; g.fillStyle = '#92400E';
  g.fillText(`${r.game.nuri} · ${r.game.name} 완료`, W / 2, y + 292);
  const left = Math.max(0, Math.ceil(RESULT_S - e));
  g.font = '800 18px "Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF';
  g.fillText(`${left}초 뒤 놀이 고르기로 돌아가요`, W / 2, y + ch + 38);
}

function draw(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#06111F'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();

  if (app.phase === 'attract' || app.phase === 'select') {
    vision.drawBackdrop(g);
    drawSurroundCards(t, app.phase === 'attract');
  } else if (app.phase === 'count') {
    app.game.draw(g, t);
    drawCount(t);
  } else if (app.phase === 'play') {
    app.game.draw(g, t);
    if (app.paused) {
      g.fillStyle = 'rgba(8,18,34,.58)'; g.fillRect(0, 0, W, H);
      g.font = '400 54px "Jua","Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('잠시 쉬는 시간이에요', W / 2, H / 2);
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
    if (Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.h / 2) { startGame(i); return; }
  }
});

function buildNotice() {
  const today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
  if (!state.logs.length) return `[${state.className} · ${today}] 완료된 활동이 쌓이면 학부모 알림장 문구가 자동 작성됩니다.`;
  const gs = [...new Set(state.logs.map(l => `${l.game}(${l.nuri})`))].join(', ');
  return `[${state.className} · ${today} 나른플레이 키즈 활동 안내]\n안녕하세요 학부모님! 오늘 아이들과 AI 신체놀이(${gs})를 즐겁게 진행했습니다.`;
}
function renderDrawer() {
  $('classNameInp').value = state.className;
  $('logCount').textContent = state.logs.length;
  $('dkKid').textContent = `${curKid()} · 다음 ▶`;
  $('dkVoice').textContent = voiceOn ? '🔊 음성' : '🔇 음소거';
  $('rosterChips').innerHTML = state.kids.map((n, i) => `
    <span class="chip ${i === state.kidIdx % Math.max(1, state.kids.length) ? 'cur' : ''}" data-i="${i}">
      ${n} <button data-del="${i}" type="button">×</button>
    </span>
  `).join('');
  $('rosterChips').querySelectorAll('.chip').forEach(el => {
    el.onclick = e => {
      if (e.target.dataset.del != null) { state.kids.splice(+e.target.dataset.del, 1); state.kidIdx = 0; }
      else state.kidIdx = +el.dataset.i;
      save(); renderDrawer();
    };
  });
  $('noticePreview').textContent = buildNotice();
  $('logTbody').innerHTML = state.logs.length
    ? state.logs.slice(0, 15).map(l => `<tr><td>${l.time}</td><td>${l.who}</td><td>${l.game}</td><td>${l.summary}</td></tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:#94A3B8;padding:16px">아직 기록이 없습니다</td></tr>';
}

$('dkMenu').onclick = () => { renderDrawer(); $('drawerBg').classList.add('on'); };
$('drawerClose').onclick = () => $('drawerBg').classList.remove('on');
$('drawerBg').onclick = e => { if (e.target === $('drawerBg')) $('drawerBg').classList.remove('on'); };
$('dkKid').onclick = () => {
  unlock();
  if (!state.kids.length) return;
  state.kidIdx = (state.kidIdx + 1) % state.kids.length;
  save(); renderDrawer();
  toast(`다음 차례: ${curKid()}`);
  speak(`다음은 ${curKid()} 차례예요!`, { priority: true });
};
$('dkPause').onclick = () => { app.paused = !app.paused; $('dkPause').textContent = app.paused ? '▶ 계속' : '⏸ 쉬기'; };
$('dkHint').onclick = () => app.game?.hint();
$('dkSkip').onclick = () => app.game?.skip();
$('dkExit').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');
$('dkVoice').onclick = () => { unlock(); setVoice(!voiceOn); renderDrawer(); };
$('dkSnap').onclick = () => {
  try {
    const a = document.createElement('a');
    a.download = `나른플레이키즈_${state.className}_${curKid()}_${new Date().toISOString().slice(0, 10)}.png`;
    a.href = cv.toDataURL('image/png'); a.click();
    toast('알림장용 사진이 저장되었습니다!');
  } catch (e) { toast('사진 저장 실패'); }
};
$('ageSeg').querySelectorAll('button').forEach(b => b.onclick = () => {
  state.age = +b.dataset.v;
  $('ageSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  toast(`만 ${state.age}세 난이도로 설정되었습니다.`);
});
$('modeSeg').querySelectorAll('button').forEach(b => b.onclick = () => {
  state.mode = b.dataset.v;
  $('modeSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderDrawer();
});
$('classNameInp').oninput = e => { state.className = e.target.value.trim() || '햇살반'; save(); renderDrawer(); };
const addKid = () => { const v = $('addChildInp').value.trim(); if (!v) return; state.kids.push(v); $('addChildInp').value = ''; save(); renderDrawer(); };
$('addChildBtn').onclick = addKid;
$('addChildInp').onkeydown = e => { if (e.key === 'Enter') addKid(); };
$('copyNoticeBtn').onclick = async () => { try { await navigator.clipboard.writeText(buildNotice()); toast('알림장 문구 복사 완료!'); } catch (e) {} };
$('printLogBtn').onclick = () => window.print();
$('clearLogBtn').onclick = () => { state.logs = []; save(); renderDrawer(); toast('기록을 비웠습니다.'); };

const fsBtn = $('fsBtn');
fsBtn.onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); };
document.addEventListener('fullscreenchange', () => { fsBtn.hidden = !!document.fullscreenElement; });
cv.addEventListener('dblclick', () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); });

addEventListener('keydown', e => {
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
  vision.update(now, dt);
  update(dt, t);
  draw(t);
  requestAnimationFrame(frame);
}

renderDrawer();
vision.startCamera().catch(() => toast(vision.err || '카메라를 허용해 주세요'));
requestAnimationFrame(frame);
