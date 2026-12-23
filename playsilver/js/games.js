

import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function banner(g, text, y = 62, bg = '#FCF9F2', col = '#14453D', size = 32) {
  g.save(); g.font = `700 ${size}px "Noto Serif KR","Noto Sans KR",serif`;
  const tw = Math.min(W - 80, g.measureText(text).width + 72), th = size + 30;
  g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 16; g.shadowOffsetY = 5;
  rr(g, W / 2 - tw / 2, y - th / 2, tw, th, 16);
  g.fillStyle = bg; g.fill(); g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = '#14453D'; g.lineWidth = 4; g.stroke();
  rr(g, W / 2 - tw / 2 + 5, y - th / 2 + 5, tw - 10, th - 10, 12);
  g.strokeStyle = 'rgba(200,155,60,.65)'; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, y + 1); g.restore();
}

class GoldRipples {
  constructor() { this.a = []; }
  add(x, y, r = 130) { this.a.push({ x, y, r, t: 0 }); }
  update(dt) { for (const q of this.a) q.t += dt; this.a = this.a.filter(q => q.t < 0.7); }
  draw(g) {
    for (const q of this.a) {
      const p = q.t / 0.7;
      g.save(); g.globalAlpha = 1 - p;
      g.beginPath(); g.arc(q.x, q.y, q.r * (0.4 + 0.8 * p), 0, Math.PI * 2);
      g.strokeStyle = '#E5B95C'; g.lineWidth = 8 * (1 - p) + 2; g.stroke();
      g.restore();
    }
  }
}

