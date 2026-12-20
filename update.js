'use strict';
(()=>{
 const btn=$('update'),msg=$('release')
 const ready=()=>{btn.textContent='↻  Update ready';msg.textContent='Tap to install the new version.'}
 btn.textContent='↻  Update'
 let installing=false
 if(!navigator.serviceWorker){btn.disabled=true;msg.textContent='Open the installed app or the secure site to update.';return}
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(installing)location.reload()
  else if(navigator.serviceWorker.controller)btn.textContent='↻  Update'
 })
 const registration=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
 registration.then(reg=>{
  if(reg.waiting)ready()
  reg.onupdatefound=()=>{
   const worker=reg.installing
   worker.onstatechange=()=>{
    if(worker.state==='installed'&&reg.active)ready()
    if(worker.state==='redundant')msg.textContent='Release incomplete. Retry shortly.'
   }
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})})
 }).catch(()=>msg.textContent='Offline setup failed. Retry online.')
 btn.onclick=async()=>{
  if(storageError){msg.textContent='Export your plan before reloading.';return}
  try{
   const reg=await registration
   msg.textContent='Checking for updates…'
   if(!reg.waiting)await reg.update()
   const worker=reg.installing
   if(worker)await new Promise((resolve,reject)=>{
    worker.addEventListener('statechange',()=>{
     if(['installed','activated'].includes(worker.state))resolve()
     if(worker.state==='redundant')reject()
    })
   })
   if(reg.waiting){
    installing=true;msg.textContent='Updating…';reg.waiting.postMessage('install')
   }else{msg.textContent='App is up to date.';window.syncPlan?.()}
  }catch{msg.textContent='Update unavailable. Check your connection and retry.'}
 }
})()
