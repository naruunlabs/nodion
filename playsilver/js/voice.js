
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

export function speak(text, { priority = false, rate = 0.84, pitch = 0.96 } = {}) {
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
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.04);
}

export const sfx = {

  chime: (idx = 0) => { const notes = [523.25, 587.33, 659.25, 783.99]; tone(notes[idx % 4], 0.28, 'sine', 0.18); },
  ok: () => { tone(523.25, 0.14, 'sine', 0.16); tone(659.25, 0.22, 'triangle', 0.16, 0.1); },
  gentle: () => { tone(392, 0.18, 'sine', 0.12); },
  hint: () => { tone(587.33, 0.14, 'sine', 0.14); tone(783.99, 0.22, 'sine', 0.14, 0.12); },
  clap: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.12)); }
};
