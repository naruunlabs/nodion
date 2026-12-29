
import { PCOL } from './vision.js?v=1230a';
import { createPace } from './crew.js?v=1230a';
import { speak, sfx } from './voice.js';
import { goodsImg, BASKET_BACK, BASKET_FRONT } from './goods.js?v=1229d';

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
  };
  return m[id] || m.peach;
}

function holoFigureSVG(id) {
  const arms = {
    both_up:  'M46 96 C26 78, 22 46, 36 18 M114 96 C134 78, 138 46, 124 18',
    open:     'M48 96 C30 96, 16 92, 10 86 M112 96 C130 96, 144 92, 150 86',
    right_up: 'M48 96 C36 116, 36 132, 42 146 M114 96 C134 76, 136 44, 122 18',
    left_up:  'M46 96 C26 76, 24 44, 38 18 M112 96 C124 116, 124 132, 118 146',
    shoulder: 'M50 98 C18 112, 22 134, 40 118 L56 92 M110 98 C142 112, 138 134, 120 118 L104 92',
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

function createStretch({ speed, mode, crew, tags, vision, ui, hud }) {
  const team = crew.team, many = mode === 'multi';
  const MOVES = [
    { id: 'both_up', name: '양팔 천천히 올리기', say: '숨을 들이마시며 두 팔을 편한 높이까지 천천히 올려 보세요.' },

    team.length >= 3 ? { id: 'shoulder', name: '어깨에 손 얹기', say: '두 손을 어깨에 가볍게 얹고 가슴을 펴 주세요.' }
      : { id: 'open', name: '가슴 활짝 펴기', say: '양팔을 옆으로 활짝 펴서 가슴을 시원하게 열어 주세요.' },
    { id: 'right_up',   name: '오른팔 하늘로 쭉',   say: '오른팔을 편한 높이까지 천천히 올려 보세요.' },
    { id: 'left_up',    name: '왼팔 하늘로 쭉',     say: '이번엔 왼팔을 하늘로 천천히 올려 보세요.' },
    { id: 'clap',       name: '경쾌한 박수 치기',   say: '앞에서 두 손을 모아 경쾌하게 박수를 쳐 볼까요?' },
    { id: 'tilt',      name: '어깨 좌우 기울기',   say: '어깨 힘을 빼고 상체를 좌우로 부드럽게 기울여 보세요.' }
  ];
  const HOLD = mode === 'group' ? (speed === 'slow' ? 5.0 : 3.8) : (speed === 'slow' ? 2.4 : 1.8);
  const CIRC = 2 * Math.PI * 66;
  let idx = 0, hold = 0, restT = 0, done = false, el = 0, isOk = false;

  const pace = createPace({ slow: 8, normal: 6.5, brisk: 5 }[speed] ?? 7), st = new Map(team.map(k => [k, { h: 0, ok: false, now: false, help: false, n: 0 }]));
  if (many) tags.mode({ at: 'chest', off: 1.6, maxY: 530 });

  ui.innerHTML = many ? `
    <div class="st-top glass"><div class="holo-wrap" id="stIco"></div><div><div class="st-move" id="stName"></div><div class="st-say" id="stSay"></div></div></div>
    <div class="ar-praise low glass" id="stPraise">좋아요!</div>` : `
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
    ui.querySelector('#stName').textContent = m.name; if (many) ui.querySelector('#stSay').textContent = m.say;
    hud({ sub: `활력 체조 · ${m.name}`, step: idx, totalSteps: MOVES.length, time: el, rightCap: '동작', rightVal: `${Math.min(idx + 1, MOVES.length)} / ${MOVES.length}` });
  }
  function announce() {
    if (idx >= MOVES.length) { done = true; sfx.clap(); return; }
    hold = 0; restT = 0; isOk = false; pace.reset(); syncCard();
    for (const [k, q] of st) { Object.assign(q, { h: 0, ok: false, now: false, help: false }); if (many) tags.set(k, { p: 0, msg: '', st: '' }); }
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
      if (many) {
        const act = crew.active(); if (!act.length) return;
        const late = pace.step(dt, act.some(k => st.get(k).ok));
        for (const k of act) {
          const q = st.get(k); if (q.ok) continue;
          q.now = vision.poseOf(k, MOVES[idx].id); q.h = Math.max(0, q.h + (q.now ? dt : -dt * 0.4));
          if (late) { q.help = true; q.h += dt * HOLD / 1.2; }
          if (q.h >= HOLD) { q.ok = true; if (!q.help) q.n++; sfx.gentle(); }
          tags.set(k, { p: q.h / HOLD, msg: q.ok ? (q.help ? '함께 했어요' : '참 잘하셨어요') : q.now ? '좋아요!' : '', st: q.ok ? 'done' : q.now ? 'go' : '' });
        }
        hud({ sub: `활력 체조 · ${MOVES[idx].name}`, step: idx, totalSteps: MOVES.length, time: el, rightCap: '동작', rightVal: `${idx + 1} / ${MOVES.length}` });
        if (act.every(k => st.get(k).ok)) { restT = 1.9; sfx.ok(); speak('모두 참 잘하셨습니다. 숨을 천천히 내쉬어 주세요.', { priority: true }); }
        return;
      }
      isOk = mode === 'group' ? true : vision.poseOf(crew.active()[0], MOVES[idx].id);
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
      vision.drawStretchArc(g, MOVES[idx].id, k => restT > 0 || (many ? st.get(k)?.ok || st.get(k)?.now : isOk), t, !many);
    },
    result() { return { summary: many ? `함께 체조 ${MOVES.length}동작을 마쳤습니다` : `활력 체조 ${MOVES.length}동작 완주`, per: many ? team.map(k => ({ k, text: `활력 체조 ${MOVES.length}동작 참여 · 스스로 ${st.get(k).n}동작` })) : null }; }
  };
}

function createLantern({ speed, mode, crew, tags, vision, ui, hud, canPick = () => true }) {

  const team = crew.team, many = mode === 'multi', tried = new Map(team.map(k => [k, 0]));
  const PADS = many ? team.flatMap((k, i) => [0, 1].map(j => ({ id: i * 2 + j, num: String(i * 2 + j + 1), col: PCOL[k.c], k, kx: j ? 0.52 : -0.52, x: 0, y: 0 }))) : [
    { id: 0, num: '1', col: '#F43F5E', x: 255, y: 405 },
    { id: 1, num: '2', col: '#F59E0B', x: 505, y: 245 },
    { id: 2, num: '3', col: '#10B981', x: 775, y: 245 },
    { id: 3, num: '4', col: '#0EA5E9', x: 1025, y: 405 }
  ];
  const STAGES = many && team.length > 2 ? [3, 3, 4] : [2, 3, 3], ORD = ['첫', '두', '세', '네'], stepSec = speed === 'slow' ? 1.9 : 1.35;
  const CIRC = 2 * Math.PI * 72, HOLD = 0.62;
  let stage = 0, cleared = 0, seq = [], shown = 0, answered = 0, elapsed = 0;
  let phase = 'ready', timer = 0, lit = -1, idle = 0, hinted = false, done = false;
  const holds = PADS.map(() => 0), blocked = new Set();

  ui.innerHTML = `
    ${many ? '' : `<svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 1280 720"><path d="M255 405 Q640 120 1025 405" fill="none" stroke="rgba(16,185,129,.45)" stroke-width="3" stroke-dasharray="8 10"/></svg>`}
    ${PADS.map(p => `
      <div class="glow-orb click-ok${many ? ' own' : ''}" id="orb${p.id}" data-i="${p.id}" style="left:${p.x}px;top:${p.y}px;--oc:${p.col}">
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
    if (many) {
      tags.mode({ at: 'chest' });
      PADS.forEach((p, i) => { p.r = Math.max(48, Math.min(66, crew.half(p.k) * 0.44)); Object.assign(p, crew.spot(p.k, p.kx, 0.9, { r: p.r, top: 110 })); orbs[i].style.cssText += `;left:${p.x}px;top:${p.y}px;--s:${p.r / 66}`; });

      const ks = [...team].sort(() => Math.random() - 0.5); while (ks.length < STAGES[stage]) ks.push(team.filter(k => k !== ks[ks.length - 1])[Math.floor(Math.random() * (team.length - 1))]);
      seq = ks.map(k => { const m = PADS.filter(p => p.k === k); return m[Math.floor(Math.random() * 2)].id; });
    }
    while (seq.length < STAGES[stage]) {
      const options = PADS.filter(p => p.id !== seq[seq.length - 1]);
      seq.push(options[Math.floor(Math.random() * options.length)].id);
    }
    replay();
  }
  function prompt() {
    phase = 'input'; idle = 0; lit = -1;
    const order = ORD[answered];
    display(order + ' 번째 불빛에 손을 대세요', 'turn');
    speak(order + ' 번째 불빛을 눌러 주세요.', { priority: true });
    if (many) team.forEach(k => tags.set(k, { msg: '', st: '' }));
    sync();
  }
  function hint() {
    if (done || phase !== 'input') return;
    hinted = true; sfx.hint();
    const msg = '이번에는 ' + number(answered) + '번에 손을 대세요';
    display(msg, 'help'); speak(msg, { priority: true }); sync();
  }
  function pick(i, auto) {
    if (done || phase !== 'input') return;
    if (many && i !== seq[answered] && PADS[i].k !== PADS[seq[answered]].k) return;
    holds.fill(0); hinted = false;
    if (i === seq[answered]) {
      if (many) { if (!auto) tried.set(PADS[i].k, tried.get(PADS[i].k) + 1); tags.set(PADS[i].k, { msg: auto ? '함께 켰어요' : '맞았어요!', st: 'done' }); }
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
      const over = PADS.map(p => hands.some(h => (!many || h.k === p.k) && Math.hypot(h.x - p.x, h.y - p.y) < (many ? p.r + 24 : 94)));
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
          display(ORD[shown] + ' 번째  ·  ' + number(shown) + '번');
        }
        sync(); return;
      }
      idle += dt;
      if (idle > 6 && !hinted) hint();
      if (many && idle > (PADS[seq[answered]].k.away ? 3 : 16)) { pick(seq[answered], true); return; }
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
    result() { return { summary: many ? `함께 불빛 ${cleared}단계를 밝혔습니다` : '기억의 불빛 ' + cleared + '단계 완료 · ' + (STAGES.length - cleared) + '단계 건너뜀', per: many ? team.map(k => ({ k, text: `기억의 불빛 ${cleared}단계 참여 · 불빛 ${tried.get(k)}번 켬` })) : null }; }
  };
}

const HARVEST = [
  { id: 'peach',      name: '복숭아', col: '#FB7185' },
  { id: 'greenapple', name: '청사과', col: '#10B981' },
  { id: 'orange',     name: '오렌지', col: '#F59E0B' },
  { id: 'grape',      name: '청포도', col: '#84CC16' }
];
function createHarvest({ speed, vision, ui, hud }) {
  const FRUITS = HARVEST;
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

const GOODS = [
  { id: 'apple', name: '사과' }, { id: 'milk', name: '우유' }, { id: 'bread', name: '식빵' },
  { id: 'egg', name: '달걀' }, { id: 'broccoli', name: '브로콜리' }, { id: 'fish', name: '고등어' }
];
function createMarket({ speed, vision, ui, hud, canPick = () => true }) {
  const SPOTS = [[298, 166], [982, 166], [256, 340], [1024, 340], [298, 514], [982, 514]];
  const BASKET = { x: 640, y: 533, hw: 185, top: 415 };
  const GRAB_S = 0.6, LOST_S = 1.3, DOWN_S = 1.0, JUMP = 190, HITX = 96, HITY = 82;
  const ROUNDS = 3, needN = speed === 'brisk' ? 3 : 2, showSec = speed === 'slow' ? 5.2 : 4.0;
  let round = 0, phase = 'memorize', phaseT = 0, targets = [], found = new Set(), items = [], holds = [], done = false, totalFound = 0, el = 0;
  const $ = q => ui.querySelector(q);
  const isTarget = it => targets.some(t => t.id === it.id);

  function renderMem() {
    ui.innerHTML = `
      <div class="mem-panel glass">
        <div class="mem-kicker">생활 인지 · ${round + 1}/${ROUNDS}단계</div>
        <div class="mem-title">오늘 담을 물건을 기억해 주세요</div>
        <div class="mem-items">
          ${targets.map(t => `<div class="mem-good">${goodsImg(t.id, t.name)}<b>${t.name}</b></div>`).join('')}
        </div>
        <div class="mem-cd" id="memCd"></div>
      </div>
    `;
  }

  function renderShop() {
    holds = [];
    items = GOODS.map((G, i) => ({ ...G, hx: SPOTS[i][0], hy: SPOTS[i][1], x: SPOTS[i][0], y: SPOTS[i][1], s: 1, hover: 0, inAt: -1, away: 0 }));
    ui.innerHTML = `
      <div class="mk-basket" id="mkBasket"><img src="${BASKET_BACK}" alt=""></div>
      ${items.map((it, i) => `
        <div class="mk-good click-ok" id="mg${i}" data-i="${i}">
          ${goodsImg(it.id, it.name)}<b>${it.name}</b>
          <svg class="mk-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100"/></svg>
        </div>
      `).join('')}
      <div class="mk-basket front" id="mkFront"><img src="${BASKET_FRONT}" alt="장바구니"><strong id="mkCount"></strong></div>
      <div class="cue-pill glass" id="mCue">기억한 물건을 장바구니에 담으세요</div>
    `;
    items.forEach((it, i) => { it.el = $('#mg' + i); it.ring = it.el.querySelector('circle'); it.el.onclick = () => { if (canPick() && it.inAt < 0 && !holds.some(h => h.it === it)) drop(it); }; });
    count(); place(1);
  }
  const count = () => { $('#mkCount').textContent = `${found.size} / ${targets.length}`; };

  function drop(it) {
    if (phase !== 'shop') return;
    holds = holds.filter(h => h.it !== it); it.hover = 0;
    if (isTarget(it)) {
      it.inAt = found.size; found.add(it.id); totalFound++; sfx.ok(); count();
      it.el.classList.remove('hint'); it.el.classList.add('in');
      const all = found.size >= targets.length;
      $('#mCue').textContent = all ? '모두 담으셨습니다!' : `${it.name}, 잘 담으셨습니다!`;
      speak(all ? `${it.name}까지 모두 담으셨습니다. 참 잘하셨습니다.` : `${it.name}, 잘 담으셨습니다.`, { priority: true });
      for (const q of [$('#mkBasket'), $('#mkFront')]) q.animate([{ transform: 'none' }, { transform: 'translateY(9px) scale(1.04,.95)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      if (all) { phase = 'packed'; phaseT = 2.4; holds = []; }
    } else {
      it.away = 1.2;
      sfx.gentle();
      $('#mCue').textContent = `${it.name} 말고 다른 물건을 찾아볼까요?`;
      speak(`${it.name} 말고 다른 물건을 찾아볼까요?`, { priority: true });
    }
  }

  const near = (h, it) => Math.abs(h.x - it.hx) < HITX && Math.abs(h.y - it.hy) < HITY;
  const inBasket = p => Math.abs(p.x - BASKET.x) < BASKET.hw && p.y > BASKET.top;

  function hands(dt) {
    const hs = vision.hands(), used = new Set();
    for (const H of [...holds]) {
      let best = null, bd = JUMP;
      for (const h of hs) { if (used.has(h)) continue; const d = Math.hypot(h.x - H.x, h.y - H.y); if (d < bd) { bd = d; best = h; } }
      if (best) {
        used.add(best); H.x = best.x; H.y = best.y; H.p = best.p; H.lost = 0;
        const L = vision.persons[best.p], hip = L ? (L[23].y + L[24].y) / 2 : 1e9;
        H.down = best.rawY > hip && !near(best, H.it) ? H.down + dt : 0;
      } else H.lost += dt;
      if (inBasket(H)) { drop(H.it); if (phase !== 'shop') return; }
      else if (H.lost > LOST_S || H.down > DOWN_S) holds = holds.filter(q => q !== H);
    }
    for (const it of items) {
      it.away = Math.max(0, it.away - dt);
      if (it.inAt >= 0 || it.away > 0 || holds.some(q => q.it === it)) { it.hover = 0; continue; }
      const h = hs.find(q => !used.has(q) && near(q, it) && !holds.some(o => o.p === q.p));
      it.hover = h ? it.hover + dt : Math.max(0, it.hover - dt * 1.5);
      if (h && it.hover >= GRAB_S) { it.hover = 0; used.add(h); holds.push({ it, x: h.x, y: h.y, p: h.p, lost: 0, down: 0 }); sfx.gentle(); }
    }
  }

  function place(dt) {
    const n = targets.length;
    for (const it of items) {
      const H = holds.find(q => q.it === it), put = it.inAt >= 0;
      const tx = H ? H.x : put ? BASKET.x + (it.inAt - (n - 1) / 2) * 92 : it.hx, ty = H ? H.y : put ? 492 : it.hy;
      const k = Math.min(1, dt * (H ? 20 : 9));
      it.x += (tx - it.x) * k; it.y += (ty - it.y) * k; it.s += ((H ? 1.14 : put ? 0.74 : 1) - it.s) * k;
      it.el.style.transform = `translate(${it.x - 76}px,${it.y - 70}px) scale(${it.s})`;
      it.el.classList.toggle('held', !!H); it.el.classList.toggle('hov', it.hover > 0.04);
      it.ring.style.strokeDasharray = `${Math.min(1, it.hover / GRAB_S) * 100} 100`;
    }
    $('#mkFront').classList.toggle('want', holds.length > 0); $('#mkBasket').classList.toggle('want', holds.length > 0);
  }

  function setupRound() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    targets = [...GOODS].sort(() => Math.random() - 0.5).slice(0, needN);
    found = new Set(); holds = []; phase = 'memorize'; phaseT = showSec;
    renderMem();
    speak(`시장 보기입니다. ${targets.map(t => t.name).join(', ')}. 기억해 두세요.`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      if (phase !== 'shop') return;
      sfx.hint();
      items.forEach(it => { if (isTarget(it) && it.inAt < 0) it.el.classList.add('hint'); });
      const left = targets.filter(t => !found.has(t.id)).map(t => t.name).join(', ');
      $('#mCue').textContent = `힌트: ${left}`;
      speak(`오늘 담을 물건은 ${left}입니다.`, { priority: true });
    },
    skip() { if (done) return; round++; setupRound(); },
    update(dt) {
      if (done) return;
      el += dt;
      hud({ sub: '시장 보기 · 생활 인지', step: round, totalSteps: ROUNDS, time: el, rightCap: '담기', rightVal: `${found.size} / ${targets.length}` });
      if (phase === 'memorize') {
        phaseT -= dt;
        $('#memCd').textContent = `${Math.max(1, Math.ceil(phaseT))}초 뒤에 장을 봅니다`;
        if (phaseT <= 0) { phase = 'shop'; renderShop(); speak('기억하신 물건에 손을 대고, 아래 장바구니로 가져와 담아 보세요.', { priority: true }); }
        return;
      }
      if (phase === 'packed') {
        place(dt); phaseT -= dt;
        if (phaseT <= 0) { round++; setupRound(); }
        return;
      }
      hands(dt); place(dt);
    },
    drawFx() {},
    result() { return { summary: `시장 보기 ${ROUNDS}회 완료 (총 ${totalFound}품목)` }; },
    get test() { return { phase, round, items, holds, targets, found }; }
  };
}

function createHarvestTogether({ speed, crew, tags, vision, ui, hud, canPick = () => true }) {
  const team = crew.team, TOTAL = team.length * 7, HOLD = speed === 'slow' ? 0.45 : 0.35, CIRC = 2 * Math.PI * 86;
  let total = 0, skipped = 0, el = 0, done = false, endT = 0;
  const $ = q => ui.querySelector(q);
  tags.mode({ at: 'chest' });
  ui.innerHTML = `
    <div class="crop mid glass"><strong id="cropCount">0 / ${TOTAL}개</strong><div id="cropFruit"></div><div class="weave"></div></div>
    ${team.map((k, i) => `<div class="fruit-orb glass click-ok mine" id="fo${i}" style="--pc:${PCOL[k.c]}">
      <svg class="orb-ring" viewBox="0 0 182 182"><circle cx="91" cy="91" r="86" fill="none" stroke="#006d59" stroke-width="10" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
      <div class="fo-svg"></div><div class="fruit-lab"></div></div>`).join('')}
    <div class="cue-pill glass" id="fCue">내 앞의 과일을 함께 따 볼까요?</div>`;
  const U = team.map((k, i) => ({ k, i, n: 0, turn: i, f: null, hover: 0, idle: 0, wait: 0, el: $('#fo' + i) }));
  U.forEach(u => { u.ring = u.el.querySelector('circle'); u.el.onclick = () => { if (canPick() && u.f && !done) collect(u); }; next(u); });
  speak('내 앞의 과일을 따서 함께 바구니를 채워 볼까요?', { priority: true });

  function next(u) {
    const k = u.k, half = crew.half(k), r = Math.max(58, Math.min(80, half * 0.55)), left = u.turn % 2 === 0;
    u.f = HARVEST[(u.turn + u.i) % HARVEST.length];
    Object.assign(u, crew.spot(k, left ? -0.55 : 0.55, [0.85, 1.35, 0.35][u.turn % 3], { r, top: 120, bot: 500 }), { r, hover: 0, idle: 0 });
    u.turn++;
    u.el.style.cssText += `;left:${u.x}px;top:${u.y}px;--s:${r / 83}`;
    u.el.classList.remove('hint', 'gone');
    u.el.querySelector('.fo-svg').innerHTML = foodSVG(u.f.id, 84).replace(/(id="|url\(#)f/g, `$1o${u.i}f`);
    u.el.querySelector('.fruit-lab').textContent = u.f.name;
  }
  function collect(u) {
    const tray = $('#cropFruit'), left = 4 + (total % 6) * 32, top = 70 - Math.floor(total / 6) * 10;
    tray.insertAdjacentHTML('beforeend', foodSVG(u.f.id, 50).replace(/(id="|url\(#)f/g, `$1crop${total}f`));
    const fruit = tray.lastElementChild; fruit.style.left = left + 'px'; fruit.style.top = top + 'px';
    const dx = u.x - 490 - left - 25, dy = u.y - 510 - top - 25;
    fruit.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.65)` }, { transform: `translate(${dx * .5}px,${dy * .5 - 75}px) scale(1.25)` }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
    total++; u.n++; u.f = null; u.wait = 1.1; u.el.classList.add('gone'); sfx.ok();
    $('#cropCount').textContent = `${total} / ${TOTAL}개`; tags.set(u.k, { msg: '잘 따셨어요!', st: 'done' });
    if (total + skipped >= TOTAL) finish();
    else if (total % 7 === 0) speak(`함께 ${total}개를 모았습니다.`);
  }
  function finish() { done = true; endT = 1.8; U.forEach(u => u.el.classList.add('gone')); $('#fCue').textContent = '바구니가 가득 찼습니다!'; sfx.clap(); speak('함께 바구니를 가득 채웠습니다.', { priority: true }); }
  const light = u => { u.el.classList.add('hint'); };
  return {
    get done() { return done && endT <= 0; },
    hint() { sfx.hint(); U.forEach(u => u.f && light(u)); speak('빛나는 과일에 손을 올려 보세요.', { priority: true }); },
    skip() { if (done) return; skipped += team.length; if (total + skipped >= TOTAL) finish(); else U.forEach(next); },
    update(dt) {
      el += dt; if (done) { endT -= dt; return; }
      hud({ sub: '과일 따기', step: Math.floor((total + skipped) / TOTAL * 4), totalSteps: 4, time: el, rightCap: '함께', rightVal: `${total} / ${TOTAL}` });
      const hs = vision.hands();
      for (const u of U) {
        if (!u.f) { u.wait -= dt; if (u.wait <= 0) { next(u); tags.set(u.k, { msg: '', st: '' }); } continue; }
        u.el.classList.toggle('gone', u.k.away); if (u.k.away) { u.hover = 0; continue; }
        u.idle += dt; if (u.idle > 5.5) light(u);
        const hit = hs.some(h => h.k === u.k && Math.hypot(h.x - u.x, h.y - u.y) < Math.min(u.r + 30, crew.half(u.k) * 0.8));
        u.hover = hit ? u.hover + dt : Math.max(0, u.hover - dt);
        if (u.hover >= HOLD) { collect(u); if (done) return; continue; }
        u.ring.setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, u.hover / HOLD))));
      }
    },
    drawFx() {},
    result() { return { summary: `함께 과일 ${total}개를 땄습니다`, per: U.map(u => ({ k: u.k, text: `과일 따기 ${u.n}개 수확` })) }; }
  };
}

