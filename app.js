'use strict'
const $=id=>document.getElementById(id), key='bills.plan.2027.v1'
const names='January February March April May June July August September October November December'.split(' ')
const cats=['Housing','Cards','Transport','Services','Loans','Food','Other']
const defaultHues=defaultGels.map(g=>gels[g][1])
const neon=h=>'hsl('+h+',100%,63%)'
const validHues=h=>Array.isArray(h)&&h.length===cats.length&&h.every(v=>Number.isInteger(v)&&v>=0&&v<360)
const symbol=['home','credit-card','car','bolt','wallet','shopping-cart','receipt']
const icon=n=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">'+icons[n]+'</svg>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const money=n=>n===null?'Unset':usd.format(n/100), color=i=>'var(--c'+i+')'
let plan=initial,m=new Date().getFullYear()===2027?new Date().getMonth():0,storageError=false
const validMoney=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999
const month=n=>Number.isInteger(n)&&n>=0&&n<12
const incomeTypes=['Raise','Promotion','Second job','Overtime','Bonus','Allowance','Rental','Other']
function incomeSources(p){
 if(p.version===2)return p.sources
 return [
  {type:'Raise',amount:p.raise,start:0,end:11},
  {type:'Promotion',amount:p.promo,start:3,end:11}
 ]
}
function validIncome(p){
 if(p.version===1)return validMoney(p.raise)&&validMoney(p.promo)
 return p.version===2&&Array.isArray(p.sources)&&p.sources.length<=1000&&p.sources.every(s=>
  s&&incomeTypes.includes(s.type)&&validMoney(s.amount)&&month(s.start)&&month(s.end)&&s.start<=s.end)
}
const extraIncome=(sources,j)=>sources.reduce((sum,s)=>sum+(s.start<=j&&j<=s.end?s.amount:0),0)
function valid(p){
 if(p.gels!==undefined&&(!validHues(p.gels)||p.gels.some(g=>g>=gels.length)))return false
 if(p.hues!==undefined&&!validHues(p.hues))return false
 return validIncome(p)&&[p.base,p.bah].every(v=>v===null||validMoney(v))&&validMoney(p.target)&&typeof p.on==='boolean'&&month(p.move)&&Array.isArray(p.bills)&&p.bills.length<=1000&&p.bills.every(b=>
 typeof b.name==='string'&&b.name.trim()&&b.name.length<=100&&typeof b.note==='string'&&b.note.length<=300&&cats.includes(b.cat)&&typeof b.drop==='boolean'&&(b.amount===null||validMoney(b.amount))&&Array.isArray(b.changes)&&b.changes.length<=12&&b.changes.every((c,i,a)=>month(c.m)&&validMoney(c.value)&&c.value<(i?a[i-1].value:b.amount)&&(!i||c.m>a[i-1].m)))
}
try{let v=localStorage.getItem(key);if(v){let p=JSON.parse(v);if(!valid(p))throw Error();plan=p}}catch{storageError=true}
const moved=j=>plan.on&&j>=plan.move
const active=(b,j)=>b.changes.filter(c=>c.m<=j).at(-1)
const price=(b,j)=>moved(j)&&b.drop?0:active(b,j)?.value??b.amount
function project(j){
 let values=cats.map(()=>0),saved=0,missing=0
 for(const b of plan.bills){
  const v=price(b,j)
  if(v===null)missing++
  values[cats.indexOf(b.cat)]+=v??0
  saved+=(b.amount??0)-(v??0)
 }
 const income=(plan.base??0)+extraIncome(incomeSources(plan),j)+(moved(j)?0:plan.bah??0)
 const bills=values.reduce((a,b)=>a+b,0)
 return {values,saved,missing,income,bills,net:income-bills}
}
const options=j=>names.map((n,k)=>'<option value="'+k+'" '+(k===j?'selected':'')+'>'+n+'</option>').join('')
for(const [id,n,t] of [['data','database','Data'],['settings','adjustments-horizontal','Income & target'],['prev','chevron-left'],['next','chevron-right'],['left','chevron-left'],['right','chevron-right'],['add','plus','Add bill']])$(id).innerHTML=icon(n)+(t?'<span>'+t+'</span>':'')
$('month').innerHTML=options(m)
let year
function choose(j){
 if(!month(j))return
 m=j;render()
 const t=$('timeline'),b=t.children[m]
 t.scrollTo({left:b.offsetLeft-(t.clientWidth-b.clientWidth)/2,behavior:'smooth'})
}
$('month').onchange=e=>choose(+e.target.value)
$('prev').onclick=()=>choose(m-1);$('next').onclick=()=>choose(m+1)
for(const id of ['left','right'])$(id).onclick=()=>$('timeline').scrollBy({left:(id==='left'?-1:1)*$('timeline').clientWidth*.85,behavior:'smooth'})
function save(){
 if(!storageError)try{localStorage.setItem(key,JSON.stringify(plan))}catch{storageError=true}
 dialog.close();render();window.syncPlan?.()
}
function render(){
 ;(plan.hues??defaultHues).forEach((h,i)=>applyGel(i,(plan.gels??defaultGels)[i],h))
 year=names.map((_,j)=>project(j))
 const d=year[m],wait=year.slice(m).findIndex(v=>v.bills<plan.target&&!v.missing)
 $('month').value=m;$('prev').disabled=!m;$('next').disabled=m===11
 $('warning').innerHTML=(storageError?'<p class="bad">Storage unavailable or unreadable. Changes are temporary. Export a backup.</p>':'')+
 (!plan.bills.length?'<button onclick="backup()">Import your private plan or add your first bill</button>':
 d.missing||plan.base===null||(!moved(m)&&plan.bah===null)?'<div class="notice">'+icon('info-circle')+'<span>Partial forecast · '+[d.missing?d.missing+' unset bill'+(d.missing===1?'':'s'):'',plan.base===null?'base pay unset':'',!moved(m)&&plan.bah===null?'BAH unset':''].filter(Boolean).join(' · ')+'. Blank amounts count as $0.</span><button id="fill">Review</button></div>':'')
 if($('fill'))$('fill').onclick=review
 $('save').textContent=storageError?'Export to keep your edits':'Saved on this device · 2027 forecast in USD'
 $('stats').innerHTML=[
 ['receipt','Total bills',money(d.bills),names[m]+' 2027',''],
 ['wallet',d.net<0?'Shortfall':'Surplus',money(Math.abs(d.net)),money(d.income)+' income',d.net<0?'bad':'good'],
 ['pig-money','Yearly savings',money(year.reduce((s,v)=>s+v.saved,0)),'From cuts & reductions',''],
 ['target','Below target',d.missing||!plan.bills.length?'Pending':wait<0?'Not in 2027':wait===0?'Now':wait+' mo',d.missing||!plan.bills.length?'Enter missing bills':wait<0?'No month below target':names[m+wait]+' 2027','']
 ].map(([n,l,v,f,c])=>'<section><div class="row">'+icon(n)+l+'</div><strong class="'+c+'">'+v+'</strong><small>'+f+'</small></section>').join('')
 $('when').textContent=names[m]
 $('target').innerHTML=icon('target')+money(plan.target).replace(/\.00$/,'')
 let angle=0,parts=[],slices=[],layers='',rows=''
 d.values.forEach((v,i)=>{if(!v)return
 let end=angle+v/d.bills*360
 const share=100*v/d.bills
 slices.push({end,name:cats[i],percent:share<0.1?'<0.1%':Number(share.toFixed(1))+'%'})
 layers+='<span class="gelArc" style="background-image:var(--tile'+i+');mask-image:conic-gradient(transparent 0 '+angle+'deg,black '+angle+'deg '+end+'deg,transparent '+end+'deg)"></span>'
 parts.push(color(i)+' '+angle+'deg '+end+'deg');angle=end
 rows+='<div class="row"><button class="swatch" aria-label="Change '+cats[i]+' color" style="--tile:var(--tile'+i+');--tone:'+color(i)+'" onclick="pickHue('+i+')"></button>'+cats[i]+'<i></i><b>'+money(v)+'</b></div>'
 })
 $('mix').innerHTML='<div class="ring" style="background:conic-gradient('+(parts.join(',')||'var(--edge),var(--edge)')+')"><div><small>Of income</small><strong>'+(d.income?Math.round(100*d.bills/d.income)+'%':'—')+'</strong></div>'+layers+'</div><div class="parts">'+(rows||'No bills this month')+'</div>'
 if(slices.length)bindBreakdown(slices)
 $('timeline').innerHTML=year.map((v,j)=>'<button aria-pressed="'+(j===m)+'" onclick="choose('+j+')"><b>'+names[j]+(v.missing?' *':'')+'</b><span>Income <b>'+money(v.income)+'</b></span><span>Bills <b>'+money(v.bills)+'</b></span><span class="'+(v.net<0?'bad':'good')+'">'+(v.net<0?'Short':'Left')+' <b>'+money(Math.abs(v.net))+'</b></span></button>').join('')
 $('list').innerHTML=plan.bills.map((b,i)=>{
 const k=cats.indexOf(b.cat),v=price(b,m),c=active(b,m),locked=moved(m)&&b.drop
 return '<div class="bill"><button class="name" onclick="edit('+i+')"><span style="color:'+color(k)+'">'+icon(symbol[k])+'</span><div>'+esc(b.name)+'<small>'+b.cat+(b.note?' · '+esc(b.note):'')+'</small></div></button><button class="amount" onclick="edit('+i+')">'+money(v)+' '+icon('pencil')+'</button><div class="actions">'+(locked?'<button onclick="settings()">On base</button>':['Keep','Reduce','Cut'].map((a,j)=>'<button aria-pressed="'+(j===(c?c.value?1:2:0))+'" onclick="action('+i+','+j+')">'+a+'</button>').join(''))+'</div><button aria-label="Delete '+esc(b.name)+'" onclick="removeBill('+i+')">'+icon('trash')+'</button>'+(b.changes.length?'<small class="schedule">'+b.changes.map(x=>names[x.m]+' → '+money(x.value)).join(' · ')+'</small>':'')+'</div>'
 }).join('')
 chart()
}

