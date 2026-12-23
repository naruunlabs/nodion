
import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function labelPill(g, text, x, y, bg = '#FFFDF7', col = '#1E293B', size = 28, border = '#FBBF24') {
  g.save(); g.font = `400 ${size}px "Jua","Noto Sans KR",sans-serif`;
  const tw = Math.min(W - 60, g.measureText(text).width + 56), th = size + 26;
  g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
  rr(g, x - tw / 2, y - th / 2, tw, th, 999);
  g.fillStyle = bg; g.fill(); g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = border; g.lineWidth = 4; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + 2); g.restore();
}

class StarBurst {
  constructor() { this.p = []; }
  pop(x, y, cols = ['#FACC15', '#FF7A2F', '#34D399', '#38BDF8', '#F472B6'], n = 18) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n + Math.random() * 0.3, v = 180 + Math.random() * 240;
      this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, r: 9 + Math.random() * 9, col: cols[i % cols.length], t: 0, rot: Math.random() * 6 });
    }
  }
  update(dt) {
    for (const q of this.p) { q.t += dt; q.vy += 650 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += 5 * dt; }
    this.p = this.p.filter(q => q.t < 0.9);
  }
  draw(g) {
    for (const q of this.p) {
      g.save(); g.globalAlpha = Math.max(0, 1 - q.t / 0.9); g.translate(q.x, q.y); g.rotate(q.rot);
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? q.r * 0.45 : q.r;
        i ? g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : g.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
      }
      g.closePath(); g.fillStyle = q.col; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      g.restore();
    }
  }
}

