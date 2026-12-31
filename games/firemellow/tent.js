// 바닷가 텐트 그림: 말뚝 수(0~4)마다 한 장. 규칙은 trip-core.js, 그리는 차례(불 뒤)는 weather.js 가 부른다. 자리는 불(cx, cy)에서 U 단위
window.TentView = class {
  constructor() { this.im = []; this.pg = null; this.k = -1; this.a = 0; this.f = 1; }
  img(k, v) { return this.im[k * 2 + v] ||= Object.assign(new Image(), { src: `img/tent${k}_${v}.webp` }); }
  early() { for (let k = 0; k < 5; k++) for (const v of [0, 1]) this.img(k, v); this.pg ||= Object.assign(new Image(), { src: 'img/peg.webp' }); }
  // 텐트가 놓이는 곳: 가운데 x, 바닥 y, 폭
  at(g) { return g.W > g.H * 1.05 ? [3.35, -.12, 3.8] : [.72, -.80, 3.0]; }
  peg(i, g) { const [x, y, w] = this.at(g), wide = g.W > g.H * 1.05, q = wide ? [[-1.75, .30], [1.75, .34], [-1.9, -.50], [2.0, -.50]] : [[-1.32, -.02], [1.02, .06], [-1.62, -.46], [1.04, -.44]]; return [g.cx + (x + q[i][0]) * g.U, g.cy + (y + q[i][1]) * g.U]; }
  corner(i, g, n = 4) { const [x, y, w] = this.at(g), h = [.05, .14, .25, .33, .36][n] * (i > 1 ? 1.1 : 1), s = i > 1 ? .24 : .30; return [g.cx + (x + (i % 2 ? s : -s) * w) * g.U, g.cy + (y - h * w * .62 - .04) * g.U]; }
  draw(X, L, g, n, wind, T, dt) {
    this.early(); if (this.k !== n) { this.a = this.k < 0 ? n : this.k; this.k = n; this.f = this.a === n ? 1 : 0; } this.f = Math.min(1, this.f + dt / .35);
    const [x, y, w0] = this.at(g), w = w0 * g.U, h = w * 270 / 460, bx = g.cx + x * g.U, by = g.cy + y * g.U, sway = wind * (Math.sin(T * 6.3) * .010 + Math.sin(T * 17) * .004), foot = .866; // foot: 그림에서 바닥이 있는 높이
    X.fillStyle = 'rgba(8,6,6,.38)'; X.beginPath(); X.ellipse(bx, by - w * .012, w * .42, w * .055, 0, 0, 7); X.fill();
    const put = (k, a) => { const i = this.img(k, 0), j = this.img(k, 1); if (a < .02 || !i.naturalWidth) return; X.save(); X.translate(bx, by); X.transform(1, 0, -sway * 2, 1 + sway, 0, 0); X.globalAlpha = a; X.drawImage(i, -w / 2, -h * foot, w, h); if (j.naturalWidth) { X.globalCompositeOperation = 'lighter'; X.globalAlpha = Math.min(1, a * L * .42); X.drawImage(j, -w / 2, -h * foot, w, h); } X.restore(); };
    if (this.f < 1) { put(this.a, Math.min(1, 2 - 2 * this.f)); put(this.k, Math.min(1, 2 * this.f)); } else put(this.k, 1);
    for (let i = 0; i < n; i++) { const [ax, ay] = this.corner(i, g, n), [px, py] = this.peg(i, g), s = g.U * (i < 2 ? .36 : .28), q = this.pg; X.lineCap = 'round'; for (const [c, lw] of [['rgba(20,14,8,.55)', 3], ['#d9bd86', 1.7]]) { X.strokeStyle = c; X.lineWidth = Math.max(lw, g.U * lw * .011); X.beginPath(); X.moveTo(ax, ay); X.quadraticCurveTo((ax + px) / 2, (ay + py) / 2 + g.U * .03 + Math.sin(T * 9 + i) * wind * g.U * .02, px, py - s * .42); X.stroke(); }
      X.fillStyle = 'rgba(0,0,0,.4)'; X.beginPath(); X.ellipse(px, py + s * .06, s * .3, s * .09, 0, 0, 7); X.fill(); if (q.naturalWidth) X.drawImage(q, 0, 0, q.width, q.height * .74, px - s * q.width / q.height * .5, py - s * .68, s * q.width / q.height, s * .74); }
  }
};