function pickHue(index){
 const hues=[...(plan.hues??defaultHues)]
 const finishes=[...(plan.gels??defaultGels)]
 let finish=finishes[index]
 const presets=Array.from({length:24},(_,i)=>i*15)
 modal(cats[index]+' color',
  '<div class="toneSample"><span>'+cats[index]+'</span><b id="angle"></b></div>'+
  '<div class="finishes">'+gels.map(([name,h],g)=>'<button type="button" style="--tone:'+gelTone(g,h)+';--tile:url('+gelTiles[g]+')">'+name+'</button>').join('')+'</div>'+
  '<div class="palette">'+presets.map(h=>'<button type="button" class="swatch" aria-label="Hue '+h+' degrees" style="--tone:'+neon(h)+'"></button>').join('')+'</div>'+
  '<label>Fine-tune hue<input id="hue" type="range" min="0" max="359" value="'+hues[index]+'"></label>'+
  '<button type="button" id="defaultHue">Restore '+cats[index]+' default</button>',
  ()=>{hues[index]=+$('hue').value;plan.hues=hues;finishes[index]=finish;plan.gels=finishes;save()},'Save color')
 const slider=$('hue'),buttons=form.querySelectorAll('.swatch')
 const tiles=form.querySelectorAll('.finishes button')
 tiles.forEach((b,g)=>b.onclick=()=>{finish=g;preview(gels[g][1])})
 function preview(h){
  slider.value=h
  form.style.setProperty('--tone',gelTone(finish,h))
  form.style.setProperty('--tile','url('+gelTiles[finish]+')')
  tiles.forEach((b,g)=>b.setAttribute('aria-pressed',g===finish))
  applyGel(index,finish,h)
  $('angle').textContent=h+'°'
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',presets[i]===h))
 }
 buttons.forEach((b,i)=>b.onclick=()=>preview(presets[i]))
 slider.oninput=()=>preview(+slider.value)
 $('defaultHue').onclick=()=>{finish=defaultGels[index];preview(defaultHues[index])}
 dialog.addEventListener('close',()=>{
  applyGel(index,(plan.gels??defaultGels)[index],(plan.hues??defaultHues)[index])
 },{once:true})
 preview(hues[index])
}

