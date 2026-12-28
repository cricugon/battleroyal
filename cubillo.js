import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {prng} from './world.js'
import {tarmac,grassMap,gravelMap} from './surfaces.js'
import {ruralGrove} from './foliage.js'
import {makeCar} from './vehicles.js'
import {makeVespino} from './vespinoModel.js'
import {makeAvatar} from './online/avatarModel.js'
import {cubillo,forecourtCars,exhibits,workshopWalls,mechanic} from './shared/cubillo.js'

const {sin,cos,PI}=Math
const black=0x1d2125,glass=0x354858,chrome=0xbcc4c5,white=0xf0ede5,blue=0x1c5298,red=0xb33526,iron=0x454947
// Los detalles fijos, incluidas las herramientas, se agrupan por geometría.
function kit(root){
 const bins=new Map(),tmp=new T.Object3D(),color=new T.Color()
 function shape(geo,lit=false){
  const items=[]
  bins.set(geo,{items,lit})
  return (x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>items.push({x,y,z,w,h,d,c,ry,rx,rz})
 }
 const box=shape(new T.BoxGeometry()),cyl=shape(new T.CylinderGeometry(.5,.5,1,16))
 const bulb=shape(new T.BoxGeometry(),true),rock=shape(new T.DodecahedronGeometry(.5)),shade=shape(new T.CircleGeometry(.5,16))
 function build(){
  for(const [geo,{items,lit}] of bins){
   const m=new T.InstancedMesh(geo,lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial(),items.length)
   items.forEach(({x,y,z,w,h,d,c,ry,rx,rz},i)=>{
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d)
    tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);m.setColorAt(i,color.set(c))
   })
   m.castShadow=!lit&&geo.type!=='CircleGeometry'
   m.receiveShadow=true
   root.add(m)
  }
 }
 function plane(x,y,z,w,d,s,map,color){
  const g=new T.PlaneGeometry(w,d),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/s,uv.getY(i)*d/s)
  const o=new T.Mesh(g,new T.MeshStandardMaterial({map,color}))
  o.position.set(x,y,z);o.rotation.x=-PI/2;o.receiveShadow=true
  root.add(o)
 }
 function panel(x,y,z,w,h,paint,ry=0){
  const map=texture(canvas(1024,Math.max(80,Math.round(1024*h/w)),(g,w,h)=>{
   g.textAlign='center';g.textBaseline='middle'
   paint(g,w,h)
  }),false)
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  o.rotation.y=ry;o.position.set(x,y,z);root.add(o)
 }
 function sign(x,y,z,w,h,label,fg,bg,ry=0){
  panel(x,y,z,w,h,(g,u,v)=>{
   g.fillStyle=bg;g.fillRect(0,0,u,v);g.strokeStyle=fg;g.lineWidth=7;g.strokeRect(12,12,u-24,v-24)
   g.font='900 '+v*.61+'px Arial';g.fillStyle=fg;g.fillText(label,u/2,v*.55,u-70)
  },ry)
 }
 function park(model,x,y,z,yaw=0){
  model.position.set(x,y,z);model.rotation.y=yaw;root.add(model)
 }
 return {box,cyl,bulb,rock,shade,plane,panel,sign,park,build}
}

