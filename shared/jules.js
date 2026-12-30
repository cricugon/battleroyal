import {scene} from './huntTutorial.js'
import {julesStart,julesParking} from './julesYard.js'
import {ground} from '../world.js'
import {recoverySpace} from './driving.js'
import {navaDemo} from './nava.js'
import {vegaTurn} from './vegaTravel.js'

export const TITLE='Por el surco'
export const julesLines={
 intro:scene(
  ['Jules','Llevo tiempo viéndote hacer el tonto\npor esos caminos, arriba y abajo.'],
  ['Jules','¡Venga viajes pa la Vega! Si allí no hay\nna. Cuatro huertos pa los hortelanos.'],
  ['Jules','Con eso no sacas ni pa las ruedas\nque gastas yendo y viniendo.'],
  ['Tú','Hombre, Jules, ¿y tú qué pondrías?'],
  ['Jules','Si te gusta el campo de verdad, échate\nun buen maquinario. Tractor, araos…'],
  ['Jules','Y a labrar y a poner cereal.\n¿Tú has visto los secanos de la Nava?'],
  ['Tú','De lejos. ¿Me enseñas cómo va eso?'],
  ['Jules','Monta en mi tractor, que te llevo.\n¡Hoy conduces tú!']
 ),
 arrival:scene(
  ['Jules','Esto es la Nava. Según vienes, a mano\nizquierda tienes veinte parcelas.'],
  ['Jules','Mira esta tierra. Arriba parece dura,\npero en cuanto le metes la punta…'],
  ['Jules','¡Nene, no escarbes ahí, hombre!'],
  ['Tú','¿Y cuánto me costaría una de esas?'],
  ['Jules','De mil a dos mil monedas. A mil la\nhectárea. Depende de lo que mida…'],
  ['Jules','¡Neeeene! ¡No claves los araos ahí,\nhombre! ¿No ves que no vas por el surco?'],
  ['Jules','¡Trae acá! Te voy a enseñar en esta\nmía. Empezamos por la labor.']
 ),
 plow:scene(
  ['Jules','Bajo los araos y abro el primer surco.\nMira por dónde llevo la rueda.'],
  ['Jules','A la vuelta sigo el borde. Así no dejo\nuna tira sin tocar entre dos pasadas.'],
  ['Tú','¿Y cuando recoja el grano?'],
  ['Jules','A labrar otra vez. Entre cultivo y\ncultivo hay que preparar la tierra.']
 ),
 sow:scene(
  ['Jules','Ahora enganchamos la sembradora.\nHoy le echamos cebada a la tolva.'],
  ['Jules','La cebada va deprisa. La avena tarda\nalgo más. El trigo lleva más gasto.'],
  ['Jules','Cada cereal tiene su precio y su labor.\nEcha las cuentas antes de sembrar.']
 ),
 feed:scene(
  ['Jules','Con la cuba vamos echando el purín\nde los gorrinos. Fíjate cómo reparte.'],
  ['Tú','¡Ya lo noto, ya! ¿Hay otra manera?'],
  ['Jules','Puedes echar gallinaza de los pollos.\n¡Tampoco huele a colonia!']
 ),
 outro:scene(
  ['Jules','¿Ves el surco? Pues hasta ahí llega\nel préstamo. Este tractor se viene conmigo.'],
  ['Jules','Por el camino del cementerio eliges\nla Nava o tiras derecho a la Vega.'],
  ['Jules','Si sigues hasta el final de la Nava\ntambién sales a la Vega.'],
  ['Jules','En el Ayuntamiento te venden hasta\ndos parcelas. Mira también el tablón.'],
  ['Jules','Solo estás a salvo en tu propia tierra.\nFuera de la linde, abre el ojo.'],
  ['Tú','¿Y con qué labro yo si te llevas\nel tractor, Jules?'],
  ['Jules','¡Anda que no tengo yo maquinario!\nVente a mi casa, abajo en Cubillico.'],
  ['Jules','El Sierra vale 1.500. El Vega, 2.840.\nEse lleva cabina y radio, pa cantar a gusto.'],
  ['Jules','En esos dos llevas tú el volante.\nLabras, siembras, abonas y siegas.'],
  ['Jules','¿Que quieres que vaya solo?\nEl Nava te hace cada labor. Vale 10.000.'],
  ['Jules','Elige uno allí. Los araos pa labrar,\nla sembradora y la segadora van aparte.'],
  ['Jules','De 1.045 a 1.495 monedas por apero.\nCualquiera te vale pa los tres tractores.'],
  ['Tú','¿Y cada año te compro los araos?'],
  ['Jules','¡Qué va, hombre! Los aperos son tuyos.\nLo que gastas es la simiente y el abono.'],
  ['Jules','En casa te vendo las dos cosas. Dime\ncuánto mide tu tierra y te preparo lo justo.'],
  ['Jules','Por hectárea, la semilla de cebada son\n103 monedas. La avena, 197. El trigo, 293.'],
  ['Jules','Entra a pie en «Trabajar mi parcela».\nSigue las flechas de un surco al otro.'],
  ['Jules','Desde que siembras, la cebada tarda\n18 horas, la avena 21 y el trigo 24.'],
  ['Jules','Antes de que madure, échale purín\ncon la cuba. A cien monedas la hectárea.'],
  ['Jules','O gallinaza con el esparcidor.\nA ciento cincuenta. Da algo más de grano.'],
  ['Jules','Con purín te queda limpio por hectárea\nun millar con cebada y casi 1.500 con trigo.'],
  ['Tú','¿Y si me ahorro el abono?'],
  ['Jules','Te ahorras el olor, eso sí. Pero limpio\nte queda la mitad que con el purín.'],
  ['Tú','¿Y si un día no puedo venir a segar?'],
  ['Jules','Con el Sierra o el Vega, contrátame allí\npa la faena que quieras. Te digo el jornal.'],
  ['Jules','Pones tú los aperos y el género. Si me\nlo das todo a mí, te queda menos de la mitad.'],
  ['Tú','Cuando siegue, ¿te subo el grano\nhasta Cubillico?'],
  ['Jules','¿Pa qué vas a pegarte el viaje?\nCosecha y dale a «Vender a Jules».'],
  ['Jules','Me acerco yo a tu parcela, te pago allí\ny te dejo la tierra lista pa volver a labrar.'],
  ['Jules','Si cambias de tractor, te doy la mitad\nde lo que vale nuevo, sea el que sea.'],
  ['Jules','O ponlo en mi tablón al precio que quieras.\nA ver si algún vecino te da más.'],
  ['Tú','Y la minimoto, ¿va incluida?'],
  ['Jules','¡Si consigues que se baje, te la llevas!']
 )
}
export const julesFilms=Object.fromEntries(Object.entries(julesLines).map(([k,lines])=>[k,lines.at(-1)[1]*1000]))
const road=scene(
 ['Jules','Sal por el callejón y busca Huertas.\nBaja por el camino del cementerio.'],
 ['Jules','En el cruce, a la derecha. Donde sueles\ncoger pa la Vega, coge pa la Nava.'],
 ['Tú','¿Esa minimoto nos viene siguiendo?'],
 ['Jules','¡Es Cristóbal! Ese oye el tractor\ndesde la otra punta del pueblo.']
)
export function julesAside(m,now){
 const t=(now-m.rideAt)/1000
 const row=m.phase==='travel'&&road.find(([a,b])=>t>=a&&t<b)
 if(row)return {speaker:row[2],text:row[3],age:(t-row[0])*1000}
}
export const near=(p,q,r)=>!!q&&Math.hypot(p.x-q.x,p.z-q.z)<=r
export const atJules=p=>!p.team&&!p.dead&&!p.vehicle&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&near(p,julesStart,2)
export const workSteps={readyPlow:'plow',readySow:'sow',readyFeed:'feed'}
const nextFilm={intro:'travel',arrival:'readyPlow',plow:'readySow',sow:'readyFeed',feed:'outro',outro:'done'}
export function enterPhase(m,phase,now){
 Object.assign(m,{phase,since:now})
 delete m.skip
 delete m.rideAt
}
export function newTractor(id,spot=julesParking){
 return {id,...spot,y:ground(spot.x,spot.z),car:true,tractor:true,seed:1,speed:0,steer:0,driver:null,integrity:100,destroyed:false}
}
export function parkTractor(id,cars,actors){
 for(const [dx,dz] of [[0,0],[4,2],[-3,5],[1,8],[6,9],[0,14]]){
  const car=newTractor(id,{x:julesParking.x+dx,z:julesParking.z+dz,yaw:julesParking.yaw})
  if(recoverySpace(car,cars,actors))return car
 }
}
// Dejar el tractor real al lado del surco, fuera del punto de interacción.
// Los alumnos que coincidan en la finca aparcan en huecos distintos.
export function stopAtField(car,cars,actors){
 for(const side of [-1,1])for(const offset of [2.8,9,15,21,27]){
  const spot={x:navaDemo.gate.x+side*offset,y:0,z:navaDemo.gate.z-5.8,yaw:-side*1.17}
  if(recoverySpace({...car,...spot},cars,actors)){
   Object.assign(car,spot)
   return
  }
 }
}
export const newTrip=(car,now,started=now)=>({kind:'nava',started,carId:car.id,phase:'intro',since:now,park:{x:car.x,z:car.z,yaw:car.yaw}})
export function nextStep(m,now,driving,car){
 if(julesFilms[m.phase]&&(m.skip||now-m.since>=julesFilms[m.phase]))return nextFilm[m.phase]
 if(!driving||!car)return
 if(m.phase==='travel'&&m.rideAt==null)m.rideAt=now
 if(m.phase==='drive'&&near(car,navaDemo.gate,7)&&Math.abs(car.speed)<1.5)return 'arrival'
}
export function objective(m,car,driving){
 if(!m)return julesStart
 if(m.phase==='travel'||m.phase==='drive')return driving?(m.phase==='travel'?vegaTurn:navaDemo.gate):car
 if(workSteps[m.phase])return navaDemo.gate
}
