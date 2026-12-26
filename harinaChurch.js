import * as T from 'three'
import {frame,narrow,pulse,reach,setAt,shot,stand,talk} from './fiestaMotion.js'
import {hold,piece} from './corderoModel.js'
import {parishioner} from './harinaActors.js'

const {PI,sin,cos}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
const gold=0xc99334,brass=0xf5c976,bread=0xfff3d9,toast=0xcba363,iron=0x333139

function paten({rod,ring}){
 rod(gold,0,-.017,0,0,-.009,0,.141,32)
 ring(brass,0,0,0,.138,.011,PI/2)
 ring(brass,0,-.03,0,.078,.01,PI/2)
 for(let i=0;i<5;i++){
  const a=i*PI*.4,r=.071
  rod(bread,r*cos(a),-.009,r*sin(a),r*cos(a),.002,r*sin(a),.039,24)
 }
}

function eucharist({rod,box,ring}){
 rod(bread,0,0,-.002,0,0,.002,.047,36)
 for(const s of [-1,1]){
  ring(toast,0,0,.002*s,.041,.0011)
  box(toast,0,0,.002*s,.0046,.055,.0017)
  box(toast,0,.01,.002*s,.032,.0046,.0017)
 }
}

// La oblea se despega de la patena. Ambos brazos tienen el mismo punto
// de entrega y el cura deja libre la derecha para trazar la cruz.
function blessing(cast,t,b,you){
 const pick=step(t,33.7,34.6),lift=step(t,34.52,36.25)
 const offer=step(t,38.17,40.44),receive=step(t,41,42.28)
 const wave=step(t,41.47,42.68),down=step(t,42.69,43.56)
 const left=step(t,43.56,44.08),right=step(t,44.08,44.91),end=step(t,44.91,45.92)
 const tray=cast.get('patena',()=>piece('Patena de latón',paten))
 setAt(tray,.165+.141*lift,1.274+.055*pick-.112*offer,.195-.097*offer,0)
 hold(b,1,tray,.036,-.052,0)
 const host=cast.get('hostia',()=>piece('Hostia con cruz en relieve',eucharist))
 const x=.165-.349*lift+.093*offer+.041*receive
 const y=tray.position.y+.01+.425*lift-.222*offer-.047*receive
 const z=tray.position.z+.016*lift+.183*offer+.161*receive
 host.position.set(x,y,z)
 host.rotation.set(-PI/2*(1-lift+receive),-.29*lift,.15*lift,'YXZ')
 b.Spine.rotateX(.163*offer*(1-receive))
 you.Spine.rotateX(.162*offer)
 hold(b,-1,host,-.031,-.042,-.031,pick*(1-receive))
 hold(you,1,host,.029,-.058,.026,step(t,38.42,40.37))
 reach(b,-1,-.143-.219*left+.441*right-.402*end,
  .365-.45*down+.217*left-.215*end,.492-.108*end,wave)
 you.Head.rotateX(.41*offer+.14*wave)
 b.Head.rotateX(.25*(pick-lift)+.166*offer)
}

