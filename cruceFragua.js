// Esquina con Mayor, la bifurcación de Caracol y el bajo junto al solar.
import {ground,rand,prng} from './world.js'
import {addTex,blob,face,lod,tint} from './geometry.js'
import {wallSkin,skipFinish,baseboard,reveal,tileLip} from './exteriors.js'
import {aperture} from './correos.js'

const cal=0xfffdf5,teja=0xbf6647,cobre=0x594139
// Sorteos que consumía la fachada automática. Las paredes añadidas
// al bajo no afectan al resto de las casas del pueblo.
const frentes={
 281:[[6,11],[9,11],[13,17],[5,12]],
 282:[[27,63],[22,54],[14,39],[11,17],[10,23]],
 314:{8:[26,65],9:[8,12],10:[52,148]},
 324:{0:[27,38]},
 326:{0:[18,41],1:[12,38],7:[0,0],8:[0,0],9:[0,0]},
 327:[[15,39],[9,22],[13,38]],
 394:{2:[1,81],5:[68,98]},
 395:{4:[8,0]} // Medianera ciega detrás de la tapia del solar.
}

function rasante(f,u){
 const [x,y,z]=f.pt(u,0,.18)
 return ground(x,z)-y
}
function puerta(f,u,w,h,c,lamas=false,acera=.04){
 const y=rasante(f,u)+acera
 const {box,plane,rod}=f
 reveal(f,u,y,w,h,.148,.11,cal)
 plane(u,y+h/2,.046,w-.018,h-.014,c,lamas?'shutter':'sheetMetal',1.64)
 box(u,y-.137,.15,w+.18,.273,.33,0xcebb9e)
 if(lamas)return
 for(const x of [u-w/2,u+w/2,u])box(x,y+h/2,.088,.048,h,.066,tint(c,.6))
 box(u,y+.068,.076,w,.093,.052,tint(c,.69))
 const t=u+w*.2
 for(const x of [t-.421,t+.421])box(x,y+.98,.09,.024,1.96,.033,tint(c,.64))
 box(t,y+1.96,.09,.87,.026,.031,tint(c,.62))
 rod(t-.33,y+1.06,.098,t-.33,y+1.06,.184,.023,0xd7d1c5,6)
 box(t-.27,y+1.06,.166,.144,.023,.024,0xb4a68d)
}

function placa(f,x,H){
 addTex('azulejoFragua',256,132,(g,w,h)=>{
  g.fillStyle='#496683';g.fillRect(0,0,w,h)
  g.fillStyle=g.strokeStyle='#eee9d9';g.lineWidth=5;g.strokeRect(4,4,w-8,h-8)
  g.font='bold 34px Arial';g.textAlign='center'
  g.fillText('CALLE DE',w/2,53)
  g.fillText('LA FRAGUA',w/2,101)
 })
 addTex('fragua24',96,72,(g,w,h)=>{
  g.fillStyle='#f8f6ec';g.fillRect(0,0,w,h)
  g.fillStyle='#8c5a2c';g.font='bold 68px Georgia';g.fillText('24',6,59)
 })
 f.plane(x,H-.91,.045,.71,.37,0xffffff,'azulejoFragua')
 f.plane(x,H-1.228,.046,.243,.177,0xffffff,'fragua24')
}

function bajante(f,u,H,c){
 const y=rasante(f,u)
 f.rod(u,H-.054,.253,u,H-.307,.127,.053,c,7)
 f.rod(u,H-.307,.127,u,y,.127,.051,c,7)
 for(let t=y+.29;t<H-.25;t+=1.36)f.rod(u,t,.127,u,t+.049,.127,.063,tint(c,.7),7)
}

function curva(f,L,H){
 // La larga medianera de Caracol se divide en portadas bajas. El
 // extremo de chapa verde precede al frente alto revestido de piedra.
 const {box,rod,plane}=f
 const porton=L-2.14
 puerta(f,porton,3.54,Math.min(2.56,H-rasante(f,porton)-.16),0x31854d)
 bajante(f,L-.225,H,0x939187)
 for(const x of [L-6.02,L-9.15,-3.18,-8.71]){
  const y=rasante(f,x)
  aperture(f,x,y+1.07,1.01,1.05,{barred:true,shutter:0x705543})
 }
 for(const x of [-10.49,-.53,6.17]){
  bajante(f,x,H,cobre)
  box(x-.2,H-.024,.18,.091,.122,.35,cal)
 }
 plane(-4.74,rasante(f,-4.74)+1.08,.04,1.05,2.18,0x795948,'wood')
 box(-4.74,rasante(f,-4.74)+.05,.123,1.22,.135,.257,0xad8064)
 // Macetas de lavanda junto al portón.
 const r=prng(314)
 for(const x of [L-.26,L-.76,L-1.28]){
  const y=rasante(f,x)
  rod(x,y,.278,x,y+.31,.278,.132,0x9b543a,7,.208)
  for(let k=0;k<8;k++){
   const a=x+r()*.36-.18,h=y+.48+r()*.32
   rod(x,y+.3,.278,a,h,.2+r()*.2,.016,0x6a7647,4)
   blob(...f.pt(a,h,.308),.131,.189,.126,k%4?0x777e47:0x866088)
  }
 }
}

