
import { W, H, PCOL } from './vision.js?v=0102b';
import { createPace } from './crew.js?v=0102b';
import { speak, sfx } from './voice.js';

export const KIDS_GAMES = [
  { id: 'fruits',  name: '과일 톡톡',       nuri: '자연탐구 · 분류',   color: '#FF7A2F', tc: '#C2410C' },
  { id: 'animals', name: '동작 따라 하기',  nuri: '신체운동 · 표현',   color: '#F59E0B', tc: '#B45309' },
  { id: 'mugung',  name: '무궁화 꽃이 피었습니다', nuri: '신체운동 · 규칙',   color: '#EC4899', tc: '#BE185D' },
  { id: 'safety',  name: 'O/X 안전 퀴즈',   nuri: '생활습관 · 안전',   color: '#38BDF8', tc: '#0369A1' }
];

const UI = './img/ui/';
const fruitImg = (id, sz) => `<img class="fr-i" src="${UI}f_${id}.webp" style="width:${sz}px;height:${sz}px" alt="" draggable="false">`;
const friendImg = id => `<img class="friend" src="${UI}p_${id}.webp" alt="" draggable="false">`;

function hudHtml(id, got, mid) {
  const m = /^(\d+) \/ (\d+)$/.exec(mid), icon = id === 'fruits' ? 'basket' : id === 'safety' ? 'medal' : 'star';
  const step = m ? `<div class="g-dots" id="hM">${Array.from({ length: +m[2] }, (_, i) => `<i class="${i < m[1] - 1 ? 'ok' : i === m[1] - 1 ? 'now' : ''}"></i>`).join('')}</div>` : `<div class="g-state" id="hM">${mid}</div>`;
  return `<img class="g-title t-${id}" src="${UI}t_${id}.webp" alt="" draggable="false"><div class="g-score"><img src="${UI}${icon}.webp" alt=""><b id="hL">${got}</b>${step}</div>`;
}

const signHtml = (html, cls = '') => `<div class="sign ${cls}">${html}</div>`;