export function altar(cast,base,t,say,finish=false){
 const move=finish?0:step(t,.12,2.61)
 const priest=cast.get('Cura',()=>cast.shade(parishioner('Cura')))
 const you=cast.actor('driver')
 if(finish){
  setAt(priest,-.062,.013,-.273,.07)
  setAt(you,.101,.016,.806,-3.04)
 }else{
  setAt(priest,-1.543+1.055*move,.464,-1.497,.686-.342*move)
  setAt(you,.223,.014,.283,-2.8)
 }
 const b=stand(priest,t,sin(move*PI)),u=stand(you,t+.25)
 const reject=pulse(t,15.08,15.86,17.4,18.19)
 talk(b,t,say('Cura'),{
  open:finish?0:pulse(t,.96,2.96,5.67,7.77)+pulse(t,19.02,20.11,21.98,23.13),
  show:finish?0:pulse(t,25.22,26.32,28.54,29.3)+pulse(t,34.28,35.04,38.27,39.32),
  smile:finish?.82:.27+.33*step(t,19.45,22.64)})
 b.Head.rotateX(finish?.114:.28+.095*sin(t)*reject)
 b.Head.rotateY(.36*reject*sin(t*7))
 if(reject)reach(b,-1,-.343+.07*sin(8*t),.057,.431,reject)
 talk(u,t,say('Tú'),{smile:.64,open:finish?pulse(t,29.81,30.77,32.13,33.69):pulse(t,9.21,10,12.9,14.6)})
 u.Head.rotateX(finish?-.145:-.302)
 const p=narrow()
 if(finish){
  blessing(cast,t,b,u)
  if(t<33.7)return frame(base,you,1.041,.41-.043*(t-29),0,1.71)
  if(t<36.33){
   const q=step(t,34,36.33)
   return shot(base,.476-.43*q+.203*p,1.674+.107*q,.776-.183*q+.053*p,
    .164-.335*q,1.377+.36*q,.204)
  }
  if(t<39.16)return shot(base,-.612-.293*p,1.759,.719,-.111,1.715,-.028)
  if(t<42.1)return shot(base,-.634-.361*p,1.743-.209*step(t,39.16,42.1),.681,-.068,1.476,.304)
  return shot(base,-1.31-.82*step(t,42.1,46)-1.345*p,1.702,.214,.085,1.528,.215)
 }
 if(t<4.2){
  const k=step(t,0,4.2)
  return shot(base,-.24-.832*k,3.239-1.159*k,4.437-3.172*k,-.537,1.855,-1.225)
 }
 if(t<9)return frame(base,priest,1.315-.394*step(t,4.2,9),-.235+.043*(t-4.2),0,1.4)
 if(t<15)return frame(base,you,1.269-.313*step(t,9,15),.412-.036*(t-9),.022,1.753)
 if(t<19)return frame(base,priest,.985+.322*step(t,15,19),-.186-.049*(t-15),0,1.36)
 if(t<24.76)return shot(base,1.765+.634*step(t,19,24.76)+1.146*p,1.875,-.719,.041,1.565,-.624)
 if(t<29.4)return frame(base,priest,1.61-.477*step(t,24.76,29.4),.214,0,1.453)
 if(t<33.17)return frame(base,you,1.223,.254-.064*(t-29.4),0,1.671)
 if(t<38.81)return frame(base,priest,1.33,-.282+.037*(t-33.17),-.018,1.427)
 reach(b,-1,-.217,.106,.477,pulse(t,39.58,40.03,41.61,42.17))
 return frame(base,priest,.842+.321*step(t,39,42),-.24,0,1.46)
}

function stove({rod,box,ring}){
 box(0xe4cc9d,0,.882,0,1.88,.05,.79,.011)
 for(const x of [-.84,.84])for(const z of [-.31,.31])box(0x71442b,x,.437,z,.075,.873,.075)
 box(iron,-.316,.966,.022,.49,.108,.438,.019)
 rod(0xe57727,-.316,1.021,.022,-.316,1.035,.022,.146,32)
 box(0x9a918a,-.319,1.046,.024,.313,.021,.321,.008)
 const steel=0x92989c
 for(const x of [-.43,-.234])rod(0x222326,x,.966,.221,x,.966,.26,.024)
 rod(iron,-.316,1.059,.024,-.316,1.278,.024,.186,32)
 ring(steel,-.316,1.28,.024,.183,.009,PI/2)
 for(const s of [-1,1]){
  const x=-.316+s*.22
  rod(iron,-.316+s*.171,1.216,.024,x,1.216,.024,.028)
  rod(0x211e1a,x,1.216,-.047,x,1.216,.095,.023)
 }
 box(0x494844,.333,.954,.03,.537,.086,.429,.026)
 box(0x151515,.333,1.003,.03,.514,.023,.404,.008)
 for(const x of [.2,.468])for(const z of [-.068,.128])ring(0x56493a,x,1.014,z,.081,.002,PI/2)
 for(let i=0;i<4;i++)box(0x9c8134,.645,.932+.034*i,.2,.04,.034,.027)
}

function flourJug({rod,part,ring}){
 part(new T.CylinderGeometry(.113,.079,.157,24),0xebe2ce,0,0,0)
 rod(0xfff9df,0,.078,0,0,.085,0,.107,24)
 ring(0x36538c,0,.076,0,.112,.006,PI/2)
 ring(0x36538c,0,-.045,0,.09,.005,PI/2)
 ring(0xc9bd9d,-.112,0,0,.049,.008)
}

function griddle({box,rod}){
 box(iron,0,.02,.267,.402,.043,.534,.015)
 for(const x of [-.15,.15])rod(iron,x,0,.524,x,.039,.578,.012)
 rod(0x744126,-.15,.039,.578,.15,.039,.578,.026)
}

