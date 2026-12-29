
import { W, H, PCOL } from './vision.js?v=1230a';
import { createPace } from './crew.js?v=1230a';
import { speak, sfx } from './voice.js';

export const KIDS_GAMES = [
  { id: 'fruits',  name: '과일 톡톡',       nuri: '자연탐구 · 분류',   color: '#FF7A2F', tc: '#C2410C' },
  { id: 'animals', name: '동작 따라 하기',  nuri: '신체운동 · 표현',   color: '#F59E0B', tc: '#B45309' },
  { id: 'mugung',  name: '무궁화 꽃이 피었습니다', nuri: '신체운동 · 규칙',   color: '#EC4899', tc: '#BE185D' },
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
  const col = { giraffe: '#F59E0B', eagle: '#0EA5E9', waist: '#0EA5E9', heart: '#EC4899', frog: '#10B981', tree: '#16A34A' }[id] || '#F59E0B';
  const arms = {
    giraffe: 'M42 74 L24 24 M78 74 L96 24',
    eagle:   'M42 74 L12 68 M78 74 L108 68',
    waist:   'M44 74 L18 88 L42 100 M76 74 L102 88 L78 100',
    heart:   'M42 74 Q16 32 58 20 M78 74 Q104 32 62 20',
    frog:    'M42 82 L22 104 M78 82 L98 104',
    tree:    'M42 74 L30 96 M78 74 L94 22'
  }[id];
  return `<svg width="132" height="132" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="56" fill="#FEF3C7"/>
    <path d="${arms}" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <rect x="44" y="64" width="32" height="40" rx="16" fill="${col}"/>
    <circle cx="60" cy="44" r="20" fill="${col}"/>
    <circle cx="53" cy="42" r="3" fill="#1E293B"/><circle cx="67" cy="42" r="3" fill="#1E293B"/>
    <path d="M54 50 Q60 56 66 50" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round" fill="none"/>
  </svg>`;
}

function hudHtml(left, mid, right) {
  return `<div class="pastel-hud"><div class="ph-seg ph-blue">⭐ <span id="hL">${left}</span></div><div class="ph-seg ph-gold" id="hM">${mid}</div><div class="ph-seg ph-pink" id="hR">${right}</div></div>`;
}

