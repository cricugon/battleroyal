import {addTex,blob,face,lod,tint} from './geometry.js'
import {baseboard,reveal,skipFinish,tileLip} from './exteriors.js'
import {ground,prng,rand} from './world.js'
import {light} from './correos.js'
import {doorOffset,doorHalf,storeFloor,frontPanels,windows} from './shared/superM.js'

const iron=0x302d28,cream=0xe7dcd0,white=0xfaf7ed
const floor=(f,u)=>{
 const [x,y,z]=f.pt(u,0,.15)
 return ground(x,z)-y+.114
}

// Una sola textura para el rótulo, la placa y las seis tablillas de la esquina.
const arrows=['PISCINA','CAMPO DE FÚTBOL','PLAZA DE TOROS','AYUNTAMIENTO','ESTANCO','GUARDIA CIVIL']
addTex('huertasSigns',1024,512,(g,w,h)=>{
 g.fillStyle='#fffcf3';g.fillRect(0,0,w,h)
 g.textAlign='center';g.textBaseline='middle'
 g.fillStyle=g.strokeStyle='#293d6a';g.lineWidth=7;g.lineJoin='round'
 g.font='bold 164px Cond, sans-serif'
 g.fillText('UPER',331,125,345)
 for(const [letter,x] of [['S',115],['M',566]]){
  g.font='bold 190px Cond, sans-serif';g.strokeText(letter,x,108,143)
  g.fillStyle='#f8c64b';g.fillText(letter,x,108,143)
 }
 g.fillStyle='#1f365d';g.fillRect(676,0,348,216)
 g.strokeStyle=g.fillStyle='#fdf7ed';g.lineWidth=5;g.strokeRect(684,10,330,196)
 g.font='60px Cond, sans-serif';g.fillText('CALLE',849,57)
 g.font='100px Cond, sans-serif';g.fillText('MAYOR',849,146,295)
 g.fillStyle='#f2e8d4';g.fillRect(0,220,w,h-220)
 g.strokeStyle=g.fillStyle='#49372b';g.lineWidth=5;g.font='34px Cond, sans-serif'
 arrows.forEach((name,i)=>{
  const left=i<3,x=left?0:512,y=270+i%3*96,s=left?1:-1
  g.fillText(name,x+(left?270:242),y,304)
  const u=x+(left?32:480)
  for(const d of [0,20]){
   g.beginPath();g.moveTo(u+(d+12)*s,y-15);g.lineTo(u+d*s,y);g.lineTo(u+(d+12)*s,y+15);g.stroke()
  }
  // Pictograma de peatón.
  g.beginPath();g.arc(u+58*s,y-17,5,0,Math.PI*2);g.fill()
  for(const path of [[[51,-9],[56,3],[46,17]],[[56,3],[66,18]],[[42,-1],[51,-9],[66,-5]]]){
   g.beginPath()
   for(const [a,b] of path)g.lineTo(u+a*s,y+b)
   g.stroke()
  }
 })
})
function board({box,pt},x,y,z,w,h,color,u,v,W,H){
 box(x,y,z,w,h,.04,color,true)
 const p=(s,t)=>pt(x+s*w*.49,y+t*h*.48,z+.022)
 const l=u/1024,r=(u+W)/1024,hi=1-v/512,lo=hi-H/512
 face([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],white,'huertasSigns',[l,lo,r,lo,r,hi,l,hi])
}
function corner(f,L){
 const post=-L+1.62,y=floor(f,post),wood=0x6b4734
 board(f,-L+.49,y+2.38,.047,.55,.31,cream,677,1,345,214)
 f.rod(post,y-.18,.177,post,y+2.69,.177,.034,wood,7)
 for(let i=0;i<6;i++){
  const left=i<3,s=left?-1:1,height=y+(left?2.36:2.55)-i%3*.164
  board(f,post+s*.399,height,.215,.749,.143,cream,left?1:513,224+i%3*96,510,91)
  f.box(post+s*.067,height,.239,.077,.155,.026,wood)
  f.plane(post+s*.067,height,.255,.022,.022,cream)
 }
 // Empalme del tendido de Mayor, encima de las señales.
 const u=-L+.72
 f.box(u,3.54,.148,.176,.162,.083,iron)
 f.rod(u,3.54,.15,u+.33,3.35,.15,.016,iron,4)
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6,b=a+Math.PI/6
  f.rod(u+.117*Math.cos(a),3.42+.151*Math.sin(a),.188,u+.117*Math.cos(b),3.42+.151*Math.sin(b),.188,.013,iron,4)
 }
}

