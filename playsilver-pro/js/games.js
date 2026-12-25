
import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

export const SILVER_GAMES = [
  { id: 'stretch', en: 'UPPER MOBILITY', name: '활력 체조', badge: '상체 활력', img: './img/card_stretch.jpg', desc: '원형 링 가이드 · 상체 6동작', domain: '신체 · 상체 스트레칭', color: '#10B981' },
  { id: 'lantern', en: 'BRAIN LIGHTS',   name: '기억의 불빛',     badge: '인지 자극', img: './img/card_lantern.jpg', desc: '크리스탈 라이트 순서 기억',  domain: '인지 · 작업기억 반응', color: '#F59E0B' },
  { id: 'harvest', en: 'REACH & TOUCH',  name: '과일 따기',   badge: '리듬 반응', img: './img/card_harvest.jpg', desc: '좌우 팔 뻗기 · 과일 터치',  domain: '신체 · 상지 가동범위', color: '#10B981' },
  { id: 'market',  en: 'MEMORY CARE',    name: '시장 보기',   badge: '생활 인지', img: './img/card_market.jpg',  desc: '신선 식재료 기억해 담기',   domain: '인지 · 단기기억 케어', color: '#0EA5E9' }
];

function foodSVG(id, sz = 72) {
  const m = {
    peach: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fp" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FEF3C7"/><stop offset="50%" stop-color="#FDA4AF"/><stop offset="100%" stop-color="#F43F5E"/></radialGradient></defs><path d="M32 16c-11-3-21 6-21 19 0 12 10 21 21 23 11-2 21-11 21-23 0-13-10-22-21-19z" fill="url(#fp)"/><path d="M32 16c-2 8-1 19 0 38" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/><path d="M32 16c2-6 9-10 14-8-3 5-8 8-14 8z" fill="#22C55E"/><ellipse cx="22" cy="27" rx="4" ry="7" fill="#fff" opacity=".38" transform="rotate(-18 22 27)"/></svg>`,
    greenapple: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fga" cx="34%" cy="28%" r="72%"><stop offset="0%" stop-color="#D9F99D"/><stop offset="55%" stop-color="#84CC16"/><stop offset="100%" stop-color="#4D7C0F"/></radialGradient></defs><path d="M32 18c-10-4-20 4-20 17 0 13 9 23 16 23 3 0 4-1.5 4-1.5s1 1.5 4 1.5c7 0 16-10 16-23 0-13-10-21-20-17z" fill="url(#fga)"/><path d="M32 18c1-5 2-8 4-10" stroke="#78350F" stroke-width="2.5" stroke-linecap="round"/><path d="M33 17c4-5 10-7 13-5-3 4-8 6-13 5z" fill="#16A34A"/><ellipse cx="22" cy="27" rx="4" ry="7" fill="#fff" opacity=".4" transform="rotate(-20 22 27)"/></svg>`,
    apple: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fa" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FDA4AF"/><stop offset="55%" stop-color="#F43F5E"/><stop offset="100%" stop-color="#BE123C"/></radialGradient></defs><path d="M32 18c-10-4-20 4-20 17 0 13 9 23 16 23 3 0 4-1.5 4-1.5s1 1.5 4 1.5c7 0 16-10 16-23 0-13-10-21-20-17z" fill="url(#fa)"/><path d="M32 18c2-6 8-10 13-9-2 5-7 9-13 9z" fill="#10B981"/><ellipse cx="22" cy="27" rx="4" ry="7" fill="#fff" opacity=".35" transform="rotate(-20 22 27)"/></svg>`,
    orange: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fo" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#FDE68A"/><stop offset="55%" stop-color="#FB923C"/><stop offset="100%" stop-color="#EA580C"/></radialGradient></defs><circle cx="32" cy="35" r="22" fill="url(#fo)"/><path d="M32 13c4-5 11-6 14-4-3 5-9 6-14 4z" fill="#22C55E"/><ellipse cx="23" cy="26" rx="5" ry="3" fill="#fff" opacity=".4" transform="rotate(-30 23 26)"/></svg>`,
    grape: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M32 14c4-5 10-6 13-4-2 5-8 6-13 4z" fill="#22C55E"/><g fill="#A3E635" stroke="#4D7C0F" stroke-width="1.5"><circle cx="24" cy="24" r="7"/><circle cx="32" cy="23" r="7"/><circle cx="40" cy="24" r="7"/><circle cx="20" cy="34" r="7"/><circle cx="28" cy="34" r="7"/><circle cx="36" cy="34" r="7"/><circle cx="44" cy="34" r="7"/><circle cx="25" cy="44" r="7"/><circle cx="33" cy="44" r="7"/><circle cx="39" cy="44" r="7"/><circle cx="32" cy="53" r="7"/></g></svg>`,
    milk: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M18 22l14-12 14 12v34a4 4 0 01-4 4H22a4 4 0 01-4-4V22z" fill="#F8FAFC" stroke="#38BDF8" stroke-width="2.5"/><rect x="18" y="30" width="28" height="14" fill="#38BDF8"/><path d="M18 22h28" stroke="#BAE6FD" stroke-width="2"/></svg>`,
    bread: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M14 26c0-9 8-14 18-14s18 5 18 14c3 2 4 5 4 9v15a5 5 0 01-5 5H15a5 5 0 01-5-5V35c0-4 1-7 4-9z" fill="#FDE68A" stroke="#D97706" stroke-width="3"/><rect x="17" y="27" width="30" height="22" rx="6" fill="#FFFBEB"/></svg>`,
    egg: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><ellipse cx="22" cy="38" rx="11" ry="15" fill="#FDE68A" stroke="#F59E0B" stroke-width="2"/><ellipse cx="42" cy="38" rx="11" ry="15" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/><ellipse cx="32" cy="26" rx="11" ry="15" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/></svg>`,
    broccoli: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><rect x="26" y="34" width="12" height="22" rx="5" fill="#86EFAC"/><g fill="#16A34A"><circle cx="22" cy="28" r="11"/><circle cx="42" cy="28" r="11"/><circle cx="32" cy="20" r="13"/><circle cx="32" cy="30" r="10"/></g></svg>`,
    fish: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M8 32c8-11 22-14 36-7l12-9-4 16 4 16-12-9c-14 7-28 4-36-7z" fill="#60A5FA" stroke="#E0F2FE" stroke-width="2"/><circle cx="19" cy="30" r="2.8" fill="#0F172A"/></svg>`
  };
  return m[id] || m.peach;
}

