

import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function banner(g, text, y = 64, bg = '#FFFDF7', col = '#115E59', size = 34) {
  g.save(); g.font = `900 ${size}px "Noto Sans KR",sans-serif`;
  const tw = Math.min(W - 80, g.measureText(text).width + 64), th = size + 28;
  rr(g, W / 2 - tw / 2, y - th / 2, tw, th, 999);
  g.fillStyle = bg; g.fill(); g.strokeStyle = '#F59E0B'; g.lineWidth = 4; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, y + 2); g.restore();
}

export const SILVER_GAMES = [
  {
    id: 'harvest',
    name: '제철 과일 따기',
    domain: '신체 · 상지 가동범위 & 주의',
    icon: '🍊',
    color: '#D97706',
    bgc: '#FEF3C7',
    tc: '#92400E',
    desc: '앉아서 양팔을 천천히 뻗어 잘 익은 사과·감·배·귤을 바구니에 담아요.',
    meta: '앉아서 가능 · 팔 높이 보정 적용 · 좌우 교차 팔 뻗기'
  },
  {
    id: 'market',
    name: '시장에 가요 (장보기)',
    domain: '인지 · 단기기억 & 선택주의',
    icon: '🧺',
    color: '#0F766E',
    bgc: '#CCFBF1',
    tc: '#115E59',
    desc: '오늘 살 물건 2~3가지를 기억해 두었다가 전통시장 매대에서 손으로 골라 담아요.',
    meta: '앉아서 가능 · 단기기억 + 상지 운동 · 힌트 언제든 보기'
  },
  {
    id: 'lantern',
    name: '기억의 등불',
    domain: '인지 · 작업기억 & 집중력',
    icon: '🏮',
    color: '#9333EA',
    bgc: '#F3E8FF',
    tc: '#6B21A8',
    desc: '은은하게 켜진 전통 등불의 순서를 기억해 손으로 차례대로 불을 켜요.',
    meta: '앉아서 가능 · 순서 기억 + 청각/시각 자극'
  },
  {
    id: 'stretch',
    name: 'AI 건강체조',
    domain: '신체 · 유연성 & 단체 활력',
    icon: '🧘',
    color: '#15803D',
    bgc: '#DCFCE7',
    tc: '#166534',
    desc: '의자에 앉아 만세, 가슴 펴기, 박수 치기 등 6가지 안전한 체조를 함께 따라 해요.',
    meta: '1인·단체 모두 적합 · 느린 음성 구령 · 팔 높이 보정'
  }
];

function createHarvest({ speed, vision }) {
  const FRUITS = [
    { name: '감', emoji: '🍊', col: '#F97316' },
    { name: '사과', emoji: '🍎', col: '#EF4444' },
    { name: '배', emoji: '🍐', col: '#84CC16' },
    { name: '포도', emoji: '🍇', col: '#A855F7' }
  ];
  const TOTAL = 8;
  const HOLD = speed === 'slow' ? 0.45 : 0.35;
  let picked = 0, cur = null, idleT = 0, hintOn = false, msg = '', msgT = 0, done = false;

  function nextFruit() {
    if (picked >= TOTAL) { done = true; sfx.clap(); return; }
    const f = FRUITS[picked % FRUITS.length];
    const isLeft = picked % 2 === 0;
    const x = isLeft ? 260 + Math.random() * 240 : 780 + Math.random() * 240;
    const y = 210 + (picked % 3) * 95;
    cur = { f, x, y, r: 78, hover: 0, side: isLeft ? '왼손' : '오른손' };
    idleT = 0; hintOn = false;
    speak(`${cur.side}을 천천히 뻗어 ${f.name}을 따 보세요.`, { priority: true });
  }
  nextFruit();

  return {
    get done() { return done; },
    hint() { hintOn = true; sfx.hint(); speak(`반짝이는 ${cur.f.name}에 손을 올려 보세요!`, { priority: true }); },
    skip() { picked++; nextFruit(); },
    update(dt) {
      if (done || !cur) return;
      idleT += dt; msgT = Math.max(0, msgT - dt);
      if (idleT > 5.5 && !hintOn) { hintOn = true; sfx.hint(); }
      const hit = vision.hands().some(h => Math.hypot(h.x - cur.x, h.y - cur.y) < cur.r + 48);
      if (hit) {
        cur.hover += dt;
        if (cur.hover >= HOLD) {
          picked++; sfx.ok();
          msg = `아주 잘하셨어요! ${cur.f.name}을 바구니에 담았습니다 (${picked}/${TOTAL})`;
          msgT = 1.6;
          speak('잘하셨어요!', { priority: true });
          nextFruit();
        }
      } else cur.hover = Math.max(0, cur.hover - dt);
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      if (!cur) return;
      banner(g, `제철 과일 따기 (${picked}/${TOTAL}) · ${cur.side}으로 ${cur.f.emoji} ${cur.f.name} 따기`);
      const y = cur.y + Math.sin(t * 2.2) * 8;
      g.save();
      if (hintOn) {
        g.beginPath(); g.arc(cur.x, y, cur.r + 22 + Math.sin(t * 6) * 8, 0, Math.PI * 2);
        g.strokeStyle = '#FDE047'; g.lineWidth = 10; g.stroke();
      }
      g.beginPath(); g.arc(cur.x, y, cur.r, 0, Math.PI * 2);
      g.fillStyle = '#FFFDF7'; g.fill();
      g.strokeStyle = cur.f.col; g.lineWidth = 8; g.stroke();
      if (cur.hover > 0) {
        g.beginPath(); g.arc(cur.x, y, cur.r + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cur.hover / HOLD));
        g.strokeStyle = '#22C55E'; g.lineWidth = 12; g.stroke();
      }
      g.font = '86px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(cur.f.emoji, cur.x, y + 4);
      g.restore();

      if (msgT > 0) banner(g, msg, H - 64, '#DCFCE7', '#166534', 28);
      else banner(g, '무리하지 마시고 편한 만큼 팔을 뻗어 보세요', H - 58, 'rgba(255,253,247,.94)', '#334155', 24);
      vision.drawHands(g);
    },
    result() {
      return {
        summary: `제철 과일 ${picked}개 수확 완료 (좌우 상지 교차 활동)`,
        detail: `• 영역: 신체 (상지 가동범위 · 눈-손 협응)\n• 수행: 제철 과일 ${picked}개 완료`
      };
    }
  };
}