function createMarketTogether({ speed, crew, tags, vision, ui, hud, canPick = () => true }) {
  const team = crew.team, n = team.length, each = 6 / n, ROUNDS = 3, showSec = (speed === 'slow' ? 5.2 : 4.0) + (n - 2) * 1.2;
  const GRAB_S = 0.6, LOST_S = 1.3, JUMP = 190, CART = { x: 640, y: 162 };
  const need = n === 2 && speed === 'brisk' ? 2 : 1;
  let round = 0, phase = 'memorize', phaseT = 0, items = [], targets = [], zones = [], done = false, total = 0, el = 0, shopT = 0;
  const got = new Map(team.map(k => [k, { own: 0, help: 0 }]));
  const $ = q => ui.querySelector(q);

  function setup() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    const G = [...GOODS].sort(() => Math.random() - 0.5);
    items = G.map((g, i) => ({ ...g, k: team[Math.floor(i / each)], slot: i % each, want: i % each < need, hover: 0, away: 0, s: 1, in: false }));

    for (const k of team) { const m = items.filter(it => it.k === k), o = m.map((_, i) => i).sort(() => Math.random() - 0.5); m.forEach((it, i) => { it.slot = o[i]; }); }
    targets = items.filter(it => it.want); phase = 'memorize'; phaseT = showSec; tags.clearState(); tags.mode({ at: 'fix', yOf: () => 800 });
    ui.innerHTML = `<div class="mem-panel glass"><div class="mem-kicker">${round + 1} / ${ROUNDS}단계</div><div class="mem-title">함께 담을 물건을 기억해 주세요</div>
      <div class="mem-items">${targets.map(t => `<div class="mem-good">${goodsImg(t.id, t.name)}<b>${t.name}</b></div>`).join('')}</div><div class="mem-cd" id="memCd"></div></div><i id="mCue" hidden></i>`;
    speak(`함께 장을 봅니다. ${targets.map(t => t.name).join(', ')}. 기억해 두세요.`, { priority: true });
  }
  function shop() {
    phase = 'shop'; shopT = 0;
    zones = team.map(k => ({ k, H: null, b: crew.spot(k, 0, -1.25, { r: 58, top: 380, bot: 622 }) }));
    tags.mode({ at: 'fix', yOf: k => zones.find(z => z.k === k).b.y + 74 });
    items.forEach(it => {
      const kx = each === 3 ? [-0.72, 0, 0.72][it.slot] : [-0.58, 0.58][it.slot], up = each === 3 ? [0.55, 1.5, 0.55][it.slot] : 0.85;
      const p = crew.spot(it.k, kx, up, { r: 62, top: 205, bot: 480 }); it.hx = it.x = p.x; it.hy = it.y = p.y;
    });
    ui.innerHTML = `
      <div class="mk-cart"><img src="${BASKET_BACK}" alt=""></div>
      ${zones.map((z, i) => `<div class="mk-mini" id="mb${i}" style="--pc:${PCOL[z.k.c]};left:${z.b.x}px;top:${z.b.y}px"><img src="${BASKET_BACK}" alt=""><img src="${BASKET_FRONT}" alt="내 바구니"></div>`).join('')}
      ${items.map((it, i) => `<div class="mk-good mini click-ok" id="mg${i}" style="--pc:${PCOL[it.k.c]}">${goodsImg(it.id, it.name)}<b>${it.name}</b><svg class="mk-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100"/></svg></div>`).join('')}
      <div class="mk-cart front"><img src="${BASKET_FRONT}" alt="함께 담는 수레"><strong id="mkCount"></strong></div>
      <div class="cue-pill glass" id="mCue">내 앞에서 기억한 물건을 찾아 내 바구니에 담으세요</div>`;
    items.forEach((it, i) => { it.el = $('#mg' + i); it.ring = it.el.querySelector('circle'); it.el.onclick = () => { if (canPick() && phase === 'shop' && !it.in) drop(it); }; });
    team.forEach(k => tags.set(k, { msg: '찾아보세요', st: '' }));
    count(); place(1);
    speak('내 앞에서 기억한 물건을 찾아, 내 바구니에 담아 보세요.', { priority: true });
  }
  const inN = () => items.filter(it => it.in).length;
  const count = () => { $('#mkCount').textContent = `${inN()} / ${targets.length}`; };
  function drop(it, helped) {
    for (const z of zones) if (z.H?.it === it) z.H = null;
    it.hover = 0;
    if (!it.want) { it.away = 1.2; sfx.gentle(); tags.set(it.k, { msg: '다른 물건을 볼까요?', st: '' }); return; }
    it.at = inN(); it.in = true; total++; got.get(it.k)[helped ? 'help' : 'own']++; sfx.ok(); count();
    it.el.classList.remove('hint'); it.el.classList.add('in');
    const mine = items.some(q => q.k === it.k && q.want && !q.in);
    tags.set(it.k, { msg: mine ? '하나 더 있어요' : helped ? '함께 담았어요' : '잘 담으셨어요!', st: mine ? '' : 'done' });
    if (inN() >= targets.length) { phase = 'packed'; phaseT = 2.6; $('#mCue').textContent = '함께 모두 담으셨습니다!'; speak('함께 모두 담으셨습니다. 참 잘하셨습니다.', { priority: true }); }
    else speak(`${it.name}, 잘 담으셨습니다.`);
  }
  const light = () => items.forEach(it => { if (it.want && !it.in) it.el.classList.add('hint'); });
  function hands(dt) {
    const hs = vision.hands();
    for (const z of zones) {
      const mine = hs.filter(h => h.k === z.k);
      if (z.H) {
        const H = z.H, best = mine.map(h => [Math.hypot(h.x - H.x, h.y - H.y), h]).filter(q => q[0] < JUMP).sort((a, b) => a[0] - b[0])[0]?.[1];
        if (best) { H.x = best.x; H.y = best.y; H.lost = 0; } else H.lost += dt;
        if (Math.abs(H.x - z.b.x) < 105 && H.y > z.b.y - 62) drop(H.it); else if (H.lost > LOST_S) z.H = null;
        if (phase !== 'shop') return;
      }
      for (const it of items) {
        if (it.k !== z.k) continue;
        it.away = Math.max(0, it.away - dt);
        const h = !it.in && !it.away && !z.H && mine.find(q => Math.abs(q.x - it.hx) < 72 && Math.abs(q.y - it.hy) < 76);
        it.hover = h ? it.hover + dt : Math.max(0, it.hover - dt * 1.5);
        if (h && it.hover >= GRAB_S) { it.hover = 0; z.H = { it, x: h.x, y: h.y, lost: 0 }; sfx.gentle(); tags.set(z.k, { msg: '내 바구니로!', st: 'go' }); }
      }
      $('#mb' + zones.indexOf(z)).classList.toggle('want', !!z.H);
    }
  }
  function place(dt) {
    for (const it of items) {
      const H = zones.find(z => z.H?.it === it)?.H, k = Math.min(1, dt * (H ? 20 : it.in ? 5 : 9));
      const tx = H ? H.x : it.in ? CART.x + (it.at - (targets.length - 1) / 2) * 52 : it.hx, ty = H ? H.y : it.in ? CART.y - 22 : it.hy;
      it.x += (tx - it.x) * k; it.y += (ty - it.y) * k; it.s += ((H ? 0.95 : it.in ? 0.46 : 0.8) - it.s) * k;
      it.el.style.transform = `translate(${it.x - 76}px,${it.y - 70}px) scale(${it.s})`;
      it.el.classList.toggle('held', !!H); it.el.classList.toggle('hov', it.hover > 0.04);
      it.ring.style.strokeDasharray = `${Math.min(1, it.hover / GRAB_S) * 100} 100`;
    }
  }
  setup();
  return {
    get done() { return done; },
    hint() { if (phase !== 'shop') return; sfx.hint(); light(); speak(`담을 물건은 ${items.filter(it => it.want && !it.in).map(t => t.name).join(', ')}입니다.`, { priority: true }); },
    skip() { if (!done) { round++; setup(); } },
    update(dt) {
      if (done) return;
      el += dt;
      hud({ sub: '시장 보기', step: round, totalSteps: ROUNDS, time: el, rightCap: '함께 담기', rightVal: `${inN()} / ${targets.length}` });
      if (phase === 'memorize') { phaseT -= dt; $('#memCd').textContent = `${Math.max(1, Math.ceil(phaseT))}초 뒤에 장을 봅니다`; if (phaseT <= 0) shop(); return; }
      if (phase === 'packed') { place(dt); phaseT -= dt; if (phaseT <= 0) { round++; setup(); } return; }
      shopT += dt; if (shopT > 9 && shopT - dt <= 9) { sfx.hint(); light(); }
      hands(dt);

      if (phase === 'shop') for (const it of items) if (it.want && !it.in && (it.k.away ? shopT > 6 : shopT > (inN() ? 22 : 32))) { drop(it, true); break; }
      place(dt);
    },
    drawFx() {},
    result() { return { summary: `함께 ${total}가지 물건을 담았습니다`, per: team.map(k => ({ k, text: `시장 보기 ${got.get(k).own}가지 스스로 담음${got.get(k).help ? ` · ${got.get(k).help}가지 함께` : ''}` })) }; },
    get test() { return { phase, items, zones, targets }; }
  };
}

export function createSilverGame(id, ctx) {
  const many = ctx.mode === 'multi';
  if (id === 'stretch') return createStretch(ctx);
  if (id === 'lantern') return createLantern(ctx);
  if (id === 'harvest') return many ? createHarvestTogether(ctx) : createHarvest(ctx);
  return many ? createMarketTogether(ctx) : createMarket(ctx);
}
