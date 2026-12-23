
import { SILVER_GAMES, createSilverGame } from './games.js';
import { SilverVision, W, H } from './vision.js';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';

const STORE_KEY = 'naruunplay.silver.v1';
const state = {
  posture: 'seated',
  speed: 'slow',
  mode: 'solo',
  centerName: '나른 주간보호센터',
  seniors: [
    { name: '김영순 어르신', armTopY: 140 },
    { name: '박철수 어르신', armTopY: 140 },
    { name: '이옥자 어르신', armTopY: 260 },
    { name: '최병호 어르신', armTopY: 140 }
  ],
  seniorIdx: 0,
  logs: []
};

try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved) Object.assign(state, saved);
} catch (e) {}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ centerName: state.centerName, seniors: state.seniors, seniorIdx: state.seniorIdx, logs: state.logs.slice(0, 100) })); } catch (e) {}
}

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const vision = new SilverVision($('video'), cv);

let curMeta = null, curGame = null, paused = false, running = false, calibrating = false, lastT = 0;

function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400);
}

function curSeniorObj() {
  if (!state.seniors.length) return { name: '참여 어르신', armTopY: 140 };
  return state.seniors[state.seniorIdx % state.seniors.length];
}
function curWho() {
  if (state.mode === 'group') return `${state.centerName} 어르신 모두`;
  const a = curSeniorObj().name;
  if (state.mode === 'pair' && state.seniors.length >= 2) {
    const b = state.seniors[(state.seniorIdx + 1) % state.seniors.length].name;
    return `${a} · ${b}`;
  }
  return a;
}

function renderHeader() {
  const sr = curSeniorObj(), who = curWho();
  vision.setCalibration(sr.armTopY);
  $('centerLabel').textContent = `${state.centerName} (${state.seniors.length}명)`;
  $('curSeniorName').textContent = who;
  $('curAvatar').textContent = who[0] || '👴';
  $('calTag').textContent = sr.armTopY > 160 ? `팔 높이 맞춤 보정 (${Math.round((1 - sr.armTopY / 580) * 100)}%)` : '팔 높이: 표준';
  $('logCount').textContent = state.logs.length;
  $('stWho').textContent = who;
  const pLab = state.posture === 'seated' ? '앉아서' : '서서';
  const sLab = { slow: '천천히', normal: '보통', brisk: '활기차게' }[state.speed];
  const mLab = { solo: '1인 집중', pair: '2인 짝꿍', group: '단체 체조' }[state.mode];
  const camTxt = vision.camOn ? '카메라 인식 중' : vision.loading ? '카메라 켜는 중…' : '카메라 꺼짐';
  $('stMode').textContent = `${pLab} · ${sLab} · ${mLab} · ${camTxt}`;
  $('camBtn').textContent = vision.camOn ? '카메라 연결됨' : vision.loading ? '카메라 켜는 중…' : '카메라 다시 켜기';
  $('camBtn').classList.toggle('cam-on', vision.camOn);
  $('stCamBtn').textContent = vision.camOn ? '카메라 켜짐' : '카메라 켜기';
  $('voiceBtn').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐';
  $('voiceBtn').classList.toggle('on', voiceOn);
  $('stVoiceBtn').textContent = voiceOn ? '음성 켜짐' : '음성 꺼짐';
}

function renderCards() {
  $('gameGrid').innerHTML = SILVER_GAMES.map(G => `
    <article class="card" data-id="${G.id}" style="--c:${G.color};--bgc:${G.bgc};--tc:${G.tc}">
      <div class="card-art">
        <img src="./img/card_${G.id}.jpg" alt="${G.name}">
        <span class="domain-tag">${G.domain}</span>
      </div>
      <div class="card-body">
        <h3>${G.name}</h3>
        <p>${G.desc}</p>
        <div class="card-meta">${G.meta}</div>
        <button class="card-go" type="button">프로그램 시작 ▶</button>
      </div>
    </article>
  `).join('');
  $('gameGrid').querySelectorAll('.card').forEach(el => {
    el.onclick = () => startProgram(el.dataset.id);
  });
}

function startProgram(id) {
  unlock();
  if (!vision.camOn && !vision.loading) ensureCamera();
  curMeta = SILVER_GAMES.find(x => x.id === id);
  if (!curMeta) return;
  paused = false; running = true; calibrating = false;
  $('resultOverlay').classList.remove('on');
  $('calOverlay').classList.remove('on');
  $('stageWrap').classList.add('on');
  $('stTitle').textContent = curMeta.name;
  $('rmPause').textContent = '잠시 쉬기 (Space)';
  renderHeader();
  sfx.ok();
  curGame = createSilverGame(id, { speed: state.speed, mode: state.mode, posture: state.posture, vision });
}