function avenue(root,{box,cyl,rock,plane,sign,panel},rand){
 // La pendiente arranca detrás de la explanada y deja un corte en la carretera.
 const land=new T.PlaneGeometry(460,360,76,60).rotateX(-PI/2)
 const {position,uv}=land.attributes
 const height=(x,z)=>Math.max(0,Math.abs(z)-56,Math.min(Math.abs(x)-105,Math.abs(z-31)-14))*(.23+.065*cos(.06*x+.027*z)+.055*sin(.09*z))-.085
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i)
  position.setY(i,height(x,z));uv.setXY(i,x/9,z/9)
 }
 land.computeVertexNormals()
 const ground=new T.Mesh(land,new T.MeshStandardMaterial({map:grassMap,color:0x9baa69}))
 ground.receiveShadow=true;root.add(ground)
 const trees=[]
 function tree(x,z,tall=true){trees.push([x,height(x,z)-.1,z,2.4+rand()*2.2,tall?4:0,false])}
 for(let i=0;i<190;i++){
  const x=rand()*318-159,z=(i%2?1:-1)*(57+rand()*64)
  tree(x,z,i%3!==0)
 }
 for(let x=-90;x<=88;x+=4.5)tree(x,-51-rand()*6,true)
 for(const x of [-84,-77,-69,-59,-49,-41,-34,32,44,53,64,76,88])tree(x,54)
 for(const x of [-46,56,70,83])tree(x,-16,false)
 ruralGrove(root,trees,12945)
 for(let i=0;i<110;i++){
  const x=rand()*268-134,z=(i%2?1:-1)*(56+rand()*20)
  rock(x,height(x,z),z,1+rand()*4,1.3+rand()*2,1.8+rand(),i%3?0x62753f:0x8c806e,rand(),rand())
 }
 plane(0,-.01,-9,195,66,8,tarmac,0xf1dfd0)
 plane(0,-.008,47,190,17,7,gravelMap,0xf4eee1)
 plane(0,-.004,31,440,14,7,tarmac,0x939598)
 for(const z of [25,37])box(0,.002,z,408,.005,.14,white)
 for(let x=-170;x<175;x+=10)box(x,.002,31,3.8,.005,.15,white)
 for(let x=-94;x<95;x+=5){
  if(x> -23&&x<26)continue
  box(x,.002,24.5,2,.005,.15,white)
  if(x%2===0)continue
  cyl(x,.4,23.5,.15,.8,.15,0x287a68)
  for(const y of [.5,.65])cyl(x,y,23.5,.16,.06,.16,white)
 }
 for(const a of [-1,1]){
  const x=52*a,z=31+3*a
  box(x,.004,z,4,.008,.23,white)
  for(const b of [-1,1])box(x+a*2,.004,z+.34*b,1.85,.008,.22,white,.4*a*b)
  for(const side of [-1,1]){
   box(a*133,.62,31+side*7.5,70,.34,.12,chrome)
   for(let i=98;i<166;i+=4)box(i*a,.35,31+side*7.5,.14,.7,.13,iron)
  }
  box(a*90,1.4,31-7.5*a,.12,2.8,.12,iron)
  sign(a*90,2.38,31-7.5*a,3.9,.86,'EL CUBILLO','#1e2630','#efece2',-a*PI/2)
 }
 for(const x of [-89,-79,-66,-44,24,44,69,87]){
  cyl(x,3.5,39,.2,7,.2,0xa69b88)
  box(x,7,38.2,.085,.085,1.75,chrome)
  box(x,6.9,37.54,.33,.15,.79,iron)
 }
 const poles=[-90,-50,-15,21,76]
 poles.forEach((x,i)=>{
  cyl(x,4,22,.22,8,.22,0x78604a)
  if(i)for(const y of [7.4,7.9])box((x+poles[i-1])/2,y,22,x-poles[i-1],.031,.031,black)
 })
 for(const x of [-1,9])box(x,1.5,51,.1,3,.1,iron)
 sign(4,2.45,51,10.25,1.38,'VEGA DEL CUBILLO   ↑','#fff','#32593b',PI)
 for(const [x,z] of [[-90,-11],[-56,9]]){
  box(x,2.39,z,5.08,.14,2.3,white)
  box(x,1.2,z-.96,5,2.35,.1,x===-90?white:glass)
  for(const a of [-1,1])box(x+2.42*a,1.2,z,.13,2.4,2,white)
  box(x,.57,z-.3,3.6,.12,.58,0x77412c)
  for(const a of [-1,1])box(x+1.6*a,.27,z-.3,.1,.54,.52,iron)
 }
 sign(-90,2.29,-9.8,4.7,.45,'Castilla-La Mancha','#fff','#314861')
 cyl(-53,.59,9,.72,1.17,.72,0x326c8e)
}

