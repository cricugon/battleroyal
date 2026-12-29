import {species} from './birdSpecies.js'
import {birdGear} from './tackle.js'
import {dayAt} from './farming.js'
import {ITEMS,LYNX_BAIT_LEVEL,baitMission,baitPermit} from './catalog.js'

export const lynxBaitRecipe={
 id:'lynxBait',name:ITEMS.lynxBait.name,level:LYNX_BAIT_LEVEL,dailyLimit:1,
 ingredients:[{species:'gorrion',count:1},{species:'perdiz',count:1}],
 missionNote:baitMission
}

// El permiso corresponde a la cuenta. El nivel y el cupo se comprueban
// aparte para que la mesa indique el requisito que falta.
export function lynxBaitUnlocked(p){
 return baitPermit(p,lynxBaitRecipe.id)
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
