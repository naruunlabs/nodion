// 세 게임을 묶어 저장하던 옛 설치 파일을 정리한다. 이제 게임마다 자기 폴더의 sw.js 를 쓴다
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nodion-games-')).map(n => caches.delete(n)))).then(() => self.registration.unregister())));
