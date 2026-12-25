
import { KIDS_GAMES, createKidsGame, poseSVG } from './games.js?v=1224d';
import { KidsVision, W, H } from './vision.js?v=1224c';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';
import { startLicense } from './license.js?v=1225a';

const STORE_KEY = 'naruunplay.kids.v2';
const state = { age: 4, mode: 'auto', className: '햇살반', kids: ['민준', '서윤', '도윤', '하은', '지호'], kidIdx: 0, logs: [] };
try { const sv = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); if (sv) Object.assign(state, sv); } catch (e) {}
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify({ className: state.className, kids: state.kids, kidIdx: state.kidIdx, logs: state.logs.slice(0, 60) })); } catch (e) {} };

const $ = id => document.getElementById(id);
const uiLayer = $('uiLayer'), fxCv = $('fxCanvas'), fg = fxCv.getContext('2d');
const vision = new KidsVision($('video'));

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
  { left: 56,  top: 132, cx: 208, cy: 228 },
  { left: 920, top: 132, cx: 1072, cy: 228 },
  { left: 56,  top: 396, cx: 208, cy: 492 },
  { left: 920, top: 396, cx: 1072, cy: 492 }
];
const TOUCH_S = 0.8, RESULT_S = 6;

let stars = [];
function burst(x, y) {
  const cols = ['#FACC15', '#FF7A2F', '#34D399', '#38BDF8', '#F472B6'];
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * 2 * i / 22 + Math.random() * 0.25, v = 180 + Math.random() * 260;
    stars.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, r: 9 + Math.random() * 9, col: cols[i % cols.length], t: 0, rot: Math.random() * 6 });
  }
}

const app = { phase: 'attract', t: 0, st: 0, presentT: 0, absentT: 0, hover: [0, 0, 0, 0], gi: -1, game: null, paused: false };

function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200); }
function curKid() {
  if (state.mode === 'group') return `${state.className} 모두`;
  if (!state.kids.length) return '우리 친구';
  const a = state.kids[state.kidIdx % state.kids.length];
  return vision.playerCount >= 2 && state.kids.length >= 2 ? `${a} · ${state.kids[(state.kidIdx + 1) % state.kids.length]}` : a;
}

function buildCards() {
  $('cardSlots').innerHTML = KIDS_GAMES.map((G, i) => `
    <div class="kid-card click-ok" id="kc${i}" data-i="${i}" style="left:${SLOTS[i].left}px;top:${SLOTS[i].top}px;--kc:${G.color};--ktc:${G.tc}">
      <div class="kid-art">
        ${G.id === 'animals' ? `<div class="pose-preview" role="img" aria-label="${G.name}">${poseSVG('eagle')}${poseSVG('giraffe')}${poseSVG('heart')}</div>` : `<img src="./img/card_${G.id}.jpg" alt="${G.name}">`}
        <span class="kid-nuri">${G.nuri}</span>
        <div class="kid-prog"><i id="kp${i}"></i></div>
      </div>
      <div class="kid-title">${G.name}</div>
    </div>
  `).join('');
  $('cardSlots').querySelectorAll('.kid-card').forEach(el => { el.onclick = () => startGame(+el.dataset.i); });
}

function go(ph) {
  app.phase = ph; app.st = app.t; app.paused = false;
  $('selectWrap').classList.toggle('on', ph === 'attract' || ph === 'select');
  $('playWrap').classList.toggle('on', ph === 'play' || ph === 'count');
  $('centerOv').classList.toggle('on', ph === 'count' || ph === 'result');
  if (ph === 'attract' || ph === 'select') {
    app.hover = [0, 0, 0, 0]; app.game = null; $('playWrap').innerHTML = ''; $('centerOv').innerHTML = '';
    $('selectTop').textContent = ph === 'attract' ? '카메라 앞에 서 주세요!' : '하고 싶은 놀이에 손을 올려요!';
  }
  const inPlay = ph === 'play' || ph === 'count';
  $('dkPause').hidden = !inPlay; $('dkHint').hidden = ph !== 'play'; $('dkSkip').hidden = ph !== 'play'; $('dkExit').hidden = !inPlay && ph !== 'result';
  $('dkPause').textContent = '쉬기';
}