function drawProduce(g, id, x, y, r) {
  g.save(); g.translate(x, y);
  if (id === 'persimmon') {
    const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.85);
    gr.addColorStop(0, '#FDBA74'); gr.addColorStop(0.55, '#EA580C'); gr.addColorStop(1, '#9A3412');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, r * 0.08, r * 0.72, r * 0.58, 0, 0, Math.PI * 2); g.fill();

    g.fillStyle = '#3F6212';
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(0, -r * 0.44); g.rotate(i * Math.PI / 2 + 0.4);
      g.beginPath(); g.ellipse(r * 0.18, 0, r * 0.22, r * 0.1, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.strokeStyle = '#573B1A'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -r * 0.44); g.lineTo(0, -r * 0.66); g.stroke();
  } else if (id === 'apple') {
    const gr = g.createRadialGradient(-r * 0.22, -r * 0.22, r * 0.1, 0, 0, r * 0.85);
    gr.addColorStop(0, '#FCA5A5'); gr.addColorStop(0.55, '#C82829'); gr.addColorStop(1, '#7F1D1D');
    g.fillStyle = gr;
    g.beginPath(); g.arc(-r * 0.18, r * 0.06, r * 0.52, 0, Math.PI * 2); g.arc(r * 0.18, r * 0.06, r * 0.52, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5C3A21'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -r * 0.4); g.lineTo(5, -r * 0.72); g.stroke();
    g.fillStyle = '#3F6212'; g.beginPath(); g.ellipse(r * 0.24, -r * 0.54, r * 0.22, r * 0.1, -0.45, 0, Math.PI * 2); g.fill();
  } else if (id === 'pear') {
    const gr = g.createRadialGradient(-r * 0.2, -r * 0.1, r * 0.08, 0, r * 0.1, r * 0.85);
    gr.addColorStop(0, '#FEF08A'); gr.addColorStop(0.6, '#D4A037'); gr.addColorStop(1, '#8C6214');
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, r * 0.22, r * 0.54, 0, Math.PI * 2); g.arc(0, -r * 0.22, r * 0.34, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5C3A21'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -r * 0.52); g.lineTo(4, -r * 0.74); g.stroke();
  } else if (id === 'grape') {
    g.fillStyle = '#3F6212'; g.beginPath(); g.ellipse(0, -r * 0.52, r * 0.26, r * 0.12, 0, 0, Math.PI * 2); g.fill();
    for (const [px, py] of [[-0.26, -0.22], [0, -0.24], [0.26, -0.22], [-0.34, 0.04], [-0.1, 0.04], [0.12, 0.04], [0.34, 0.04], [-0.18, 0.3], [0.06, 0.3], [0.22, 0.28], [0, 0.52]]) {
      const gx = px * r, gy = py * r, br = r * 0.2;
      const gr = g.createRadialGradient(gx - 3, gy - 3, 2, gx, gy, br);
      gr.addColorStop(0, '#C4B5FD'); gr.addColorStop(0.55, '#6D28D9'); gr.addColorStop(1, '#3B0764');
      g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, br, 0, Math.PI * 2); g.fill();
    }
  } else if (id === 'tofu') {

    rr(g, -r * 0.74, r * 0.22, r * 1.48, r * 0.26, 8); g.fillStyle = '#926239'; g.fill();
    rr(g, -r * 0.56, -r * 0.36, r * 1.12, r * 0.62, 10); g.fillStyle = '#FDFBF5'; g.fill();
    g.strokeStyle = '#D6CFC0'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = '#E7E1D3'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -r * 0.36); g.lineTo(0, r * 0.26); g.moveTo(-r * 0.56, -r * 0.05); g.lineTo(r * 0.56, -r * 0.05); g.stroke();
  } else if (id === 'fish') {

    const gr = g.createLinearGradient(0, -r * 0.36, 0, r * 0.36);
    gr.addColorStop(0, '#1E3A5F'); gr.addColorStop(0.5, '#60A5FA'); gr.addColorStop(1, '#E2E8F0');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(-r * 0.08, 0, r * 0.64, r * 0.28, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(r * 0.48, 0); g.lineTo(r * 0.82, -r * 0.28); g.lineTo(r * 0.74, 0); g.lineTo(r * 0.82, r * 0.28); g.closePath(); g.fill();
    g.fillStyle = '#0F172A'; g.beginPath(); g.arc(-r * 0.45, -r * 0.04, r * 0.06, 0, Math.PI * 2); g.fill();
  } else if (id === 'egg') {

    for (const [ex, ey] of [[-0.3, 0.14], [0.3, 0.14], [0, -0.14]]) {
      const gr = g.createRadialGradient(ex * r - 6, ey * r - 8, 3, ex * r, ey * r, r * 0.36);
      gr.addColorStop(0, '#FFF7ED'); gr.addColorStop(0.6, '#E8C59E'); gr.addColorStop(1, '#B48352');
      g.fillStyle = gr; g.beginPath(); g.ellipse(ex * r, ey * r, r * 0.28, r * 0.36, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#9A6C3F'; g.lineWidth = 2; g.stroke();
    }
  } else if (id === 'cabb') {

    g.fillStyle = '#4D7C0F';
    g.beginPath(); g.ellipse(-r * 0.2, -r * 0.04, r * 0.38, r * 0.56, -0.25, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(r * 0.2, -r * 0.04, r * 0.38, r * 0.56, 0.25, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#BEF264';
    g.beginPath(); g.ellipse(0, r * 0.04, r * 0.36, r * 0.52, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#F7FEE7';
    g.beginPath(); g.ellipse(0, r * 0.22, r * 0.22, r * 0.3, 0, 0, Math.PI * 2); g.fill();
  } else {

    const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.72);
    gr.addColorStop(0, '#4ADE80'); gr.addColorStop(0.65, '#15803D'); gr.addColorStop(1, '#14532D');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.64, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#052E16'; g.lineWidth = 6;
    for (const dx of [-0.32, 0, 0.32]) {
      g.beginPath(); g.moveTo(dx * r, -r * 0.55); g.quadraticCurveTo(dx * r * 1.4, 0, dx * r, r * 0.55); g.stroke();
    }
  }
  g.restore();
}

function drawTraditionalLantern(g, L, active, isHint, hoverP, t) {
  g.save(); g.translate(L.x, L.y);
  if (active || isHint) { g.shadowColor = '#F6D365'; g.shadowBlur = 46; }

  rr(g, -66, -72, 132, 144, 42);
  const gr = g.createRadialGradient(0, -8, 10, 0, 0, 84);
  if (active) { gr.addColorStop(0, '#FFFBEB'); gr.addColorStop(0.55, L.lit); gr.addColorStop(1, L.col); }
  else { gr.addColorStop(0, L.bg); gr.addColorStop(1, L.dim); }
  g.fillStyle = gr; g.fill(); g.shadowBlur = 0;
  g.strokeStyle = isHint ? '#F6D365' : L.col; g.lineWidth = (active || isHint) ? 7 : 4; g.stroke();

  g.strokeStyle = 'rgba(28,25,23,.18)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(0, 0, 30, 72, 0, 0, Math.PI * 2); g.stroke();

  rr(g, -42, -84, 84, 16, 6); g.fillStyle = '#4A321F'; g.fill();
  rr(g, -36, 68, 72, 14, 5); g.fillStyle = '#4A321F'; g.fill();
  g.strokeStyle = '#C89B3C'; g.lineWidth = 5; g.lineCap = 'round';
  const sw = Math.sin(t * 2.4 + L.id) * 6;
  g.beginPath(); g.moveTo(0, 82); g.quadraticCurveTo(sw * 0.5, 102, sw, 118); g.stroke();

  if (hoverP > 0) {
    g.beginPath(); g.arc(0, 0, 96, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hoverP);
    g.strokeStyle = '#F6D365'; g.lineWidth = 10; g.stroke();
  }

  g.font = '900 28px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = active ? '#1C1917' : '#292524';
  g.fillText(L.num, 0, -10);
  g.font = '800 22px "Noto Sans KR",sans-serif';
  g.fillText(L.title, 0, 24);
  g.restore();
}

function drawStretchGuide(g, id, cx, cy, t) {
  const ph = (Math.sin(t * 2.2) + 1) / 2;
  g.save(); g.translate(cx, cy);

  rr(g, -68, -20, 136, 92, 14); g.fillStyle = '#EAE2D0'; g.fill(); g.strokeStyle = '#B8A88A'; g.lineWidth = 3; g.stroke();

  g.fillStyle = '#14453D';
  rr(g, -34, -22, 68, 86, 26); g.fill();
  g.beginPath(); g.arc(0, -56, 26, 0, Math.PI * 2); g.fill();

  g.strokeStyle = '#14453D'; g.lineWidth = 18; g.lineCap = 'round'; g.lineJoin = 'round';
  const arm = (x1, y1, x2, y2, x3, y3) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.stroke(); };
  const tilt = id === 'tilt' ? Math.sin(t * 2) * 18 : 0;
  if (id === 'both_up') {
    const up = 20 + ph * 68;
    arm(-32, -8, -56, -12 - up * 0.5, -48, -20 - up);
    arm(32, -8, 56, -12 - up * 0.5, 48, -20 - up);
  } else if (id === 'open') {
    const w = 52 + ph * 48;
    arm(-32, -8, -w * 0.65, -8, -w, -14);
    arm(32, -8, w * 0.65, -8, w, -14);
  } else if (id === 'right_up') {
    const up = 20 + ph * 68;
    arm(-32, -8, -46, 22, -38, 48);
    arm(32, -8, 56, -12 - up * 0.5, 48, -20 - up);
  } else if (id === 'left_up') {
    const up = 20 + ph * 68;
    arm(-32, -8, -56, -12 - up * 0.5, -48, -20 - up);
    arm(32, -8, 46, 22, 38, 48);
  } else if (id === 'clap') {
    const gap = 8 + (1 - ph) * 38;
    arm(-32, -8, -52, 16, -gap, 6);
    arm(32, -8, 52, 16, gap, 6);
  } else {
    arm(-32, -8 + tilt * 0.4, -56, 20 + tilt, -48, 48 + tilt);
    arm(32, -8 - tilt * 0.4, 56, 20 - tilt, 48, 48 - tilt);
  }

  g.strokeStyle = '#C58B2A'; g.lineWidth = 4;
  if (id === 'both_up' || id === 'right_up' || id === 'left_up') {
    const sx = id === 'right_up' ? 88 : id === 'left_up' ? -88 : 0;
    const xs = sx === 0 ? [-88, 88] : [sx];
    for (const ax of xs) {
      g.beginPath(); g.moveTo(ax, 10); g.lineTo(ax, -74); g.moveTo(ax - 10, -60); g.lineTo(ax, -74); g.lineTo(ax + 10, -60); g.stroke();
    }
  }
  g.restore();
}

export const SILVER_GAMES = [
  {
    id: 'harvest',
    name: '제철 과일 따기',
    domain: '신체 · 상지 가동범위',
    color: '#9C6718',
    bgc: '#F5ECDA',
    tc: '#7C4E10',
    desc: '의자에 앉아 양팔을 천천히 뻗어 잘 익은 감·사과·배·포도를 수확합니다.',
    meta: '앉아서 진행 · 팔 높이 맞춤 보정 · 좌우 교차 팔 뻗기'
  },
  {
    id: 'market',
    name: '시장에 가요',
    domain: '인지 · 단기기억 · 주의',
    color: '#14453D',
    bgc: '#E7F1EE',
    tc: '#0D332D',
    desc: '오늘 살 품목 2~3가지를 기억한 뒤 전통시장 매대에서 손으로 골라 담습니다.',
    meta: '앉아서 진행 · 단기기억 + 상지 운동 · 언제든 힌트 보기'
  },
  {
    id: 'lantern',
    name: '기억의 등불',
    domain: '인지 · 작업기억 · 집중',
    color: '#4C3575',
    bgc: '#EFEAF6',
    tc: '#3B2660',
    desc: '은은하게 켜진 전통 한지 등불의 순서를 기억해 차례대로 불을 밝힙니다.',
    meta: '앉아서 진행 · 순서 기억 · 시각/청각 집중 자극'
  },
  {
    id: 'stretch',
    name: 'AI 건강체조',
    domain: '신체 · 유연성 · 단체 활력',
    color: '#1F5C3E',
    bgc: '#E8F3EC',
    tc: '#15422B',
    desc: '만세, 가슴 펴기, 박수 치기 등 의자에 앉아 안전하게 따라 하는 6동작 체조입니다.',
    meta: '1인 · 단체 모두 적합 · 여유로운 음성 구령 · 팔 높이 보정'
  }
];

function createHarvest({ speed, vision }) {
  const FRUITS = [
    { id: 'persimmon', name: '단감', col: '#C2410C' },
    { id: 'apple',     name: '사과', col: '#B91C1C' },
    { id: 'pear',      name: '황금배', col: '#A16207' },
    { id: 'grape',     name: '포도', col: '#6D28D9' }
  ];
  const TOTAL = 8, HOLD = speed === 'slow' ? 0.45 : 0.35;
  const rip = new GoldRipples();
  let picked = 0, cur = null, idleT = 0, hintOn = false, msg = '', msgT = 0, done = false;

  function nextFruit() {
    if (picked >= TOTAL) { done = true; sfx.clap(); return; }
    const f = FRUITS[picked % FRUITS.length];
    const isLeft = picked % 2 === 0;
    const x = isLeft ? 260 + Math.random() * 240 : 780 + Math.random() * 240;
    const y = 215 + (picked % 3) * 90;
    cur = { f, x, y, r: 82, hover: 0, side: isLeft ? '왼손' : '오른손' };
    idleT = 0; hintOn = false;
    speak(`${cur.side}을 천천히 뻗어 ${f.name}을 따 보세요.`, { priority: true });
  }
  nextFruit();

  return {
    get done() { return done; },
    hint() { hintOn = true; sfx.hint(); speak(`반짝이는 ${cur.f.name} 위에 손을 올려 보세요.`, { priority: true }); },
    skip() { picked++; nextFruit(); },
    update(dt) {
      if (done || !cur) return;
      rip.update(dt); idleT += dt; msgT = Math.max(0, msgT - dt);
      if (idleT > 5.5 && !hintOn) { hintOn = true; sfx.hint(); }
      const hit = vision.hands().some(h => Math.hypot(h.x - cur.x, h.y - cur.y) < cur.r + 50);
      if (hit) {
        cur.hover += dt;
        if (cur.hover >= HOLD) {
          rip.add(cur.x, cur.y, 130);
          picked++; sfx.ok();
          msg = `참 잘하셨습니다 · ${cur.f.name} 수확 (${picked}/${TOTAL})`; msgT = 1.6;
          speak('참 잘하셨습니다.', { priority: true });
          nextFruit();
        }
      } else cur.hover = Math.max(0, cur.hover - dt);
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      if (!cur) return;
      banner(g, `제철 과일 따기 (${picked}/${TOTAL}) · ${cur.side}으로 ${cur.f.name} 따기`);
      const y = cur.y + Math.sin(t * 2) * 6;
      g.save();
      if (hintOn) {
        g.beginPath(); g.arc(cur.x, y, cur.r + 22 + Math.sin(t * 5) * 7, 0, Math.PI * 2);
        g.strokeStyle = '#F6D365'; g.lineWidth = 9; g.stroke();
      }
      g.beginPath(); g.arc(cur.x, y, cur.r, 0, Math.PI * 2);
      g.fillStyle = '#FCF9F2'; g.fill();
      g.strokeStyle = cur.f.col; g.lineWidth = 7; g.stroke();
      if (cur.hover > 0) {
        g.beginPath(); g.arc(cur.x, y, cur.r + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cur.hover / HOLD));
        g.strokeStyle = '#15803D'; g.lineWidth = 11; g.stroke();
      }
      drawProduce(g, cur.f.id, cur.x, y - 10, cur.r * 0.66);
      g.font = '900 24px "Noto Sans KR",sans-serif'; g.fillStyle = '#1C1917'; g.textAlign = 'center';
      g.fillText(cur.f.name, cur.x, y + cur.r - 22);
      g.restore();

      rip.draw(g);
      if (msgT > 0) banner(g, msg, H - 62, '#EBF4F1', '#14453D', 28);
      else banner(g, '무리하지 마시고 편안한 만큼 팔을 뻗어 보세요', H - 56, 'rgba(252,249,242,.95)', '#44403C', 24);
      vision.drawHands(g);
    },
    result() {
      return {
        summary: `제철 과일 ${picked}개 수확 완료 (좌우 상지 교차 활동)`,
        detail: `• 영역: 신체 (상지 가동범위 · 눈-손 협응)\n• 수행: 제철 과일 ${picked}개 수확 완료`
      };
    }
  };
}

function createMarket({ speed, vision }) {
  const GOODS = [
    { id: 'apple', name: '사과' },
    { id: 'tofu',  name: '두부' },
    { id: 'fish',  name: '고등어' },
    { id: 'egg',   name: '달걀' },
    { id: 'cabb',  name: '배추' },
    { id: 'melon', name: '수박' }
  ];
  const ROUNDS = 3, needN = speed === 'brisk' ? 3 : 2, showSec = speed === 'slow' ? 5.5 : 4.2;
  const rip = new GoldRipples();
  let round = 0, phase = 'memorize', phaseT = 0, targets = [], found = new Set(), items = [], hintOn = false, msg = '', msgT = 0, done = false, totalFound = 0;

  function setupRound() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    targets = [...GOODS].sort(() => Math.random() - 0.5).slice(0, needN);
    found = new Set(); hintOn = false; phase = 'memorize'; phaseT = showSec;
    items = GOODS.map((g2, i) => ({ ...g2, x: 240 + (i % 3) * 400, y: i < 3 ? 275 : 500, hover: 0 }));
    const names = targets.map(t => t.name).join(', ');
    speak(`시장에 갑니다. 오늘은 ${names}를 사 오세요. 잠시 기억해 두세요.`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      hintOn = true; sfx.hint();
      const left = targets.filter(t => !found.has(t.id)).map(t => t.name).join(', ');
      speak(`오늘 살 품목은 ${left}입니다. 금빛 테두리 카드를 골라 보세요.`, { priority: true });
    },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      rip.update(dt); msgT = Math.max(0, msgT - dt);
      if (phase === 'memorize') {
        phaseT -= dt;
        if (phaseT <= 0) { phase = 'shop'; speak('이제 시장 매대에서 장바구니에 담아 보세요.', { priority: true }); }
        return;
      }
      const hs = vision.hands();
      for (const it of items) {
        if (found.has(it.id)) continue;
        const hit = hs.some(h => Math.abs(h.x - it.x) < 130 && Math.abs(h.y - it.y) < 88);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.75) {
            it.hover = 0;
            if (targets.some(t => t.id === it.id)) {
              found.add(it.id); totalFound++; sfx.ok(); rip.add(it.x, it.y, 140);
              msg = `✓ ${it.name}를 바구니에 잘 담으셨습니다`; msgT = 1.6;
              speak(`${it.name}, 잘 고르셨습니다.`, { priority: true });
              if (found.size >= targets.length) { round++; setupRound(); return; }
            } else {
              sfx.gentle();
              msg = `${it.name}도 신선하지만, 아까 기억하신 품목을 찾아볼까요?`; msgT = 2.0;
              speak(`${it.name} 말고 다른 품목을 찾아볼까요?`, { priority: true });
            }
          }
        } else it.hover = Math.max(0, it.hover - dt * 1.5);
      }
    },
    draw(g) {
      vision.drawBackdrop(g);
      if (phase === 'memorize') {
        banner(g, `장보기 ${round + 1}/${ROUNDS} · 오늘 살 품목을 기억해 주세요`);
        rr(g, W / 2 - 430, 170, 860, 400, 24);
        g.fillStyle = '#FCF9F2'; g.fill(); g.strokeStyle = '#14453D'; g.lineWidth = 6; g.stroke();
        rr(g, W / 2 - 420, 180, 840, 380, 18);
        g.strokeStyle = 'rgba(200,155,60,.6)'; g.lineWidth = 2; g.stroke();
        targets.forEach((tg, i) => {
          const cx = W / 2 + (i - (targets.length - 1) / 2) * 270;
          drawProduce(g, tg.id, cx, 330, 86);
          g.font = '900 40px "Noto Serif KR","Noto Sans KR",serif'; g.fillStyle = '#14453D'; g.textAlign = 'center';
          g.fillText(tg.name, cx, 470);
        });
        banner(g, `${Math.ceil(phaseT)}초 뒤에 시장 매대가 열립니다`, H - 62, '#FBF3DF', '#7C4E10', 28);
        return;
      }

      const hintNames = hintOn ? ` (힌트: ${targets.map(x => x.name).join(', ')})` : '';
      banner(g, `시장에 가요 (${round + 1}/${ROUNDS}) · 담은 품목 ${found.size}/${targets.length}${hintNames}`, 58, '#FCF9F2', '#14453D', 30);

      for (const it of items) {
        const isDone = found.has(it.id), isTarget = targets.some(x => x.id === it.id);
        g.save();
        rr(g, it.x - 140, it.y - 88, 280, 176, 20);
        g.fillStyle = isDone ? 'rgba(235,244,241,.94)' : 'rgba(252,249,242,.95)'; g.fill();
        g.strokeStyle = isDone ? '#15803D' : (hintOn && isTarget ? '#D69E2E' : '#C8BFA8');
        g.lineWidth = (hintOn && isTarget) ? 9 : 4; g.stroke();
        if (it.hover > 0 && !isDone) {
          rr(g, it.x - 124, it.y + 64, 248 * (it.hover / 0.75), 14, 7);
          g.fillStyle = '#14453D'; g.fill();
        }
        drawProduce(g, it.id, it.x, it.y - 20, 56);
        g.font = '900 30px "Noto Sans KR",sans-serif'; g.fillStyle = isDone ? '#15803D' : '#1C1917'; g.textAlign = 'center';
        g.fillText(isDone ? `${it.name} ✓` : it.name, it.x, it.y + 48);
        g.restore();
      }
      rip.draw(g);
      if (msgT > 0) banner(g, msg, H - 56, '#FBF3DF', '#7C4E10', 26);
      else banner(g, '기억해 둔 품목 위에 손을 잠깐 올려 담아 주세요', H - 54, 'rgba(252,249,242,.94)', '#44403C', 22);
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
    { id: 0, num: '1', title: '홍등', col: '#991B1B', lit: '#F87171', bg: '#FDE8E8', dim: '#E8C5C5', x: 220, y: 390 },
    { id: 1, num: '2', title: '황등', col: '#A16207', lit: '#FDE047', bg: '#FEF7D6', dim: '#E6D6A2', x: 500, y: 340 },
    { id: 2, num: '3', title: '청록등', col: '#14453D', lit: '#5EEAD4', bg: '#E3F5F1', dim: '#B5D6CE', x: 780, y: 340 },
    { id: 3, num: '4', title: '남등', col: '#1E3A8A', lit: '#93C5FD', bg: '#E5EEFC', dim: '#BAC9E6', x: 1060, y: 390 }
  ];
  const STAGES = [2, 3, 3], stepSec = speed === 'slow' ? 1.25 : 0.95;
  const rip = new GoldRipples();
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
    speak(`${stage + 1}단계, 등불이 켜지는 순서를 천천히 보아 주세요.`, { priority: true });
  }
  startStage();

  return {
    get done() { return done; },
    hint() {
      if (phase !== 'input') return;
      hintOn = true; sfx.hint();
      const target = LAMPS[seq[inputIdx]];
      speak(`다음은 ${target.num}번 ${target.title} 차례입니다.`, { priority: true });
    },
    skip() { stage++; startStage(); },
    update(dt) {
      if (done) return;
      rip.update(dt); msgT = Math.max(0, msgT - dt);
      if (phase === 'show') {
        showT -= dt;
        if (showT <= 0) {
          if (showIdx < seq.length) { lit = seq[showIdx]; sfx.chime(lit); showIdx++; showT = stepSec; }
          else { lit = -1; phase = 'input'; speak('이제 기억하신 순서대로 등불을 켜 보세요.', { priority: true }); }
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
              lit = i; sfx.chime(i); rip.add(L.x, L.y, 130); inputIdx++; hintOn = false;
              msg = `✓ ${L.num}번 ${L.title}에 불이 환하게 켜졌습니다`; msgT = 1.1;
              if (inputIdx >= seq.length) {
                stage++; sfx.ok(); speak('훌륭하십니다. 모든 등불을 순서대로 켜셨습니다.', { priority: true });
                startStage();
              }
            } else {
              sfx.gentle(); hintOn = true;
              const tg = LAMPS[seq[inputIdx]];
              msg = `괜찮습니다 · 반짝이는 ${tg.num}번 ${tg.title}을 켜 볼까요?`; msgT = 2.0;
              speak(`반짝이는 ${tg.num}번 ${tg.title}을 켜 보세요.`, { priority: true });
            }
          }
        } else hovers[i] = Math.max(0, hovers[i] - dt * 1.5);
      });
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const title = phase === 'show'
        ? `기억의 등불 (${stage + 1}/${STAGES.length}) · 등불 순서를 보아 주세요`
        : `기억의 등불 (${stage + 1}/${STAGES.length}) · 순서대로 켜기 (${inputIdx}/${seq.length})`;
      banner(g, title);
      LAMPS.forEach((L, i) => drawTraditionalLantern(g, L, lit === i, phase === 'input' && hintOn && seq[inputIdx] === i, phase === 'input' ? hovers[i] / 0.65 : 0, t));
      rip.draw(g);
      if (msgT > 0) banner(g, msg, H - 56, '#FBF3DF', '#7C4E10', 26);
      else banner(g, phase === 'show' ? '잠시 눈으로 등불 순서를 따라가 보세요' : '순서대로 등불 위에 손을 올려 불을 밝혀 주세요', H - 54, 'rgba(252,249,242,.94)', '#44403C', 23);
      if (phase === 'input') vision.drawHands(g);
    },
    result() {
      return {
        summary: `기억의 등불 ${STAGES.length}단계 순서 기억 완료`,
        detail: `• 영역: 인지 (작업기억 · 순서 인지 · 집중력)\n• 완료 단계: ${STAGES.length}단계 모두 완료`
      };
    }
  };
}

