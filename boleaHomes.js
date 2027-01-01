import * as T from 'three'
import {boleaPlots} from './shared/boleaPlots.js'
import {TILE,homePlan,homeFrame,homeCell,homeWalls,insideHome,worldPoint,localPoint,cellError,mayEnterHome} from './shared/homes.js'
import {cabinFurnitureModel} from './cabinInterior.js'
import {homeKit} from './boleaHomeKit.js'
import {storey as H,threshold,roofs} from './boleaHomeRoof.js'
import {roomSizes} from './shared/taxidermy.js'

const sides=[-1,1]
const walnut=0x583524,oak=0x90542e,honey=0xd39454,cream=0xffecc8
const bronze=0x48392b,brass=0xe6a953,glass=0x456372
const palettes=[
 // Caliza, madera de la cubierta y contraventanas.
 [0xffe6c6,0xb46338,0x30716b],[0xeed6c4,0x854531,0x526581],
 [0xffecd4,0x9d542c,0x944831],[0xedd9b8,0x754632,0x55703d],
 [0xf8dcc0,0x955c3e,0x236055],[0xf4e7d4,0xa9562c,0x854535]
]

function geraniums({box},x,y,z){
 box(x,y,z,1.08,.177,.27,0xa54a2b,0,'detail')
 box(x,y+.08,z,1.12,.061,.302,0xe3874f,0,'detail')
 for(let i=-4;i<=4;i++){
  const u=x+i*.119,v=y+.163+.031*Math.cos(4*i)
  box(u,v,z,.172,.143,.216,i%2?0x68833d:0x3e662e,i*.6,'detail')
  if(i%2)box(u+.02,v+.116,z+.052,.103,.119,.099,i>0?0xc12d33:0xff5d47,.78,'detail')
 }
}

function lantern({box},x,y,z){
 box(x,y+.254,z/2,.055,.063,z+.05,bronze,0,'detail')
 box(x,y+.168,z,.042,.193,.042,bronze,0,'detail')
 box(x,y,z,.189,.268,.189,0xffd871,0,'detail')
 for(const s of sides){
  box(x,y+.15*s,z,.244,.056,.244,bronze,0,'detail')
  box(x+.084*s,y,z+.094,.022,.278,.022,bronze,0,'detail')
 }
}

function windowFrame(f,x,paint,{tall=false,flowers=false,front=false}={}){
 const {box,panel}=f,bottom=tall?.12:.87,top=2.41,h=top-bottom,y=(bottom+top)/2
 const w=tall?1.56:1.24
 box(x,y,.055,w+.22,h+.23,.093,walnut)
 panel(x,y,.109,w,h,glass)
 // Reflejo alto del cielo, montantes y vierteaguas.
 panel(x,y+h*.235,.115,w,h*.48,0x7196a0,'detail')
 box(x,y,.135,.064,h,.06,cream,0,'detail')
 for(const s of sides){
  box(x,y+s*h*.154,.137,w,.045,.054,cream,0,'detail')
  box(x+s*(w/2-.028),y,.142,.058,h,.067,honey,0,'detail')
  box(x,y+s*(h/2+.102),.098,w+.451,.126,.284,s>0?oak:cream)
  if(!front||tall)continue
  const u=x+s*(w/2+.361)
  box(u,y,.08,.443,h+.082,.108,paint)
  for(const a of sides)box(u,y+a*h*.364,.148,.444,.076,.042,bronze,0,'detail')
  for(let i=-2;i<=2;i++)panel(u+i*.084,y,.139,.014,h+.058,walnut,'detail')
 }
 if(flowers)geraniums(f,x,bottom-.134,.309)
 // Marco al interior. No sobresale sobre las casillas amueblables.
 panel(x,y,-.012,w+.25,h+.174,oak,'inside')
 panel(x,y,-.02,w,h,0x9fbdc4,'inside')
 panel(x,y,-.024,.06,h,cream,'inside')
 panel(x,y,-.026,w,.065,cream,'inside')
}

