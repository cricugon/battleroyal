import {TITLE as wine} from '../shared/wineInfo.js'
import {TITLE as harina} from '../shared/harinaStory.js'
import {TITLE as cordero} from '../shared/corderoStory.js'
import {TITLE as fiesta} from '../shared/fiesta.js'

export const walletText={
 fine:'Multa · Feria',daily:'Recompensa diaria',kill:'Baja · Todos contra todos',
 echato:'Baja de Echato',secret:'Moneda escondida',duel:'Duelo por equipos'
}
const missions={mowing:'La primera siega',forage:'Cuatro alpacas',wine,harina,cordero,fiesta}
export function missionLabel(kind){
 if(kind==='nava')return 'Misión · Por el surco'
 if(kind==='pigs')return 'Josua · Compra del corral en la Nava'
 if(kind==='housing')return 'Inversor · Reserva de vivienda'
 if(kind==='sphinx')return 'Inversor · Aportación para el ático'
 return 'Misión · '+(missions[kind]??'Premio')
}
export const raceLabel=result=>'Carrera de karts'+(result.position>0?' · '+result.position+'.º puesto':'')

// El saldo y el apunte se escriben en el mismo documento. La condición de
// la operación original protege ambos frente a un reintento o un rechazo.
// Los importes cero (por ejemplo, desbloqueos) no generan movimientos.
export function annotate(update,label,amount=update.$inc.coins,at=Date.now()){
 if(amount){
  update.$push??={}
  update.$push.walletPending={at,label,amount}
 }
 return update
}

// Equivalente para las operaciones que ya usan un pipeline. Una misma orden
// de la mesa puede repartir importes distintos a cada uno de los jugadores.
export function ledger(label,amount,at=Date.now()){
 if(amount===0)return {}
 const pending={$ifNull:['$walletPending',[]]}
 const append={$concatArrays:[pending,[{at,label:{$literal:label},amount}]]}
 return {walletPending:typeof amount==='number'?append:
  {$cond:[{$ne:[amount,0]},append,{$ifNull:['$walletPending','$$REMOVE']}]}}
}
