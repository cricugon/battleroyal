import {raceLaps} from './kartGrid.js'
import {raceStep,realign} from './kartStart.js'
import {resolveKartContacts} from './kartContacts.js'

// Un paso para todos a la vez. Ante un hueco breve se mantiene el mando
// anterior, nunca la orden de recolocar. Después se suelta el acelerador.
export function stepField(drivers,control,onStep){
 const arrivals=[]
 let crossed=false
 for(const p of drivers){
  if(p.finished||p.left)continue
  const input=control(p)
  if(input==null)p.gap++
  else{
   p.gap=0
   p.last=input===realign?0:input
  }
  const from=p.k.progress
  const lap=raceStep(p.k,p.stats,input??(p.gap<=9?p.last:0))
  onStep?.(p,from)
  if(!lap)continue
  crossed=true
  p.best=Math.min(p.best||Infinity,lap)
  if(p.k.lap===raceLaps){
   p.finished=Math.round(p.k.startMs)
   arrivals.push(p)
  }
 }
 resolveKartContacts(drivers)
 return {crossed,arrivals}
}
