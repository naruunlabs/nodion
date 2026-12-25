
import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

export const KIDS_GAMES = [
  { id: 'fruits',  name: '과일 톡톡',       nuri: '자연탐구 · 분류',   color: '#FF7A2F', tc: '#C2410C' },
  { id: 'animals', name: '동작 따라 하기',  nuri: '신체운동 · 표현',   color: '#F59E0B', tc: '#B45309' },
  { id: 'traffic', name: '신호등 멈춰라!',  nuri: '신체운동 · 규칙',   color: '#10B981', tc: '#047857' },
  { id: 'safety',  name: 'O/X 안전 퀴즈',   nuri: '생활습관 · 안전',   color: '#38BDF8', tc: '#0369A1' }
];

function fruitSVG(id, sz = 84) {
  const m = {
    apple: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><defs><radialGradient id="ka" cx="35%" cy="28%" r="70%"><stop offset="0%" stop-color="#FF9A9E"/><stop offset="55%" stop-color="#EF4444"/><stop offset="100%" stop-color="#B91C1C"/></radialGradient></defs><path d="M32 18c-10-4-20 4-20 17 0 13 9 23 16 23 3 0 4-1.5 4-1.5s1 1.5 4 1.5c7 0 16-10 16-23 0-13-10-21-20-17z" fill="url(#ka)"/><path d="M32 18c2-6 8-10 14-9-2 5-8 9-14 9z" fill="#22C55E"/><ellipse cx="22" cy="27" rx="4.5" ry="7.5" fill="#fff" opacity=".45" transform="rotate(-20 22 27)"/></svg>`,
    banana: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M13 38c9 14 31 14 40-10 2-5 1-10-1-12-3 15-19 25-39 18-3 1-2 3 0 4z" fill="#FACC15" stroke="#CA8A04" stroke-width="2.5"/><path d="M16 39c10 10 27 8 34-12" fill="none" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/></svg>`,
    grape: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M32 13c4-5 10-6 13-4-2 5-8 6-13 4z" fill="#22C55E"/><g fill="#8B5CF6" stroke="#6D28D9" stroke-width="1.5"><circle cx="24" cy="23" r="7"/><circle cx="32" cy="22" r="7"/><circle cx="40" cy="23" r="7"/><circle cx="20" cy="33" r="7"/><circle cx="28" cy="33" r="7"/><circle cx="36" cy="33" r="7"/><circle cx="44" cy="33" r="7"/><circle cx="25" cy="43" r="7"/><circle cx="33" cy="43" r="7"/><circle cx="39" cy="43" r="7"/><circle cx="32" cy="52" r="7"/></g></svg>`,
    melon: `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><path d="M8 24a24 24 0 0048 0z" fill="#16A34A"/><path d="M12 24a20 20 0 0040 0z" fill="#ECFCCB"/><path d="M15 24a17 17 0 0034 0z" fill="#FB7185"/><g fill="#1E293B"><circle cx="24" cy="31" r="2"/><circle cx="32" cy="34" r="2"/><circle cx="40" cy="31" r="2"/><circle cx="28" cy="27" r="1.8"/><circle cx="36" cy="27" r="1.8"/></g></svg>`
  };
  return m[id] || m.apple;
}

export function poseSVG(id) {
  const col = { giraffe: '#F59E0B', eagle: '#0EA5E9', heart: '#EC4899', frog: '#10B981', tree: '#16A34A' }[id] || '#F59E0B';
  const arms = {
    giraffe: 'M42 74 L24 24 M78 74 L96 24',
    eagle:   'M42 74 L12 68 M78 74 L108 68',
    heart:   'M42 74 Q16 32 58 20 M78 74 Q104 32 62 20',
    frog:    'M42 82 L22 104 M78 82 L98 104',
    tree:    'M42 74 L30 96 M78 74 L94 22'
  }[id];
  return `<svg width="132" height="132" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="56" fill="#FEF3C7"/>
    <path d="${arms}" stroke="${col}" stroke-width="11" stroke-linecap="round" fill="none"/>
    <rect x="44" y="64" width="32" height="40" rx="16" fill="${col}"/>
    <circle cx="60" cy="44" r="20" fill="${col}"/>
    <circle cx="53" cy="42" r="3" fill="#1E293B"/><circle cx="67" cy="42" r="3" fill="#1E293B"/>
    <path d="M54 50 Q60 56 66 50" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round" fill="none"/>
  </svg>`;
}

