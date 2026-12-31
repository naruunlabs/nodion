// 게임 하나만 저장해 두는 설치용 파일. tools/build.mjs 가 이름과 파일 목록을 채운다(직접 고치지 않아도 된다)
// 인터넷이 있으면 새 파일을, 없으면 저장해 둔 파일을 쓴다. 다른 게임의 저장분은 건드리지 않는다
const ID = 'nodion-cafeblox-', NAME = ID + '1.8.0-a145c0a7', FILES = ["./","art.js","bgm.js","bgm.mp3","core.js","day-core.js","day.css","day.js","fit.js","icon-192.png","icon-512.png","img/cafe.jpg","img/cafe_pot.webp","img/counter.jpg","img/day/ame.webp","img/day/close.jpg","img/day/cup.webp","img/day/front.jpg","img/day/haru_happy.webp","img/day/haru_paw.webp","img/day/haru_sleep.webp","img/day/haru_wait.webp","img/day/machine.webp","img/day/milk.webp","img/day/milk_open.webp","img/day/siru_happy.webp","img/day/siru_paw.webp","img/day/siru_sleep.webp","img/day/siru_wait.webp","img/day/top.jpg","img/day/wall.jpg","img/day/water.webp","img/g_cat0.webp","img/g_cat1.webp","img/g_dog0.webp","img/g_granny1.webp","img/g_painter0.webp","img/g_painter1.webp","img/g_student0.webp","img/g_student1.webp","img/g_traveler0.webp","img/g_traveler1.webp","img/latte.webp","img/plank.jpg","img/room0.jpg","img/room0n.jpg","img/room1.jpg","img/room1n.jpg","img/room2.jpg","img/room2n.jpg","img/room3.jpg","img/room3n.jpg","img/t_berry.webp","img/t_choco.webp","img/t_coffee.webp","img/t_milk.webp","img/t_water.webp","img/who_cat.webp","img/who_cat_h.webp","img/who_dog.webp","img/who_dog_h.webp","img/who_granny.webp","img/who_granny_h.webp","img/who_painter.webp","img/who_painter_h.webp","img/who_student.webp","img/who_student_h.webp","img/who_traveler.webp","img/who_traveler_h.webp","index.html","manifest.webmanifest","phone.css","puzzle.html","pwa.js","share.js","snd.js"];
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