function finishProgram() {
  if (!curGame || !curMeta) return;
  running = false;
  const r = curGame.result();
  const who = curWho();
  const now = new Date();
  const tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const pLab = state.posture === 'seated' ? '앉아서' : '서서';
  state.logs.unshift({ time: tm, who, game: curMeta.name, domain: curMeta.domain, summary: `[${pLab}] ${r.summary}` });
  save(); renderHeader();
  $('resTitle').textContent = `${who}, 정말 잘하셨습니다!`;
  $('resSub').textContent = '활동 일지에 자동으로 기록되었습니다.';
  $('resBox').innerHTML = r.detail.replace(/\n/g, '<br>');
  $('resultOverlay').classList.add('on');
  speak(`${who}, 오늘도 정말 잘하셨습니다!`, { priority: true });
}

function nextSenior(announce = true) {
  if (!state.seniors.length) return;
  state.seniorIdx = (state.seniorIdx + (state.mode === 'pair' ? 2 : 1)) % state.seniors.length;
  save(); renderHeader();
  if (announce) {
    toast(`다음 어르신: ${curWho()}`);
    speak(`다음은 ${curWho()} 차례입니다.`, { priority: true });
  }
}

function openCalibration() {
  unlock();
  calibrating = true; running = false; curGame = null;
  $('resultOverlay').classList.remove('on');
  $('stageWrap').classList.add('on');
  $('stTitle').textContent = '팔 높이 맞춤 보정';
  $('calOverlay').classList.add('on');
  renderHeader();
  speak('어르신이 무리 없이 편하게 올릴 수 있는 높이까지 팔을 들어 주세요.', { priority: true });
}

$('calBtn').onclick = openCalibration;
$('calSaveBtn').onclick = () => {
  const y = Math.round(vision.currentRawHandY());
  curSeniorObj().armTopY = Math.max(120, Math.min(440, y));
  save(); renderHeader();
  calibrating = false;
  $('calOverlay').classList.remove('on');
  $('stageWrap').classList.remove('on');
  toast(`${curSeniorObj().name} 팔 높이 맞춤 보정이 저장되었습니다!`);
  speak('팔 높이 보정이 완료되었습니다.', { priority: true });
};
$('calResetBtn').onclick = () => {
  curSeniorObj().armTopY = 140;
  save(); renderHeader();
  toast('표준 팔 높이로 초기화되었습니다.');
};
$('calCloseBtn').onclick = () => {
  calibrating = false;
  $('calOverlay').classList.remove('on');
  $('stageWrap').classList.remove('on');
};

function renderRoster() {
  $('centerNameInp').value = state.centerName;
  $('rosterChips').innerHTML = state.seniors.map((s, i) => `
    <span class="chip ${i === state.seniorIdx % Math.max(1, state.seniors.length) ? 'cur' : ''}" data-i="${i}">
      ${s.name}${s.armTopY > 160 ? ' (맞춤)' : ''} <button data-del="${i}" type="button" title="삭제">×</button>
    </span>
  `).join('');
  $('rosterChips').querySelectorAll('.chip').forEach(el => {
    el.onclick = e => {
      if (e.target.dataset.del != null) {
        state.seniors.splice(+e.target.dataset.del, 1);
        state.seniorIdx = 0; save(); renderRoster(); renderHeader();
      } else {
        state.seniorIdx = +el.dataset.i; save(); renderRoster(); renderHeader();
      }
    };
  });
}

function renderLogs() {
  $('repCenter').textContent = state.centerName;
  $('repDate').textContent = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
  $('logTbody').innerHTML = state.logs.length
    ? state.logs.map(l => `<tr><td>${l.time}</td><td><b>${l.who}</b></td><td>${l.game}</td><td>${l.domain}</td><td>${l.summary}</td></tr>`).join('')
    : '<tr><td colspan="5" style="text-align:center;color:#94A3B8;padding:24px">오늘 기록된 활동이 아직 없습니다.</td></tr>';
}

function bindSeg(id, key) {
  $(id).querySelectorAll('button').forEach(b => b.onclick = () => {
    state[key] = b.dataset.v;
    $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    renderHeader();
  });
}
bindSeg('postureSeg', 'posture');
bindSeg('speedSeg', 'speed');
bindSeg('modeSeg', 'mode');