function holoFigureSVG(id) {
  const arms = {
    both_up:  'M46 96 C26 78, 22 46, 36 18 M114 96 C134 78, 138 46, 124 18',
    open:     'M48 96 C30 96, 16 92, 10 86 M112 96 C130 96, 144 92, 150 86',
    right_up: 'M48 96 C36 116, 36 132, 42 146 M114 96 C134 76, 136 44, 122 18',
    left_up:  'M46 96 C26 76, 24 44, 38 18 M112 96 C124 116, 124 132, 118 146',
    clap:     'M48 98 C50 118, 66 116, 76 106 M112 98 C110 118, 94 116, 84 106',
    tilt:     'M48 104 C28 96, 20 76, 26 56 M112 90 C130 78, 140 58, 132 36'
  }[id] || 'M46 96 C26 78, 22 46, 36 18 M114 96 C134 78, 138 46, 124 18';

  return `<svg class="holo-fig" viewBox="0 0 160 175" aria-hidden="true">
    <defs>
      <linearGradient id="hgBody" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#A7F3D0" stop-opacity=".92"/>
        <stop offset="52%" stop-color="#34D399" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#0EA5E9" stop-opacity=".75"/>
      </linearGradient>
      <radialGradient id="hgGlow" cx="50%" cy="45%" r="50%">
        <stop offset="0%" stop-color="#34D399" stop-opacity=".28"/>
        <stop offset="100%" stop-color="#34D399" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="80" cy="112" rx="58" ry="52" fill="url(#hgGlow)"/>
    <ellipse cx="80" cy="112" rx="50" ry="15" fill="none" stroke="rgba(16,185,129,.42)" stroke-width="2.5" stroke-dasharray="6 5"/>
    <circle cx="80" cy="62" r="19" fill="url(#hgBody)" stroke="rgba(255,255,255,.85)" stroke-width="1.8"/>
    <path d="M52 94 C52 84, 108 84, 108 94 L103 158 C102 164, 58 164, 57 158 Z" fill="url(#hgBody)" stroke="rgba(255,255,255,.85)" stroke-width="1.8"/>
    <path d="${arms}" fill="none" stroke="url(#hgBody)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${arms}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

function createStretch({ speed, mode, vision, ui, hud }) {
  const MOVES = [
    { id: 'both_up',  en: 'ARM RAISE STRETCH', name: '양팔 천천히 올리기', say: '숨을 들이마시며 두 팔을 편한 높이까지 천천히 올려 보세요.' },
    { id: 'open',     en: 'CHEST OPENER',      name: '가슴 활짝 펴기',     say: '양팔을 옆으로 활짝 펴서 가슴을 시원하게 열어 주세요.' },
    { id: 'right_up', en: 'RIGHT ARM REACH',   name: '오른팔 하늘로 쭉',   say: '오른팔을 편한 높이까지 천천히 올려 보세요.' },
    { id: 'left_up',  en: 'LEFT ARM REACH',    name: '왼팔 하늘로 쭉',     say: '이번엔 왼팔을 하늘로 천천히 올려 보세요.' },
    { id: 'clap',     en: 'RHYTHM CLAP',       name: '경쾌한 박수 치기',   say: '앞에서 두 손을 모아 경쾌하게 박수를 쳐 볼까요?' },
    { id: 'tilt',     en: 'SIDE BALANCE',      name: '어깨 좌우 기울기',   say: '어깨 힘을 빼고 상체를 좌우로 부드럽게 기울여 보세요.' }
  ];
  const HOLD = mode === 'group' ? (speed === 'slow' ? 5.0 : 3.8) : (speed === 'slow' ? 2.4 : 1.8);
  const CIRC = 2 * Math.PI * 66;
  let idx = 0, hold = 0, restT = 0, done = false, el = 0, isOk = false;

  ui.innerHTML = `
    <div class="stretch-card glass">
      <div class="ring-box">
        <svg class="prog" viewBox="0 0 156 156">
          <defs><linearGradient id="sg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#34D399"/><stop offset="100%" stop-color="#0EA5E9"/></linearGradient></defs>
          <circle cx="78" cy="78" r="66" fill="none" stroke="var(--ring-track)" stroke-width="12"/>
          <circle id="stRing" cx="78" cy="78" r="66" fill="none" stroke="url(#sg)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/>
        </svg>
        <div class="ring-center">
          <div class="ring-pct" id="stPct">0%</div>
          <div class="ring-cap">진행률</div>
        </div>
      </div>
      <div class="holo-wrap" id="stIco"></div>
      <div class="st-title">활력 체조</div>
      <div class="st-move" id="stName"></div>
      <div class="st-meta">
        <div>AI 가이드 · <b id="stForm">자세 추적 중</b></div>
      </div>
    </div>
    <div class="ar-praise glass" id="stPraise">좋아요!</div>
  `;

  function syncCard() {
    const m = MOVES[Math.min(idx, MOVES.length - 1)];
    ui.querySelector('#stIco').innerHTML = holoFigureSVG(m.id);
    ui.querySelector('#stName').textContent = m.name;
    hud({ sub: `활력 체조 · ${m.name}`, step: idx, totalSteps: MOVES.length, time: el, rightCap: '동작', rightVal: `${Math.min(idx + 1, MOVES.length)} / ${MOVES.length}` });
  }
  function announce() {
    if (idx >= MOVES.length) { done = true; sfx.clap(); return; }
    hold = 0; restT = 0; isOk = false; syncCard();
    speak(`${idx + 1}번째 동작, ${MOVES[idx].name}. ${MOVES[idx].say}`, { priority: true });
  }
  announce();

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(MOVES[idx].say, { priority: true }); },
    skip() { idx++; announce(); },
    update(dt) {
      if (done) return;
      el += dt;
      const praise = ui.querySelector('#stPraise');
      if (restT > 0) {
        restT -= dt;
        praise.textContent = '참 잘하셨습니다!';
        praise.classList.add('on');
        if (restT <= 0) { praise.classList.remove('on'); idx++; announce(); }
        return;
      }
      isOk = mode === 'group' ? true : vision.checkStretch(MOVES[idx].id);
      if (isOk) hold += dt; else hold = Math.max(0, hold - dt * 0.4);
      const p = Math.min(1, hold / HOLD);
      ui.querySelector('#stRing').setAttribute('stroke-dashoffset', String(CIRC * (1 - p)));
      ui.querySelector('#stPct').textContent = `${Math.round(p * 100)}%`;
      ui.querySelector('#stForm').textContent = isOk ? '자세 아주 좋습니다' : '편하게 따라 해 보세요';
      praise.textContent = '좋아요!';
      praise.classList.toggle('on', isOk && p > 0.15);
      hud({ sub: `활력 체조 · ${MOVES[idx].name}`, step: idx, totalSteps: MOVES.length, time: el, rightCap: '동작', rightVal: `${Math.min(idx + 1, MOVES.length)} / ${MOVES.length}` });
      if (hold >= HOLD) {
        restT = 1.6; sfx.ok();
        speak('참 잘하셨습니다. 숨을 천천히 내쉬어 주세요.', { priority: true });
      }
    },
    drawFx(g, t) {
      if (done || idx >= MOVES.length) return;
      vision.drawStretchArc(g, MOVES[idx].id, isOk || restT > 0, t);
    },
    result() { return { summary: `활력 체조 ${MOVES.length}동작 완주` }; }
  };
}

function createLantern({ speed, vision, ui, hud, canPick = () => true }) {
  const PADS = [
    { id: 0, num: '1', col: '#F43F5E', x: 255, y: 405 },
    { id: 1, num: '2', col: '#F59E0B', x: 505, y: 245 },
    { id: 2, num: '3', col: '#10B981', x: 775, y: 245 },
    { id: 3, num: '4', col: '#0EA5E9', x: 1025, y: 405 }
  ];
  const STAGES = [2, 3, 3], stepSec = speed === 'slow' ? 1.9 : 1.35;
  const CIRC = 2 * Math.PI * 72, HOLD = 0.62;
  let stage = 0, cleared = 0, seq = [], shown = 0, answered = 0, elapsed = 0;
  let phase = 'ready', timer = 0, lit = -1, idle = 0, hinted = false, done = false;
  const holds = PADS.map(() => 0), blocked = new Set();

  ui.innerHTML = `
    <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 1280 720">
      <path d="M255 405 Q640 120 1025 405" fill="none" stroke="rgba(16,185,129,.45)" stroke-width="3" stroke-dasharray="8 10"/>
    </svg>
    ${PADS.map(p => `
      <div class="glow-orb click-ok" id="orb${p.id}" data-i="${p.id}" style="left:${p.x}px;top:${p.y}px;--oc:${p.col}">
        <svg class="orb-ring" viewBox="0 0 152 152"><circle id="orbr${p.id}" cx="76" cy="76" r="72" fill="none" stroke="#10B981" stroke-width="6" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
        <span class="orb-n">${p.num}</span>
      </div>
    `).join('')}
    <div class="cue-pill glass" id="lnCue" role="status"><span class="ln-message"></span><span class="ln-steps"></span></div>
  `;
  const cue = ui.querySelector('#lnCue');
  const orbs = PADS.map(p => ui.querySelector('#orb' + p.id));
  const rings = PADS.map(p => ui.querySelector('#orbr' + p.id));
  const number = i => PADS[seq[i]].num;
  function display(message, tone = 'watch') {
    cue.dataset.tone = tone;
    cue.querySelector('.ln-message').textContent = message;
    cue.querySelector('.ln-steps').innerHTML = seq.map((n, i) => {
      const correct = i < answered && phase !== 'flash' && phase !== 'gap' && phase !== 'ready';
      const showing = phase === 'flash' && i === shown;
      return '<b class="' + (correct ? 'hit' : showing ? 'now' : '') + '">' +
        (correct ? '✓ ' + number(i) : showing ? number(i) : '·') + '</b>';
    }).join('');
  }
  function sync() {
    orbs.forEach((orb, i) => {
      orb.classList.toggle('lit', i === lit);
      orb.classList.toggle('hint', phase === 'input' && hinted && i === seq[answered]);
      orb.classList.toggle('matched', i === lit && (phase === 'correct' || phase === 'complete'));
      rings[i].setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, holds[i] / HOLD))));
    });
  }
  function replay() {
    if (done || phase === 'complete') return;
    phase = 'ready'; timer = 1.7; shown = 0; lit = -1; hinted = false;
    holds.fill(0); blocked.clear();
    display('불빛 순서를 잘 보세요');
    sync();
    speak('불빛 순서를 잘 보세요.', { priority: true });
  }
  function startStage() {
    if (stage >= STAGES.length) { done = true; sfx.clap(); return; }
    answered = 0; seq = []; phase = 'ready';
    while (seq.length < STAGES[stage]) {
      const options = PADS.filter(p => p.id !== seq[seq.length - 1]);
      seq.push(options[Math.floor(Math.random() * options.length)].id);
    }
    replay();
  }
  function prompt() {
    phase = 'input'; idle = 0; lit = -1;
    const order = ['첫','두','세'][answered];
    display(order + ' 번째 불빛에 손을 대세요', 'turn');
    speak(order + ' 번째 불빛을 눌러 주세요.', { priority: true });
    sync();
  }
  function hint() {
    if (done || phase !== 'input') return;
    hinted = true; sfx.hint();
    const msg = '이번에는 ' + number(answered) + '번에 손을 대세요';
    display(msg, 'help'); speak(msg, { priority: true }); sync();
  }
  function pick(i) {
    if (done || phase !== 'input') return;
    holds.fill(0); hinted = false;
    if (i === seq[answered]) {
      lit = i; answered++; sfx.chime(i);
      if (answered === seq.length) {
        phase = 'complete'; timer = 2.3; cleared++;
        display('순서를 모두 맞히셨어요!', 'good'); sfx.ok();
        speak('모두 맞히셨어요!', { priority: true });
      } else {
        phase = 'correct'; timer = 1.35;
        display(PADS[i].num + '번 맞았어요! 손을 떼세요', 'good');
        speak('맞았어요!', { priority: true });
      }
    } else {
      lit = -1; sfx.gentle(); hinted = true; idle = 0;
      const msg = '다시 해 보세요. ' + number(answered) + '번 차례예요';
      display(msg, 'help'); speak(msg, { priority: true });
    }
    sync();
  }
  orbs.forEach((orb, i) => { orb.onclick = () => { if (canPick()) pick(i); }; });
  startStage();
  return {
    get done() { return done; },
    hint, replay,
    skip() { if (!done) { stage++; startStage(); } },
    update(dt) {
      if (done) return;
      elapsed += dt;
      const watching = ['ready', 'flash', 'gap'].includes(phase);
      hud({ sub: watching ? '눈으로 보세요' : phase === 'input' ? '이제 따라 하세요' : '잘하셨어요!',
        step: stage, totalSteps: STAGES.length, time: elapsed, rightCap: '단계', rightVal: (stage + 1) + ' / ' + STAGES.length });
      const hands = vision.hands();
      const over = PADS.map(p => hands.some(h => Math.hypot(h.x - p.x, h.y - p.y) < 94));
      over.forEach((hit, i) => { if (!hit) blocked.delete(i); });
      if (phase !== 'input') {
        timer -= dt;
        if (timer > 0) return;
        if (phase === 'complete') { stage++; startStage(); return; }
        if (phase === 'correct' || (phase === 'gap' && shown === seq.length)) { prompt(); return; }
        if (phase === 'flash') {
          phase = 'gap'; shown++; lit = -1; timer = 0.42;
          display('불빛 순서를 잘 보세요');
        } else {
          phase = 'flash'; lit = seq[shown]; timer = stepSec; sfx.chime(lit);
          display(['첫','두','세'][shown] + ' 번째  ·  ' + number(shown) + '번');
        }
        sync(); return;
      }
      idle += dt;
      if (idle > 6 && !hinted) hint();
      for (let i = 0; i < over.length; i++) {
        holds[i] = over[i] && !blocked.has(i) ? holds[i] + dt : 0;
        if (holds[i] >= HOLD) {

          over.forEach((hit,j) => { if (hit) blocked.add(j); });
          pick(i); return;
        }
      }
      sync();
    },
    drawFx() {},
    result() { return { summary: '기억의 불빛 ' + cleared + '단계 완료 · ' + (STAGES.length - cleared) + '단계 건너뜀' }; }
  };
}

function createHarvest({ speed, vision, ui, hud }) {
  const FRUITS = [
    { id: 'peach',      name: '복숭아', col: '#FB7185' },
    { id: 'greenapple', name: '청사과', col: '#10B981' },
    { id: 'orange',     name: '오렌지', col: '#F59E0B' },
    { id: 'grape',      name: '청포도', col: '#84CC16' }
  ];
  const TOTAL = 8, HOLD = speed === 'slow' ? 0.45 : 0.35, CIRC = 2 * Math.PI * 86;
  let picked = 0, skipped = 0, cur = null, idleT = 0, hintOn = false, done = false, el = 0;

  ui.innerHTML = `
    <div class="crop glass"><strong id="cropCount">0 / 8개</strong><div id="cropFruit"></div><div class="weave"></div></div>
    <div class="fruit-orb glass click-ok" id="fOrb">
      <svg class="orb-ring" viewBox="0 0 182 182"><circle id="fRing" cx="91" cy="91" r="86" fill="none" stroke="#10B981" stroke-width="7" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
      <div id="fSvg"></div>
      <div class="fruit-lab" id="fLab"></div>
    </div>
    <div class="cue-pill glass" id="fCue"></div>
  `;

  function collect() {
    const tray = ui.querySelector('#cropFruit');
    tray.insertAdjacentHTML('beforeend',foodSVG(cur.f.id,55).replace(/(id="|url\(#)f/g,'$1crop'+picked+'f'));
    const fruit = tray.lastElementChild;
    const left = 8 + (picked % 4) * 48, top = picked < 4 ? 67 : 42;
    fruit.style.left = left+'px'; fruit.style.top = top+'px';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const dx=cur.x-40-left-27, dy=cur.y-510-top-27;
      fruit.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(1.65)'},{transform:'translate('+(dx*.5)+'px,'+(dy*.5-75)+'px) scale(1.25)'},{transform:'none'}],{duration:510,easing:'ease-out'});
    }
    picked++; ui.querySelector('#cropCount').textContent=picked+' / '+TOTAL+'개'; sfx.ok();
    speak('참 잘하셨습니다.', { priority: true });
    nextFruit();
  }
  ui.querySelector('#fOrb').onclick = () => { if (!done && cur) collect(); };

  function nextFruit() {
    if (picked + skipped >= TOTAL) { done = true; sfx.clap(); return; }
    const f = FRUITS[(picked + skipped) % FRUITS.length];
    const isLeft = (picked + skipped) % 2 === 0;
    const x = isLeft ? 235 + Math.random() * 200 : 845 + Math.random() * 200;
    const y = 215 + ((picked + skipped) % 3) * 84;
    cur = { f, x, y, hover: 0, side: isLeft ? '왼손' : '오른손' };
    idleT = 0; hintOn = false;
    const orb = ui.querySelector('#fOrb');
    ui.querySelector('#fRing').setAttribute('stroke-dashoffset',String(CIRC));
    orb.style.left = x + 'px'; orb.style.top = y + 'px'; orb.style.setProperty('--fc', f.col);
    orb.classList.remove('hint');
    ui.querySelector('#fSvg').innerHTML = foodSVG(f.id, 84);
    ui.querySelector('#fLab').textContent = f.name;
    ui.querySelector('#fCue').textContent = `${f.name}에 손을 대세요`;
    speak(`${f.name}에 손을 대세요.`, { priority: true });
  }
  nextFruit();

  return {
    get done() { return done; },
    hint() { hintOn = true; ui.querySelector('#fOrb').classList.add('hint'); sfx.hint(); speak(`빛나는 ${cur.f.name}에 손을 올려 보세요.`, { priority: true }); },
    skip() { if (!done) { skipped++; nextFruit(); } },
    update(dt) {
      if (done || !cur) return;
      el += dt; idleT += dt;
      hud({ sub: '과일 따기 · 리듬 반응', step: Math.floor((picked + skipped) / 2), totalSteps: 4, time: el, rightCap: '수확', rightVal: `${picked} / ${TOTAL}` });
      if (idleT > 5.5 && !hintOn) { hintOn = true; ui.querySelector('#fOrb').classList.add('hint'); sfx.hint(); }
      const hit = vision.hands().some(h => Math.hypot(h.x - cur.x, h.y - cur.y) < 115);
      if (hit) {
        cur.hover += dt;
        if (cur.hover >= HOLD) { collect(); return; }
      } else cur.hover = Math.max(0, cur.hover - dt);
      ui.querySelector('#fRing').setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, cur.hover / HOLD))));
    },
    drawFx() {},
    result() { return { summary: `과일 따기 ${picked}개 수확 · ${skipped}개 건너뜀` }; }
  };
}

function createMarket({ speed, vision, ui, hud }) {
  const GOODS = [
    { id: 'apple', name: '사과' }, { id: 'milk', name: '우유' }, { id: 'bread', name: '식빵' },
    { id: 'egg', name: '달걀' }, { id: 'broccoli', name: '브로콜리' }, { id: 'fish', name: '고등어' }
  ];
  const ROUNDS = 3, needN = speed === 'brisk' ? 3 : 2, showSec = speed === 'slow' ? 5.2 : 4.0;
  let round = 0, phase = 'memorize', phaseT = 0, targets = [], found = new Set(), items = [], hintOn = false, done = false, totalFound = 0, el = 0;

  function renderMem() {
    ui.innerHTML = `
      <div class="mem-panel glass">
        <div class="mem-kicker">생활 인지 · ${round + 1}/${ROUNDS}단계</div>
        <div class="mem-title">오늘 담을 품목을 기억해 주세요</div>
        <div class="mem-items">
          ${targets.map(t => `<div class="mem-item">${foodSVG(t.id, 88)}<b>${t.name}</b></div>`).join('')}
        </div>
        <div class="mem-cd" id="memCd">${Math.ceil(phaseT)}초 뒤에 시작됩니다</div>
      </div>
    `;
  }

  function pickItem(i) {
    const it = items[i];
    if (!it || found.has(it.id) || phase !== 'shop') return;
    it.hover = 0;
    if (targets.some(t => t.id === it.id)) {
      found.add(it.id); totalFound++; sfx.ok();
      ui.querySelector('#mc' + i)?.classList.add('done');
      ui.querySelector('#mc' + i)?.classList.remove('hint');
      const nm = ui.querySelector('#mn' + i); if (nm) nm.textContent = `${it.name} ✓`;
      ui.querySelector('#mCue').textContent = `참 잘하셨습니다! (${found.size}/${targets.length})`;
      speak(`${it.name}, 잘 고르셨습니다.`, { priority: true });
      if (found.size >= targets.length) { round++; setupRound(); return; }
    } else {
      sfx.gentle();
      ui.querySelector('#mCue').textContent = `${it.name} 말고, 아까 기억하신 품목을 찾아볼까요?`;
      speak(`${it.name} 말고 다른 품목을 찾아볼까요?`, { priority: true });
    }
  }

  function renderShop() {
    items = GOODS.map((g2, i) => ({ ...g2, x: 255 + (i % 3) * 385, y: i < 3 ? 266 : 454, hover: 0 }));
    ui.innerHTML = `
      ${items.map((it, i) => `
        <div class="mart-card glass click-ok" id="mc${i}" data-i="${i}" style="left:${it.x}px;top:${it.y}px">
          ${foodSVG(it.id, 72)}
          <div class="mart-name" id="mn${i}">${it.name}</div>
          <div class="mart-bar"><i id="mb${i}"></i></div>
        </div>
      `).join('')}
      <div class="cue-pill glass" id="mCue">기억한 물건에 손을 대세요 (${found.size}/${targets.length})</div>
    `;
    ui.querySelectorAll('.mart-card').forEach(el2 => { el2.onclick = () => pickItem(+el2.dataset.i); });
  }

  function setupRound() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    targets = [...GOODS].sort(() => Math.random() - 0.5).slice(0, needN);
    found = new Set(); hintOn = false; phase = 'memorize'; phaseT = showSec;
    renderMem();
    speak(`시장 보기입니다. ${targets.map(t => t.name).join(', ')}를 기억해 두세요.`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      if (phase !== 'shop') return;
      hintOn = true; sfx.hint();
      items.forEach((it, i) => {
        if (targets.some(t => t.id === it.id) && !found.has(it.id)) ui.querySelector('#mc' + i)?.classList.add('hint');
      });
      const left = targets.filter(t => !found.has(t.id)).map(t => t.name).join(', ');
      ui.querySelector('#mCue').textContent = `힌트: ${left}를 찾아보세요`;
      speak(`오늘 찾을 품목은 ${left}입니다.`, { priority: true });
    },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      el += dt;
      hud({ sub: '시장 보기 · 생활 인지', step: round, totalSteps: ROUNDS, time: el, rightCap: '담기', rightVal: `${found.size} / ${targets.length}` });
      if (phase === 'memorize') {
        phaseT -= dt;
        const cd = ui.querySelector('#memCd'); if (cd) cd.textContent = `${Math.max(1, Math.ceil(phaseT))}초 뒤에 품목 선택 화면이 열립니다`;
        if (phaseT <= 0) { phase = 'shop'; renderShop(); speak('이제 기억하신 품목에 손을 올려 담아 보세요.', { priority: true }); }
        return;
      }
      const hs = vision.hands();
      items.forEach((it, i) => {
        if (found.has(it.id)) return;
        const hit = hs.some(h => Math.abs(h.x - it.x) < 128 && Math.abs(h.y - it.y) < 78);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.7) { pickItem(i); return; }
        } else it.hover = Math.max(0, it.hover - dt * 1.5);
        const bar = ui.querySelector('#mb' + i);
        if (bar) bar.style.width = `${Math.min(100, (it.hover / 0.7) * 100)}%`;
      });
    },
    drawFx() {},
    result() { return { summary: `시장 보기 ${ROUNDS}회 완료 (총 ${totalFound}품목)` }; }
  };
}

export function createSilverGame(id, ctx) {
  if (id === 'stretch') return createStretch(ctx);
  if (id === 'lantern') return createLantern(ctx);
  if (id === 'harvest') return createHarvest(ctx);
  return createMarket(ctx);
}
