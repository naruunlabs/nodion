// 홈 화면 설치용. 자기 주소로 직접 열렸을 때만 켠다(claude.ai 안이나 파일로 열면 아무것도 하지 않는다)
(function () {
  let top1 = false; try { top1 = window.top === window.self; } catch {}
  if (!top1 || !/^https?:$/.test(location.protocol) || /claude/.test(location.hostname)) return;
  const add = (rel, href) => { if (document.querySelector(`link[rel="${rel}"]`)) return; const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.append(l); };
  add('manifest', 'manifest.webmanifest'); add('apple-touch-icon', 'icon-192.png');
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
})();
