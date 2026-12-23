
import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function labelPill(g, text, x, y, bg = '#FFFFFF', col = '#1E293B', size = 28) {
  g.save(); g.font = `900 ${size}px "Noto Sans KR",sans-serif`;
  const tw = g.measureText(text).width + 48, th = size + 24;
  rr(g, x - tw / 2, y - th / 2, tw, th, 999);
  g.fillStyle = bg; g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + 1); g.restore();
}

export const KIDS_GAMES = [
  {
    id: 'fruits',
    name: '색깔·모양 과일 따기',
    nuri: '자연탐구 · 분류',
    icon: '🍎',
    color: '#EF4444',
    bgc: '#FEE2E2',
    tc: '#991B1B',
    desc: '선생님 목소리를 듣고 지정된 색깔 과일만 손으로 톡톡 따요!',
    meta: '동작: 양손 뻗기 · 6문제 · 틀려도 친절한 힌트'
  },
  {
    id: 'animals',
    name: '동물 친구 따라 하기',
    nuri: '신체운동 · 표현',
    icon: '🦒',
    color: '#F59E0B',
    bgc: '#FEF3C7',
    tc: '#92400E',
    desc: '기린처럼 만세! 독수리처럼 활짝! 귀여운 동물 자세를 온몸으로 따라 해요.',
    meta: '동작: 전신 스트레칭 · 5동물 · 단체 수업 최적'
  },
  {
    id: 'traffic',
    name: '신호등 멈춰라!',
    nuri: '신체운동 · 규칙/조절',
    icon: '🚦',
    color: '#10B981',
    bgc: '#D1FAE5',
    tc: '#065F46',
    desc: '초록불엔 신나게 제자리 달리기! 빨간불이 켜지면 그대로 얼음!',
    meta: '동작: 제자리 걷기 & 멈추기 · 45초 · 충동 조절'
  },
  {
    id: 'safety',
    name: '몸으로 O/X 안전 퀴즈',
    nuri: '생활습관 · 안전교육',
    icon: '⭕',
    color: '#0EA5E9',
    bgc: '#E0F2FE',
    tc: '#075985',
    desc: '생활 안전 이야기를 듣고 맞으면 왼쪽 O, 틀리면 오른쪽 X로 이동해요!',
    meta: '동작: 좌우 이동 · 5문제 · 어린이집 필수 안전교육'
  }
];