function hudHtml(left, mid, right) {
  return `<div class="pastel-hud"><div class="ph-seg ph-blue">⭐ <span id="hL">${left}</span></div><div class="ph-seg ph-gold" id="hM">${mid}</div><div class="ph-seg ph-pink" id="hR">${right}</div></div>`;
}

function createFruits({ age, mode, vision, ui, burst }) {
  const POOL = [
    { id: 'apple',  name: '빨간 사과',   col: '#EF4444' },
    { id: 'banana', name: '노란 바나나', col: '#D97706' },
    { id: 'grape',  name: '보라 포도',   col: '#7C3AED' },
    { id: 'melon',  name: '초록 수박',   col: '#059669' }
  ];
  const count = age === 3 ? 3 : age === 4 ? 4 : 5, maxRounds = 6, R = age === 3 ? 72 : 64, CIRC = 2 * Math.PI * (R + 4);
  let round = 0, stars = 0, target = null, items = [], hintOn = false, idleT = 0, done = false;

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function setupRound() {
    if (round >= maxRounds) { done = true; return; }
    const avail = POOL.slice(0, age === 3 ? 3 : 4);
    const previous = items.map(it => it.isTarget);
    target = shuffle(avail.filter(f => f !== target))[0];
    const need = mode === 'pair' ? 2 : 1;
    const others = shuffle(avail.filter(f => f !== target));
    const fruits = shuffle(Array.from({ length: count }, (_, i) =>
      i < need ? target : others[(i - need) % others.length]));

    if (previous.length && fruits.every((f, i) => (f === target) === previous[i])) {
      const a = fruits.indexOf(target), b = fruits.findIndex(f => f !== target);
      [fruits[a], fruits[b]] = [fruits[b], fruits[a]];
    }
    const highFirst = Math.random() < 0.5;
    items = fruits.map((f, i) => ({
      f, isTarget: f === target,
      x: 200 + (i + 0.5) * ((W - 400) / count) + (Math.random() - 0.5) * 36,
      y: (Boolean(i % 2) === highFirst ? 420 : 255) + (Math.random() - 0.5) * 28,
      picked: false, hover: 0
    }));
    hintOn = false; idleT = 0;
    ui.innerHTML = `
      ${hudHtml(stars, `${round + 1} / ${maxRounds}`, `만 ${age}세`)}
      <div class="kid-prompt" style="--cc:${target.col};--ktc:${target.col}">${target.name} 방울을 톡 터뜨려요!</div>
      ${items.map((it, i) => `
        <div class="fruit-bubble" id="fb${i}" style="left:${it.x}px;top:${it.y}px;width:${R * 2}px;height:${R * 2}px">
          <svg class="fb-ring" viewBox="0 0 ${(R + 8) * 2} ${(R + 8) * 2}"><circle id="fbr${i}" cx="${R + 8}" cy="${R + 8}" r="${R + 4}" fill="none" stroke="#FACC15" stroke-width="8" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
          ${fruitSVG(it.f.id, Math.round(R * 1.25))}
        </div>
      `).join('')}
      <div class="kid-cue" id="fCue">${mode === 'pair' ? '같은 과일 두 개를 찾아요!' : '같은 과일을 찾아요!'}</div>
    `;
    speak(`${target.name}를 손으로 톡 터뜨려 주세요!`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      hintOn = true; sfx.hint();
      items.forEach((it, i) => { if (it.isTarget && !it.picked) ui.querySelector('#fb' + i)?.classList.add('hint'); });
      speak(`반짝이는 ${target.name}를 터뜨려 보세요!`, { priority: true });
    },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      idleT += dt;
      if (idleT > 5 && !hintOn) {
        hintOn = true; sfx.hint();
        items.forEach((it, i) => { if (it.isTarget && !it.picked) ui.querySelector('#fb' + i)?.classList.add('hint'); });
      }
      const hs = vision.hands();
      let remain = 0;
      items.forEach((it, i) => {
        if (it.picked) return;
        if (it.isTarget) remain++;
        const hit = hs.some(h => Math.hypot(h.x - it.x, h.y - it.y) < R + 42);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.42) {
            it.hover = 0;
            if (it.isTarget) {
              it.picked = true; stars++; sfx.pop(); burst(it.x, it.y);
              ui.querySelector('#fb' + i)?.classList.add('picked');
              const hL = ui.querySelector('#hL'); if (hL) hL.textContent = String(stars);
              ui.querySelector('#fCue').textContent = items.some(x => x.isTarget && !x.picked) ? '잘했어요! 하나 더 찾아요!' : '모두 찾았어요!';
              speak('잘했어요!', { priority: true });
            } else {
              sfx.soft();
              ui.querySelector('#fCue').textContent = `이건 ${it.f.name}! ${target.name}를 찾아볼까요?`;
              speak(`${target.name}를 찾아볼까요?`, { priority: true });
            }
          }
        } else it.hover = Math.max(0, it.hover - dt * 2);
        ui.querySelector('#fbr' + i)?.setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, it.hover / 0.42))));
      });
      if (remain === 0) { round++; setupRound(); }
    },
    result() { return { stars: 3, summary: `과일 버블 ${stars}개를 톡톡 터뜨렸어요!` }; }
  };
}

