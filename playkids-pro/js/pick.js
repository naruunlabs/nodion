

const BASE = {
  GRAB_S: 0.45,
  LOST_S: 0.8,
  DOWN_S: 0.5,
  START_S: 1.0,
  UP: 0.3,
  UP_SIDE: 1.6,
  JUMP: 190,
  REACH: 250,
  HW: 125, HH: 92,
  PULL: 120,
  OWN_S: 8
};
const MAX = 6, PAD = 14, SLOT = { x: 640, y: 330 };

const STEPS = [['카드에', '손 대기'], ['가운데로', '가져오기'], ['한 손 번쩍!', '놀이 시작']];
const man = i => `<svg viewBox="0 0 90 90" class="ps-man m${i}" aria-hidden="true">
  ${i === 0 ? '<rect class="c" x="62" y="26" width="24" height="17" rx="4"/>' : ''}
  ${i === 1 ? '<rect class="s" x="31" y="37" width="30" height="22" rx="5"/>' : ''}
  <g class="b"><circle cx="40" cy="20" r="11"/><path d="M40 36V56M36 58L32 82M44 58L48 82M32 38L24 58"/></g>
  <path class="arm" d="M48 38L68 38"/>
  ${i === 1 ? '<rect class="c mv" x="56" y="29" width="24" height="17" rx="4"/>' : ''}
</svg>`;

