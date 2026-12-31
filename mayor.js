import {kerb,openPlot,prunedTrees} from './shared/mayor.js'
import {onBikePavement} from './shared/bikeParks.js'
import {meshHeight,prng,inside,dist} from './world.js'
import {chunk,face,lod,frame,blob} from './geometry.js'
import {shade} from './surfaces.js'
import {drain} from './streetprops.js'
import {cypress} from './cypress.js'
import {streetMarket} from './streetMarket.js'

const point=(x,z,h)=>[x,meshHeight(x,z)+h,z]

// El terreno ya aporta la textura del hormigón. Las juntas de las losas
// y los tramos cortos de bordillo siguen su pendiente, también en el giro.
function paving(a,b,raised,walk=false){
 const n=Math.ceil(dist(...a,...b)/.71)
 const dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n,len=Math.hypot(dx,dz)
 const p=(u,v,h)=>point(a[0]+u*dx-v*dz/len,a[1]+u*dz+v*dx/len,h)
 for(let i=0;i<n;i++){
  const j=i+1
  if(!raised){
   face([p(i,0,.009),p(i,.016,.009),p(j,.016,.009),p(j,0,.009)],0x897864)
   continue
  }
  const c=[0xc9baa1,0xc0ad98,0xd3c5b0,0xcabda9][i%4]
  const u=i-.007,v=j+.007
  for(const s of [-1,1]){
   const w=s*.108
   face([p(u,w,0),p(v,w,0),p(v,w,.099),p(u,w,.099)],shade(c,[.24,.24,.68,.68]))
   face([p(u,w,.099),p(v,w,.099),p(v,w*.88,.119),p(u,w*.88,.119)],c)
  }
  face([p(u,-.096,.119),p(v,-.096,.119),p(v,.096,.119),p(u,.096,.119)],c,'old',[0,0,.37,0,.37,.11,0,.11])
  face([p(i,-.097,.121),p(i+.02,-.097,.121),p(i+.02,.097,.121),p(i,.097,.121)],0x736657)
  if(walk){
   // Banda lisa de acera junto a Mayor, enrasada con el vado del patio.
   const w=1.48,tone=0xd4c4ae
   face([p(i,.09,.037),p(i,w,.017),p(j,w,.017),p(j,.09,.037)],
    shade(tone,[.67,1,1,.67]),'plaster',[i*.28,0,i*.28,.58,j*.28,.58,j*.28,0])
   face([p(i,w,.017),p(i,w,-.03),p(j,w,-.03),p(j,w,.017)],0x9b8c76)
   if(i%3===0)face([p(i,.11,.04),p(i,w,.02),p(i+.02,w,.02),p(i+.02,.11,.04)],0x948975)
   if(i===0&&a===kerb[4])face([p(i,.09,.037),p(i-1,.32,.022),p(i-1.6,w,.005),p(i,w,.017)],
    shade(tone,[.67,.88,1,1]),'plaster',[0,0,-.28,.1,-.45,.58,0,.58])
  }
 }
}

function weeds(x,z,r,h,random){
 const y=meshHeight(x,z)
 for(let i=0;i<11;i++){
  const a=i*2.4+random(),dx=Math.cos(a),dz=Math.sin(a)
  const X=x+dx*r*random(),Z=z+dz*r*random(),w=.012+r*.037
  const c=[0x817438,0x76804c,0x585f23,0xa9a456,0x536024,0xb5a468][i%6]
  face([[X-dz*w,y-.025,Z+dx*w],[X+dz*w,y-.025,Z-dx*w],
   [X+dx*.096,y+h*(.38+.75*random()),Z+dz*.095]],shade(c,[.48,.5,1.35]))
 }
}

function treeBed([x,z,,r],random){
 chunk(x,z,1)
 if(r>.1){
  const bed=[[-.43,-.43],[-.43,.43],[.43,.43],[.43,-.43]].map(([u,v])=>point(x+u*.92+v*.4,z-u*.4+v*.92,.012))
  face(bed,0x70573c,'old',[0,0,0,.45,.45,.45,.45,0])
  for(let k=0;k<11;k++){
   const a=k*2.4,r=.31+.135*random(),u=x+r*Math.cos(a),v=z+r*Math.sin(a)
   blob(u,meshHeight(u,v)+.016,v,.086,.055,.063,k%2?0xa38a68:0xc2b499,0,.29,random)
   for(let j=0;j<7;j++){
    const b=j*.9,dx=Math.cos(b),dz=Math.sin(b),w=.032+.022*random()
    face([point(u,v,.02),point(u+dx*.093-dz*w,v+dz*.093+dx*w,.097),
     point(u+dx*.18,v+dz*.18,.067+random()*.103),point(u+dx*.093+dz*w,v+dz*.093-dx*w,.087)],
     shade(k%3?0x607632:0x899043,[.32,.81,1.31,1]))
   }
  }
 }
 for(let k=0;k<8;k++)weeds(x+.25*Math.cos(k),z+.25*Math.sin(k),.13,.185,random)
}

