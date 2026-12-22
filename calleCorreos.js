import {face,frame,chunk,lod,tint,addTex,materials,blob,tube} from './geometry.js'
import {ground,meshHeight,prng,rand} from './world.js'
import {baseboard,reveal,skipFinish,tileLip} from './exteriors.js'
import {aperture,drain,grille,light} from './correos.js'
import {moderna} from './correosModerna.js'
import {correosFronts,streetEdges,ridges,chimney} from './shared/tejadosCorreos.js'

// Sorteos de la fachada automática y de sus remates. Mantener el resto
// del pueblo estable al sustituir solo las paredes que dan a Correos.
const draws={
 211:{12:[74,91],13:[45,53]},199:{0:[26,29],1:[0,8],2:[14,16]},
 197:{0:[38,47],1:[0,7]},193:{0:[25,36]},192:{0:[19,19]},190:{2:[4,33]},
 208:{1:[65,72],2:[15,14]},206:{1:[11,24],2:[30,59],3:[9,11],4:[25,67],5:[0,0]},
 188:{11:[17,31],12:[23,44]},185:{0:[28,28]},186:{3:[24,38]},
 167:{1:[29,27]},168:{0:[61,83]},169:{0:[28,41]},170:{0:[24,42]},
 173:{3:[10,20]},172:{0:[28,30]},375:{0:[18,53],1:[8,16]},182:{0:[33,81],5:[17,49]},
 32:{0:[66,100],8:[30,37]}
}
const blanco=0xfaf8f1,gris=0xc6c1ba,hierro=0x292622,madera=0x73432a
function suelo(f,u,d=.2){
 const [x,y,z]=f.pt(u,0,d)
 return ground(x,z)-y+.118
}
function numero({plane},n,u,y){
 const key='ceramica'+n
 if(!materials[key])addTex(key,128,92,g=>{
  g.fillStyle='#fffbec';g.fillRect(0,0,128,92)
  g.strokeStyle=g.fillStyle='#1f3760';g.lineWidth=5;g.strokeRect(4,4,120,84)
  g.textAlign='center';g.font='italic bold 78px Georgia, serif';g.fillText(String(n),64,72)
 })
 plane(u,y,.128,.225,.161,0xffffff,key)
}
function tendido({rod,box},L,h){
 lod(1)
 for(let j=0;j<2;j++){
  const y=k=>h+j*.064-(.108+j*.045)*Math.abs(Math.sin(k*Math.PI/6))
  for(let k=0;k<12;k++)rod(-L+L*k/6,y(k),.178,-L+L*(k+1)/6,y(k+1),.178,.014,hierro,4)
 }
 box(L-.36,h+.096,.139,.239,.36,.15,0xcac1ab,true)
 rod(L-.36,h+.21,.172,L-.36,h+.79,.153,.018,hierro,5)
 lod(0)
}
function porton(f,x,y,w,h,c){
 reveal(f,x,y,w,h,.101,.1,blanco)
 f.plane(x,y+h/2,.055,w-.039,h-.03,c,'sheetMetal',1.64)
 f.box(x,y+h/2,.071,.032,h,.028,tint(c,.6))
 f.box(x+.172,y+.938,.116,.147,.04,.083,0x927c55)
}
function rombos(f,x,y,w,h,n,m,color,d){
 lod(1)
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const u=x+w*(i/n-.5),v=y+j*h/m
  for(const s of [-1,1])f.rod(u,v+(s<0?h/m:0),d,u+w/n,v+(s>0?h/m:0),d,.012,color,4)
 }
 lod(0)
}