// Carpintería exterior visible al llegar desde la calle sin permiso de entrada.
function closedDoors({box,panel},paint,garage){
 const board=(x,y,z,w,h,color)=>panel(x,y,z,w,h,color,'closed')
 const slab=(x,y,z,w,h,d,color)=>box(x,y,z,w,h,d,color,0,'closed')
 const cx=garage?-.055:0
 slab(cx,1.24,0,1.78,2.58,.11,walnut)
 for(const s of sides){
  const u=cx+s*.427
  board(u,1.24,.058,.831,2.48,oak)
  for(const [y,h] of [[.62,.8],[1.77,1.04]]){
   board(u,y,.062,.64,h,walnut)
   board(u,y,.067,.56,h-.086,honey)
   board(u,y,.072,.51,h-.138,paint)
  }
  for(const y of [.48,1.98])slab(cx+s*.744,y,.085,.185,.05,.036,bronze)
 }
 slab(cx+.14,1.132,.087,.11,.26,.04,bronze)
 slab(cx+.19,1.17,.145,.186,.047,.07,brass)
 if(!garage)return
 const x=2*TILE,w=3*TILE-.162
 slab(x,1.18,0,w,2.53,.1,bronze)
 for(let i=0;i<13;i++)board(x,.056+i*.19,.055,w-.02,.171,paint)
 slab(x,.54,.092,.41,.075,.09,bronze)
}

function entrance(f,paint,garage){
 const {panel,box}=f
 for(const s of sides){
  const u=s*(garage&&s>0?.83:.956)
  box(u,1.277,0,.135,2.66,.214,walnut)
  box(u,.163,0,.18,.36,.25,0xb59b79)
  box(u,2.43,0,.182,.128,.26,honey)
  if(garage&&s>0)continue
  // Hojas abiertas y plegadas contra las jambas.
  const x=s*1.319
  box(x,1.253,.151,.57,2.419,.066,paint)
  for(const a of sides)box(x,1.245+.91*a,.204,.518,.097,.044,bronze,0,'detail')
  box(x+s*.159,1.22,.212,.066,.148,.054,brass,0,'detail')
  lantern(f,s*1.81,2.03,.333)
 }
 box(0,2.624,0,2.19,.224,.27,oak)
 box(0,2.763,0,2.26,.066,.306,honey)
 if(!garage)return
 const left=TILE/2,right=TILE*3.5,x=(left+right)/2,w=right-left
 box(x,2.867,0,w,.409,.184,walnut)
 for(let i=0;i<4;i++)box(x,2.56+i*.108,.11,w,.093,.083,i%2?oak:honey)
 box(x,2.47,.049,w,.084,.17,bronze)
 for(const s of sides)box(x+s*(w-.144)/2,1.221,.015,.085,2.49,.182,bronze)
 panel(x,2.747,.168,.63,.424,bronze,'detail')
 for(const a of [-.16,0,.16])panel(x+a,2.747,.177,.056,.225,brass,'detail')
}

// Siempre queda libre la boca del garaje. La galería larga se apoya en
// los extremos, junto a la esquina y en el machón entre las dos entradas.
function gallery(f,y,span){
 const {box,beam}=f,depth=1.28
 box(0,y-.109,depth/2,2*span,.194,depth,walnut)
 box(0,y-.062,depth,2*span+.094,.088,.148,honey)
 for(const s of sides){
  box(0,y+.524+s*.405,depth,2*span,.094,.084,oak)
  box(s*span,y+.524,depth/2,.104,.93,.079,walnut)
  for(const h of [.119,.932])box(s*span,y+h,depth/2,.096,.088,depth,oak)
 }
 const n=Math.ceil(span*2/1.26),width=2*span/n
 for(let i=0;i<=n;i++){
  const x=-span+i*width
  box(x,y+.494,depth,.113,1,.102,walnut)
  box(x,y+1.019,depth,.151,.073,.152,honey,0,'detail')
  if(i===n)break
  for(const s of sides)beam(x,y+.525-s*.351,x+width,y+.525+s*.351,depth,.066,.071,oak,'detail')
  if(i===0||i===n-1)geraniums(f,x+width/2,y+.801,depth+.154)
 }
}