function grille(f,x,y,w,h,d){
 const {plane,box}=f,n=Math.ceil(w/.125)
 for(const t of [0,.16,.86,1])box(x,y+h*t,d,w+.036,.023,.032,iron)
 for(let k=0;k<=n;k++){
  const u=x+w*(k/n-.5)
  plane(u,y+h/2,d+.008,k%n?.022:.038,h,iron)
  if(k%n)plane(u,y+h*.47,d+.009,.04,.081,iron)
 }
}
function windowBay(f,u,y,w,h,c,drop=1,bars=false){
 const {box,plane}=f
 reveal(f,u,y,w,h,.124,.08,cream)
 plane(u,y+h/2,.046,w-.084,h-.075,0xb7bdbe,'glass')
 box(u,y+h/2,.068,.046,h,.021,0x715741,true)
 plane(u,y+h-h*drop/2,.088,w-.052,h*drop-.024,c,'shutter',1.45)
 box(u,y-.043,.097,w+.18,.08,.23,cream,true)
 if(bars){lod(1);grille(f,u,y,w+.05,h,.163);lod(0)}
}
function balcony(f,x,y,w,c,plant=false){
 const {box}=f
 windowBay(f,x,y,w,2.07,c,plant?.31:.81)
 box(x,y-.093,.286,w+.46,.17,.677,plant?0xc09476:cream)
 lod(1)
 grille(f,x,y,w+.36,.946,.579)
 for(const s of [-1,1]){
  const u=x+s*(w/2+.18)
  box(u,y+.95,.321,.035,.038,.562,iron)
  for(let k=0;k<5;k++)box(u,y+.473,.58-.12*k,.024,.946,.024,iron)
 }
 if(plant)pot(f,x+w*.35,y,.372)
 lod(0)
}
function pot({rod,pt},x,y,d){
 rod(x,y,d,x,y+.226,d,.109,0xb1774f,8,.154)
 blob(...pt(x,y+.34,d),.184,.18,.176,0x4c732e,1)
 blob(...pt(x+.067,y+.413,d),.103,.114,.106,0x739835)
}
function door(f,x,w,h,c,metal=false){
 const y=floor(f,x)
 reveal(f,x,y,w,h,.146,.1,cream)
 f.plane(x,y+h/2,.054,w-.054,h-.03,c,metal?'sheetMetal':'wood',2.4)
 f.box(x,y+.02,.136,w+.09,.069,.321,0xb8ab96)
 f.box(x+w*.33,y+1.013,.111,.135,.041,.092,0xb89c6b)
 if(w>1.5)f.box(x,y+h/2,.087,.038,h,.048,tint(c,.6))
}
// Las dos cortinas de lamas arrancan a ras de las aceras de Mayor.
function curtain(f,x,w,h,c){
 const y=floor(f,x)
 reveal(f,x,y,w,h,.14,.08,cream)
 f.plane(x,y+h/2,.055,w-.039,h-.038,c,'sheetMetal',.79)
 f.box(x,y,.119,w+.107,.067,.272,0xbda993)
 f.box(x,y+h-.035,.095,w,.07,.092,tint(c,.73),true)
}