function startGame(idx) {
  unlock();
  app.gi = idx;
  const G = KIDS_GAMES[idx];
  const m = state.mode === 'group' ? 'group' : (vision.playerCount >= 2 ? 'pair' : 'solo');
  $('playWrap').innerHTML = '';
  app.game = createKidsGame(G.id, { age: state.age, mode: m, vision, ui: $('playWrap'), burst });
  sfx.go(); burst(SLOTS[idx].cx, SLOTS[idx].cy);
  go('count');
  $('centerOv').innerHTML = `<div class="count-pill"><span>${G.name}</span><b id="cdN">3</b></div>`;
}

function finishGame() {
  const G = KIDS_GAMES[app.gi], r = app.game.result();
  const who = curKid(), now = new Date();
  const tm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  state.logs.unshift({ time: tm, who, game: G.name, nuri: G.nuri, summary: r.summary });
  save(); renderDrawer();
  sfx.star(); burst(W / 2 - 180, 260); burst(W / 2 + 180, 260);
  speak(`${who}, 참 잘했어요!`, { priority: true });
  go('result');
  $('centerOv').innerHTML = `
    <div class="res-box">
      <div style="font-size:54px;letter-spacing:8px">⭐⭐⭐</div>
      <h2>${who}, 참 잘했어요!</h2>
      <p>${r.summary}</p>
      <div style="display:inline-block;padding:8px 18px;border-radius:999px;background:#FEF3C7;color:#92400E;font:800 15px 'Noto Sans KR',sans-serif">${G.nuri} · ${G.name} 완료</div>
      <div style="margin-top:16px;font:700 15px 'Noto Sans KR',sans-serif;color:#64748B" id="resCd">${RESULT_S}초 뒤 놀이 고르기로 돌아가요</div>
    </div>
  `;
}

