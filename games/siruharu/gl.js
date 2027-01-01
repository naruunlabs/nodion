// 그림 조각을 휘어 그리는 작은 화면 그리기(WebGL2). 좌표는 방 단위(core.js layout)
(function () {
  class GL {
    constructor(cv) {
      const g = this.g = cv.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true }); if (!g) throw Error('webgl2'); this.cv = cv; this.tex = {}; this.v = new Float32Array(9 * 60000); this.n = 0; this.calls = [];
      const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); return o; }, p = g.createProgram();
      g.attachShader(p, sh(g.VERTEX_SHADER, `#version 300 es
        in vec2 p; in vec2 t; in vec4 c; uniform vec2 r; out vec2 u; out vec4 k; void main(){ u=t; k=c; gl_Position=vec4(p.x/r.x*2.-1., 1.-p.y/r.y*2., 0., 1.); }`));
      g.attachShader(p, sh(g.FRAGMENT_SHADER, `#version 300 es
        precision mediump float; in vec2 u; in vec4 k; uniform sampler2D s; out vec4 o; void main(){ vec4 a=texture(s,u,-.6); o=vec4(a.rgb*k.rgb*k.a, a.a*k.a); }`));
      g.linkProgram(p); g.useProgram(p); this.r = g.getUniformLocation(p, 'r'); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); ['p', 't', 'c'].forEach((n, i) => { const a = g.getAttribLocation(p, n); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, i < 2 ? 2 : 4, g.FLOAT, false, 32, i * 8); }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    }
    put(name, src) { const g = this.g, old = this.tex[name]; if (old) g.deleteTexture(old.t); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE); this.tex[name] = { t, w: src.width, h: src.height }; }
    begin(W, H) { this.W = W; this.H = H; this.n = 0; this.calls.length = 0; }
    vert(x, y, u, v, c) { const a = this.v, i = this.n * 8; a[i] = x; a[i + 1] = y; a[i + 2] = u; a[i + 3] = v; a[i + 4] = c[0]; a[i + 5] = c[1]; a[i + 6] = c[2]; a[i + 7] = c[3]; this.n++; }
    // 격자: f(u,v) → [x,y]. u,v 는 0~1
    grid(name, nx, ny, f, c = WHITE) { const s = this.n, P = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(f(i / nx, j / ny)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; for (const [a, b] of q) { const p = P[b * (nx + 1) + a]; this.vert(p[0], p[1], a / nx, b / ny, c); } } this.add(name, s); }
    rect(name, x, y, w, h, c = WHITE, rot = 0) { const s = this.n, co = Math.cos(rot), si = Math.sin(rot), P = (u, v) => { const a = (u - .5) * w, b = (v - .5) * h; return [x + w / 2 + a * co - b * si, y + h / 2 + a * si + b * co]; }; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { const p = P(u, v); this.vert(p[0], p[1], u, v, c); } this.add(name, s); }
    add(name, s) { const l = this.calls[this.calls.length - 1]; if (l && l[0] === name) l[2] += this.n - s; else this.calls.push([name, s, this.n - s]); }
    end() { const g = this.g; g.viewport(0, 0, this.cv.width, this.cv.height); g.uniform2f(this.r, this.W, this.H); g.bufferData(g.ARRAY_BUFFER, this.v.subarray(0, this.n * 8), g.STREAM_DRAW); for (const [n, s, c] of this.calls) { g.bindTexture(g.TEXTURE_2D, this.tex[n].t); g.drawArrays(g.TRIANGLES, s, c); } }
  }
  const WHITE = [1, 1, 1, 1]; window.SiruGL = GL;
})();