function placetaCorner(f,L,H){
 corner(f,L)
 const {box,rod,pt}=f,x=-.857,y=floor(f,x)
 curtain(f,x,1.12,2.32,0xddcdb7)
 for(const s of [-1,1])box(x+s*.645,y+1.18,.065,.158,2.36,.138,0xba9b78,true)
 box(x,y+2.42,.079,1.46,.163,.183,0xc0a482,true)
 const rail=y+2.91
 balcony(f,x,rail,1.12,0xd3c2a8)
 // Volutas de forja en el frente y los dos costados del balcón.
 lod(1)
 for(const side of [-1,0,1]){
  for(let n=0;n<(side?2:6);n++){
   const arc=(a,r)=>{
    const u=n*.24+r*Math.cos(a),v=rail+.24+r*Math.sin(a)
    return side?pt(x+side*.746,v,.178+u):pt(x-.60+u,v,.601)
   }
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6,b=a+Math.PI/6
    face([arc(a,.087),arc(a,.109),arc(b,.109),arc(b,.087)],iron)
   }
  }
 }
 box(-.027,y+1.68,.083,.253,.207,.064,0xc6beb1)
 for(const u of [-.08,.026])box(u,y+1.69,.122,.079,.094,.018,0x928775)
 rod(.24,y-.14,.126,.24,H-.079,.126,.058,0x77412c)
 for(const v of [.34,2.46,4.62])rod(.24,v,.126,.24,v+.052,.126,.068,0x433e38)
 lod(0)
 // Puerta de hierro con rombo central, junto al giro de la placeta.
 const u=1.54,v=floor(f,u)
 door(f,u,1.05,2.23,0x594734)
 lod(1)
 grille(f,u,v,1.03,2.21,.159)
 for(const s of [-1,1])for(const t of [-1,1])
  rod(u,v+1.08+s*.353,.186,u+t*.227,v+1.08,.186,.018,iron,4)
 light(f,L-.6,4.84)
 lod(0)
}

function placetaOpposite(f,j,L,H,a,b){
 baseboard(f,L,a,b,.76,0xa59c9d,'plaster')
 if(j===4){
  curtain(f,.23,1.10,2.24,0xf5ebdf)
  balcony(f,.23,H-2.67,1.17,0x704b36)
 }
 if(j===6){
  // En el retorno hacia Huertas se mantienen los cuatro ejes de huecos.
  door(f,-L*.75,1.15,2.24,0x805034)
  balcony(f,-L*.75,H-2.67,1.17,0x704b36)
 }
 const windows=j===4?[-3.02,3.32]:j===5?[-1.42,1.42]:[-L*.25,L*.25,L*.75]
 for(const x of windows){
  windowBay(f,x,H-1.955,1.04,1.32,0x734932,.88)
  const y=floor(f,x)+.816
  windowBay(f,x,y,1.112,1.52,0x90694e,1,true)
  lod(1)
  for(let k=-4;k<=4;k++){
   const u=x+k*.128
   f.rod(u,y+1.522,.17,u,y+1.613,.17,.025,iron,4,.002)
  }
  lod(0)
 }
}

export function storeWall(f,L,H,paint,wall){
 // Revoco de la vivienda y ladrillo de los bajos. Mantener el aparejo
 // continuo a ambos lados de los huecos del escaparate y la entrada.
 const level=storeFloor-f.pt(0,0,0)[1]
 const rect=(a,b,c,d,color,material,t)=>face([
  f.pt(a,c,-.004),f.pt(b,c,-.004),f.pt(b,d,-.004),f.pt(a,d,-.004)
 ],color,material,[(L+a)/t,c/t,(L+b)/t,c/t,(L+b)/t,d/t,(L+a)/t,d/t])
 rect(-L,L,H/2,H,paint,'plaster',3.74)
 for(const [a,b,c,d] of frontPanels(-L-doorOffset,L-doorOffset,-1.3,H/2-level))
  rect(a+doorOffset,b+doorOffset,c+level,d+level,wall.soc,wall.mat,1.65)
}

