import {namedRoads,blocked,ground,inside,squares} from './world.js'
import {addTex,chunk} from './geometry.js'

// Registrar los huecos en coordenadas de la fachada mientras se construye.
export function reserve(f,u,w,y,top){
 (f.occupied??=[]).push([u,w*.5,y,top])
}

// Las placas se colocan en fachadas orientadas hacia la calzada. En las
// esquinas, la calle más cercana al vértice suele ser la perpendicular.
const blocks=namedRoads.filter(r=>r.type==='residential'||r.type==='pedestrian')
const segments=blocks.flatMap(({name,pts})=>pts.slice(1).map(([X,Z],i)=>{
 const [x,z]=pts[i],l=Math.hypot(X-x,Z-z)
 return {name,x,z,l,tx:(X-x)/l,tz:(Z-z)/l}
}))
function frontage(x,z,dx,dz){
 let best=null,depth=9
 if(inside(x-dz,z+dx,squares[0].pts))return null
 for(const s of segments){
  const align=dx*s.tx+dz*s.tz
  if(Math.abs(align)<.72)continue
  const u=((x-s.x)*dx+(z-s.z)*dz)/align
  if(u<0||u>s.l)continue
  const d=(s.z+u*s.tz-z)*dx-(s.x+u*s.tx-x)*dz
  if(d>.5&&d<depth){best=s;depth=d}
 }
 if(!best)return null
 for(let d=.65;d<depth;d+=.9)if(blocked(x-dz*d,z+dx*d,.08,true))return null
 return best.name
}

export function enamel(key,name){
 const avenue=name.startsWith('Avenida del ')
 const split=avenue?name.lastIndexOf(' '):name.indexOf(' ')
 addTex(key,448,152,(g,w,h)=>{
  g.fillStyle='#153963';g.fillRect(0,0,w,h)
  g.fillStyle=g.strokeStyle='#fff9e9';g.lineWidth=4
  g.beginPath();g.roundRect(7,7,w-14,h-14,12);g.stroke()
  g.textAlign='center';g.font=(avenue?'52px':'37px')+' Cond, Arial'
  g.fillText(name.slice(0,split).toUpperCase(),w/2,avenue?61:50,w-60)
  g.font=(avenue?'52px':'65px')+' Cond, Arial'
  g.fillText(name.slice(split+1).toUpperCase(),w/2,121,w-60)
  for(const x of [22,w-22])for(const y of [22,h-22]){
   g.beginPath();g.arc(x,y,4.2,0,Math.PI*2);g.fill()
  }
 })
}

export function streetPlaques(){
 const choices=[],textures=new Map()
 function consider(f,i,j,L,H,dx,dz,tie){
  const milagros=i===104&&j===1,avenida=i===133&&j===1
  const fixed=milagros||avenida
  const positions=fixed?[.73,.59,1.05,1.49]:[.73,.59,1.05,1.49,2*L-.98,2*L-1.41]
  for(const inset of positions){
   const u=milagros?L-inset:-L+inset
   const [x,base,z]=f.pt(u,0,0),level=ground(x,z)-base
   const name=milagros?'Calle Milagros':avenida?'Avenida del Ayuntamiento':frontage(x,z,dx,dz)
   if(!name||H-level<2.86)continue
   const w=name.startsWith('Avenida del ')? .73:1.04
   const heights=fixed?[3.06,2.84,2.62,2.42,3.32]:[2.73,2.51,2.96,2.36,3.13]
   const h=heights.map(y=>level+y).find(y=>y<H-.41&&!f.occupied?.some(([a,b,low,top])=>
    Math.abs(u-a)<w*.5+b+.03&&y>low-.21&&y<top+.21))
   if(h===undefined)continue
   // Preferir los extremos junto a otra calle y espaciar las repeticiones.
   let distance=24
   for(const r of blocks)if(r.name!==name){
    for(const [a,b] of r.pts)distance=Math.min(distance,Math.hypot(a-x,b-z))
   }
   choices.push({name,x,z,f,u,h,w,score:fixed?-1:distance+tie})
   return
  }
 }
 function draw(){
  const placed=[]
  for(const q of choices.sort((a,b)=>a.score-b.score)){
   const {name,x,z,h,u,f,w}=q
   if(placed.some(p=>Math.hypot(x-p.x,z-p.z)<(p.name===name?42:2)))continue
   if(!textures.has(name)){
    const key='street'+textures.size
    enamel(key,name)
    textures.set(name,key)
   }
   chunk(x,z,1)
   f.box(u,h,.014,w,.36,.038,0x263645,true)
   f.plane(u,h,.04,w-.007,.353,0xfffcf8,textures.get(name))
   placed.push(q)
  }
 }
 return {consider,draw}
}
