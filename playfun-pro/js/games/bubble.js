

import { spr, put } from '../sprites.js';
import { CAM } from '../ui.js';
import { C, base, PCOL, txt, skeleton, hudBar, helpRow, laneBg, fmtTime, glass, clamp, lerp, Pops, Shards, FX } from '../ui.js';
import { CAM_W, CAM_H } from '../pose.js';

const DUR = 45;
const COLORS = [
  { name: 'pink',   hi: '#FBCFE8', mid: '#F472B6', lo: '#BE185D', glow: '#F472B6' },
  { name: 'cyan',   hi: '#CFFAFE', mid: '#22D3EE', lo: '#0E7490', glow: '#22D3EE' },
  { name: 'lime',   hi: '#ECFCCB', mid: '#84CC16', lo: '#3F6212', glow: '#A3E635' },
  { name: 'amber',  hi: '#FEF3C7', mid: '#FB923C', lo: '#C2410C', glow: '#FB923C' },
  { name: 'violet', hi: '#EDE9FE', mid: '#A78BFA', lo: '#6D28D9', glow: '#C084FC' }
];
const ZONES = { solo: [0.12, 0.88], first: [0.07, 0.44], second: [0.56, 0.93] };

function handPoints(P) {
  const out = [];
  for (const [wi, ii, ei] of [[15, 19, 13], [16, 20, 14]]) {
    const w = P[wi];
    if (!w || (w.v ?? 1) < 0.35) continue;
    const idx = P[ii], el = P[ei];
    let x = w.x, y = w.y;
    if (idx && (idx.v ?? 1) > 0.4 && Math.hypot(idx.x - w.x, idx.y - w.y) < 120) {
      x = w.x + (idx.x - w.x) * 0.55; y = w.y + (idx.y - w.y) * 0.55;
    } else if (el) {
      x = w.x + (w.x - el.x) * 0.22; y = w.y + (w.y - el.y) * 0.22;
    }
    out.push({ x, y, side: wi === 15 ? 'L' : 'R' });
  }
  return out;
}

