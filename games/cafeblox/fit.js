// 화면 크기 맞추기: 브라우저가 알려 주는 높이 가운데 가장 작은 값을 쓴다(폰·접는 폰·앱 설치 화면마다 100vh 값이 달라 아래가 잘리던 것)
// <html data-wide> 인 게임은 가로 화면도 채운다(파이어멜로우). 나머지는 폰 모양 그대로
(function () {
  const R = document.documentElement; let w0 = 0, h0 = 0;
  function fit() {
    const v = window.visualViewport, z = v && Math.abs(v.scale - 1) > .02, hs = [innerHeight, R.clientHeight], ws = [innerWidth, R.clientWidth]; if (v && !z) { hs.push(v.height); ws.push(v.width); }
    const h = Math.floor(Math.min(...hs.filter(n => n > 0))), w = Math.floor(Math.min(...ws.filter(n => n > 0))); if (h === h0 && w === w0) return false; h0 = h; w0 = w;
    R.style.setProperty('--h', h + 'px'); R.style.setProperty('--w', (R.hasAttribute('data-wide') ? Math.min(w, Math.round(h * 2.2)) : w > h * .7 ? Math.min(w, Math.round(h * .56)) : w) + 'px'); return true;
  }
  fit(); addEventListener('resize', fit);
  const again = () => { if (fit()) dispatchEvent(new Event('resize')); }; if (window.visualViewport) visualViewport.addEventListener('resize', again); addEventListener('load', again); addEventListener('pageshow', again); addEventListener('orientationchange', () => setTimeout(again, 250)); document.addEventListener('visibilitychange', () => setTimeout(again, 120)); setTimeout(again, 400); setTimeout(again, 1500);
  window.Fit = { get size() { return w0 + '×' + h0; } };
})();
