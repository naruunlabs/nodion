// 보내기: 올리는 곳에 따라 이 파일만 바꾼다(우리 주소 = 폰 공유 창, 토스 = window.NodionShare 를 미리 만들어 두면 그쪽을 쓴다)
(function () {
  const HOME = 'https://nodion.kr/games/', own = /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname);
  window.Share = window.NodionShare || {
    url: (page, hash) => (own ? new URL(page, location.href).href.split('#')[0] : HOME + page) + '#' + hash,
    async send({ title, text, url }) {
      if (navigator.share) { try { await navigator.share({ title, text, url }); return 'sent'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
      const all = text + '\n' + url; try { await navigator.clipboard.writeText(all); return 'copied'; } catch {} const t = document.createElement('textarea'); t.value = all; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok ? 'copied' : 'fail';
    },
    inKakao: /KAKAOTALK/i.test(navigator.userAgent), outside: u => location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u)
  };
})();