function store(f,H,garage){
 const {plane,box}=f
 if(garage){
  const y=floor(f,0)
  plane(0,y+1.38,.019,2.96,2.8,iron)
  plane(0,y+1.17,.041,2.81,2.34,0xbc8451,'wood',2.73)
  for(let k=1;k<5;k++)plane(0,y+k*.466,.051,2.81,.015,0x765034)
  plane(0,y+2.566,.046,2.81,.317,0xb2b0a7,'glass')
  grille(f,0,y+2.39,2.82,.338,.086)
  windowBay(f,0,H-2.06,1.35,1.31,0x986346,.93)
  return
 }
 const y=floor(f,-4.51)
 door(f,-4.51,1.12,2.18,0x765139)
 pot(f,-4.79,y,.255)
 // El motor y el detector van encima del carril de las dos hojas.
 const entrance=storeFloor-f.pt(0,0,0)[1]
 for(const s of [-1,1])box(doorOffset+s*(doorHalf+.034),entrance+1.12,-.07,.068,2.24,.19,0xa09282)
 box(doorOffset,entrance+2.246,.027,3.54,.104,.395,0x6a655f)
 box(doorOffset,entrance+2.238,.236,.195,.062,.053,0x252b30)
 box(doorOffset,entrance-.037,.031,1.7,.107,.422,0xb8ab96)
 board(f,doorOffset,entrance+2.572,.083,1.94,.527,0x967965,2,2,664,210)
 for(const offset of windows){
  const x=doorOffset+offset,base=entrance+.90
  for(const s of [-1,1]){
   box(x+s*.966,base+.725,-.018,.06,1.45,.29,0xa48460)
   box(x+s*.34,base+.725,-.015,.035,1.45,.17,0x9a6849)
   box(x,base+.725+s*.719,-.018,2.036,.073,.29,cream)
  }
  plane(x,base+1.348,.089,1.90,.151,0xc0ad91,'shutter',1.45)
  if(x>4)continue
  lod(1)
  for(const off of [-.51,-.246,.168,.446]){
   const elevation=base+(off>0?.49:.352)
   plane(x+off,elevation,.084,.226,.312,off===.446?0xf9dc5a:cream)
   for(let k=0;k<4;k++)plane(x+off,elevation+.092-k*.046,.086,.165,k?.013:.046,k?0xa38d78:0xb83f34)
  }
  lod(0)
 }
 balcony(f,-4.51,H-2.585,1.15,0x9a663f,true)
 for(const x of [-1.45,1.73,4.59])windowBay(f,x,H-1.96,1.11,1.32,0xad7755,x>4?.48:1)
}