function bindBreakdown(slices){
 const ring=$('mix').querySelector('.ring'),center=ring.firstElementChild
 const label=center.querySelector('small'),value=center.querySelector('strong')
 const summary={name:label.textContent,percent:value.textContent}
 let active=summary
 function show(slice=summary){
  if(active===slice)return
  active=slice
  label.textContent=slice.name
  value.textContent=slice.percent
 }
 function inspect(e){
  const rect=ring.getBoundingClientRect()
  const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
  const radius=Math.hypot(x,y)
  if(radius<center.offsetWidth/2||radius>rect.width/2)return show()
  // CSS conic gradients start at twelve o'clock and proceed clockwise.
  const degrees=(Math.atan2(x,-y)*180/Math.PI+360)%360
  show(slices.find(slice=>degrees<slice.end))
 }
 ring.onpointermove=e=>{if(e.pointerType!=='touch')inspect(e)}
 ring.onpointerleave=e=>{if(e.pointerType!=='touch')show()}
 ring.onclick=inspect
 $('mix').querySelectorAll('.parts .row').forEach((row,i)=>{
  row.tabIndex=0
  row.onfocus=row.onmouseenter=()=>show(slices[i])
  row.onblur=row.onmouseleave=()=>show()
  row.onclick=()=>show(slices[i])
 })
}

