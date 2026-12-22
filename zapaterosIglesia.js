import {face,lod,tint} from './geometry.js'
import {ground,prng} from './world.js'
import {baseboard,reveal,tileLip,wallSkin} from './exteriors.js'
import {aperture,grille} from './correos.js'

// Lado izquierdo al subir desde Mayor al campanario. La calzada llega al
// pie del muro, salvo la estrecha franja de cemento ante la puerta de reja.
const cal=0xfcfaf4,forja=0x302d2b,gris=0xbcb9b3
const frentes={392:1,174:0,179:1,178:2,180:1,181:0}
const retornos={392:0,174:1,179:0,178:3,180:0}
function piso(f,u,d=.14){
 const [x,y,z]=f.pt(u,0,d)
 return ground(x,z)-y
}

function bajante(f,x,H,color){
 const {rod}=f,y=piso(f,x)
 rod(x,H-.079,.289,x,H-.312,.104,.057,color)
 rod(x,H-.312,.104,x,y+.151,.104,.057,color)
 rod(x,y+.151,.104,x,y+.018,.238,.057,color)
 for(let v=y+.35;v<H-.38;v+=1.638)rod(x,v,.104,x,v+.049,.104,.064,tint(color,.61))
}

function alero(f,L,H,tile,i,j){
 const {box,rod}=f
 const alto=i===180||i===181
 box(0,H-.087,.063,2*L+.038,.139,.243,alto?cal:0xd9cbb9,true)
 if(alto){
  box(0,H-.171,.041,2*L,.056,.179,0xe6e1d6,true)
  box(0,H-.045,.106,2*L,.059,.298,cal,true)
  rod(-L,H-.092,.295,L,H-.092,.295,.073,0xcac5bb,8)
 }
 lod(1)
 tileLip(f,2*L,H,tile,false,prng(i*31+j))
 lod(0)
}

function cochera(f,L,H,frente){
 const {box,plane,rod,pt}=f
 // Remate de zinc bajo la chapa roja. El canalón desemboca en el extremo
 // que linda con el paño alto de revoco.
 const canto=0xb4b6b0
 box(0,H-.06,.072,2*L+.07,.142,.318,canto)
 face([pt(-L,H+.024,-.042),pt(L,H+.024,-.042),pt(L,H+.009,.23),pt(-L,H+.009,.23)],0xad6154)
 if(!frente)return
 const u=L-1.959,w=2.978,y=piso(f,u)+.025,h=H-y-.418
 reveal(f,u,y,w,h,.173,.1,0xc4bdb2)
 plane(u,y+h/2,.055,w-.02,h-.02,0xf5f2e7,'sheetMetal',1.64)
 box(u,y+.013,.164,w+.23,.084,.368,0xccbea9)
 box(u,y+h-.037,.094,w,.071,.091,0x62615b)
 // Postigo embutido en la chapa, con dos bisagras y manilla.
 const x=u+.35
 for(const s of [-1,1]){
  box(x+s*.494,y+1.092,.078,.024,2.104,.03,0x98948a)
  box(x,y+1.092+s*1.052,.078,1.013,.028,.03,0x98948a)
  rod(x+.494,y+1.043+s*.778,.113,x+.494,y+1.163+s*.778,.113,.025,0x675e55)
 }
 box(x-.344,y+1.023,.102,.136,.045,.089,forja)
 bajante(f,L-.098,H,canto)
 aperture(f,-L+1.323,piso(f,-L+1.323)+.921,.89,1.14,{barred:true,shutter:0x56514a})
}

