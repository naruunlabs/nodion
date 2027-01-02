

const NAMES = ['card_bubble','title_bubble','orb_blue','orb_pink','orb_star','orb_bomb',
  'card_keeper','title_keeper','foot_ball','foot_gold','mitt_blue','mitt_red', 'log', 'bat0', 'bat1', 'bat2', 'rock', 'gem', 'bush', 'car', 'car2', 'finish', 'title_escape', 'title_jumprace', 'board', 'wall', 'title_break', 'title_wall', 'card_break', 'card_jumprace', 'card_wall', 'card_escape',
  'num', 'w_win', 'w_goal', 'w_pass', 'w_streak', 'w_draw', 'w_end', 'w_go', 'w_miss', 'w_new', 'plank', 'star', 'trophy', 'bricks', 'plate_p1', 'plate_p2', 'plate_time', 'road'];
const IMG = {};
for (const n of NAMES) {
  const i = new Image();
  i.src = './img/arcade/' + n + '.webp';
  i.decode().then(() => { IMG[n] = i; }).catch(() => {});
}
export const spr = n => IMG[n] || null;

export function put(g, i, x, y, w, h = i ? w * i.height / i.width : 0) { if (i) g.drawImage(i, x - w / 2, y - h / 2, w, h); }

export function slice3(g, i, x, y, w, h, l, r) {
  const k = h / i.height, sl = i.width * l, sr = i.width * r, sm = i.width - sl - sr;
  const dl = Math.min(sl * k, w * 0.4), dr = Math.min(sr * k, w * 0.3), x0 = x - w / 2, y0 = y - h / 2;
  g.drawImage(i, sl, 0, sm, i.height, x0 + dl - 0.5, y0, w - dl - dr + 1, h);
  g.drawImage(i, 0, 0, sl, i.height, x0, y0, dl, h);
  g.drawImage(i, i.width - sr, 0, sr, i.height, x0 + w - dr, y0, dr, h);
}

const NUM = { 0: [0, 134], 1: [138, 115], 2: [257, 129], 3: [390, 129], 4: [523, 137], 5: [664, 134], 6: [802, 132], 7: [938, 129], 8: [1071, 134], 9: [1209, 129], '+': [1342, 142], '!': [1488, 91], '.': [1583, 85], '/': [1672, 122] };
export const isNum = s => /^[0-9+!./]+$/.test(s);
export function numW(s, h) { let w = 0; for (const c of String(s)) w += NUM[c][1] * h / 150 * 0.86; return w + h * 0.1; }

export function num(g, s, x, y, h, align = 'center') {
  const i = spr('num'); if (!i) return false;
  const k = h / 150; let px = align === 'left' ? x : x - numW(s, h) / 2;
  for (const c of String(s)) { const [sx, sw] = NUM[c]; g.drawImage(i, sx, 0, sw, 150, px, y - h / 2, sw * k, h); px += sw * k * 0.86; }
  return true;
}

export function toyText(g, text, x, y, h) {
  if (!spr('num')) return false;
  const t = String(text), parts = [];
  const m = t.match(/^(\d+) ?(연속!|COMBO!)(?: (\+\d+))?$/);
  if (isNum(t)) parts.push(t);
  else if (m) { parts.push(m[1], spr('w_streak')); if (m[3]) parts.push(m[3]); }
  else if (t === '완주!') parts.push(spr('w_goal'));
  else if (t === 'OUCH') parts.push(spr('w_miss'));
  else return false;
  const ws = parts.map(p => typeof p === 'string' ? numW(p, h) : p ? h * p.width / p.height : 0);
  let px = x - ws.reduce((a, b) => a + b, 0) / 2;
  parts.forEach((p, i) => { if (typeof p === 'string') num(g, p, px, y, h, 'left'); else put(g, p, px + ws[i] / 2, y, ws[i]); px += ws[i]; });
  return true;
}
