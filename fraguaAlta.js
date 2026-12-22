// Desde la casa del solar hasta la embocadura de Cubillico.
import {ground,prng,rand,solid} from './world.js'
import {addTex,blob,face,lod,tint} from './geometry.js'
import {wallSkin,baseboard,reveal,skipFinish,tileLip} from './exteriors.js'
import {aperture,grille,light} from './correos.js'
import {bancosFragua,frentesBanco} from './shared/fraguaAlta.js'

const blanco=0xfaf8f1,hierro=0x2d2929,teja=0xbb704c
// Índice de pared, consumos originales de rand y de acabados, revoco,
// revestimiento, color del zócalo. Conservar los sorteos de las calles siguientes.
const fachadas={
 302:[12,19,20,blanco,'plaster'],
 303:[1,9,19,blanco,'plaster'],
 304:[2,7,17,blanco,'plaster'],
 305:[1,11,21,0xe6daca,'old'],
 306:[4,14,24,blanco,'plaster'],
 307:[3,28,39,0xcaa783,'rock'],
 308:[6,28,64,blanco,'old',0xcfa77a],
 309:[4,25,34,0x928e80,'rock'],
 310:[8,31,40,0xfff1de,'plaster',0xe2c69c],
 313:[7,45,29,0xeac09c,'rock'],
 328:[3,20,41,blanco,'plaster',0xdab993],
 329:[9,8,22,0xefaf87,'plaster',0xcb9769],
 330:[10,38,44,blanco,'plaster',0xb9906d],
 331:[11,42,45,0xd4a379,'lightBrick'],
 332:[10,19,45,blanco,'plaster',0xada191],
 334:[12,39,43,0xf4e1cc,'plaster',0x948578],
 335:[10,18,47,0xfdfbf5,'plaster',0xccab86],
 336:[3,10,24,blanco,'plaster']
}

function nivel(f,x,d=.22){
 const [a,y,b]=f.pt(x,0,d)
 return ground(a,b)-y
}

function alero(f,L,H,i,j,color){
 const {box,rod}=f
 const cobre=i===329||i===313||i===331
 const metal=cobre?0x694334:0xb8b6af
 box(0,H-.09,.082,2*L,.162,.254,0xe5d6be,true)
 box(0,H-.027,.149,2*L,.052,.273,tint(color,.66),true)
 lod(1)
 const seed=prng(i*97+j)
 tileLip(f,L*2,H,color,false,seed)
 rod(-L,H-.102,.309,L,H-.102,.309,.073,metal,8)
 const x=(i===329||i===313?-1:1)*(L-.138),y=nivel(f,x)
 rod(x,H-.1,.309,x,H-.346,.098,.052,metal,7)
 rod(x,H-.347,.098,x,y+.04,.098,.052,metal,7)
 for(let v=y+.42;v<H-.41;v+=1.55)rod(x,v,.098,x,v+.045,.098,.063,tint(metal,.7),7)
 if(i===330||i===331||i===309){
  for(let u=-L+.26;u<L;u+=.56)box(u,H-.22,.148,.11,.11,.34,0x664737)
 }
 // Cotas compartidas en los encuentros de fachada. El cable baja con
 // la calle y entra en las cajas, por encima de los dinteles.
 const bornes={
  306:[47.75,47.41],307:[48.44,47.75],308:[48.95,48.44],309:[49.09,48.95],
  313:j===7?[49.79,49.57]:[49.57,49.25],
  330:[49.12,49.56],331:[48.98,49.12],332:[48.46,48.98],
  334:j===11?[47.75,48.007]:[48.007,48.46],335:[47.12,47.75]
 }[i]
 if(bornes){
  const [a,b]=bornes.map(v=>v-f.pt(0,0,0)[1]),m=(a+b)/2-.054
  for(const d of [0,.053]){
   rod(-L,a+d,.072,0,m+d,.086,.013,hierro,4)
   rod(0,m+d,.086,L,b+d,.072,.013,hierro,4)
  }
  for(const s of [-1,1])box(s*(L-.027),(s===1?b:a)+.019,.063,.078,.147,.153,0x645e57)
  if(i===330||i===308||i===334&&j===12)box(-L+.35,a+.023,.098,.238,.322,.189,0xe1d7c6)
 }
 lod(0)
}

