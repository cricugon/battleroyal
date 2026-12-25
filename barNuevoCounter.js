import {CanvasTexture,Group,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three'
import {shopFixtures} from './superDecor.js'
import {labels} from './superLabels.js'

const {PI,sin,cos}=Math
const white=0xffffff,cream=0xfff6df,black=0x232226,red=0xb41f24,walnut=0x64341e
const iron=0x59606b,steel=0xc6cbd0,brass=0xe0b065,copper=0xb96840,metal=68,wood=69
const tileFront=0,paper=1,clock=2,lottery=72,slip=73,logo=74,certificate=75,calendar=120
const portions=['Salchichón','Mortadela','Lomo','Jamón','Queso']

// El mismo atlas y los mismos envases que en las tiendas. El hueco de
// cereales y conservas se aprovecha para el azulejo, la prensa y el reloj.
function counterLabels(){
 const {map,uv}=labels()
 const g=map.image.getContext('2d')
 function tile(id,x,y,w,h,draw){
  uv[id]=[(x+2)/1024,(y+2)/1024,(x+w-2)/1024,(y+h-2)/1024]
  g.save();g.translate(x,y)
  g.beginPath();g.rect(0,0,w,h);g.clip()
  g.textAlign='center';g.textBaseline='middle'
  draw(w,h)
  g.restore()
 }
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function text(t,x,y,size,color='#352421',font='Georgia'){
  g.fillStyle=color;g.font='bold '+size+'px '+font;g.fillText(t,x,y)
 }
 tile(tileFront,0,0,504,192,(w,h)=>{
  rect(0,0,w,h,'#4e281d')
  g.translate(0,h/2)
  for(let i=-1;i<7;i++)for(let j=-1;j<2;j++){
   g.save();g.translate((i+(j?0:.5))*100,j*92);g.scale(1,.92);g.rotate(PI/4)
   const grad=g.createLinearGradient(-34,-34,27,34)
   grad.addColorStop(0,'#e1a564');grad.addColorStop(1,i%2?'#9b4f28':'#a65d33')
   rect(-35,-35,69,69,grad);rect(-32,-32,62,2,'#fffae14d')
   rect(-32,-32,2,63,'#fffae126');rect(-33,31,66,2,'#6d311f91')
   g.restore()
  }
 })
 tile(paper,504,0,244,192,()=>{
  rect(0,0,244,192,'#e3dfce');text('La Provincia',122,22,32)
  rect(9,43,226,5,'#8a2023');rect(9,56,132,54,'#72745c')
  for(let i=0;i<5;i++)for(let k=i<3?12:0;k<28;k++)
   rect(10+45*i,56+4.4*k,30+10*sin(k+i),2,'#685f56')
  text('Fiestas de Robledo',73,119,13)
 })
 tile(clock,748,0,192,192,()=>{
  rect(0,0,192,192,'#2d3034');g.translate(96,96)
  for(let i=0;i<12;i++){
   rect(-2,-80,4,10,'#f2dfaf');g.rotate(PI/6)
  }
  text('CAFÉS',0,33,13,'#fff9de')
  g.rotate(-.97);rect(-3,-48,6,56,'white');g.rotate(1.95);rect(-2,-71,4,84,'white')
 })
 tile(lottery,0,576,204,80,()=>{
  rect(0,0,204,80,'#fffcee');text('LOTERÍA DE NAVIDAD',102,18,14)
  text('85906',102,53,43,'#252426','Arial')
 })
 tile(slip,204,576,204,80,()=>{
  rect(0,0,204,80,'#fdfbee');rect(10,9,38,62,'#509287');rect(55,7,140,10,'#d7ad58')
  text('85906',122,34,32)
  for(let i=0;i<42;i++)rect(60+i*3,56,1+i%2,16,'#463429')
 })
 tile(logo,408,576,204,80,()=>{
  rect(0,0,204,80,'#951e1e');rect(8,7,188,66,'#dfaa5b');rect(11,10,182,60,'#891b1b')
  text('Bar Nuevo',102,33,32,'#fff8dd');text('R O B L E D O',102,58,14,'#ffd68a')
 })
 tile(certificate,612,576,204,80,()=>{
  rect(0,0,204,80,'#fffaee');text('Diploma',102,20,20)
  for(let i=0;i<5;i++)rect(20+i*3,36+5*i,160-i*6,2,'#8c8673')
  rect(124,64,45,2,'#48578d')
 })
 portions.forEach((name,i)=>tile(88+i,i*160,896,160,63,()=>{
  rect(0,0,160,63,'#fffbee');rect(4,5,152,53,'#a83828');rect(6,7,148,49,'#fffbee')
  text(name,80,32,24)
 }))
 tile(calendar,816,576,208,320,()=>{
  const sky=g.createLinearGradient(0,0,0,125)
  sky.addColorStop(0,'#4882b3');sky.addColorStop(.7,'#fbe7b4');sky.addColorStop(1,'#ed9846')
  rect(0,0,208,320,'#fff7e2');rect(0,0,208,127,sky)
  for(let i=0;i<208;i++)rect(i,93+sin(i*.042)*13,1,39,'#66663e')
  rect(0,115,208,32,'#922220')
  text('ROBLEDO',104,133,25,'#fff7d1')
  for(let i=0;i<31;i++)text(i+1,25+(i%7)*26,173+30*Math.floor(i/7),18,i%7===6?'#ad2623':'#342f20','Arial')
 })
 return {map,uv}
}

// Encimera de acero satinado. Al metal cepillado se superponen los reflejos
// anchos de los focos y las sombras de las piezas apoyadas sobre la barra.
function worktop(group){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=128
 const g=canvas.getContext('2d')
 const grad=g.createLinearGradient(0,0,0,128)
 for(const [k,c] of [[0,'#6e7478'],[.11,'#aaaca7'],[.51,'#b3b8bd'],[.78,'#e2e0d9'],[.97,'#adb1ae'],[1,'#e6ede8']])grad.addColorStop(k,c)
 g.fillStyle=grad;g.fillRect(0,0,1024,128)
 for(let i=0;i<512;i++){
  g.fillStyle=i%2?'#ffffff1d':'#3e2f2014';g.fillRect(512*sin(i*7)+384,i*71%128,211,.5)
 }
 for(const x of [154,532,913]){
  const light=g.createRadialGradient(x,58,10,x,58,118)
  light.addColorStop(0,'#fffdf1af');light.addColorStop(1,'#fffdf100')
  g.fillStyle=light;g.fillRect(x-120,0,240,128)
 }
 g.filter='blur(5px)'
 for(const [u,v,w,d] of [[1.38,2.38,.36,.25],[2.76,2.27,.68,.38],[3.58,2.54,.20,.16],
   [1.804,2.34,.195,.16],[4.23,2.34,.195,.16],[5.97,2.32,1.30,.49],
   [2.232,2.532,.096,.085],[3.994,2.532,.096,.085],[4.844,2.532,.096,.085]]){
  g.fillStyle='#37221b92'
  g.fillRect((u-.9-w/2)*1024/5.9,(v-2-d/2)*128/.7,w*1024/5.9,d*128/.7)
 }
 const map=new CanvasTexture(canvas)
 map.colorSpace=SRGBColorSpace;map.anisotropy=4
 const mesh=new Mesh(new PlaneGeometry(5.9,.7),new MeshBasicMaterial({map,toneMapped:false}))
 mesh.rotation.order='YXZ';mesh.rotation.set(-PI/2,PI/2,0)
 mesh.position.set(-1.29,1.07,-3.85)
 group.add(mesh)
}

// La coordenada horizontal de cada pieza crece del escaparate al fondo.
// La tercera es la distancia a la pared izquierda, de ladrillo visto.
function cabinets(f){
 const {box,card,round,bar}=f
 box(3.85,.49,2.35,5.84,.98,.59,walnut,wood)
 for(let i=0;i<3;i++)card(1.91+i*1.94,.5,2.65,1.94,.74,white,tileFront)
 for(const y of [.11,.9,.953])box(3.85,y,2.664,5.88,.046,.048,walnut,wood)
 box(3.85,1.03,2.35,5.9,.067,.7,steel,metal)
 box(3.85,1.065,2.698,5.90,.009,.009,white)
 box(3.85,.18,2.762,5.76,.045,.045,brass,metal)
 for(let i=0;i<7;i++)box(1.03+.94*i,.18,2.696,.046,.042,.16,brass)
 // Cámaras refrigeradas y fregadero en el lado de servicio.
 box(3.84,.466,1.885,5.75,.877,.37,steel,metal)
 for(let i=0;i<7;i++){
  box(1.37+i*.82,.46,1.699,.786,.753,.02,i%3?steel:red,metal)
  box(1.37+i*.82,.765,1.67,.31,.033,.055,iron)
 }
 box(3.85,.925,1.884,5.78,.05,.402,steel,metal)
 for(const a of [3.04,3.54]){
  box(a,.951,1.89,.478,.006,.326,iron)
  box(a,.955,1.89,.39,.005,.266,0x737879,metal)
 }
 round(3.29,.95,1.732,.017,.017,[[0,1,steel],[.19,1,steel]])
 box(3.29,1.13,1.8,.028,.03,.165,white,metal)
 // Botellero corrido bajo el ladrillo, con baldas para copas boca abajo.
 box(3.98,.49,.21,5.94,.97,.42,0x42291b)
 for(const y of [.1,.45,.69,.97])box(3.98,y,.28,5.93,.038,.55,steel,metal)
 for(let i=0;i<10;i++){
  const a=1.34+.587*i
  if(i>=4){
   box(a,.528,.521,.575,.827,.061,steel,metal)
   box(a,.79,.579,.22,.022,.05,white,metal)
  }else{
   box(a-.29,.54,.442,.017,.87,.217,black)
   for(let j=0;j<5;j++){
    const u=a-.202+.1*j
    for(const y of [.47,.71]){
     round(u,y,.48,.039,.037,[[0,1,white],[.014,1,0x93aeb3],[.08,.82,steel],[.096,.18,steel],[.155,.18,white],[.16,.85,white],[.17,.85,white]],71,6,true)
     bar(u-.01,y+.012,u-.01,y+.062,.516,.006,white)
    }
   }
  }
 }
 card(4.69,.55,.556,.5,.195,iron,87)
}

const bottles=[
 [0x514330,0xb32d26,49],[0x1e5033,brass,46],[0x3a3020,0xbe822e,48],
 [0x2d5534,red,50],[0x81aab0,0x427dad,44],[0x834023,0xd3a452,47],
 [0x1e2b29,black,45],[0x416b30,cream,49],[0xb46a32,0xc22320,48]
]
function bottle(f,u,y,v,i,h=.31){
 const [body,cap,id]=bottles[i%bottles.length],r=h*(i%3===2?.165:.134)
 f.round(u,y,v,r,r,[[0,.86,body],[.02,1,body],[h*.62,1,body],[h*.73,.41,body],
   [h*.91,.38,cap],[h,.45,cap]],71,8)
 f.card(u,y+h*.32,v+r*.96,r*1.72,h*.33,white,id)
 f.bar(u-r*.33,y+h*.73,u-r*.78,y+h*.61,v+r*.79,.004,0xf5dfbd)
}

function wall(f,side){
 const {box,bar,round,card,product}=f
 // Expositor inclinado de los aperitivos al lado de la ventana.
 for(const s of [-1,1])box(.664+s*.313,1.213,.103,.044,2.42,.06,red)
 for(let i=0;i<6;i++){
  const y=.18+.345*i
  box(.664,y,.28,.663,.029,.42,red)
  for(let j=0;j<4;j++)product(.423+j*.161,y+.016,.322,.155,.224+.037*sin(i+j),.116,24+(i+j%2)%8,.96)
  box(.664,y+.055,.492,.663,.066,.028,red)
 }
 box(.664,2.268,.294,.679,.142,.494,red)
 card(.664,2.27,.545,.405,.126,white,logo)
 for(let i=0;i<24;i++)bottle(f,1.107+i*.124,.989,.314+.085*cos(i),i,.272+.102*(.5+.5*cos(i*7)))
 for(let i=0;i<20;i++)bottle(f,1.133+i*.117,.119,.463,i,.261)
 for(const [a,y,w] of [[1.99,1.89,1.17],[3.34,2.026,1.22],[4.5,1.89,.892]]){
  box(a,y,.151,w,.036,.298,walnut,wood)
  box(a,y,.301,w,.042,.019,black)
  for(const s of [-1,1]){
   const x=a+s*(w/2-.078)
   box(x,y-.13,.027,.035,.28,.045,black)
   box(x,y-.038,.143,.029,.029,.27,black)
   side.bar(-3.60,y-.239,-3.39,y-.044,-x+.011,.024,black)
  }
  if(a===3.34)continue
  for(let j=0;j<(w>1?6:5);j++)bottle(f,a-w/2+.116+j*.161,y+.018,.158,j+2,.28+.06*cos(j))
 }
 card(2.691,1.609,.015,.427,.22,white,lottery)
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  const u=1.58+.303*j
  card(u+.006*sin(i),1.826-.104*i,.323+.019*i,.213,.108,white,slip,i%2?.79:1)
  if(!i)box(u,1.893,.32,.021,.055,.013,brass)
 }
 card(3.34,1.65,.025,.418,.574,white,calendar)
 box(3.34,1.94,.027,.423,.02,.018,steel)
 // La pequeña figura de caballo sobre el almanaque.
 const bronze=0x533d31
 box(3.534,2.061,.141,.56,.035,.178,bronze)
 for(const [x,dx] of [[3.396,-.062],[3.647,.036]]){
  for(const s of [-1,1])bar(x,2.271,x+dx+s*.04,2.074,.159+s*.042,.044,bronze,.019)
 }
 bar(3.37,2.27,3.677,2.265,.19,.129,bronze,.112)
 bar(3.651,2.3,3.764,2.087,.17,.052,bronze,.017)
 bar(3.408,2.246,3.366,2.424,.187,.117,bronze,.071)
 bar(3.378,2.415,3.26,2.362,.179,.083,bronze,.045)
 bar(3.366,2.434,3.338,2.5,.181,.036,bronze,.004)
 box(3.534,2.337,.172,.143,.037,.14,0x33231b)
 round(3.019,2.044,.134,.078,.073,[[0,.62,brass],[.18,.82,brass],[.22,.63,walnut]])
 for(let k=-4;k<=4;k++)bar(3.019,2.242,3.019+.026*k,2.474-.017*Math.abs(k),.135,.011,brass,.019)
 // Reloj, hueco de servicio y reconocimientos enmarcados.
 box(5.29,2.23,.04,.418,.418,.057,black)
 card(5.29,2.23,.073,.394,.394,white,clock)
 box(6.39,1.59,.015,1.33,1.005,.028,0x382517)
 box(6.39,1.59,.038,1.21,.89,.018,0x241e12)
 box(6.39,1.107,.203,1.442,.05,.399,steel,metal)
 box(6.39,2.014,.042,1.176,.028,.019,0xf5eaba)
 for(let i=0;i<8;i++)bottle(f,6.14+.112*i,1.133,.096,i,.261)
 for(let i=0;i<4;i++){
  const u=5.865+.368*i
  box(u,2.437,.042,.322,.292,.061,walnut)
  card(u,2.437,.075,.284,.254,cream,certificate)
 }
}