// Pencas plegadas, más abiertas y rastreras en la corona exterior.
function agave(x,z,r,random){
 const y=meshHeight(x,z)
 for(let i=0;i<21;i++){
  const a=i*2.4+random()*.38,dx=Math.cos(a),dz=Math.sin(a)
  const k=i/21,h=r*(.33+.94*k)*(.81+.3*random()),l=r*(1-.83*k),w=r*.119
  const p=(u,v,t)=>[x+dx*l*u-dz*w*v,y+h*t,z+dz*l*u+dx*w*v]
  for(const s of [-1,1]){
   const color=s>0?0x78966c:0x52735b
   face([p(0,0,0),p(.38,s,.62),p(.39,0,.49)],shade(color,[.28,1,.71]))
   face([p(.39,0,.49),p(.38,s,.62),p(1,0,1)],shade(color,[.71,1,1.52]))
  }
 }
}

function garden(random){
 chunk(25,-934,1)
 for(const [x,z,r] of [[25.4,-934.5,.57],[26.24,-934.03,.82],[25.55,-933.62,.39],
  [24.14,-931.08,.41],[26.29,-931.44,.63],[27.04,-932.04,.34]])agave(x,z,r,random)
 for(let i=0;i<21;i++){
  const u=i/21,x=23.65+3.72*u,z=-930.86-.81*u
  blob(x,meshHeight(x,z)+.051,z,.116,.097,.132,i%2?0xb7a078:0xd9c699,0,.23,random)
  if(i%3===0)continue
  weeds(x,z+.234,.12,.19,random)
  blob(x,meshHeight(x,z)+.19,z+.21,.066,.059,.069,i%4?0xdd8539:0xefcd60,0,.16,random)
 }
 // Mata en el rincón de la casa de piedra, a la izquierda de la puerta.
 cypress(frame(25.14,meshHeight(25.14,-944.07),-945.67),0,0,1.6,1.57,.79,.69,random)
}

export function mayorCourt(){
 const random=prng(11502)
 chunk(18,-924)
 for(let i=1;i<kerb.length;i++)paving(kerb[i-1],kerb[i],true,i===5||i===6)
 lod(1)
 for(const [a,b] of [
  [[6.5,-931.45],[26.75,-939.16]],[[8.12,-928.81],[27.29,-934.73]],
  [[10.21,-938.48],[13.93,-929.52]],[[15.83,-940.91],[19.17,-930.65]],
  [[20.75,-943.8],[24.05,-931.69]],[[9.12,-927.12],[12.68,-928.58]],
  [[28.73,-909.22],[35.21,-913.45]]
 ])paving(a,b,false)
 drain(22.05,-937.73,.014)
 for(const tree of prunedTrees)treeBed(tree,random)
 chunk(23,-922,1)
 // Rodales pequeños de hierba y cascote, sin llenar el paso de obstáculos.
 for(let i=0;i<690;i++){
  const x=12.6+random()*23,z=-932.55+random()*23.5
  if(!inside(x,z,openPlot)||onBikePavement(x,z,.6))continue
  if(i%3===0){
   const r=.028+random()*.078
   blob(x,meshHeight(x,z),z,r,r*.61,r*.79,i%2?0xc7b99f:0x998e7c,0,.24,random)
  }else{
   weeds(x,z,.26,.1+random()*.16,random)
   if(i%4===0)weeds(x+.29,z,.18,.19,random)
  }
 }
 const {rod}=frame(25.87,meshHeight(25.87,-934.59),-934.59)
 rod(-.79,-.08,-.24,-.79,.27,-.24,.144,0xa65735,10,.218)
 rod(-.79,.25,-.24,-.79,.30,-.24,.24,0xc6744c,10)
 rod(-.79,.30,-.24,-.79,.305,-.24,.196,0x443020,10)
 for(let i=0;i<4;i++)weeds(25.08,-934.83,.061,.62,random)
 for(let i=0;i<9;i++)weeds(25.37+random()*1.5,-934.38+random()*.7,.265,.47,random)
 garden(random)
 streetMarket()
 lod(0)
}
