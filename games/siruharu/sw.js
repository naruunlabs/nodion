// 게임 하나만 저장해 두는 설치용 파일. tools/build.mjs 가 이름과 파일 목록을 채운다(직접 고치지 않아도 된다)
// 인터넷이 있으면 새 파일을, 없으면 저장해 둔 파일을 쓴다. 다른 게임의 저장분은 건드리지 않는다
const ID = 'nodion-siruharu-', NAME = ID + '0.1.0-ff206a39', FILES = ["./","core.js","fit.js","game.js","gl.js","icon-192.png","icon-512.png","img/cover.jpg","img/h_body_l.webp","img/h_body_r.webp","img/h_head.webp","img/h_hind.webp","img/h_leg.webp","img/h_lid0.webp","img/h_lid1.webp","img/h_line0.webp","img/h_line1.webp","img/h_ruff.webp","img/h_sleep.webp","img/h_tail.webp","img/h_thigh.webp","img/parts.json","img/s_body.webp","img/s_head.webp","img/s_hind.webp","img/s_leg.webp","img/s_lid0.webp","img/s_lid1.webp","img/s_line0.webp","img/s_line1.webp","img/s_ruff.webp","img/s_sleep.webp","img/s_tail.webp","img/s_thigh.webp","index.html","manifest.webmanifest","phone.css","pwa.js","rig.js","room.js","snd.js","style.css"];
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
