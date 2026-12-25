// 每次發行使用獨立離線快取；網路正常時優先取得伺服器版本。
const CACHE='kotoba-v18-19';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const INDEX=new URL('./index.html',self.registration.scope).href;
const ROOT=new URL('./',self.registration.scope).href;
self.addEventListener('install',event=>{
  // 安裝時略過瀏覽器 HTTP 快取，避免將舊版 HTML 存進新版離線快取。
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope).href,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  // 僅清除本 App 舊版 Cache Storage；不接觸 localStorage 的收藏與考試紀錄。
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('kotoba-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  const navigation=request.mode==='navigate';
  const isIndex=url.pathname===new URL(INDEX).pathname||url.pathname===new URL(ROOT).pathname;
  const key=navigation&&isIndex?INDEX:request;
  // 線上優先，導航強制重新驗證；離線仍可使用最後成功取得的版本。
  event.respondWith((async()=>{
    try{
      const response=await fetch(request,{cache:navigation?'no-store':'no-cache'});
      if(response.ok){
        try{
          const cache=await caches.open(CACHE);
          await cache.put(key,response.clone());
        }catch(error){console.warn('離線快取寫入失敗',error)}
        return response;
      }
      if(response.status<500)return response;
      const cache=await caches.open(CACHE);
      return (await cache.match(key))||(navigation&&isIndex?await cache.match(ROOT):undefined)||response;
    }catch(error){
      try{
        const cache=await caches.open(CACHE);
        return (await cache.match(key))||(navigation&&isIndex?await cache.match(ROOT):undefined)||Response.error();
      }catch{return Response.error()}
    }
  })());
});
