// 모닥불·물·비 소리(전부 합성). 짧은 녹음을 반복하지 않으므로 같은 소리가 되풀이되지 않는다.
(function () {
  let ac, fire, water, rain, rumble, hiss, vol = { fire: .8, water: 0, rain: 0 }, next = 0, wet = 0, flow = 0; const waters = () => Math.max(flow, vol.water); const wetness = () => wet ? Math.max(wet, vol.rain) * .6 : vol.rain;
  function noiseBuf(sec, brown) { const n = ac.sampleRate * sec, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { v = (v + .02 * w) / 1.02; a[i] = v * 3.5; } else a[i] = w; } const k = ac.sampleRate >> 1; for (let i = 0; i < k; i++) { const f = i / k; a[i] = a[i] * f + a[n - k + i] * (1 - f); } return b; }
  function loop(buf, type, f, q, dest) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = buf.duration - .5; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(dest); s.start(); return { g: g.gain, f: l.frequency }; }
  const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(ac.destination); return g; };
  const F = window.FireSound = {
    vol, get on() { return !!ac; },
    start() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); return; } ac = new (window.AudioContext || window.webkitAudioContext)();
      const br = noiseBuf(11, 1), wh = noiseBuf(7, 0); fire = bus(vol.fire); water = bus(waters()); rain = bus(wetness());
      rumble = loop(br, 'lowpass', 160, .5, fire); hiss = loop(wh, 'bandpass', 900, .4, fire);
      const w1 = loop(br, 'bandpass', 420, .5, water), w2 = loop(wh, 'bandpass', 1500, .8, water); w1.g.value = .1; w2.g.value = .004;
      [[w1.g, .13, .09], [w2.g, .19, .0035]].forEach(([p, f, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = d; o.connect(g).connect(p); o.start(); });
      const r1 = loop(wh, 'highpass', 1800, .3, rain), r2 = loop(br, 'lowpass', 700, .3, rain); r1.g.value = .075; r2.g.value = .35;
    },
    dim(k) { if (ac) [[fire, vol.fire], [water, waters()], [rain, wetness()]].forEach(([b, v]) => b.gain.setTargetAtTime(v * k, ac.currentTime, .4)); },
    river(v) { if (v === flow) return; flow = v; if (water) water.gain.setTargetAtTime(waters(), ac.currentTime, .5); },
    weather(v) { wet = v; if (rain) rain.gain.setTargetAtTime(Math.max(v, vol.rain) * .6, ac.currentTime, .5); },
    set(k, v) { vol[k] = v; const b = { fire, water, rain }[k]; if (b) b.gain.setTargetAtTime(v, ac.currentTime, .15); },
    snap(size = 1) { // 장작 갈라지는 소리 하나
      if (!ac) return; const t = ac.currentTime + Math.random() * .03, d = .006 + Math.random() * .03 * size, n = Math.floor(ac.sampleRate * (d * 4)), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * d));
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = (900 + Math.random() * 3600) / Math.sqrt(size); f.Q.value = .8 + Math.random() * 2; g.gain.value = (.2 + Math.random() * .75) * Math.min(1.6, size); if (p.pan) p.pan.value = Math.random() * .8 - .4; s.connect(f).connect(g).connect(p).connect(fire); s.start(t);
    },
    thud(heavy) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(heavy ? 120 : 260, t); o.frequency.exponentialRampToValueAtTime(heavy ? 45 : 120, t + .12); g.gain.setValueAtTime(heavy ? .6 : .22, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(fire); o.start(t); o.stop(t + .2); F.snap(heavy ? 1.6 : .7); },
    update(f, t) { if (!ac) return; const h = Math.min(2, f.heat), n = ac.currentTime; rumble.g.setTargetAtTime(.012 + h * .05 + f.wind * .05, n, .3); rumble.f.setTargetAtTime(90 + h * 50 + f.wind * 60, n, .3); hiss.g.setTargetAtTime(.0004 + h * .0012 + f.wind * .004, n, .3);
      if (t > next) { let rate = .5 + f.ember * 1.1; for (const l of f.logs) rate += FireCore.TYPES[l.type].crackle * l.flame * 1.9; if (Math.random() < .22) { F.snap(1.5 + Math.random()); if (Math.random() < .6) for (let i = 0; i < 3; i++) F.snap(.5); } else F.snap(.4 + Math.random() * .6); next = t - Math.log(1 - Math.random()) / rate; return 1; } }
  };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})();
