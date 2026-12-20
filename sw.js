const cacheName='bills-2027-'+"e4ebe8127dde596f"
const files={"index.html":"7cfe03a609f6c4ac5dacba5d27b8904c8ad71af4b68810327fa29238067c148b","app.js":"2778a727294ed54f70f2be6ef0055a4f7987d46116bbf533b1c1388865ba78a6","theme.css":"452236516c5124ebc8e075261ddbd0c97b13a46aa5656d530a4528b898e037bd","manifest.webmanifest":"6dd0a948d088ffb8165c2114fc6855c75a8266a2b7ec2de50ad99349cb8f4434","icons.js":"622feb6b0520df48e6c40c6035d115fde025dff1154bd9b35682d9c5c69f57f2","icon180.png":"97c0007f8b8e3959b0848d9572e739ad267e189f87c144cdab0c146035f157b9","icon192.png":"d8497952212584f974e0358d2a08247e3f9829c701e3c2c26d56f6a4dcfdea0b","icon512.png":"cf520a71a493ad583baf82285143ff9126c53031b062fc167bbb0b5b2e86f07d","font.woff2":"8c2def024c1bf31aacf3624ae3c4d701269b4ec3dc765c04830839f0d36b2d9e","sync.js":"82380683892079613d2367eece9b993dcf77bf8a04937fda6588e4c28e08221c","update.js":"b21e047487ed34d1624284d2b73e1b1fc2ba439fd88b628e98cc7df150006768","cloud.js":"89f082f116276885521726e062efdff76ff6615a691c1ddbe5491745c93c0abb","supabase.js":"cd6b2c20154d569a06b18f3e73493db0e2d59b2ae44dd8317a046a8613ca5246","start.js":"e697086e524869d1357a8b7b3dbc2a3b3b082179a97484a799bcdf7dec8717fe"}
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await Promise.all(Object.entries(files).map(async ([file,hash])=>{
  const response=await fetch(file,{cache:'no-store'})
  if(!response.ok)throw Error(file)
  const bytes=await response.clone().arrayBuffer()
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  if(hash!==digest)throw Error('Incomplete release '+file)
  await cache.put(file,response)
 }))
 if(!self.registration.active||await caches.has('bills-2027-v1'))await self.skipWaiting()
})())
self.onmessage=e=>{if(e.data==='install')e.waitUntil(self.skipWaiting())}
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const name of await caches.keys())if(name.startsWith('bills-2027-')&&name!==cacheName)await caches.delete(name)
})())
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
 const file=url.href.slice(self.registration.scope.length).split('?')[0]||'index.html'
 if(Object.hasOwn(files,file))e.respondWith(caches.open(cacheName).then(c=>c.match(file)).then(hit=>hit||fetch(e.request)))
}