// Dos variantes de forja en las fachadas contiguas. Los barrotes de la
// casa salmón se abomban sobre la repisa, los de enfrente llevan latón.
function reja(f,x,y,w,h,tipo){
 const {box,plane,rod}=f,verde=tipo==='verde',c=verde?0x436358:hierro
 const n=Math.ceil(w/.126),curva=tipo==='curva'
 for(const v of [0,h])box(x,y+v,.169,w+.057,.035,.04,c)
 lod(1)
 for(let i=0;i<=n;i++){
  const a=x+w*(i/n-.5)
  if(curva){
   box(a,y+(h+.51)*.5,.165,.022,h-.51,.026,c)
   for(let j=0;j<6;j++){
    const p=t=>[a,y+.51*t,.165+.19*Math.sin(Math.PI*t)]
    rod(...p(j/6),...p((j+1)/6),.013,c,4)
   }
  }else box(a,y+h/2,.165,.023,h,.023,c)
  for(const v of [.25,.76])plane(a,y+h*v,.187,.047,.096,verde?0xe8c08a:c)
 }
 for(const v of [.153,h-.154])box(x,y+v,curva&&v<.3?.322:.165,w,.024,.024,c)
 for(const s of [-1,1]){
  let prev
  for(let k=0;k<=13;k++){
   const angle=k*.393,r=.128-k*.007
   const p=[x+s*(.113+r*Math.sin(angle)),y+h-.035+r*Math.cos(angle),.19]
   if(prev)rod(...prev,...p,.012,c,4)
   prev=p
  }
  rod(x+s*w/2,y+h-.014,.176,x+s*.11,y+h+.091,.181,.013,c,4)
  rod(x,y+h*.35,.188,x+s*.112,y+h*.51,.188,.012,c,4)
  rod(x+s*.112,y+h*.51,.188,x,y+h*.67,.188,.012,c,4)
 }
 lod(0)
}

function banco(f,u){
 const {box,rod}=f,y=nivel(f,u,.43),c=0x86593c
 for(const s of [-.694,.694]){
  const a=u+s,v=nivel(f,a,.43)
  rod(a,v-.05,.622,a,y+.646,.622,.025,hierro,6)
  rod(a,v-.05,.254,a,y+.938,.135,.027,hierro,6)
  box(a,y+.41,.417,.047,.059,.543,hierro)
  rod(a,y+.646,.622,a,y+.646,.166,.024,hierro,6)
 }
 for(const k of [-1,0,1]){
  box(u,y+.45,.428+k*.144,1.87,.046,.128,tint(c,1+.11*k))
  box(u,y+.74+k*.134,.191-k*.022,1.87,.12,.038,tint(c,1-.09*k))
 }
}

function chapa(f,x,w,h,c){
 const {plane,box}=f,y=nivel(f,x)-.018
 reveal(f,x,y,w,h,.115,.1,0xafa08d)
 plane(x,y+h/2,.057,w-.05,h-.035,c,'sheetMetal',1.25)
 box(x,y+h/2,.08,.037,h,.043,tint(c,.6))
 box(x+.094,y+.966,.115,.146,.029,.056,0xc0b495)
 box(x,y-.1,.15,w+.057,.271,.319,0xad9b83)
}

// Las dos cocheras de chapa blanca comparten remate de cinc. Al subir
// hacia Mayor sigue una cancela verde más baja bajo una visera de chapa.
function cocheras(i,f,L,H){
 const verde=i===305,h=verde?2.08:2.44
 const w=2*L-(verde?.61:.481),y=nivel(f,0)
 const fascia=verde?H-.136:47.02-f.pt(0,0,0)[1]
 const metal=verde?0x87887b:0xafb6ba
 chapa(f,0,w,h,verde?0x63805a:0xf9faf6)
 f.box(0,fascia,.138,L*2+.05,.192,.355,metal)
 f.box(0,fascia+.103,.146,L*2+.058,.035,.382,0xe3e1d8)
 for(const s of [-1,1]){
  f.box(s*(w/2+.088),y+h/2,.095,.16,h+.13,.199,0xe4ddcd)
  f.box(s*w*.248,y+h/2,.078,.024,h,.026,metal)
 }
 if(i===303){
  const u=w*.243
  for(const s of [-1,1])f.box(u+.404*s,y+1,.091,.022,2,.021,metal)
  f.box(u,y+2,.091,.83,.022,.021,metal)
  f.box(u-.32,y+.929,.117,.086,.128,.045,0x927756)
 }
}