// Portal del 23. La solería se adapta al desnivel entre la puerta y la verja.
function patio23(f,H){
 const {box,pt,rod}=f
 // El lado del buzón tiene menos fondo que el del portón.
 const pavimento=(u,d)=>{
  const [x,,z]=pt(u,0,d*(1.46+.061*u)/1.55)
  return [x,meshHeight(x,z)+.166,z]
 }
 for(let i=0;i<20;i++)for(let j=0;j<5;j++){
  const a=-3.03+i*.303,b=a+.303,d=j*.31
  const p=[pavimento(a,d),pavimento(b,d),pavimento(b,d+.31),pavimento(a,d+.31)]
  face(p,0xb77253,'plaster',[0,0,1,0,1,1,0,1])
  face([p[0],p[1],pavimento(b,d+.012),pavimento(a,d+.012)].map(([x,y,z])=>[x,y+.002,z]),0x91553e)
  face([p[0],p[3],pavimento(a+.011,d+.31),pavimento(a+.011,d)].map(([x,y,z])=>[x,y+.002,z]),0x91553e)
 }
 const x=1.09,y=suelo(f,x)+.102
 aperture(f,x,y,1.068,2.185,{door:true,trim:gris})
 rombos(f,x,y,1.045,2.18,4,5,blanco,.139)
 for(const s of [-1,1])box(x+s*.531,y+1.09,.139,.044,2.18,.042,blanco)
 numero(f,23,x,y+2.55)
 const v=suelo(f,-1.23)+.982
 aperture(f,-1.23,v,1.125,1.212,{trim:gris,barred:true,shutter:0xe9e5d9})
 rombos(f,-1.23,v+.52,1.11,.185,7,1,hierro,.184)
 box(-2.8,1.296,1.284,.36,.46,.178,hierro)
 box(-2.8,1.409,1.38,.246,.042,.016,0xa48a58)
 box(-2.8,.767,1.112,.39,1.54,.19,blanco)
 for(const u of [-1.25,1.1])aperture(f,u,H-2.311,1.14,1.883,{trim:gris,shutter:0xbbafa0})
 box(0,H-2.386,.341,6.065,.134,.714,blanco)
 grille(f,0,H-2.32,6,.953,.675)
 for(const u of [-3,3])rod(u,H-1.397,.675,u,H-1.397,0,.022,hierro)
}

function casaOcre(f,L,H){
 // Rejas altas en arco rebajado y huecos estrechos de la cámara superior.
 for(const x of [-2.782,.624]){
  const y=suelo(f,x)+.702,w=1.344,h=1.578
  reveal(f,x,y,w,h,.107,.079,0xba9d76)
  f.plane(x,y+.775,.052,w-.03,1.548,0xb49778,'shutter',1.9)
  const v=i=>y+h-.14+.163*Math.sin(i*Math.PI/10)
  lod(1)
  for(let i=0;i<=10;i++){
   const u=x+w*(i/10-.5)
   f.rod(u,y,.157,u,v(i),.157,.016,hierro,5)
   if(i<10)f.rod(u,v(i),.157,u+w/10,v(i+1),.157,.019,hierro,5)
  }
  for(const t of [.073,.657,.845,1.366])f.box(x,y+t,.163,w+.035,.027,.028,hierro)
  lod(0)
  rombos(f,x,y+.647,w,.205,7,1,hierro,.176)
  aperture(f,x,H-1.62,.65,1.097,{shutter:0x49302a})
  for(const dx of [-.31,-.11,.11,.31])f.box(x+dx,H-1.084,.093,.052,1.204,.078,0x512d23)
 }
 const y=suelo(f,3.54)
 porton(f,3.54,y,1.04,2.12,0x35604b)
 numero(f,21,3.54,y+2.35)
 tendido(f,L,2.946);light(f,2.65,H-.754)
 drain(f,L-.14,H)
 for(const v of [1.73,2.37])f.box(4.449,v,.098,.332,.45,.185,0xbcb4a2)
}