export default {
  id: 'bubble', en: 'BUBBLE POP', name: '버블 팡팡', how: '양손으로 버블과 별을 팡팡 터뜨려요', tint: '#4A1259',
  hint: '양손으로 버블 터뜨리기 · 황금별 +3 · 가시폭탄은 피해요 · 45초',
  create(env) {
    const two = env.slots.length === 2;
    const zoneOf = s => env.solo ? ZONES.solo : (s === env.slots[0] ? ZONES.first : ZONES.second);
    const S = {};
    for (const s of env.slots) S[s] = { score: 0, popped: 0, stars: 0, bombs: 0, combo: 0, best: 0, items: [], flash: 0, nextMega: 18 };
    const pops = new Pops(), shards = new Shards(), fx = new FX();
    let el = 0, spawnT = 0.25, seq = 0;
    const self = { done: false, S, get hurry() { return el >= DUR - 10; } };

    const toScr = (s) => {
      const L = env.lane(s), [x0, x1] = env.region(s), k = L.h / CAM_H, cx = (x0 + x1) / 2;
      return { x: x => L.x + L.w / 2 + (x - cx) * k, y: y => L.y + y * k, k };
    };

    function spawnItem(s, forcedKind = null) {
      const [a, b] = zoneOf(s);
      const fever = el >= DUR - 10;
      const r = Math.random();
      const kind = forcedKind || (r < (fever ? 0.24 : 0.14) ? 'gold' : r < (fever ? 0.34 : 0.28) ? 'bomb' : 'normal');
      const col = COLORS[seq++ % COLORS.length];
      const rad = kind === 'mega' ? 92 : kind === 'gold' ? 54 : kind === 'bomb' ? 50 : (46 + Math.random() * 14);
      const x = CAM_W * (a + 0.05 + Math.random() * (b - a - 0.1));
      const vy = kind === 'mega' ? -(55 + Math.random() * 20)
        : kind === 'gold' ? -(145 + Math.random() * 45)
        : -(95 + Math.random() * 65) * (fever ? 1.18 : 1);
      S[s].items.push({
        kind, col, x, baseX: x, y: CAM_H + rad + 10, r: rad, vy,
        swayA: kind === 'mega' ? 18 : 22 + Math.random() * 26,
        swayF: 1.5 + Math.random() * 1.4, ph: Math.random() * 6.28,
        hp: kind === 'mega' ? 3 : 1, maxHp: kind === 'mega' ? 3 : 1,
        cd: 0, age: 0, pulse: 0
      });
    }

    for (const s of env.slots) {
      for (let i = 0; i < 2; i++) {
        spawnItem(s, 'normal');
        S[s].items[i].y = CAM_H * (0.58 + i * 0.18);
      }
    }

    function popItem(s, idx) {
      const st = S[s], it = st.items[idx], M = toScr(s), L = env.lane(s);
      const X = M.x(it.x), Y = M.y(it.y);
      if (it.kind === 'bomb') {
        st.items.splice(idx, 1);
        st.score = Math.max(0, st.score - 2);
        st.combo = 0; st.bombs++;
        env.snd.bad();
        pops.add('-2', X, Y - 20, C.miss, 52);
        shards.burst(X, Y, ['#EF4444', '#1F2937', '#F97316', '#FFFFFF'], 24, 520, 1.1);
        fx.wave(X, Y, 140, C.miss, 0.4, 12);
        fx.edge(L, C.miss, 0.35);
        fx.shake(s, 11, 0.3);
        return;
      }
      if (it.hp > 1) {
        it.hp--; it.cd = 0.28; it.pulse = 0.25;
        env.snd.hit();
        fx.wave(X, Y, 110, '#FACC15', 0.3, 8);
        shards.burst(X, Y, ['#FACC15', '#FFFFFF', '#F472B6'], 12, 360, 0.8);
        pops.add('팡!', X, Y - 50, '#FDE047', 42);
        return;
      }
      st.items.splice(idx, 1);
      const pts = it.kind === 'mega' ? 5 : it.kind === 'gold' ? 3 : 1;
      st.score += pts; st.popped++;
      if (it.kind === 'gold' || it.kind === 'mega') st.stars++;
      st.combo++; st.best = Math.max(st.best, st.combo);
      st.flash = 0.14;
      const bonus = st.combo % 5 === 0;
      if (bonus) st.score += 3;
      const bits = it.kind === 'gold' ? ['#FEF08A', '#FACC15', '#FFFFFF', '#FB923C']
        : it.kind === 'mega' ? ['#F472B6', '#22D3EE', '#FACC15', '#A3E635', '#FFFFFF']
        : [it.col.hi, it.col.mid, '#FFFFFF'];
      shards.burst(X, Y, bits, it.kind === 'mega' ? 40 : it.kind === 'gold' ? 28 : 18, it.kind === 'mega' ? 680 : 480, it.kind === 'mega' ? 1.35 : 1.0);
      fx.wave(X, Y, it.r * M.k * 2.1, it.kind === 'gold' ? '#FACC15' : it.col.glow, 0.4, 10);
      fx.glow(X, Y, it.r * M.k * 1.9, it.kind === 'gold' ? '#FACC15' : it.col.glow, 0.28);
      if (it.kind === 'mega') {
        fx.shake(s, 10, 0.3); fx.edge(L, '#FACC15', 0.45);
        pops.add('+5', X, Y - 30, '#FACC15', 70); env.snd.big();
      } else if (it.kind === 'gold') {
        pops.add('+3', X, Y - 24, '#FACC15', 56); env.snd.coin();
      } else {
        pops.add('+1', X, Y - 20, it.col.hi, 46); env.snd.ok();
      }
      if (bonus) {
        pops.add(st.combo + '연속! +3', L.x + L.w / 2, 230, '#A3E635', two ? 48 : 62);
        fx.edge(L, C.lime, 0.35); env.snd.big();
      }
    }

    self.update = (dt) => {
      el += dt;
      pops.update(dt); shards.update(dt); fx.update(dt);
      const fever = el >= DUR - 10;
      spawnT -= dt;
      if (spawnT <= 0 && el < DUR - 1.5) {
        for (const s of env.slots) {
          const maxN = fever ? 7 : 5;
          if (S[s].items.length < maxN) spawnItem(s);
        }
        spawnT = fever ? 0.46 : lerp(0.82, 0.62, el / DUR);
      }
      for (const s of env.slots) {
        const st = S[s];
        st.flash = Math.max(0, st.flash - dt);
        if (el >= st.nextMega && el < DUR - 5) {
          spawnItem(s, 'mega');
          st.nextMega += 16;
        }
        for (let i = st.items.length - 1; i >= 0; i--) {
          const it = st.items[i];
          it.age += dt;
          it.cd = Math.max(0, it.cd - dt);
          it.pulse = Math.max(0, it.pulse - dt);
          it.y += it.vy * dt;
          it.x = it.baseX + Math.sin(it.age * it.swayF + it.ph) * it.swayA;
          if (it.y < 70 - it.r) st.items.splice(i, 1);
        }
        if (!env.present(s)) continue;
        const pl = env.pl(s); if (!pl.P) continue;
        const hands = handPoints(pl.P);
        const reach = Math.max(36, pl.torso * 0.28);
        for (let i = st.items.length - 1; i >= 0; i--) {
          const it = st.items[i];
          if (it.cd > 0) continue;
          const hitR = it.r + (it.kind === 'bomb' ? reach * 0.45 : reach);
          for (const h of hands) {
            if (Math.hypot(h.x - it.x, h.y - it.y) < hitR) {
              popItem(s, i);
              break;
            }
          }
        }
      }
      if (el >= DUR) { el = DUR; self.done = true; }
    };

    function drawStar(g, r) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const rad = i % 2 === 0 ? r : r * 0.45;
        i ? g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.closePath();
    }

    function drawItem(g, X, Y, R, it) {
      g.save();
      const wobbleX = 1 + Math.sin(it.age * 5.2 + it.ph) * 0.05 + (it.pulse > 0 ? 0.16 : 0);
      const wobbleY = 1 - Math.sin(it.age * 5.2 + it.ph) * 0.05 + (it.pulse > 0 ? 0.16 : 0);
      g.translate(X, Y); g.scale(wobbleX, wobbleY);
      const asset = it.kind === 'gold' ? 'orb_star' : it.kind === 'bomb' ? 'orb_bomb' :
        it.kind === 'mega' ? 'orb_pink' : (it.col.name === 'pink' || it.col.name === 'violet') ? 'orb_pink' : 'orb_blue';
      const icon = spr(asset);
      if (icon) {
        if (it.kind === 'mega') {
          g.shadowColor = '#ffe95b'; g.shadowBlur = 18;
          put(g, icon, 0, 0, R*2);
          g.shadowBlur = 0;
          put(g, spr('star'), 0, 0, R*1.28);
          txt(g, String(it.hp), 0, 3, { size: 44, w: 900, color: '#241046', align:'center', base:'middle' });
          txt(g, '연타!', 0, -R*0.66, { size: 22, w: 900, color:'#fff', align:'center', base:'middle' });
        } else put(g, icon, 0, 0, R*2);
        g.restore(); return;
      }

      if (it.kind === 'bomb') {

        g.beginPath(); g.arc(0, 0, R * 1.12, 0, Math.PI * 2);
        g.strokeStyle = 'rgba(239,68,68,.8)'; g.lineWidth = 4; g.setLineDash([7, 6]); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#1E293B'; g.strokeStyle = '#EF4444'; g.lineWidth = 4;
        g.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8 + it.age * 1.1;
          const rr = i % 2 === 0 ? R * 1.05 : R * 0.78;
          i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath(); g.fill(); g.stroke();
        const gr = g.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.1, 0, 0, R * 0.8);
        gr.addColorStop(0, '#475569'); gr.addColorStop(1, '#0F172A');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.72, 0, Math.PI * 2); g.fill();

        g.strokeStyle = '#FCA5A5'; g.lineWidth = Math.max(4, R * 0.13); g.lineCap = 'round';
        g.beginPath(); g.moveTo(-R * 0.26, -R * 0.26); g.lineTo(R * 0.26, R * 0.26); g.moveTo(R * 0.26, -R * 0.26); g.lineTo(-R * 0.26, R * 0.26); g.stroke();
        g.restore(); return;
      }

      if (it.kind === 'mega') {

        const gr = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
        gr.addColorStop(0, 'rgba(255,255,255,.92)');
        gr.addColorStop(0.35, 'rgba(244,114,182,.65)');
        gr.addColorStop(0.7, 'rgba(34,211,238,.62)');
        gr.addColorStop(1, 'rgba(250,204,21,.88)');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.stroke();

        drawStar(g, R * 0.44); g.fillStyle = '#FACC15'; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.stroke();
        txt(g, String(it.hp), 0, 2, { size: Math.round(R * 0.48), w: 900, num: true, color: '#2B1500', align: 'center', base: 'middle' });
        txt(g, '연타!', 0, -R * 0.62, { size: 18, w: 900, color: '#FFFFFF', align: 'center', base: 'middle' });
        g.restore(); return;
      }

      if (it.kind === 'gold') {

        g.shadowColor = '#FACC15'; g.shadowBlur = 22;
        const gr = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.08, 0, 0, R);
        gr.addColorStop(0, 'rgba(255,255,230,.95)');
        gr.addColorStop(0.5, 'rgba(250,204,21,.55)');
        gr.addColorStop(1, 'rgba(234,179,8,.92)');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = '#FEF08A'; g.lineWidth = 4.5; g.stroke();
        g.save(); g.rotate(it.age * 1.4);
        drawStar(g, R * 0.56); g.fillStyle = '#FEF08A'; g.fill(); g.strokeStyle = '#B45309'; g.lineWidth = 2.5; g.stroke();
        g.restore();
      } else {

        const gr = g.createRadialGradient(-R * 0.32, -R * 0.32, R * 0.08, 0, 0, R);
        gr.addColorStop(0, 'rgba(255,255,255,.88)');
        gr.addColorStop(0.35, it.col.mid + '77');
        gr.addColorStop(0.82, it.col.mid + 'AA');
        gr.addColorStop(1, it.col.lo + 'EE');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = 3.5; g.stroke();
      }

      g.fillStyle = 'rgba(255,255,255,.78)';
      g.beginPath(); g.ellipse(-R * 0.32, -R * 0.32, R * 0.24, R * 0.13, -0.65, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(-R * 0.12, -R * 0.52, R * 0.07, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    self.draw = (g) => {
      base(g);
      const fever = el >= DUR - 10;
      for (const s of env.slots) {
        const L = env.lane(s), st = S[s], M = toScr(s);
        g.save(); g.beginPath(); g.rect(L.x, L.y, L.w, L.h); g.clip();
        laneBg(g, L, fever ? '#581C87' : this.tint);
        const scene = spr('card_bubble');
        if (scene) {
          g.save();
          const width = L.h * scene.width / scene.height;
          g.globalAlpha = CAM.on ? 0.10 : 0.44;
          g.drawImage(scene, L.x + (L.w - width) / 2, L.y, width, L.h);
          g.restore();
        }
        const o = fx.off(s); g.translate(o.x, o.y);
        const m = env.present(s) ? env.map(s) : null;
        if (m) {
          skeleton(g, m.P, PCOL[s], { alpha: 0.85, flash: st.flash });

          for (const h of handPoints(m.P)) {
            g.save();
            g.beginPath(); g.arc(h.x, h.y, 26, 0, Math.PI * 2);
            g.fillStyle = PCOL[s] + '44'; g.fill();
            g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.stroke();
            g.beginPath(); g.arc(h.x, h.y, 34 + Math.sin(el * 10) * 3, 0, Math.PI * 2);
            g.strokeStyle = PCOL[s]; g.lineWidth = 2.5; g.stroke();
            g.restore();
          }
        } else {
          txt(g, '발판 위로 돌아와 주세요', L.x + L.w / 2, L.y + L.h / 2, { size: 28, color: C.muted, align: 'center' });
        }
        for (const it of st.items) drawItem(g, M.x(it.x), M.y(it.y), it.r * M.k, it);
        if (fever) {
          txt(g, 'FEVER TIME!', L.x + L.w / 2, 132, { size: 28, w: 900, num: true, color: '#FDE047', align: 'center', ls: 2 });
        }
        g.restore();
        glass(g, L.x + 24, L.y + L.h - 154, 180, 78, 14);
        txt(g, st.combo, L.x + 44, L.y + L.h - 98, { size: 46, w: 800, num: true });
        txt(g, 'COMBO', L.x + 108, L.y + L.h - 102, { size: 14, w: 800, num: true, color: C.muted, ls: 2 });
      }
      fx.drawGlow(g); fx.drawWaves(g); fx.drawEdges(g);
      if (two) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(639, 96, 2, 560); }
      shards.draw(g); pops.draw(g);
      const sc = {}, extra = {};
      for (const s of env.slots) { sc[s] = S[s].score; extra[s] = S[s].combo >= 3 ? S[s].combo + '연속!' : S[s].popped + '개'; }
      hudBar(g, { label: '버블 팡팡', timer: fmtTime(DUR - el), slots: env.slots, scores: sc, extra, labelColor: '#F472B6' });
      helpRow(g, [['버블 ', '양손 터치 +1'], ['황금별 ', '+3'], ['대왕 버블 ', '3번 연타 +5'], ['가시폭탄 ', '피하기']], 652);
    };

    self.result = () => {
      const cards = {}, record = {};
      for (const s of env.slots) {
        const st = S[s];
        cards[s] = {
          big: String(st.score), unit: '점',
          stars: st.score >= 45 ? 3 : st.score >= 28 ? 2 : st.score >= 12 ? 1 : 0,
          rows: [['터뜨린 버블', st.popped + '개'], ['최고 연속', st.best], ['황금별 · 폭탄', st.stars + '개 · ' + st.bombs + '번']]
        };
        record[s] = { score: st.score, text: st.score + '점' };
      }
      let winner = null;
      if (two) { const [a, b] = env.slots; if (S[a].score !== S[b].score) winner = S[a].score > S[b].score ? a : b; }
      return { winner, title: two ? '무승부' : '버블 팡팡 끝!', cards, record };
    };
    return self;
  }
};