function roadsideInn({box,cyl,sign,panel},rand){
 const clay=0xa54d33,brick=0x9b6244,plaster=0xc58b66,tile=0x9b4a32
 function roof(x,y,z,w,d){
  box(x,y,z,w,.16,d,tile)
  for(let i=-w/2;i<w/2;i+=.22)cyl(x+i,y+.07,z,.18,d+.18,.18,clay,0,PI/2)
  box(x,y-.22,z+d/2,w,.13,.16,0xe1b789)
 }
 function win(x,y,z,w,h){
  box(x,y,z,w+.42,h+.42,.23,0xdaba94)
  box(x,y,z+.09,w+.17,h+.17,.18,0x56372b)
  box(x,y,z+.19,w,h,.03,glass)
  box(x,y,z+.24,.08,h,.06,0x674330)
  const drop=h*.19+rand()*.91
  box(x,y+h/2-drop/2,z+.23,w,drop,.055,0x847460)
  for(let i=.03;i<drop;i+=.077)box(x,y+h/2-i,z+.264,w,.018,.02,0x605347)
 }
 box(-63,1.9,-21,23,3.8,14,brick)
 box(-63,5.44,-21,23,3.36,14,plaster)
 box(-71.1,8.76,-21,6.8,3.29,14,plaster)
 roof(-71.1,10.43,-21,7.15,14.4);roof(-59.6,7.15,-21,16.55,14.4)
 box(-63,3.65,-13.75,23,.32,.72,tile)
 for(const x of [-72,-68,-63,-58,-54])win(x,1.55,-14,2.52,2.89)
 for(const x of [-71.5,-66,-63,-59.8,-56,-53.4])win(x,5.58,-14,x< -70?3.4:1.55,1.64)
 win(-71.1,8.92,-14,3.05,1.61)
 for(const [x,y] of [[-73,7.78],[-69,4.46],[-67,4.4],[-64.4,4.32],[-61.55,4.84],[-58.47,4.36]]){
  box(x,y,-13.54,.9,.57,.45,white)
  cyl(x-.14,y,-13.3,.46,.05,.46,iron,0,PI/2)
  for(let i=0;i<7;i++)box(x-.14,y-.173+.06*i,-13.264,.43,.018,.02,chrome)
 }
 box(-45.5,1.75,-22,11.6,3.5,12,plaster)
 roof(-45.5,3.58,-22,11.95,12.41)
 for(const x of [-49,-45.5,-42])win(x,1.63,-16,2.4,2.4)
 panel(-59.8,3.74,-13.28,7.75,.71,(g,w,h)=>{
  g.fillStyle='#a12b24';g.fillRect(0,0,w,h)
  g.fillStyle='#f8edd8';g.fillRect(132,0,w-264,h)
  g.fillStyle='#1c272c';g.font='800 61px monospace';g.fillText('HOSTAL LA VEGA',w*.5,h*.56,685)
  g.fillStyle='#fff';g.font='italic 31px Georgia';for(const x of [65,w-65])g.fillText('La Vega',x,h*.52)
 })
 sign(-63,3.2,-11.08,4.67,.66,'HOSTAL  •  RESTAURANTE   LA VEGA','#2a2320','#f2e9dc')
 box(-63,1.32,-11.4,4.7,2.64,.55,brick)
 panel(-63,1.69,-11.1,4.6,2.05,(g,w,h)=>{
  g.fillStyle='#f2cb36';g.fillRect(0,0,w,h)
  g.fillStyle='#3c2616';g.font='bold italic 62px Georgia';g.fillText('Menú del día    “La Vega”',512,51)
  for(const [i,rows] of [['PRIMEROS','Migas ruleras','Gazpacho','Ensalada de la casa','Judías pintas','Pisto manchego','Paella'],['SEGUNDOS','Lomo de orza','Cordero al ajo','Chuletas a la brasa','Merluza','Manitas','Solomillo'],['POSTRES','Flan casero','Fruta de temporada','Natillas','Arroz con leche','Tarta de queso','Helados']].entries()){
   const x=172+i*340
   g.fillStyle='#7d2814';g.fillRect(x-151,108,302,46);g.fillStyle='white';g.font='bold 30px Arial'
   g.fillText(rows[0],x,133)
   g.fillStyle='#33271a';g.font='28px Georgia'
   rows.slice(1).forEach((line,j)=>g.fillText(line,x,186+j*44,295))
  }
 })
 for(const x of [-78.4,-70.6,-55.65]){
  for(const a of [-1,1])box(x+a*3.86,1.49,-6.84,.086,2.98,.09,black)
  box(x,3.19,-10.16,7.88,.11,6.97,0x202c3e,0,.074)
  for(let i=-3;i<=3;i++)box(x+1.12*i,3.255,-10.16,.031,.033,6.94,chrome,0,.074)
  for(let i=-3;i<=3;i++)box(x,3.26-i*.077,-10.16+i*1.04,7.89,.035,.04,chrome)
 }
 for(const x of [-81,-78,-75,-70,-67])for(const z of [-8.4,-11.5]){
  box(x,.84,z,1.4,.09,.9,0x9c4941)
  cyl(x,.4,z,.115,.8,.115,black)
  for(const a of [-1,1]){
   box(x,.79,z+a*.98,.62,.62,.06,0x58372d)
   box(x,.49,z+a*.76,.61,.082,.55,0x58372d)
   for(const b of [-1,1])box(x+b*.25,.24,z+a*.76,.05,.48,.06,black)
  }
 }
 for(const x of [-82,-81.4,-80.8])for(let i=0;i<5;i++){
  box(x,.15+.312*i,-12.4,.58,.29,.45,red)
  box(x,.22+.312*i,-12.16,.19,.06,.02,black)
 }
 box(-56,1.24,-9.6,4.4,2.5,3.3,blue)
 for(const x of [-58.18,-56,-53.81])box(x,1.27,-7.95,.09,2.55,.09,white)
 box(-56,2.54,-9.6,4.55,.12,3.43,white)
}