function casasAltas(i,j,f,L,H){
 const base=(h,c,m='plaster')=>baseboard(f,L,suelo(f,-L),suelo(f,L),h,c,m)
 const puerta=(u,trim)=>aperture(f,u,suelo(f,u),1.103,2.09,{door:true,trim})
 if(i===199||i===197&&j===1){
  base(.918,gris)
  if(i===197)f.plane(0,(H+.91)/2,.01,2*L,H-.91,blanco,'plaster',2)
  else if(j===0)patio23(f,H)
  else if(j===2){
   aperture(f,0,suelo(f,0)+.71,1.156,1.45,{trim:gris,barred:true})
   aperture(f,0,H-2.294,1.23,1.912,{balcony:true,shutter:0xc2b7a3})
   drain(f,L-.148,H)
  }
 }else if(i===211){
  if(j===12){base(.591,0xb1aaa3,'old');return}
  base(.83,gris)
  aperture(f,-L+1.061,.638,1.035,1.374,{barred:true,trim:gris,shutter:0xc2b9ae})
  aperture(f,-L+1.061,H-1.736,1.017,1.322,{barred:true,trim:gris,shutter:0x49a08d})
  puerta(.62,gris);numero(f,18,.62,suelo(f,.62)+2.404)
  aperture(f,.62,H-1.334,.923,.681,{barred:true,trim:gris})
  porton(f,L-1.827,suelo(f,L-1.827),2.347,2.27,0x796149)
 }else if(i===197){
  base(.81,0xa28b72,'old');casaOcre(f,L,H)
 }else if(i===193||i===192){
  base(.58,0xdfd7ca)
  for(const u of i===193?[-2.65,-.07,2.55]:[-.94]){
   aperture(f,u,suelo(f,u)+.681,1.071,1.516,{barred:true,shutter:0xd9d3ba})
   aperture(f,u,H-1.655,.91,1.12,{shutter:0xab967c,trim:0xf3ead9})
  }
  if(i===192)puerta(.891)
  drain(f,L-.088,H)
 }else if(i===190){
  base(.521,0xd7cbb7,'rock')
  puerta(-2.51);aperture(f,.237,.852,1.267,1.374,{barred:true});puerta(2.446)
 }else if(i===208){
  base(.706,0xd8b38f,'rock')
  if(j===2){puerta(.5);return}
  for(const u of [-6.581,-3.532,-.141,3.145,6.43]){
   if(u===-.141||u===6.43)puerta(u)
   else aperture(f,u,suelo(f,u)+.759,1.037,1.23,{barred:true,shutter:0xb8cdbc})
   const y=H-1.93
   aperture(f,u,y,.963,1.557,{shutter:0x815e44})
   grille(f,u,y,1.124,.467,.199)
  }
  tendido(f,L,2.476);drain(f,1.583,H);light(f,-L+1,H-.49)
 }
}

const tejas=[0xc98155,0xad6e4d,0xc65839]
export function tejasCorreos(tiles){
 const R=prng(206)
 for(const [k,tri] of tiles.entries()){
  const i=Math.floor(k/4),edge=k%4<2?correosFronts[i]:streetEdges[3]
  face(tri,tejas[i],'tile',tri.flatMap(([x,,z])=>[edge.along(x,z)*.48,-edge.gap(x,z)*.44]))
 }
 lod(1)
 function cobijas(a,b,color){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.36)
  const point=t=>a.map((v,k)=>v+(b[k]-v)*t)
  for(let j=0;j<n;j++)
   tube(point(j/n),point((j+1.06)/n),.094,.079,tint(color,.8+.38*R()),9)
 }
 for(const [i,[a,b]] of ridges.entries()){
  cobijas(a,b,tejas[i])
  // Remate de los dos faldones sobre el escalón entre casas y el hastial.
  cobijas(tiles[4*i][1],b,tejas[i])
  cobijas(tiles[4*i+2][2],b,tejas[i])
 }
 const f=frame(chimney.x,chimney.top,chimney.z)
 f.box(0,.058,0,.49,.12,.49,0x423738)
 for(const s of [-1,1])for(const d of [-1,1])f.box(s*.212,.06,d*.212,.089,.129,.089,blanco)
 f.box(0,.15,0,.62,.064,.62,0xbb7752)
 lod(5)
}

