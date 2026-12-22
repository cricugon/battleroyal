import {face,lod,tint,blob,addTex,grain,materials} from './geometry.js'
import {ground,prng,rand} from './world.js'
import {baseboard,caravistaHuertas,reveal,skipFinish,tileLip} from './exteriors.js'

const blanco=0xf8f5ee,hierro=0x2d2926,piedra=0xd4b68f,madera=0x6d3b25

// Huertas desde la avenida hasta la travesía. Reservar los sorteos que
// habrían usado los frentes automáticos, incluido el cambio de planta en 135.
const tramos={
 40:{0:[21,43],1:[36,76],4:[24,68]},41:{0:[5,29]},43:{2:[21,42],3:[17,27]},130:{2:[8,23]},
 135:{0:[33,40],1:[0,7],2:[72,27]},136:{5:[12,12]},137:{1:[53,68]}
}

// La casa del quiebro está chapada con lajas poligonales hasta el cableado.
// Las juntas en las dos orillas coinciden para poder repetir la textura.
function lajas(){
 if(materials.lajasHuertas)return
 addTex('lajasHuertas',512,512,(g,w,h)=>{
  const rng=prng(135),n=11,s=w/n
  const junta=Array.from({length:n*n},()=>[(rng()-.5)*.72,(rng()-.5)*.72])
  const indice=(x,y)=>(x+n)%n+n*((y+n)%n)
  const punto=(x,y)=>{
   const [u,v]=junta[indice(x,y)]
   return [(x+u)*s,(y+v)*s]
  }
  grain(g,w,h,34,231)
  g.globalCompositeOperation='multiply'
  g.lineJoin='round'
  const pieza=(pts,r)=>{
   g.beginPath()
   for(const p of pts)g.lineTo(...p)
   g.closePath()
   const luz=g.createLinearGradient(...pts[0],...pts[2])
   luz.addColorStop(0,r()<.5?'#fff4d9':'#efcda3')
   luz.addColorStop(1,r()<.5?'#edc394':'#ffe8c7')
   g.fillStyle=luz;g.fill()
   g.lineWidth=1.84;g.strokeStyle='#6b5b4b73';g.stroke()
  }
  for(let i=-1;i<=n;i++)for(let j=-1;j<=n;j++){
   const pts=[punto(i,j),punto(i+1,j),punto(i+1,j+1),punto(i,j+1)]
   const r=prng(76431*indice(i,j)+243)
   if(r()<.5)pts.push(pts.shift())
   if(r()<.51){pieza(pts.slice(0,3),r);pieza([pts[2],pts[3],pts[0]],r)}
   else pieza(pts,r)
  }
 })
}

function hueco(f,x,y,w,h,cerco,cierre=0,barrotes=true){
 const {plane,box}=f,centro=y+h/2
 reveal(f,x,y,w,h,.143,.09,cerco)
 for(const s of [-1,1])box(x+s*(w+.088)/2,centro,.075,.09,h+.14,.148,cerco,true)
 box(x,y+h+.063,.075,w+.26,.13,.15,cerco,true)
 box(x,y-.038,.101,w+.27,.076,.22,cerco,true)
 plane(x,centro,.044,w-.06,h-.05,blanco,'glass')
 box(x,centro,.073,.047,h,.048,0x76513f,true)
 if(cierre)plane(x,y+h*(1-cierre/2),.106,w-.025,h*cierre,barrotes?0x764934:0x57524c,'shutter',1.64)
 if(!barrotes)return
 lod(1)
 const n=Math.ceil(w/.124)
 for(let k=0;k<=n;k++)box(x+w*(k/n-.5),centro,.184,k===0||k===n?.036:.021,h,.021,hierro)
 for(const v of [.04,.18,h-.14,h-.028])box(x,y+v,.188,w+.047,.028,.03,hierro)
 lod(0)
}

function puerta(f,x,y,w,c,cochera=false){
 const {plane,box}=f,h=cochera?2.54:2.24
 reveal(f,x,y,w,h,.139,.09,0xcaac88)
 plane(x,y+h/2,.055,w-.045,h-.025,c,cochera?'sheetMetal':'wood',1.56)
 box(x,y+.018,.161,w+.12,.09,.365,0xb09278)
 if(cochera){
  box(x,y+h/2,.079,.023,h,.018,tint(c,.6))
  box(x+.158,y+1.13,.098,.127,.032,.066,0xc0b797)
 }else{
  for(const v of [.41,1.51]){
   const alto=v<1?.61:1.26
   box(x,y+v,.068,w-.143,alto,.043,tint(c,1.56),true)
   plane(x,y+v,.093,w-.235,alto-.094,tint(c,1.31),'wood',1.47)
  }
  box(x+w*.36,y+1.03,.124,.147,.034,.064,0xb6a278)
 }
}

