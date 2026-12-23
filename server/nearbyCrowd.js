import {ITEMS} from '../shared/catalog.js'
import {roster} from '../shared/crowd.js'
import {echatoRange} from './echato.js'

// Las coordenadas de snapshot() son enteros en pasos de 2 cm. Conservar
// todas las direcciones para que un giro o un cambio de arma sea inmediato.
function reach(p){
 let range=0
 for(const w of p.weapons)if(w)range=Math.max(range,ITEMS[w.id].range)
 return range
}

function camera(p,range){
 // Mismos límites de trafficView, más holgura para interpolar en marcha.
 return {x:p.x*50,z:p.z*50,car:(50*(Math.max(143,range+3)+16))**2,
  walker:(50*(Math.max(103,range+3)+16))**2}
}

export function nearbyCrowd(frame,player,observers=[]){
 const views=[camera(player,reach(player))]
 // La repetición usa los últimos 3 s desde los ojos del atacante. Guardar
 // también su entorno si podría alcanzar a la víctima en ese intervalo.
 if(!player.dead)for(const other of observers){
  if(other===player||other.dead||!other.connected||other.cinematic)continue
  const range=reach(other)
  const travel=3*((player.vehicle?17:7)+(other.vehicle?17:7))
  const limit=(other.bot?echatoRange:range)+travel+10
  if((other.x-player.x)**2+(other.z-player.z)**2<=limit**2)views.push(camera(other,range))
 }
 const ids=[],near=[]
 for(let i=0;i<roster.length;i++){
  const j=i*3,x=frame[j],z=frame[j+1]
  for(const view of views){
   if((x-view.x)**2+(z-view.z)**2>(roster[i].car?view.car:view.walker))continue
   ids.push(i)
   // Con casi todos presentes sale más barato enviar la trama habitual.
   if(ids.length>=roster.length*.8)return frame
   near.push(x,z,frame[j+2])
   break
  }
 }
 return {ids,near}
}
