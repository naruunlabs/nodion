

import { spr, put } from '../sprites.js';
import { CAM } from '../ui.js';
import { C, base, PCOL, txt, skeleton, hudBar, helpRow, fmtTime, clamp, lerp, Pops, Shards, FX } from '../ui.js';
import { CAM_W, CAM_H } from '../pose.js';

const DUR = 45;
const TT0 = 1.65, TT1 = 1.15;
const GAP0 = 2.05, GAP1 = 1.45;
const SPOTS = [
  { id: 'TL', nx: -0.34, ny: 0.28, label: '왼쪽 위!' },
  { id: 'TR', nx:  0.34, ny: 0.28, label: '오른쪽 위!' },
  { id: 'TC', nx:  0.00, ny: 0.22, label: '머리 위!' },
  { id: 'ML', nx: -0.36, ny: 0.48, label: '왼쪽!' },
  { id: 'MR', nx:  0.36, ny: 0.48, label: '오른쪽!' }
];

function guardPoints(P) {
  const pts = [];

  for (const [wi, ii, ei] of [[15, 19, 13], [16, 20, 14]]) {
    const w = P[wi];
    if (w && (w.v ?? 1) > 0.35) {
      const idx = P[ii], el = P[ei];
      let x = w.x, y = w.y;
      if (idx && (idx.v ?? 1) > 0.4 && Math.hypot(idx.x - w.x, idx.y - w.y) < 120) {
        x = w.x + (idx.x - w.x) * 0.5; y = w.y + (idx.y - w.y) * 0.5;
      } else if (el) {
        x = w.x + (w.x - el.x) * 0.2; y = w.y + (w.y - el.y) * 0.2;
      }
      pts.push({ x, y, r: 58, hand: true, flip: wi === 16 });
    }
    const e = P[ei];
    if (e && (e.v ?? 1) > 0.35) pts.push({ x: e.x, y: e.y, r: 42, hand: false });
  }
  if (P[11] && P[12]) {
    pts.push({ x: (P[11].x + P[12].x) / 2, y: (P[11].y + P[12].y) / 2, r: 56, hand: false });
  }
  if (P[0] && (P[0].v ?? 1) > 0.4) pts.push({ x: P[0].x, y: P[0].y, r: 42, hand: false });
  return pts;
}

