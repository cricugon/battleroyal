import {MathUtils} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {shopFixtures} from './superDecor.js'
import {labels,sign} from './superLabels.js'
import {ceiling,entranceHalf,entranceTop} from './shared/estanco.js'

const {PI,sin,cos,atan2}=Math
const walnut=0x875338,oak=0xab754e,dark=0x513629,brass=0xc49954,paper=0xfff3d9,steel=0xa9aea9
const enamel=0xdedbc9,black=0x2a2926,wood=69,plain=71,firstPack=72

// El atlas comparte los comestibles del Súper. Cambian los letreros por
// cajetillas en filas, la lista por cristal estriado y las etiquetas por papel.
function cartons(){
 const {map,uv}=labels()
 const g=map.image.getContext('2d')
 function tile(id,fn){
  const [u,v,U,V]=uv[id],x=u*1024-2,y=v*1024-2,w=(U-u)*1024+4,h=(V-v)*1024+4
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
  g.clearRect(0,0,w,h)
  g.textAlign='center';g.textBaseline='middle'
  fn(w,h)
  g.restore()
 }
 const colours=['#a5312a','#33578e','#e1b548','#6a242e','#2f6444','#61472d','#a56a2a','#162f52','#854a43','#892330','#2d706e','#643b60']
 const packs=['Sierra','Duque','Sol','Club','Monte','Corte','Rubio','Puerto','Hojas','Rioja','Norte','Pipa']
 for(let i=0;i<12;i++)tile(firstPack+i,(w,h)=>{
  const d=w/4,c=colours[i],cream='#f2e7cb'
  for(let j=0;j<4;j++){
   g.save();g.translate(d*j,0)
   g.fillStyle=i%3===0?cream:c;g.fillRect(0,0,d,h)
   g.fillStyle=i%3===0?c:cream
   if(i%2){
    g.beginPath();g.arc(d/2,23,13,0,PI*2);g.fill()
    g.fillStyle=c;g.font='bold 22px Georgia';g.fillText(packs[i][0],d/2,24)
   }else{
    g.beginPath();g.moveTo(0,0);g.lineTo(d,0);g.lineTo(d,20);g.lineTo(d/2,13);g.lineTo(0,20);g.fill()
    g.fillStyle='#bd9a57';g.fillRect(d/2-5,20,10,10)
   }
   g.fillStyle=i%3===0?'#281918':cream;g.font='bold 14px Georgia';g.fillText(packs[i],d/2,42,d-5)
   g.fillStyle='#b79850';g.fillRect(0,52,d,2)
   g.fillStyle='#1f1611';g.fillRect(0,56,d,24)
   g.fillStyle=cream;g.fillRect(3,59,d-6,17)
   g.fillStyle='#191310';g.font='bold 8px Arial';g.fillText('Fumar',d/2,64);g.fillText('mata',d/2,72)
   g.fillStyle='#fff4';g.fillRect(2,0,2,h)
   g.fillStyle='#100a08a6';g.fillRect(d-3,0,3,h)
   g.fillStyle='#100a0833';g.fillRect(0,16,d,1)
   g.restore()
  }
 })
 const pen='"Segoe Print","Comic Sans MS",cursive'
 tile(84,(w,h)=>{
  g.fillStyle='#ead9ad';g.fillRect(0,0,w,h)
  g.fillStyle='#452621';g.font='bold 42px '+pen;g.fillText('Privado',w/2,h/2,w-15)
  g.fillRect(8,h-12,w-16,2)
 })
 tile(87,(w,h)=>{
  g.fillStyle='#eecea2';g.fillRect(0,0,w,h)
  g.fillStyle='#4d3626';g.font='bold 28px '+pen;g.fillText('No se fía',w/2,h/2,w-15)
 })
 for(let i=0;i<32;i++)tile(sign.price+i,(w,h)=>{
  g.fillStyle=i%5?'#fff5d5':'#ffd691';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2);g.rotate(sin(i)*.08)
  g.fillStyle=i%3?'#1e2b51':'#692317';g.font='bold italic 19px '+pen
  g.fillText((i*3%7+1)+','+['25','50','95','30'][i%4]+'€',0,1,w-6)
 })
 tile(sign.list,(w,h)=>{
  const bloom=g.createLinearGradient(0,0,30,h)
  bloom.addColorStop(0,'#706c52');bloom.addColorStop(.38,'#d0bfa1')
  bloom.addColorStop(.73,'#867d6a');bloom.addColorStop(1,'#686459')
  g.fillStyle=bloom;g.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=5){
   g.fillStyle='#30251352';g.fillRect(x,0,2,h)
   g.fillStyle='#fffbd790';g.fillRect(x+2,0,1,h)
  }
 })
 return {map,uv}
}