const FRUITS = [
  { id: 'apple',  name: '빨간 사과',   col: '#EF4444' },
  { id: 'banana', name: '노란 바나나', col: '#D97706' },
  { id: 'grape',  name: '보라 포도',   col: '#7C3AED' },
  { id: 'melon',  name: '초록 수박',   col: '#059669' }
];
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const eul = n => n + ((n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? '을' : '를');
const pickOne = list => list[Math.floor(Math.random() * list.length)];

function createFruits({ age, crew, tags, vision, ui, burst }) {
  const POOL = FRUITS;
  const count = age === 3 ? 3 : age === 4 ? 4 : 5, maxRounds = 6, R = age === 3 ? 72 : 64, CIRC = 2 * Math.PI * (R + 4);
  let round = 0, stars = 0, target = null, items = [], hintOn = false, idleT = 0, done = false;

  function setupRound() {
    if (round >= maxRounds) { done = true; return; }
    const avail = POOL.slice(0, age === 3 ? 3 : 4);
    const previous = items.map(it => it.isTarget);
    target = shuffle(avail.filter(f => f !== target))[0];
    const need = 1;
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
      <div class="kid-cue" id="fCue">같은 과일을 찾아요!</div>
    `;
    speak(`${eul(target.name)} 손으로 톡 터뜨려 주세요!`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      hintOn = true; sfx.hint();
      items.forEach((it, i) => { if (it.isTarget && !it.picked) ui.querySelector('#fb' + i)?.classList.add('hint'); });
      speak(`반짝이는 ${eul(target.name)} 터뜨려 보세요!`, { priority: true });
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
              ui.querySelector('#fCue').textContent = '찾았어요!';
              speak('잘했어요!', { priority: true });
            } else {
              sfx.soft();
              ui.querySelector('#fCue').textContent = `이건 ${it.f.name}! ${eul(target.name)} 찾아볼까요?`;
              speak(`${eul(target.name)} 찾아볼까요?`, { priority: true });
            }
          }
        } else it.hover = Math.max(0, it.hover - dt * 2);
        ui.querySelector('#fbr' + i)?.setAttribute('stroke-dashoffset', String(CIRC * (1 - Math.min(1, it.hover / 0.42))));
      });
      if (remain === 0) { round++; setupRound(); }
    },
    result() { return { summary: `과일 버블 ${stars}개를 톡톡 터뜨렸어요!`, per: crew.team.map(k => ({ k, text: `과일 ${stars}개 톡톡` })) }; }
  };
}

function createFruitsTogether({ age, crew, tags, vision, ui, burst }) {
  const POOL = age === 3 ? FRUITS.slice(0, 3) : FRUITS, ROUNDS = 5, HOLD = 0.42, KING_S = 1.3, KING_MAX = 14;
  const team = crew.team, pace = createPace(7);
  const got = new Map(team.map(k => [k, 0]));
  let round = 0, target = null, items = [], phase = 'pick', nextT = 0, t = 0, hintOn = false, hold = 0, done = false, total = 0;
  tags.mode({ at: 'chest' });
  const $ = q => ui.querySelector(q);
  const hud = () => hudHtml(total, phase === 'king' ? '왕과일!' : `${round + 1} / ${ROUNDS}`, `${team.length}명이 함께`);

  function setup() {
    tags.clearState(); pace.reset(); t = 0; hintOn = false; nextT = 0;
    if (round >= ROUNDS) { king(); return; }
    target = pickOne(POOL.filter(f => f !== target));
    items = [];
    for (const k of team) {
      const half = crew.half(k), n = age === 5 && half > 125 ? 3 : 2, r = Math.max(42, Math.min(64, half * (n === 3 ? 0.36 : 0.42)));
      const at = Math.floor(Math.random() * n), others = shuffle(POOL.filter(f => f !== target)), hi = Math.random() < 0.5;
      for (let i = 0; i < n; i++) {
        const kx = n === 2 ? (i ? 0.56 : -0.56) : [-0.66, 0, 0.66][i], up = n === 2 ? ((i === 0) === hi ? 1.25 : 0.7) : [0.6, 1.75, 0.6][i];
        items.push({ k, f: i === at ? target : others[i % others.length], isTarget: i === at, r, kx, up, ...crew.spot(k, kx, up, { r, top: 160 }), hover: 0, picked: false });
      }
    }
    ui.innerHTML = `${hud()}
      <div class="kid-prompt" style="--cc:${target.col};--ktc:${target.col}">${eul(target.name)} 내 앞에서 찾아 톡!</div>
      ${items.map((it, i) => bubble(it, i)).join('')}
      <div class="kid-cue" id="fCue">자기 색 방울만 터뜨려요!</div>`;
    items.forEach((it, i) => { it.el = $('#fb' + i); it.ring = $('#fbr' + i); });
    speak(`${eul(target.name)} 내 앞에서 찾아 톡 터뜨려요!`, { priority: true });
  }
  function bubble(it, i) {
    const R = it.r, C = 2 * Math.PI * (R + 4);
    return `<div class="fruit-bubble mine" id="fb${i}" style="--pc:${PCOL[it.k.c]};left:${it.x}px;top:${it.y}px;width:${R * 2}px;height:${R * 2}px">
      <svg class="fb-ring" viewBox="0 0 ${(R + 8) * 2} ${(R + 8) * 2}"><circle id="fbr${i}" cx="${R + 8}" cy="${R + 8}" r="${R + 4}" fill="none" stroke="#FACC15" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>${fruitSVG(it.f.id, Math.round(R * 1.25))}</div>`;
  }
  function pop(it, helped) {
    it.picked = true; it.el.classList.add('picked'); burst(it.x, it.y); sfx.pop();
    if (!helped) { got.set(it.k, got.get(it.k) + 1); total++; $('#hL').textContent = String(total); }
    tags.set(it.k, { msg: helped ? '같이 톡!' : '톡! 성공', st: 'done' });
    items.forEach(q => { if (q.k === it.k && !q.picked) q.el.classList.add('rest'); });
  }
  function light() { hintOn = true; sfx.hint(); items.forEach(it => { if (it.isTarget && !it.picked) it.el.classList.add('hint'); }); }

  function king() {
    phase = 'king'; items = []; hold = 0; tags.mode({ at: 'chest', off: 1.75 });
    const KX = 640, KY = 214;
    const knobs = team.map((k, i) => ({ k, on: 0, r: 46, ...crew.spot(k, k.cx < 560 ? 0.45 : k.cx > 720 ? -0.45 : 0.5, 0.75, { r: 46, top: 330 }) }));
    items = knobs;
    ui.innerHTML = `${hud()}
      <svg class="king-lines" viewBox="0 0 1280 720">${knobs.map((q, i) => `<path id="kl${i}" d="M${KX} ${KY + 40}Q${(KX + q.x) / 2} ${Math.max(KY, q.y) + 40} ${q.x} ${q.y}" stroke="${PCOL[q.k.c]}"/>`).join('')}</svg>
      <div class="king-fruit" id="king" style="left:${KX}px;top:${KY}px">${fruitSVG('melon', 230)}<svg class="king-crown" viewBox="0 0 100 64" aria-hidden="true"><path d="M8 58L2 16L28 34L50 4L72 34L98 16L92 58Z" fill="#FACC15" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><circle cx="50" cy="42" r="6" fill="#FB7185"/><circle cx="26" cy="46" r="4.5" fill="#38BDF8"/><circle cx="74" cy="46" r="4.5" fill="#38BDF8"/></svg></div>
      ${knobs.map((q, i) => `<div class="king-knob" id="kn${i}" style="--pc:${PCOL[q.k.c]};left:${q.x}px;top:${q.y}px">손!</div>`).join('')}
      <div class="king-bar"><i id="kBar"></i></div>
      <div class="kid-cue" id="fCue">왕과일이다! 다 같이 내 색 손잡이를 잡아요!</div>`;
    speak('왕과일이다! 다 같이 손잡이를 잡아요!', { priority: true });
  }
  setup();
  return {
    get done() { return done; },
    hint() { if (phase === 'king') { sfx.hint(); speak('모두 내 색 손잡이에 손을 대요!', { priority: true }); } else { light(); speak(`반짝이는 ${eul(target.name)} 터뜨려 보세요!`, { priority: true }); } },
    skip() { if (phase === 'king') { done = true; return; } round++; setup(); },
    update(dt) {
      if (done) return;
      t += dt;
      if (nextT > 0) { nextT -= dt; if (nextT <= 0) { if (phase === 'pop') done = true; else { round++; setup(); } } return; }
      const hs = vision.hands();
      if (phase === 'king') {
        const act = items.filter(q => !q.k.away);
        for (const q of items) {
          const hit = hs.some(h => h.k === q.k && Math.hypot(h.x - q.x, h.y - q.y) < q.r + 40);
          q.on = hit ? 0.45 : Math.max(0, q.on - dt);
          $('#kn' + items.indexOf(q)).classList.toggle('on', q.on > 0); $('#kl' + items.indexOf(q)).classList.toggle('on', q.on > 0);
          tags.set(q.k, { msg: q.on > 0 ? '잡았어요!' : '손잡이를 잡아요', st: q.on > 0 ? 'done' : '' });
        }
        const allOn = act.length && act.every(q => q.on > 0);
        hold = allOn ? hold + dt : t > KING_MAX ? hold + dt : Math.max(0, hold - dt * 0.6);
        $('#kBar').style.width = `${Math.min(1, hold / KING_S) * 100}%`; $('#king').style.setProperty('--k', Math.min(1, hold / KING_S));
        if (hold >= KING_S) {
          phase = 'pop'; nextT = 1.9; $('#king').classList.add('popped'); sfx.star(); $('#fCue').textContent = '펑! 다 같이 해냈어요!';
          [[640, 214], [480, 260], [800, 260], ...items.map(q => [q.x, q.y])].forEach(p => burst(...p));
          speak('펑! 다 같이 해냈어요!', { priority: true });
        }
        return;
      }
      if (t > 6 && !hintOn) light();
      for (const it of items) {
        if (it.picked || it.el.classList.contains('rest')) continue;
        const reach = Math.min(it.r + 34, crew.half(it.k) * 0.6), hit = hs.some(h => h.k === it.k && Math.hypot(h.x - it.x, h.y - it.y) < reach);
        if (hit) {
          it.hover += dt;
          if (it.hover >= HOLD) {
            it.hover = 0;
            if (it.isTarget) { pop(it); speak('톡!', { priority: true }); }
            else { it.hover = -0.8; sfx.soft(); tags.set(it.k, { msg: `${it.f.name}네! 다른 쪽!`, st: '' }); }
          }
        } else it.hover = it.hover < 0 ? Math.min(0, it.hover + dt) : Math.max(0, it.hover - dt * 2);
        const C = 2 * Math.PI * (it.r + 4); it.ring.setAttribute('stroke-dashoffset', String(C * (1 - Math.max(0, Math.min(1, it.hover / HOLD)))));
      }
      const left = items.filter(it => it.isTarget && !it.picked && !it.k.away);
      if (left.length && pace.step(dt, items.some(it => it.isTarget && it.picked))) left.forEach(it => pop(it, true));
      if (!items.some(it => it.isTarget && !it.picked && !it.k.away) && crew.active().length) { nextT = 1.0; $('#fCue').textContent = '모두 찾았어요!'; sfx.star(); speak('모두 찾았어요!'); }
    },
    result() { return { summary: `함께 과일 ${total}개를 톡톡 터뜨렸어요!`, per: team.map(k => ({ k, text: `과일 ${got.get(k)}개 톡톡` })) }; }
  };
}

const POSES = {
  giraffe: { id: 'giraffe', name: '만세', say: '두 손을 머리 위로 번쩍 올려요!', cue: '두 팔을 위로 쭉!', col: '#F59E0B' },
  eagle: { id: 'eagle', name: '양팔 펴기', say: '양팔을 어깨 높이로 활짝 펴요!', cue: '양옆으로 쭉!', col: '#0EA5E9' },
  waist: { id: 'waist', name: '허리에 손', say: '두 손을 허리에 척 올려요!', cue: '멋지게 척!', col: '#0EA5E9' },
  heart: { id: 'heart', name: '머리 위 하트', say: '머리 위에서 두 손을 모아 하트를 만들어요!', cue: '손끝을 모아요!', col: '#EC4899' },
  frog: { id: 'frog', name: '몸 웅크리기', say: '무릎을 굽혀 몸을 작게 웅크려요!', cue: '몸을 작게 쏙!', col: '#10B981' },
  tree: { id: 'tree', name: '한 손 들기', say: '한 손만 머리 위로 번쩍 들어요!', cue: '다른 손은 아래로!', col: '#16A34A' }
};
function createAnimals({ mode, crew, tags, vision, ui, burst }) {
  const team = crew.team, many = team.length > 1, group = mode === 'group';

  const LIST = [POSES.giraffe, team.length >= 3 ? POSES.waist : POSES.eagle, POSES.heart, POSES.frog, POSES.tree];
  const NEED = group ? 2.5 : many ? 1.1 : 0.9, pace = createPace(4);
  const st = new Map(team.map(k => [k, { h: 0, ok: false, help: false, n: 0, wave: 0 }]));
  let idx = 0, hold = 0, cleared = 0, celebT = 0, done = false, cheerSaid = false;
  tags.mode({ minY: many ? 246 : 110 });

  function render() {
    const a = LIST[idx];
    ui.innerHTML = `
      ${hudHtml(cleared, `${idx + 1} / ${LIST.length}`, many ? `${team.length}명이 함께` : '동작 따라 하기')}
      ${many ? `<div class="pose-top" style="--ac:${a.col}">${poseSVG(a.id)}<div><div class="an-name">${a.name}</div><div class="an-cue">${a.cue}</div></div></div>`
        : `<div class="animal-panel" style="--ac:${a.col}">${poseSVG(a.id)}<div class="an-name">${a.name}</div><div class="an-cue">${a.cue}</div><div class="an-bar"><i id="anBar"></i></div></div>`}
      <div class="kid-cue" id="anMsg">${a.say}</div>`;
  }
  function announce() {
    if (idx >= LIST.length) { done = true; return; }
    hold = 0; celebT = 0; pace.reset(); cheerSaid = false;
    for (const s of st.values()) Object.assign(s, { h: 0, ok: false, help: false, wave: 0 });
    if (many) for (const k of team) tags.set(k, { p: 0, msg: '', st: '' });
    render(); speak(LIST[idx].say, { priority: true });
  }
  function clear() {
    cleared++; celebT = many ? 1.7 : 1.3; sfx.star(); ui.querySelector('#anMsg').textContent = many ? '모두 해냈어요!' : '잘했어요!';
    if (many) crew.active().forEach(k => burst(k.cx, Math.max(200, k.sy - k.size))); else burst(W / 2, 320);
    speak(many ? '모두 해냈어요!' : '잘했어요!', { priority: true });
  }
  announce();
  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(LIST[idx].say, { priority: true }); },
    skip() { idx++; announce(); },
    update(dt) {
      if (done) return;
      if (celebT > 0) { celebT -= dt; if (celebT <= 0) { idx++; announce(); } return; }
      if (group) {
        hold += dt; ui.querySelector('#anBar').style.width = `${Math.min(100, hold / NEED * 100)}%`;
        if (hold >= NEED) clear();
        return;
      }
      const act = crew.active(); if (!act.length) return;

      let cheer = false;
      for (const k of act) { const s = st.get(k); if (!s.ok) continue; const w = k.L && Math.min(k.L[15].y, k.L[16].y) < k.sy && k.energy > 0.9; s.wave = w ? 0.6 : Math.max(0, s.wave - dt); if (s.wave > 0) cheer = true; }
      const late = pace.step(dt, act.some(k => st.get(k).ok));
      for (const k of act) {
        const s = st.get(k); if (s.ok) { if (many) tags.set(k, { p: 1, msg: s.wave > 0 ? '응원 중!' : '성공 ✓', st: 'done' }); continue; }
        const ok = vision.poseOf(k, LIST[idx].id);
        s.h = Math.max(0, s.h + (ok ? dt : -dt * 0.6)); if (!ok && cheer) s.h += dt * 0.95;
        if (late) { s.help = true; s.h += dt * 1.8; }
        if (s.h >= NEED) { s.ok = true; if (!s.help) s.n++; sfx.pop(); if (many) burst(k.cx, Math.max(200, k.sy - k.size * 1.4)); }
        if (many) tags.set(k, { p: s.h / NEED, msg: cheer && !ok ? '친구가 응원해요!' : '', st: ok ? 'go' : '' });
        else ui.querySelector('#anBar').style.width = `${Math.min(100, s.h / NEED * 100)}%`;
      }
      if (act.every(k => st.get(k).ok)) clear();
      else if (many && !cheerSaid && act.some(k => st.get(k).ok)) { cheerSaid = true; ui.querySelector('#anMsg').textContent = '다 한 친구는 손을 흔들어 응원해요!'; speak('손을 흔들어 응원해요!'); }
    },
    result() {
      return { summary: many ? `다 함께 동작 ${cleared}개를 해냈어요!` : `동작 ${cleared}개를 따라 했어요!`,
        per: team.map(k => ({ k, text: `동작 ${cleared}개 참여 · 스스로 성공 ${st.get(k).n}개` })) };
    }
  };
}

function createMugung({ age, mode, crew, tags, ui, burst }) {
  const TXT = [...'무궁화꽃이피었습니다'], GAP = new Set([2, 4]), LIMIT = 80;
  const MOVE = 0.55, FREEZE = age === 3 ? 1.05 : 0.8, LOOK = age === 3 ? 2.4 : 2.9, GRACE = age === 3 ? 1.2 : 0.95;

  const G = { c: 0, name: '우리 반', group: true, get energy() { const a = crew.list(true); return a.length ? a.reduce((s, k) => s + k.energy, 0) / a.length : 0; }, away: false };
  const units = mode === 'group' ? [G] : crew.team;
  const st = new Map(units.map(k => [k, { x: 0, ice: 0, moved: 0, slip: false, in: false, hop: Math.random() * 6 }]));
  let phase = 'chant', pt = 0, dur = 4, el = 0, done = false, endT = 0, turns = 0;
  tags.mode({ minY: 262 });
  const $ = q => ui.querySelector(q);
  ui.innerHTML = `
    ${hudHtml(0, '출발!', units.length > 1 ? `${units.length}명이 함께` : '무궁화 꽃')}
    <div class="mg-field" id="mgField">
      <div class="mg-path"></div>${units.map((k, i) => `<div class="mg-run" id="mr${i}" style="--pc:${PCOL[k.c]}"><img src="./img/mg_run${k.c}.webp" alt=""></div>`).join('')}
      <div class="mg-tree"></div>
      <div class="mg-tiger" id="mgTiger"><img class="back" src="./img/mg_back.webp" alt=""><img class="front" src="./img/mg_front.webp" alt=""></div>
    </div>
    <div class="mg-frost" id="mgFrost"></div>
    <div class="mg-say" id="mgSay"></div>`;

  function chant() {
    phase = 'chant'; pt = 0; dur = (age === 3 ? 4.4 : 3.6) + Math.random() * 1.6; turns++;
    $('#mgTiger').classList.remove('look'); $('#mgFrost').classList.remove('on');
    $('#mgSay').className = 'mg-say'; $('#mgSay').innerHTML = TXT.map((c, i) => `<i>${c}</i>${GAP.has(i) ? '<s></s>' : ''}`).join('');
    for (const k of units) if (!st.get(k).in) tags.set(k, { msg: '걸어요!', st: 'go' });
    speak('무궁화 꽃이 피었습니다', { priority: true, rate: Math.max(0.6, Math.min(1.3, 2.7 / dur)) });
  }
  function look() {
    phase = 'look'; pt = 0; sfx.stop();
    $('#mgTiger').classList.add('look'); $('#mgFrost').classList.add('on'); $('#mgSay').className = 'mg-say ice'; $('#mgSay').textContent = '얼음! 그대로 멈춰요';
    for (const k of units) { const s = st.get(k); s.moved = 0; s.slip = false; if (!s.in) tags.set(k, { msg: '얼음!', st: 'ice' }); }
    speak('얼음!', { priority: true });
  }
  function arrive(k, quiet) {
    const s = st.get(k); s.x = 1; s.in = true; tags.set(k, { msg: '도착!', st: 'done' });
    if (!quiet) { sfx.star(); burst(960, 160); speak(`${k.name || '친구'} 도착!`); }
  }
  chant();
  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(phase === 'look' ? '얼음! 움직이지 말고 그대로!' : '제자리에서 걸으며 팔을 흔들어요!', { priority: true }); },
    skip() { for (const k of units) st.get(k).x = Math.min(1, st.get(k).x + 0.25); if (phase === 'look') pt = 99; },
    update(dt) {
      if (done) return;
      el += dt; pt += dt;
      if (phase === 'end') { endT -= dt; if (endT <= 0) done = true; }
      else if (phase === 'chant') {
        const n = Math.min(TXT.length, Math.ceil(pt / dur * TXT.length)); [...$('#mgSay').querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < n));
        for (const k of units) { const s = st.get(k), e = k.energy; if (!s.in && !k.away && e > MOVE) { s.x += dt * 0.052 * Math.min(1.35, 0.6 + e * 0.3); s.hop += dt * 9; if (s.x >= 0.985) arrive(k); } }
        if (pt >= dur) look();
      } else {
        const judging = pt > GRACE && pt < LOOK;
        for (const k of units) {
          const s = st.get(k); if (s.in || k.away) continue;
          s.moved = judging && k.energy > FREEZE ? s.moved + dt : Math.max(0, s.moved - dt);
          if (!s.slip && s.moved > 0.28) { s.slip = true; s.x = Math.max(0, s.x - 0.07); sfx.soft(); tags.set(k, { msg: '앗, 두 걸음 뒤로!', st: '' }); }
        }
        if (pt >= LOOK + 0.5) {
          let ok = 0; for (const k of units) { const s = st.get(k); if (!s.in && !s.slip && !k.away) { s.ice++; ok++; } }
          $('#hL').textContent = String(Math.max(0, ...units.map(k => st.get(k).ice))); if (ok) sfx.pop();
          chant();
        }
      }
      const act = units.filter(k => !k.away);
      if (phase !== 'end' && act.length && (act.every(k => st.get(k).in) || el > LIMIT)) {
        for (const k of units) if (!st.get(k).in) arrive(k, true);
        phase = 'end'; endT = 2.8; $('#mgTiger').classList.add('look'); $('#mgFrost').classList.remove('on'); $('#mgSay').className = 'mg-say'; $('#mgSay').textContent = units.length > 1 ? '모두 도착했어요!' : '도착했어요!';
        sfx.star(); [400, 640, 880].forEach(x => burst(x, 260)); speak(units.length > 1 ? '모두 도착했어요! 정말 잘했어요!' : '도착했어요! 정말 잘했어요!', { priority: true });
      }
      $('#hM').textContent = phase === 'end' ? '도착!' : phase === 'look' ? '얼음!' : '걸어요!';
      units.forEach((k, i) => {
        const s = st.get(k), e = $('#mr' + i); s.vx = (s.vx ?? 0) + (s.x - (s.vx ?? 0)) * Math.min(1, dt * 5);
        const hop = phase === 'chant' && !s.in ? Math.abs(Math.sin(s.hop)) * 9 : 0;
        e.style.transform = `translate(${38 + s.vx * 720 - (units.length - 1 - i) * 34}px,${8 + i * (units.length > 1 ? 15 : 0) + (units.length > 1 ? 0 : 14) - hop}px) rotate(${phase === 'chant' && !s.in ? Math.sin(s.hop) * 5 : 0}deg)`;
        e.classList.toggle('ice', phase === 'look' && !s.in && !s.slip);
      });
    },
    result() {
      const best = units.map(k => st.get(k).ice);
      return { summary: units.length > 1 ? '모두 함께 호랑이 술래에게 도착했어요!' : `얼음 성공 ${best[0] ?? 0}번! 끝까지 도착했어요!`, per: units.filter(k => !k.group).map(k => ({ k, text: `얼음 ${st.get(k).ice}번 성공 · 도착` })) };
    }
  };
}

const oxFig = (id, col) => `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="${id === 'O' ? 'M44 78C4 52 26 6 60 12C94 6 116 52 76 78' : 'M40 74L78 104M80 74L42 104'}" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/><rect x="44" y="70" width="32" height="42" rx="15" fill="${col}" opacity="${id === 'X' ? 0.45 : 1}"/>${id === 'X' ? `<path d="M40 74L78 104M80 74L42 104" stroke="${col}" stroke-width="12" stroke-linecap="round"/>` : ''}<circle cx="60" cy="48" r="19" fill="${col}"/><circle cx="53" cy="46" r="3" fill="#1E293B"/><circle cx="67" cy="46" r="3" fill="#1E293B"/><path d="M54 54Q60 60 66 54" stroke="#1E293B" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`;
function createSafety({ mode, crew, tags, vision, ui, burst }) {
  const QS = [
    { q: '밖에 나갔다 돌아오면 비누로 손을 깨끗이 씻어야 해요.', ans: 'O', exp: '맞아요! 손 씻기로 세균을 물리쳐요!' },
    { q: '횡단보도에서 빨간불일 때 뛰어서 건너가도 될까요?', ans: 'X', exp: '위험해요! 초록불에 손을 들고 건너요!' },
    { q: '밥을 먹은 뒤에는 이를 깨끗하게 닦아요.', ans: 'O', exp: '정답! 치카치카 건강한 치아를 지켜요!' },
    { q: '뜨거운 냄비나 프라이팬을 손으로 만져도 괜찮을까요?', ans: 'X', exp: '앗 뜨거워요! 뜨거운 물건은 가까이 가지 않아요!' },
    { q: '친구가 장난감을 빌려달라고 하면 차례대로 나눠 써요.', ans: 'O', exp: '참 잘했어요! 함께 나누면 더 즐거워요!' }
  ];
  const HOLD = 0.9, THINK = 14;
  const cls = { c: 0, name: '우리 반', group: true, away: false, pose(id) { const a = crew.list(true); return a.length > 0 && a.filter(k => vision.poseOf(k, id)).length >= Math.ceil(a.length / 2); } };
  const units = mode === 'group' ? [cls] : crew.team, many = units.length > 1;
  const st = new Map(units.map(k => [k, { pick: null, cur: null, h: 0, n: 0, asked: 0 }]));
  let idx = 0, phase = 'ask', t = 0, done = false, grace = 0, correct = 0;
  tags.mode({ minY: 330 });
  const $ = q => ui.querySelector(q);
  function ask() {
    if (idx >= QS.length) { done = true; return; }
    phase = 'ask'; t = 0; grace = 0;
    for (const k of units) { Object.assign(st.get(k), { pick: null, cur: null, h: 0 }); tags.set(k, { p: 0, msg: '생각 중…', st: '' }); }
    ui.innerHTML = `
      ${hudHtml(correct, `${idx + 1} / ${QS.length}`, '안전 퀴즈')}
      <div class="kid-prompt ox-q" style="--cc:#0EA5E9;--ktc:#0369A1">${QS[idx].q}</div>
      <div class="ox-card o" id="oxO">${oxFig('O', '#10B981')}<div><b>맞아요</b><span>머리 위 동그라미</span></div></div>
      <div class="ox-card x" id="oxX">${oxFig('X', '#F43F5E')}<div><b>아니에요</b><span>가슴 앞 엑스</span></div></div>
      <div class="kid-cue" id="oxCue">그 자리에서 팔로 O 나 X 를 만들어요!</div>`;
    speak(QS[idx].q + ' 맞으면 머리 위로 동그라미, 아니면 가슴 앞에서 엑스!', { priority: true });
  }
  function reveal() {
    const Q = QS[idx]; phase = 'show'; t = 0;
    $('#oxO').classList.add(Q.ans === 'O' ? 'right' : 'dim'); $('#oxX').classList.add(Q.ans === 'X' ? 'right' : 'dim');
    let any = 0;
    for (const k of units) {
      const s = st.get(k), ok = s.pick === Q.ans; if (s.pick) s.asked++;
      if (ok) { s.n++; any++; if (k.L) burst(k.cx, Math.max(220, k.sy - k.size)); }
      tags.set(k, { p: null, msg: !s.pick ? '함께 알아봐요' : ok ? `${s.pick} · 딩동댕!` : `${s.pick} · 이제 알았어요!`, st: ok ? 'done' : '' });
    }
    if (any) { correct++; sfx.star(); if (mode === 'group') burst(640, 360); } else sfx.hint();
    $('#hL').textContent = String(correct); $('#oxCue').textContent = Q.exp; speak(`정답은 ${Q.ans === 'O' ? '동그라미' : '엑스'}! ${Q.exp}`, { priority: true });
  }
  ask();
  return {
    get done() { return done; },
    hint() { if (phase !== 'ask') return; sfx.hint(); $(QS[idx].ans === 'O' ? '#oxO' : '#oxX').classList.add('hint'); speak(`힌트! 정답은 ${QS[idx].ans === 'O' ? '동그라미' : '엑스'}예요!`, { priority: true }); },
    skip() { idx++; ask(); },
    update(dt) {
      if (done) return;
      t += dt;
      if (phase === 'show') { if (t > 4.2) { idx++; ask(); } return; }
      if (t < 1.2) return;
      for (const k of units) {
        const s = st.get(k); if (s.pick || k.away) continue;
        const has = id => k.group ? k.pose(id) : vision.poseOf(k, id), c = has('O') ? 'O' : has('X') ? 'X' : null;
        if (c && c === s.cur) s.h += dt; else if (c) { s.cur = c; s.h = 0; } else s.h = Math.max(0, s.h - dt);
        if (s.h >= HOLD) { s.pick = s.cur; sfx.pop(); tags.set(k, { p: 1, msg: '골랐어요!', st: 'done' }); }
        else tags.set(k, { p: s.h / HOLD, msg: c ? '그대로!' : '생각 중…', st: c ? 'go' : '' });
      }
      const act = units.filter(k => !k.away), got = act.filter(k => st.get(k).pick);
      if (!act.length) return;
      if (got.length) grace += dt;
      if (many && got.length && got.length < act.length) $('#oxCue').textContent = '친구가 고를 때까지 조금만 기다려요!';
      if ((got.length === act.length && t > 2) || grace > 8 || t > THINK) reveal();
    },
    result() { return { summary: many ? '안전 약속을 함께 배웠어요!' : `안전 약속 ${correct}문제를 맞혔어요!`, per: units.filter(k => !k.group).map(k => ({ k, text: `${st.get(k).n}문제 맞힘 · ${st.get(k).asked}문제 대답` })) }; }
  };
}

export function createKidsGame(id, ctx) {
  if (id === 'fruits') return ctx.mode === 'multi' ? createFruitsTogether(ctx) : createFruits(ctx);
  if (id === 'animals') return createAnimals(ctx);
  if (id === 'mugung') return createMugung(ctx);
  return createSafety(ctx);
}
