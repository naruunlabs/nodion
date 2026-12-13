

const NAMES = ['log', 'bat0', 'bat1', 'bat2', 'rock', 'gem', 'bush', 'car', 'car2', 'finish', 'title_escape', 'title_jumprace', 'board', 'wall', 'title_break', 'title_wall', 'card_break', 'card_jumprace', 'card_wall', 'card_escape'];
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