function room(frame){
 const {box}=frame(0,0)
 // La medianera de Mayor sólo permite ensanchar el local al fondo.
 const wall=0xbaa582
 box(-.22,ceiling,-3.99,4.96,.06,7.77,wall,wood)
 box(3.78,ceiling,-6.39,3.04,.06,2.93,wall,wood)
 box(-2.72,1.33,-3.98,.04,2.66,7.78,wall)
 box(2.28,1.33,-2.53,.04,2.66,4.82,wall)
 box(3.78,1.33,-4.91,3.04,2.66,.04,wall)
 box(5.32,1.33,-6.39,.04,2.66,2.93,wall)
 box(1.30,1.33,-7.87,8,2.66,.04,wall)
 box(-1.83,1.33,-3.80,1.75,2.66,.04,wall)
 box(-.99,1.33,-3.80,.08,2.66,2.35,walnut,wood)
 box(-.34,1.33,-4.95,1.38,2.66,.06,wall)
 for(const [a,b] of [[-2.7,-entranceHalf],[entranceHalf,2.26]])box((a+b)/2,1.33,-.105,b-a,2.66,.05,wall)
 box(0,(ceiling+entranceTop)/2,-.105,entranceHalf*2,ceiling-entranceTop,.05,walnut,wood)
 // Viguetas vistas y pequeñas tulipas de opalina, sin iluminación dinámica.
 for(const z of [-.22,-2.78,-4.81,-7.68])box(-.22,2.58,z,4.97,.115,.145,dark,wood)
 for(const [x,z] of [[-.35,-1.62],[.64,-4.02],[2.16,-6.45]]){
  const lamp=frame(x,z)
  lamp.round(0,2.41,0,.165,.165,[[0,.54,0xffefb5],[.055,.94,0xffedb5],[.12,.84,0x64503b],[.155,.37,brass],[.22,.37,brass]],plain,12)
  lamp.box(0,2.41,0,.17,.004,.17,0xffe6a3)
 }
}

function door({box,card,round,pane},glass){
 const w=.95
 box(0,1.085,.024,w,2.17,.055,walnut,wood)
 for(const s of [-1,1])box(s*w/2,1.10,.038,.086,2.20,.073,dark,wood)
 box(0,2.185,.04,w+.13,.088,.08,dark,wood)
 for(const [y,h] of [[.453,.67],[1.458,1.155]]){
  box(0,y,.057,.744,h,.018,dark,wood)
  if(glass&&y>1){
   card(0,y,.068,.69,h-.05,paper,sign.list)
   pane(0,y-h/2,.07,.69,y+h/2,.07,.38)
   box(0,y,.079,.047,h,.026,walnut,wood)
   box(0,y+.116,.079,.74,.048,.026,walnut,wood)
  }else box(0,y,.065,.66,h-.089,.02,oak,wood)
 }
 if(!glass)card(0,1.55,.078,.318,.119,paper,84)
 box(.40,.996,.082,.059,.172,.028,brass)
 round(.397,.961,.119,.036,.034,[[0,.65,brass],[.035,1,brass],[.07,.65,brass]],plain)
}

