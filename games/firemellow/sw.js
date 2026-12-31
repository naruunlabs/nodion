// 게임 하나만 저장해 두는 설치용 파일. tools/build.mjs 가 이름과 파일 목록을 채운다(직접 고치지 않아도 된다)
// 인터넷이 있으면 새 파일을, 없으면 저장해 둔 파일을 쓴다. 다른 게임의 저장분은 건드리지 않는다
const ID = 'nodion-firemellow-', NAME = ID + '1.13.0-09e2272a', FILES = ["./","bgm.js","bgm.mp3","camp-core.js","camp.js","core.js","fit.js","icon-192.png","icon-512.png","img/bob.webp","img/camper.webp","img/cloth0_0.webp","img/cloth0_1.webp","img/cloth1_0.webp","img/cloth1_1.webp","img/cloth2_0.webp","img/cloth2_1.webp","img/cloth3_0.webp","img/cloth3_1.webp","img/cloth4_0.webp","img/cloth4_1.webp","img/cloth5_0.webp","img/cloth5_1.webp","img/coast-wide.webp","img/coast.jpg","img/embers.jpg","img/f0_burnt.webp","img/f0_golden.webp","img/f0_raw.webp","img/f1_burnt.webp","img/f1_golden.webp","img/f1_raw.webp","img/f2_burnt.webp","img/f2_golden.webp","img/f2_raw.webp","img/f3_burnt.webp","img/f3_golden.webp","img/f3_raw.webp","img/fish.webp","img/forest-wide.webp","img/forest.jpg","img/grill.webp","img/haru_back.webp","img/haru_sleep.webp","img/haru_wait.webp","img/lake-wide.webp","img/lake0.jpg","img/lake1.jpg","img/lantern.webp","img/log.webp","img/p-coast.webp","img/p-forest.webp","img/p-lake.webp","img/p-river.webp","img/p-tent.webp","img/p-valley.webp","img/peg.webp","img/raccoon.webp","img/reel.webp","img/river-wide.webp","img/river.jpg","img/s_chair.webp","img/s_lantern.webp","img/s_mug.webp","img/s_rod.webp","img/s_tarp.webp","img/shore.jpg","img/siru_back.webp","img/siru_sleep.webp","img/siru_wait.webp","img/split.webp","img/tarp0.webp","img/tarp1.webp","img/tent0_0.webp","img/tent0_1.webp","img/tent1_0.webp","img/tent1_1.webp","img/tent2_0.webp","img/tent2_1.webp","img/tent3_0.webp","img/tent3_1.webp","img/tent4_0.webp","img/tent4_1.webp","img/title.jpg","img/twig.webp","img/valley-wide.webp","img/valley.jpg","img/van.jpg","img/wall0.webp","img/wall1.webp","index.html","manifest.webmanifest","phone.css","pwa.js","river.js","snd.js","sound.js","tent.js","trip-core.js","trip.css","trip.js","weather.js"];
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
