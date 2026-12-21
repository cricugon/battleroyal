export const MEDAL_LABELS={
 streak:'Racha',
 ratio:'B/M',
 survivor:'Menos muertes',
 kills:'Más bajas'
}

export function killDeathRatio({kills,deaths}){
 return kills/Math.max(1,deaths)
}

export function medalText(key,player){
 let label=MEDAL_LABELS[key]
 if(key==='streak')label+=' ('+player.bestStreak+')'
 if(key==='ratio')label+=' ('+killDeathRatio(player).toLocaleString('es-ES',{maximumFractionDigits:2})+')'
 return label+' +1'
}

export function coinBreakdown({collected,awards}){
 return 'Recogidas '+collected+' · Equipo +'+awards.team+' · Méritos +'+awards.medals.length
}
