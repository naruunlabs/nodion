// 게임 하나만 저장해 두는 설치용 파일. tools/build.mjs 가 이름과 파일 목록을 채운다(직접 고치지 않아도 된다)
// 인터넷이 있으면 새 파일을, 없으면 저장해 둔 파일을 쓴다. 다른 게임의 저장분은 건드리지 않는다
const ID = 'nodion-taektap-', NAME = ID + '1.5.1-bb89e46a', FILES = ["./","bgm.js","bgm.mp3","core.js","fit.js","game.js","icon-192.png","icon-512.png","img/belt.webp","img/board.webp","img/dawn.jpg","img/dojang.jpg","img/fist.webp","img/fistg.webp","img/gold.webp","img/hanok.jpg","img/ice.webp","img/pot.webp","img/snow.jpg","img/tile1.webp","img/tile2.webp","img/tile3.webp","index.html","manifest.webmanifest","phone.css","pwa.js","share.js","snd.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(ID) && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
async function audioResponse(req) {
  const cache = await caches.open(NAME);
  const full = await cache.match(req.url, {ignoreSearch:true});
  if(!full) return fetch(req);
  const range = req.headers.get('range');
  if(!range) return full;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range);
  if(!m || !(m[1] || m[2])) return full;
  const blob=await full.blob(), n=blob.size;
  const from=m[1]?Number(m[1]):Math.max(0,n-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1;
  if(from>end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(blob.slice(from,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
    'Content-Range':'bytes '+from+'-'+end+'/'+n,'Content-Length':String(end-from+1)
  }});
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  if(new URL(req.url).pathname.endsWith('.mp3')){e.respondWith(audioResponse(req));return;}
  e.respondWith((async()=>{
    const cache=await caches.open(NAME);
    try {
      const r=await fetch(req);
      if(r.ok && r.status===200) await cache.put(req,r.clone()).catch(()=>{});
      return r;
    } catch {
      return (await cache.match(req,{ignoreSearch:true})) ||
        (req.mode==='navigate' ? cache.match('index.html') : Response.error());
    }
  })());
});