function acordeon({plane,box,rod},x,y){
 const w=2.16,h=2.19
 plane(x,y+h*.5,.06,w,h,0x807d72,'sheetMetal',1.18)
 for(const s of [-1,1])box(x+s*w/2,y+h*.5,.085,.084,h,.163,blanco)
 box(x,y+h+.066,.091,w+.24,.139,.192,blanco)
 lod(1)
 for(let i=0;i<=12;i++)box(x+w*(i/12-.5),y+h/2,.137,.037,h,.043,blanco)
 for(let i=0;i<12;i++)for(let j=0;j<4;j++){
  const u=x+w*(i/12-.5),v=y+j*h/4
  for(const s of [0,1])rod(u,v+s*h/4,.118,u+w/12,v+(1-s)*h/4,.118,.016,blanco,4)
 }
 box(x,y+1.031,.16,.042,.183,.075,hierro)
 lod(0)
}

function bajante({rod},x,H,c){
 rod(x,-.21,.107,x,H-.125,.107,.051,c,7)
 for(let y=.36;y<H-.22;y+=1.67)rod(x,y,.107,x,y+.038,.107,.063,tint(c,.53),7)
}

// Las dos rejas de Huertas 1 llevan el mismo dibujo. Los barrotes y los
// travesaños tienen volumen y la forja calada deja ver la persiana.
function volutas(){
 if(materials.forjaHuertas)return
 addTex('forjaHuertas',480,640,g=>{
  g.lineCap=g.lineJoin='round'
  g.strokeStyle='#fff'
  g.lineWidth=4
  for(const s of [-1,1]){
   g.save()
   g.translate(240,0);g.scale(s,1)
   g.beginPath()
   g.moveTo(0,96);g.lineTo(0,18);g.lineTo(209,95)
   g.moveTo(0,34);g.bezierCurveTo(29,-10,61,49,26,47)
   g.bezierCurveTo(10,46,16,24,27,35)
   g.moveTo(0,95);g.bezierCurveTo(23,43,69,67,48,84)
   g.bezierCurveTo(39,92,27,75,39,75)
   g.moveTo(103,95);g.bezierCurveTo(108,43,167,54,151,73)
   g.bezierCurveTo(145,82,130,73,141,66)
   g.stroke();g.restore()
  }
  g.lineWidth=3.3
  for(let k=0;k<6;k++)for(const s of [-1,1]){
   g.save()
   g.translate(53+k*74.8,0);g.scale(s,1)
   g.beginPath()
   for(const y of [114,604]){
    g.moveTo(0,y-18)
    g.bezierCurveTo(2,y+26,32,y+22,26,y+1)
    g.bezierCurveTo(23,y-13,9,y-4,17,y+2)
   }
   g.moveTo(0,335);g.bezierCurveTo(0,302,33,295,24,270)
   g.bezierCurveTo(19,258,8,273,17,278)
   g.moveTo(0,335);g.lineTo(31,389)
   g.bezierCurveTo(48,432,1,426,12,399)
   g.bezierCurveTo(18,388,31,406,21,406)
   g.stroke();g.restore()
  }
 })
 materials.forjaHuertas.alphaTest=.28
}

function testeroHuertas(f,L,H,tile){
 const {box,plane,rod}=f,c=caravistaHuertas,cobre=0x9d5736
 const R=prng(410),hilada=1.65/21
 // El ladrillo de la avenida continúa al doblar la esquina. La hilada
 // a sardinel pasa sobre las dos piezas de piedra y el machón central.
 function sardinel(x,y,w,h,d){
  box(x,y,d/2,w,h,d,tint(c,.69),true)
  lod(1)
  const n=Math.round(w/hilada),s=w/n
  for(let k=0;k<n;k++)plane(x-w/2+s*(k+.5),y,d+.004,s-.007,h-.007,tint(c,.76+.24*R()))
  lod(0)
 }
 lajas()
 volutas()
 const base=11*hilada,ancho=L-.242
 for(const s of [-1,1]){
  plane(s*(L-ancho/2),base/2-.2,.019,ancho,base+.4,0xffeee0,'lajasHuertas',2.92)
 }
 sardinel(0,base+.061,2*L,.122,.041)
 sardinel(0,H-.412,L*2,.236,.067)
 for(const x of [-1.46,1.41]){
  const w=1.38,h=21*hilada,y=H-1.013-h
  reveal(f,x,y,w,h,.119,.09,c)
  plane(x,y+h/2,.055,w-.039,h-.044,0xfffcf6,'shutter',1.62)
  box(x,y-.047,.089,w+.117,.088,.202,tint(c,.77),true)
  sardinel(x,y+h+.118,w+.181,.236,.122)
  for(const s of [-1,1]){
   const u=x+s*(w/2+.171)
   box(u,y+h/2+3*hilada,.032,.141,h+6*hilada,.071,tint(c,.61),true)
   lod(1)
   for(let j=0;j<27;j++)plane(u,y+(j+.5)*hilada,.072,.139,hilada-.007,tint(c,.76+R()*.24))
   lod(0)
  }
  const v=y-.121,alto=h+.41
  for(let j=0;j<=12;j++){
   const borde=j===0||j===12,u=x+(j-6)*.116
   const pie=borde?.032:.092,tope=borde?.898:.873
   box(u,v+alto*(pie+tope)/2,.181,borde?.028:.017,alto*(tope-pie),.024,hierro)
   if(borde)for(const t of [.092,.848])box(u,v+t*alto,.094,.035,.034,.18,hierro)
  }
  for(const t of [.032,.092,.776,.848])box(x,v+t*alto,.183,1.424,.023,.032,hierro)
  plane(x,v+alto/2,.197,1.49,alto,hierro,'forjaHuertas')
 }
 box(0,H-.165,.057,L*2+.048,.215,.228,0xa65d39,true)
 rod(-L-.09,H-.135,.257,L+.087,H-.135,.257,.081,cobre,9)
 bajante(f,-L+.112,H,cobre)
 rod(-L+.112,H-.277,.107,-L+.112,H-.135,.257,.051,cobre)
 lod(1)
 tileLip(f,2*L,H,tile,false,R)
 lod(0)
}

