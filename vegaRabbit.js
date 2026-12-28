import {MathUtils,Vector3} from 'three'
import {animalSculptor,legBone,neckBone} from './vegaAnimalModel.js'

const {sin,cos,PI,max,min}=Math
const {lerp,smoothstep:step}=MathUtils
const dark=0x43342e,coat=0xa08263,cream=0xeddcc4

function muzzle({oval,tube,loft}){
 loft([[0,0,-.077,.036],[0,.004,-.046,.066,.071],[0,.002,0,.071,.074],
  [0,-.014,.042,.061,.059],[0,-.027,.084,.027,.027]],s=>s<-.48?cream:coat,12)
 for(const s of [-1,1]){
  oval(cream,s*.022,-.042,.065,.028,.023,.026,8)
  oval(cream,s*.061,.012,.024,.013,.024,.023,8)
  oval(dark,s*.065,.014,.026,.014,.019,.018,8)
  oval(0x171613,s*.072,.014,.03,.01,.015,.013,8)
  oval(0xffffff,s*.08,.02,.034,.003,.003,.003,6)
  for(let i=0;i<3;i++)tube(cream,.00068,[s*.035,-.037,.081],[s*.082,-.029-i*.013,.116])
 }
 oval(0x7d534b,0,-.028,.088,.012,.008,.007,7)
}

export function createRabbit(animal){
 const piece=animalSculptor(animal,'Conejo')
 const body=piece('Tronco',({loft,oval})=>{
  loft([[0,0,-.178,.043],[0,.006,-.119,.092,.109],[0,.005,-.065,.096,.117],
   [0,0,0,.084,.094],[0,-.014,.073,.069,.083],[0,0,.146,.043,.052]],
   s=>s<-.54?cream:s>.71?0x775d46:coat,14)
  oval(0xfff5e7,0,-.005,-.173,.042,.043,.051)
  oval(0x674e40,0,.018,-.179,.035,.035,.045)
 })
 const head=piece('Cabeza',muzzle)
 const neck=piece('Cuello',({loft})=>loft([[0,0,-.033,.051],[0,0,.042,.066],[0,0,.126,.041]],
  s=>s<-.6?cream:coat))
 body.add(head,neck)
 const sides=[]
 for(const s of [-1,1]){
  const ear=piece('Oreja',({loft})=>loft([[0,0,0,.017,.016],[0,.061,-.026,.028,.017],
   [0,.119,-.037,.024,.011],[0,.149,-.041,.012,.007],[0,.154,-.041,.004]],
   (v,i)=>i>=3?dark:v<-.53?0xda9e92:coat,10))
  ear.position.set(s*.032,.049,-.024)
  head.add(ear)
  const thigh=piece('Muslo',({loft})=>loft([[0,.062,0,.033,.039],[0,.012,.002,.048,.067],
   [0,-.052,.028,.052,.067],[0,-.099,.02,.036,.047],[0,-.14,0,.021,.025]],coat,12))
  const front=piece('Pata delantera',({loft})=>loft([[0,.032,0,.031],[0,-.021,0,.033],
   [0,-.084,-.014,.019],[0,-.121,0,.015]],s=>s<-.52?cream:coat,8))
  const foot=piece('Pie',({oval})=>oval(0xc7ab89,0,0,.032,.024,.019,.061,8))
  const paw=piece('Mano',({oval})=>oval(cream,0,0,.017,.018,.016,.031,8))
  body.add(thigh,front,foot,paw)
  sides.push({s,ear,thigh,front,foot,paw})
 }
 let phase=animal.id||1
 const base=new Vector3(0,0,.09)
 function pose(t,a,fall,loaded,dt){
  const speed=a.speed||0,run=step(speed,1.3,4),rest=1-fall
  const gait=step(speed,.03,.69)*rest,graze=(a.head??0)*rest
  const clock=t+(animal.id||1)
  phase+=dt*(6+min(speed,6)*3.1)
  // Las patas posteriores impulsan juntas. Las delanteras tocan tierra
  // antes de que las traseras vuelvan a recogerse bajo la grupa.
  const spring=gait*sin(phase),hop=max(0,spring)*(.048+.074*run)
  const reach=cos(phase)*gait,bob=sin(clock*4.8)*.003
  const height=lerp(.155+bob+hop-.026*graze,.108,fall)
  body.position.y=height
  body.rotation.z=PI*.5*fall
  head.position.set(.009*sin(clock*2)*rest,
   lerp(.238-.145*graze+hop-height-.019*spring,.032,fall),lerp(.175+.053*graze,.191,fall))
  head.rotation.set(.46*graze+.31*fall,.142*sin(clock*2)*rest,-.19*fall)
  neckBone(neck,.123,base,head.position)
  for(const {s,ear,thigh,front,foot,paw} of sides){
   const flick=max(0,cos(clock*1.6+s*1.3))**18
   ear.rotation.set(-.17-.52*graze-.75*run-.41*flick*rest-.79*fall,.41*s,-s*(.14+.27*flick*rest))
   foot.position.set(.057*s,lerp(.019-height+hop,-.092,fall),-.128-.088*reach)
   foot.rotation.x=.16*spring+.55*fall
   legBone(thigh,s*.055,.004,-.092,foot.position.x,foot.position.y,foot.position.z,.14)
   const y=lerp(.016-height+hop+.031*gait*max(0,cos(phase)),-.101,fall)
   const z=.11+.038*spring-.044*reach
   legBone(front,.046*s,-.013,.079,.047*s,y,z,.121)
   paw.position.set(.047*s,y,z)
   paw.rotation.x=.28*spring+.74*fall
  }
 }
 return {body,pose,axisY:.108}
}
