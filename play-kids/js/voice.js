
let ac = null;
export let voiceOn = true;

export function setVoice(on) {
  voiceOn = !!on;
  if (!voiceOn && 'speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
}

export function unlock() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (ac.state === 'suspended') ac.resume();
}

export function speak(text, { priority = false, rate = 0.98, pitch = 1.12 } = {}) {
  if (!voiceOn || !('speechSynthesis' in window) || !text) return;
  try {
    if (priority) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = rate; u.pitch = pitch; u.volume = 1;
    speechSynthesis.speak(u);
  } catch (e) {}
}

function tone(freq, dur, type = 'sine', vol = 0.16, delay = 0) {
  if (!ac) unlock();
  if (!ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}

export const sfx = {
  pop: () => { tone(587, 0.08, 'triangle', 0.16); tone(880, 0.14, 'sine', 0.16, 0.06); },
  soft: () => { tone(440, 0.12, 'sine', 0.12); tone(392, 0.14, 'sine', 0.1, 0.09); },
  hint: () => { tone(659, 0.1, 'sine', 0.12); tone(784, 0.16, 'sine', 0.12, 0.09); },
  star: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, i * 0.09)); },
  go: () => { tone(523, 0.09, 'sine', 0.14); tone(784, 0.18, 'triangle', 0.16, 0.08); },
  stop: () => { tone(330, 0.18, 'triangle', 0.16); }
};
