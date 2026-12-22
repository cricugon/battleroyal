import {face,frame,lod,tint,grain,addTex,materials,blob} from './geometry.js'
import {ground,prng,rand,solid} from './world.js'
import {skipFinish,wallSkin,baseboard,tileLip,reveal} from './exteriors.js'
import {aperture,drain} from './correos.js'
import {porcheZapateros} from './calleZapaterosPorche.js'
import {zapaterosIglesia} from './zapaterosIglesia.js'
import {zapaterosPortadas} from './zapaterosPortadas.js'
import {balconZapateros,continuacion} from './balconZapateros.js'
import {rejaZapateros} from './rejaZapateros.js'

const cal=0xfcfaf4,hierro=0x342e2b
export function farolaZapateros(x,z,dx,dz){
 const y=ground(x,z),{rod,box,pt}=frame(x,y,z,dx,dz),gris=0x838580
 solid(x,z,.1)
 rod(0,-.17,0,0,5.72,0,.057,gris,7,.035)
 rod(0,4.52,0,.67,4.985,0,.032,gris)
 rod(.67,4.985,0,1.08,5.091,0,.032,gris)
 box(.007,4.51,.039,.127,.207,.144,0xdedacc)
 const a=Math.abs(dx),b=Math.abs(dz)
 blob(...pt(1.235,5.103,0),.32*a+.087*b,.079,.32*b+.087*a,0xb7b6ac,1)
 blob(...pt(1.235,5.059,0),.248*a+.051*b,.059,.248*b+.051*a,0xf7f1cf,1)
}

function piso(f,u){
 const [x,y,z]=f.pt(u,0,.15)
 return ground(x,z)-y
}

// Los huecos del antiguo granero están tapiados. Bajo la cal se distinguen
// juntas, fragmentos de ladrillo y manchas de mortero distintas en cada uno.
function cegados(){
 if(materials.zapTabique)return
 addTex('zapTabique',576,320,(g,w,h)=>{
  const R=prng(1571)
  grain(g,w,h,34,205)
  for(let i=0;i<20;i++)for(let j=-1;j<12;j++){
   const x=(j+i%2*.5)*48,y=i*16
   g.fillStyle=R()<.17?'#b16141':'#dca27c'
   g.globalAlpha=.18+R()*.73
   g.fillRect(x+1,y+1,46,14)
  }
  for(let k=0;k<7300;k++){
   const x=R()*w,y=R()*h,r=R()**3*16+1
   g.globalAlpha=.26+R()*.59
   g.fillStyle=R()<.7?'#e7e4dc':'#c6c0b5'
   g.fillRect(x,y,r*1.5,r)
  }
  g.globalAlpha=1
 })
}
function porton(f,u,w,h,c,postigo){
 const {pt,box,rod}=f
 const y=Math.max(piso(f,u-w/2),piso(f,u+w/2))+.024
 reveal(f,u,y,w,h,.132,.095,cal)
 const l=u-w/2+.028,r=u+w/2-.028
 face([pt(l,y,.062),pt(r,y,.062),pt(r,y+h-.05,.062),pt(l,y+h-.05,.062)],
  c,'sheetMetal',[0,0,w/1.26,0,w/1.26,1,0,1])
 const marco=tint(c,.6)
 for(const x of [l,r])box(x,y+h/2,.081,.043,h,.072,marco)
 box(u,y+.029,.076,w,.061,.045,marco)
 box(u,y+h-.025,.106,w+.106,.067,.154,marco)
 const x=postigo?u-.51:u
 if(postigo){
  box(u,y+h/2,.084,.043,h,.039,marco)
  box(x,y+2.037,.09,.897,.037,.036,c)
  for(const s of [-1,1])box(x+s*.433,y+1.02,.089,.033,2.037,.038,c)
 }
 box(u,y-.072,.116,w+.181,.192,.296,0xbfb8ab)
 lod(1)
 const m=postigo?u-.16:x
 box(m,y+1.018,.107,.081,.145,.05,marco)
 rod(m,y+1.049,.126,m+.12,y+1.049,.139,.017,0xccc6a9)
 for(const v of [.214,h-.272])for(const x of [l,r])rod(x,y+v,.123,x,y+v+.123,.123,.02,marco)
 lod(0)
}