function createMarket({ speed, vision }) {
  const GOODS = [
    { id: 'apple', name: '사과', emoji: '🍎' },
    { id: 'tofu',  name: '두부', emoji: '🧈' },
    { id: 'fish',  name: '고등어', emoji: '🐟' },
    { id: 'egg',   name: '달걀', emoji: '🥚' },
    { id: 'cabb',  name: '배추', emoji: '🥬' },
    { id: 'melon', name: '수박', emoji: '🍉' }
  ];
  const ROUNDS = 3;
  const needN = speed === 'brisk' ? 3 : 2;
  const showSec = speed === 'slow' ? 5.5 : 4.2;
  let round = 0, phase = 'memorize', phaseT = 0, targets = [], found = new Set(), items = [], hintOn = false, msg = '', msgT = 0, done = false, totalFound = 0;

  function setupRound() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    const shuf = [...GOODS].sort(() => Math.random() - 0.5);
    targets = shuf.slice(0, needN);
    found = new Set(); hintOn = false;
    phase = 'memorize'; phaseT = showSec;
    items = GOODS.map((g2, i) => ({
      ...g2,
      x: 240 + (i % 3) * 400,
      y: i < 3 ? 275 : 500,
      hover: 0
    }));
    const names = targets.map(t => t.name).join(', ');
    speak(`시장에 갑니다. 오늘은 ${names}를 사 오세요! 잘 기억해 두세요.`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      hintOn = true; sfx.hint();
      const left = targets.filter(t => !found.has(t.id)).map(t => t.name).join(', ');
      speak(`오늘 살 물건은 ${left}입니다. 반짝이는 그림을 눌러 보세요.`, { priority: true });
    },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      msgT = Math.max(0, msgT - dt);
      if (phase === 'memorize') {
        phaseT -= dt;
        if (phaseT <= 0) { phase = 'shop'; speak('이제 매대에서 장바구니에 담아 보세요!', { priority: true }); }
        return;
      }
      const hs = vision.hands();
      for (const it of items) {
        if (found.has(it.id)) continue;
        const hit = hs.some(h => Math.abs(h.x - it.x) < 125 && Math.abs(h.y - it.y) < 84);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.75) {
            it.hover = 0;
            if (targets.some(t => t.id === it.id)) {
              found.add(it.id); totalFound++; sfx.ok();
              msg = `✓ ${it.name}를 장바구니에 잘 담으셨어요!`; msgT = 1.6;
              speak(`${it.name}, 잘 고르셨어요!`, { priority: true });
              if (found.size >= targets.length) { round++; setupRound(); return; }
            } else {
              sfx.gentle();
              msg = `${it.name}도 좋지만, 아까 말씀드린 물건을 찾아볼까요?`; msgT = 2.0;
              speak(`${it.name} 말고 다른 물건을 찾아볼까요?`, { priority: true });
            }
          }
        } else it.hover = Math.max(0, it.hover - dt * 1.5);
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      if (phase === 'memorize') {
        banner(g, `장보기 ${round + 1}/${ROUNDS} · 오늘 살 물건을 기억해 주세요!`);
        rr(g, W / 2 - 420, 175, 840, 390, 34);
        g.fillStyle = '#FFFDF7'; g.fill(); g.strokeStyle = '#0F766E'; g.lineWidth = 8; g.stroke();
        targets.forEach((tg, i) => {
          const cx = W / 2 + (i - (targets.length - 1) / 2) * 260;
          g.font = '115px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(tg.emoji, cx, 330);
          g.font = '900 42px "Noto Sans KR",sans-serif'; g.fillStyle = '#115E59';
          g.fillText(tg.name, cx, 465);
        });
        banner(g, `${Math.ceil(phaseT)}초 뒤에 시장 매대가 열립니다`, H - 64, '#FEF3C7', '#92400E', 28);
        return;
      }

      const hintNames = hintOn ? ` (힌트: ${targets.map(x => x.name).join(', ')})` : '';
      banner(g, `시장에 가요 (${round + 1}/${ROUNDS}) · 담은 물건 ${found.size}/${targets.length}${hintNames}`, 58, '#FFFDF7', '#115E59', 30);

      for (const it of items) {
        const isDone = found.has(it.id);
        const isTarget = targets.some(x => x.id === it.id);
        g.save();
        rr(g, it.x - 135, it.y - 86, 270, 172, 26);
        g.fillStyle = isDone ? 'rgba(209,250,229,.9)' : 'rgba(255,253,247,.95)'; g.fill();
        g.strokeStyle = isDone ? '#10B981' : (hintOn && isTarget ? '#F59E0B' : '#CBD5E1');
        g.lineWidth = (hintOn && isTarget) ? 10 : 5; g.stroke();
        if (it.hover > 0 && !isDone) {
          rr(g, it.x - 125, it.y + 62, 250 * (it.hover / 0.75), 14, 7);
          g.fillStyle = '#0F766E'; g.fill();
        }
        g.font = '72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(it.emoji, it.x, it.y - 22);
        g.font = '900 32px "Noto Sans KR",sans-serif'; g.fillStyle = isDone ? '#065F46' : '#1E293B';
        g.fillText(isDone ? `${it.name} ✓` : it.name, it.x, it.y + 42);
        g.restore();
      }
      if (msgT > 0) banner(g, msg, H - 56, '#FEF3C7', '#92400E', 26);
      else banner(g, '기억해 둔 물건 위에 손을 잠깐 올려 장바구니에 담아 주세요', H - 54, 'rgba(255,253,247,.92)', '#334155', 22);
      vision.drawHands(g);
    },
    result() {
      return {
        summary: `전통시장 장보기 ${ROUNDS}회 완료 (총 ${totalFound}품목 담기)`,
        detail: `• 영역: 인지 (단기기억 · 선택적 주의) + 상지 뻗기\n• 완료: ${ROUNDS}회 장보기 성공`
      };
    }
  };
}