function tramoCentral(i,j,f,L,H){
 const sueloEn=u=>suelo(f,u)
 const base=(h,c,m='plaster')=>baseboard(f,L,sueloEn(-L),sueloEn(L),h,c,m)
 const puerta=u=>aperture(f,u,sueloEn(u),1.106,2.117,{door:true})
 if(i===206){
  if(j===1){
   base(.37,0xc3ac91,'rock')
   aperture(f,.355,sueloEn(.355)+1.07,.842,.74,{barred:true,shutter:0x708779})
  }else if(j===2){
   porton(f,.25,sueloEn(.25),1.31,1.94,0x75614e)
   grille(f,.25,sueloEn(.25)+1.34,.99,.43,.134)
  }else{
   base(.68,0xbfbdb6)
   const windows=j===3?[.12]:j===4?[-4.95,-1.23,.62]:[-1.28]
   for(const u of windows)aperture(f,u,sueloEn(u)+.83,j===3?.61:.82,1.08,{barred:true,shutter:0x786e5e})
   if(j===5||j===4)drain(f,-L+.13,H)
  }
 }else if(i===188){
  base(.573,0xded7c7,'old')
  if(j===12){
   puerta(-3.459)
   for(const u of [-.922,1.656])aperture(f,u,sueloEn(u)+.749,1.142,1.532,{barred:true,shutter:0xe6d9c1})
   porton(f,3.682,sueloEn(3.682),1.12,2.28,0x747169)
  }else{
   porton(f,-1.287,sueloEn(-1.287),2.623,2.462,0x42673f)
   puerta(1.71)
   tendido(f,L,3.013)
  }
  drain(f,L-.101,H)
 }else if(i===185||i===186){
  base(.564,i===185?0xb9896b:0x968a79,'old')
  const d=i===185?1.67:-2.65
  puerta(d)
  for(const u of i===185?[-1.408]:[-.269,2.353]){
   aperture(f,u,sueloEn(u)+.536,1.022,1.614,{barred:true,shutter:0x795940})
   aperture(f,u,H-2.505,1.14,2.047,{balcony:true,shutter:0x805a41})
  }
  aperture(f,d,H-1.837,1,1.196,{shutter:0xb1977e})
  tendido(f,L,3.102);drain(f,-L+.116,H)
  if(i===185)numero(f,11,d,sueloEn(d)+2.461)
 }else if(i===167||i===168||i===169){
  base(.864,0xd2a97c,'rock')
  const vanos=i===167?[-1.21,1.391]:i===168?[-7.28,-4.308,-1.54,1.3,4.383,7.372]:[-2.806,-.125,2.614]
  for(const [k,u] of vanos.entries()){
   if(i===167&&k===0)porton(f,u,sueloEn(u),2.412,2.622,0x956041)
   else if(i===168&&(k===2||k===5)||i===169&&k===1)puerta(u)
   else aperture(f,u,sueloEn(u)+.948,1.26,1.121,{barred:true,shutter:0x705543})
   const h=i===168&&k%3===0?.767:1.168
   aperture(f,u,H-h-.561,.949,h,{trim:0xecd4b6,shutter:0xbb905f})
  }
  if(i===167){
   const u=.404,y=sueloEn(u)
   f.rod(u,y+.355,.244,u,y+.881,.244,.124,0x1687aa,8,.192)
   f.box(u,y+.882,.221,.393,.073,.415,0x265778)
   f.box(u,y+.903,.341,.23,.041,.19,0x292934)
  }
  if(i===168){
   numero(f,16,-1.54,sueloEn(-1.54)+2.451)
   drain(f,2.877,H);light(f,-3.812,H-.978)
  }
  tendido(f,L,i===168?3.415:2.956)
  drain(f,-L+.122,H)
 }else if(i===170){
  base(.775,0xd7b790,'rock')
  aperture(f,-3.354,1.066,.824,1.036,{barred:true,shutter:0x819270})
  porton(f,-.16,sueloEn(-.16),2.94,2.59,0xadb3ae)
  puerta(2.94);drain(f,L-.153,H)
 }else if(i===173){
  base(.621,0xbfb3a0,'old')
  aperture(f,-.911,.813,.817,1.134,{barred:true,shutter:0x6a483d})
  porton(f,1.079,sueloEn(1.079),1.217,2.047,0x899190)
 }else if(i===172){
  base(.53,0xa39b88,'old')
  porton(f,L-1.127,sueloEn(L-1.127),1.97,2.69,0x5b80a5)
  tendido(f,L,3.127)
 }
}