export function createPicker({ games, wrap, vision, art, say, onPut, onGrab, onStart, steps: stepTx = STEPS, opt, size4, size6 }) {
  const PICK = { ...BASE, ...opt }, n = Math.min(MAX, games.length), { w: CW, h: CH, ys } = n <= 4 ? size4 : size6;

  const home = i => ({ x: 640 + (i % 2 ? 1 : -1) * (PICK.REACH + PAD + CW / 2), y: ys[i >> 1] });
  const root = document.createElement('div'); root.className = 'ps-root';
  root.innerHTML = `
    <div class="ps-slot click-ok" id="psSlot"><span>여기에<br>쏙!</span></div>
    ${games.slice(0, n).map((_, i) => `<div class="ps-home" style="left:${home(i).x}px;top:${home(i).y}px;width:${CW}px;height:${CH}px"></div>`).join('')}
    <div id="psCards"></div>
    <div class="ps-go" id="psGo">손을 들고 있으면 시작!</div>
    <svg class="ps-ring" id="psRing" viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" pathLength="100"/></svg>
    <div class="ps-guide">${stepTx.map((s, i) => `<div class="ps-step"><b>${i + 1}</b>${man(i)}<p>${s[0]}<br><em>${s[1]}</em></p></div>`).join('')}</div>`;
  wrap.appendChild(root);
  const $ = s => root.querySelector(s);
  const slotEl = $('#psSlot'), goEl = $('#psGo'), ringEl = $('#psRing'), ringFg = ringEl.querySelector('.fg'), steps = [...root.querySelectorAll('.ps-step')];

  const cards = games.slice(0, n).map((G, i) => {
    const el = document.createElement('div');
    el.className = 'ps-card click-ok'; el.style.cssText = `width:${CW}px;height:${CH}px;--kc:${G.color};--ktc:${G.tc || G.color}`;
    el.innerHTML = `<div class="ps-art">${art(G)}</div><div class="ps-name">${G.name}</div><div class="ps-prog"><i></i></div>`;
    el.onclick = () => { if (!P.held && P.slot !== i) put(i); };
    $('#psCards').appendChild(el);
    return { el, bar: el.querySelector('.ps-prog i'), x: home(i).x, y: home(i).y, s: 1, hov: 0 };
  });
  slotEl.style.width = `${CW * 1.16 + 16}px`; slotEl.style.height = `${CH * 1.16 + 16}px`;
  slotEl.onclick = () => { if (P.slot >= 0) start(); };

  const P = { slot: -1, held: null, upT: 0, upHand: null, own: null, ownT: 0, cards, home, SLOT };
  const mine = k => !P.own || !k || k === P.own;

  const lifted = h => !h.k || (h.rawY ?? h.y) < h.k.sy + h.k.size * 1.2;

  function put(i) {
    P.slot = i; P.held = null; P.upT = 0;
    onPut(SLOT); say(games[i]);
  }
  function start() { const i = P.slot; reset(); onStart(i, SLOT); }
  function reset() {
    P.slot = -1; P.held = null; P.upT = 0; P.upHand = null; P.own = null;
    cards.forEach((c, i) => { c.x = home(i).x; c.y = home(i).y; c.s = 1; c.hov = 0; });
    render();
  }
  const overHome = (h, i) => Math.abs(h.x - home(i).x) < CW / 2 + PAD && Math.abs(h.y - home(i).y) < CH / 2 + PAD;

  function raised() {
    for (const L of vision.persons) {
      if (!mine(L.k)) continue;
      const sw = Math.hypot(L[11].x - L[12].x, L[11].y - L[12].y); if (sw < 20) continue;
      const cx = (L[11].x + L[12].x) / 2;
      for (const wi of [15, 16]) {
        const r = L[wi], w = { x: r.x, y: vision.mapY ? vision.mapY(r.y, L.k) : r.y, v: r.v };
        if ((w.v ?? 1) < 0.5 || w.y > L[0].y - PICK.UP * sw || Math.abs(w.x - cx) > PICK.UP_SIDE * sw) continue;
        if (cards.some((_, i) => i !== P.slot && overHome(w, i))) continue;
        return w;
      }
    }
    return null;
  }

  function update(dt, active) {
    if (P.own && ((P.ownT -= dt) <= 0 || !vision.persons.some(L => L.k === P.own))) P.own = null;
    const hs = active ? vision.hands().filter(h => mine(h.k)) : [], many = vision.persons.length > 1;
    const H = P.held;
    if (!active) { P.held = null; P.upT = 0; P.upHand = null; cards.forEach(c => { c.hov = 0; }); }
    else if (H) {
      let best = null, bd = PICK.JUMP;
      for (const h of hs) { const d = Math.hypot(h.x - H.x, h.y - H.y); if (d < bd) { bd = d; best = h; } }
      if (best) {
        H.x = best.x; H.y = best.y; H.lost = 0; P.ownT = PICK.OWN_S;
        const L = vision.persons[best.p], hip = L ? (L[23].y + L[24].y) / 2 : 1e9;
        H.down = (best.rawY ?? best.y) > hip && !overHome(best, H.i) ? H.down + dt : 0;
      } else H.lost += dt;
      const hx = home(H.i).x, pull = (H.x - hx) * Math.sign(SLOT.x - hx);
      if ((Math.abs(H.x - SLOT.x) < PICK.HW && Math.abs(H.y - SLOT.y) < PICK.HH) || (many && pull > PICK.PULL)) put(H.i);
      else if (H.lost > PICK.LOST_S || H.down > PICK.DOWN_S) P.held = null;
      P.upT = 0; P.upHand = null;
    } else {
      P.upHand = P.slot >= 0 ? raised() : null;
      P.upT = P.upHand ? P.upT + dt : Math.max(0, P.upT - dt * 2);
      if (P.upT >= PICK.START_S) { start(); return; }
      for (let i = 0; i < n; i++) {
        const c = cards[i], h = i === P.slot || P.upHand ? null : hs.find(q => lifted(q) && overHome(q, i));
        c.hov = h ? c.hov + dt : Math.max(0, c.hov - dt * 2.2);
        if (h && c.hov >= PICK.GRAB_S) { P.held = { i, x: h.x, y: h.y, lost: 0, down: 0 }; P.own = h.k || null; P.ownT = PICK.OWN_S; cards.forEach(q => { q.hov = 0; }); onGrab(); break; }
      }
    }

    cards.forEach((c, i) => {
      const on = P.held?.i === i, to = on ? P.held : i === P.slot ? SLOT : home(i), k = Math.min(1, dt * (on ? 22 : 11));
      c.x += (to.x - c.x) * k; c.y += (to.y - c.y) * k;
      c.s += ((on ? 1.08 : i === P.slot ? 1.16 : 1) - c.s) * k;
    });
    render(active);
  }

  function render(active) {
    cards.forEach((c, i) => {
      const on = P.held?.i === i;
      c.el.style.transform = `translate(${c.x - CW / 2}px,${c.y - CH / 2}px) scale(${c.s}) rotate(${on ? -3 : 0}deg)`;
      c.el.classList.toggle('held', on); c.el.classList.toggle('inslot', i === P.slot); c.el.classList.toggle('hov', c.hov > 0.05);
      c.bar.style.width = `${Math.min(1, c.hov / PICK.GRAB_S) * 100}%`;
    });
    slotEl.classList.toggle('want', !!P.held); slotEl.classList.toggle('full', P.slot >= 0);
    const k = Math.min(1, P.upT / PICK.START_S);
    goEl.classList.toggle('on', k > 0);
    ringEl.style.display = k > 0 && P.upHand ? 'block' : 'none';
    if (P.upHand) { ringEl.style.left = P.upHand.x + 'px'; ringEl.style.top = P.upHand.y + 'px'; }
    ringFg.style.strokeDasharray = `${k * 100} 100`;
    slotEl.style.setProperty('--k', k);
    const now = !active ? -1 : P.held ? 1 : P.slot >= 0 ? 2 : 0;
    steps.forEach((el, i) => { el.classList.toggle('on', i === now); el.classList.toggle('done', i < now); });
  }
  reset();
  return { update, reset, state: P };
}
