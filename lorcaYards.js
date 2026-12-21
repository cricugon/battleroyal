import {chunk,face,frame,lod,blob} from './geometry.js'
import {ground,meshHeight,prng,solid} from './world.js'
import {orchardProps} from './shared/lorca.js'
import {shade} from './surfaces.js'

// Franjas de hormigón enrasadas con el asfalto. El borde del vado sigue
// la rejilla, el del corral se estrecha en la esquina junto al bajante.
function driveway(a,b,c,d,colour){
 const n=8
 const point=(i,j)=>{
  const u=i/n,v=j/n
  const at=k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v
  const x=at(0),z=at(1)
  return [x,meshHeight(x,z)+.009,z]
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const pts=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
  face(pts,colour,'old',pts.flatMap(([x,,z])=>[x/4.2,z/4.2]))
 }
}

function orchardSteps(){
 // La pendiente bajo los peldaños también la usan los jugadores y la IA.
 // Muestrear la cota de cada huella evita desniveles en ambos extremos.
 const z=-1163.98,x=90.35,w=.3,steps=11
 const {box,rod}=frame(x,0,z)
 const y=i=>meshHeight(x+w*i,z)
 for(let i=0;i<steps;i++){
  const h=y(i+.77)
  box((i+.5)*w,h-.142,0,w+.006,.296,1.31,0xcabda9)
  box(i*w,h,-.007,.036,.042,1.32,0xe8dbc0)
 }
 for(const s of [-1,1]){
  const v=s*.579
  for(const k of [0,5,10]){
   const u=(k+.5)*w,h=y(k+.77)
   rod(u,h,v,u,h+.91,v,.024,0x443738,5)
   if(k===10)continue
   for(const a of [.43,.91])rod(u,h+a,v,u+5*w,y(k+5.77)+a,v,.026,0x443738,6)
  }
 }
}

function allotment(){
 const random=prng(1309)
 for(const [i,[x,z,r,h]] of orchardProps.entries()){
  solid(x,z,r)
  const {box,plane,rod}=frame(x,ground(x,z),z,-.218,-.976)
  if(i===0){
   // Arcón de chapa con perfiles rojos, junto a los bidones.
   box(0,h/2-.063,0,.91,h+.124,.666,0xb7b8ad)
   plane(0,h/2,.339,.896,h,0xd7d6c9,'old',1.68)
   for(const s of [-1,1]){
    box(s*.437,h/2-.047,.348,.036,h+.12,.035,0x983925)
    box(0,h-.3,s*.344,.922,.048,.045,0xb44129)
   }
   box(0,h,0,.97,.061,.731,0xe6e1d3)
   box(0,.39,.348,.907,.037,.03,0x756f5e)
   box(.289,h-.23,.368,.129,.033,.036,0x736359)
  }else{
   const c=i===1?0x345272:0xa98d66
   rod(0,-.24,0,0,h,0,r*.91,c,10)
   for(const u of [.25,.72,1])rod(0,h*u-.038,0,0,h*u,0,r,u===1?0x604c3e:c,10)
  }
 }
 lod(1)
 // Macizos de caña seca con tallos finos y puntas curvadas.
 for(let i=0;i<215;i++){
  const x=89.3+random()*7.2,z=-1171.37-random()*9.48,y=meshHeight(x,z)
  if(orchardProps.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.41))continue
  const h=.49+random()*1.08
  for(let k=0;k<6;k++){
   const a=k*2.39+random(),dx=Math.sin(a),dz=Math.cos(a),r=.064+random()*.29
   const c=[0xc9a162,0xa38852,0xc2b170,0x796c40][k%4],w=.009+random()*.017
   const u=x+r*dx,v=z+r*dz,H=y+h*(.52+random()*.48)
   face([[x-dz*w,y-.083,z+dx*w],[x+dz*w,y-.083,z-dx*w],
    [u+dz*w*.63,H,v-dx*w*.63],[u-dz*w*.63,H,v+dx*w*.63]],shade(c,[.41,.46,1.03,1]))
   face([[u+dz*w,H,v-dx*w],[u-dz*w,H,v+dx*w],
    [u+dx*.23,H+random()*.2-.08,v+dz*.23]],c)
  }
 }
 for(let i=0;i<29;i++){
  const x=94.4+random()*2.2,z=-1171.43-random()*2.86
  blob(x,meshHeight(x,z)+.054,z,.114,.095,.15,i%3?0xb7a385:0xd9d3bb,0,.16,random)
 }
 lod(0)
}

export function lorcaYards(){
 chunk(101,-1135)
 driveway([101.39,-1136.69],[102.14,-1133.96],[98.98,-1132.33],[98.52,-1135.33],0xab9987)
 driveway([99.63,-1143.03],[101.39,-1136.69],[98.52,-1135.33],[98.18,-1142.44],0xb79e7e)
 chunk(101,-1178)
 driveway([99.39,-1176.03],[103.2,-1175.54],[103.54,-1179.54],[99.82,-1180.01],0xdbc6a7)
 chunk(92,-1164)
 orchardSteps()
 chunk(95,-1174)
 allotment()
}