// Rotulación pintada para la nave, sin los datos del anuncio.
function garageBadge(g,w,h){
 const fill=g.createLinearGradient(0,0,0,h)
 fill.addColorStop(0,'#1c2a3c');fill.addColorStop(1,'#070d17');g.fillStyle=fill;g.fillRect(0,0,w,h)
 g.strokeStyle='#4e8ccf';g.lineWidth=7;g.strokeRect(7,7,w-14,h-14)
 g.save();g.translate(220,h*.5)
 g.lineWidth=10;g.strokeStyle='#adbed0';g.beginPath();g.arc(0,0,h*.39,0,PI*2);g.stroke()
 g.lineWidth=4;g.beginPath();g.arc(0,0,h*.356,PI*.96,PI*2);g.stroke()
 g.beginPath();g.moveTo(-145,-66);g.quadraticCurveTo(-40,-132,117,-86);g.lineTo(156,-86);g.stroke()
 g.transform(1,0,-.27,.85,0,0)
 g.font='900 200px Arial';g.lineWidth=8;g.strokeStyle='#101522'
 for(const [x,a,b] of [[-66,'#ffffff','#777f8b'],[66,'#41abff','#0754be']]){
  const paint=g.createLinearGradient(0,-71,0,95);paint.addColorStop(0,a);paint.addColorStop(1,b)
  g.fillStyle=paint;g.strokeText('G',x,18);g.fillText('G',x,18)
 }
 g.restore()
 g.fillStyle='#fff';g.font='bold 44px Arial';g.fillText('T A L L E R',699,h*.221)
 g.font='italic 900 138px Arial';g.fillText('GARCÍA',697,h*.509,555)
 g.fillStyle='#3494ed';g.font='italic 900 72px Arial';g.fillText('G O N Z Á L E Z',695,h*.779,553)
}