function porch(kit,plan,roof){
 const {box,face,pt,beam}=kit.frame()
 const {level,garage,balcony}=plan
 if(level<3)return
 const span=roofs[level-1].posts
 const posts=garage?[-span,.847,...(level>=9?[span]:[])]:[-span,span]
 for(const x of posts){
  const dir=-Math.sign(x)
  box(x,1.445,1.103,.166,3.015,.181,walnut)
  box(x,.214,1.103,.291,.503,.302,0xb59677)
  for(const y of [.473,2.732])box(x,y,1.103,.236,.127,.241,oak)
  beam(x,2.336,x+dir*.622,2.916,1.103,.139,.161,honey)
  const side=kit.frame(x,1.103,1)
  side.beam(0,2.307,.729,2.924,0,.111,.157,oak)
 }
 const end=garage&&level===8?.84:span
 box((end-span)/2,2.931,1.103,end+span+.318,.193,.228,walnut)
 if(balcony){
  gallery(kit.frame(),H,span)
  if(level===10)gallery(kit.frame(),H*2,2.461)
  return
 }
 const e=span+.348
 face([pt(-e,2.961,1.48),pt(e,2.961,1.48),pt(e,3.352,-.05),pt(-e,3.352,-.05)],roof,'wood',
  [0,0,e/1.9,0,e/1.9,.86,0,.86])
 box(0,2.901,1.482,e*2,.154,.13,oak)
 for(let i=0;i<=10;i++)kit.frame(e*(i/5-1),0,1).beam(-1.48,2.908,0,3.28,0,.129,.114,walnut)
 if(level>=4)for(const s of sides)lantern(kit.frame(),s*(span-.651),2.412,1.117)
}

// Cubierta de tablas de castaño. El mismo par de faldones, con vuelos y
// cumbrera, sirve también para las buhardillas y el frontón de la casona.
function pitch({face,pt,box,beam},half,rise,front,back,roof,small=false){
 const length=front-back,t=small?.084:.174
 for(const s of sides){
  const left=s<0?-half:0,right=s<0?0:half,y=x=>x?0:rise
  const u=length/3.8,v=Math.hypot(half,rise)/1.84
  const board=[pt(left,y(left),front),pt(right,y(right),front),pt(right,y(right),back),pt(left,y(left),back)]
  face(board,roof,'wood',[0,0,0,v,u,v,u,0])
  // El intradós oscuro se ve bajo el alero al llegar desde la calle.
  face([...board].reverse().map(([x,y,z])=>[x,y-.034,z]),walnut)
  box(s*half,-t*.47,(front+back)/2,t,t*1.25,length+.04,walnut)
  for(const z of [front,back]){
   beam(0,rise-t*.34,s*half,-t*.34,z,t*1.16,t,walnut)
   beam(0,rise+t*.08,s*half,t*.08,z,t*.31,t*1.09,honey,'detail')
  }
  const n=Math.ceil(length/.98)
  for(let i=0;i<n;i++){
   const z=front-(i+.5)*length/n
   beam(0,rise+.016,s*half,.016,z,t*.26,t*.34,oak,'detail')
  }
 }
 box(0,rise+.04,(front+back)/2,t*1.62,t,length+.28,oak)
}

function dormer(kit,{x,z,side},y,roof,paint){
 const turn=side>0?1:3,f=kit.frame(x,z,turn,y)
 const {face,pt,box,panel}=f
 for(const s of sides){
  face([pt(s*.851,0,0),pt(s*.851,1.046,0),pt(s*.851,1.046,-2.62)],oak)
  box(s*.81,.527,0,.088,1.061,.144,walnut)
 }
 face([pt(-.85,1.047,0),pt(.85,1.047,0),pt(0,1.538,0)],paint)
 panel(0,.52,0,1.7,1.05,paint)
 panel(0,.555,.025,1.17,.732,glass)
 for(const s of sides){
  box(s*.603,.555,.043,.082,.792,.084,cream)
  box(0,.555+s*.393,.053,1.365,.068,.115,honey)
 }
 box(0,.555,.048,.058,.720,.084,cream)
 box(0,.555,.058,1.17,.047,.061,cream)
 box(0,1.025,0,1.819,.141,.161,walnut)
 pitch(kit.frame(x,z,turn,y+1.052),1.031,.54,.24,-3.39,roof,true)
}