function drawToyFruit(g, id, x, y, r) {
  g.save(); g.translate(x, y);
  if (id === 'apple') {
    const gr = g.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 0.9);
    gr.addColorStop(0, '#FF8A8A'); gr.addColorStop(0.55, '#EF4444'); gr.addColorStop(1, '#B91C1C');
    g.fillStyle = gr;
    g.beginPath(); g.arc(-r * 0.2, 0, r * 0.56, 0, Math.PI * 2); g.arc(r * 0.2, 0, r * 0.56, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#7C2D12'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -r * 0.48); g.quadraticCurveTo(4, -r * 0.78, 10, -r * 0.84); g.stroke();
    g.fillStyle = '#22C55E'; g.beginPath(); g.ellipse(r * 0.26, -r * 0.62, r * 0.24, r * 0.12, -0.45, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.2, r * 0.18, r * 0.1, -0.6, 0, Math.PI * 2); g.fill();
  } else if (id === 'banana') {
    g.rotate(-0.25);
    const gr = g.createLinearGradient(-r * 0.7, -r * 0.4, r * 0.7, r * 0.5);
    gr.addColorStop(0, '#FEF08A'); gr.addColorStop(0.5, '#FACC15'); gr.addColorStop(1, '#CA8A04');
    g.fillStyle = gr; g.strokeStyle = '#A16207'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-r * 0.62, -r * 0.2);
    g.quadraticCurveTo(0, r * 0.78, r * 0.68, -r * 0.1);
    g.quadraticCurveTo(r * 0.1, r * 0.28, -r * 0.62, -r * 0.2); g.closePath(); g.fill(); g.stroke();
  } else if (id === 'grape') {
    const pts = [[-0.28, -0.22], [0, -0.24], [0.28, -0.22], [-0.36, 0.04], [-0.12, 0.04], [0.12, 0.04], [0.36, 0.04], [-0.2, 0.3], [0.04, 0.3], [0.24, 0.28], [0, 0.52]];
    g.fillStyle = '#22C55E'; g.beginPath(); g.ellipse(0, -r * 0.55, r * 0.28, r * 0.13, 0, 0, Math.PI * 2); g.fill();
    for (const [px, py] of pts) {
      const gx = px * r, gy = py * r, br = r * 0.21;
      const gr = g.createRadialGradient(gx - br * 0.3, gy - br * 0.3, 2, gx, gy, br);
      gr.addColorStop(0, '#DDD6FE'); gr.addColorStop(0.5, '#8B5CF6'); gr.addColorStop(1, '#5B21B6');
      g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, br, 0, Math.PI * 2); g.fill();
    }
  } else {

    g.beginPath(); g.arc(0, -r * 0.15, r * 0.72, 0.15, Math.PI - 0.15); g.closePath();
    g.fillStyle = '#16A34A'; g.fill();
    g.beginPath(); g.arc(0, -r * 0.15, r * 0.6, 0.16, Math.PI - 0.16); g.closePath();
    g.fillStyle = '#ECFCCB'; g.fill();
    g.beginPath(); g.arc(0, -r * 0.15, r * 0.54, 0.18, Math.PI - 0.18); g.closePath();
    g.fillStyle = '#FB7185'; g.fill();
    g.fillStyle = '#1E293B';
    for (const [sx, sy] of [[-0.24, 0.06], [0, 0.14], [0.24, 0.06], [-0.12, 0.26], [0.14, 0.25]]) {
      g.beginPath(); g.ellipse(sx * r, sy * r, 4, 6, sx, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}

function drawToyAnimalPose(g, id, cx, cy, t) {
  const bob = Math.sin(t * 4) * 5;
  g.save(); g.translate(cx, cy + bob);

  g.beginPath(); g.arc(0, -10, 92, 0, Math.PI * 2);
  g.fillStyle = '#FEF3C7'; g.fill(); g.strokeStyle = '#F59E0B'; g.lineWidth = 5; g.stroke();

  g.lineCap = 'round'; g.lineJoin = 'round';
  const bodyCol = id === 'giraffe' ? '#F59E0B' : id === 'eagle' ? '#0EA5E9' : id === 'heart' ? '#EC4899' : id === 'frog' ? '#10B981' : '#16A34A';

  g.fillStyle = bodyCol; g.strokeStyle = '#fff'; g.lineWidth = 4;
  rr(g, -22, -16, 44, 54, 22); g.fill(); g.stroke();

  g.beginPath(); g.arc(0, -44, 28, 0, Math.PI * 2); g.fill(); g.stroke();

  g.fillStyle = '#1E293B';
  g.beginPath(); g.arc(-9, -46, 4, 0, Math.PI * 2); g.arc(9, -46, 4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1E293B'; g.lineWidth = 3;
  g.beginPath(); g.arc(0, -38, 8, 0.2, Math.PI - 0.2); g.stroke();

  g.strokeStyle = bodyCol; g.lineWidth = 14;
  const arm = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  if (id === 'giraffe') { arm(-18, -6, -44, -68); arm(18, -6, 44, -68); arm(-10, 36, -16, 70); arm(10, 36, 16, 70); }
  else if (id === 'eagle') { arm(-18, -6, -78, -14 + Math.sin(t * 7) * 10); arm(18, -6, 78, -14 + Math.sin(t * 7) * 10); arm(-10, 36, -16, 70); arm(10, 36, 16, 70); }
  else if (id === 'heart') {
    g.beginPath(); g.moveTo(-18, -8); g.quadraticCurveTo(-56, -54, -4, -76); g.moveTo(18, -8); g.quadraticCurveTo(56, -54, 4, -76); g.stroke();
    arm(-10, 36, -14, 70); arm(10, 36, 14, 70);
  } else if (id === 'frog') {
    arm(-18, 4, -48, 38); arm(18, 4, 48, 38); arm(-12, 34, -44, 58); arm(12, 34, 44, 58);
  } else {
    arm(-18, -6, -34, 24); arm(18, -6, 42, -72); arm(-10, 36, -16, 70); arm(10, 36, 16, 70);
  }
  g.restore();
}

export const KIDS_GAMES = [
  {
    id: 'fruits',
    name: '색깔·모양 과일 따기',
    nuri: '자연탐구 · 분류',
    color: '#EF4444',
    bgc: '#FEE2E2',
    tc: '#991B1B',
    desc: '선생님 목소리를 듣고 지정된 색깔 과일만 손으로 톡톡 따요!',
    meta: '양손 뻗기 · 6문제 · 3D 과일 교구'
  },
  {
    id: 'animals',
    name: '동물 친구 따라 하기',
    nuri: '신체운동 · 표현',
    color: '#F59E0B',
    bgc: '#FEF3C7',
    tc: '#92400E',
    desc: '기린처럼 만세! 독수리처럼 활짝! 귀여운 동물 자세를 온몸으로 따라 해요.',
    meta: '전신 스트레칭 · 5동물 · 단체 수업 최적'
  },
  {
    id: 'traffic',
    name: '신호등 멈춰라!',
    nuri: '신체운동 · 규칙/조절',
    color: '#10B981',
    bgc: '#D1FAE5',
    tc: '#065F46',
    desc: '초록불엔 신나게 제자리 달리기! 빨간불이 켜지면 그대로 얼음!',
    meta: '제자리 걷기 & 멈추기 · 40초 · 충동 조절'
  },
  {
    id: 'safety',
    name: '몸으로 O/X 안전 퀴즈',
    nuri: '생활습관 · 안전교육',
    color: '#0EA5E9',
    bgc: '#E0F2FE',
    tc: '#075985',
    desc: '생활 안전 이야기를 듣고 맞으면 왼쪽 O, 틀리면 오른쪽 X로 이동해요!',
    meta: '좌우 이동 · 5문제 · 어린이집 필수 안전교육'
  }
];

function createFruits({ age, mode, vision }) {
  const POOL = [
    { id: 'apple',  name: '빨간 사과',   col: '#EF4444', bg: '#FFF1F2' },
    { id: 'banana', name: '노란 바나나', col: '#EAB308', bg: '#FEFCE8' },
    { id: 'grape',  name: '보라 포도',   col: '#8B5CF6', bg: '#F5F3FF' },
    { id: 'melon',  name: '초록 수박',   col: '#10B981', bg: '#ECFDF5' }
  ];
  const count = age === 3 ? 3 : age === 4 ? 4 : 5;
  const maxRounds = 6;
  const fx = new StarBurst();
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
        y: 260 + (i % 2) * 180 + (Math.random() - 0.5) * 35,
        r: age === 3 ? 74 : 64, ph: Math.random() * 6, picked: false, hover: 0
      });
    }
    hintOn = false; idleT = 0;
    speak(`${target.name}를 손으로 따 주세요!`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() { hintOn = true; sfx.hint(); speak(`반짝이는 ${target.name}를 손으로 톡 건드려 보세요!`, { priority: true }); },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      fx.update(dt);
      idleT += dt; msgT = Math.max(0, msgT - dt);
      if (idleT > 5 && !hintOn) { hintOn = true; sfx.hint(); }
      const hs = vision.hands();
      let remain = 0;
      for (const it of items) {
        if (it.picked) continue;
        if (it.isTarget) remain++;
        const hit = hs.some(h => Math.hypot(h.x - it.x, h.y - it.y) < it.r + 38);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.45) {
            it.hover = 0;
            if (it.isTarget) {
              it.picked = true; stars++; sfx.pop(); fx.pop(it.x, it.y);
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
      labelPill(g, `문제 ${Math.min(round + 1, maxRounds)}/${maxRounds} · ${target.name}를 따 주세요!`, W / 2, 62, '#FFFDF7', target.col, 34, target.col);
      for (const it of items) {
        if (it.picked) continue;
        const bob = Math.sin(t * 3 + it.ph) * 10, y = it.y + bob;
        g.save();
        if (hintOn && it.isTarget) {
          g.beginPath(); g.arc(it.x, y, it.r + 16 + Math.sin(t * 10) * 6, 0, Math.PI * 2);
          g.strokeStyle = '#FACC15'; g.lineWidth = 9; g.stroke();
        }
        g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
        g.beginPath(); g.arc(it.x, y, it.r, 0, Math.PI * 2);
        g.fillStyle = it.f.bg; g.fill();
        g.shadowBlur = 0; g.shadowOffsetY = 0;
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.stroke();
        g.beginPath(); g.arc(it.x, y, it.r + 4, 0, Math.PI * 2);
        g.strokeStyle = it.f.col; g.lineWidth = 4; g.stroke();
        if (it.hover > 0) {
          g.beginPath(); g.arc(it.x, y, it.r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (it.hover / 0.45));
          g.strokeStyle = '#10B981'; g.lineWidth = 10; g.stroke();
        }
        drawToyFruit(g, it.f.id, it.x, y, it.r * 0.85);
        g.restore();
      }
      fx.draw(g);
      if (msgT > 0) labelPill(g, msg, W / 2, H - 68, '#FEF3C7', '#92400E', 28, '#F59E0B');
      else labelPill(g, '정답 과일에 손을 잠시 올려 주세요', W / 2, H - 56, 'rgba(255,253,247,.94)', '#475569', 22, '#E2E8F0');
      vision.drawHands(g, t);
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
    { id: 'giraffe', name: '키 큰 기린', say: '기린처럼 두 손을 하늘 위로 쭉 뻗어 보세요!', cue: '양손 번쩍 만세!', col: '#F59E0B' },
    { id: 'eagle',   name: '멋진 독수리', say: '독수리처럼 양팔을 옆으로 활짝 펴 볼까요?', cue: '양팔 옆으로 활짝!', col: '#0EA5E9' },
    { id: 'heart',   name: '사랑 하트', say: '머리 위에 커다란 하트를 만들어 주세요!', cue: '머리 위 큰 하트!', col: '#EC4899' },
    { id: 'frog',    name: '폴짝 개구리', say: '개구리처럼 무릎을 굽혀 작게 웅크려 보세요!', cue: '무릎 굽혀 작아지기!', col: '#10B981' },
    { id: 'tree',    name: '흔들 나무', say: '나무처럼 한 손만 하늘 위로 쭉 올려 볼까요?', cue: '한 손만 번쩍!', col: '#16A34A' }
  ];
  const fx = new StarBurst();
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
      fx.update(dt);
      if (celebT > 0) { celebT -= dt; if (celebT <= 0) { idx++; announce(); } return; }
      const ok = mode === 'group' ? true : vision.checkAnimalPose(LIST[idx].id);
      if (ok) hold += dt; else hold = Math.max(0, hold - dt * 0.8);
      if (hold >= NEED) {
        cleared++; celebT = 1.3; sfx.star(); fx.pop(W / 2, 320);
        speak(`우와! ${LIST[idx].name} 정말 똑같아요!`, { priority: true });
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const a = LIST[Math.min(idx, LIST.length - 1)];
      labelPill(g, `동물 ${Math.min(idx + 1, LIST.length)}/${LIST.length} · ${a.name} 따라 하기`, W / 2, 62, '#FFFDF7', a.col, 34, a.col);

      const cx = 230, cy = 355;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 20;
      rr(g, cx - 170, cy - 175, 340, 355, 34);
      g.fillStyle = 'rgba(255,253,245,.95)'; g.fill(); g.shadowBlur = 0;
      g.strokeStyle = celebT > 0 ? '#10B981' : a.col; g.lineWidth = 7; g.stroke();
      drawToyAnimalPose(g, a.id, cx, cy - 30, t);
      g.font = '400 30px "Jua","Noto Sans KR",sans-serif'; g.fillStyle = '#1E293B'; g.textAlign = 'center';
      g.fillText(a.cue, cx, cy + 104);
      const p = Math.min(1, hold / NEED);
      rr(g, cx - 130, cy + 128, 260, 22, 11); g.fillStyle = '#E2E8F0'; g.fill();
      if (p > 0.02) { rr(g, cx - 130, cy + 128, 260 * p, 22, 11); g.fillStyle = '#10B981'; g.fill(); }
      g.restore();

      fx.draw(g);
      if (celebT > 0) labelPill(g, '우와~ 정말 똑같아요!', W / 2, H - 72, '#DCFCE7', '#065F46', 34, '#10B981');
      else labelPill(g, mode === 'group' ? '반 친구들 모두 함께 따라 해 보세요!' : a.say, W / 2, H - 56, 'rgba(255,253,247,.94)', '#334155', 24, '#E2E8F0');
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
  const fx = new StarBurst();
  let el = 0, state = 'green', stateT = 5.5, progress = 0, freezes = 0, frozenOk = false, done = false;
  speak('초록불이에요! 신나게 제자리에서 걸어 볼까요?', { priority: true });

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(state === 'red' ? '빨간불! 그대로 얼음!' : '초록불! 팔을 흔들며 걸어 보세요!', { priority: true }); },
    skip() { stateT = 0.05; },
    update(dt) {
      if (done) return;
      fx.update(dt);
      el += dt; stateT -= dt;
      const moving = vision.motionEnergy > 65;
      if (state === 'green') {
        if (moving) progress = Math.min(100, progress + dt * 6.5);
        if (stateT <= 0) { state = 'yellow'; stateT = 1.8; speak('노란불! 곧 멈춰요~', { priority: true }); }
      } else if (state === 'yellow') {
        if (stateT <= 0) { state = 'red'; stateT = age === 3 ? 2.6 : 3.2; frozenOk = true; sfx.stop(); speak('빨간불! 얼음! 움직이지 마세요!', { priority: true }); }
      } else {
        if (moving && stateT < (age === 3 ? 1.8 : 2.3)) frozenOk = false;
        if (stateT <= 0) {
          if (frozenOk) { freezes++; sfx.pop(); fx.pop(W / 2, 220); speak('우와~ 아주 잘 멈췄어요! 다시 출발!', { priority: true }); }
          else { speak('괜찮아요! 다시 초록불 출발!', { priority: true }); }
          state = 'green'; stateT = 4.8 + Math.random() * 2;
        }
      }
      if (el >= DUR) { done = true; sfx.star(); }
    },
    draw(g, t) {
      vision.drawBackdrop(g);

      rr(g, W / 2 - 190, 24, 380, 118, 34); g.fillStyle = '#1E293B'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.stroke();
      for (const [k, col, ox] of [['red', '#EF4444', -110], ['yellow', '#FACC15', 0], ['green', '#22C55E', 110]]) {
        g.save(); const on = state === k;
        if (on) { g.shadowColor = col; g.shadowBlur = 32; }
        g.beginPath(); g.arc(W / 2 + ox, 83, 38, 0, Math.PI * 2);
        g.fillStyle = on ? col : 'rgba(255,255,255,.15)'; g.fill();
        if (on) { g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(W / 2 + ox - 12, 70, 12, 7, -0.5, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
      const txtMap = { green: ['달려요! 씩씩하게 걸어요!', '#10B981'], yellow: ['잠깐! 곧 멈춰요!', '#D97706'], red: ['얼음! 그대로 멈춰요!', '#DC2626'] };
      labelPill(g, txtMap[state][0], W / 2, 204, '#FFFDF7', txtMap[state][1], 38, txtMap[state][1]);

      const tx = 140, tw = W - 280, ty = 540;
      rr(g, tx, ty, tw, 38, 19); g.fillStyle = 'rgba(255,255,255,.88)'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke();
      rr(g, tx, ty, tw * (progress / 100), 38, 19);
      const rg = g.createLinearGradient(tx, 0, tx + tw, 0);
      rg.addColorStop(0, '#F472B6'); rg.addColorStop(0.5, '#FACC15'); rg.addColorStop(1, '#34D399');
      g.fillStyle = rg; g.fill();
      const px = tx + tw * (progress / 100), py = ty - 34 + (state === 'green' ? Math.abs(Math.sin(t * 10)) * -14 : 0);
      g.save(); g.translate(px, py);
      g.fillStyle = '#FACC15'; g.strokeStyle = '#fff'; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#1E293B'; g.beginPath(); g.arc(-8, -5, 4, 0, Math.PI * 2); g.arc(8, -5, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#F97316'; g.beginPath(); g.moveTo(0, 2); g.lineTo(-7, 11); g.lineTo(7, 11); g.closePath(); g.fill();
      g.restore();

      fx.draw(g);
      labelPill(g, `남은 시간 ${Math.ceil(DUR - el)}초 · 얼음 성공 ${freezes}회`, W / 2, H - 58, '#FFFDF7', '#334155', 24, '#E2E8F0');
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
  const fx = new StarBurst();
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
      fx.update(dt);
      if (waitT > 0) { waitT -= dt; if (waitT <= 0) { idx++; ask(); } return; }
      const bx = vision.bodyX();
      const cur = bx < W * 0.44 ? 'O' : bx > W * 0.56 ? 'X' : null;
      if (cur && cur === side) {
        hold += dt;
        if (hold >= 1.3) {
          if (cur === QS[idx].ans) {
            correct++; sfx.star(); fx.pop(cur === 'O' ? 320 : 960, 360);
            msg = QS[idx].exp; speak(QS[idx].exp, { priority: true }); waitT = 2.6;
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
      for (const [k, x0, bg, bd] of [['O', 40, 'rgba(16,185,129,.22)', '#10B981'], ['X', W / 2 + 20, 'rgba(244,63,94,.22)', '#F43F5E']]) {
        const active = side === k, cx = x0 + (W / 2 - 60) / 2, cy = 350;
        g.save();
        rr(g, x0, 166, W / 2 - 60, 446, 36);
        g.fillStyle = active ? bg.replace('.22', '.44') : bg; g.fill();
        g.strokeStyle = (hintOn && q.ans === k) ? '#FACC15' : bd;
        g.lineWidth = (active || (hintOn && q.ans === k)) ? 10 : 5; g.stroke();

        g.save(); g.translate(cx, cy + (active ? Math.sin(t * 8) * 6 : 0));
        if (k === 'O') {
          g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2); g.strokeStyle = '#FFFFFF'; g.lineWidth = 32; g.stroke();
          g.strokeStyle = '#10B981'; g.lineWidth = 22; g.stroke();
        } else {
          g.lineCap = 'round';
          const xPath = () => { g.beginPath(); g.moveTo(-60, -60); g.lineTo(60, 60); g.moveTo(60, -60); g.lineTo(-60, 60); };
          xPath(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 32; g.stroke();
          xPath(); g.strokeStyle = '#F43F5E'; g.lineWidth = 22; g.stroke();
        }
        g.restore();
        g.font = '400 34px "Jua","Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center';
        g.fillText(k === 'O' ? '맞아요 (O)' : '아니에요 (X)', cx, 488);
        if (active) {
          const p = Math.min(1, hold / 1.3);
          rr(g, x0 + 90, 530, W / 2 - 240, 22, 11); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill();
          rr(g, x0 + 90, 530, (W / 2 - 240) * p, 22, 11); g.fillStyle = '#FACC15'; g.fill();
        }
        g.restore();
      }
      fx.draw(g);
      labelPill(g, `Q${Math.min(idx + 1, QS.length)}. ${q.q}`, W / 2, 86, '#FFFDF7', '#1E293B', 28, '#0EA5E9');
      if (msg) labelPill(g, msg, W / 2, H - 56, '#FEF3C7', '#92400E', 26, '#F59E0B');
      else labelPill(g, '정답 쪽으로 한 걸음 이동해 1초 기다려 주세요', W / 2, H - 54, 'rgba(255,253,247,.94)', '#475569', 22, '#E2E8F0');
      vision.drawHands(g, t);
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