function createLantern({ speed, vision }) {
  const LAMPS = [
    { id: 0, name: '1번 빨강', col: '#EF4444', bg: '#FEE2E2', x: 220, y: 390 },
    { id: 1, name: '2번 노랑', col: '#EAB308', bg: '#FEF9C3', x: 500, y: 340 },
    { id: 2, name: '3번 초록', col: '#10B981', bg: '#D1FAE5', x: 780, y: 340 },
    { id: 3, name: '4번 파랑', col: '#3B82F6', bg: '#DBEAFE', x: 1060, y: 390 }
  ];
  const STAGES = [2, 3, 3];
  const stepSec = speed === 'slow' ? 1.25 : 0.95;
  let stage = 0, seq = [], showIdx = 0, showT = 0, phase = 'show', inputIdx = 0, hovers = [0, 0, 0, 0], lit = -1, hintOn = false, msg = '', msgT = 0, done = false;

  function startStage() {
    if (stage >= STAGES.length) { done = true; sfx.clap(); return; }
    seq = [];
    for (let i = 0; i < STAGES[stage]; i++) {
      let n = Math.floor(Math.random() * 4);
      if (i > 0 && n === seq[i - 1]) n = (n + 1) % 4;
      seq.push(n);
    }
    phase = 'show'; showIdx = 0; showT = 0.8; inputIdx = 0; hintOn = false; lit = -1;
    speak(`${stage + 1}단계, 등불이 켜지는 순서를 잘 보아 주세요.`, { priority: true });
  }
  startStage();

  return {
    get done() { return done; },
    hint() {
      if (phase !== 'input') return;
      hintOn = true; sfx.hint();
      const target = LAMPS[seq[inputIdx]];
      speak(`다음은 ${target.name} 등불 차례입니다.`, { priority: true });
    },
    skip() { stage++; startStage(); },
    update(dt) {
      if (done) return;
      msgT = Math.max(0, msgT - dt);
      if (phase === 'show') {
        showT -= dt;
        if (showT <= 0) {
          if (showIdx < seq.length) {
            lit = seq[showIdx]; sfx.chime(lit); showIdx++; showT = stepSec;
          } else {
            lit = -1; phase = 'input';
            speak('이제 기억하신 순서대로 등불을 켜 보세요!', { priority: true });
          }
        }
        return;
      }
      const hs = vision.hands();
      LAMPS.forEach((L, i) => {
        const hit = hs.some(h => Math.hypot(h.x - L.x, h.y - L.y) < 95);
        if (hit) {
          hovers[i] += dt;
          if (hovers[i] >= 0.65) {
            hovers[i] = 0;
            if (i === seq[inputIdx]) {
              lit = i; sfx.chime(i); inputIdx++; hintOn = false;
              msg = `✓ ${L.name} 등불이 환하게 켜졌어요!`; msgT = 1.1;
              if (inputIdx >= seq.length) {
                stage++; sfx.ok(); speak('훌륭하세요! 모든 등불을 순서대로 켜셨습니다!', { priority: true });
                startStage();
              }
            } else {
              sfx.gentle(); hintOn = true;
              msg = `괜찮아요~ 반짝이는 ${LAMPS[seq[inputIdx]].name} 등불을 켜 볼까요?`; msgT = 2.0;
              speak(`반짝이는 ${LAMPS[seq[inputIdx]].name} 등불을 눌러 보세요.`, { priority: true });
            }
          }
        } else hovers[i] = Math.max(0, hovers[i] - dt * 1.5);
      });
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const title = phase === 'show'
        ? `기억의 등불 (${stage + 1}/${STAGES.length}) · 불빛 순서를 잘 보아 주세요`
        : `기억의 등불 (${stage + 1}/${STAGES.length}) · 순서대로 켜기 (${inputIdx}/${seq.length})`;
      banner(g, title);

      LAMPS.forEach((L, i) => {
        const active = lit === i;
        const isHint = phase === 'input' && hintOn && seq[inputIdx] === i;
        g.save();
        if (active || isHint) { g.shadowColor = '#FDE047'; g.shadowBlur = 42; }
        g.beginPath(); g.arc(L.x, L.y, 88, 0, Math.PI * 2);
        g.fillStyle = active ? L.col : L.bg; g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = isHint ? '#FDE047' : L.col; g.lineWidth = (active || isHint) ? 10 : 6; g.stroke();
        if (hovers[i] > 0 && phase === 'input') {
          g.beginPath(); g.arc(L.x, L.y, 98, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (hovers[i] / 0.65));
          g.strokeStyle = '#FDE047'; g.lineWidth = 10; g.stroke();
        }
        g.font = '68px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('🏮', L.x, L.y - 12);
        g.font = '900 26px "Noto Sans KR",sans-serif'; g.fillStyle = active ? '#FFFFFF' : '#1E293B';
        g.fillText(L.name, L.x, L.y + 48);
        g.restore();
      });

      if (msgT > 0) banner(g, msg, H - 56, '#FEF3C7', '#92400E', 26);
      else banner(g, phase === 'show' ? '잠시 눈으로 순서를 따라가 보세요' : '순서대로 등불 위에 손을 올려 주세요', H - 54, 'rgba(255,253,247,.92)', '#334155', 23);
      if (phase === 'input') vision.drawHands(g);
    },
    result() {
      return {
        summary: `기억의 등불 ${STAGES.length}단계 순서 기억 완료`,
        detail: `• 영역: 인지 (작업기억 · 순서 인지 · 집중력)\n• 완료 단계: ${STAGES.length}단계 모두 성공`
      };
    }
  };
}

