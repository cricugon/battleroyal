import {addTex,chunk,face,frame,materials} from './geometry.js'
import {barrier,meshHeight} from './world.js'
import {boleaPlots,boardEdges} from './shared/boleaPlots.js'

// Un atlas para todos los solares. El modo sin mercado muestra solo la
// referencia y la superficie. La sala pública envía los titulares al entrar.
const W=360,H=216,cols=5,rows=4
function paint(g,i,owner,offer){
 const {id,area,price}=boleaPlots[i]
 const sale=owner===false||offer!=null
 g.save()
 g.translate(i%cols*W,Math.floor(i/cols)*H)
 g.textAlign='center'
 g.fillStyle='#fffbec'
 g.fillRect(0,0,W,H)
 g.fillStyle=sale?'#c83220':'#1e574e'
 g.fillRect(6,6,348,72)
 g.fillStyle='#fff9eb'
 g.font='900 57px Arial'
 g.fillText(sale?'SE VENDE':owner?'VENDIDO':'SOLAR',180,63,324)
 g.fillStyle='#172c38'
 g.font='bold 44px Arial'
 g.fillText(id+'  ·  '+area+' m²',180,127,322)
 g.fillRect(6,144,348,66)
 g.fillStyle='#ffdd81'
 g.font='bold 34px Arial'
 const amount=offer??price
 g.fillText(sale?amount.toLocaleString('es-ES')+(amount===1?' moneda':' monedas'):owner||'LA BOLEA',180,189,310)
 g.restore()
}
let owners,prices
export function syncBolea(assigned,ads={}){
 owners=assigned&&{...assigned}
 prices=Object.fromEntries(Object.entries(ads).map(([id,ad])=>[id,ad.price]))
 const map=materials.boleaLots.map,g=map.image.getContext('2d')
 for(const [i,p] of boleaPlots.entries())paint(g,i,owners?owners[p.id]||false:null,prices[p.id])
 map.needsUpdate=true
}
export function soldBolea(plot,owner,price){
 const i=boleaPlots.findIndex(p=>p.id===plot)
 if(!owners||i<0||owners[plot]===owner&&prices[plot]===price)return
 owners[plot]=owner
 prices[plot]=price
 const map=materials.boleaLots.map
 paint(map.image.getContext('2d'),i,owner,price)
 map.needsUpdate=true
}

function board({sign:{at:[x,z],dx,dz}},i){
 const f=frame(x,meshHeight(x,z),z,dx,dz)
 chunk(x,z,4)
 for(const a of [-.7,.7]){
  f.box(a,.79,0,.088,1.98,.088,0x646e6d)
  f.box(a,.07,0,.24,.31,.24,0xb5b0a7)
 }
 f.box(0,1.42,.053,1.98,1.21,.082,0x394751)
 const u=i%cols/cols,v=1-Math.floor(i/cols)/rows,l=u+.001,r=u+1/cols-.001,b=v-1/rows+.001,t=v-.001
 face([f.pt(-.96,.84,.098),f.pt(.96,.84,.098),f.pt(.96,2,.098),f.pt(-.96,2,.098)],
  0xffffff,'boleaLots',[l,b,r,b,r,t,l,t])
 barrier(...boardEdges[i],.09)
}

// Mojones encalados y bordillo bajo que sigue la rasante. Los lindes
// laterales compartidos se trazan una vez, hasta el fondo más largo.
function boundaries(){
 const sides=new Map(),posts=new Set()
 function marker([x,z]){
  const key=x.toFixed(2)+'/'+z.toFixed(2)
  if(posts.has(key))return
  posts.add(key)
  chunk(x,z,4)
  const {box}=frame(x,meshHeight(x,z),z)
  box(0,.18,0,.2,.53,.2,0xe8dec4)
  box(0,.35,0,.206,.104,.206,0xb04625)
  box(0,.465,0,.21,.067,.21,0xfff7dc)
 }
 function edge(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),steps=Math.ceil(len/2)
  const f=frame(a[0],0,a[1],dx/len,dz/len)
  const chain=(u,v)=>{
   const [x,,z]=f.pt(u,0,v)
   return [x,meshHeight(x,z),z]
  }
  marker(a);marker(b)
  for(let i=0;i<steps;i++){
   const lo=i*len/steps,hi=(i+1)*len/steps
   const ends=[chain(lo,.09),chain(hi,.09),chain(hi,-.09),chain(lo,-.09)]
   const top=ends.map(([x,y,z])=>[x,y+.107,z])
   chunk(a[0],a[1],4)
   face(top,i%2?0xcbbfa7:0xd9ccb1)
   for(const [j,k] of [[0,1],[2,3]]){
    const base=([x,y,z])=>[x,y-.08,z]
    face([base(ends[j]),base(ends[k]),top[k],top[j]],0xae9e87)
   }
  }
 }
 for(const {pts:[a,b,d,e],entry:[x,z],sign:{dx,dz}} of boleaPlots){
  const side=Math.sign(dx)*2.5
  edge(a,[x-side*dx,z-side*dz])
  edge([x+side*dx,z+side*dz],b)
  edge(d,e)
  for(const [p,q] of [[a,e],[b,d]]){
   const key=p.join('/')
   const prior=sides.get(key)
   if(!prior||Math.abs(q[1]-p[1])>Math.abs(prior[1][1]-p[1]))sides.set(key,[p,q])
  }
 }
 for(const [a,b] of sides.values())edge(a,b)
}

function entrance(){
 // En el extremo de la tapia, fuera del carril de entrada.
 const x=-76.22,z=-730.03
 const f=frame(x,meshHeight(x,z),z,-.952,-.306)
 addTex('boleaWay',480,156,g=>{
  g.fillStyle='#174440';g.fillRect(0,0,480,156)
  g.strokeStyle='#fffae7';g.lineWidth=4;g.strokeRect(6,6,468,144)
  g.fillStyle='#fffae7';g.textAlign='center';g.font='bold 45px Arial'
  g.fillText('LA BOLEA',240,57)
  g.fillStyle='#ffda6f';g.font='bold 41px Arial'
  g.fillText('SOLARES  B01 – B20',240,120,424)
 })
 chunk(x,z,4)
 for(const a of [-.97,.97])f.box(a,1.03,0,.093,2.1,.093,0x586365)
 f.box(0,1.86,.074,2.9,.97,.075,0x2a373a)
 f.plane(0,1.86,.116,2.86,.93,0xffffff,'boleaWay')
}
export function estate(){
 addTex('boleaLots',W*cols,H*rows,()=>{})
 syncBolea()
 boleaPlots.forEach(board)
 boundaries()
 entrance()
}