function createFruits({ age, mode, vision }) {
  const POOL = [
    { id: 'apple',  name: '빨간 사과',   emoji: '🍎', col: '#EF4444', bg: '#FEE2E2' },
    { id: 'banana', name: '노란 바나나', emoji: '🍌', col: '#EAB308', bg: '#FEF9C3' },
    { id: 'grape',  name: '보라 포도',   emoji: '🍇', col: '#8B5CF6', bg: '#EDE9FE' },
    { id: 'melon',  name: '초록 수박',   emoji: '🍉', col: '#10B981', bg: '#D1FAE5' }
  ];
  const count = age === 3 ? 3 : age === 4 ? 4 : 5;
  const maxRounds = 6;
  let round = 0, stars = 0, target = null, items = [], hintOn = false, idleT = 0, msg = '', msgT = 0, done = false;

  function setupRound() {
    if (round >= maxRounds) { done = true; return; }
    const avail = POOL.slice(0, age === 3 ? 3 : 4);
    target = avail[round % avail.length];
    items = [];
    const need = mode === 'pair' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const f = i < need ? target : avail[(round + 1 + i) % avail.length];
      items.push({
        f, isTarget: f.id === target.id,
        x: 180 + (i + 0.5) * ((W - 360) / count),
        y: 260 + (i % 2) * 180 + (Math.random() - 0.5) * 40,
        r: age === 3 ? 72 : 62, ph: Math.random() * 6, picked: false, hover: 0
      });
    }
    hintOn = false; idleT = 0;
    speak(`${target.name}를 손으로 따 주세요!`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() { hintOn = true; sfx.hint(); speak(`반짝이는 ${target.name}를 눌러 보세요!`, { priority: true }); },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      idleT += dt; msgT = Math.max(0, msgT - dt);
      if (idleT > 5 && !hintOn) { hintOn = true; sfx.hint(); }
      const hs = vision.hands();
      let remain = 0;
      for (const it of items) {
        if (it.picked) continue;
        if (it.isTarget) remain++;
        const hit = hs.some(h => Math.hypot(h.x - it.x, h.y - it.y) < it.r + 36);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.45) {
            it.hover = 0;
            if (it.isTarget) {
              it.picked = true; stars++; sfx.pop();
              msg = `우와! ${target.name}를 찾았어요!`; msgT = 1.4;
              speak('잘했어요!', { priority: true });
            } else {
              sfx.soft();
              msg = `이건 ${it.f.name}! ${target.name}를 찾아볼까요?`; msgT = 1.8;
              speak(`${target.name}를 찾아볼까요?`, { priority: true });
            }
          }
        } else it.hover = Math.max(0, it.hover - dt * 2);
      }
      if (remain === 0) { round++; setupRound(); }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      labelPill(g, `문제 ${Math.min(round + 1, maxRounds)}/${maxRounds} · ${target.emoji} ${target.name}를 따 주세요!`, W / 2, 62, '#FFFFFF', target.col, 32);
      for (const it of items) {
        if (it.picked) continue;
        const bob = Math.sin(t * 3 + it.ph) * 10;
        const y = it.y + bob;
        g.save();
        if (hintOn && it.isTarget) {
          g.beginPath(); g.arc(it.x, y, it.r + 16 + Math.sin(t * 10) * 6, 0, Math.PI * 2);
          g.strokeStyle = '#FACC15'; g.lineWidth = 8; g.stroke();
        }
        g.beginPath(); g.arc(it.x, y, it.r, 0, Math.PI * 2);
        g.fillStyle = it.f.bg; g.fill();
        g.strokeStyle = it.f.col; g.lineWidth = 6; g.stroke();
        if (it.hover > 0) {
          g.beginPath(); g.arc(it.x, y, it.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (it.hover / 0.45));
          g.strokeStyle = '#10B981'; g.lineWidth = 10; g.stroke();
        }
        g.font = `${Math.round(it.r * 1.15)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(it.f.emoji, it.x, y + 4);
        g.restore();
      }
      if (msgT > 0) labelPill(g, msg, W / 2, H - 70, '#FEF3C7', '#92400E', 26);
      else labelPill(g, vision.camOn ? '정답 과일에 손을 잠시 올려 주세요' : '시연 모드: 마우스를 정답 과일 위에 올려 보세요', W / 2, H - 56, 'rgba(255,255,255,.9)', '#475569', 20);
      vision.drawHands(g);
    },
    result() {
      return {
        stars: 3,
        summary: `색깔 과일 ${stars}개를 바구니에 담았어요!`,
        detail: `• 누리과정: 자연탐구 (색·모양 분류)\n• 완료 문제: ${maxRounds}문제 · 획득 별: ${stars}개`
      };
    }
  };
}

function createAnimals({ mode, vision }) {
  const LIST = [
    { id: 'giraffe', name: '키 큰 기린', emoji: '🦒', say: '기린처럼 두 손을 하늘 위로 쭉 뻗어 보세요!', cue: '양손 번쩍 만세!', col: '#F59E0B' },
    { id: 'eagle',   name: '멋진 독수리', emoji: '🦅', say: '독수리처럼 양팔을 옆으로 활짝 펴 볼까요?', cue: '양팔 옆으로 활짝!', col: '#0EA5E9' },
    { id: 'heart',   name: '사랑 하트', emoji: '💖', say: '머리 위에 커다란 하트를 만들어 주세요!', cue: '머리 위 큰 하트!', col: '#EC4899' },
    { id: 'frog',    name: '폴짝 개구리', emoji: '🐸', say: '개구리처럼 무릎을 굽혀 작게 웅크려 보세요!', cue: '무릎 굽혀 작아지기!', col: '#10B981' },
    { id: 'tree',    name: '흔들 나무', emoji: '🌳', say: '나무처럼 한 손만 하늘 위로 쭉 올려 볼까요?', cue: '한 손만 번쩍!', col: '#16A34A' }
  ];
  let idx = 0, hold = 0, cleared = 0, done = false, celebT = 0;
  const NEED = mode === 'group' ? 2.5 : 0.9;

  function announce() {
    if (idx >= LIST.length) { done = true; return; }
    hold = 0; celebT = 0;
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
      if (hold >= NEED) {
        cleared++; celebT = 1.3; sfx.star();
        speak(`우와! ${LIST[idx].name} 정말 똑같아요!`, { priority: true });
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const a = LIST[Math.min(idx, LIST.length - 1)];
      labelPill(g, `동물 ${Math.min(idx + 1, LIST.length)}/${LIST.length} · ${a.name} 따라 하기`, W / 2, 62, '#FFFFFF', a.col, 32);

      const cx = W / 2, cy = 340;
      g.save();
      rr(g, cx - 220, cy - 170, 440, 340, 36);
      g.fillStyle = 'rgba(255,255,255,.92)'; g.fill();
      g.strokeStyle = celebT > 0 ? '#10B981' : a.col; g.lineWidth = 8; g.stroke();
      g.font = '130px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(a.emoji, cx, cy - 30 + Math.sin(t * 4) * 6);
      g.font = '900 32px "Noto Sans KR",sans-serif'; g.fillStyle = '#1E293B';
      g.fillText(a.cue, cx, cy + 92);

      const p = Math.min(1, hold / NEED);
      rr(g, cx - 160, cy + 122, 320, 22, 11); g.fillStyle = '#E2E8F0'; g.fill();
      if (p > 0.02) { rr(g, cx - 160, cy + 122, 320 * p, 22, 11); g.fillStyle = '#10B981'; g.fill(); }
      g.restore();

      if (celebT > 0) labelPill(g, '🎉 우와~ 정말 똑같아요!', W / 2, H - 80, '#DCFCE7', '#065F46', 34);
      else labelPill(g, mode === 'group' ? '반 친구들 모두 함께 따라 해 보세요!' : (vision.camOn ? a.say : '시연 모드: 화면을 꾹 누르고 있으면 자세 성공!'), W / 2, H - 56, 'rgba(255,255,255,.92)', '#475569', 22);
    },
    result() {
      return {
        stars: 3,
        summary: `귀여운 동물 친구 ${cleared}마리를 모두 따라 했어요!`,
        detail: `• 누리과정: 신체운동·건강 (유연성·모방 표현)\n• 완료 동물: ${cleared} / ${LIST.length}`
      };
    }
  };
}

function createTraffic({ age, vision }) {
  const DUR = 40;
  let el = 0, state = 'green', stateT = 5.5, progress = 0, freezes = 0, frozenOk = false, done = false;
  speak('초록불이에요! 신나게 제자리에서 걸어 볼까요?', { priority: true });

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(state === 'red' ? '빨간불! 그대로 얼음!' : '초록불! 팔을 흔들며 걸어 보세요!', { priority: true }); },
    skip() { stateT = 0.05; },
    update(dt) {
      if (done) return;
      el += dt; stateT -= dt;
      const moving = vision.motionEnergy > (vision.camOn ? 65 : 90);
      if (state === 'green') {
        if (moving) progress = Math.min(100, progress + dt * 6.5);
        if (stateT <= 0) { state = 'yellow'; stateT = 1.8; speak('노란불! 곧 멈춰요~', { priority: true }); }
      } else if (state === 'yellow') {
        if (stateT <= 0) { state = 'red'; stateT = age === 3 ? 2.6 : 3.2; frozenOk = true; sfx.stop(); speak('빨간불! 얼음! 움직이지 마세요!', { priority: true }); }
      } else {
        if (moving && stateT < (age === 3 ? 1.8 : 2.3)) frozenOk = false;
        if (stateT <= 0) {
          if (frozenOk) { freezes++; sfx.pop(); speak('우와~ 아주 잘 멈췄어요! 다시 출발!', { priority: true }); }
          else { speak('괜찮아요! 다시 초록불 출발!', { priority: true }); }
          state = 'green'; stateT = 4.8 + Math.random() * 2;
        }
      }
      if (el >= DUR) { done = true; sfx.star(); }
    },
    draw(g, t) {
      vision.drawBackdrop(g);

      rr(g, W / 2 - 190, 26, 380, 118, 28); g.fillStyle = '#1E293B'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.stroke();
      const lights = [['red', '#EF4444', -110], ['yellow', '#FACC15', 0], ['green', '#22C55E', 110]];
      for (const [k, col, ox] of lights) {
        g.save();
        const on = state === k;
        if (on) { g.shadowColor = col; g.shadowBlur = 28; }
        g.beginPath(); g.arc(W / 2 + ox, 85, 38, 0, Math.PI * 2);
        g.fillStyle = on ? col : 'rgba(255,255,255,.15)'; g.fill();
        g.restore();
      }

      const txtMap = { green: ['🏃 달려요! 씩씩하게 걸어요!', '#10B981'], yellow: ['🟡 잠깐! 곧 멈춰요!', '#D97706'], red: ['🧊 얼음! 그대로 멈춰요!', '#DC2626'] };
      labelPill(g, txtMap[state][0], W / 2, 206, '#FFFFFF', txtMap[state][1], 36);

      const tx = 140, tw = W - 280, ty = 520;
      rr(g, tx, ty, tw, 36, 18); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
      rr(g, tx, ty, tw * (progress / 100), 36, 18);
      const rg = g.createLinearGradient(tx, 0, tx + tw, 0);
      rg.addColorStop(0, '#F472B6'); rg.addColorStop(0.5, '#FACC15'); rg.addColorStop(1, '#34D399');
      g.fillStyle = rg; g.fill();
      const px = tx + tw * (progress / 100);
      g.font = '72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('🐥', px, ty - 34 + (state === 'green' ? Math.abs(Math.sin(t * 10)) * -14 : 0));
      g.fillText('🏁', tx + tw + 30, ty - 28);

      labelPill(g, `남은 시간 ${Math.ceil(DUR - el)}초 · 얼음 성공 ${freezes}회`, W / 2, H - 64, '#FFFFFF', '#334155', 22);
    },
    result() {
      return {
        stars: 3,
        summary: `얼음 성공 ${freezes}번! 신호등 약속을 잘 지켰어요!`,
        detail: `• 누리과정: 신체운동·건강 (규칙 이해 · 자기조절)\n• 멈추기 성공: ${freezes}회 · 산책 거리: ${Math.round(progress)}%`
      };
    }
  };
}

function createSafety({ vision }) {
  const QS = [
    { q: '밖에 나갔다 돌아오면 비누로 손을 깨끗이 씻어야 해요.', ans: 'O', exp: '맞아요! 손 씻기로 세균을 물리쳐요!' },
    { q: '횡단보도에서 빨간불일 때 뛰어서 건너가도 될까요?', ans: 'X', exp: '위험해요! 초록불에 손을 들고 건너요!' },
    { q: '밥을 먹은 뒤에는 이를 깨끗하게 닦아요.', ans: 'O', exp: '정답! 치카치카 건강한 치아를 지켜요!' },
    { q: '뜨거운 냄비나 프라이팬을 손으로 만져도 괜찮을까요?', ans: 'X', exp: '앗 뜨거워요! 주방 뜨거운 물건은 가까이 가지 않아요!' },
    { q: '친구가 장난감을 빌려달라고 하면 차례대로 나눠 써요.', ans: 'O', exp: '참 잘했어요! 함께 나누면 더 즐거워요!' }
  ];
  let idx = 0, side = null, hold = 0, correct = 0, msg = '', waitT = 0, hintOn = false, done = false;
  function ask() {
    if (idx >= QS.length) { done = true; return; }
    side = null; hold = 0; msg = ''; waitT = 0; hintOn = false;
    speak(QS[idx].q + ' 맞으면 O, 틀리면 X로 움직여 주세요!', { priority: true });
  }
  ask();

  return {
    get done() { return done; },
    hint() { hintOn = true; sfx.hint(); speak(`힌트! 정답은 ${QS[idx].ans === 'O' ? '동그라미' : '엑스'} 쪽이에요!`, { priority: true }); },
    skip() { idx++; ask(); },
    update(dt) {
      if (done) return;
      if (waitT > 0) { waitT -= dt; if (waitT <= 0) { idx++; ask(); } return; }
      const bx = vision.bodyX();
      const cur = bx < W * 0.44 ? 'O' : bx > W * 0.56 ? 'X' : null;
      if (cur && cur === side) {
        hold += dt;
        if (hold >= 1.3) {
          if (cur === QS[idx].ans) {
            correct++; sfx.star(); msg = '🎉 ' + QS[idx].exp;
            speak(QS[idx].exp, { priority: true }); waitT = 2.6;
          } else {
            sfx.soft(); hold = 0; hintOn = true; msg = '다시 한 번 생각해 볼까요? 반대쪽은 어떨까요?';
            speak('다시 한 번 생각해 볼까요?', { priority: true });
          }
        }
      } else { side = cur; hold = 0; }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const q = QS[Math.min(idx, QS.length - 1)];

      for (const [k, x0, bg, bd, sym] of [['O', 40, 'rgba(16,185,129,.22)', '#10B981', '⭕'], ['X', W / 2 + 20, 'rgba(244,63,94,.22)', '#F43F5E', '❌']]) {
        const active = side === k;
        g.save();
        rr(g, x0, 170, W / 2 - 60, 440, 32);
        g.fillStyle = active ? bg.replace('.22', '.42') : bg; g.fill();
        g.strokeStyle = (hintOn && q.ans === k) ? '#FACC15' : bd;
        g.lineWidth = (active || (hintOn && q.ans === k)) ? 10 : 5; g.stroke();
        g.font = '140px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(sym, x0 + (W / 2 - 60) / 2, 360 + (active ? Math.sin(t * 8) * 6 : 0));
        g.font = '900 32px "Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF';
        g.fillText(k === 'O' ? '맞아요 (O)' : '아니에요 (X)', x0 + (W / 2 - 60) / 2, 485);
        if (active) {
          const p = Math.min(1, hold / 1.3);
          rr(g, x0 + 90, 530, W / 2 - 240, 22, 11); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill();
          rr(g, x0 + 90, 530, (W / 2 - 240) * p, 22, 11); g.fillStyle = '#FACC15'; g.fill();
        }
        g.restore();
      }
      labelPill(g, `Q${Math.min(idx + 1, QS.length)}. ${q.q}`, W / 2, 88, '#FFFFFF', '#1E293B', 26);
      if (msg) labelPill(g, msg, W / 2, H - 56, '#FEF3C7', '#92400E', 24);
      else labelPill(g, vision.camOn ? '정답 쪽으로 한 걸음 이동해 1초 기다려 주세요' : '시연 모드: 마우스를 왼쪽(O) 또는 오른쪽(X)에 1초 올려 보세요', W / 2, H - 54, 'rgba(255,255,255,.92)', '#475569', 20);
      vision.drawHands(g);
    },
    result() {
      return {
        stars: 3,
        summary: `안전 약속 ${correct}문제를 모두 맞혔어요!`,
        detail: `• 누리과정: 사회관계 · 생활안전 교육\n• 맞힌 문제: ${correct} / ${QS.length}`
      };
    }
  };
}

export function createKidsGame(id, ctx) {
  if (id === 'fruits') return createFruits(ctx);
  if (id === 'animals') return createAnimals(ctx);
  if (id === 'traffic') return createTraffic(ctx);
  return createSafety(ctx);
}
