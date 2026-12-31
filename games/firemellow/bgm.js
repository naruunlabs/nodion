// 게임마다 한 곡(각 게임 폴더의 bgm.mp3). 누른 뒤에만 재생한다. data-track 은 켜고 끔을 기억하는 저장 이름이라 바꾸지 않는다
(() => {
  const name = document.currentScript.dataset.track;
  const key = 'nodion-bgm-' + name;
  const song = new Audio('bgm.mp3');
  song.preload = 'auto';
  song.loop = true;
  let enabled = true, started = false, level = 1, blocked = false, volume = 1;
  try { const v=localStorage.getItem(key+'-volume'); if(v!==null && Number.isFinite(+v)) volume=Math.max(0,Math.min(1,+v)); } catch {}
  song.volume = volume;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  const button = '<button type="button" class="ic music" aria-label="배경음악" aria-pressed="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18V6L20 3V15M9 10L20 7"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/><path class="slash" d="M3 3L21 21"/></svg></button>';
  function show(){
    const b = document.querySelector('.music');
    if (!b) return;
    b.setAttribute('aria-pressed',String(enabled && !blocked));
    b.title = blocked ? '음악 다시 재생' : enabled ? '배경음악 끄기' : '배경음악 켜기';
    b.querySelector('.slash').style.display = enabled && !blocked ? 'none' : '';
  }
  function sync(){
    show();
    if (!started || !enabled || !level || !volume || document.hidden) { song.pause(); return; }
    if (!song.paused) return;
    song.play().then(()=>{blocked=false;show()}).catch(e=>{
      if(e.name!=='AbortError'){blocked=true;show()}
    });
  }
  document.addEventListener('click', e=>{
    if(!e.target.closest('.music')) return;
    enabled = blocked || !enabled;
    blocked = false;
    try { localStorage.setItem(key,enabled?'on':'off'); } catch {}
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide',()=>song.pause());
  window.addEventListener('pageshow',sync);
  window.BGM = { button, show, start(){started=true;sync()}, stop(){started=false;sync()},
    get volume(){return volume}, setVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));song.volume=volume*level;try{localStorage.setItem(key+'-volume',String(volume))}catch{}sync()},
    dim(k){ level=k; song.volume=k*volume; if(!k||song.paused) sync(); } };
})();