function coffee(f){
 const {box,bar,round,card}=f
 // Cafetera de dos grupos, con lanza de vapor y tazas sobre el calientatazas.
 box(4.58,1.055,.279,.996,.128,.531,copper,metal)
 box(4.58,1.271,.16,.941,.382,.275,steel,metal)
 box(4.58,1.448,.284,.981,.198,.526,copper,metal)
 box(4.58,1.508,.542,.988,.047,.03,brass,metal)
 box(4.58,1.126,.429,.854,.017,.24,iron,metal)
 for(let i=0;i<30;i++)box(4.174+.028*i,1.137,.422,.014,.006,.218,steel)
 for(const s of [-1,1]){
  const u=4.58+s*.192
  box(4.58+s*.47,1.236,.274,.048,.329,.495,copper,metal)
  box(u,1.43,.554,.207,.061,.036,black)
  for(let j=-2;j<=2;j++)box(u+.035*j,1.432,.575,.022,.025,.009,j?cream:red)
  round(u,1.295,.424,.065,.063,[[0,.61,iron],[.03,1,steel],[.063,1,white]])
  bar(u,1.321,u+.101*s,1.33,.487,.027,black,.038)
  bar(u+s*.161,1.366,u+s*.203,1.225,.48,.015,white)
  for(let i=-1;i<=1;i++)for(let j=0;j<=1;j++){
   const x=u+.122*i,y=1.547+j*.065
   round(x,y,.345,.042,.042,[[0,1,cream],[.052,.74,white],[.065,.6,cream]])
   box(x+.041,y+.029,.345,.03,.021,.014,cream)
  }
 }
 card(4.58,1.436,.551,.131,.058,cream,logo)
 box(4.58,1.598,.499,.97,.014,.015,white)
 for(const u of [4.109,5.051])box(u,1.576,.499,.012,.07,.012,brass)
 // Molinillo de sobremesa, tolva de grano y portafiltro.
 box(5.358,1.012,.312,.31,.045,.346,black)
 round(5.358,1.034,.261,.115,.121,[[0,1,red],[.24,.81,copper],[.293,1,steel],
  [.32,.45,black],[.352,.46,0x56301c],[.531,1.18,0x806355],[.609,1.18,black],[.628,1.21,iron]],71,12)
 round(5.358,1.177,.408,.069,.069,[[0,.61,steel],[.063,1,black],[.165,1,steel]])
 bar(5.301,1.42,5.244,1.629,.36,.008,cream,.014)
}