export function huertasEntradaFront(i,j,f,L,H,a,b,tile){
 const sorteos=tramos[i]?.[j]
 if(!sorteos)return false
 for(let k=0;k<sorteos[0];k++)rand()
 skipFinish(sorteos[1])
 if(i===41){
  testeroHuertas(f,L,H,tile)
  return true
 }
 const {plane,box,rod,pt}=f
 const suelo=x=>{const [u,y,v]=pt(x,0,.181);return ground(u,v)-y+.123}
 box(0,H-.084,.063,2*L+.027,.138,.235,blanco,true)
 lod(1)
 tileLip(f,L*2,H,tile,false,prng(i*83+j))
 const lateral=i===40&&j!==0
 if(H>3.4&&!lateral){
  // Los haces siguen la fachada, con una pequeña flecha entre grapas.
  const h=Math.min(H-.32,3.167)
  for(const s of [-1,1])box(s*(L-.027),h+.037,.078,.057,.118,.181,0x443c36)
  for(const d of [0,.061])for(let n=0;n<4;n++){
   const y=k=>h+d-(k%2?.089:0)
   rod(L*(n*.5-1),y(n),.161,L*(n*.5-.5),y(n+1),.161,.017,0x3e3736,4)
  }
 }
 lod(0)
 if(lateral){
  baseboard(f,L,a,b,.963,0xb6a58e,'rock')
  if(j===4){
   // Parabólica sobre los cubos, anclada al muro del corral.
   lod(1)
   const x=L-1.42,y=suelo(x)+2.46
   rod(x,y-.18,0,x,y-.18,.35,.035,0x72726e)
   rod(x,y-.18,.35,x,y,.35,.026,0x72726e)
   rod(x,y,.35,x+.12,y+.026,.445,.069,0xe5e4de,14,.262)
   rod(x+.094,y-.19,.439,x+.358,y-.04,.636,.016,0x454545,4)
   lod(0)
  }
 }else if(i===43){
  // Reja de tijera en la esquina desde la que se ven los dos contenedores.
  plane(0,(H-1)/2,.007,L*2,H+1,blanco,'plaster',3.65)
  baseboard(f,L,a,b,.56,0xe6d6be,'stone')
  if(j===2)acordeon(f,L-1.94,suelo(L-1.94))
  box(0,H-.167,.047,L*2,.216,.102,0xe4c194,true)
 }else if(i===40||i===130){
  baseboard(f,L,a,b,.789,i===40?0xb3805c:piedra,i===40?'lightBrick':'rock')
  if(i===40){
   for(const x of [-2.98,2.77])hueco(f,x,suelo(x)+.918,1.29,1.47,0xb78463,.27)
   puerta(f,-.047,suelo(0),1.09,0x794729)
  }else puerta(f,-.2,suelo(-.2),3.12,0x485240,true)
  bajante(f,-L+.156,H,0x744a35)
 }else if(i===135&&j===0){
  // Fachada interior del patio detrás del portón verde.
  baseboard(f,L,a,b,.762,piedra,'rock')
  for(const x of [-2.4,1.746])hueco(f,x,H-2.31,1.13,1.42,blanco,.7,false)
  puerta(f,.83,suelo(.83),1.12,madera)
 }else if(i===135){
  lajas()
  baseboard(f,L,a,b,3.016,0xf5ebdf,'lajasHuertas')
  if(j===2){
   puerta(f,-1.89,suelo(-1.89),1.05,0x69452e)
   hueco(f,.78,suelo(.78)+1.08,1.41,1.37,0x836044,.986)
   hueco(f,.51,H-2.27,1.72,1.44,0x8d755e,.955,false)
   bajante(f,L-.126,H,0x978578)
  }
 }else if(i===136){
  baseboard(f,L,a,b,.717,0xcc996f,'rock')
  puerta(f,0,suelo(0),1.12,madera)
  hueco(f,0,H-2.345,1.18,1.47,0xd1a777,.6,false)
 }else if(i===137){
  baseboard(f,L,a,b,.766,0x949697,'plaster')
  puerta(f,-5.541,suelo(-5.541),2.82,0x8d5734,true)
  puerta(f,.04,suelo(.04),1.19,madera)
  for(const x of [-2.37,2.65,5.723])hueco(f,x,suelo(x)+.742,1.046,1.575,blanco,.32)
  for(const x of [-5.47,-2.37,5.69])hueco(f,x,H-2.12,1.193,1.39,blanco,.62,false)
  const y=H-2.599
  hueco(f,1.11,y,1.68,2.012,blanco,.14,false)
  box(1.11,y-.09,.251,2.149,.14,.586,0xb0a796)
  lod(1)
  for(let n=0;n<=16;n++)box(.103+n*.126,y+.431,.498,.019,.93,.023,hierro)
  for(const h of [.027,.876])box(1.11,y+h,.498,2.074,.039,.037,hierro)
  for(const x of [.103,2.119])box(x,y+.876,.27,.034,.041,.469,hierro)
  for(const x of [.422,.948,1.591]){
   box(x,y+.108,.294,.311,.218,.204,0xa84c2c)
   blob(...pt(x,y+.286,.298),.184,.134,.129,0x4f6b32)
   for(const s of [-1,1])blob(...pt(x+s*.086,y+.361,.342),.078,.073,.064,0xc42c35)
  }
  lod(0)
  bajante(f,-L+.125,H,0xaba8a0)
  bajante(f,L-.108,H,0x584a41)
 }
 return true
}