export function cruceFragua(i,j,f,L,H,a,b){
 const draw=frentes[i]?.[j]
 if(!draw)return false
 for(let k=0;k<draw[0];k++)rand()
 skipFinish(draw[1])
 const {box,plane,rod}=f
 let color=cal,skin='plaster'
 if(i===281||i===282){color=i===281?0xc1b39b:0xd9c5ac;skin='old'}
 if(i===394){color=0xc5b69d;skin='cinder'}
 lod(5)
 wallSkin(f,a,b,H,L,color,skin,true)
 lod(0)
 if(i===395)return true
 const chapa=i===282||i===394
 const c=chapa?0x974942:teja
 box(0,H-.046,.064,2*L+.041,.108,.274,c,true)
 if(!chapa&&i!==281){
  lod(1);tileLip(f,L*2,H,teja,false,prng(3*i+j));lod(0)
 }
 if(i===394){
  if(j===2){
   puerta(f,.4,6.24,4.32,0x627780)
   for(let n=0;n<17;n++){
    const u=.4+2.9*Math.sin(74*n)
    plane(u,1.36+1.2*Math.cos(n*21),.056,.059,.43,0x995937)
   }
   box(.4,4.56,.087,9.42,.09,.165,0x4c4947)
  }
 }else if(i===281){
  if(j===3)puerta(f,.24,.89,2.03,0xa9aea8)
 }else if(i===282){
  if(j===2){
   puerta(f,-L+1.68,3.19,2.32,0xb34938)
   for(const x of [-.24,3.15])aperture(f,x,rasante(f,x)+.84,.91,1.26,{barred:true,shutter:0x584b42})
   bajante(f,-.847,H,0xcacbc6);bajante(f,L-.12,H,0xdedfdc)
   rod(-L,H-.091,.242,L,H-.091,.242,.067,0xc0c1bc)
  }else if(j===3)puerta(f,.42,.946,2.07,0xb4b5ac)
 }else if(i===314){
  if(j===10)curva(f,L,H)
  if(j===8){
   puerta(f,-3.51,2.58,2.47,0x497e56)
   for(const x of [.41,3.83])aperture(f,x,.92,.962,1.17,{barred:true})
  }
 }else if(i===324){
  baseboard(f,L,a,b,.86,0xcba778,'rock')
  puerta(f,-.34,1.07,2.29,0x70422b,false,.15)
  for(const x of [-2.57,2.37])aperture(f,x,1.12,1.22,1.26,{barred:true})
  for(const x of [-2.57,-.34,2.37])aperture(f,x,3.42,1.13,2.1,{balcony:true})
  bajante(f,L-.15,H,cobre)
 }else if(i===326){
  if(j===7||j===0){
   baseboard(f,L,a,b,.879,0xc98659,'rock')
   if(j===7){
    aperture(f,.01,1.08,1.41,1.48,{barred:true,shutter:0x594c43})
    bajante(f,-L+.174,H,0x9f8465)
   }else{
    puerta(f,-.97,1.037,2.38,cobre,false,.147)
    for(const x of [-2.82,1.97])aperture(f,x,1.08,1.32,1.42,{barred:true})
   }
  }else if(j===8){
   baseboard(f,L,a,b,.73,0xcb8d5d,'rock')
   puerta(f,.95,3.55,2.57,0x744d38,true,.064)
   for(const h of [H-.43,H-.38])rod(-L,h,.113,L,h-.085,.113,.018,0x383435,5)
  }
 }else if(i===327){
  if(j===1){
   baseboard(f,L,a,b,.59,0xd29163,'rock')
   puerta(f,-.32,3.01,2.422,0x644938,false,.068)
   placa(f,L-.59,H)
  }
  if(j===2)aperture(f,-1.51,.91,1,.98,{barred:true})
 }
 lod(0)
 return true
}