async function ensureCamera() {
  try {
    renderHeader();
    await vision.startCamera();
    renderHeader();
    toast('카메라와 상체 인식이 준비되었습니다!');
  } catch (e) {
    renderHeader();
    toast(vision.err || '카메라를 켜지 못했습니다. 허용 후 다시 눌러 주세요.');
  }
}
async function handleCamToggle() {
  if (vision.camOn) { vision.stopCamera(); renderHeader(); toast('카메라를 껐습니다.'); return; }
  await ensureCamera();
}
$('camBtn').onclick = handleCamToggle;
$('stCamBtn').onclick = handleCamToggle;
$('voiceBtn').onclick = $('stVoiceBtn').onclick = () => { unlock(); setVoice(!voiceOn); renderHeader(); };
$('prevSeniorBtn').onclick = () => { if (!state.seniors.length) return; state.seniorIdx = (state.seniorIdx - 1 + state.seniors.length) % state.seniors.length; save(); renderHeader(); };
$('nextSeniorBtn').onclick = () => { unlock(); nextSenior(true); };
$('rosterBtn').onclick = () => { renderRoster(); $('rosterModal').classList.add('on'); };
$('logBtn').onclick = () => { renderLogs(); $('logModal').classList.add('on'); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.remove('on'));

$('centerNameInp').oninput = e => { state.centerName = e.target.value.trim() || '나른 주간보호센터'; save(); renderHeader(); };
function addSenior() {
  const v = $('addSeniorInp').value.trim(); if (!v) return;
  state.seniors.push({ name: v, armTopY: 140 }); $('addSeniorInp').value = ''; save(); renderRoster(); renderHeader();
}
$('addSeniorBtn').onclick = addSenior;
$('addSeniorInp').onkeydown = e => { if (e.key === 'Enter') addSenior(); };

$('printLogBtn').onclick = () => window.print();
$('clearLogBtn').onclick = () => { state.logs = []; save(); renderLogs(); renderHeader(); toast('활동 기록을 비웠습니다.'); };

$('rmPause').onclick = () => {
  paused = !paused;
  $('rmPause').textContent = paused ? '계속하기 (Space)' : '잠시 쉬기 (Space)';
};
$('rmHint').onclick = () => curGame?.hint();
$('rmSkip').onclick = () => curGame?.skip();
$('rmNextSenior').onclick = () => { nextSenior(true); if (curMeta) startProgram(curMeta.id); };
$('rmStop').onclick = $('resHomeBtn').onclick = () => {
  running = false; curGame = null; calibrating = false;
  $('stageWrap').classList.remove('on');
  $('resultOverlay').classList.remove('on');
  $('calOverlay').classList.remove('on');
  if ('speechSynthesis' in window) try { speechSynthesis.cancel(); } catch (e) {}
};
$('resNextBtn').onclick = () => { nextSenior(false); if (curMeta) startProgram(curMeta.id); };
$('resRetryBtn').onclick = () => { if (curMeta) startProgram(curMeta.id); };
$('resLogBtn').onclick = () => { $('rmStop').click(); renderLogs(); $('logModal').classList.add('on'); };

addEventListener('keydown', e => {
  if (!$('stageWrap').classList.contains('on')) return;
  if (e.code === 'Space') { e.preventDefault(); $('rmPause').click(); }
  else if (e.key === 'h' || e.key === 'H') $('rmHint').click();
  else if (e.key === 'n' || e.key === 'N') $('rmSkip').click();
  else if (e.key === 'Escape') $('rmStop').click();
});

function loop(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  if ($('stageWrap').classList.contains('on')) {
    vision.update(now);
    if (calibrating) {
      vision.drawBackdrop(g);
      const ry = vision.currentRawHandY();
      g.strokeStyle = '#FDE047'; g.lineWidth = 6; g.setLineDash([12, 8]);
      g.beginPath(); g.moveTo(0, ry); g.lineTo(W, ry); g.stroke(); g.setLineDash([]);
      $('calStatus').textContent = `현재 감지된 팔 높이: ${Math.round((1 - ry / H) * 100)}% (무리 없이 편한 높이에서 저장해 주세요)`;
    } else if (curGame) {
      if (running && !paused) {
        curGame.update(dt, t);
        if (curGame.done) finishProgram();
      }
      g.clearRect(0, 0, W, H);
      curGame.draw(g, t);
      if (paused) {
        g.fillStyle = 'rgba(12,24,30,.62)'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#FFFDF7'; g.font = '900 54px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('잠시 쉬어가는 시간입니다', W / 2, H / 2);
      }
    }
  }
  requestAnimationFrame(loop);
}

renderCards();
renderHeader();
ensureCamera();
requestAnimationFrame(loop);