function beerTap(f){
 const {box,round,card,bar}=f
 box(2.76,1.079,2.27,.655,.018,.382,black)
 for(let i=0;i<21;i++)box(2.464+.0295*i,1.091,2.159,.013,.007,.123,steel)
 round(2.76,1.088,2.348,.096,.092,[[0,1,steel],[.019,.95,brass],[.044,.57,steel],
  [.305,.57,brass],[.343,.77,steel],[.436,.63,white]],71,12)
 box(2.76,1.466,2.348,.502,.104,.104,steel,metal)
 card(2.76,1.467,2.407,.25,.097,white,logo)
 for(const u of [2.567,2.953]){
  round(u,1.421,2.348,.054,.054,[[0,.88,steel],[.082,1,white],[.106,.49,black],[.16,.83,brass],[.18,.54,brass]])
  box(u,1.451,2.233,.051,.056,.158,steel,metal)
  round(u,1.34,2.158,.02,.02,[[0,.61,iron],[.064,.75,steel],[.108,1,white]])
  bar(u,1.472,u+.011,1.614,2.18,.019,black,.036)
 }
}

function tapas(f,side){
 const {box,round,pane,slice}=f
 // Vitrina con frente inclinado y luz cálida bajo el perfil superior.
 box(5.97,1.126,2.327,1.35,.112,.519,iron,metal)
 box(5.97,1.191,2.327,1.37,.024,.55,white,metal)
 box(5.97,1.467,2.248,1.36,.032,.402,steel,metal)
 box(5.97,1.446,2.412,1.31,.015,.029,0xffedb5)
 pane(5.97,1.201,2.595,1.333,1.459,2.449,.29)
 for(const s of [-1,1]){
  const u=5.97+s*.666
  box(u,1.33,2.076,.027,.265,.022,iron)
  side.bar(-1.045,1.2,-1.19,1.46,-u+.011,.019,steel)
  side.pane(-1.37,1.201,-u,.359,1.456,-u,.3)
 }
 for(let i=0;i<5;i++){
  const x=5.462+.254*i
  round(x,1.203,2.338,.118,.165,[[0,.89,steel],[.024,1,cream],[.03,1,white]])
  slice(x,1.235,2.338,60+i)
  box(x,1.156,2.59,.138,.047,.01,cream,88+i)
 }
}

