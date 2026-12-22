import {addTex,chunk,face,lod,materials,tube} from './geometry.js'
import {meshHeight,prng} from './world.js'

// La chapa y la tapa comparten una textura. Las dos nervaduras sobresalen
// del fuste, pero quedan dentro del radio que se reserva en la calle.
function esmalte(){
 if(materials.bidonZapateros)return
 addTex('bidonZapateros',512,256,g=>{
  const R=prng(13015)
  const azul=g.createLinearGradient(0,0,384,0)
  for(const [t,c] of [[0,'#1c5162'],[.15,'#367b8c'],[.23,'#26677d'],[.43,'#174655'],
   [.65,'#296479'],[.77,'#407c8b'],[.83,'#295d74'],[1,'#1c5162']])azul.addColorStop(t,c)
  g.fillStyle=azul;g.fillRect(0,0,384,256)
  g.fillStyle='#efe6c9';g.fillRect(0,109,384,38);g.fillRect(0,102,384,3)
  g.font='bold 17px sans-serif';g.fillStyle='#234d5a'
  for(const x of [118,310])g.fillText('200 L',x,134)
  const tapa=g.createRadialGradient(448,64,5,448,64,64)
  for(const [t,c] of [[0,'#37788b'],[.74,'#2b697e'],[.77,'#5493a4'],[.8,'#1b4754'],[.86,'#327286'],[1,'#102830']])tapa.addColorStop(t,c)
  g.fillStyle=tapa;g.fillRect(384,0,128,128)
  for(let i=0;i<3200;i++){
   g.fillStyle=i%2?'#ffffff24':'#150a052e'
   g.fillRect(R()*512,R()*256,1+R()**6*7,.4+R())
  }
  // Pequeños desconchones alrededor de los aros y del reborde inferior.
  for(const y of [6,84,172,248])for(let i=0;i<25;i++){
   const x=R()*378,t=y+6*(R()-.5),w=1+R()**3*6
   g.fillStyle='#d5cec2ba';g.fillRect(x,t,w,1.8)
   g.fillStyle='#773b27';g.fillRect(x+1,t+.8,w*.75,1.2)
  }
 })
}

export function bidonZapateros(x,y,z,r,h){
 esmalte()
 chunk(x,z)
 const n=20,top=y+h,metal=0xa9b1ae
 const profile=[[0,1],[.028,1],[.035,.952]]
 for(const a of [.33,.67])profile.push([a-.023,.952],[a-.008,1],[a+.008,1],[a+.023,.952])
 profile.push([.961,.952],[.974,1],[1,1],[1,.94],[.976,.94])
 const ring=i=>{
  const angle=i*Math.PI*2/n,dx=r*Math.cos(angle),dz=r*Math.sin(angle)
  // El aro inferior sigue el pavimento en pendiente. La tapa queda a nivel.
  const base=meshHeight(x+dx,z+dz)-.026
  const points=profile.map(([v,s],j)=>[x+dx*s,j<3?base+v*h:y+v*h,z+dz*s])
  const uv=[(448+60*dx/r)/512,(192+60*dz/r)/256]
  return {points,uv}
 }
 let a=ring(0)
 for(let i=1;i<=n;i++){
  const b=ring(i)
  for(let j=1;j<profile.length;j++){
   const pts=[a.points[j-1],a.points[j],b.points[j],b.points[j-1]]
   if(j===1||j>=13)face(pts,j===14?metal:0x606f73)
   else{
    const u=.75*(n-i+1)/n,U=.75*(n-i)/n,v=profile[j-1][0],V=profile[j][0]
    face(pts,0xffffff,'bidonZapateros',[u,v,u,V,U,V,U,v])
   }
  }
  face([a.points.at(-1),[x,top-.024*h,z],b.points.at(-1)],0xffffff,'bidonZapateros',
   [...a.uv,.875,.75,...b.uv])
  a=b
 }
 lod(1)
 for(const s of [-1,1]){
  const X=x+s*.58*r,Z=z+s*.31*r,w=(s>0?.14:.093)*r
  tube([X,top-.026*h,Z],[X,top-.013*h,Z],w,w,0x263e46,10)
  tube([X,top-.014*h,Z],[X,top-.003*h,Z],w*.81,w*.72,metal,6)
  tube([X-w*.46,top-.003*h,Z],[X+w*.46,top-.003*h,Z],.0025,.0025,0x49585d,4)
 }
 lod(0)
}