function roofline(kit,plan,wall,roof,paint){
 const {level,width,depth}=plan,X=width/2,rise=X*.46
 const profile=roofs[level-1],{top,eave,span,front,back,dormers}=profile
 const {box}=kit.frame()
 for(const turn of [0,2]){
  const {pt,face,box,panel,beam,disk}=kit.frame(0,turn?-depth:0,turn,top)
  face([pt(-X,0,0),pt(X,0,0),pt(0,rise+.05,0)],wall,'stone',[0,0,width/2.63,0,X/2.63,rise/2.63])
  box(0,0,0,width+.322,.217,.312,walnut)
  for(const s of sides){
   beam(0,rise+.021,s*X,.018,.075,.19,.199,oak)
   const column=X*.413
   box(s*column,rise*.281,.072,.159,rise*.584,.138,walnut)
   beam(s*column,.053,s*.446,rise*.86,.068,.114,.147,oak)
   if(level>=4)beam(s*column,rise*.541,s*X*.783,.035,.067,.126,.161,walnut)
  }
  box(0,rise/2,.083,.176,rise,.18,walnut)
  // Ojo de buey con lama o vidriera según el nivel.
  const high=level===10&&!turn
  const cy=rise*(high?.695:.436),r=high?.412:level>=5?.652:.502
  disk(0,cy,.184,r,walnut,24)
  disk(0,cy,.19,r-.085,honey,24)
  disk(0,cy,.194,r-.132,level>=5?glass:paint,24)
  if(level>=5){
   for(let k=0;k<4;k++)box(0,cy,.212,r*1.56,.055,.05,cream,k*Math.PI/4,'detail')
   disk(0,cy,.241,.115,brass,12)
  }else for(let i=-2;i<=2;i++)panel(0,cy+i*.112,.208,.666-i*i*.04,.051,walnut,'detail')
 }
 pitch(kit.frame(0,0,0,eave),span,profile.rise,front,back,roof)
 // Chimenea de piedra con albardilla doble y huecos contra el viento.
 const flue=(x,z)=>{
  const y=top+rise-Math.abs(x)*.46+1.267
  box(x,y-.898,z,.706,1.805,.749,0xb7a58d)
  for(let j=0;j<6;j++)box(x,y-.126-j*.226,z,.751,.204,.782,j%2?0xa48970:0xc2aa92,0,'detail')
  box(x,y,z,.865,.16,.865,walnut)
  for(const s of sides)for(const a of sides)box(x+.302*s,y+.208,z+.308*a,.137,.423,.127,0xc3ac93)
  box(x,y+.427,z,.966,.128,.974,oak)
 }
 if(level>=2)flue(-X*.491,-depth*.689)
 if(level>=9)flue(X*.49,-depth*.645)
 for(const d of dormers)dormer(kit,d,top+.188,roof,paint)
 if(level===10){
  // Mirador frontal sobre la segunda galería, con vistosas ménsulas.
  const f=kit.frame(0,0,0,top)
  pitch(f,2.822,1.256,1.64,-.074,roof)
  f.face([f.pt(-2.622,0,1.419),f.pt(2.622,0,1.419),f.pt(0,1.137,1.419)],paint)
  f.box(0,0,1.419,5.241,.163,.189,oak)
  for(const s of sides){
   f.box(s*2.347,-1.546,1.281,.161,3.126,.165,walnut)
   f.beam(0,1.108,s*2.559,0,1.46,.133,.154,honey)
   f.beam(s*2.347,-.747,s*1.715,-.032,1.281,.143,.129,oak)
  }
  for(let i=-3;i<=3;i++)f.box(i*.427,.27,1.465,.186,.186,.092,cream,Math.PI/4,'detail')
 }
}

