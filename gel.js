'use strict'
// The transparent tiles repeat across the outlook, donut and category controls.
const gels=[
 ['Blood red',354,37],['Fire',18,51],['Ground',35,43],
 ['Electric',51,55],['Leaf',128,45],['Water',209,54],
 ['Ice',184,71],['Purple',264,56],['Psychic',316,55]
]
const defaultGels=[7,8,2,3,5,4,0]
const gelTone=(index,h)=>'hsl('+h+', '+(index===2?72:98)+'%, '+gels[index][2]+'%)'
const gelTiles=gels.map((_,index)=>{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=384;canvas.height=192;ctx.scale(2,2)
 let seed=73+index
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function line(path,alpha,width=1,fill=false,dark=false){
  ctx.globalAlpha=alpha
  ctx.strokeStyle=ctx.fillStyle=dark?'#020317':'#fff'
  ctx.lineWidth=width
  const p=new Path2D(path)
  if(fill)ctx.fill(p);else ctx.stroke(p)
 }
 function orb(x,y,r){
  const g=ctx.createRadialGradient(x-r*.33,y-r*.42,0,x,y,r)
  g.addColorStop(0,'#ffffffbb');g.addColorStop(.29,'#ffffff26')
  g.addColorStop(.75,'#05012344');g.addColorStop(.94,'#ffffff55');g.addColorStop(1,'transparent')
  ctx.fillStyle=g;ctx.globalAlpha=.85;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let dx=-192;dx<=192;dx+=192)for(let dy=-96;dy<=96;dy+=96){
  ctx.save();ctx.translate(dx,dy);seed=73+index
  switch(index){
   case 0:
    for(let i=0;i<24;i++)orb(rand()*192,rand()*96,1+rand()**3*15)
    for(let i=0;i<4;i++)line('M0 '+(i*24)+'c60 -54 132 54 192 0',.13,3)
    break
   case 1:
    for(let i=0;i<16;i++){
     ctx.save();ctx.translate(i*12,rand()*96);ctx.scale(.55+rand(),.45+rand())
     line('M0 0C-19 -20 9 -30 2 -52C22 -31 -4 -25 9 -16Q16 -27 15 -30Q24 -8 0 0',.22,1,true)
     line('M0 0Q-6 -14 6 -28Q2 -14 9 -10Z',.27,1,true)
     ctx.restore()
    }
    break
   case 2:
    for(let i=0;i<13;i++){
     const p='M0 '+(i*7.4)+'c28 0 23 -15 53 -15s36 25 73 19S157 -2 192 '+(i*7.4)
     line(p,.32,1.5, false,i%3===0)
    }
    for(let i=0;i<160;i++)line('M'+rand()*192+' '+rand()*96+'h2',rand()*.38,1.5)
    break
   case 3:
    for(let i=0;i<3;i++){
     const p='M0 '+(i*32)+'l36 -12 -6 10 28 -4 -5 9 50 -22 -12 15 38 5 -7 7 38 -12 32 4'
     line(p,.18,6);line(p,.88,1.35)
     line('M53 '+(i*32+3)+'l-8 10 7 -2 -11 11M103 '+(i*32-19)+'l15 -7 4 -8',.58,.8)
    }
    break
   case 4:
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
     ctx.save();ctx.translate(i*48+j*24,j*48);ctx.rotate(i%2?-.35:.28)
     line('M-20 20Q-27 -17 20 -20Q26 14 -20 20',.19,1,true)
     line('M-20 20L20 -20M-10 10L-11 -7M-10 10L9 9M0 0L0 -15M0 0L15 -1',.51,1.1)
     ctx.restore()
    }
    break
   case 5:
    for(let i=0;i<8;i++){
     ctx.save();ctx.translate(0,i*12)
     const p='M0 0C32 -18 59 16 96 0S160 18 192 0'
     line(p,.25,4);line(p,.5,.9);ctx.restore()
    }
    for(let i=0;i<14;i++)orb(rand()*192,rand()*96,rand()*4)
    break
   case 6:
    for(let i=0;i<12;i++){
     ctx.save();ctx.translate(rand()*192,rand()*96)
     for(let j=0;j<6;j++){
      ctx.rotate(Math.PI/3)
      line('M0 0V-19M-6 -16L0 -10L6 -16M-4 -10L0 -6L4 -10',.72,1.15)
     }
     ctx.restore()
    }
    break
   case 7:
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
     ctx.save();ctx.translate(i*24,j*32)
     line('M0 0L24 0L17 21Z',rand()*.37,1,true)
     line('M0 0L17 21L0 32Z',rand()*.4,1,true,true)
     line('M24 0L17 21L0 32',.35,.85)
     ctx.restore()
    }
    break
   case 8:
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
     ctx.save();ctx.translate(i*48+j*24,j*48)
     ctx.rotate((i+j)*.7)
     let swirl='M4 0'
     for(let k=1;k<=180;k++){
      const a=k*.1,r=4+k*.094
      swirl+='L'+r*Math.cos(a)+' '+r*Math.sin(a)
     }
     line(swirl,.68,1.3)
     line('M0 -6L1 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z',.94,1,true)
     ctx.restore()
    }
  }
  ctx.restore()
 }
 return canvas.toDataURL()
})
function applyGel(i,g,h){
 const style=document.documentElement.style
 style.setProperty('--c'+i,gelTone(g,h))
 style.setProperty('--tile'+i,'url('+gelTiles[g]+')')
}