const FRUITS = [
  { id: 'apple',  name: '빨간 사과',   col: '#EF4444' },
  { id: 'banana', name: '노란 바나나', col: '#D97706' },
  { id: 'grape',  name: '보라 포도',   col: '#7C3AED' },
  { id: 'melon',  name: '시원한 수박', col: '#059669' }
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

function createFruits({ age, crew, tags, vision, ui, burst, word }) {
  const POOL = FRUITS;
  const count = age === 3 ? 3 : age === 4 ? 4 : 5, maxRounds = 6, R = age === 3 ? 86 : 78, HIT = age === 3 ? 114 : 106, CIRC = 2 * Math.PI * (R + 4);
  let round = 0, stars = 0, target = null, items = [], hintOn = false, idleT = 0, nextT = 0, done = false;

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
      y: (Boolean(i % 2) === highFirst ? 440 : 262) + (Math.random() - 0.5) * 28,
      picked: false, hover: 0
    }));
    hintOn = false; idleT = 0;
    ui.innerHTML = `
      ${hudHtml('fruits', stars, `${round + 1} / ${maxRounds}`)}
      ${signHtml(`${fruitImg(target.id, 84)}<span><b style="color:${target.col}">${eul(target.name)}</b> 톡!</span>`)}
      ${items.map((it, i) => `
        <div class="fruit-bubble" id="fb${i}" style="left:${it.x}px;top:${it.y}px;width:${R * 2}px;height:${R * 2}px">
          <svg class="fb-ring" viewBox="0 0 ${(R + 8) * 2} ${(R + 8) * 2}"><circle id="fbr${i}" cx="${R + 8}" cy="${R + 8}" r="${R + 4}" fill="none" stroke="#FACC15" stroke-width="8" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
          ${fruitImg(it.f.id, Math.round(R * 1.3))}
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
    skip() { nextT = 0; round++; setupRound(); },
    update(dt) {
      if (done) return;
      if (nextT > 0) { nextT -= dt; if (nextT <= 0) { round++; setupRound(); } return; }
      idleT += dt;
      if (idleT > 5 && !hintOn) {
        hintOn = true; sfx.hint();
        items.forEach((it, i) => { if (it.isTarget && !it.picked) ui.querySelector('#fb' + i)?.classList.add('hint'); });
      }
      const hs = vision.hands();
      items.forEach((it, i) => {
        if (it.picked) return;
        const hit = hs.some(h => Math.hypot(h.x - it.x, h.y - it.y) < HIT);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.42) {
            it.hover = 0;
            if (it.isTarget) {
              it.picked = true; stars++; sfx.pop(); burst(it.x, it.y); word('found', it.x, it.y, 300);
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
      if (!items.some(it => it.isTarget && !it.picked)) nextT = 0.9;
    },
    result() { return { summary: `과일 버블 ${stars}개를 톡톡 터뜨렸어요!` }; }
  };
}

function createFruitsTogether({ age, crew, tags, vision, ui, burst, word }) {
  const POOL = age === 3 ? FRUITS.slice(0, 3) : FRUITS, ROUNDS = 5, HOLD = 0.42, KING_S = 1.3, KING_MAX = 14;
  const team = crew.team, pace = createPace(7);
  const got = new Map(team.map(k => [k, 0]));
  let round = 0, target = null, items = [], phase = 'pick', nextT = 0, t = 0, hintOn = false, hold = 0, done = false, total = 0;
  tags.mode({ at: 'chest' });
  const $ = q => ui.querySelector(q);
  const hud = () => hudHtml('fruits', total, phase === 'king' ? '왕과일!' : `${round + 1} / ${ROUNDS}`);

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
      ${signHtml(`${fruitImg(target.id, 84)}<span><b style="color:${target.col}">${eul(target.name)}</b> 내 앞에서 톡!</span>`)}
      ${items.map((it, i) => bubble(it, i)).join('')}
      <div class="kid-cue" id="fCue">자기 색 방울만 터뜨려요!</div>`;
    items.forEach((it, i) => { it.el = $('#fb' + i); it.ring = $('#fbr' + i); });
    speak(`${eul(target.name)} 내 앞에서 찾아 톡 터뜨려요!`, { priority: true });
  }
  function bubble(it, i) {
    const R = it.r, C = 2 * Math.PI * (R + 4);
    return `<div class="fruit-bubble mine" id="fb${i}" style="--pc:${PCOL[it.k.c]};left:${it.x}px;top:${it.y}px;width:${R * 2}px;height:${R * 2}px">
      <svg class="fb-ring" viewBox="0 0 ${(R + 8) * 2} ${(R + 8) * 2}"><circle id="fbr${i}" cx="${R + 8}" cy="${R + 8}" r="${R + 4}" fill="none" stroke="#FACC15" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>${fruitImg(it.f.id, Math.round(R * 1.3))}</div>`;
  }
  function pop(it, helped) {
    it.picked = true; it.el.classList.add('picked'); burst(it.x, it.y); sfx.pop();
    if (!helped) { got.set(it.k, got.get(it.k) + 1); total++; $('#hL').textContent = String(total); }
    tags.set(it.k, { msg: helped ? '같이 톡!' : '톡! 성공', st: 'done' });
    items.forEach(q => { if (q.k === it.k && !q.picked) q.el.classList.add('rest'); });
  }
  function light() { hintOn = true; sfx.hint(); items.forEach(it => { if (it.isTarget && !it.picked) it.el.classList.add('hint'); }); }

  function king() {
    phase = 'king'; items = []; hold = 0; tags.mode({ at: 'fix', yOf: k => (items.find(q => q.k === k)?.y ?? 400) + 106 });
    const KX = 640, KY = 214;
    const knobs = team.map((k, i) => ({ k, on: 0, r: 46, ...crew.spot(k, k.cx < 560 ? 0.45 : k.cx > 720 ? -0.45 : 0.5, 0.75, { r: 46, top: 330 }) }));
    items = knobs;
    ui.innerHTML = `${hud()}
      <svg class="king-lines" viewBox="0 0 1280 720">${knobs.map((q, i) => `<path id="kl${i}" d="M${KX} ${KY + 40}Q${(KX + q.x) / 2} ${Math.max(KY, q.y) + 40} ${q.x} ${q.y}" stroke="${PCOL[q.k.c]}"/>`).join('')}</svg>
      <div class="king-fruit" id="king" style="left:${KX}px;top:${KY}px"><img src="${UI}king.webp" alt=""></div>
      ${knobs.map((q, i) => `<div class="king-knob" id="kn${i}" style="--pc:${PCOL[q.k.c]};left:${q.x}px;top:${q.y}px"><svg viewBox="0 0 48 48"><path d="M15 25V12a3 3 0 016 0v10V8a3 3 0 016 0v14V11a3 3 0 016 0v13-7a3 3 0 016 0v14c0 8-5 13-12 13-6 0-9-3-12-8l-6-9c-2-3 2-6 5-3z"/></svg></div>`).join('')}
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
          phase = 'pop'; nextT = 1.9; word('pop', 640, 230, 420); $('#king').classList.add('popped'); sfx.star(); $('#fCue').textContent = '펑! 다 같이 해냈어요!';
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
      if (!items.some(it => it.isTarget && !it.picked && !it.k.away) && crew.active().length) { nextT = 1.0; word('found', 640, 250, 440); $('#fCue').textContent = '모두 찾았어요!'; sfx.star(); speak('모두 찾았어요!'); }
    },
    result() { return { summary: `함께 과일 ${total}개를 톡톡 터뜨렸어요!` }; }
  };
}