function envelope(kit,plan,palette,floor,base,cut){
 const {width,depth,rows,level}=plan,[stone,,paint]=palette
 const height=cut?.76:H,entry=base===0,garage=plan.garage&&floor===0
 const X=width/2
 for(const side of sides){
  for(const z of [0,-depth]){
   const f=kit.frame(side*X,z,0,base)
   f.box(0,height/2,0,.209,height,.206,walnut)
   const count=cut?2:8
   for(let j=0;j<count;j++){
    const w=j%2?.279:.487,d=j%2?.472:.283
    f.box(side*(.15-w/2),j*.4+.185,(z===0?1:-1)*(.15-d/2),w,.365,d,j%2?0xc1aa8d:0xd9bf9f,0,'detail')
   }
  }
 }
 for(const turn of [0,1,2,3]){
  const front=turn===0,side=turn%2===1,span=side?depth:width
  const f=kit.frame(side?(turn===1?X:-X):0,side?-depth/2:front?0:-depth,turn,base)
  const {panel,box}=f
  function wall(left,right,low=0){
   const w=right-left,x=(left+right)/2
   panel(x,(height+low)/2,0,w,height-low,floor<0?0xd4bea5:stone,'stone')
   if(low>0)return
   // Evitar que el bordillo atraviese el terreno en las fachadas largas.
   const steps=Math.ceil(w/TILE)
   for(let i=0;i<steps;i++){
    const center=left+(i+.5)*w/steps
    box(center,.126,.012,w/steps,.379,.16,0x927c68)
    box(center,.339,.028,w/steps,.083,.167,cream)
   }
   if(cut)box(x,height,.013,w,.092,.218,oak)
   else{
    box(x,H-.069,0,w,.162,.219,walnut)
    if(floor>0)box(x,.086,.055,w,.096,.211,honey)
   }
  }
  if(front&&entry){
   wall(-X,-.9)
   if(!garage)wall(.9,X)
   if(!cut){
    wall(-.9,garage?X:.9,2.634)
    entrance(f,paint,garage)
   }
  }else wall(-span/2,span/2)
  if(cut||floor<0)continue
  if(side){
   const positions=[1.54,rows===4?3.42:4]
   if(rows>=7)positions.push(rows===7?6:6.48)
   for(const row of positions){
    const x=(row*TILE-depth/2)*(turn===1?1:-1)
    if(garage&&turn===1&&row<3)continue
    windowFrame(f,x,paint,{flowers:floor===1&&level>=7})
    // Respiraderos de la bodega tras la reja del zócalo.
    if(level>=4&&floor===0){
     panel(x,.209,.113,1.083,.186,bronze,'detail')
     for(let i=-3;i<=3;i++)panel(x+i*.135,.209,.12,.028,.193,honey,'detail')
    }
   }
  }else{
   const middle=front&&!entry,large=level>=5
   for(const s of sides){
    if(garage&&front&&s>0)continue
    const x=s*X*.653
    const tall=front&&floor===1&&level>=9
    windowFrame(f,x,paint,{front,tall,flowers:!tall&&front&&level>=2})
    if(front&&large){
     box(s*(X-.619),1.588,.06,.153,2.827,.174,walnut)
     f.beam(s*(X-.639),2.243,s*(X-1.304),3.076,.066,.132,.153,oak)
    }
   }
   if(middle)windowFrame(f,0,paint,{tall:plan.balcony,front:true,flowers:!plan.balcony})
  }
 }
}

