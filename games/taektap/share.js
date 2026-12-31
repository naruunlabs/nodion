// 보내기: 올리는 곳에 따라 이 파일만 바꾼다(우리 주소 = 폰 공유 창, 토스 = window.NodionShare 를 미리 만들어 두면 그쪽을 쓴다)
(function () {
  const root = document.documentElement, HOME = 'https://nodion.kr/games/' + root.dataset.game + '/', platform = root.dataset.target === 'platform', own = /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname);
  if (platform && !window.NodionShare) root.classList.add('no-share'); // 플랫폼용은 연결 코드가 붙기 전까지 도전장 단추를 숨긴다
  window.Share = window.NodionShare || {
    url: hash => (own ? location.href.split(/[?#]/)[0] : HOME) + '#' + hash,
    async send({ title, text, url }) {
      if (navigator.share) { try { await navigator.share({ title, text, url }); return 'sent'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
      const all = text + '\n' + url; try { await navigator.clipboard.writeText(all); return 'copied'; } catch {} const t = document.createElement('textarea'); t.value = all; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok ? 'copied' : 'fail';
    },
    inKakao: /KAKAOTALK/i.test(navigator.userAgent), outside: u => location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u)
  };
})();
