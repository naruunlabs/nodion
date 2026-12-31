// 짧은 효과음(파일 없이 합성)
(function () {
  let ac, out, muted = false;
  const S = window.Snd = {
    on() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); },
    get muted() { return muted; }, toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : .5; return muted; },
    tone(f, d, o = {}) { if (!ac || muted) return; const t = ac.currentTime + (o.at || 0), g = ac.createGain(), s = ac.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .3, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(g).connect(out); s.start(t); s.stop(t + d + .02); },
    noise(d, o = {}) { if (!ac || muted) return; const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, o.p || 2); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = o.type || 'lowpass'; f.frequency.value = o.f || 800; g.gain.value = o.v || .3; s.connect(f).connect(g).connect(out); s.start(ac.currentTime + (o.at || 0)); }
  };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})();