function update(dt, t) {
  const nP = vision.playerCount;
  $('statusChip').textContent = `${state.className} · ${curKid()} · ${nP ? (nP >= 2 ? '2인 인식' : '1인 인식') : '대기 중'}`;
  for (const q of stars) { q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += 5 * dt; }
  stars = stars.filter(q => q.t < 0.95);

  if (app.phase === 'attract') {
    if (nP > 0) {
      app.presentT += dt;
      if (app.presentT > 0.6) { app.presentT = 0; go('select'); sfx.pop(); speak('반가워요! 하고 싶은 놀이에 손을 뻗어 보세요!', { priority: true }); }
    } else app.presentT = 0;
  } else if (app.phase === 'select') {
    if (nP === 0) { app.absentT += dt; if (app.absentT > 6) { app.absentT = 0; go('attract'); } } else app.absentT = 0;
    const hs = vision.hands();
    for (let i = 0; i < KIDS_GAMES.length; i++) {
      const s = SLOTS[i];
      const hit = hs.some(h => Math.abs(h.x - s.cx) < 162 && Math.abs(h.y - s.cy) < 108);
      if (hit) {
        app.hover[i] += dt;
        if (app.hover[i] >= TOUCH_S) { startGame(i); return; }
      } else app.hover[i] = Math.max(0, app.hover[i] - dt * 2.2);
      const p = Math.min(1, app.hover[i] / TOUCH_S);
      $('kc' + i)?.classList.toggle('hovering', p > 0.05);
      const bar = $('kp' + i); if (bar) bar.style.width = `${p * 100}%`;
    }
  } else if (app.phase === 'count') {
    const left = 3 - (t - app.st);
    const el = $('cdN'); if (el) el.textContent = String(Math.max(1, Math.ceil(left)));
    if (left <= 0) { sfx.go(); go('play'); }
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
  if (app.phase !== 'attract' && app.phase !== 'result') { vision.drawBones(fg); vision.drawHands(fg, t); }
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

function buildNotice() {
  const today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
  if (!state.logs.length) return `[${state.className} · ${today}] 완료된 활동이 쌓이면 알림장 문구가 자동 정리됩니다.`;
  const gs = [...new Set(state.logs.map(l => `${l.game}(${l.nuri})`))].join(', ');
  return `[${state.className} · ${today} 노디온플레이 키즈]\n안녕하세요 학부모님! 오늘 아이들과 AI 신체놀이(${gs})를 즐겁게 진행했습니다.`;
}
function renderDrawer() {
  $('classNameInp').value = state.className;
  $('logCount').textContent = state.logs.length;
  $('dkKid').textContent = `${curKid()} · 다음 ▶`;
  $('dkVoice').textContent = voiceOn ? '음성 켜짐' : '음소거';
  $('rosterChips').innerHTML = state.kids.map((n, i) => `
    <span class="chip ${i === state.kidIdx % Math.max(1, state.kids.length) ? 'cur' : ''}" data-i="${i}">${n} <button data-del="${i}" type="button">×</button></span>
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
$('dkKid').onclick = () => { unlock(); if (!state.kids.length) return; state.kidIdx = (state.kidIdx + 1) % state.kids.length; save(); renderDrawer(); toast(`다음 차례: ${curKid()}`); speak(`다음은 ${curKid()} 차례예요!`, { priority: true }); };
$('dkPause').onclick = () => { app.paused = !app.paused; $('dkPause').textContent = app.paused ? '계속' : '쉬기'; };
$('dkHint').onclick = () => app.game?.hint();
$('dkSkip').onclick = () => app.game?.skip();
$('dkExit').onclick = () => go(vision.playerCount > 0 ? 'select' : 'attract');
$('dkVoice').onclick = () => { unlock(); setVoice(!voiceOn); renderDrawer(); };
$('dkSnap').onclick = () => {
  try {
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    const c = tmp.getContext('2d');
    const v = $('video');
    if (v.readyState >= 2) { c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(v, 0, 0, W, H); c.restore(); }
    c.drawImage(fxCv, 0, 0, W, H);
    const a = document.createElement('a');
    a.download = `노디온플레이키즈_${state.className}_${curKid()}_${new Date().toISOString().slice(0, 10)}.png`;
    a.href = tmp.toDataURL('image/png'); a.click();
    toast('알림장용 사진이 저장되었습니다!');
  } catch (e) { toast('사진 저장 실패'); }
};
$('ageSeg').querySelectorAll('button').forEach(b => b.onclick = () => { state.age = +b.dataset.v; $('ageSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
$('modeSeg').querySelectorAll('button').forEach(b => b.onclick = () => { state.mode = b.dataset.v; $('modeSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderDrawer(); });
$('classNameInp').oninput = e => { state.className = e.target.value.trim() || '햇살반'; save(); renderDrawer(); };
const addKid = () => { const v = $('addChildInp').value.trim(); if (!v) return; state.kids.push(v); $('addChildInp').value = ''; save(); renderDrawer(); };
$('addChildBtn').onclick = addKid; $('addChildInp').onkeydown = e => { if (e.key === 'Enter') addKid(); };
$('copyNoticeBtn').onclick = async () => { try { await navigator.clipboard.writeText(buildNotice()); toast('알림장 문구 복사 완료!'); } catch (e) {} };
$('printLogBtn').onclick = () => window.print();
$('clearLogBtn').onclick = () => { state.logs = []; save(); renderDrawer(); toast('기록을 비웠습니다.'); };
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
  drawFx(t);
  requestAnimationFrame(frame);
}

buildCards();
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
    vision.startCamera().then(() => { if (locked) vision.stopCamera(); }).catch(() => toast(vision.err || '카메라를 허용해 주세요'));
    if (!looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
  }
});