function createAnimals({ mode, vision, ui, burst }) {
  const LIST = [
    { id: 'giraffe', name: '만세', say: '두 손을 머리 위로 번쩍 올려요!', cue: '두 팔을 위로 쭉!', col: '#F59E0B' },
    { id: 'eagle', name: '양팔 펴기', say: '양팔을 어깨 높이로 활짝 펴요!', cue: '양옆으로 쭉!', col: '#0EA5E9' },
    { id: 'heart', name: '머리 위 하트', say: '머리 위에서 두 손을 모아 하트를 만들어요!', cue: '손끝을 모아요!', col: '#EC4899' },
    { id: 'frog', name: '몸 웅크리기', say: '무릎을 살짝 굽히고 두 손을 내려요!', cue: '몸을 작게 쏙!', col: '#10B981' },
    { id: 'tree', name: '한 손 들기', say: '한 손만 머리 위로 번쩍 들어요!', cue: '다른 손은 아래로!', col: '#16A34A' }
  ];
  const NEED = mode === 'group' ? 2.5 : 0.9;
  let idx = 0, hold = 0, cleared = 0, celebT = 0, done = false;

  function render() {
    const a = LIST[Math.min(idx, LIST.length - 1)];
    ui.innerHTML = `
      ${hudHtml(cleared, `${Math.min(idx + 1, LIST.length)} / ${LIST.length}`, '동작 따라 하기')}
      <div class="animal-panel" style="--ac:${a.col}">
        ${poseSVG(a.id)}
        <div class="an-name">${a.name}</div>
        <div class="an-cue">${a.cue}</div>
        <div class="an-bar"><i id="anBar"></i></div>
      </div>
      <div class="kid-cue" id="anMsg">${a.say}</div>
    `;
  }
  function announce() {
    if (idx >= LIST.length) { done = true; return; }
    hold = 0; celebT = 0; render();
    speak(LIST[idx].say, { priority: true });
  }
  announce();

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(LIST[idx].say, { priority: true }); },
    skip() { idx++; announce(); },
    update(dt) {
      if (done) return;
      if (celebT > 0) { celebT -= dt; if (celebT <= 0) { idx++; announce(); } return; }
      const ok = mode === 'group' ? true : vision.checkAnimalPose(LIST[idx].id);
      if (ok) hold += dt; else hold = Math.max(0, hold - dt * 0.8);
      const bar = ui.querySelector('#anBar'); if (bar) bar.style.width = `${Math.min(100, (hold / NEED) * 100)}%`;
      if (hold >= NEED) {
        cleared++; celebT = 1.3; sfx.star(); burst(W / 2, 320);
        ui.querySelector('#anMsg').textContent = `잘했어요!`;
        speak(`잘했어요!`, { priority: true });
      }
    },
    result() { return { stars: 3, summary: `동작 ${cleared}개를 따라 했어요!` }; }
  };
}

