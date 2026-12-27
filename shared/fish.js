// Probabilidades de juego. La especie y la talla se sortean por separado.
const species=[
 [.48,'bass','Perca americana',1],
 [.74,'rainbow','Trucha arcoíris',1.05],
 [.96,'trout','Trucha común',1.15],
 [1,'barbel','Barbo mediterráneo',1.25]
]
export const fishNames=Object.fromEntries([['carp','Carpa'],...species.map(([,id,name])=>[id,name])])
// Los pesos se generan en decenas de gramos. La recompensa varía dentro
// de la banda según el peso exacto y el precio relativo de cada especie.
const sizes=[
 [.86,25,65,20,32],
 [.975,66,160,33,80],
 [.998,161,350,81,170],
 [1,351,620,171,400]
]
function draw(table,rng){
 const n=rng()
 return table.find(([limit])=>n<limit)??table.at(-1)
}
export function rollFish(id,rng=Math.random,pond=false){
 const [,speciesId,name,factor]=pond?[1,'carp','Carpa',1]:draw(species,rng)
 const [,min,max,low,high]=pond?sizes[0]:draw(sizes,rng)
 const size=min+Math.min(max-min,Math.floor(rng()*(max-min+1)))
 const price=Math.round((low+(high-low)*(size-min)/(max-min))*factor)
 return {id:'fish-'+id,species:speciesId,name,weight:size/100,price}
}

export function fishWeight(p){
 return Math.round((p.fishBag?.reduce((sum,f)=>sum+f.weight,0)??0)*100)/100
}

export function releaseFish(p,id){
 const index=p.fishBag?.findIndex(f=>f.id===id)??-1
 if(index<0)return false
 p.fishBag.splice(index,1)
 return true
}

export function fishOffers(p){
 if(!p?.fishingDone||p.team||!p.fishBag?.length)return []
 return p.fishBag.map(f=>({
  id:f.id,item:'fish',group:'fish',fish:true,name:f.name,sellPrice:f.price,sellCount:1,
  info:'Pez entero · '+f.weight.toLocaleString('es-ES')+' kg'
 }))
}