function cabinet(f,width,n,depth,base=.07,h=2.36){
 const {box,shadow}=f,d=depth,w=width
 box(0,h/2,-d+.012,w,h,.024,dark,wood,.64)
 const step=(h-base)/n
 for(let k=0;k<=n;k++){
  const y=base+k*step
  box(0,y,-d/2,w,.033,d,walnut,wood)
  box(0,y,.009,w,.046,.023,oak,wood)
 }
 for(const s of [-1,1])box(s*(w/2-.022),h/2,-d/2,.045,h,d+.06,walnut,wood)
 box(0,h+.033,-d/2,w+.044,.053,d+.07,oak,wood)
 shadow(0,0,w*1.35,.76,.62)
 return step
}

function tobacco(f,w,index){
 const {box,card}=f,base=.75,pitch=cabinet(f,w,10,.255,base)
 box(0,.37,-.102,w-.09,.71,.22,walnut,wood)
 for(let i=0;i<4;i++){
  const x=(i-1.5)*(w-.094)/4
  box(x,.39,.01,(w-.12)/4,.61,.038,dark,wood)
  box(x,.39,.03,(w-.20)/4,.576,.018,oak,wood)
  box(x,.58,.051,.056,.028,.031,brass)
 }
 for(let i=0;i<10;i++){
  const y=base+i*pitch,packs=Math.floor((w-.08)/.25),span=(w-.08)/packs
  for(let j=0;j<packs;j++){
   const k=i*7+j+index
   const x=(j-(packs-1)/2)*span,b=.099+(k%4)*.009,z=-.023-.009*cos(k)
   box(x,y+b/2+.017,z-.084,span-.005,b,.166,0xbca37f,wood)
   card(x,y+b/2+.017,z,span-.005,b,0xffffff,firstPack+(i*3+j+index)%12)
   if(k%3===1)card(x,y,.024,.094,.047,paper,sign.price+k%32)
  }
 }
}

function groceries(f,w,d,cold){
 const {box,card,product,pane}=f,base=.16
 const types=cold?[40,42,44,36,32,40]:[16,20,8,24,28,2,4]
 const n=types.length,step=cabinet(f,w,n,d,base,2.16)
 if(cold)box(0,1.10,-d+.04,w-.08,2.06,.04,0xa5aaa0)
 for(let i=0;i<n;i++){
  const y=base+i*step+.02,m=Math.floor((w-.08)/(cold?.128:.157)),span=(w-.08)/m
  for(let j=0;j<m;j++){
   const x=(j-(m-1)/2)*span,id=types[i]+Math.floor(j/3)%4
   const height=step*(.76+.08*sin(i+j))
   product(x,y,-.101,span*.894,height,.149,id,.79)
   if(j%3===0)card(x+.049,y-.023,.022,.119,.056,paper,sign.price+(i*4+j)%32)
  }
 }
 if(!cold)return
 box(0,2.216,-d/2,w,.17,d+.03,enamel)
 box(0,.083,-d/2,w,.156,d+.03,steel)
 for(let k=0;k<2;k++){
  const x=(k-.5)*w/2
  for(const s of [-1,1])box(x+s*(w/4-.028),1.12,.048,.056,1.984,.065,enamel)
  pane(x,.136,.047,w/2-.09,2.118,.047,.43)
  box(x-Math.sign(x)*(w*.25-.106),1.08,.087,.038,.586,.062,black)
  card(x,2.214,.019,w*.43,.078,black,sign.grill)
 }
}