const POSES = {
  giraffe: { id: 'giraffe', tc: '#C2410C', who: '기린', name: '만세', say: '두 손을 머리 위로 번쩍 올려요!', cue: '두 팔을 위로 쭉!', col: '#F59E0B' },
  eagle: { id: 'eagle', tc: '#8A3B12', who: '독수리', name: '양팔 펴기', say: '양팔을 어깨 높이로 활짝 펴요!', cue: '양옆으로 쭉!', col: '#0EA5E9' },
  waist: { id: 'waist', tc: '#8A3B12', who: '곰', name: '허리에 손', say: '두 손을 허리에 척 올려요!', cue: '멋지게 척!', col: '#0EA5E9' },
  heart: { id: 'heart', tc: '#C21A6B', who: '토끼', name: '머리 위 하트', say: '머리 위에서 두 손을 모아 하트를 만들어요!', cue: '손끝을 모아요!', col: '#EC4899' },
  frog: { id: 'frog', tc: '#117A3A', who: '개구리', name: '몸 웅크리기', say: '무릎을 굽혀 몸을 작게 웅크려요!', cue: '몸을 작게 쏙!', col: '#10B981' },
  tree: { id: 'tree', tc: '#8A3B12', who: '원숭이', name: '한 손 들기', say: '한 손만 머리 위로 번쩍 들어요!', cue: '다른 손은 아래로!', col: '#16A34A' }
};
function createAnimals({ mode, crew, tags, vision, ui, burst, word }) {
  const team = crew.team, many = team.length > 1, group = mode === 'group';

  const LIST = [POSES.giraffe, team.length >= 3 ? POSES.waist : POSES.eagle, POSES.heart, POSES.frog, POSES.tree];
  const NEED = group ? 2.5 : many ? 1.1 : 0.9, pace = createPace(4);
  const st = new Map(team.map(k => [k, { h: 0, ok: false, help: false, n: 0, wave: 0 }]));
  let idx = 0, hold = 0, cleared = 0, celebT = 0, done = false, cheerSaid = false;
  tags.mode({ at: 'chest' });

  function render() {
    const a = LIST[idx];
    ui.innerHTML = `
      ${hudHtml('animals', cleared, `${idx + 1} / ${LIST.length}`)}
      ${signHtml(`${many ? friendImg(a.id) : ''}<span><b style="color:${a.tc}">${a.who}처럼</b> ${a.name}</span>`, many ? 'tall' : '')}
      ${many ? '' : `<div class="buddy" style="--ac:${a.col}">${friendImg(a.id)}<div class="an-bar"><i id="anBar"></i></div></div>`}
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
    cleared++; celebT = many ? 1.7 : 1.3; word(many ? 'all' : 'good', 640, 300, 520); ui.querySelectorAll('.g-dots i')[idx]?.classList.replace('now', 'ok'); ui.querySelector('#hL').textContent = String(cleared); sfx.star(); ui.querySelector('#anMsg').textContent = many ? '모두 해냈어요!' : '잘했어요!';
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
      return { summary: many ? `다 함께 동작 ${cleared}개를 해냈어요!` : `동작 ${cleared}개를 따라 했어요!` };
    }
  };
}

function createMugung({ age, mode, crew, tags, ui, burst, word }) {
  const TXT = [...'무궁화꽃이피었습니다'], GAP = new Set([2, 4]), LIMIT = 80;
  const MOVE = 0.55, FREEZE = age === 3 ? 1.05 : 0.8, LOOK = age === 3 ? 2.4 : 2.9, GRACE = age === 3 ? 1.2 : 0.95;

  const G = { c: 0, group: true, get energy() { const a = crew.list(true); return a.length ? a.reduce((s, k) => s + k.energy, 0) / a.length : 0; }, away: false };
  const units = mode === 'group' ? [G] : crew.team;
  const st = new Map(units.map(k => [k, { x: 0, ice: 0, moved: 0, slip: false, in: false, hop: Math.random() * 6 }]));
  let phase = 'chant', pt = 0, dur = 4, el = 0, done = false, endT = 0, turns = 0;
  tags.mode({ at: 'chest' });
  const $ = q => ui.querySelector(q);
  ui.innerHTML = `
    <div class="mg-frost" id="mgFrost"></div>${hudHtml('mugung', 0, '출발!')}
    <div class="mg-field" id="mgField">
      <div class="mg-path"></div>${units.map((k, i) => `<div class="mg-run" id="mr${i}" style="--pc:${PCOL[k.c]}"><img src="./img/mg_run${k.c}.webp" alt=""></div>`).join('')}
      <div class="mg-tiger" id="mgTiger"><img class="back" src="./img/mg_back.webp" alt=""><img class="front" src="./img/mg_front.webp" alt=""></div>
    </div>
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
    word('ice', 640, 320, 420); speak('얼음!', { priority: true });
  }
  function arrive(k, quiet) {
    const s = st.get(k); s.x = 1; s.in = true; tags.set(k, { msg: '도착!', st: 'done' });
    if (!quiet) { sfx.star(); burst(900, 130); speak('도착!'); }
  }
  chant();
  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(phase === 'look' ? '얼음! 움직이지 말고 그대로!' : '제자리에서 걸으며 팔을 흔들어요!', { priority: true }); },
    skip() { if (phase === 'end') return; for (const k of units) { const s = st.get(k); s.x = Math.min(1, s.x + 0.25); if (!s.in && s.x >= 0.985) arrive(k); } if (phase === 'look') pt = 99; },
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
        phase = 'end'; endT = 2.8; word('arrive', 640, 320, 460); $('#mgTiger').classList.add('look'); $('#mgFrost').classList.remove('on'); $('#mgSay').className = 'mg-say'; $('#mgSay').textContent = units.length > 1 ? '모두 도착했어요!' : '도착했어요!';
        sfx.star(); [400, 640, 880].forEach(x => burst(x, 260)); speak(units.length > 1 ? '모두 도착했어요! 정말 잘했어요!' : '도착했어요! 정말 잘했어요!', { priority: true });
      }
      $('#hM').textContent = phase === 'end' ? '도착!' : phase === 'look' ? '얼음!' : '걸어요!';
      units.forEach((k, i) => {
        const s = st.get(k), e = $('#mr' + i); s.vx = (s.vx ?? 0) + (s.x - (s.vx ?? 0)) * Math.min(1, dt * 5);
        const hop = phase === 'chant' && !s.in ? Math.abs(Math.sin(s.hop)) * 9 : 0;
        e.style.transform = `translate(${52 + s.vx * 520 - (units.length - 1 - i) * 30}px,${46 + i * (units.length > 1 ? 11 : 0) + (units.length > 1 ? 0 : 12) - hop}px) rotate(${phase === 'chant' && !s.in ? Math.sin(s.hop) * 5 : 0}deg)`;
        e.classList.toggle('ice', phase === 'look' && !s.in && !s.slip);
      });
    },
    result() {
      const best = units.map(k => st.get(k).ice);
      return { summary: units.length > 1 ? '모두 함께 호랑이 술래에게 도착했어요!' : `얼음 성공 ${best[0] ?? 0}번! 끝까지 도착했어요!` };
    }
  };
}