function service(f){
 const {box,round,card,bar}=f
 // Prensa, servilleteros, cañas y plato de aceitunas.
 box(1.38,1.082,2.38,.362,.024,.261,cream)
 box(1.38,1.227,2.29,.336,.271,.019,walnut)
 card(1.38,1.228,2.304,.328,.258,white,paper)
 box(1.38,1.107,2.349,.343,.025,.048,brass)
 for(const u of [1.804,4.23]){
  box(u,1.148,2.334,.181,.154,.139,steel,metal)
  box(u,1.22,2.334,.143,.024,.075,black)
  box(u,1.246,2.334,.124,.038,.019,cream)
  card(u,1.147,2.407,.166,.07,cream,logo)
 }
 for(const u of [2.232,3.994,4.844]){
  round(u,1.071,2.532,.039,.039,[[0,.83,white],[.012,.87,0xcb7216],[.126,1,cream],
   [.145,1,0x9ca9a2],[.158,1,cream]],71,12)
  bar(u-.022,1.09,u-.024,1.223,2.566,.005,white)
 }
 round(3.58,1.071,2.54,.103,.096,[[0,.69,cream],[.043,1,white],[.052,1,0xc0ad7b]],71,12)
 for(let i=0;i<13;i++){
  const r=i>4?.069:.03,k=i>4?i*PI/4:i*PI*.4
  round(3.58+r*cos(k),1.122,2.54+r*sin(k),.019,.016,[[0,1,0x85802d],[.019,.8,0x9c9b42],[.024,.36,0xc1b862]],71,6)
 }
}

export function buildBarCounter(group){
 const bar=new Group()
 bar.name='Bar Nuevo · barra'
 group.add(bar)
 const {frame,finish}=shopFixtures(bar,counterLabels(),bar.name,
  (x,y)=>.998-.04*(y-1.6)**2-.052*Math.max(0,-x-2.7))
 const f=frame(-3.64,0,PI/2),side=frame(0,0)
 cabinets(f)
 wall(f,side)
 coffee(f)
 beerTap(f)
 tapas(f,side)
 service(f)
 finish()
 worktop(bar)
}
