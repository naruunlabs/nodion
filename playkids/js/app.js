
import { KIDS_GAMES, createKidsGame } from './games.js';
import { KidsVision, W, H } from './vision.js';
import { speak, sfx, setVoice, voiceOn, unlock } from './voice.js';

const STORE_KEY = 'naruunplay.kids.v1';
const state = {
  age: 4,
  mode: 'solo',
  className: '햇살반',
  kids: ['민준', '서윤', '도윤', '하은', '지호'],
  kidIdx: 0,
  logs: []
};

try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved) Object.assign(state, saved);
} catch (e) {}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ className: state.className, kids: state.kids, kidIdx: state.kidIdx, logs: state.logs.slice(0, 60) })); } catch (e) {}
}

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const vision = new KidsVision($('video'), cv);

let curMeta = null, curGame = null, paused = false, running = false, lastT = 0;

function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2200);
}

function curKid() {
  if (state.mode === 'group') return `${state.className} 친구들 모두`;
  if (!state.kids.length) return '우리 친구';
  const a = state.kids[state.kidIdx % state.kids.length];
  if (state.mode === 'pair' && state.kids.length >= 2) {
    const b = state.kids[(state.kidIdx + 1) % state.kids.length];
    return `${a} · ${b}`;
  }
  return a;
}

function renderHeader() {
  const who = curKid();
  $('classLabel').textContent = `${state.className} (${state.kids.length}명)`;
  $('curChildName').textContent = who;
  $('curAvatar').textContent = who[0] || '👧';
  $('logCount').textContent = state.logs.length;
  $('stWho').textContent = who + ' 차례';
  const mLab = { solo: '1인 발표', pair: '2인 짝꿍', group: '반 전체 단체' }[state.mode];
  const camTxt = vision.camOn ? '카메라 인식 중' : vision.loading ? '카메라 켜는 중…' : '카메라 꺼짐';
  $('stMode').textContent = `만 ${state.age}세 · ${mLab} · ${camTxt}`;
  $('camBtn').textContent = vision.camOn ? '📷 카메라 연결됨' : vision.loading ? '📷 카메라 켜는 중…' : '📷 카메라 다시 켜기';
  $('camBtn').classList.toggle('cam-on', vision.camOn);
  $('stCamBtn').textContent = vision.camOn ? '📷 카메라 켜짐' : '📷 카메라 켜기';
  $('voiceBtn').textContent = voiceOn ? '🔊 음성 켜짐' : '🔇 음성 꺼짐';
  $('voiceBtn').classList.toggle('on', voiceOn);
  $('stVoiceBtn').textContent = voiceOn ? '🔊 음성 켜짐' : '🔇 음성 꺼짐';
}

function renderCards() {
  $('gameGrid').innerHTML = KIDS_GAMES.map(G => `
    <article class="card" data-id="${G.id}" style="--c:${G.color};--bgc:${G.bgc};--tc:${G.tc}">
      <div class="card-art">
        <img src="./img/card_${G.id}.jpg" alt="${G.name}">
        <span class="nuri-tag">${G.nuri}</span>
      </div>
      <div class="card-body">
        <h3>${G.name}</h3>
        <p>${G.desc}</p>
        <div class="card-meta">${G.meta}</div>
        <button class="card-go" type="button">놀이 시작 ▶</button>
      </div>
    </article>
  `).join('');
  $('gameGrid').querySelectorAll('.card').forEach(el => {
    el.onclick = () => startActivity(el.dataset.id);
  });
}

function startActivity(id) {
  unlock();
  if (!vision.camOn && !vision.loading) ensureCamera();
  curMeta = KIDS_GAMES.find(x => x.id === id);
  if (!curMeta) return;
  paused = false; running = true;
  $('resultModal').classList.remove('on');
  $('stageWrap').classList.add('on');
  $('stTitle').textContent = `${curMeta.icon} ${curMeta.name}`;
  $('rmPause').textContent = '⏸ 일시정지 (Space)';
  renderHeader();
  sfx.go();
  curGame = createKidsGame(id, { age: state.age, mode: state.mode, vision });
}