function reja(f,u,y,w,h,adorno=false){
 const {plane,box,rod}=f
 reveal(f,u,y,w,h,.09)
 plane(u,y+h/2,.047,w-.036,h-.048,adorno?0x887d6a:0x736454,'shutter',1.72)
 const n=Math.ceil(w/.125),m=adorno?2:Math.ceil(h/.2)
 for(let i=0;i<=n;i++)box(u+w*(i/n-.5),y+h/2,.122,.023,h,.032,hierro)
 for(let i=0;i<=m;i++)box(u,y+i*h/m,.134,w+.023,.023,.023,hierro)
 if(!adorno)return
 lod(1)
 for(const s of [-1,1]){
  const mid=y+h/2
  for(const v of [mid-.384,mid+.384])rod(u,v,.164,u+s*.173,mid,.164,.015,hierro,5)
  for(const v of [mid-.43,mid+.43]){
   let x=u,t=v
   for(let k=1;k<=10;k++){
    const a=k*.6,r=.086-k*.004
    const X=u+s*(.086-r*Math.cos(a)),T=v+r*Math.sin(a)
    rod(x,t,.166,X,T,.166,.013,hierro,4)
    x=X;t=T
   }
  }
 }
 lod(0)
}

// La entrada grande y el paño tapiado del 15 comparten alero.
function almacen(f,L,H){
 const {pt,box,plane,rod}=f
 const corte=.32
 plane((L+corte)/2,H/2-.37,.003,L-corte,H+.715,0xe2cfbb,'plaster',2.8)
 const zocalo=(u,v,h,c)=>{
  const y=piso(f,u),Y=piso(f,v)
  face([pt(u,y-.29,.017),pt(v,Y-.29,.017),pt(v,Y+h,.017),pt(u,y+h,.017)],
   c,'old',[u/2,0,v/2,0,v/2,.26,u/2,.26])
 }
 zocalo(-L,corte,.386,0x86765c)
 zocalo(corte,L,.49,0xbbb2a1)
 porton(f,2.13,3.54,4.14,0xc39869,true)
 const puerta=-L+1.14
 aperture(f,puerta,piso(f,puerta)+.145,1.103,2.271,{door:true,trim:0xe1d1b3})
 plane(puerta,piso(f,puerta)+1.285,.063,1.064,2.221,0xcaad7a,'wood',1.83)
 cegados()
 for(const [k,u] of [puerta+.332,-6.315,-2.14].entries()){
  if(k)reja(f,u,piso(f,u)+.755,.939,1.513,true)
  const l=u-.535,r=u+.535,y=H-1.998
  plane(u,y+.75,.018,1.13,1.56,0xbab2a6)
  face([pt(l,y,.024),pt(r,y,.024),pt(r,y+1.5,.024),pt(l,y+1.5,.024)],
   0xfffcf8,'zapTabique',[k/3,0,(k+1)/3,0,(k+1)/3,1,k/3,1])
 }
 for(const u of [5.26,L-1.58]){
  reja(f,u,piso(f,u)+.94,.511,.932)
  reja(f,u,H-1.61,.547,.951)
 }
 aperture(f,8.107,piso(f,8.107)+.113,1.035,2.212,{door:true})
 drain(f,-L+.118,H)
 box(0,H-.145,.046,L*2+.168,.122,.234,0xe2d6c3)
 box(0,H-.254,.018,L*2+.091,.068,.134,cal)
 // Bajada al contador y dos acometidas sujetas con grapas.
 lod(1)
 const cable=0x363339
 for(let k=0;k<2;k++){
  let a=-L+.16,b=H-2.116+k*.059
  for(const [u,v] of [[-6,3.12],[-.76,3.25],[-.53,3.47],[-.44,4.18],[-.21,4.26],[4.32,4.26],[5.41,4.14],[L,4.16]]){
   const y=v+k*.056
   rod(a,b,.161,u,y,.161,.014,cable,5)
   a=u;b=y
  }
 }
 box(-.693,3.251,.125,.334,.493,.224,0x847e73)
 plane(-.693,3.281,.242,.252,.387,0xaca89f)
 rod(-.66,3.418,.149,-.66,H-.22,.149,.019,cable)
 rod(-.863,3.179,.092,-.924,2.96,.14,.014,cable)
 rod(-.924,2.96,.14,-.691,2.731,.14,.014,cable)
 rod(-.691,2.731,.14,-.658,3.105,.14,.014,cable)
 lod(0)
}
function entrada(i,j,f,L,H,a,b,tile){
 if(i===152&&j===10)return balconZapateros()
 if(i===152&&j===11){
  continuacion(f,L,H,a,b)
  for(const u of [-1.34,2.48,5.62]){
   const y=piso(f,u)
   aperture(f,u,H-2.237,1.014,1.403,{shutter:0xbaaa92})
   if(u===-1.34)aperture(f,u,y+.124,1.071,2.27,{door:true})
   else reja(f,u,y+.918,1.042,1.257,true)
  }
  drain(f,L-.241,H)
  return
 }
 const patio=i===157||i===156&&j===5
 lod(5)
 wallSkin(f,a,b,H,L,patio?0xf5ebd6:cal,i===156?'old':'calFina',true)
 lod(0)
 f.box(0,H-.055,.043,L*2+.035,.127,.237,0xf2e5cf)
 lod(1)
 tileLip(f,L*2,H,tile,false,prng(i*97+j))
 lod(0)
 if(patio)return
 if(i===156&&j===6)return almacen(f,L,H)
 if(i===151||i===152&&j===12){
  baseboard(f,L,a,b,.726,0xd3987c,'plaster')
  if(i===151){
   porton(f,.13,2.43,2.572,0x5b4741,false)
   for(const u of [-1.88,2.019]){
    const v=piso(f,u)+.316
    f.plane(u,v,.043,.311,.172,0x453935)
    for(let k=-2;k<=2;k++)f.plane(u,v+k*.027,.049,.289,.009,0x8c7666)
   }
  }else reja(f,-2.185,1.157,.55,.73)
  return
 }
 baseboard(f,L,a,b,.507,0xbcb2a2,'old')
 for(const u of j===7?[-2.08,1.95]:[0]){
  const y=piso(f,u)
  aperture(f,u,H-2.237,1.014,1.403,{shutter:0x998474})
  reja(f,u,y+.918,1.042,1.257,true)
 }
 if(j!==8)drain(f,L-.241,H)
}

