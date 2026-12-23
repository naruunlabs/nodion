
import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

export const SILVER_GAMES = [
  { id: 'stretch', en: 'UPPER MOBILITY', name: '데일리 활력 체조', desc: '원형 링 가이드 · 상체 6동작', domain: '신체 · 상체 스트레칭', color: '#34D399' },
  { id: 'lantern', en: 'BRAIN LIGHTS',   name: '기억의 불빛',     desc: '4색 글로우 패드 순서 기억', domain: '인지 · 작업기억 반응', color: '#FBBF24' },
  { id: 'harvest', en: 'REACH & TOUCH',  name: '싱그러운 과일 따기', desc: '좌우 팔 뻗기 · 과일 버블', domain: '신체 · 상지 가동범위', color: '#FB7185' },
  { id: 'market',  en: 'MEMORY CARE',    name: '오늘의 장보기',   desc: '신선 식재료 기억해 담기', domain: '인지 · 단기기억 케어', color: '#38BDF8' }
];

function foodSVG(id, sz = 72) {
  const m = {
    apple: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fa" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FDA4AF"/><stop offset="55%" stop-color="#F43F5E"/><stop offset="100%" stop-color="#BE123C"/></radialGradient></defs><path d="M32 18c-10-4-20 4-20 17 0 13 9 23 16 23 3 0 4-1.5 4-1.5s1 1.5 4 1.5c7 0 16-10 16-23 0-13-10-21-20-17z" fill="url(#fa)"/><path d="M32 18c2-6 8-10 13-9-2 5-7 9-13 9z" fill="#34D399"/><ellipse cx="22" cy="27" rx="4" ry="7" fill="#fff" opacity=".35" transform="rotate(-20 22 27)"/></svg>`,
    orange: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fo" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#FDE68A"/><stop offset="55%" stop-color="#FB923C"/><stop offset="100%" stop-color="#EA580C"/></radialGradient></defs><circle cx="32" cy="35" r="22" fill="url(#fo)"/><path d="M32 13c4-5 11-6 14-4-3 5-9 6-14 4z" fill="#22C55E"/><ellipse cx="23" cy="26" rx="5" ry="3" fill="#fff" opacity=".4" transform="rotate(-30 23 26)"/></svg>`,
    grape: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M32 14c4-5 10-6 13-4-2 5-8 6-13 4z" fill="#22C55E"/><g fill="#A3E635" stroke="#4D7C0F" stroke-width="1.5"><circle cx="24" cy="24" r="7"/><circle cx="32" cy="23" r="7"/><circle cx="40" cy="24" r="7"/><circle cx="20" cy="34" r="7"/><circle cx="28" cy="34" r="7"/><circle cx="36" cy="34" r="7"/><circle cx="44" cy="34" r="7"/><circle cx="25" cy="44" r="7"/><circle cx="33" cy="44" r="7"/><circle cx="39" cy="44" r="7"/><circle cx="32" cy="53" r="7"/></g></svg>`,
    berry: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="fb" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#93C5FD"/><stop offset="60%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#1E40AF"/></radialGradient></defs><circle cx="24" cy="38" r="14" fill="url(#fb)"/><circle cx="42" cy="38" r="14" fill="url(#fb)"/><circle cx="33" cy="24" r="14" fill="url(#fb)"/></svg>`,
    milk: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M18 22l14-12 14 12v34a4 4 0 01-4 4H22a4 4 0 01-4-4V22z" fill="#F8FAFC" stroke="#38BDF8" stroke-width="2.5"/><rect x="18" y="30" width="28" height="14" fill="#38BDF8"/><path d="M18 22h28" stroke="#BAE6FD" stroke-width="2"/></svg>`,
    bread: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M14 26c0-9 8-14 18-14s18 5 18 14c3 2 4 5 4 9v15a5 5 0 01-5 5H15a5 5 0 01-5-5V35c0-4 1-7 4-9z" fill="#FDE68A" stroke="#D97706" stroke-width="3"/><rect x="17" y="27" width="30" height="22" rx="6" fill="#FFFBEB"/></svg>`,
    egg: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><ellipse cx="22" cy="38" rx="11" ry="15" fill="#FDE68A" stroke="#F59E0B" stroke-width="2"/><ellipse cx="42" cy="38" rx="11" ry="15" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/><ellipse cx="32" cy="26" rx="11" ry="15" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/></svg>`,
    broccoli: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><rect x="26" y="34" width="12" height="22" rx="5" fill="#86EFAC"/><g fill="#16A34A"><circle cx="22" cy="28" r="11"/><circle cx="42" cy="28" r="11"/><circle cx="32" cy="20" r="13"/><circle cx="32" cy="30" r="10"/></g></svg>`,
    fish: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M8 32c8-11 22-14 36-7l12-9-4 16 4 16-12-9c-14 7-28 4-36-7z" fill="#60A5FA" stroke="#E0F2FE" stroke-width="2"/><circle cx="19" cy="30" r="2.8" fill="#0F172A"/></svg>`
  };
  return m[id] || m.apple;
}

