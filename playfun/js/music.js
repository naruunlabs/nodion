

import { audio } from './sound.js';

const V = 1;
const LOOP = { lobby: [0.25, 24.6502], break: [0.25, 26.4826], jumprace: [0.25, 20.0956], escape: [0.25, 28.0722], wall: [0.25, 30.2582] };
const BASE = 0.42;
const KEY = 'naruunplay.music';
let vol = 1;
try { const v = parseFloat(localStorage.getItem(KEY)); if (v >= 0 && v <= 2) vol = v; } catch (e) {}

const bufs = {};
let bus = null, cur = null, want = null, duckTill = 0;

async function load(name) {
  const ac = audio(); if (!ac) return;
  const st = bufs[name] ||= {};
  if (st.b || st.wait || (st.retry && performance.now() < st.retry)) return;
  st.wait = true;
  try {
    const r = await fetch('./audio/' + name + '.mp3?v=' + V);
    if (!r.ok) throw new Error(r.status);
    st.b = await ac.decodeAudioData(await r.arrayBuffer());
  } catch (e) { st.retry = performance.now() + 30000; console.warn('음악을 못 받음', name, e); }
  st.wait = false;
}
function stop(fade) {
  if (!cur) return;
  const ac = audio(), c = cur; cur = null;
  if (ac.state !== 'running') { c.src.stop(); return; }
  const t = ac.currentTime;
  c.gn.gain.cancelScheduledValues(t); c.gn.gain.setTargetAtTime(0, t, fade / 3);
  c.src.stop(t + fade * 1.5);
}
function play(name) {
  const ac = audio();
  if (!bus) { bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination); }
  const src = ac.createBufferSource(), gn = ac.createGain(), lp = LOOP[name];
  src.buffer = bufs[name].b;
  if (lp) { src.loop = true; src.loopStart = lp[0]; src.loopEnd = lp[1]; }
  gn.gain.value = 1;
  src.connect(gn); gn.connect(bus);
  src.start(0, lp ? lp[0] : 0);
  cur = { name, src, gn, rate: 1 };
}

export function follow(name, level = 1, rate = 1) {
  const ac = audio(); if (!ac || ac.state !== 'running') return;
  want = name;
  if (cur && cur.name !== name) stop(name ? 0.5 : 0.35);
  if (name && !cur) { if (bufs[name]?.b) play(name); else load(name); }
  if (!bus) return;
  const t = ac.currentTime, g = BASE * vol * level * (t < duckTill ? 0.45 : 1);
  if (g !== bus.want) { bus.want = g; bus.gain.setTargetAtTime(g, t, t < duckTill ? 0.03 : 0.15); }
  if (cur && cur.rate !== rate) { cur.rate = rate; cur.src.playbackRate.setTargetAtTime(rate, t, 0.4); }
}
export const preload = names => names.reduce((p, n) => p.then(() => load(n)), Promise.resolve());
export const duck = sec => { const ac = audio(); if (ac) duckTill = Math.max(duckTill, ac.currentTime + sec); };
export const has = name => vol > 0 && !!bufs[name]?.b;
export const volume = () => vol;
export function setVolume(v) { vol = Math.round(Math.max(0, Math.min(2, v)) * 10) / 10; try { localStorage.setItem(KEY, String(vol)); } catch (e) {} }
export const now = () => ({ want, playing: cur?.name || null, rate: cur?.rate, gain: bus?.gain.value, vol, loaded: Object.keys(bufs).filter(k => bufs[k].b) });