function garage({box,cyl,bulb,plane,sign,panel},rand){
 plane(0,.001,-34,44,20,4,tarmac,0xdedce0)
 // Pórticos de acero, zócalo de cobalto, tres portones enrollados.
 for(const [x,z,w,d] of workshopWalls){
  box(x,.66,z,w,1.32,d,blue)
  box(x,3.21,z,w,3.78,d,white)
 }
 box(0,4.76,-24,44,.69,.32,white)
 for(const x of [-10,7,19]){
  box(x,1.98,-23.8,2.52,1.91,.15,blue)
  box(x,2,-23.71,2.1,1.45,.05,glass)
  for(let i=-5;i<=5;i++)box(x+i*.19,2,-23.62,.038,1.48,.06,iron)
 }
 for(const [x,w] of [[-15.5,5],[-1.5,11],[13,6]]){
  box(x,4.38,-23.8,w,.74,.36,0x59604d)
  for(let i=0;i<8;i++)box(x,4.03+i*.09,-23.59,w,.024,.08,0x44483d)
  for(const a of [-1,1]){
   const b=x+a*(w*.5+.09)
   box(b,2.1,-23.88,.18,4.2,.38,iron)
   for(let j=0;j<5;j++)box(b,.2+.31*j,-23.68,.176,.153,.045,0xffbb33)
  }
 }
 for(const side of [-1,1]){
  const z=-34+5.23*side
  box(0,5.84,z,44.84,.19,10.77,0x828381,0,side*.15)
  for(let i=-22;i<=22;i+=.31)cyl(i,5.94,z,.092,10.76,.092,0x969592,0,PI/2+side*.15)
  for(const x of [-21.9,21.9])box(x,5.38,z,.28,.84,10.58,white,0,side*.08)
 }
 for(const x of [-21,-13,-7,4,10,16,21]){
  box(x,4.88,-34,.16,.23,19.92,iron)
  box(x,5.61,-34,.14,1.38,.14,iron)
  for(const side of [-1,1])box(x,5.38,-34+side*2.7,.1,.1,5.57,iron,0,.24*side)
 }
 for(const z of [-29,-35,-40])for(let x=-18;x<=18;x+=6){
  box(x,4.73,z,2.92,.1,.42,iron)
  for(const a of [-1,1])bulb(x,4.66,z+a*.111,2.68,.052,.09,0xfffae6)
 }
 panel(-1.5,5.43,-23.43,7.44,2.65,garageBadge)
 panel(-.7,3.34,-43.8,4.76,1.69,garageBadge)
 for(const [x,w,c] of [[-27,10,iron],[30,16,white]]){
  box(x,2.16,-33,w,4.32,17,c)
  box(x,4.4,-33,w+.36,.17,17.42,0x71777a)
  if(x>0)box(x,.68,-24.48,w,1.36,.1,blue)
 }
 for(const x of [25,30,35]){
  box(x,2.35,-24.46,4.54,1.99,.19,chrome)
  box(x,2.35,-24.34,4.41,1.8,.07,glass)
  box(x,2.35,-24.27,.06,1.82,.12,white)
 }
 for(let i=0;i<56;i++)box(-31.5+i*.16,2,-24.44,.09,4,.09,black)
 for(const x of [-16,-8,6,14]){
  const color=x<0?0xa51f23:blue
  for(const a of [-1,1])box(x+a*3.13,1.39,-42.92,.09,2.79,1.4,color)
  for(let i=0;i<4;i++){
   const y=.12+i*.78
   box(x,y,-42.92,6.32,.08,1.33,iron)
   for(let j=0;j<9;j++){
    const u=x-2.67+j*.648
    if(i===3||rand()<.48){
     box(u,y+.28,-42.62,.39,.5,.36,[red,0x254058,0xf2bd30,white][Math.floor(rand()*4)])
     cyl(u-.11,y+.55,-42.62,.13,.106,.13,black)
     box(u,y+.25,-42.43,.28,.17,.025,white)
    }else{
     box(u,y+.32,-42.7,.59,.56,.67,0xb5874b)
     box(u,y+.32,-42.35,.094,.55,.02,0xd4af77)
    }
   }
  }
 }
 // Mesa de trabajo con tablero de llaves y cajonera de taller.
 box(-.6,.98,-38.5,6.03,.13,.97,0xaa7952)
 for(const x of [-3.32,2.12])box(x,.47,-38.5,.117,.94,.87,iron)
 box(-.6,1.71,-38.84,5.72,1.35,.135,0x394550)
 for(let i=0;i<17;i++){
  const x=-3.13+i*.31,y=1.44+rand()*.32
  cyl(x,y,-38.725,.055,2.1-y,.055,chrome)
  cyl(x,y/2+1.05,-38.72,.126,.071,.126,chrome,0,PI/2)
  cyl(x,1.5*y-1.05,-38.72,.066,.136,.066,i%2?red:chrome)
 }
 for(const x of [-2,1,5]){
  box(x,.52,-38.47,1.23,.99,.84,red)
  for(let i=0;i<5;i++){
   box(x,.16+.188*i,-38.039,1.08,.16,.047,0x982224)
   box(x,.19+.188*i,-38.011,.75,.027,.035,chrome)
  }
  for(const a of [-1,1])cyl(x+a*.49,.105,-38.47,.16,.095,.16,black,0,0,PI/2)
 }
 for(let i=0;i<12;i++)for(let j=0;j<=i%5+1;j++){
  const x=i<6?-21:21,z=-38.7+(i%6)*1.62
  cyl(x,.185+.354*j,z,1.34,.344,1.34,black)
  cyl(x,.358+.354*j,z,.76,.018,.76,0x090c10)
 }
 for(let i=0;i<4;i++)cyl(-10.8,.165+.329*i,-27.1,1.2,.319,1.2,black)
 for(const x of [-17.2,-12.4,-10.42,-6.18,10.76,15.46])box(x,.006,-33,.107,.009,14.4,0xe6b143)
 sign(-10.17,3.58,-24.18,4.34,.64,'MECÁNICA','#fff','#174780',PI)
 sign(7.05,3.58,-24.18,4.1,.64,'NEUMÁTICOS','#fff','#174780',PI)
}