function stretchIconSVG(id) {
  const arms = {
    both_up:  'M20 14 L27 28 L37 28 L44 14',
    open:     'M10 30 L27 28 L37 28 L54 30',
    right_up: 'M20 42 L27 28 L37 28 L44 14',
    left_up:  'M20 14 L27 28 L37 28 L44 42',
    clap:     'M24 30 L27 28 L37 28 L40 30',
    tilt:     'M16 36 L27 26 L37 30 L48 22'
  }[id] || 'M20 14 L27 28 L37 28 L44 14';
  return `<svg width="56" height="56" viewBox="0 0 64 64">
    <circle cx="32" cy="18" r="6" fill="#FFFFFF"/>
    <path d="${arms}" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <rect x="27" y="27" width="10" height="17" rx="4" fill="#FFFFFF"/>
    <path d="M24 44h16M25 44v11M39 44v11" stroke="rgba(255,255,255,.5)" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

function createStretch({ speed, mode, vision, ui, hud }) {
  const MOVES = [
    { id: 'both_up',  en: 'ARM RAISE STRETCH', name: '양손 천천히 만세',  say: '숨을 들이마시며 두 손을 편한 높이까지 올려 보세요.' },
    { id: 'open',     en: 'CHEST OPENER',      name: '가슴 활짝 펴기',    say: '양팔을 옆으로 활짝 펴서 가슴을 열어 주세요.' },
    { id: 'right_up', en: 'RIGHT ARM REACH',   name: '오른팔 하늘로 쭉',  say: '오른팔을 편한 높이까지 천천히 올려 보세요.' },
    { id: 'left_up',  en: 'LEFT ARM REACH',    name: '왼팔 하늘로 쭉',    say: '이번엔 왼팔을 하늘로 천천히 올려 보세요.' },
    { id: 'clap',     en: 'RHYTHM CLAP',       name: '경쾌한 박수 치기',  say: '앞에서 두 손을 모아 경쾌하게 박수를 쳐 볼까요?' },
    { id: 'tilt',     en: 'SIDE BALANCE',      name: '어깨 좌우 기울기',  say: '어깨 힘을 빼고 상체를 좌우로 부드럽게 기울여 보세요.' }
  ];
  const HOLD = mode === 'group' ? (speed === 'slow' ? 5.0 : 3.8) : (speed === 'slow' ? 2.4 : 1.8);
  const CIRC = 2 * Math.PI * 84;
  let idx = 0, hold = 0, restT = 0, done = false, el = 0;

  ui.innerHTML = `
    <div class="stretch-card glass">
      <div class="ring-box">
        <svg class="prog" viewBox="0 0 196 196">
          <defs><linearGradient id="sg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#34D399"/><stop offset="100%" stop-color="#FBBF24"/></linearGradient></defs>
          <circle cx="98" cy="98" r="84" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="14"/>
          <circle id="stRing" cx="98" cy="98" r="84" fill="none" stroke="url(#sg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/>
        </svg>
        <div class="ring-center">
          <div id="stIco"></div>
          <div class="ring-pct" id="stPct">0%</div>
          <div class="ring-cap">COMPLETE</div>
        </div>
      </div>
      <div class="st-title" id="stName"></div>
      <div class="st-en" id="stEn"></div>
      <div class="st-meta">
        <div>Form: <b id="stForm">AI 자세 추적 중</b></div>
        <div>Tempo: <b>${speed === 'slow' ? '천천히 · 안정적' : '보통 · 활기차게'}</b></div>
      </div>
    </div>
    <div class="cue-pill glass" id="stCue"></div>
  `;

  function syncCard() {
    const m = MOVES[Math.min(idx, MOVES.length - 1)];
    ui.querySelector('#stIco').innerHTML = stretchIconSVG(m.id);
    ui.querySelector('#stName').textContent = m.name;
    ui.querySelector('#stEn').textContent = m.en;
    ui.querySelector('#stCue').textContent = mode === 'group' ? '어르신 모두 함께 천천히 따라 해 보세요' : m.say;
    hud({ sub: 'UPPER BODY STRETCH & MOBILITY', step: idx, totalSteps: MOVES.length, time: el, rightCap: 'REPS', rightVal: `${Math.min(idx + 1, MOVES.length)} / ${MOVES.length}` });
  }
  function announce() {
    if (idx >= MOVES.length) { done = true; sfx.clap(); return; }
    hold = 0; restT = 0; syncCard();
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
      if (restT > 0) { restT -= dt; if (restT <= 0) { idx++; announce(); } return; }
      const ok = mode === 'group' ? true : vision.checkStretch(MOVES[idx].id);
      if (ok) hold += dt; else hold = Math.max(0, hold - dt * 0.4);
      const p = Math.min(1, hold / HOLD);
      ui.querySelector('#stRing').setAttribute('stroke-dashoffset', String(CIRC * (1 - p)));
      ui.querySelector('#stPct').textContent = `${Math.round(p * 100)}%`;
      ui.querySelector('#stForm').textContent = ok ? '자세 아주 좋습니다' : '편하게 따라 해 보세요';
      hud({ sub: 'UPPER BODY STRETCH & MOBILITY', step: idx, totalSteps: MOVES.length, time: el, rightCap: 'REPS', rightVal: `${Math.min(idx + 1, MOVES.length)} / ${MOVES.length}` });
      if (hold >= HOLD) {
        restT = 1.6; sfx.ok();
        ui.querySelector('#stCue').textContent = '참 잘하셨습니다 · 잠깐 숨을 고르세요';
        speak('참 잘하셨습니다. 숨을 천천히 내쉬어 주세요.', { priority: true });
      }
    },
    drawFx() {},
    result() { return { summary: `데일리 활력 체조 ${MOVES.length}동작 완주` }; }
  };
}

function createLantern({ speed, vision, ui, hud }) {
  const PADS = [
    { id: 0, num: '1', col: '#FB7185', x: 265, y: 400 },
    { id: 1, num: '2', col: '#FBBF24', x: 510, y: 240 },
    { id: 2, num: '3', col: '#34D399', x: 770, y: 240 },
    { id: 3, num: '4', col: '#38BDF8', x: 1015, y: 400 }
  ];
  const STAGES = [2, 3, 3], stepSec = speed === 'slow' ? 1.2 : 0.9;
  const CIRC = 2 * Math.PI * 72;
  let stage = 0, seq = [], showIdx = 0, showT = 0, phase = 'show', inputIdx = 0, hovers = [0, 0, 0, 0], lit = -1, hintOn = false, done = false, el = 0;

  ui.innerHTML = `
    <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 1280 720">
      <path d="M265 400 Q640 120 1015 400" fill="none" stroke="rgba(255,255,255,.24)" stroke-width="2.5" stroke-dasharray="8 10"/>
    </svg>
    ${PADS.map(p => `
      <div class="glow-orb" id="orb${p.id}" style="left:${p.x}px;top:${p.y}px;--oc:${p.col}">
        <svg class="orb-ring" viewBox="0 0 152 152"><circle id="orbr${p.id}" cx="76" cy="76" r="72" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
        <span class="orb-n">${p.num}</span>
      </div>
    `).join('')}
    <div class="cue-pill glass" id="lnCue"></div>
  `;

  function syncOrbs() {
    PADS.forEach((p, i) => {
      const el2 = ui.querySelector('#orb' + i);
      el2.classList.toggle('lit', lit === i);
      el2.classList.toggle('hint', phase === 'input' && hintOn && seq[inputIdx] === i);
      ui.querySelector('#orbr' + i).setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, hovers[i] / 0.62))));
    });
  }
  function startStage() {
    if (stage >= STAGES.length) { done = true; sfx.clap(); return; }
    seq = [];
    for (let i = 0; i < STAGES[stage]; i++) {
      let n = Math.floor(Math.random() * 4);
      if (i > 0 && n === seq[i - 1]) n = (n + 1) % 4;
      seq.push(n);
    }
    phase = 'show'; showIdx = 0; showT = 0.8; inputIdx = 0; hintOn = false; lit = -1; hovers = [0, 0, 0, 0];
    ui.querySelector('#lnCue').textContent = `${stage + 1}단계 · 빛나는 순서를 눈으로 기억해 보세요`;
    syncOrbs();
    speak(`${stage + 1}단계, 빛나는 불빛 순서를 잘 보아 주세요.`, { priority: true });
  }
  startStage();

  return {
    get done() { return done; },
    hint() {
      if (phase !== 'input') return;
      hintOn = true; sfx.hint(); syncOrbs();
      speak(`다음은 ${PADS[seq[inputIdx]].num}번 불빛 차례입니다.`, { priority: true });
    },
    skip() { stage++; startStage(); },
    update(dt) {
      if (done) return;
      el += dt;
      hud({ sub: 'COGNITIVE · SEQUENCE LIGHTS', step: stage, totalSteps: STAGES.length, time: el, rightCap: 'STAGE', rightVal: `${Math.min(stage + 1, STAGES.length)} / ${STAGES.length}` });
      if (phase === 'show') {
        showT -= dt;
        if (showT <= 0) {
          if (showIdx < seq.length) { lit = seq[showIdx]; sfx.chime(lit); showIdx++; showT = stepSec; }
          else { lit = -1; phase = 'input'; ui.querySelector('#lnCue').textContent = `기억하신 순서대로 불빛을 터치해 주세요 (${inputIdx}/${seq.length})`; speak('이제 순서대로 불빛을 터치해 보세요.', { priority: true }); }
          syncOrbs();
        }
        return;
      }
      const hs = vision.hands();
      PADS.forEach((P, i) => {
        const hit = hs.some(h => Math.hypot(h.x - P.x, h.y - P.y) < 92);
        if (hit) {
          hovers[i] += dt;
          if (hovers[i] >= 0.62) {
            hovers[i] = 0;
            if (i === seq[inputIdx]) {
              lit = i; sfx.chime(i); inputIdx++; hintOn = false;
              ui.querySelector('#lnCue').textContent = `참 잘하셨습니다! (${inputIdx}/${seq.length})`;
              if (inputIdx >= seq.length) { stage++; sfx.ok(); speak('훌륭하십니다. 순서를 모두 기억하셨습니다.', { priority: true }); startStage(); return; }
            } else {
              sfx.gentle(); hintOn = true;
              ui.querySelector('#lnCue').textContent = `괜찮습니다 · 반짝이는 ${PADS[seq[inputIdx]].num}번 불빛을 터치해 보세요`;
              speak(`반짝이는 ${PADS[seq[inputIdx]].num}번 불빛을 눌러 보세요.`, { priority: true });
            }
          }
        } else hovers[i] = Math.max(0, hovers[i] - dt * 1.5);
      });
      syncOrbs();
    },
    drawFx() {},
    result() { return { summary: `기억의 불빛 ${STAGES.length}단계 순서 기억 완료` }; }
  };
}

function createHarvest({ speed, vision, ui, hud }) {
  const FRUITS = [
    { id: 'apple',  name: '사과',   col: '#FB7185' },
    { id: 'orange', name: '오렌지', col: '#FB923C' },
    { id: 'grape',  name: '청포도', col: '#A3E635' },
    { id: 'berry',  name: '블루베리', col: '#60A5FA' }
  ];
  const TOTAL = 8, HOLD = speed === 'slow' ? 0.45 : 0.35, CIRC = 2 * Math.PI * 86;
  let picked = 0, cur = null, idleT = 0, hintOn = false, done = false, el = 0;

  ui.innerHTML = `
    <div class="fruit-orb" id="fOrb">
      <svg class="orb-ring" viewBox="0 0 182 182"><circle id="fRing" cx="91" cy="91" r="86" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
      <div id="fSvg"></div>
      <div class="fruit-lab" id="fLab"></div>
    </div>
    <div class="cue-pill glass" id="fCue"></div>
  `;

  function nextFruit() {
    if (picked >= TOTAL) { done = true; sfx.clap(); return; }
    const f = FRUITS[picked % FRUITS.length];
    const isLeft = picked % 2 === 0;
    const x = isLeft ? 245 + Math.random() * 210 : 825 + Math.random() * 210;
    const y = 215 + (picked % 3) * 85;
    cur = { f, x, y, hover: 0, side: isLeft ? '왼손' : '오른손' };
    idleT = 0; hintOn = false;
    const orb = ui.querySelector('#fOrb');
    orb.style.left = x + 'px'; orb.style.top = y + 'px'; orb.style.setProperty('--fc', f.col);
    orb.classList.remove('hint');
    ui.querySelector('#fSvg').innerHTML = foodSVG(f.id, 84);
    ui.querySelector('#fLab').textContent = f.name;
    ui.querySelector('#fCue').textContent = `${cur.side}을 천천히 뻗어 ${f.name}를 터치해 보세요`;
    speak(`${cur.side}을 천천히 뻗어 ${f.name}를 터치해 보세요.`, { priority: true });
  }
  nextFruit();

  return {
    get done() { return done; },
    hint() { hintOn = true; ui.querySelector('#fOrb').classList.add('hint'); sfx.hint(); speak(`빛나는 ${cur.f.name}에 손을 올려 보세요.`, { priority: true }); },
    skip() { picked++; nextFruit(); },
    update(dt) {
      if (done || !cur) return;
      el += dt; idleT += dt;
      hud({ sub: 'UPPER BODY REACH & TOUCH', step: Math.floor(picked / 2), totalSteps: 4, time: el, rightCap: 'REPS', rightVal: `${picked} / ${TOTAL}` });
      if (idleT > 5.5 && !hintOn) { hintOn = true; ui.querySelector('#fOrb').classList.add('hint'); sfx.hint(); }
      const hit = vision.hands().some(h => Math.hypot(h.x - cur.x, h.y - cur.y) < 115);
      if (hit) {
        cur.hover += dt;
        if (cur.hover >= HOLD) {
          picked++; sfx.ok();
          speak('참 잘하셨습니다.', { priority: true });
          nextFruit();
          return;
        }
      } else cur.hover = Math.max(0, cur.hover - dt);
      ui.querySelector('#fRing').setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, cur.hover / HOLD))));
    },
    drawFx() {},
    result() { return { summary: `싱그러운 과일 ${picked}개 터치 완료` }; }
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
        <div style="font:800 13px Archivo,sans-serif;color:#5EEAD4;letter-spacing:1.4px">MEMORY CARE · ROUND ${round + 1}/${ROUNDS}</div>
        <div style="font:900 30px 'Noto Sans KR',sans-serif;margin-top:6px">오늘 살 품목을 기억해 주세요</div>
        <div class="mem-items">
          ${targets.map(t => `<div class="mem-item">${foodSVG(t.id, 88)}<b>${t.name}</b></div>`).join('')}
        </div>
        <div style="font:700 18px 'Noto Sans KR',sans-serif;color:#FBBF24" id="memCd">${Math.ceil(phaseT)}초 뒤에 시작됩니다</div>
      </div>
    `;
  }

  function renderShop() {
    items = GOODS.map((g2, i) => ({ ...g2, x: 255 + (i % 3) * 385, y: i < 3 ? 270 : 458, hover: 0 }));
    ui.innerHTML = `
      ${items.map((it, i) => `
        <div class="mart-card glass" id="mc${i}" style="left:${it.x}px;top:${it.y}px">
          ${foodSVG(it.id, 72)}
          <div class="mart-name" id="mn${i}">${it.name}</div>
          <div class="mart-bar"><i id="mb${i}"></i></div>
        </div>
      `).join('')}
      <div class="cue-pill glass" id="mCue">기억해 둔 품목에 손을 잠시 올려 담아 주세요 (${found.size}/${targets.length})</div>
    `;
  }

  function setupRound() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    targets = [...GOODS].sort(() => Math.random() - 0.5).slice(0, needN);
    found = new Set(); hintOn = false; phase = 'memorize'; phaseT = showSec;
    renderMem();
    speak(`오늘의 장보기입니다. ${targets.map(t => t.name).join(', ')}를 기억해 두세요.`, { priority: true });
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
      hud({ sub: 'MEMORY CARE · SMART MART', step: round, totalSteps: ROUNDS, time: el, rightCap: 'FOUND', rightVal: `${found.size} / ${targets.length}` });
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
          if (it.hover >= 0.7) {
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
        } else it.hover = Math.max(0, it.hover - dt * 1.5);
        const bar = ui.querySelector('#mb' + i);
        if (bar) bar.style.width = `${Math.min(100, (it.hover / 0.7) * 100)}%`;
      });
    },
    drawFx() {},
    result() { return { summary: `오늘의 장보기 ${ROUNDS}회 완료 (총 ${totalFound}품목)` }; }
  };
}

export function createSilverGame(id, ctx) {
  if (id === 'stretch') return createStretch(ctx);
  if (id === 'lantern') return createLantern(ctx);
  if (id === 'harvest') return createHarvest(ctx);
  return createMarket(ctx);
}
