'use strict';
(()=>{
 const button=$('sync'), config=window.financeCloud
 const status=(s,w=false)=>{button.textContent='☁  '+s;button.toggleAttribute('data-warn',w)}
 status('Set up sync')
 if(!config){
  button.onclick=()=>modal('Sync setup','<p>The private database is not connected yet. Changes stay on this device. Use Data to export a backup before switching devices.</p>')
  return
 }
 const client=supabase.createClient(config.url,config.key,{auth:{detectSessionInUrl:false}})
 const metaKey=key+'.sync.'+config.url, table='finance_plans_2027'
 const encode=p=>JSON.stringify(p,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
 let user, channel, busy=false, conflict, again=false
 addEventListener('storage',e=>{
  if(e.key!==key||!e.newValue)return
  if(dialog.open){storageError=true;status('Another tab changed the plan · reload',true);return}
  const next=JSON.parse(e.newValue)
  if(valid(next)){plan=next;render();sync()}
 })
 const read=()=>JSON.parse(localStorage.getItem(metaKey)||'null')
 const record=(revision,base)=>localStorage.setItem(metaKey,JSON.stringify({owner:user.id,revision,base}))
 function adopt(row){
  if(!valid(row.plan))throw Error()
  if(encode(plan)!==encode(row.plan)){
   localStorage.setItem(key+'.previous',JSON.stringify(plan))
   localStorage.setItem(key,JSON.stringify(row.plan))
   plan=row.plan;render()
  }
  record(row.revision,encode(row.plan))
  conflict=null;status('Synced')
 }
 async function sync(){
  if(!user)return
  if(busy){again=true;return}
  if(storageError)return status('Export needed',true)
  if(!navigator.onLine)return status('Offline · saved here',true)
  if(dialog.open||document.hidden)return
  busy=true
  try{
   const meta=read()
   if(meta&&meta.owner!==user.id)return status('Account mismatch',true)
   const result=await client.from(table).select('revision,plan').eq('owner',user.id)
   if(result.error)throw result.error
   if(dialog.open||storageError)return
   if(JSON.stringify(read())!==JSON.stringify(meta)){again=true;return}
   const row=result.data[0], local=encode(plan)
   if(row&&!valid(row.plan))throw Error()
   if(row&&local===encode(row.plan))return adopt(row)
   if((row?.revision??null)!==(meta?.revision??null)){
    if(row&&meta?.base===local)return adopt(row)
    conflict={row};return status('Review changes',true)
   }
   if(!meta){
    conflict={row};return status('Start sync',true)
   }
   if(row&&meta.base===local)return status('Synced')
   status('Syncing…')
   const revision=crypto.randomUUID(),payload={revision,plan:JSON.parse(local)}
   const query=row?client.from(table).update(payload).eq('owner',user.id).eq('revision',row.revision):
    client.from(table).insert({...payload,owner:user.id})
   const write=await query.select('revision')
   if(write.error&&write.error.code!=='23505')throw write.error
   if(!write.data?.length){again=true;return}
   record(revision,local);conflict=null
   if(local!==encode(plan))again=true
   else status('Synced')
  }catch{status('Sync paused · retry',true)}
  finally{busy=false;if(again){again=false;setTimeout(sync,150)}}
 }
 function connect(session){
  if(channel)client.removeChannel(channel)
  user=session?.user;conflict=null
  if(!user)return status('Sign in')
  channel=client.channel('plan').on('postgres_changes',{event:'*',schema:'public',table,filter:'owner=eq.'+user.id},sync).subscribe()
  sync()
 }
 function login(){
  modal('Sync your plan','<p>Use the same account on both devices. Sign in on a private device only. Your local plan remains here after sign-out.</p><label>Email<input type="email" id="email" autocomplete="username" required></label><label>Password<input type="password" id="password" autocomplete="current-password" minlength="8" required></label><button type="button" id="register">Create account</button>',()=>auth(false),'Sign in')
  $('register').onclick=()=>{if(form.reportValidity())auth(true)}
  async function auth(create){
   const message=$('error')
   message.textContent='Connecting…'
   try{
    const {data,error}=await client.auth[create?'signUp':'signInWithPassword']({email:$('email').value.trim(),password:$('password').value})
    if(error)throw error
    if(!data.session){message.textContent='Check your email to confirm, then sign in here.';return}
    dialog.close();connect(data.session)
   }catch(e){message.textContent=e.message}
  }
 }
 button.onclick=()=>{
  if(!user)return login()
  if(busy)return status('Syncing…')
  if(storageError)return status('Export and reload',true)
  const row=conflict?.row
  const describe=p=>p.bills.length+' bills · target '+money(p.target)
  modal('Plan sync','<p>'+esc(user.email)+' · '+esc(button.textContent)+'</p>'+
   (conflict?'<p>This device has '+describe(plan)+'. '+(row?'Cloud has '+describe(row.plan)+'. Choose which whole plan to keep. Export a backup first if you need both.':'Upload this plan only if this device has your latest data.')+'</p>'+
   (row?'<button type="button" id="pull">Use cloud plan</button> ':'')+'<button type="button" id="push">Use this device</button>':'<p>Changes sync while the app is open and online. Signing out leaves this device’s copy in place.</p>')+
   '<button type="button" id="retry">Check now</button> <button type="button" id="logout">Sign out</button>')
  if($('pull'))$('pull').onclick=()=>{
   if(confirm('Replace the plan on this device with the cloud copy?')){adopt(row);dialog.close()}
  }
  if($('push'))$('push').onclick=()=>{
   if(confirm(row?'Replace the cloud plan with this device’s plan?':'Save this plan to your private account?')){
    record(row?.revision??null,null);conflict=null;dialog.close();sync()
   }
  }
  $('retry').onclick=()=>{dialog.close();sync()}
  $('logout').onclick=async()=>{const {error}=await client.auth.signOut({scope:'local'});if(!error){connect(null);dialog.close()}else $('error').textContent=error.message}
 }
 window.syncPlan=sync
 client.auth.onAuthStateChange?.((event,session)=>{
  if(user&&user.id!==session?.user.id)location.reload()
 })
 addEventListener('online',sync);addEventListener('offline',sync)
 document.addEventListener('visibilitychange',sync)
 dialog.addEventListener('close',sync)
 setInterval(sync,60000)
 client.auth.getSession().then(({data})=>connect(data.session)).catch(()=>status('Sign in'))
})()
