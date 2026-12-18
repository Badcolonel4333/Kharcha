function queued(mode,value){
 return new Promise((resolve,reject)=>{
 const db=indexedDB.open('kharcha-quick-v1',1)
 db.onupgradeneeded=()=>db.result.createObjectStore('pending',{keyPath:'id'})
 db.onerror=()=>reject(db.error)
 db.onsuccess=()=>{
 const tx=db.result.transaction('pending','readwrite'),s=tx.objectStore('pending')
 let r
 if(mode==='put')s.put(value)
 else if(mode==='delete')value.forEach(x=>s.delete(x.id))
 else r=s.getAll()
 tx.oncomplete=()=>{db.result.close();resolve(r?.result)}
 tx.onabort=()=>reject(tx.error)
 }
 })
}
const tag='kharcha-quick'
function preset(reg,x,body='Tap Save to record one expense'){
 return reg.showNotification('₹'+x.amount+' · '+x.category,{body,icon:'./icon-192.png',tag,data:x,actions:[{action:'save',title:'Save'}],silent:true})
}
const cacheName='kharcha-v4.5.2-shell'
const files=['./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png']
self.oninstall=e=>e.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await c.addAll(files.map(u=>new Request(u,{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(/^kharcha-v[\d.]+(-clean)?-shell$/.test(k)&&k!==cacheName)await caches.delete(k)
 await clients.claim()
})())
self.onfetch=e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(cacheName)
 if(r.mode==='navigate'&&new URL(r.url).pathname.match(/\/(index\.html)?$/)){
 const page=await c.match('./index.html')
 return page||fetch(r)
 }
 return await c.match(r)||fetch(r)
 })())
}
self.onnotificationclick=e=>{
 const n=e.notification,x=n.data
 if(n.tag!==tag)return
 n.close()
 e.waitUntil((async()=>{
 if(e.action!=='save'){await clients.openWindow('./?a=add');return}
 const d=new Date(),date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 try{await queued('put',{...x,date,note:''})}catch{return preset(self.registration,x,'Save failed. Tap Save to retry.')}
 for(const c of await clients.matchAll({type:'window'}))c.postMessage('saved')
 await preset(self.registration,{...x,id:crypto.randomUUID()},'Saved on device. Tap Save again for another.')
 })())
}