function createTraffic({ age, vision, ui, burst }) {
  const DUR = 40;
  let el = 0, state = 'green', stateT = 5.5, freezes = 0, frozenOk = false, done = false;
  ui.innerHTML = `
    ${hudHtml(0, '40초', '신호등 놀이')}
    <div class="traffic-box"><div class="tl red" id="tlR"></div><div class="tl yellow" id="tlY"></div><div class="tl green on" id="tlG"></div></div>
    <div class="kid-cue" id="tCue">초록불! 신나게 제자리에서 걸어요!</div>
  `;
  speak('초록불이에요! 신나게 제자리에서 걸어 볼까요?', { priority: true });

  function syncLight() {
    ui.querySelector('#tlR')?.classList.toggle('on', state === 'red');
    ui.querySelector('#tlY')?.classList.toggle('on', state === 'yellow');
    ui.querySelector('#tlG')?.classList.toggle('on', state === 'green');
    const txt = { green: '초록불! 신나게 제자리에서 걸어요!', yellow: '노란불! 곧 멈춰요~', red: '빨간불! 그대로 얼음!' }[state];
    const el2 = ui.querySelector('#tCue'); if (el2) el2.textContent = txt;
  }

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(state === 'red' ? '빨간불! 그대로 얼음!' : '초록불! 팔을 흔들며 걸어요!', { priority: true }); },
    skip() { stateT = 0.05; },
    update(dt) {
      if (done) return;
      el += dt; stateT -= dt;
      const hm = ui.querySelector('#hM'); if (hm) hm.textContent = `${Math.max(0, Math.ceil(DUR - el))}초`;
      const moving = vision.motionEnergy > 65;
      if (state === 'green' && stateT <= 0) { state = 'yellow'; stateT = 1.8; syncLight(); speak('노란불! 곧 멈춰요~', { priority: true }); }
      else if (state === 'yellow' && stateT <= 0) { state = 'red'; stateT = age === 3 ? 2.6 : 3.2; frozenOk = true; sfx.stop(); syncLight(); speak('빨간불! 얼음! 움직이지 마세요!', { priority: true }); }
      else if (state === 'red') {
        if (moving && stateT < (age === 3 ? 1.8 : 2.3)) frozenOk = false;
        if (stateT <= 0) {
          if (frozenOk) { freezes++; sfx.pop(); burst(W / 2, 260); const hl = ui.querySelector('#hL'); if (hl) hl.textContent = String(freezes); speak('우와~ 아주 잘 멈췄어요! 다시 출발!', { priority: true }); }
          else speak('괜찮아요! 다시 초록불 출발!', { priority: true });
          state = 'green'; stateT = 4.8 + Math.random() * 2; syncLight();
        }
      }
      if (el >= DUR) { done = true; sfx.star(); }
    },
    result() { return { stars: 3, summary: `얼음 성공 ${freezes}번! 신호등 약속을 잘 지켰어요!` }; }
  };
}