function finishActivity() {
  if (!curGame || !curMeta) return;
  running = false;
  const r = curGame.result();
  const who = curKid();
  const now = new Date();
  const tm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  state.logs.unshift({ time: tm, who, game: curMeta.name, nuri: curMeta.nuri, summary: r.summary });
  save(); renderHeader();
  $('resStars').textContent = '⭐'.repeat(r.stars || 3);
  $('resTitle').textContent = `${who}, 참 잘했어요!`;
  $('resSub').textContent = r.summary;
  $('resBox').innerHTML = r.detail.replace(/\n/g, '<br>');
  $('resultModal').classList.add('on');
  speak(`${who}, 정말 잘했어요!`, { priority: true });
}

function nextKid(announce = true) {
  if (!state.kids.length) return;
  state.kidIdx = (state.kidIdx + (state.mode === 'pair' ? 2 : 1)) % state.kids.length;
  save(); renderHeader();
  if (announce) {
    toast(`다음 차례: ${curKid()}`);
    speak(`다음은 ${curKid()} 차례예요!`, { priority: true });
  }
}

function saveSnapshot() {
  try {
    const a = document.createElement('a');
    const d = new Date().toISOString().slice(0, 10);
    a.download = `나른플레이키즈_${state.className}_${curKid()}_${d}.png`;
    a.href = cv.toDataURL('image/png');
    a.click();
    toast('알림장용 사진이 이 PC에 저장되었습니다!');
  } catch (e) { toast('사진 저장에 실패했습니다.'); }
}

function renderRoster() {
  $('classNameInp').value = state.className;
  $('rosterChips').innerHTML = state.kids.map((n, i) => `
    <span class="chip ${i === state.kidIdx % Math.max(1, state.kids.length) ? 'cur' : ''}" data-i="${i}">
      ${n} <button data-del="${i}" type="button" title="삭제">×</button>
    </span>
  `).join('');
  $('rosterChips').querySelectorAll('.chip').forEach(el => {
    el.onclick = e => {
      if (e.target.dataset.del != null) {
        state.kids.splice(+e.target.dataset.del, 1);
        state.kidIdx = 0; save(); renderRoster(); renderHeader();
      } else {
        state.kidIdx = +el.dataset.i; save(); renderRoster(); renderHeader();
      }
    };
  });
}

function buildNoticeText() {
  const today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
  if (!state.logs.length) return `[${state.className} · ${today} 신체활동 안내]\n아직 완료된 활동이 없습니다. 활동을 마치면 학부모 알림장 문구가 자동으로 정리됩니다.`;
  const games = [...new Set(state.logs.map(l => `${l.game}(${l.nuri})`))].join(', ');
  return `[${state.className} · ${today} 나른플레이 키즈 활동 안내]\n안녕하세요 학부모님! 오늘 우리 아이들과 AI 신체·교육 활동으로 ${games} 놀이를 즐겁게 진행했습니다.\n아이들이 온몸으로 참여하며 즐겁게 협동하고 규칙을 익히는 시간이었습니다. 😊`;
}

function renderLogs() {
  $('noticePreview').textContent = buildNoticeText();
  $('logTbody').innerHTML = state.logs.length
    ? state.logs.map(l => `<tr><td>${l.time}</td><td><b>${l.who}</b></td><td>${l.game}</td><td>${l.nuri}</td><td>${l.summary}</td></tr>`).join('')
    : '<tr><td colspan="5" style="text-align:center;color:#94A3B8;padding:24px">오늘 완료한 활동이 아직 없습니다.</td></tr>';
}