function cuartel(f,L,H,j){
 baseboard(f,L,0,0,.603,0xb78970,'plaster')
 const n=j===0?8:3
 for(let k=0;k<n;k++){
  const u=L*(2*(k+.5)/n-1)
  for(const y of [suelo(f,u)+.818,H-1.96]){
   const h=1.332,w=1.135
   reveal(f,u,y,w,h,.121,.1,blanco)
   f.plane(u,y+h/2,.055,w-.02,h-.02,blanco,'glass')
   f.box(u,y+h/2,.075,.051,h,.061,blanco)
   const blind=(k%3===1?1:.47)*h
   f.plane(u,y+h-blind/2,.113,w,blind,0xf2eee6,'shutter',1.55)
   f.box(u,y-.041,.099,w+.18,.08,.23,blanco)
   if(y<H-2)grille(f,u,y,w+.072,h,.177)
  }
 }
 tendido(f,L,2.862);drain(f,L-.13,H)
}

export function calleCorreosFront(i,j,f,L,H,tile){
 const n=draws[i]?.[j]
 if(!n)return false
 for(let k=0;k<n[0];k++)rand()
 skipFinish(n[1])
 if(i===182||i===375)return moderna(i,j,f,L,H,tile)
 if(i===206)tile=tejas[j===1?0:j===2?1:2]
 if(i===206&&j===3){
  tramoCentral(i,j,f,L,H)
  return true
 }
 f.box(0,H-.109,.068,L*2,.156,.208,i===197?0xc1a480:blanco,true)
 f.box(0,H-.033,.131,L*2,.067,.271,tint(tile,.66),true)
 lod(1);tileLip(f,L*2,H,tile,false,prng(i*29+j));lod(0)
 if(i===32)cuartel(f,L,H,j)
 else if(i>=190&&i!==206)casasAltas(i,j,f,L,H)
 else tramoCentral(i,j,f,L,H)
 return true
}

export function bajadaCorreos(){
 // El 20 se lee al subir desde la iglesia. Las cuatro esquinas de cada
 // trozo se apoyan en la calzada para que la pintura siga la pendiente.
 chunk(117.86,-957.98)
 if(!materials.limiteCorreos){
  addTex('limiteCorreos',256,384,(g,w,h)=>{
   g.strokeStyle=g.fillStyle='#eee9d9';g.lineWidth=16
   g.beginPath();g.roundRect(15,13,226,358,67);g.stroke()
   g.save();g.scale(1,2.1);g.font='bold 164px Arial';g.textAlign='center'
   g.fillText('20',128,148);g.restore()
   const r=prng(14)
   for(let i=0;i<1800;i++)g.clearRect(r()*w,r()*h,1+r()*4,1+r()*3)
  })
  materials.limiteCorreos.alphaTest=.45
 }
 const p=(u,v)=>{
  const x=117.86-1.567*(u-.5)-.38*(v-.5),z=-957.98-.23*(u-.5)+2.58*(v-.5)
  return [x,meshHeight(x,z)+.012,z]
 }
 for(let i=0;i<4;i++)for(let j=0;j<6;j++){
  const a=i/4,b=(i+1)/4,c=j/6,d=(j+1)/6
  face([p(a,c),p(b,c),p(b,d),p(a,d)],0xe8e5de,'limiteCorreos',[a,c,b,c,b,d,a,d])
 }
 // Rosales entre la barandilla y el árbol del rellano del 18.
 chunk(100.9,-876.5)
 const r=prng(18),{pt,rod}=frame(100.86,meshHeight(100.86,-876.51),-876.51,0,-1)
 lod(1)
 for(let i=0;i<25;i++){
  const a=r()*1.7-.85,x=a+.58*r()-.29,y=.52+r()*.7,z=.42*r()-.21
  rod(a*.39,0,0,x,y,z,.011,0x64503b,4)
  for(const s of [-1,1]){
   const u=x+s*(.07+r()*.12),v=y+.17*r()
   rod(x,y,z,u,v,z,.009,0x4e6131,4)
   blob(...pt(u,v,z),.052,.053,.041,i%3===0?0xb53137:0x505825)
  }
 }
 lod(0)
}
