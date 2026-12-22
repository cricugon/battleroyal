import {addTex,face,lod,materials} from './geometry.js'
import {ground,prng} from './world.js'
import {baseboard,tileLip,wallSkin} from './exteriors.js'
import {aperture,drain,grille} from './correos.js'
import {enamel} from './streetSigns.js'

const rosa=0xf1b4a1,piedra=0xe6cfab,hierro=0x2d2726
function piso(f,u){
 const [x,y,z]=f.pt(u,0,.12)
 return ground(x,z)-y
}

// Las dos mitades de la reja se reflejan a ambos lados de la flor central.
function forja(){
 if(materials.rejaRosa)return
 addTex('rejaRosa',256,384,(g,w,h)=>{
  g.translate(w/2,0)
  g.fillStyle=g.strokeStyle='#fff'
  g.lineWidth=5
  for(let i=-4;i<=4;i++)g.fillRect(i*29-2,50,4,h-50)
  for(const y of [48,70,299,364])g.fillRect(-120,y,240,6)
  for(const s of [-1,1]){
   g.save();g.scale(s,1)
   g.stroke(new Path2D('M0 5V48C12 18 46 7 59 22S52 48 45 34M0 26Q19 37 26 48M9 49Q57 17 102 49'))
   for(const y of [75,301]){
    g.save();g.translate(0,y)
    g.stroke(new Path2D('M0 0C0 30 39 15 39 40S14 61 19 47M58 62C58 31 94 44 94 18S69 0 74 13'))
    g.restore()
   }
   g.stroke(new Path2D('M0 100C112 170 0 184 0 263C0 304 49 302 43 272Q39 258 30 269'))
   g.restore()
  }
  g.fill(new Path2D('M0 0L10 15L0 29L-10 15Z'))
 })
 materials.rejaRosa.alphaTest=.3
 // Siluetas de hierro del molino y los dos jinetes sobre el portal.
 addTex('molinoRosa',640,192,g=>{
  g.fillStyle=g.strokeStyle='#fff'
  g.fill(new Path2D('M38 104L69 77L101 104L94 104L102 171H35L44 104Z'))
  g.save();g.translate(69,91);g.rotate(.66)
  for(let k=0;k<4;k++){
   g.rotate(Math.PI/2);g.fillRect(-3,0,6,78);g.fillRect(-7,21,16,58)
  }
  g.restore()
  for(const [x,y,s] of [[292,0,1],[535,45,.8]]){
   g.save();g.translate(x,y);g.scale(s,s)
   g.beginPath();g.arc(-4,58,14,0,Math.PI*2);g.fill()
   g.fill(new Path2D('M-16 67L10 66L19 110L40 106L58 125L73 154L51 135L45 184H36L28 144L-15 141L-34 180H-43L-33 136L-47 104L-65 115L-76 108L-61 83L-64 70L-41 87L-20 112Z'))
   if(s===1){g.fillRect(-40,4,5,120);g.fillRect(-41,85,44,8);g.fillRect(-24,52,40,5)}
   g.restore()
  }
 })
 materials.molinoRosa.alphaTest=.3
 enamel('rotuloRosa','Calle Zapateros')
}

function cruce({pt,box,plane},x,y){
 plane(x+1.24,y+4.25,.04,2.9,.85,hierro,'molinoRosa')
 plane(x,y+2.86,.042,.64,.22,0xffffff,'rotuloRosa')
 // El ceda el paso mira a los que vienen de la plaza, de canto en Mayor.
 for(const v of [2.4,2.03])box(x,y+v,.21,.046,.054,.43,0x76513e)
 const placa=(s,d,c)=>face([pt(x+d-.063*s,y+2.49-.21*(1-s),.38+.295*s),
  pt(x+d+.063*s,y+2.49-.21*(1-s),.38-.295*s),pt(x+d,y+2.28-.31*s,.38)],c)
 placa(1,-.01,0x89857a)
 placa(1,.01,0xb32c20)
 placa(.7,.02,0xfffcf4)
}

// Las juntas del zócalo siguen la caída de las dos calles hasta la esquina.
function sillares(f,L,a,b){
 baseboard(f,L,a,b,.75,piedra,'plaster')
 lod(1)
 const n=Math.round(2*L/.81),ancho=2*L/n
 for(let i=0;i<n;i++){
  const left=-L+i*ancho,right=left+ancho
  const p=(u,v)=>f.pt(u,piso(f,u)+v,.023)
  face([p(left,.393),p(right,.393),p(right,.402),p(left,.402)],0xb69d7f)
  for(const [x,v] of [[left,.205],[left+ancho/2,.575]]){
   f.plane(x,piso(f,x)+v,.025,.009,.368,0xb69d7f)
  }
 }
 lod(0)
}

// Los huecos se miden desde la misma esquina en ambas caras.
export function casaRosaMayor(j,f,L,H,a,b,tile){
 if(j!==0&&j!==1)return false
 const s=j===0?-1:1,u=d=>s*(d-L),{box,plane,rod}=f
 forja()
 lod(5)
 wallSkin(f,a,b,H,L,rosa,'plaster',true)
 lod(0)
 sillares(f,L,a,b)
 const y=piso(f,u(0)),paso=(H-y-.75)/13
 for(let i=0;i<13;i++){
  const w=i%2?.28:.44
  box(u(w/2-.022),y+.75+(i+.5)*paso,.022,w+.044,paso-.006,.061,piedra,true)
 }
 box(0,H-.084,.063,2*L+.1,.138,.212,0xc17b5c,true)
 rod(-L,H-.132,.268,L,H-.132,.268,.064,0x87523b)
 lod(1)
 tileLip(f,2*L,H,tile,false,prng(2130+j))
 lod(0)
 if(j===1)cruce(f,u(.93),y)
 const huecos=j===1?[[4.54,true,false],[7.36],[10.48],[13.39,true]]:[[2.26],[5.51],[8.52]]
 for(const [d,door=false,balcon=true] of huecos){
  const x=u(d),pie=piso(f,x)+.117
  const bottom=door?pie:pie+.775,h=door?2.16:1.41
  aperture(f,x,bottom,1.05,h,{trim:piedra,door,shutter:0x684d40})
  box(x,bottom+h+.094,.122,.256,.215,.045,piedra,true)
  if(!door){
   plane(x,bottom+.79,.175,1.142,1.61,hierro,'rejaRosa')
   for(const sign of [-1,1])box(x+sign*.514,bottom+.714,.171,.035,1.47,.038,hierro)
  }
  if(!balcon)continue
  const w=j===0?1.31:1.06
  aperture(f,x,H-2.064,w,1.452,{trim:piedra,shutter:0x574339})
  grille(f,x,H-2.06,w+.025,.51,.19)
 }
 drain(f,j===1?u(8.64):u(9.93),H)
 return true
}
