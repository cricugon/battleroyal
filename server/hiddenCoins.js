import {randomInt} from 'node:crypto'
import {floorY} from '../shared/physics.js'
import {lip,point as windowPoint} from '../shared/rejaZapateros.js'
import {balconyY,point as balconyPoint} from '../shared/balconZapateros.js'
import {correosDeck} from '../shared/tejadosCorreos.js'
import {terraceY} from '../shared/garage.js'
import {garagePoint} from '../shared/tunnelPlan.js'
import {stopPoint} from '../shared/shelter.js'
import {at as barPoint} from '../shared/barWalk.js'
import {nearestCollector} from './coins.js'

// Solo el servidor conoce el recorrido. La cota de apoyo se calcula igual
// que al caminar para seguir las pendientes de las tejas y los peldaños.
const roof=([x,deck,z])=>[x,z,deck]
const lifetime=60*60*1000
const sites=[
 roof(windowPoint(1,lip.top,-3.3)),roof(balconyPoint(2.52,balconyY,.1)),
 roof(garagePoint(16,3,terraceY)),[106.7,-911,correosDeck],
 [97.37,-1031.38], // gradas de la sacristía
 [-166,-951],[-145.8,-985], // ruedo y porche del ferial
 [-147,-1026], // piscina municipal
 stopPoint(1.3,.47),barPoint(4.32,9.23), // marquesina y esquina de Bar Nuevo
 [51,-1009],[65,-1056], // obra de Huertas y callejón de la avenida
 [17.7,-939.98],[118,-944], // bancos de Mayor y Correos
 [60.42,-910.43],[12,-836.4], // callejón de Vera Cruz y tapia
 [-156,-877],[-118,-884],[-44,-881],[-159,-829],[-81,-805],
 [-31,-802],[-60,-844],[-91,-957],[-42,-919],[107,-806]
]

export class HiddenCoins{
 #used=new Set()
 #serial=0
 #site
 #expiresAt

 constructor(now=Date.now()){
  this.#hide([],now)
 }

 expired(now){
  return now>=this.#expiresAt
 }

 #hide(players,now){
  // Con 26 escondites separados más de 20 m se pueden descartar el
  // anterior y hasta 24 ocupados, incluso al reiniciar el recorrido.
  const free=sites.filter(site=>site!==this.#site&&!players.some(p=>(p.x-site[0])**2+(p.z-site[1])**2<8**2))
  const fresh=free.filter(site=>!this.#used.has(site))
  if(!fresh.length)this.#used.clear()
  const choices=fresh.length?fresh:free
  const site=choices[randomInt(choices.length)]
  this.#used.add(site)
  this.#site=site
  this.#expiresAt=now+lifetime
  const [x,z,deck]=site
  this.current={id:'hidden-'+(++this.#serial),item:'coin',x,y:floorY({x,z,deck}),z,count:1}
 }

 collect(players,now=Date.now()){
  if(this.expired(now)){
   this.#hide(players,now)
   return
  }
  const winner=nearestCollector(players,this.current)
  if(!winner)return
  this.#hide(players,now)
  return winner
 }
}