// Mantener la secuencia de las casas y los acabados del resto del pueblo.
const draws={
 151:{11:[19,24]},152:{10:[0,8],11:[95,109],12:[0,0]},
 156:{5:[30,41],6:[85,114],7:[29,35],8:[14,12]},157:{3:[52,58],4:[28,26],5:[10,21]},
 170:{6:[33,27],7:[16,11],8:[14,11],9:[29,28],10:[14,13]},
 171:{1:[5,11],2:[10,12],3:[5,11],4:[7,13]},172:{3:[45,58],4:[15,20],5:[46,68]},
 174:{0:[28,28],1:[46,43],9:[45,58]},178:{2:[17,19],3:[29,37]},
 179:{0:[23,45],1:[11,32]},180:{0:[18,24],1:[27,34]},
 181:{0:[42,47]},224:{1:[10,14],2:[8,24]},392:{0:[17,27],1:[15,35]}
}
export function calleZapateros(i,j,f,L,H,a,b,tile){
 const n=draws[i]?.[j]
 if(!n)return false
 for(let k=0;k<n[0];k++)rand()
 skipFinish(n[1])
 if(!materials.calFina)addTex('calFina',256,256,(g,w,h)=>grain(g,w,h,26,249))
 if(i===224)rejaZapateros(j,f,L,H,a,b,tile)
 else if(i===157&&j===3)porcheZapateros(f,L,H,a,b,tile)
 else if(!zapaterosPortadas(i,j,f,L,H,a,b,tile)&&!zapaterosIglesia(i,j,f,L,H,a,b,tile))
  entrada(i,j,f,L,H,a,b,tile)
 return true
}