// El portón verde y la tapia de enfrente usan los mismos vanos que el
// servidor. El lado de la calle es -Z local en ambos recorridos del cierre.
export function huertasEntradaFence(q,f,len,base){
 const {pt,box,plane}=f,L=len/2,h=q.height,c=q.color
 const puerta=q.huertas==='verde',opuesta=q.huertas==='blanco'
 if(!puerta&&!opuesta&&q.huertas!=='garaje')return false
 const A=base(-L),B=base(L),y=(A+B)/2
 if(puerta){
  box(0,y+h/2,0,len,h,.117,0x313431)
  for(const s of [-1,1]){
   plane(0,y+h/2,s*.064,len-.082,h-.092,tint(c,2.4),'sheetMetal',1.22)
   box(s*(L-.04),y+h/2,0,.09,h,.203,0x797065)
  }
  if(q.jambs){
   for(const s of [-1,1]){
    box(s*(L-.108),y+h/2-.07,0,.235,h+.14,.29,blanco)
    box(s*(L-.108),y+.28,0,.239,.81,.31,0xcac0ad)
   }
   box(0,y+h-.127,0,len,.254,.294,blanco)
   box(0,y+1.23,-.074,.042,2.46,.036,0x32362d)
  }
  box(.059,y+1.115,-.089,.135,.029,.045,0xada695)
 }else{
  const alzada=opuesta?.698:.542
  for(const s of [-1,1]){
   const capa=(m,n,t,k,escala)=>face([pt(-L,A+m,s*.105),pt(L,B+m,s*.105),pt(L,B+n,s*.105),pt(-L,A+n,s*.105)],t,k,[0,m/escala,len/escala,m/escala,len/escala,n/escala,0,n/escala])
   capa(-.24,alzada,opuesta?0xdbc39e:0xbe9c75,'rock',2.45)
   capa(alzada,h,c,'plaster',3.74)
   const u=s*L,v=base(u)
   face([pt(u,v-.24,-.105),pt(u,v-.24,.105),pt(u,v+h,.105),pt(u,v+h,-.105)],c)
  }
 }
 const pendiente=puerta?0:(B-A)/len
 const coronacion=(x,v,z)=>pt(-x,y+h+v-x*pendiente,-z)
 for(const s of [-1,1])face([coronacion(-L,-.108,s*.144),coronacion(L,-.108,s*.144),coronacion(L,0,s*.144),coronacion(-L,0,s*.144)],blanco)
 face([coronacion(-L,0,.144),coronacion(L,0,.144),coronacion(L,0,-.144),coronacion(-L,0,-.144)],blanco)
 lod(1)
 tileLip({pt:coronacion},len,0,0xc37850,false,prng(Math.round(len*100)))
 lod(4)
 return true
}