function createStretch({ speed, mode, vision }) {
  const MOVES = [
    { id: 'both_up',  name: '양손 천천히 만세',   say: '숨을 크게 들이마시며 두 손을 편한 높이까지 올려 보세요.' },
    { id: 'open',     name: '가슴 활짝 펴기',     say: '양팔을 옆으로 활짝 펴서 가슴을 시원하게 열어 주세요.' },
    { id: 'right_up', name: '오른팔 하늘로 쭉',   say: '오른팔을 편한 높이까지 천천히 올려 보세요.' },
    { id: 'left_up',  name: '왼팔 하늘로 쭉',     say: '이번엔 왼팔을 천천히 하늘로 올려 보세요.' },
    { id: 'clap',     name: '신나게 박수 치기',   say: '앞에서 두 손을 모아 리듬에 맞춰 박수를 쳐 볼까요?' },
    { id: 'tilt',     name: '어깨 좌우 기울기',   say: '어깨 힘을 빼고 상체를 옆으로 부드럽게 기울여 보세요.' }
  ];
  const HOLD = mode === 'group' ? (speed === 'slow' ? 5.0 : 3.8) : (speed === 'slow' ? 2.4 : 1.8);
  const rip = new GoldRipples();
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
      rip.update(dt);
      if (restT > 0) { restT -= dt; if (restT <= 0) { idx++; announce(); } return; }
      const ok = mode === 'group' ? true : vision.checkStretch(MOVES[idx].id);
      if (ok) hold += dt; else hold = Math.max(0, hold - dt * 0.4);
      if (hold >= HOLD) {
        restT = 1.6; sfx.ok(); rip.add(250, 355, 160);
        speak('참 잘하셨습니다. 숨을 천천히 내쉬어 주세요.', { priority: true });
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const m = MOVES[Math.min(idx, MOVES.length - 1)];
      banner(g, `AI 건강체조 (${Math.min(idx + 1, MOVES.length)}/${MOVES.length}) · ${m.name}`);

      const cx = 240, cy = 360;
      rr(g, cx - 185, cy - 185, 370, 370, 24);
      g.fillStyle = 'rgba(252,249,242,.95)'; g.fill();
      g.strokeStyle = restT > 0 ? '#15803D' : '#14453D'; g.lineWidth = 6; g.stroke();
      rr(g, cx - 177, cy - 177, 354, 354, 18);
      g.strokeStyle = 'rgba(200,155,60,.6)'; g.lineWidth = 2; g.stroke();

      drawStretchGuide(g, m.id, cx, cy - 34, t);
      g.font = '900 28px "Noto Serif KR","Noto Sans KR",serif'; g.fillStyle = '#14453D'; g.textAlign = 'center';
      g.fillText(m.name, cx, cy + 96);

      const p = Math.min(1, hold / HOLD);
      rr(g, cx - 140, cy + 126, 280, 24, 12); g.fillStyle = '#E5DFD0'; g.fill();
      if (p > 0.02) { rr(g, cx - 140, cy + 126, 280 * p, 24, 12); g.fillStyle = '#15803D'; g.fill(); }

      rip.draw(g);
      if (restT > 0) banner(g, '참 잘하셨습니다 · 잠깐 숨을 고르세요', H - 62, '#EBF4F1', '#14453D', 30);
      else banner(g, mode === 'group' ? '어르신 모두 함께 천천히 따라 해 보세요' : m.say, H - 58, 'rgba(252,249,242,.95)', '#44403C', 23);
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