export function tapiaFragua(f,len,base){
 const L=len/2,x=.73,y=base(x)
 const foot=(u,h)=>f.pt(u,base(u)+h,.113)
 face([foot(-L,-.096),foot(L,-.096),foot(L,.39),foot(-L,.39)],0xd3b986,'plaster',[0,0,2,0,2,.2,0,.2])
 f.box(x,y+1.108,.118,.975,2.025,.024,0xc5c2b9)
 f.plane(x,y+1.089,.135,.845,1.971,0x707779,'plaster',1.8)
 f.box(x,y+.004,.16,.982,.264,.158,0xb7aa96)
 f.box(x+.32,y+1,.169,.065,.09,.04,0x585450)
}

function casaSolar(f,L,H){
 // Chimenea de obra junto al hastial y sombrerete hueco de ladrillo.
 const {box,plane}=f,u=L-.629,d=-1.071
 box(u,H+.61,d,.679,1.67,.653,0xc2af95)
 box(u,H+1.452,d,.712,.078,.69,0xb39372)
 for(const a of [-.26,.26])for(const b of [-.251,.251])box(u+a,H+1.64,d+b,.121,.346,.12,0xb7633d)
 box(u,H+1.834,d,.86,.091,.801,teja)
 for(const x of [-2.594,2.489]){
  const y=.941
  aperture(f,x,y,1.23,1.295,{shutter:0x9e8d77})
  grille(f,x,y-.03,1.31,1.375,.176)
 }
 const y=nivel(f,.103)+.191
 reveal(f,.103,y,1.038,2.14,.096)
 plane(.103,y+1.07,.062,1.01,2.13,0xe0bdaa,'sheetMetal',1.97)
 box(.103,y-.118,.211,1.193,.226,.444,0xb49980)
 box(-.812,y+1.325,.073,.249,.438,.133,0xece1cb)
 box(-.812,y+1.386,.145,.116,.088,.017,0x806e5a)
}

function ladrillo(f,H){
 const {plane,box}=f,madera=0x674332
 chapa(f,-2.636,2.861,2.478,0x605e5a)
 const y=nivel(f,.19)+.17
 aperture(f,.19,y,1.121,2.172,{door:true})
 aperture(f,2.735,y+.618,1.224,1.431,{shutter:0x835338})
 for(const [x,w] of [[-2.636,2.89],[.19,1.135],[2.735,1.24]]){
  box(x,y+2.322,.086,w+.304,.201,.184,madera)
  plane(x,y+2.322,.184,w+.304,.201,madera,'wood',1.73)
 }
 box(0,H-2.877,.084,9.43,.107,.166,0xe4c3a9)
 // Logia de la planta alta, con persianas al fondo y barandilla a ras.
 for(const [x,w] of [[-3.186,1.198],[-1.064,1.119],[2.065,3.813]]){
  const v=H-2.601
  reveal(f,x,v,w,2.193,.19,.1,0xb58a60)
  plane(x,v+.966,.047,w-.185,1.935,0x664635,'shutter',1.27)
  if(x>0)grille(f,x,v,w,.994,.188)
 }
}

function macetas(f,x){
 const r=prng(313)
 for(let k=0;k<6;k++){
  const a=x+k*.353,y=nivel(f,a,.278)
  f.rod(a,y-.036,.275,a,y+.229,.275,.117,k%2?teja:0xc2a07b,7,.16)
  for(let i=0;i<5;i++){
   const u=a+r()*.265-.136,h=y+.39+r()*.348,d=.19+r()*.184
   blob(...f.pt(u,h-.127,d),.127,.231,.124,tint(0x67734b,.61+.59*r()),0,.16,r)
   blob(...f.pt(u,h+.063,d),.045,.111,.046,0x8c719c)
  }
 }
}