$('ageSeg').querySelectorAll('button').forEach(b => b.onclick = () => {
  state.age = +b.dataset.v;
  $('ageSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderHeader();
});
$('modeSeg').querySelectorAll('button').forEach(b => b.onclick = () => {
  state.mode = b.dataset.v;
  $('modeSeg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  renderHeader();
});
async function ensureCamera() {
  try {
    renderHeader();
    await vision.startCamera();
    renderHeader();
    toast('카메라와 AI 동작 인식이 준비되었습니다!');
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
$('prevChildBtn').onclick = () => { if (!state.kids.length) return; state.kidIdx = (state.kidIdx - 1 + state.kids.length) % state.kids.length; save(); renderHeader(); };
$('nextChildBtn').onclick = () => { unlock(); nextKid(true); };
$('rosterBtn').onclick = $('editRosterQuick').onclick = () => { renderRoster(); $('rosterModal').classList.add('on'); };
$('logBtn').onclick = () => { renderLogs(); $('logModal').classList.add('on'); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.remove('on'));

$('classNameInp').oninput = e => { state.className = e.target.value.trim() || '햇살반'; save(); renderHeader(); };
function addKid() {
  const v = $('addChildInp').value.trim(); if (!v) return;
  state.kids.push(v); $('addChildInp').value = ''; save(); renderRoster(); renderHeader();
}
$('addChildBtn').onclick = addKid;
$('addChildInp').onkeydown = e => { if (e.key === 'Enter') addKid(); };

$('copyNoticeBtn').onclick = async () => {
  try { await navigator.clipboard.writeText(buildNoticeText()); toast('알림장 문구가 복사되었습니다!'); }
  catch (e) { toast('복사에 실패했습니다. 직접 드래그해 복사해 주세요.'); }
};
$('printLogBtn').onclick = () => window.print();
$('clearLogBtn').onclick = () => { state.logs = []; save(); renderLogs(); renderHeader(); toast('오늘 기록을 비웠습니다.'); };

$('rmPause').onclick = () => {
  paused = !paused;
  $('rmPause').textContent = paused ? '▶ 계속하기 (Space)' : '⏸ 일시정지 (Space)';
};
$('rmHint').onclick = () => curGame?.hint();
$('rmSkip').onclick = () => curGame?.skip();
$('rmNextKid').onclick = () => { nextKid(true); if (curMeta) startActivity(curMeta.id); };
$('rmSnap').onclick = $('resSnapBtn').onclick = saveSnapshot;
$('rmExit').onclick = $('resHomeBtn').onclick = () => {
  running = false; curGame = null;
  $('stageWrap').classList.remove('on');
  $('resultModal').classList.remove('on');
  if ('speechSynthesis' in window) try { speechSynthesis.cancel(); } catch (e) {}
};
$('resNextBtn').onclick = () => { nextKid(false); if (curMeta) startActivity(curMeta.id); };
$('resRetryBtn').onclick = () => { if (curMeta) startActivity(curMeta.id); };

addEventListener('keydown', e => {
  if (!$('stageWrap').classList.contains('on')) return;
  if (e.code === 'Space') { e.preventDefault(); $('rmPause').click(); }
  else if (e.key === 'h' || e.key === 'H') $('rmHint').click();
  else if (e.key === 'n' || e.key === 'N') $('rmSkip').click();
  else if (e.key === 'Escape') $('rmExit').click();
});

function loop(now) {
  const t = now / 1000, dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
  lastT = now;
  if ($('stageWrap').classList.contains('on')) {
    vision.update(now, dt);
    if (running && !paused && curGame) {
      curGame.update(dt, t);
      if (curGame.done) finishActivity();
    }
    if (curGame) {
      g.clearRect(0, 0, W, H);
      curGame.draw(g, t);
      if (paused) {
        g.fillStyle = 'rgba(15,23,42,.55)'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#FFFFFF'; g.font = '900 54px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('⏸ 잠시 쉬는 시간', W / 2, H / 2);
      }
    }
  }
  requestAnimationFrame(loop);
}

renderCards();
renderHeader();
ensureCamera();
requestAnimationFrame(loop);