function createStretch({ speed, mode, vision }) {
  const MOVES = [
    { id: 'both_up',  name: '양손 천천히 만세',   say: '숨을 크게 들이마시며 두 손을 천천히 만세 해 보세요.', icon: '🙌' },
    { id: 'open',     name: '가슴 활짝 펴기',     say: '양팔을 옆으로 활짝 펴서 가슴을 시원하게 열어 주세요.', icon: '🕊️' },
    { id: 'right_up', name: '오른팔 하늘로 쭉',   say: '오른팔을 편한 높이까지 천천히 올려 보세요.', icon: '🙋‍♂️' },
    { id: 'left_up',  name: '왼팔 하늘로 쭉',     say: '이번엔 왼팔을 천천히 하늘로 올려 보세요.', icon: '🙋‍♀️' },
    { id: 'clap',     name: '신나게 박수 치기',   say: '앞에서 두 손을 모아 짝짝 박수를 쳐 볼까요?', icon: '👏' },
    { id: 'tilt',     name: '어깨 좌우 기울기',   say: '어깨 힘을 빼고 몸을 옆으로 살짝 기울여 보세요.', icon: '🌿' }
  ];
  const HOLD = mode === 'group' ? (speed === 'slow' ? 5.0 : 3.8) : (speed === 'slow' ? 2.4 : 1.8);
  let idx = 0, hold = 0, restT = 0, done = false;

  function announce() {
    if (idx >= MOVES.length) { done = true; sfx.clap(); return; }
    hold = 0; restT = 0;
    speak(`${idx + 1}번째 동작, ${MOVES[idx].name}. ${MOVES[idx].say}`, { priority: true });
  }
  announce();

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(MOVES[idx].say, { priority: true }); },
    skip() { idx++; announce(); },
    update(dt) {
      if (done) return;
      if (restT > 0) { restT -= dt; if (restT <= 0) { idx++; announce(); } return; }
      const ok = mode === 'group' ? true : vision.checkStretch(MOVES[idx].id);
      if (ok) hold += dt; else hold = Math.max(0, hold - dt * 0.4);
      if (hold >= HOLD) {
        restT = 1.6; sfx.ok();
        speak('참 잘하셨습니다! 숨을 천천히 내쉬어 주세요.', { priority: true });
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const m = MOVES[Math.min(idx, MOVES.length - 1)];
      banner(g, `AI 건강체조 (${Math.min(idx + 1, MOVES.length)}/${MOVES.length}) · ${m.name}`);

      const cx = W / 2, cy = 355;
      rr(g, cx - 280, cy - 175, 560, 350, 36);
      g.fillStyle = 'rgba(255,253,247,.95)'; g.fill();
      g.strokeStyle = restT > 0 ? '#15803D' : '#0F766E'; g.lineWidth = 8; g.stroke();
      g.font = '136px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(m.icon, cx, cy - 35 + Math.sin(t * 2.5) * 6);
      g.font = '900 36px "Noto Sans KR",sans-serif'; g.fillStyle = '#115E59';
      g.fillText(m.name, cx, cy + 88);

      const p = Math.min(1, hold / HOLD);
      rr(g, cx - 200, cy + 125, 400, 26, 13); g.fillStyle = '#E2E8F0'; g.fill();
      if (p > 0.02) { rr(g, cx - 200, cy + 125, 400 * p, 26, 13); g.fillStyle = '#15803D'; g.fill(); }

      if (restT > 0) banner(g, '👏 아주 잘하셨습니다! 잠깐 숨을 고르세요', H - 62, '#DCFCE7', '#166534', 30);
      else banner(g, mode === 'group' ? '어르신 모두 함께 천천히 따라 해 보세요!' : (vision.camOn ? m.say : '시연 모드: 화면을 꾹 누르고 계시면 체조가 진행됩니다'), H - 58, 'rgba(255,253,247,.94)', '#334155', 23);
    },
    result() {
      return {
        summary: `앉아서 하는 AI 건강체조 ${MOVES.length}동작 완주`,
        detail: `• 영역: 신체 (상지 유연성 · 근력 유지 · 활력)\n• 완료 동작: ${MOVES.length}동작 모두 완료`
      };
    }
  };
}

export function createSilverGame(id, ctx) {
  if (id === 'harvest') return createHarvest(ctx);
  if (id === 'market') return createMarket(ctx);
  if (id === 'lantern') return createLantern(ctx);
  return createStretch(ctx);
}