function chart(){
 const el=$('chart'),w=el.clientWidth,h=el.clientHeight-32,L=w<450?42:58,R=16
 const max=Math.max(100,...year.flatMap(v=>[v.income,v.bills]),plan.target)
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].map(x=>x*10**Math.floor(Math.log10(max/4))).find(x=>x>=max/4)
 const X=i=>L+i*(w-L-R)/11,Y=v=>h-(h-15)*v/(4*step)
 const path=(v,rev=false)=>v.map((a,i)=>[X(i),Y(a)]).sort((a,b)=>rev?b[0]-a[0]:a[0]-b[0]).map(([x,y],i,a)=>{
 if(!i)return x+' '+y
 const [u,z]=a[i-1],t=(u+x)/2
 return ' C'+t+' '+z+' '+t+' '+y+' '+x+' '+y
 }).join('')
 let svg='<svg width="100%" height="100%" role="img" aria-label="Monthly bills, target and income. Exact figures in timeline.">'
 for(let j=0;j<=4;j++){
 const a=step*j/100
 svg+='<text x="0" y="'+(Y(step*j)+4)+'">$'+(a>=1000?a/1000+'k':a)+'</text><path stroke="var(--edge)" d="M'+L+' '+Y(step*j)+'H'+(w-R)+'"/>'
 }
 let low=year.map(()=>0)
 cats.forEach((_,k)=>{
 const high=year.map((d,i)=>low[i]+d.values[k])
 if(high.some((v,i)=>v!==low[i])){
  const band='M'+path(high)+' L'+path(low,true)+' Z'
  const finish=(plan.gels??defaultGels)[k]
  svg+='<pattern id="texture'+k+'" patternUnits="userSpaceOnUse" width="144" height="72"><image href="'+gelTiles[finish]+'" width="144" height="72"/></pattern>'
  svg+='<linearGradient id="g'+k+'" x2="0" y2="1" style="--tone:'+color(k)+'">'+
   '<stop stop-color="var(--tone)" stop-opacity=".94"/><stop offset=".16" stop-color="var(--tone)" stop-opacity=".67"/>'+
   '<stop offset=".62" stop-color="var(--tone)" stop-opacity=".19"/><stop offset="1" stop-color="var(--tone)" stop-opacity=".42"/></linearGradient>'+
   '<path fill="url(#g'+k+')" d="'+band+'"/><path fill="url(#texture'+k+')" opacity=".39" d="'+band+'"/><path fill="url(#sheen)" d="'+band+'"/>'+
   '<path d="M'+path(high)+'" fill="none" stroke="'+color(k)+'" stroke-width="1.5"/>'
 }
 low=high
 })
 svg+='<linearGradient id="sheen" x1="0" y1="0" x2=".9" y2=".35"><stop stop-color="white" stop-opacity=".02"/><stop offset=".35" stop-color="white" stop-opacity=".15"/><stop offset=".47" stop-color="white" stop-opacity=".02"/><stop offset="1" stop-color="white" stop-opacity=".07"/></linearGradient>'
 svg+='<path stroke="var(--accent)" opacity=".5" d="M'+X(m)+' 5V'+h+'"/>'
 names.forEach((n,i)=>{
 svg+='<text text-anchor="middle" x="'+X(i)+'" y="'+(h+23)+'" style="fill:'+(m===i?'var(--accent)':'var(--muted)')+'">'+n.slice(0,w<450?1:3)+'</text>'
 })
 // Paint the three reference lines after every filled area and the month cursor.
 const tracks=['bills','income','target']
 const shared=year.flatMap((v,i)=>i&&v.income===v.bills&&year[i-1].income===year[i-1].bills?
  ['<rect x="'+X(i-1)+'" width="'+(X(i)-X(i-1))+'" height="'+(h+5)+'"/>']:[])
 if(shared.length)svg+='<clipPath id="sharedPay">'+shared.join('')+'</clipPath>'
 for(const c of tracks){
  const d=c==='target'?'M'+L+' '+Y(plan.target)+'H'+(w-R):'M'+path(year.map(v=>v[c]))
  svg+='<g class="track '+c+'" style="--beam:var(--'+c+')" fill="none" stroke-linecap="round"'+(c==='target'?' stroke-dasharray="8 8"':'')+'>'+
   '<path d="'+d+'" stroke="#06101d" stroke-width="6" opacity=".8"/>'+
   '<path class="beam" d="'+d+'" stroke="var(--beam)" stroke-width="3.8"/>'+
   '<path d="'+d+'" stroke="white" stroke-opacity=".85" stroke-width="1.1"/></g>'
  if(c==='income'&&shared.length)svg+='<path clip-path="url(#sharedPay)" d="'+d+'" fill="none" stroke="var(--bills)" stroke-width="4" stroke-dasharray="6 6"/>'
 }
 year.forEach((v,i)=>{
  for(const c of ['income','bills'])svg+='<circle cx="'+X(i)+'" cy="'+Y(v[c])+'" r="'+(i===m?5:2.6)+'" fill="'+(i===m?'white':'var(--panel)')+'" stroke="var(--'+c+')" stroke-width="2"/>'
 })
  const old=Array.from(el.querySelectorAll('path')).map(p=>p.getAttribute('d'))
 el.innerHTML=svg+'</svg><output hidden></output>'
  const paths=el.querySelectorAll('path')
 if(paths.length===old.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 paths.forEach((p,i)=>{
 const next=p.getAttribute('d')
 if(old[i]===next||!next.includes(' C'))return
 const anim=document.createElementNS('http://www.w3.org/2000/svg','animate')
 anim.setAttribute('attributeName','d')
 anim.setAttribute('from',old[i]);anim.setAttribute('to',next);anim.setAttribute('dur','0.35s')
 p.append(anim);anim.beginElement()
 })
 }
 const idx=e=>Math.max(0,Math.min(11,Math.round((e.clientX-el.getBoundingClientRect().left-L)/(X(1)-L))))
 el.onclick=e=>choose(idx(e))
 const tip=el.lastChild
 el.onpointermove=e=>{
 const j=idx(e),d=year[j]
 tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-185,X(j)-90))+'px'
 tip.innerHTML='<b>'+names[j]+'</b><br>Income '+money(d.income)+'<br>Bills '+money(d.bills)+'<br>Target '+money(plan.target)+d.values.map((v,i)=>v?'<br><span style="color:'+color(i)+'">■</span> '+cats[i]+' '+money(v):'').join('')
 }
 el.onpointerleave=()=>tip.hidden=true
}
const dialog=document.querySelector('dialog'),form=$('form')
function modal(title,html,fn,label='Save changes'){
 form.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><i></i><button type="button" aria-label="Close" onclick="dialog.close()">'+icon('x')+'</button></div>'+html+'<p class="bad" id="error" role="alert"></p>'+(fn?'<button class="primary wide">'+label+'</button>':'')
 form.onsubmit=e=>{e.preventDefault();if(fn)fn()}
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
const field=(id,title,v,optional=false)=>'<label>'+title+' ($)<input id="'+id+'" type="number" min="0" max="9999999.99" step=".01" inputmode="decimal" placeholder="Unset" value="'+(v===null?'':v/100)+'" '+(optional?'':'required')+'></label>'
const read=id=>$(id).value===''?null:Math.round(+$(id).value*100)
const check=(id,title,v)=>'<label class="row"><input type="checkbox" role="switch" id="'+id+'" '+(v?'checked':'')+'>'+esc(title)+'</label>'
function review(){
 const missing=plan.bills.map((b,i)=>b.amount===null?field('entry'+i,esc(b.name),null,true):'').join('')
 modal('Complete your forecast','<p>Fill in what you know. Enter 0 for amounts that do not apply. You can return to blank entries later.</p>'+
 (plan.base===null?field('entryBase','Base take-home',null,true):'')+
 (plan.bah===null?field('entryBah','Monthly BAH',null,true):'')+missing,()=>{
 if($('entryBase'))plan.base=read('entryBase')
 if($('entryBah'))plan.bah=read('entryBah')
 plan.bills.forEach((b,i)=>{if(b.amount===null)b.amount=read('entry'+i)})
 save()
 })
}
function settings(){
 modal('Income & target',
 '<small>Enter monthly take-home pay before BAH and any increases listed below.</small>'+
 '<div class="payGrid">'+field('base','Base pay',plan.base,true)+field('bah','BAH',plan.bah,true)+'</div>'+
 '<div class="row"><b>Additional income</b><i></i><button type="button" id="addIncome">'+icon('plus')+' Add income</button></div>'+
 '<small>For a raise or promotion, enter only the monthly increase. Both months are included.</small>'+
 '<div id="sources"></div><div class="row" id="payPreview"><label>Income in<select id="payMonth">'+options(m)+'</select></label><i></i><strong aria-live="polite" id="payTotal"></strong></div>'+
 field('goal','Spending target',plan.target)+check('on','On base',plan.on)+'<div id="housing"><label>BAH stops in<select id="move">'+options(plan.move)+'</select></label><p>Also drop these bills to $0 while on base</p>'+plan.bills.map((b,i)=>b.cat==='Housing'||b.drop?check('drop'+i,b.name,b.drop):'').join('')+'</div>',()=>{
 const sources=collect()
 if(!validIncome({version:2,sources}))return $('error').textContent='Check the amounts and months for each source.'
 plan.version=2;plan.sources=sources
 delete plan.raise;delete plan.promo
 for(const k of ['base','bah'])plan[k]=read(k)
 plan.target=read('goal');plan.on=$('on').checked;plan.move=+$('move').value
 plan.bills.forEach((b,i)=>b.drop=!!$('drop'+i)?.checked);save()
 })
 $('on').onchange=()=>$('housing').hidden=!$('on').checked;$('on').onchange()
 const list=$('sources')
 function collect(){
  return Array.from(list.children,row=>({
   type:row.querySelector('.payType').value,amount:read(row.querySelector('input').id),
   start:+row.querySelector('.payStart').value,end:+row.querySelector('.payEnd').value
  }))
 }
 function preview(){
  const j=+$('payMonth').value
  const bah=$('on').checked&&j>=+$('move').value?0:read('bah')??0
  $('payTotal').textContent=money((read('base')??0)+bah+extraIncome(collect(),j))
 }
 let serial=0
 function appendSource(s){
  const row=document.createElement('div')
  row.className='payGrid paySource'
  row.innerHTML='<label>Category<select class="payType">'+incomeTypes.map(type=>'<option'+(type===s.type?' selected':'')+'>'+type+'</option>').join('')+'</select></label>'+
   field('payAmount'+serial++,'Monthly',s.amount)+
   '<label>Starts in<select class="payStart">'+options(s.start)+'</select></label>'+
   '<label>Through<select class="payEnd">'+options(s.end)+'</select></label>'+
   '<button type="button" aria-label="Remove income">'+icon('trash')+'</button>'
  const start=row.querySelector('.payStart'),end=row.querySelector('.payEnd')
  function limit(){
   if(+end.value<+start.value)end.value=start.value
   for(const opt of end.options)opt.disabled=+opt.value<+start.value
  }
  start.onchange=limit;limit()
  row.querySelector('button').onclick=()=>{row.remove();preview()}
  list.append(row)
  return row
 }
 incomeSources(plan).forEach(appendSource)
 $('addIncome').onclick=()=>{
  const row=appendSource({type:'Raise',amount:null,start:m,end:11})
  row.querySelector('select').focus({preventScroll:true})
  row.scrollIntoView({block:'nearest'})
 }
 form.addEventListener('input',preview)
 form.addEventListener('change',preview)
 dialog.addEventListener('close',()=>{
  form.removeEventListener('input',preview)
  form.removeEventListener('change',preview)
 },{once:true})
 preview()
}
function edit(i){
 const b=plan.bills[i]||{name:'',note:'',amount:null,cat:'Other',drop:false,changes:[]}
 modal(plan.bills[i]?'Edit bill':'Add bill','<label>Bill name<input required maxlength="100" id="name" value="'+esc(b.name)+'"></label><label>Category<select id="cat">'+cats.map(n=>'<option '+(b.cat===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+field('amt','Original monthly amount',b.amount,true)+'<small>Applies from January. Use Reduce or Cut for later changes.</small><label>Due date or notes<input id="note" maxlength="300" value="'+esc(b.note)+'"></label>'+check('drop','Drop to $0 on base',b.drop),()=>{
 const name=$('name').value.trim(),amount=read('amt')
 if(!name)return $('error').textContent='Enter a bill name.'
 if(b.changes.length&&amount<=b.changes[0].value)return $('error').textContent='Use Keep to clear scheduled changes before lowering the original amount this far.'
 plan.bills[i]={...b,name,amount,cat:$('cat').value,note:$('note').value,drop:$('drop').checked};save()
 })
}
function removeBill(i){modal('Delete bill?','<p>Remove '+esc(plan.bills[i].name)+' and its full 2027 schedule?</p>',()=>{plan.bills.splice(i,1);save()},'Delete bill')}
function action(i,a){
 const b=plan.bills[i]
 if(!a){
 if(!b.changes.length)return
 return modal('Keep '+b.name+'?','<p>Restore '+money(b.amount)+' for the whole year and clear all planned cuts and reductions. On-base settings still apply.</p>',()=>{b.changes=[];save()},'Restore original')
 }
 if(!b.amount)return edit(i)
 modal((a===1?'Reduce ':'Cut ')+b.name,'<label>Starting month<select id="from">'+options(m)+'</select></label>'+(a===1?field('new','New monthly amount',null):'<p>This bill will drop to $0.</p>')+'<p>Replaces any changes from that month onward. Earlier months stay the same.</p>',()=>{
 const j=+$('from').value,v=a===1?read('new'):0
 const prev=active(b,j-1)?.value??b.amount
 if(v>=prev||a===1&&!v)return $('error').textContent=prev?'Enter an amount above $0 and below '+money(prev)+'.':'Already cut. Select an earlier month.'
 b.changes=b.changes.filter(c=>c.m<j).concat({m:j,value:v});m=j;save();choose(j)
 },a===1?'Apply reduction':'Apply cut')
}
function backup(){
 modal('Data & backups','<p>Saved in this browser. Sync shares edits with your connected account. Clearing site data removes your plan. Keep your JSON file private.</p><button type="button" id="export">'+icon('download')+' Export JSON</button><button type="button" onclick="$(\'file\').click()">'+icon('upload')+' Import JSON</button>')
 $('export').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}));a.download='Bills-2027.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
}
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{
 if(f.size>4000000)throw Error()
 const p=JSON.parse(await f.text())
 if(!valid(p))throw Error()
 modal('Replace this plan and sync changes?','<p>Import '+p.bills.length+' bills and all income settings from '+esc(f.name)+'? Export your current plan first if you want to keep it.</p>',()=>{plan=p;storageError=false;save()},'Replace plan')
 }catch{$('error').textContent='Invalid 2027 tracker JSON. Your plan is unchanged.'}
}
$('data').onclick=backup;$('settings').onclick=$('target').onclick=settings
$('add').onclick=()=>edit(plan.bills.length)
choose(m)
new ResizeObserver(chart).observe($('chart'))
