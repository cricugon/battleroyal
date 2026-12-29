import {species} from './birdSpecies.js'
import {birdGear} from './tackle.js'
import {dayAt} from './farming.js'

export const lynxBaitRecipe={
 id:'lynxBait',name:'Cebo de lince',level:15,dailyLimit:1,
 ingredients:[{species:'gorrion',count:1},{species:'perdiz',count:1}],
 missionNote:'La misión necesaria aún no está disponible.'
}

// Ninguna misión publicada concede este permiso. Solo se consulta el
// jugador de la sala, nunca las opciones de la solicitud de fabricación.
export function lynxBaitUnlocked(p){
 return p.lynxBaitUnlocked===true&&!!p.poachingUnlocked&&!!p.huntUnlocked
}

export function lynxBaitState(p,now=Date.now()){
 const recipe=lynxBaitRecipe,{birds}=birdGear(p.birdGear)
 const ingredients=recipe.ingredients.map(item=>({
  ...item,name:species[item.species].name,have:birds.filter(b=>b.species===item.species).length
 }))
 const levelMet=(p.level??1)>=recipe.level
 const madeToday=Number.isFinite(p.lynxBaitMadeAt)&&dayAt(p.lynxBaitMadeAt)===dayAt(now)
 const remaining=recipe.dailyLimit-Number(madeToday)
 const error=!lynxBaitUnlocked(p)?recipe.missionNote:
  !levelMet?'Necesitas el nivel '+recipe.level+'.':
  !remaining?'Ya has preparado el reclamo de hoy.':
  ingredients.some(i=>i.have<i.count)?'Necesitas las dos aves en las jaulas.':null
 return {ingredients,levelMet,remaining,error}
}