function display(f,w,n){
 const {box,pane,card,round,shadow}=f
 const d=.55
 shadow(0,0,w*1.18,.76)
 box(0,.255,-d/2,w,.494,d,walnut,wood)
 for(let j=0;j<n;j++){
  const x=(j-(n-1)/2)*w/n
  box(x,.27,.005,w/n-.075,.321,.018,dark,wood)
  box(x,.27,.016,w/n-.119,.277,.012,oak,wood)
  for(let k=0;k<3;k++){
   const y=.53+.153*k
   const colours=[0x983023,0xd18d32,0x2d705a,0x285588,0xf5dbc3]
   for(let i=0;i<5;i++){
    const u=x+(i-2)*w/n*.16
    if(k===1){
     const c=colours[(i+j*3)%5]
     box(u,y+.048,-.072,.053,.095,.028,c)
     box(u,y+.105,-.072,.054,.023,.03,steel)
     box(u-.017,y+.119,-.072,.019,.01,.024,black)
    }else{
     box(u,y+.044,-.111,w/n*.152,.087,.14,0xb68c4f)
     card(u,y+.044,-.039,w/n*.152,.087,paper,firstPack+(j*4+k+i)%12)
    }
   }
   card(x,y-.009,-.007,.115,.051,paper,sign.price+(k+j*3)%32)
  }
 }
 for(let i=0;i<=n;i++)box((i/n-.5)*(w-.04),.754,-d/2,.044,.52,d,walnut,wood)
 for(const y of [.507,.66,.813,1.01])box(0,y,-d/2,w,.022,d,oak,wood)
 box(0,.71,-d+.025,w,.52,.039,dark,wood)
 pane(0,.51,.008,w,.997,.008,.42)
 pane(0,1.043,.021,w,1.043,-d,.42)
 for(const z of [.004,-d+.012]){
  box(0,1.016,z,w+.023,.064,.045,walnut,wood)
  box(0,1.031,z+.025,w+.023,.008,.005,brass)
 }
 if(n===4){
  // Bandeja de puros con vitolas de papel sobre el vidrio.
  box(-.68,1.066,-.26,.36,.039,.235,oak,wood)
  for(let i=0;i<11;i++){
   const x=-.82+i*.028
   box(x,1.095,-.26,.025,.023,.177,i%2?0x804127:0x9b5630)
   box(x,1.095,-.215,.026,.025,.031,brass)
  }
  box(-.68,1.142,-.372,.36,.156,.016,walnut,wood)
  card(-.68,1.142,-.363,.31,.126,paper,firstPack+4)
 }else{
  // Caja de teclas, rollo de recibos y talonario.
  box(-.315,1.119,-.302,.394,.153,.327,black)
  box(-.315,1.204,-.362,.374,.108,.174,steel)
  card(-.315,1.20,-.272,.29,.081,paper,sign.scale)
  round(-.315,1.253,-.36,.063,.036,[[0,1,enamel],[.067,1,enamel]],plain)
  box(.163,1.068,-.204,.23,.039,.296,paper)
  box(.123,1.093,-.206,.012,.013,.172,0x223264)
  card(-.315,1.115,-.137,.20,.08,paper,87)
 }
}

// Las dos lejas del almacén se ven de canto desde el despacho. Las cajas
// apiladas, rollos de cable y latas de pintura quedan fuera del paso.
function hardware(f,w,seed){
 const {box,card}=f,pitch=cabinet(f,w,6,.29)
 const n=Math.floor(w/.29)
 const span=(w-.11)/n
 for(let i=0;i<6;i++)for(let j=0;j<n;j++){
  const x=(j-(n-1)/2)*span,y=.089+i*pitch,k=(i*5+j+seed)%13
  const h=.216+.05*cos(i+j)
  if(k<6){
   box(x,y+h/2,-.159,span-.014,h,.246,k%2?0xaf7950:0xc79563,wood)
   card(x,y+h/2,-.034,.044,h,0xd7b978)
   card(x+.05,y+.062,-.031,.109,.059,paper,sign.price+(k+i)%32)
  }else{
   const tag=k<9?sign.coil+i%5:k<12?sign.paint+j%4:sign.batteries
   box(x,y+.138,-.17,span*.87,.274,.214,0x745543)
   card(x,y+.138,-.061,span*.87,.274,paper,tag)
  }
 }
}