function casa32(f,H){
 addTex('azulejo32',112,82,(g,w,h)=>{
  g.fillStyle='#fffbec';g.fillRect(0,0,w,h)
  g.fillStyle=g.strokeStyle='#2b3553';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8)
  g.font='bold 64px Georgia';g.textAlign='center';g.fillText('32',56,62)
 })
 const x=-1.141,y=nivel(f,x)+.17
 aperture(f,x,y,1.164,2.23,{door:true})
 f.plane(x,y+1.13,.089,1.13,2.177,0xba915b,'sheetMetal',1.524)
 f.box(x,y+2.32,.11,1.533,.176,.242,0x8e573b)
 f.plane(x,y+2.569,.059,.24,.18,blanco,'azulejo32')
 for(const u of [-3.02,1.959]){
  aperture(f,u,.689,1.146,1.301,{shutter:0x895637})
  reja(f,u,.643,1.25,1.433,'verde')
  aperture(f,u,H-1.31,1.116,.848,{barred:true,shutter:0x90725e})
 }
}

function frente(i,j,f,L,H){
 const {box,plane}=f
 const puerta=(x,w=1.034)=>{
  const y=nivel(f,x)+.145
  aperture(f,x,y,w,2.139,{door:true})
  box(x,y-.181,.164,w+.247,.096,.366,0x966347)
  const c={308:0x795742,309:0x53392a,329:0x56352a,330:0xf4eee2,
   332:0x67503f,334:0x95836d,335:0x65696c}[i]
  plane(x,y+1.069,.068,w-.034,2.095,c,'wood',1.66)
  if(i===330||i===334){
   box(x,y+1.082,.071,w-.039,2.128,.041,c)
   plane(x,y+1.531,.094,w-.229,.991,0xe7deda,'glass')
   grille(f,x,y+1.025,w-.222,.999,.105)
  }else if(i!==329){
   lod(1)
   for(const v of [.53,1.58])for(const u of [-.209,.209]){
    plane(x+u,y+v,.073,w*.364,.893,tint(c,.59))
    plane(x+u,y+v,.077,w*.312,.814,tint(c,1.19),'wood')
   }
   lod(0)
  }
 }
 const ventana=(x,w=1.167,c=0x9b8067)=>{
  const y=nivel(f,x)+.797
  aperture(f,x,y,w,1.306,{barred:true,shutter:c})
  if(i===309||i===307||i===334||i===308&&x>0||i===332&&x<0){
   const h=i===309?1.163:x>0?.505:.739
   plane(x,y+h/2+.033,.068,w-.099,h,0xc0bcc3,'glass')
   box(x,y+h/2+.033,.078,.039,h,.045,0x694b37)
   box(x,y+h+.036,.076,w-.044,.04,.05,c)
  }
 }
 switch(i){
 case 328:
  casaSolar(f,L,H)
  break
 case 329:
  puerta(1.165)
  aperture(f,-1.02,.823,1.104,1.495,{shutter:0x70412d})
  reja(f,-1.02,.78,1.21,1.578,'curva')
  break
 case 330:
  puerta(.083)
  box(.946,1.517,.095,.349,.415,.189,0xe5ddd4)
  for(const u of [-2.552,2.414]){
   aperture(f,u,.964,1.32,1.435,{shutter:0x785643})
   reja(f,u,.923,1.408,1.533,'recta')
   aperture(f,u,H-2.609,1.16,2.135,{shutter:0xa8b5b3})
   grille(f,u,H-2.617,1.28,.815,.229)
  }
  break
 case 331:
  ladrillo(f,H)
  break
 case 332:
  ventana(-3);puerta(-.89);ventana(1.02);ventana(3.43,.934)
  break
 case 334:
  if(j===11){
   ventana(0,1.218)
   aperture(f,0,H-1.955,1.113,1.354,{shutter:0xb39577})
  }
  else{
   ventana(-2.844);ventana(2.712);puerta(.08)
   for(const u of [-2.844,.08,2.712])aperture(f,u,H-1.955,1.113,1.354,{shutter:0xb39577})
  }
  break
 case 335:
  ventana(-2.885,1.64,0x82664d);puerta(.307);ventana(3.022,1.459,0x94613a)
  break
 case 336:
  box(0,.098,.021,L*2,.569,.051,0xd3b986)
  break
 case 313:
  if(j===8){
   chapa(f,0,L*2-.501,2.52,0x656369)
   aperture(f,0,H-4.472,1.169,1.326,{barred:true,shutter:0x553826})
  }else{
   // Portón verde en el retranqueo blanco. La piedra continúa a la derecha.
   const x=-1.194
   plane(x,1.434,.037,3.673,3.434,blanco,'plaster',3.76)
   box(x,3.12,.238,3.796,.118,.537,0xf5ebd8)
   chapa(f,x,2.997,2.654,0x389540)
   aperture(f,1.91,1.465,.908,.795,{barred:true,shutter:0x502f24})
   box(1.91,2.37,.327,1.339,.101,.61,teja)
   macetas(f,1.023)
   for(const u of [-1.76,1.76])aperture(f,u,3.469,1.04,1.242,{barred:true,shutter:0x745341})
  }
  for(const u of j===7?[-1.76,1.76]:[0])aperture(f,u,H-1.374,.87,.506,{barred:true,shutter:0x534138})
  break
 case 310:
  casa32(f,H)
  break
 case 309:
  ventana(-2.276,1.247,0x513b30);puerta(.104,.986);ventana(2.229,.932,0x52382d)
  for(const u of [-2.267,.104,2.261])aperture(f,u,H-2.042,1.081,1.429,{trim:0xc9baa1,shutter:0x654937})
  light(f,3.224,3.346)
  break
 case 308:{
  chapa(f,-4.821,3.103,2.752,0x6a6f6b)
  ventana(-2.043);ventana(.058);ventana(4.971,1.473)
  const x=2.203,y=nivel(f,x),azul=0x94b9d1
  plane(x,y+1.242,.039,2.063,2.59,0xe0b28a,'rock',2.4)
  box(x,y+1.266,.057,1.49,2.55,.03,azul)
  plane(x,y+1.127,.084,1.162,2.164,0x845d49,'wood')
  grille(f,x,y+2.199,1.178,.248,.096)
  box(x,y+.052,.146,1.49,.161,.303,0x944c35)
  box(x,y+2.708,.331,2.28,.071,.726,azul)
  for(const s of [-1,0,1]){
   for(let j=0;j<4;j++)f.rod(x+s*.747+j*.173-.26,y+2.797,.71,x+s*.747+j*.173-.26,y+3.01,0,.086,teja,7)
   f.rod(x+s*.936,y+2.333,.061,x+s*.936,y+2.697,.546,.046,azul,4)
  }
  break
 }
 case 307:
  chapa(f,1.812,3.014,2.586,0x734932)
  for(const u of [-2.174,1.809])aperture(f,u,3.914,1.149,1.524,{barred:true,shutter:0x685040})
  break
 case 306:
  chapa(f,0,2.346,2.416,0x999e9d)
  plane(0,2.238,.099,2.254,.286,0x635646,'glass')
  box(0,2.238,.108,.045,.322,.036,0x9e9786)
  aperture(f,0,4.126,1.133,1.504,{shutter:0xb3a38e})
  break
 case 303:
 case 304:
 case 305:
  cocheras(i,f,L,H)
  break
 case 302:
  chapa(f,0,3.562,2.674,0xedeee9)
  box(0,2.948,.166,2*L,.211,.366,0xabb1b3)
  break
 }
}

export function fraguaAlta(i,j,f,L,H,a,b,tile){
 const datos=i===328&&j===4?[4,16,39,blanco,'plaster']
  :i===313&&j===8?[8,21,13,0xeac09c,'rock']
  :i===334&&j===11?[11,15,16,0xf4e1cc,'plaster',0x948578]:fachadas[i]
 if(!datos||j!==datos[0])return false
 const [,sorteos,acabados,color,material,zocalo]=datos
 for(let n=0;n<sorteos;n++)rand()
 skipFinish(acabados)
 lod(5)
 wallSkin(f,a,b,H,L,color,material,true)
 lod(0)
 if(i===328&&j===4)return true
 if(zocalo)baseboard(f,L,a,b,i===310?.528:.709,zocalo,'rock')
 if(i<303||i>305)alero(f,L,H,i,j,i===328||i===329?teja:tile)
 frente(i,j,f,L,H)
 const k=frentesBanco.findIndex(([c,e])=>c===i&&e===j)
 if(k>=0){
  banco(f,frentesBanco[k][2])
  for(const [x,z,r] of bancosFragua.slice(k*3,k*3+3))solid(x,z,r)
 }
 lod(0)
 return true
}