// En la sacristía, un hornillo y una plancha sobre una mesa de quita y pon.
export function cooking(cast,base,t,say){
 const q=step(t,13.2,14.76),pour=pulse(t,13.8,14.75,16,16.75)
 const move=step(t,16.95,18.22),stir=step(t,18.09,18.67),tip=step(t,20.1,21.38)
 const swing=step(t,21.19,22.47),spread=step(t,22.41,23.77)
 const press=pulse(t,23.89,24.91,26.26,27.56)
 const priest=cast.get('Cura',()=>cast.shade(parishioner('Cura')))
 setAt(priest,-.242+.566*tip,0,-.563,.126-.219*tip)
 const b=stand(priest,t,sin(PI*tip))
 talk(b,t,say('Cura'),{smile:.66})
 b.Head.rotateX(.604)
 b.Spine.rotateX(.232)
 cast.get('cocina',()=>piece('Hornillo y olla de la sacristía',stove))
 const liquid=cast.get('agua',()=>piece('Agua de la olla',({rod})=>rod(0x97b7be,0,0,0,0,.002,0,.181,32)))
 setAt(liquid,-.316,1.281,.024,0)
 const dough=cast.get('masa',()=>piece('Masa de obleas',({rod,oval})=>{
  rod(bread,0,0,0,0,.002,0,.182,32)
  for(let i=0;i<34;i++){
   const a=2.39*i,r=.045+.115*sin(17.18*i)**2
   oval(0xffe6ae,r*sin(a),.002,r*cos(a),.009,.003,.008)
  }
 }))
 const rise=step(t,14.24,16.59)
 setAt(dough,-.316,1.285,.024,t*stir)
 dough.scale.set(rise,1,rise)
 const jug=cast.get('jarra',()=>piece('Tazón de harina',flourJug))
 setAt(jug,-.647+.211*q-.324*move,1.331+.282*q-.622*move,-.141+.175*q,-1.07*move)
 jug.rotation.z=-1.945*pour
 const flour=cast.get('harina',()=>piece('Harina de trigo',({rod,oval})=>{
  rod(bread,0,0,0,.021,-1,0,.025)
  for(let i=0;i<32;i++)oval(0xfffdf5,.038*sin(i*.88),-.044-.026*i,.027*cos(i*7),.009,.015,.007)
 }))
 flour.visible=t>=14.1&&t<16.41
 if(flour.visible){
  flour.position.set(.103,.078,0).applyQuaternion(jug.quaternion).add(jug.position)
  const flow=pulse(t,14.1,14.47,16.07,16.41)
  flour.scale.set(flow,flour.position.y-1.274,flow)
 }
 hold(b,-1,jug,-.082,.019,-.016,1-step(t,18.15,18.77))
 const spoon=cast.get('cuchara',()=>piece('Cazo de la olla',({oval,rod})=>{
  rod(0x835032,0,0,0,0,.419,0,.015,12)
  oval(0x98603f,0,0,.021,.058,.035,.057)
 }))
 const a=stir*(t-18.09)*7.5
 const lateral=pulse(t,22.45,22.93,23.39,23.78),toward=step(t,22.94,23.39)
 setAt(spoon,mix(-.336+.096*stir*cos(a),.2,swing)+.268*lateral,
  1.27+.158*tip-.322*step(t,21.97,22.44)+.074*step(t,23.71,23.94),
  mix(.024+.107*stir*sin(a),.127,swing)-.196*toward,0)
 spoon.rotation.x=-.67+.12*sin(2*t)
 spoon.rotation.z=-.49*(1-swing)-.86*spread
 spoon.visible=t<23.88
 hold(b,1,spoon,0,.318,0,1-step(t,23.37,23.88))
 const drop=cast.get('gota',()=>piece('Hilo de masa',({rod})=>rod(bread,0,0,0,0,-.076,0,.013)))
 drop.position.copy(spoon.position)
 drop.visible=spread>0&&spread<1
 for(let i=0;i<4;i++){
  const wafer=cast.get('oblea'+i,()=>piece('Oblea en la plancha',({rod,box})=>{
   rod(bread,0,0,0,0,.007,0,.074,36)
   box(toast,0,.007,0,.008,.001,.079)
   box(toast,0,.007,-.016,.044,.001,.007)
  }))
  const at=22.36+i*.446
  const amount=step(t,at,at+.271)
  setAt(wafer,i===0||i===3?.199:.467,1.015,i<2?.128:-.068,0)
  wafer.scale.set(amount,1,amount)
  wafer.visible=amount>0&&press<.989
 }
 const pressTop=cast.get('plancha',()=>piece('Plancha de obleas',griddle))
 setAt(pressTop,.6,1.026,.03,-PI/2)
 pressTop.rotation.order='YXZ'
 pressTop.rotation.x=-1.563*(1-press)
 hold(b,-1,pressTop,-.143,.039,.578,pulse(t,23.72,24.09,27.68,28.22))
 const p=narrow()
 if(t<14)return shot(base,-.128,1.52,1.494+.672*p,-.31,1.409,-.11)
 if(t<17.45)return shot(base,-.296+.223*step(t,14,17.45),1.619,.541+.324*p,-.361,1.399,.03)
 if(t<21.4)return shot(base,.295+.33*p,1.943,.373,-.304,1.31,.022)
 if(t<25.1)return shot(base,.098-.12*p,1.647,.53+.4*p,.313,1.128,.01)
 if(t<26.92)return shot(base,-.58,1.518,1.251+.53*p,.151,1.442,-.087)
 return shot(base,.56-.322*step(t,26.92,29),1.487+.298*p,.455+.182*p,.333,1.04,.03)
}
