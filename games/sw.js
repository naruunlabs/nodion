// 인터넷이 있으면 새 파일을, 없으면 저장해 둔 파일을 쓴다. 이 폴더 밖은 건드리지 않는다
const IMGS = ['img/belt.webp', 'img/board.webp', 'img/cafe.jpg', 'img/card_fire.jpg', 'img/counter.jpg', 'img/dawn.jpg', 'img/dojang.jpg', 'img/embers.jpg', 'img/f0_burnt.webp', 'img/f0_golden.webp', 'img/f0_raw.webp', 'img/f1_burnt.webp', 'img/f1_golden.webp', 'img/f1_raw.webp', 'img/f2_burnt.webp', 'img/f2_golden.webp', 'img/f2_raw.webp', 'img/fist.webp', 'img/fistg.webp', 'img/gold.webp', 'img/g_cat0.webp', 'img/g_cat1.webp', 'img/g_dog0.webp', 'img/g_granny1.webp', 'img/g_painter0.webp', 'img/g_painter1.webp', 'img/g_student0.webp', 'img/g_student1.webp', 'img/g_traveler0.webp', 'img/g_traveler1.webp', 'img/hanok.jpg', 'img/ice.webp', 'img/lake0.jpg', 'img/lake1.jpg', 'img/lantern.webp', 'img/latte.webp', 'img/log.webp', 'img/og.jpg', 'img/plank.jpg', 'img/pot.webp', 'img/cafe_pot.webp', 'img/raccoon.webp', 'img/room0.jpg', 'img/room0n.jpg', 'img/room1.jpg', 'img/room1n.jpg', 'img/room2.jpg', 'img/room2n.jpg', 'img/room3.jpg', 'img/room3n.jpg', 'img/shore.jpg', 'img/snow.jpg', 'img/split.webp', 'img/tarp0.webp', 'img/tarp1.webp', 'img/tile1.webp', 'img/tile2.webp', 'img/tile3.webp', 'img/twig.webp', 'img/t_berry.jpg', 'img/t_berry.webp', 'img/t_choco.jpg', 'img/t_choco.webp', 'img/t_coffee.jpg', 'img/t_coffee.webp', 'img/t_milk.jpg', 'img/t_milk.webp', 'img/t_water.jpg', 'img/t_water.webp', 'img/wall0.webp', 'img/wall1.webp', 'img/who_cat.webp', 'img/who_cat_h.webp', 'img/who_dog.webp', 'img/who_dog_h.webp', 'img/who_granny.webp', 'img/who_granny_h.webp', 'img/who_painter.webp', 'img/who_painter_h.webp', 'img/who_student.webp', 'img/who_student_h.webp', 'img/who_traveler.webp', 'img/who_traveler_h.webp'];
const NAME = 'nodion-games-1.4.1', FILES = ['bgm.js','break-bgm.mp3','cafe-bgm.mp3','fire-bgm.mp3','index.html', 'phone.css', 'pwa.js', 'fit.js', 'share.js', 'break.html', 'break.js', 'break-core.js', 'snd.js', 'cafe.html', 'cafe-core.js', 'cafe-art.js', 'fire.html', 'fire-core.js', 'fire-sound.js', 'camp-core.js', 'camp.js', 'weather.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', IMGS].flat();
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('nodion-games-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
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
