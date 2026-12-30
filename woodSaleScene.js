import {MathUtils,Vector3} from 'three'
import {makeCast} from './fiestaScene.js'
import {stand,frame,narrow,setAt,talk,shot,pulse,reach} from './fiestaMotion.js'
import {piece} from './corderoModel.js'
import {ground} from './world.js'
import {woodBuyer,woodBuyerNpc as base,woodSaleCamera} from './shared/woodBuyer.js'
import {woodLines} from './shared/woodSale.js'

const {smoothstep:step,lerp}=MathUtils
const dx=woodSaleCamera.x-base.x,dz=woodSaleCamera.z-base.z
const side=dx*Math.cos(base.yaw)-dz*Math.sin(base.yaw)
const along=dx*Math.sin(base.yaw)+dz*Math.cos(base.yaw)
const distance=Math.hypot(woodBuyer.x-base.x,woodBuyer.z-base.z)
// La acera de baldosas delante de la cancela está por encima de la calzada.
const curb=.14
const hand=new Vector3()

function bundle(n){
 return piece('Entrega de leña · '+n,({rod})=>{
  for(const [i,[y,z]] of [[0,0],[0,.128],[.112,.066]].slice(0,n).entries()){
   const l=.34+i*.028
   rod(i===1?0x62422a:0x805136,-l,y,z,l,y,z,.067,11)
   for(const s of [-1,1]){
    rod(0xe4b878,s*l,y,z,s*(l+.004),y,z,.059,12)
    rod(0xba864f,s*l,y,z,s*(l+.005),y,z,.031,10)
   }
  }
 })
}

// Llevar ambas manos al mismo haz, en el espacio del pecho de cada avatar.
function take(b,wood,sign,k){
 if(!k)return
 for(const s of [-1,1]){
  b.Spine2.worldToLocal(wood.localToWorld(hand.set(sign*s*(sign>0?.23:.15),-.062,sign>0?0:.05)))
  reach(b,s,hand.x,hand.y,hand.z,k)
 }
}

export function woodSaleScene(scene,driverModel,m){
 const cast=makeCast(scene,base,driverModel)
 cast.root.name='La leña del alguacil'
 const man=cast.actor('alguacil'),visitor=cast.actor('driver')
 const sold=m.phase==='sold',wood=sold&&cast.get('leña',()=>bundle(Math.min(3,m.count)))
 function paint(now){
  const t=Math.max(0,(now-m.since)/1000),lines=woodLines(m)
  const row=lines.find(r=>t<r[1])??lines.at(-1),[start,end,who]=row
  const speaking=pulse(t,start,start+.24,end-2.6,end-2.12)
  const gesture=pulse(t,start+.1,start+1,end-2.4,end-1.6)
  const me=who==='Tú',approach=sold?pulse(t,0,1.4,3.8,5.1):0
  const z=distance-.51*approach,h=ground(base.x+Math.sin(base.yaw)*z,base.z+Math.cos(base.yaw)*z)-base.y
  setAt(visitor,0,h,z,Math.PI)
  setAt(man,0,curb,0,0)
  const a=stand(man,t),b=stand(visitor,t+.45,Math.sin(Math.PI*approach)*.65)
  const point=!sold&&!m.truck&&row===lines[3]?pulse(t,start+3,start+4,end-2.2,end-1.3):0
  talk(a,t,me?0:speaking,{wave:!sold&&!start?pulse(t,.1,.7,1.25,2.1):0,open:!sold&&start&&!me?gesture*(1-point):0,show:point})
  talk(b,t,me?speaking:0,{open:me?gesture:0})
  a.Head.rotateX(-.09)
  b.Head.rotateX(.08)
  b.Head.rotateY(.54*point)
  if(sold){
   const give=step(t,1.6,3.7)
   setAt(wood,0,lerp(1.02+h,1.06+curb,give)+.092*approach,lerp(z-.405,.32,give),0)
   a.Head.rotateX(.37*approach)
   b.Head.rotateX(.31*approach)
   a.Spine.rotateX(.12*approach)
   take(b,wood,-1,1-step(t,3,3.7))
   take(a,wood,1,step(t,1.28,2.1))
  }
  const zoom=sold?.61-.18*approach:1-.39*step(t,0,4)
  const view=!sold&&me?frame(base,visitor,1.53,.84,0,1.46+h):
   !sold&&start?frame(base,man,1.65,-.88,0,1.50+curb):
   shot(base,side*zoom*(1+.62*narrow()),1.66-.18*approach,along,0,1.15,z*.5)
  return {film:true,title:sold?'Leña entregada · +'+m.count+(m.count===1?' moneda':' monedas'):'El alguacil compra leña',
   where:'Calle Bolea · Junto a Milagros',row,view}
 }
 return {paint,dispose:cast.dispose}
}