export default {
  id: 'keeper', en: 'SUPER KEEPER', name: '슈퍼 골키퍼', how: '날아오는 축구공을 양손으로 막아내요', tint: '#0F4C3A',
  hint: '날아오는 공을 양손으로 막기 · 황금공 +3 · 45초',
  create(env) {
    const two = env.slots.length === 2;
    const S = {};
    for (const s of env.slots) S[s] = { score: 0, saves: 0, goals: 0, combo: 0, best: 0, balls: [], defl: [], netShake: 0, flash: 0 };
    const pops = new Pops(), shards = new Shards(), fx = new FX();
    let el = 0, next = 1.1, lastSpot = -1, shotNo = 0;
    const self = { done: false, S, get hurry() { return el >= DUR - 10; } };

    function laneGoal(L) {
      const padX = two ? 26 : 120;
      return { x: L.x + padX, y: 112, w: L.w - padX * 2, h: 492 };
    }

    function spawnShot() {
      const k = clamp(el / DUR, 0, 1);
      let idx = Math.floor(Math.random() * SPOTS.length);
      if (idx === lastSpot) idx = (idx + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length;
      lastSpot = idx;
      const sp = SPOTS[idx];
      const gold = shotNo > 2 && Math.random() < (el >= DUR - 10 ? 0.3 : 0.18);
      const tt = lerp(TT0, TT1, k) * (gold ? 0.92 : 1);
      shotNo++;
      for (const s of env.slots) {
        const L = env.lane(s), G = laneGoal(L);
        const tx = G.x + G.w * (0.5 + sp.nx);
        const ty = G.y + G.h * sp.ny;
        S[s].balls.push({
          spot: sp, gold, t: tt, tt, tx, ty,
          ox: L.x + L.w / 2, oy: G.y + G.h * 0.72,
          arc: 65 + Math.random() * 45, spin: (Math.random() < 0.5 ? 1 : -1) * (8 + Math.random() * 6),
          rot: 0, saved: false, done: false
        });
      }
      next = lerp(GAP0, GAP1, k);
    }

    function onSave(s, b) {
      const st = S[s], L = env.lane(s);
      b.saved = true; b.done = true;
      const pts = b.gold ? 3 : 1;
      st.score += pts; st.saves++; st.combo++; st.best = Math.max(st.best, st.combo); st.flash = 0.22;
      const bonus = st.combo > 0 && st.combo % 3 === 0;
      if (bonus) st.score += 2;

      const dx = (b.tx - (L.x + L.w / 2)) >= 0 ? 1 : -1;
      st.defl.push({ x: b.tx, y: b.ty, vx: dx * (420 + Math.random() * 180), vy: -460 - Math.random() * 140, rot: b.rot, vr: dx * 16, gold: b.gold, t: 0 });
      shards.burst(b.tx, b.ty, b.gold ? ['#FACC15', '#FEF08A', '#FB923C', '#FFFFFF'] : ['#FFFFFF', '#4ADE80', '#38BDF8'], b.gold ? 34 : 22, 560, 1.15);
      fx.wave(b.tx, b.ty, 160, b.gold ? '#FACC15' : '#4ADE80', 0.42, 12);
      fx.glow(b.tx, b.ty, 150, b.gold ? '#FACC15' : C.lit, 0.3);
      fx.shake(s, b.gold ? 10 : 7, 0.25);
      pops.add(b.gold ? 'SUPER! +3' : 'SAVE! +1', clamp(b.tx, L.x + 144, L.x + L.w - 144), b.ty - 46, b.gold ? '#FACC15' : '#4ADE80', two ? 37 : (b.gold ? 54 : 46));
      if (bonus) {
        pops.add(st.combo + '연속! +2', L.x + L.w / 2, 224, '#FDE047', two ? 46 : 60);
        fx.edge(L, '#4ADE80', 0.35); env.snd.big();
      } else {
        b.gold ? env.snd.coin() : env.snd.hit();
      }
    }

    function onGoal(s, b) {
      const st = S[s], L = env.lane(s);
      b.done = true; st.goals++; st.combo = 0; st.netShake = 0.55;
      env.snd.bad();
      pops.add('GOAL!', clamp(b.tx, L.x + 104, L.x + L.w - 104), b.ty - 30, C.miss, 52);
      fx.wave(b.tx, b.ty, 120, C.miss, 0.35, 10);
      fx.edge(L, C.miss, 0.35);
      fx.shake(s, 9, 0.25);
    }

    self.update = (dt) => {
      el += dt;
      pops.update(dt); shards.update(dt); fx.update(dt);
      next -= dt;
      if (next <= 0 && el < DUR - 1.4) spawnShot();
      for (const s of env.slots) {
        const st = S[s];
        st.flash = Math.max(0, st.flash - dt);
        st.netShake = Math.max(0, st.netShake - dt);
        for (const d of st.defl) { d.t += dt; d.vy += 1400 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; }
        st.defl = st.defl.filter(d => d.t < 0.75);
        const m = env.present(s) ? env.map(s) : null;
        const guards = m ? guardPoints(m.P) : [];
        for (const b of st.balls) {
          b.t -= dt; b.rot += b.spin * dt;
          if (b.done) continue;

          if (b.t <= 0.34 && b.t >= -0.14 && guards.length) {
            const k = clamp(1 - Math.max(0, b.t) / b.tt, 0, 1);
            const bx = lerp(b.ox, b.tx, k);
            const by = lerp(b.oy, b.ty, k) - Math.sin(k * Math.PI) * b.arc;
            for (const gp of guards) {
              const d = Math.hypot(gp.x - b.tx, gp.y - b.ty);
              const d2 = Math.hypot(gp.x - bx, gp.y - by);
              if (Math.min(d, d2) < gp.r + 48) { onSave(s, b); break; }
            }
          }
          if (!b.done && b.t < -0.14) onGoal(s, b);
        }
        st.balls = st.balls.filter(b => !b.done);
      }
      if (el >= DUR) { el = DUR; self.done = true; }
    };

    function drawGoalpost(g, L, G, netShake) {

      const grass = g.createLinearGradient(0, G.y + G.h * 0.58, 0, L.y + L.h);
      grass.addColorStop(0, 'rgba(22,163,74,0)');
      grass.addColorStop(1, 'rgba(21,128,61,.45)');
      g.fillStyle = grass; g.fillRect(L.x, G.y + G.h * 0.58, L.w, L.h);

      const sw = netShake > 0 ? Math.sin(el * 55) * 8 * netShake : 0;
      g.save();
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.5;
      g.beginPath();
      const cols = 10, rows = 7;
      for (let i = 1; i < cols; i++) {
        const x = G.x + G.w * i / cols;
        g.moveTo(x, G.y); g.quadraticCurveTo(x + sw, G.y + G.h * 0.5, x, G.y + G.h);
      }
      for (let j = 1; j < rows; j++) {
        const y = G.y + G.h * j / rows;
        g.moveTo(G.x, y); g.quadraticCurveTo(G.x + G.w * 0.5, y + sw * 0.6, G.x + G.w, y);
      }
      g.stroke();

      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(5,13,24,.75)'; g.lineWidth = 18;
      g.beginPath(); g.moveTo(G.x, G.y + G.h); g.lineTo(G.x, G.y); g.lineTo(G.x + G.w, G.y); g.lineTo(G.x + G.w, G.y + G.h); g.stroke();
      const coat = g.createLinearGradient(G.x,G.y,G.x,G.y+G.h);
      coat.addColorStop(0,'#ffffff'); coat.addColorStop(0.34,'#b2eaff');
      coat.addColorStop(0.38,'#ffffff'); coat.addColorStop(1,'#71a9ef');
      g.strokeStyle = coat; g.lineWidth = 12;
      g.stroke();
      g.restore();
    }

    function drawSoccerBall(g, x, y, r, rot, gold) {
      const icon = spr(gold ? 'foot_gold' : 'foot_ball');
      if (icon) {
        g.save(); g.translate(x, y); g.rotate(rot);
        g.shadowColor = gold ? '#ffb000' : '#071028'; g.shadowBlur = gold ? 18 : 6;
        put(g, icon, 0, 0, r*2); g.restore(); return;
      }
      g.save(); g.translate(x, y);
      if (gold) {
        g.shadowColor = '#FACC15'; g.shadowBlur = r * 0.9;
        const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        gr.addColorStop(0, '#FFFBEB'); gr.addColorStop(0.5, '#FACC15'); gr.addColorStop(1, '#B45309');
        g.fillStyle = gr;
      } else {
        const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.75, '#E2E8F0'); gr.addColorStop(1, '#94A3B8');
        g.fillStyle = gr;
      }
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = gold ? '#FEF08A' : '#0F172A'; g.lineWidth = Math.max(2.5, r * 0.09); g.stroke();

      g.save(); g.beginPath(); g.arc(0, 0, r * 0.95, 0, Math.PI * 2); g.clip();
      g.rotate(rot);
      const pent = (cx, cy, pr) => {
        g.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          i ? g.lineTo(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr) : g.moveTo(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr);
        }
        g.closePath(); g.fill();
      };
      g.fillStyle = gold ? '#92400E' : '#1E293B';
      pent(0, 0, r * 0.34);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        pent(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, r * 0.28);
      }
      g.restore();

      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(-r * 0.32, -r * 0.32, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    function drawGlove(g, x, y, col, flip) {
      const icon = spr(col === PCOL.p1 ? 'mitt_blue' : 'mitt_red');
      if (icon) {
        g.save(); g.translate(x,y); g.scale(flip ? -1 : 1,1); g.rotate(-0.14);
        put(g, icon, 0, 0, 82); g.restore(); return;
      }
      g.save(); g.translate(x, y);
      g.shadowColor = col; g.shadowBlur = 14;
      g.fillStyle = col; g.strokeStyle = '#FFFFFF'; g.lineWidth = 4;
      g.beginPath(); g.roundRect(-24, -26, 48, 50, 18); g.fill(); g.stroke();
      g.shadowBlur = 0;
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.roundRect(-14, -14, 28, 22, 8); g.fill();
      g.restore();
    }

    self.draw = (g) => {
      base(g);
      for (const s of env.slots) {
        const L = env.lane(s), st = S[s], G = laneGoal(L);
        g.save(); g.beginPath(); g.rect(L.x, L.y, L.w, L.h); g.clip();
        const o = fx.off(s); g.translate(o.x, o.y);
        const scene = spr('card_keeper');
        if (scene) {
          g.save();
          const width = L.h * scene.width / scene.height;
          g.globalAlpha = CAM.on ? 0.10 : 0.44;
          g.drawImage(scene, L.x + (L.w - width) / 2, L.y, width, L.h);
          g.restore();
        }
        drawGoalpost(g, L, G, st.netShake);

        const m = env.present(s) ? env.map(s) : null;
        if (m) {
          skeleton(g, m.P, PCOL[s], { alpha: 0.85, flash: st.flash });
          for (const gp of guardPoints(m.P)) if (gp.hand) drawGlove(g, gp.x, gp.y, PCOL[s], gp.flip);
        } else {
          txt(g, '골대 앞에 서 주세요', L.x + L.w / 2, L.y + L.h / 2, { size: 28, color: C.muted, align: 'center' });
        }

        for (const b of st.balls) {
          const p = clamp(1 - b.t / b.tt, 0, 1.15);
          const k = clamp(p, 0, 1);

          const ringR = lerp(74, 44, k);
          g.save();
          g.beginPath(); g.arc(b.tx, b.ty, ringR, 0, Math.PI * 2);
          g.strokeStyle = b.gold ? '#FACC15' : (b.t <= 0.35 ? '#4ADE80' : '#FFFFFF');
          g.lineWidth = b.t <= 0.35 ? 7 : 4;
          g.globalAlpha = 0.85; g.stroke();

          g.beginPath();
          g.moveTo(b.tx - 12, b.ty); g.lineTo(b.tx + 12, b.ty);
          g.moveTo(b.tx, b.ty - 12); g.lineTo(b.tx, b.ty + 12);
          g.stroke();
          if (b.t > 0.35) txt(g, b.spot.label, b.tx, b.ty - ringR - 14, { size: 20, w: 900, color: b.gold ? '#FDE047' : '#FFFFFF', align: 'center' });
          g.restore();

          const bx = lerp(b.ox, b.tx, p);
          const by = lerp(b.oy, b.ty, p) - Math.sin(clamp(p, 0, 1) * Math.PI) * b.arc;
          const br = lerp(14, 48, Math.pow(clamp(p, 0, 1.1), 1.35));

          if (b.gold) {
            g.save(); g.globalAlpha = 0.45;
            const bx0 = lerp(b.ox, b.tx, Math.max(0, p - 0.12));
            const by0 = lerp(b.oy, b.ty, Math.max(0, p - 0.12)) - Math.sin(Math.max(0, p - 0.12) * Math.PI) * b.arc;
            g.strokeStyle = '#FB923C'; g.lineWidth = br * 1.1; g.lineCap = 'round';
            g.beginPath(); g.moveTo(bx0, by0); g.lineTo(bx, by); g.stroke();
            g.restore();
          }
          drawSoccerBall(g, bx, by, br, b.rot, b.gold);
        }

        for (const d of st.defl) {
          g.save(); g.globalAlpha = Math.max(0, 1 - d.t / 0.75);
          drawSoccerBall(g, d.x, d.y, 44 * (1 - d.t * 0.4), d.rot, d.gold);
          g.restore();
        }
        g.restore();
      }
      fx.drawGlow(g); fx.drawWaves(g); fx.drawEdges(g);
      if (two) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(639, 96, 2, 560); }
      shards.draw(g); pops.draw(g);
      const sc = {}, extra = {};
      for (const s of env.slots) { sc[s] = S[s].score; extra[s] = S[s].combo >= 2 ? S[s].combo + '연속!' : '세이브 ' + S[s].saves; }
      hudBar(g, { label: '슈퍼 골키퍼', timer: fmtTime(DUR - el), slots: env.slots, scores: sc, extra, labelColor: '#84CC16' });
      helpRow(g, [['축구공 ', '양손으로 막기 +1'], ['황금 불꽃공 ', '+3'], ['3연속 세이브 ', '보너스 +2']], 652);
    };

    self.result = () => {
      const cards = {}, record = {};
      for (const s of env.slots) {
        const st = S[s];
        const tot = st.saves + st.goals;
        cards[s] = {
          big: String(st.score), unit: '점',
          stars: st.score >= 24 ? 3 : st.score >= 15 ? 2 : st.score >= 6 ? 1 : 0,
          rows: [['선방률', st.saves + ' / ' + tot], ['최고 연속', st.best + '회']]
        };
        record[s] = { score: st.score, text: st.score + '점' };
      }
      let winner = null;
      if (two) { const [a, b] = env.slots; if (S[a].score !== S[b].score) winner = S[a].score > S[b].score ? a : b; }
      return { winner, title: two ? '무승부' : '슈퍼 골키퍼 끝!', cards, record };
    };
    return self;
  }
};
