const cacheName='bills-2027-'+"e1200e5b2ceb4419"
const files={"index.html":"9ba975f55b094c8da50a28c517ff34f86fbfdac4ce657bd02d109cc0be6928ad","app.js":"a0f0c5c82dbeedf5a25d0ed5fef1fa1946453e34d4852ae98e52f47715e30f50","theme.css":"7eff0ad9fa1472bcef36eded261a84c6e467d71e81ecc31898d1096584bfa5fd","manifest.webmanifest":"6dd0a948d088ffb8165c2114fc6855c75a8266a2b7ec2de50ad99349cb8f4434","icons.js":"622feb6b0520df48e6c40c6035d115fde025dff1154bd9b35682d9c5c69f57f2","icon180.png":"97c0007f8b8e3959b0848d9572e739ad267e189f87c144cdab0c146035f157b9","icon192.png":"d8497952212584f974e0358d2a08247e3f9829c701e3c2c26d56f6a4dcfdea0b","icon512.png":"cf520a71a493ad583baf82285143ff9126c53031b062fc167bbb0b5b2e86f07d","font.woff2":"8c2def024c1bf31aacf3624ae3c4d701269b4ec3dc765c04830839f0d36b2d9e","sync.js":"b750c27c61556b5b8b961b3d68c5af7fb767994706e15536f3d826b73e69f603","update.js":"b21e047487ed34d1624284d2b73e1b1fc2ba439fd88b628e98cc7df150006768","cloud.js":"89f082f116276885521726e062efdff76ff6615a691c1ddbe5491745c93c0abb","supabase.js":"cd6b2c20154d569a06b18f3e73493db0e2d59b2ae44dd8317a046a8613ca5246","qrcode.js":"79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c","jsQR.js":"bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859","transfer.js":"41a93353a8546008c6e3a592e4507054163a3e7b06a08f27bfbfe4b0fc8fb3e2","start.js":"e697086e524869d1357a8b7b3dbc2a3b3b082179a97484a799bcdf7dec8717fe"}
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