function machinery({box,cyl,bulb,park,shade}){
 function axle(x,z,offset,r,width,rim,tread=false){
  cyl(x,r,z,.19,2*offset,.19,black,0,0,PI/2)
  for(const a of [-1,1]){
   const u=x+a*offset
   cyl(u,r,z,2*r,width,2*r,black,0,0,PI/2)
   cyl(u,r,z,1.14*r,width+.04,1.14*r,rim,0,0,PI/2)
   cyl(u,r,z,.5*r,width+.09,.5*r,iron,0,0,PI/2)
   if(tread)for(let j=0;j<20;j++){
    const t=j*PI*.1
    box(u,r+r*cos(t),z+r*sin(t),width,.094,r*.17,0x292a28,0,t)
   }
  }
 }
 for(const [x,z,id] of forecourtCars){
  park(makeCar(id),x,0,z,PI)
  shade(x,.003,z,2.52,5.23,1,0x504e46,0,-PI/2)
 }
 for(const [type,x,z,w,d] of exhibits){
  shade(x,.005,z,w*1.14,d*1.07,1,0x494941,0,-PI/2)
  if(type==='bike'){
   park(makeVespino(x<7?'red':'blue'),x,0,z,PI+.15)
  }else if(type==='lift'){
   park(makeCar(2),x,.95,z,PI)
   for(const a of [-1,1]){
    box(x+a*1.62,1.7,z,.29,3.4,.36,blue)
    box(x+a*1.62,3.4,z,.34,.15,.41,red)
    for(const b of [-1,1])box(x+a*1.09,.94,z+b*.92,1.26,.14,.21,0xc99427)
   }
  }else if(type==='plough'){
   for(let i=-1.85;i<2;i+=.51){
    box(x+i,.58,z,.1,.79,.19,red,0,-.36)
    box(x+i,.23,z+.18,.31,.52,.085,iron,.36)
   }
   for(const a of [-1,1])box(x,.92,z+.44*a,4.11,.16,.17,red)
   box(x,.88,z+.7,.15,.17,1.55,red)
  }else if(type==='tractor'){
   const green=0x37742e,yellow=0xecc13a
   axle(x,z-1.11,1.07,.91,.55,yellow,true)
   axle(x,z+1.53,.955,.62,.44,yellow,true)
   box(x,1.02,z,1.47,.73,4.35,iron)
   box(x,1.45,z+1.29,1.56,1.02,2.21,green)
   box(x,1.52,z+2.406,1.22,.69,.07,black)
   for(let i=0;i<8;i++)box(x,1.25+i*.075,z+2.45,1.16,.016,.028,iron)
   box(x,2.31,z-.75,1.81,1.56,1.82,glass)
   box(x,3.12,z-.75,2.11,.17,2.19,green)
   for(const a of [-1,1]){
    box(x+1.08*a,1.94,z-1,.72,.125,1.85,green)
    for(const b of [-1,1])box(x+a*.89,2.31,z-.75+b*.91,.091,1.51,.091,black)
    bulb(x+a*.55,1.75,z+2.47,.26,.18,.05,0xffefd7)
   }
   cyl(x+.66,2.34,z+.49,.125,1.39,.125,black)
   box(x,.78,z+2.41,1.61,.36,.33,black)
  }else{
   const van=type==='van',body=type==='lorry'?red:white
   const f=z+d*.5,r=van?.41:.52
   axle(x,z-d*.29,w*.4,r,.32,chrome);axle(x,f-1.26,w*.4,r,.32,chrome)
   box(x,.89,z,w*.85,.45,d,iron)
   box(x,van?1.98:2.33,z-1.13,w-.12,van?2.16:2.65,d-2.27,white)
   box(x,1.36,f-1.08,w*.86,1.21,2.14,body)
   box(x,2.13,f-1.15,w*.82,1.09,1.86,glass)
   box(x,2.73,f-1.13,w*.87,.2,2.1,body)
   for(const a of [-1,1]){
    box(x+w*.405*a,2.19,f-.21,.086,1.12,.087,body)
    box(x+w*.45*a,2.13,f-.36,.16,.49,.21,black)
    bulb(x+w*.328*a,1.2,f,.37,.18,.04,0xffeed1)
   }
   box(x,1.29,f,w*.43,.56,.05,black)
   for(let i=0;i<4;i++)box(x,1.1+i*.11,f+.04,w*.41,.036,.035,chrome)
   box(x,.68,f-.12,w*.88,.245,.28,iron)
  }
 }
}