// Sorteos que consumía cada frente original. Así no se desplazan las
// ventanas, cables y tejados generados del resto del pueblo.
const fronts={
 52:{7:[52,124]},54:{2:[13,13]},55:{0:[28,30]},143:{4:[51,62]},
 118:{4:[43,47],5:[27,31],6:[51,65]},119:{2:[15,15]},
 147:{0:[15,14],2:[47,59]},148:{0:[26,33],1:[30,41]}
}
export function huertasMayorFront(i,j,f,L,H,a,b,tile){
 const draws=fronts[i]?.[j]
 if(!draws)return false
 for(let k=0;k<draws[0];k++)rand()
 skipFinish(draws[1])
 const {box,rod}=f
 box(0,H-.075,.06,2*L+.038,.139,.29,cream,true)
 lod(1)
 tileLip(f,2*L,H,tile,false,prng(i*173+j))
 rod(-L,H-.073,.252,L,H-.073,.252,.069,0xa39786,7)
 if(i!==147||j===2)rod(L-.153,b,.164,L-.153,H-.1,.164,.055,0x988b7e,7)
 const rightSide=i===118||i===119
 if(i===148||i===52||i===55||rightSide){
  // El cable pasa por debajo del balcón y continúa a cota constante
  // al doblar la esquina de la casa de las persianas claras.
  let y=i===52?H-.42:3.37
  if(rightSide)y=31.25-f.pt(0,0,0)[1]
  if(i===148&&j===1){
   y=2.77
   rod(-L,y,.145,-L,3.07,.145,.019,iron,4)
  }
  for(const off of [0,.043]){
   rod(-L,y+off,.145,0,y+off-.12,.156,.016,iron,4)
   rod(0,y+off-.12,.156,L,y+off,.145,.016,iron,4)
   for(const sign of [-1,1])rod(sign*L,y+off,.145,sign*L,y+off,0,.016,iron,4)
  }
 }
 lod(0)
 if(i===147)store(f,H,j===0)
 else if(i===148){
  baseboard(f,L,a,b,.56,0xb0a08c,'plaster')
  if(j===1)placetaCorner(f,L,H)
  else{
   windowBay(f,1.57,.82,.914,.98,0xa9957f,.63,true)
   windowBay(f,-1.47,.96,1.12,1.44,0xb19c85,.38,true)
   windowBay(f,-1.47,H-2.81,1.17,1.64,0xad9983,.68)
   rod(-1.77,4.7,.062,-1.77,5.02,1.03,.026,iron,5)
   box(-1.77,5.01,1.13,.207,.094,.487,0x99978c)
   box(-1.77,4.956,1.13,.174,.027,.337,0xf1ead2)
  }
 }else if(i===118)placetaOpposite(f,j,L,H,a,b)
 else if(i===119){
  baseboard(f,L,a,b,.779,0xc5ac91,'rock')
  door(f,0,1.61,2.11,0x925432)
 }else if(i===143){
  baseboard(f,L,a,b,.734,0xc6b79c,'stone')
  // El brazo de la luminaria sale de la fachada junto al portón.
  rod(L-.48,4.39,.02,L-.48,4.82,1.05,.031,0x747573,6)
  box(L-.48,4.82,1.21,.23,.093,.51,0x9a9993)
  box(L-.48,4.758,1.21,.196,.035,.43,0xf5ebca)
  door(f,1.29,1.22,2.363,0x604731)
  for(const x of [-4.84,-1.72,4.78])windowBay(f,x,1.01,1.63,1.26,0xcdbca1,.52,true)
  for(const x of [-4.84,-1.72,1.29,4.78])windowBay(f,x,H-2.23,1.21,1.52,0xcabda6,.91)
 }else if(i===52){
  baseboard(f,L,a,b,.723,0xc28b6b,'rock')
  door(f,-6.22,1.16,2.29,0x845d43)
  const y=floor(f,-5.24)
  rod(-5.24,y,.23,-5.24,y+.327,.23,.139,0x514b45,8,.162)
  box(-5.24,y+.34,.23,.321,.042,.32,0xc9c0ae)
  door(f,8.32,2.77,2.61,0x6c755f,true)
  for(const x of [-10.11,-2.61,.71,4.08,11.67]){
   const y=floor(f,x)+.782
   f.plane(x,y+.686,.024,1.41,1.647,0xd7ae8f,'rock',1.81)
   windowBay(f,x,y,1.153,1.36,0xece7df,.91)
  }
 }else{
  baseboard(f,L,a,b,.81,0xb99072,'rock')
  if(i===54){
   windowBay(f,0,.89,1.18,1.27,0xd5c8af,.73,true)
   balcony(f,0,H-2.41,1.13,0xe3dbc8)
  }else{
   door(f,-1.51,1.07,2.36,0x754836)
   windowBay(f,1.41,.84,1.38,1.51,cream,.46,true)
   for(const x of [-1.51,1.41])balcony(f,x,H-2.74,1.16,0xd6ceba)
  }
 }
 return true
}
