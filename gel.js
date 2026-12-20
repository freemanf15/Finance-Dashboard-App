'use strict'
// Keep preset order stable for saved plans and QR transfers.
const gels=[
 ['Blood red',354,37],['Fire',18,51],['Ground',35,43],
 ['Electric',51,55],['Leaf',128,45],['Water',209,54],
 ['Ice',184,71],['Purple',264,56],['Psychic',316,55]
]
const defaultGels=[7,8,2,3,5,4,0]
const gelTone=(index,h)=>'hsl('+h+', '+(index===2?72:98)+'%, '+gels[index][2]+'%)'
function applyGel(i,g,h){
 document.documentElement.style.setProperty('--c'+i,gelTone(g,h))
}
