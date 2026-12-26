// Одна согласованная версия уроков и кода на случай отключения сети.
const PREFIX='english-path:'+self.registration.scope+':', C=PREFIX+'v2.4';
const files=['./','./index.html','./style.css','./app.js','./manifest.json','./icon.svg','./icon-180.png','./icon-192.png','./icon-512.png',...['abc','meta','lv1','lv2','lv3','lv4','lv5'].map(f=>'./data/'+f+'.js')].map(x=>new URL(x,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(async c=>{for(const f of files)await c.add(new Request(f,{cache:'reload'}));}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);u.search='';if(e.request.method==='GET'&&files.includes(u.href))e.respondWith(caches.open(C).then(c=>c.match(u.href)).then(r=>r||fetch(e.request)));});