function createSafety({ mode, crew, tags, vision, ui, burst, word }) {
  const QS = [
    { q: '밖에 나갔다 돌아오면 비누로 손을 깨끗이 씻어야 해요.', ans: 'O', exp: '맞아요! 손 씻기로 세균을 물리쳐요!' },
    { q: '횡단보도에서 빨간불일 때 뛰어서 건너가도 될까요?', ans: 'X', exp: '위험해요! 초록불에 손을 들고 건너요!' },
    { q: '밥을 먹은 뒤에는 이를 깨끗하게 닦아요.', ans: 'O', exp: '정답! 치카치카 건강한 치아를 지켜요!' },
    { q: '뜨거운 냄비나 프라이팬을 손으로 만져도 괜찮을까요?', ans: 'X', exp: '앗 뜨거워요! 뜨거운 물건은 가까이 가지 않아요!' },
    { q: '친구가 장난감을 빌려달라고 하면 차례대로 나눠 써요.', ans: 'O', exp: '참 잘했어요! 함께 나누면 더 즐거워요!' }
  ];
  const HOLD = 0.9, THINK = 14;
  const cls = { c: 0, group: true, away: false, pose(id) { const a = crew.list(true); return a.length > 0 && a.filter(k => vision.poseOf(k, id)).length >= Math.ceil(a.length / 2); } };
  const units = mode === 'group' ? [cls] : crew.team, many = units.length > 1;
  const st = new Map(units.map(k => [k, { pick: null, cur: null, h: 0, n: 0, asked: 0 }]));
  let idx = 0, phase = 'ask', t = 0, done = false, grace = 0, correct = 0;
  tags.mode({ at: 'chest', off: 1.3 });
  const $ = q => ui.querySelector(q);
  function ask() {
    if (idx >= QS.length) { done = true; return; }
    phase = 'ask'; t = 0; grace = 0;
    for (const k of units) { Object.assign(st.get(k), { pick: null, cur: null, h: 0 }); tags.set(k, { p: 0, msg: '생각 중…', st: '' }); }
    ui.innerHTML = `
      ${hudHtml('safety', correct, `${idx + 1} / ${QS.length}`)}
      ${signHtml(`<img class="q-pic" src="${UI}q${idx + 1}.webp" alt=""><span>${QS[idx].q}</span>`, 'quiz')}
      <div class="ox-card o" id="oxO"><img src="${UI}ox_O.webp" alt=""><div><b>맞아요</b><span>머리 위 동그라미</span></div></div>
      <div class="ox-card x" id="oxX"><img src="${UI}ox_X.webp" alt=""><div><b>아니에요</b><span>가슴 앞 엑스</span></div></div>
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
    if (any) { correct++; sfx.star(); word('ding', 640, 420, 420); if (mode === 'group') burst(640, 360); } else sfx.hint();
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
    result() { return { summary: many ? '안전 약속을 함께 배웠어요!' : `안전 약속 ${correct}문제를 맞혔어요!` }; }
  };
}

export function createKidsGame(id, ctx) {
  if (id === 'fruits') return ctx.mode === 'multi' ? createFruitsTogether(ctx) : createFruits(ctx);
  if (id === 'animals') return createAnimals(ctx);
  if (id === 'mugung') return createMugung(ctx);
  return createSafety(ctx);
}
