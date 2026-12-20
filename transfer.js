'use strict';
(()=>{
 const previous=key+'.beforeQR',chunk=800
 async function digest(bytes){
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash,0,8),b=>b.toString(16).padStart(2,'0')).join('')
 }
 function replace(next){
  try{
   const text=JSON.stringify(next)
   localStorage.setItem(previous,JSON.stringify(plan))
   localStorage.setItem(key,text)
  }catch{
   $('error').textContent='Could not save both plans. Export a backup and free up storage first.'
   return
  }
  plan=next;storageError=false;dialog.close();render()
  $('release').textContent='Plan saved on this device.'
  window.syncPlan?.()
 }
 function review(next,restore=false){
  if(!valid(next))throw Error()
  modal(restore?'Restore previous plan?':'Import scanned plan?',
   '<p>'+next.bills.length+' bills · Monthly target '+money(next.target)+' · Base pay '+money(next.base)+'</p>'+
   '<p>This replaces all months and income settings. A recovery copy stays on this device under Scan QR Code. If sync is connected, changes can also reach other devices.</p>',
   ()=>replace(next),restore?'Restore plan':'Replace plan')
 }
 $('generateQR').onclick=async()=>{
  modal('Generate QR Code','<p id="qrStatus">Preparing your plan…</p>')
  const status=$('qrStatus')
  try{
   const raw=new TextEncoder().encode(JSON.stringify(plan))
   if(raw.length>4000000||!valid(plan))throw Error()
   const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))
   const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
   let binary=''
   for(const b of bytes)binary+=String.fromCharCode(b)
   const data=btoa(binary),id=await digest(bytes),count=Math.ceil(data.length/chunk)
   if(!dialog.open||!status.isConnected)return
   let index=0
   modal('Generate QR Code','<p>On your phone, open the Home Screen app and tap <b>Scan QR Code</b>.</p>'+
    '<canvas id="qrImage" aria-label="Private plan QR code"></canvas>'+
    (count>1?'<div class="row" id="qrSteps"><button type="button" id="qrBack">Back</button><small id="qrCount"></small><button type="button" id="qrNext">Next</button></div>':'')+
    '<small>Anyone who scans this code can read your plan. Keep it private and close it when finished.</small>')
   function draw(){
    const qr=qrcode(0,'M')
    qr.addData(['BILLS27',id,index,count,data.slice(index*chunk,(index+1)*chunk)].join(':'),'Byte')
    qr.make()
    const canvas=$('qrImage'),ctx=canvas.getContext('2d'),n=qr.getModuleCount()
    const modules=n+8
    const scale=Math.max(3,Math.min(6,Math.floor(Math.min(form.clientWidth,innerHeight*0.65)/modules)))
    canvas.style.width=modules*scale+'px'
    canvas.width=canvas.height=modules*6
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle='black'
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*6,(y+4)*6,6,6)
    if(count>1){
     $('qrCount').textContent=(index+1)+' of '+count
     $('qrBack').disabled=index===0;$('qrNext').disabled=index===count-1
     $('qrBack').onclick=()=>{index--;draw()}
     $('qrNext').onclick=()=>{index++;draw()}
    }
   }
   draw()
  }catch{if(dialog.open)$('error').textContent='Unable to generate a code. Try an updated browser or use Data → Export JSON.'}
 }
 $('scanQR').onclick=async()=>{
  modal('Scan QR Code','<p>Point your camera at the code on the other device.</p>'+
   '<video id="qrCamera" autoplay muted playsinline></video><small role="status" id="qrStatus">Starting camera…</small>'+
   '<input type="file" hidden id="qrFile" accept="image/*"><button type="button" id="qrPhoto">Choose QR image</button>'+
   '<button type="button" hidden id="qrRestore">Restore previous plan</button>')
  const video=$('qrCamera'),status=$('qrStatus'),input=$('qrFile')
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  let stream,timer,group,busy=false
  const parts=new Map()
  const live=()=>dialog.open&&video.isConnected
  function stop(){
   clearTimeout(timer)
   stream?.getTracks().forEach(t=>t.stop())
   video.srcObject=null
   document.removeEventListener('visibilitychange',hide)
  }
  function hide(){if(document.hidden){
   stop();video.hidden=true
   status.textContent='Camera paused. Reopen the scanner to resume or choose a QR image.'
  }}
  document.addEventListener('visibilitychange',hide)
  dialog.addEventListener('close',stop,{once:true})
  try{
   const old=localStorage.getItem(previous)
   if(old){
    $('qrRestore').hidden=false
    $('qrRestore').onclick=()=>{stop();review(JSON.parse(old),true)}
   }
  }catch{}
  async function read(source,w,h){
   if(!live()||busy||!w||!h)return
   busy=true
   try{
    const scale=Math.min(1,1400/Math.max(w,h))
    canvas.width=w*scale;canvas.height=h*scale
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    const frame=ctx.getImageData(0,0,canvas.width,canvas.height)
    const code=jsQR(frame.data,frame.width,frame.height,{inversionAttempts:'dontInvert'})
    if(!code){if(source!==video)status.textContent='No QR code found. Try a clearer image.';return}
    const match=/^BILLS27:([a-f0-9]{16}):(\d{1,4}):(\d{1,4}):([A-Za-z0-9+/=]{1,800})$/.exec(code.data)
    if(!match){status.textContent='Scan a code generated by this dashboard.';return}
    const [,id,i,n,piece]=match,count=Number(n)
    if(+i>=count||count>6700)throw Error()
    if(group&&group!==id+':'+n){status.textContent='Different plan. Close and reopen to start again.';return}
    group=id+':'+n
    parts.set(+i,piece)
    if(parts.size<count){status.textContent=parts.size+' of '+count+' scanned. Show the next code.';return}
    const bytes=Uint8Array.from(atob(Array.from({length:count},(_,j)=>parts.get(j)).join('')),c=>c.charCodeAt(0))
    if(await digest(bytes)!==id)throw Error()
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
    const chunks=[]
    let size=0
    while(true){
     const {value,done}=await reader.read()
     if(done)break
     size+=value.length
     if(size>4000000){await reader.cancel();throw Error()}
     chunks.push(value)
    }
    const next=JSON.parse(await new Blob(chunks).text())
    if(!valid(next))throw Error()
    if(live()){stop();review(next)}
   }catch{parts.clear();group=null;status.textContent='Invalid or damaged code. Your plan is unchanged.'}
   finally{busy=false}
  }
  $('qrPhoto').onclick=()=>input.click()
  input.onchange=async()=>{
   const file=input.files[0];input.value=''
   if(!file)return
   try{
    const bitmap=await createImageBitmap(file)
    await read(bitmap,bitmap.width,bitmap.height)
    bitmap.close()
   }catch{status.textContent='Unable to open image.'}
  }
  async function tick(){
   if(!live())return stop()
   if(video.readyState>=2)await read(video,video.videoWidth,video.videoHeight)
   if(live())timer=setTimeout(tick,220)
  }
  try{
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})
   if(!live())return stop()
   video.srcObject=stream;await video.play()
   status.textContent='Keep the entire code in view.'
   tick()
  }catch{stop();video.hidden=true;status.textContent='Camera unavailable. Allow camera access or choose a QR image.'}
 }
})()