export function addCubillo(scene){
 const root=new T.Group(),rand=prng(292),parts=kit(root)
 root.name='El Cubillo';root.position.set(cubillo.x,0,cubillo.z);scene.add(root)
 avenue(root,parts,rand)
 roadsideInn(parts,rand)
 garage(parts,rand)
 machinery(parts)
 parts.build()
 const actor=makeAvatar({body:0,skin:2,hair:4,hairColor:0,outfit:'mechanic'})
 actor.name='cubilloMechanic'
 actor.userData.talking=false
 actor.scale.set(.94,1,.95)
 parts.park(actor,mechanic.x-cubillo.x,0,mechanic.z-cubillo.z)
 const {joints:b,pose}=actor.userData
 function update(p,now){
  root.visible=true
  const t=now*.001,say=Number(actor.userData.talking)
  const dx=p.x-mechanic.x,dz=p.z-mechanic.z
  const turn=Math.hypot(dx,dz)>8?.19*sin(t*.71):T.MathUtils.clamp(Math.atan2(dx,dz),-1.24,1.24)
  pose(0,0,0,{time:t,speed:0,player:true})
  actor.rotation.y=.27*turn
  b.Spine.rotateX(.019*sin(t*2))
  b.Spine2.rotateY(.15*turn)
  b.Head.rotateY(.54*turn+.05*sin(t*1.5))
  b.Head.rotateX(.076+(.033+.064*say)*sin(t*3))
  for(const s of ['L','R']){
   const motion=s==='L'?sin(t*3.1):sin(t*2.7+.82)
   b[s+'_UpperArm'].rotateZ((s==='L'?-1:1)*(.13+.089*say))
   b[s+'_UpperArm'].rotateX(-.14-.07*motion-.3*say)
   b[s+'_Forearm'].rotateX(-.24-.049*motion-say*(.75+.27*motion))
   b[s+'_Hand'].rotateX(.072*sin(t*4))
   b[s+'MouthCorner'].position.y+=.003+.005*say*sin(19*t)
  }
 }
 return {update,hide(){root.visible=false}}
}