function interior(kit,plan,floor,cut,paint){
 const {width,depth,cols,rows,level}=plan,X=width/2
 const {pt,face,box,panel}=kit.frame()
 const garage=plan.garage&&floor===0
 // Entablado a media casilla para seguir la rasante. Al garaje y la
 // bodega se les deja un pavimento de piedra con juntas a tresbolillo.
 const step=TILE/2
 for(let row=0;row<rows*2;row++)for(let col=0;col<cols*2;col++){
  const a=step*col-X,b=a+step,z=-row*step,d=z-step
  const pts=[pt(a,0,z),pt(b,0,z),pt(b,0,d),pt(a,0,d)]
  if(floor<0||garage&&row<6&&col>=cols+1){
   face(pts,floor<0?0xb5a798:0xb8b4a9,'stone',[a,z,b,z,b,d,a,d].map(v=>v/3.38))
  }else face(pts,floor===0?0xcb894e:0xe1aa70,'wood',[a/3.8,z/1.84,b/3.8,z/1.84,b/3.8,d/1.84,a/3.8,d/1.84])
 }
 // Cenefa y rombos de taracea en el eje del pasillo. El sótano conserva
 // el suelo de piedra y las dos guías pintadas delimitan la cochera.
 for(let row=0;row<rows*2;row++){
  const z=-row*step,d=z-step,c=z-step/2
  function stripe(x,w,color){
   face([pt(x-w,.014,z),pt(x+w,.014,z),pt(x+w,.014,d),pt(x-w,.014,d)],color,'inside')
  }
  for(const s of sides){
   if(garage&&row<6)stripe(2*TILE+s*1.891,.032,cream)
   if(floor>=0){
    stripe(s*.656,.041,walnut)
    stripe(s*.588,.017,cream)
   }
  }
  if(floor>=0&&row%2===0)for(const r of [.266,.195,.09]){
   const y=.023-r*.031
   face([pt(-r,y,c),pt(0,y,c+r),pt(r,y,c),pt(0,y,c-r)],r===.266?walnut:r===.195?cream:paint,'inside')
  }
 }
 if(!cut){
  face([pt(-X,H,-depth),pt(X,H,-depth),pt(X,H,0),pt(-X,H,0)],floor<0?0xb4875b:0xfee8c9,'inside')
  for(let i=1;i<rows;i++){
   const z=-i*TILE
   box(0,H-.104,z,width,.179,.168,walnut,0,'inside')
   if(i%2===1){
    box(0,H-.233,z,.343,.072,.296,bronze,0,'inside')
    box(0,H-.304,z,.266,.114,.238,0xffdb94,0,'inside')
   }
  }
 }
 const h=cut?.626:H
 for(const [x,z,u,v] of homeWalls(level,floor)){
  const cx=(x+u)/2,cz=(z+v)/2,w=Math.abs(x-u),d=Math.abs(z-v)
  box(cx,h/2,cz,w||.086,h,d||.086,floor<0?0xa2856a:0xf5dfb9,0,'inside')
  if(!cut){
   box(cx,.47,cz,w||.092,.894,d||.092,floor<0?walnut:paint,0,'inside')
   box(cx,.918,cz,w||.117,.076,d||.117,honey,0,'inside')
   const boards=Math.round((w+d)/.41)
   for(let i=1;i<boards;i++){
    const a=i/boards
    box(x+a*(u-x),.471,z+a*(v-z),w?.036:.105,.815,w?.105:.036,oak,0,'inside')
   }
  }
  for(const y of [.107,h-.059])box(cx,y,cz,w||.119,.135,d||.119,oak,0,'inside')
  for(const [a,b] of [[x,z],[u,v]]){
   if(Math.abs(a)>=X||b===-depth||b===0)continue
   box(a,h/2,b,.129,h,.124,walnut,0,'inside')
  }
 }
 if(!cut&&plan.floors.length>1){
  // Placa de escalera al fondo del pasillo, con un punto por planta.
  panel(0,1.566,-depth+.027,.819,.822,walnut,'inside')
  panel(0,1.566,-depth+.039,.754,.754,0x2d594d,'inside')
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.136,y=1.433+i*.117
   panel(x,y,-depth+.049,.157,.046,cream,'inside')
   if(i<3)panel(x+.063,y+.05,-depth+.05,.031,.123,cream,'inside')
  }
  plan.floors.forEach((v,i)=>panel((i-(plan.floors.length-1)/2)*.128,1.291,-depth+.05,.084,.08,v===floor?brass:0x789480,'inside'))
 }
}

function furnish(root,items,level,floor,slope){
 const furniture=new T.Group()
 furniture.name='Muebles'
 for(const {kind,cell,rot=0,floor:storey} of items){
  if(storey!==floor||!Object.hasOwn(roomSizes,kind)||cellError(level,floor,cell))continue
  const {x,z}=homeCell(cell),node=cabinFurnitureModel(kind)
  const size=roomSizes[kind]
  node.scale.set(Math.min(1,1.45/size.width),1,Math.min(1,.92/size.depth))
  node.rotation.y=rot*Math.PI/2
  node.position.set(x,slope(x,z),z)
  // Apoyar las patas también en la parte de la calle que baja hacia las eras.
  const tilt=new T.Vector3(slope(x-.5,z)-slope(x+.5,z),1,slope(x,z-.5)-slope(x,z+.5))
  node.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),tilt.normalize()))
  furniture.add(node)
 }
 root.add(furniture)
}