function createSafety({ vision, ui, burst }) {
  const QS = [
    { q: '밖에 나갔다 돌아오면 비누로 손을 깨끗이 씻어야 해요.', ans: 'O', exp: '맞아요! 손 씻기로 세균을 물리쳐요!' },
    { q: '횡단보도에서 빨간불일 때 뛰어서 건너가도 될까요?', ans: 'X', exp: '위험해요! 초록불에 손을 들고 건너요!' },
    { q: '밥을 먹은 뒤에는 이를 깨끗하게 닦아요.', ans: 'O', exp: '정답! 치카치카 건강한 치아를 지켜요!' },
    { q: '뜨거운 냄비나 프라이팬을 손으로 만져도 괜찮을까요?', ans: 'X', exp: '앗 뜨거워요! 주방 뜨거운 물건은 가까이 가지 않아요!' },
    { q: '친구가 장난감을 빌려달라고 하면 차례대로 나눠 써요.', ans: 'O', exp: '참 잘했어요! 함께 나누면 더 즐거워요!' }
  ];
  let idx = 0, side = null, hold = 0, correct = 0, waitT = 0, done = false;

  function render() {
    const q = QS[Math.min(idx, QS.length - 1)];
    ui.innerHTML = `
      ${hudHtml(correct, `${Math.min(idx + 1, QS.length)} / ${QS.length}`, '안전 퀴즈')}
      <div class="kid-prompt" style="--cc:#0EA5E9;--ktc:#0369A1">Q${idx + 1}. ${q.q}</div>
      <div class="ox-zone ox-o" id="oxO">
        <svg width="136" height="136" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="#FFFFFF" stroke-width="20"/><circle cx="60" cy="60" r="44" fill="none" stroke="#10B981" stroke-width="12"/></svg>
        <div class="ox-lab">맞아요 (O)</div>
        <div class="ox-bar"><i id="barO"></i></div>
      </div>
      <div class="ox-zone ox-x" id="oxX">
        <svg width="136" height="136" viewBox="0 0 120 120"><path d="M26 26L94 94M94 26L26 94" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round"/><path d="M26 26L94 94M94 26L26 94" stroke="#F43F5E" stroke-width="12" stroke-linecap="round"/></svg>
        <div class="ox-lab">아니에요 (X)</div>
        <div class="ox-bar"><i id="barX"></i></div>
      </div>
      <div class="kid-cue" id="oxCue">정답 쪽에서 1초 동안 멈춰요!</div>
    `;
  }
  function ask() {
    if (idx >= QS.length) { done = true; return; }
    side = null; hold = 0; waitT = 0; render();
    speak(QS[idx].q + ' 맞으면 O, 틀리면 X로 움직여 주세요!', { priority: true });
  }
  ask();

  return {
    get done() { return done; },
    hint() {
      sfx.hint();
      ui.querySelector(QS[idx].ans === 'O' ? '#oxO' : '#oxX')?.classList.add('hint');
      speak(`힌트! 정답은 ${QS[idx].ans === 'O' ? '동그라미' : '엑스'} 쪽이에요!`, { priority: true });
    },
    skip() { idx++; ask(); },
    update(dt) {
      if (done) return;
      if (waitT > 0) { waitT -= dt; if (waitT <= 0) { idx++; ask(); } return; }
      const bx = vision.bodyX();
      const cur = bx < W * 0.44 ? 'O' : bx > W * 0.56 ? 'X' : null;
      ui.querySelector('#oxO')?.classList.toggle('active', cur === 'O');
      ui.querySelector('#oxX')?.classList.toggle('active', cur === 'X');
      if (cur && cur === side) {
        hold += dt;
        const p = Math.min(100, (hold / 1.2) * 100);
        const b = ui.querySelector(cur === 'O' ? '#barO' : '#barX'); if (b) b.style.width = p + '%';
        if (hold >= 1.2) {
          if (cur === QS[idx].ans) {
            correct++; sfx.star(); burst(cur === 'O' ? 320 : 960, 360);
            ui.querySelector('#oxCue').textContent = QS[idx].exp;
            speak(QS[idx].exp, { priority: true }); waitT = 2.4;
          } else {
            sfx.soft(); hold = 0; ui.querySelector('#oxCue').textContent = '다시 한 번 생각해 볼까요?';
            speak('다시 한 번 생각해 볼까요?', { priority: true });
          }
        }
      } else {
        side = cur; hold = 0;
        const bO = ui.querySelector('#barO'), bX = ui.querySelector('#barX');
        if (bO) bO.style.width = '0%'; if (bX) bX.style.width = '0%';
      }
    },
    result() { return { stars: 3, summary: `안전 약속 ${correct}문제를 모두 맞혔어요!` }; }
  };
}

export function createKidsGame(id, ctx) {
  if (id === 'fruits') return createFruits(ctx);
  if (id === 'animals') return createAnimals(ctx);
  if (id === 'traffic') return createTraffic(ctx);
  return createSafety(ctx);
}