// Blísteres colgados en los costados de las lejas y sobre la caja.
function hooks({box,card},w,columns){
 const step=w/columns
 box(0,1.763,0,w,1.30,.034,walnut,wood)
 for(let row=0;row<4;row++){
  const y=1.315+row*.296
  for(let i=0;i<columns;i++){
   const x=(i-(columns-1)/2)*step
   box(x,y+.122,.066,.015,.017,.106,brass)
   box(x,y,.045,step*.78,.227,.043,black)
   const tag=(i+row)%3?sign.coil+(i*3+row)%5:sign.batteries
   card(x,y,.068,step*.78,.225,paper,tag)
   if(i===row%columns)card(x+.041,y-.094,.07,.092,.043,paper,sign.price+row+i)
  }
 }
}

function estanquero(group){
 const actor=makeAvatar({body:0,skin:1,hair:2,hairColor:5,outfit:'estanquero'})
 actor.name='Estanquero'
 actor.position.set(1.606,.012,-1.575)
 actor.scale.set(.91,1.074,.89)
 actor.children[0].castShadow=false
 group.add(actor)
 const {pose,joints:b}=actor.userData
 return (t,x,z,talking)=>{
  const look=MathUtils.clamp(atan2(z-actor.position.z,actor.position.x-x),-.98,1.23)
  const beat=talking?sin(t*5.2):0
  actor.rotation.y=-PI/2+.32*look
  pose(0,0,0,{player:true,time:t,speed:0})
  b.Spine.rotateX(.062+.02*beat)
  b.Spine2.rotateY(.14*look)
  b.Head.rotateY(.54*look+.038*sin(1.37*t))
  b.Head.rotateX(.015+.062*beat+.024*cos(2*t))
  for(const s of ['R','L']){
   b[s+'_UpperArm'].rotateX(-.32-.09*beat)
   b[s+'_Forearm'].rotateX(s==='R'?-.71-.21*beat:-.95+.086*sin(2*t))
   b[s+'_Hand'].rotateX(.034+.18*beat)
   b[s+'MouthCorner'].position.y+=.003+(talking?.004*sin(t*24):0)
  }
 }
}

export function prepareEstanco(group){
 // La trastienda recibe menos luz que la entrada y los pies de los
 // armarios quedan en sombra. Se calcula sólo al construir los dos lotes.
 const shade=(x,y,z)=>Math.max(.19,.89+.064*z-.031*Math.abs(x)-.096*(y-1.54)**2)
 const {frame,finish}=shopFixtures(group,cartons(),'Estanco',shade)
 room(frame)
 door(frame(-1.54,-3.78),false)
 door(frame(-.34,-4.92),true)
 groceries(frame(-2.28,-.89,PI/2),1.44,.42,false)
 groceries(frame(-2.11,-2.65,PI/2),1.99,.59,true)
 groceries(frame(-1.54,-.54,PI),1.38,.41,false)
 tobacco(frame(1.996,-1.202,-PI/2),2.065,0)
 tobacco(frame(1.996,-3.30,-PI/2),2.07,5)
 hooks(frame(1.425,-.15,PI),1.015,4)
 display(frame(.78,-1.661,-PI/2),2.974,4)
 display(frame(-.10,-2.64),1.76,3)
 hardware(frame(2.78,-7.55),4.97,1)
 for(const [i,x] of [.57,1.82,3.08].entries()){
  hardware(frame(x,-6.14,PI/2),2.13,i*3)
  hardware(frame(x+.58,-6.14,-PI/2),2.13,4+i*3)
  hooks(frame(x+.29,-5.055),.56,2)
 }
 hardware(frame(4.99,-6.14,-PI/2),2.13,11)
 finish()
 let tick
 return (...args)=>{tick??=estanquero(group);tick(...args)}
}