function model(plan,items,variant,floor,slope,cut,street=false){
 const root=new T.Group(),kit=homeKit(slope)
 const palette=palettes[variant%palettes.length]
 root.name=plan.name
 if(floor===null){
  for(const n of plan.floors)if(n>=0)envelope(kit,plan,palette,n,n*H,false)
  if(street)closedDoors(kit.frame(),palette[2],plan.garage)
  porch(kit,plan,palette[1])
  roofline(kit,plan,...palette)
 }else envelope(kit,plan,palette,floor,0,cut)
 interior(kit,plan,floor??0,cut,palette[2])
 kit.build(root)
 furnish(root,items,plan.level,floor??0,slope)
 return root
}

// En la maqueta se rebajan los tabiques y se retira el techo para ver
// los muebles. En primera persona se conservan las paredes y el forjado.
export function houseModel(level,items=[],variant=0,floor=null){
 return model(homePlan(level),items,variant,floor,()=>0,floor!==null)
}

// La puerta es el origen local. Muestrear sólo los vértices del pavimento
// evita consultar el relieve por cada pieza de madera y cada sillar.
function foundation(plot,plan,ground,y){
 const step=TILE/2,n=plan.cols*2,m=plan.rows*2+2
 const grid=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>{
  const p=worldPoint(plot,(i-plan.cols)*step,(2-j)*step)
  return ground(p.x,p.z)-y
 }))
 return (x,z)=>{
  const u=T.MathUtils.clamp(x/step+plan.cols,0,n),v=T.MathUtils.clamp(2-z/step,0,m)
  const i=Math.min(n-1,Math.floor(u)),j=Math.min(m-1,Math.floor(v))
  const at=row=>grid[row][i]*(1-u+i)+grid[row][i+1]*(u-i)
  return at(j)*(1-v+j)+at(j+1)*(v-j)
 }
}

export function createHomes(scene,ground=()=>0){
 const lots=new Map()
 function sync(homes){
  for(const [variant,plot] of boleaPlots.entries()){
   const home=homes?.[plot.id],old=lots.get(plot.id)
   const key=home&&JSON.stringify([home.level,home.items])
   if(old?.key===key)continue
   if(old){
    old.outside?.userData.dispose()
    old.inside?.userData.dispose()
    lots.delete(plot.id)
   }
   const plan=home&&homePlan(home.level)
   if(!plan)continue
   const {x,z,yaw}=homeFrame(plot)
   const y=ground(x,z)
   function build(floor){
    const node=model(plan,home.items??[],variant,floor,foundation(plot,plan,ground,y),false,true)
    node.position.set(x,y+threshold,z)
    node.rotation.y=yaw
    scene.add(node)
    return node
   }
   lots.set(plot.id,{plot,plan,x,z,build,key})
  }
 }
 function update(p){
  let built=false
  for(const lot of lots.values()){
   const {x,z,plot,plan}=lot,d2=(p.x-x)**2+(p.z-z)**2
   const inside=d2<256&&insideHome(p,plot,plan.level)
   if(inside){
    const floor=plan.floors.includes(p.homeFloor)?p.homeFloor:0
    if(lot.floor!==floor){
     lot.inside?.userData.dispose()
     lot.inside=lot.build(floor)
     lot.floor=floor
    }
    if(lot.outside)lot.outside.visible=false
    continue
   }
   if(lot.inside){
    lot.inside.userData.dispose()
    lot.inside=lot.floor=null
   }
   if(d2>278**2){
    if(lot.outside)lot.outside.visible=false
    continue
   }
   // Al llegar la lista completa, repartir la construcción de las casas
   // lejanas entre fotogramas. Las que rodean al jugador aparecen ya.
   if(!lot.outside){
    if(built&&d2>24**2)continue
    lot.outside=lot.build(null)
    built=true
   }
   lot.outside.visible=true
   // Desde la calle sólo se ven muebles a través de la puerta y la cochera.
   const allowed=mayEnterHome(p,plot.id)
   const front=allowed&&d2<50**2&&localPoint(plot,p.x,p.z).z> -1
   for(const node of lot.outside.children){
    if(node.name==='closed')node.visible=!allowed
    if(node.name==='detail')node.visible=d2<68**2
    if(node.name==='Muebles')node.visible=front&&d2<19**2
    if(node.name==='inside')node.visible=front
   }
  }
 }
 return {sync,update}
}
