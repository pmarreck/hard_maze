const prefix = 'hardmaze:'+self.registration.scope+':'
const version = prefix+'BUILD_KEY'
const assets = ASSET_LIST
self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version)
    const requests=Object.entries(assets).map(([file,integrity])=>
      new Request(file,{cache:'reload',integrity}))
    await cache.addAll(requests)
    // The open game stays in memory. Only a navigation uses the new shell.
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()) {
      if(key.startsWith(prefix) && key!==version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||!url.href.startsWith(self.registration.scope)) return
  const file=url.href.slice(self.registration.scope.length).split('?')[0]||'index.html'
  if(Object.hasOwn(assets,file)) event.respondWith(caches.open(version)
    .then(cache=>cache.match(file)).then(hit=>hit||fetch(event.request)))
})