function casaRejas(f,L,H,a,b){
 baseboard(f,L,a,b,.546,0xe5ca9e,'rock')
 const {box,rod,plane,pt}=f
 const acera=(u,d)=>pt(u,piso(f,u,d)+.04,d)
 for(let k=0;k<8;k++){
  const l=L*(k/4-1),r=l+L/4
  face([acera(l,.02),acera(r,.02),acera(r,.422),acera(l,.422)],0xe4dbcd,'plaster',[0,0,.4,0,.4,.18,0,.18])
  face([acera(l,.422),acera(r,.422),pt(r,piso(f,r,.422)-.048,.422),pt(l,piso(f,l,.422)-.048,.422)],0x9d8e7c)
 }
 const u=-.182,y=piso(f,u)+.063
 reveal(f,u,y,1.04,2.279,.127,.1,0xb69b77)
 plane(u,y+1.131,.063,1.025,2.246,0xa58261,'wood',2.41)
 for(const s of [-1,1])box(u+s*.503,y+1.13,.089,.057,2.262,.076,0x664c39)
 box(u,y+.342,.105,.948,.595,.05,0x8e6e52)
 grille(f,u,y+.662,.941,1.523,.118)
 box(u+.332,y+1.003,.154,.131,.039,.083,0xc69b61)
 for(const x of [u-1.62,u+1.534]){
  aperture(f,x,piso(f,x)+.564,1.048,1.623,{barred:true,shutter:0x564f45})
  aperture(f,x,H-1.705,1.048,1.292,{barred:true,shutter:0xf0ebdf})
 }
 bajante(f,-L+.112,H,0x96948e)
 // Tubo de salida con sombrerete, junto a la casa del recercado gris.
 const x=L-.374
 rod(x,2.042,0,x,2.042,.193,.072,forja)
 rod(x,2.042,.193,x,3.713,.193,.072,forja)
 rod(x,3.686,.193,x,3.787,.193,.147,forja,8,.018)
}

function ventanaDoble(f,x,y,baja){
 const {box,plane,pt}=f,w=1.712,h=baja?1.236:1.415
 reveal(f,x,y,w,h,.133,.084,gris)
 plane(x,y+h/2,.045,w-.015,h-.013,0xfefdfa,'shutter',w)
 for(const s of [-1,0,1])box(x+s*(w/2-.022),y+h/2,.081,.049,h,.063,0x83684f)
 box(x,y-.042,.089,w+.193,.079,.204,0xe2ddd1,true)
 if(!baja)return
 // Dos hileras de aros en los extremos de la reja panorámica.
 for(const v of [0,.205,h-.205,h])box(x,y+v,.169,w,.029,.03,forja)
 lod(1)
 for(let i=-6;i<=6;i++)box(x+i*w/12,y+h/2,.17,.022,i%6?h-.399:h,.027,forja)
 for(const v of [y+.101,y+h-.101])for(let i=-1;i<=1;i++){
  const arc=(a,r)=>pt(x+i*.544+r*Math.cos(a),v+r*Math.sin(a),.188)
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6,b=a+Math.PI/6
   face([arc(a,.087),arc(a,.106),arc(b,.106),arc(b,.087)],forja)
  }
 }
 lod(0)
}

function casaGris(f,L,H,a,b){
 baseboard(f,L,a,b,.332,0x9b998e,'rock')
 const {plane,box}=f
 const z=H-2.926
 plane(0,z,.011,2*L,.12,gris)
 for(const s of [-1,1]){
  plane(s*(L-.066),(z+H)/2,.011,.132,H-z,gris)
  const u=s*(L-1.69),v=H-2.09
  plane(u,(z+v+1.492)/2,.019,1.932,v+1.492-z,0xd7d5d0,'plaster',2.81)
  ventanaDoble(f,u,v,false)
  ventanaDoble(f,u,piso(f,u)+.85,true)
 }
 const y=piso(f,0)+.051
 aperture(f,0,y,1.152,2.26,{door:true})
 box(.923,y+1.441,.104,.339,.438,.194,0xe2dbcd)
 plane(.923,y+1.49,.208,.204,.113,0x746e64)
 bajante(f,L-.145,H,0xb8b4ae)
}

export function zapaterosIglesia(i,j,f,L,H,a,b,tile){
 const frente=frentes[i]===j
 if(!frente&&retornos[i]!==j&&!(i===174&&j===9))return false
 const viejo=i===392||i===174||i===178
 lod(5)
 wallSkin(f,a,b,H,L,viejo?0xf5f1e7:cal,viejo?'plaster':'calFina',true)
 lod(0)
 if(i===179)cochera(f,L,H,frente)
 else{
  alero(f,L,H,tile,i,j)
  if(frente){
   if(i===180)casaRejas(f,L,H,a,b)
   else if(i===181)casaGris(f,L,H,a,b)
   else if(i===392)f.box(L+.049,(H-.19)/2,.007,.155,H+.21,.168,0xece7da)
  }
 }
 return true
}
