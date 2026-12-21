const version='sfmc-command-center-v4'
const scope=self.registration.scope
const home=new URL('./',scope).href
const app=new URL('app.js?v=ops4',scope).href
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 const res=await fetch(new Request(home+'?v=ops4',{cache:'reload'}))
 if(!res.ok||!(await res.clone().text()).includes('app.js?v=ops4'))throw Error('Actualización pendiente')
 await cache.put(home,res)
 await cache.addAll([app,'manifest.webmanifest'])
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const name of ['sfmc-command-center-v3','pulso-v1','sfmc-command-center-v2'])await caches.delete(name)
 await self.clients.claim()
})())
self.onfetch=e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(scope)||req.headers.has('Authorization'))return
 const path=new URL(req.url).pathname,nav=req.mode==='navigate'&&[new URL(home).pathname,new URL('index.html',home).pathname].includes(path)
 const script=path===new URL(app).pathname
 if(!nav&&!script&&!req.url.endsWith('/manifest.webmanifest'))return
 e.respondWith((async()=>{
   const cache=await caches.open(version)
   if(script&&req.url!==app&&['','?v=f05fb1f'].includes(new URL(req.url).search))return await cache.match(app)||fetch(app)
   try{return await fetch(req,{cache:'no-store'})}catch{return await cache.match(nav?home:req.url)||Response.error()}
 })())
}