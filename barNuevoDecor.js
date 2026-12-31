import {boardX,barRight,barWindows,sill,windowWidth,windowHeight} from './shared/barNuevo.js'
import {salesBoardX,salesBoardZ} from './shared/salesBoard.js'
import {paintSalesBoard} from './salesBoardArt.js'

const {PI,sin,cos}=Math
const black=0x211c1d,brass=0xc79552,white=0xf5ebd6,wood=0x5c3320,steel=0xa7aeb3

export function* dressBarRoom(kit,tables,sales=false){
 const {frame}=kit
 dining(kit,tables)
 yield
 games(kit,tables)
 yield
 backWall(kit,frame(0,-7.5),sales)
 if(sales){
  yield
  const f=frame(salesBoardX,salesBoardZ)
  picture(f,0,1.8,1.1,.825,kit.print(960,720,paintSalesBoard))
  // Aplique de latón y listón para las chinchetas.
  for(const x of [-.24,.24])f.rod(x,2.29,.014,x,2.4,.155,.014,brass)
  f.box(0,2.39,.16,.72,.066,.094,brass)
  f.box(0,2.353,.16,.69,.012,.08,0xffedb5)
  f.box(0,1.35,.08,1.19,.042,.147,wood)
 }
 yield
 entrance(kit,frame(0,-.15,PI))
 yield
 rightWall(kit,frame(barRight,-3.825,-PI/2))
 yield
 darts(kit,frame(barRight-.485,-6.99,-PI/4))
 television(kit,frame(barRight-.56,-.78,-PI*.73))
}

function dining({frame,print,rand,glass,grain:kitGrain},tables){
 const {box,cyl,ball,panel}=frame()
 const top=print(512,512,(g,w,h)=>{
  g.fillStyle='#422d28';g.fillRect(0,0,w,h)
  for(let i=0;i<5800;i++){
   g.fillStyle=i%2?'#b57b4e12':'#31120f1e'
   g.fillRect(rand()*w,rand()*h,rand()*85,rand()*2)
  }
  g.lineWidth=4;g.strokeStyle='#836048';g.strokeRect(0,0,w,h)
  const shine=g.createLinearGradient(0,0,w,h)
  for(const [x,a] of [[0,0],[.45,.12],[.72,0],[1,.06]])shine.addColorStop(x,'rgba(255,235,214,'+a+')')
  g.fillStyle=shine;g.fillRect(0,0,w,h)
 })
 function chair(x,z,angle){
  const {box,rod}=frame(x,z,angle)
  box(0,.425,0,.455,.049,.46,0x321f19)
  for(const d of [-.2,.2]){
   for(const a of [-1,1])rod(a*.216,.017,d,a*.18,.414,d,.018,black)
   rod(-.18,.35,d,.18,.35,d,.013,black)
   rod(.18,.38,d,.24,.804,d,.019,black)
  }
  for(const y of [.735,.8]){
   let last=[.24,y,-.2]
   for(let i=1;i<=10;i++){
    const a=PI*i/10,point=[.24+.014*sin(a),y+.112*sin(a),-.2*cos(a)]
    rod(...last,...point,.017,black);last=point
   }
  }
  for(let i=-2;i<=2;i++)rod(.194,.44,i*.065,.25,.83,i*.065,.009,black)
 }
 const felt=print(768,768,(g,w,h)=>{
  const fiber=g.createRadialGradient(370,320,31,384,384,540)
  fiber.addColorStop(0,'#1b7147');fiber.addColorStop(.83,'#12623e');fiber.addColorStop(1,'#0d4c30')
  g.fillStyle=fiber;g.fillRect(0,0,w,h)
  kitGrain(g,w,h,19)
  g.lineWidth=2;g.strokeStyle='#cfc084'
  g.strokeRect(11,11,746,746)
  g.lineWidth=1;g.setLineDash([4,3]);g.strokeRect(6,6,756,756);g.setLineDash([])
  g.translate(384,384)
  for(let i=0;i<4;i++){
   g.rotate(PI/2)
   g.fillStyle='#ddce97';g.textAlign='center'
   g.font='italic bold 16px Georgia';g.fillText('Bar Nuevo',0,364)
   g.strokeStyle='#d6be76';g.lineWidth=1.5
   g.strokeRect(-366,-366,43,43)
   g.save();g.translate(-344,-344);g.rotate(PI/4)
   g.strokeRect(-12,-12,24,24);g.fillRect(-6,-6,12,12);g.restore()
  }
 })
 for(const [i,z] of tables.entries()){
  for(const x of [1.86,boardX]){
   box(x,.725,z,1.06,.067,1.06,0x452a20)
   panel(x,.76,z,1.06,1.06,top,-PI/2)
   for(const s of [-1,1]){
    chair(x+.79*s,z,s<0?PI:0)
    for(const d of [-.43,.43])box(x+s*.43,.356,z+d,.068,.71,.068,wood)
   }
  }
  box(boardX,.762,z,1.02,.004,1.02,0x143d2f)
  panel(boardX,.765,z,1.02,1.02,felt,-PI/2)
  chair(boardX,z+.79,-PI/2)
  chair(boardX,z-.79,PI/2)
  for(const s of [-1,1]){
   if(i===0)continue
   const x=1.86+s*.21,v=z+s*(i===1?.08:-.107)
   cyl(x,.818,v,.033,.116,0xd4e7e5,.041,glass)
   cyl(x,.766,v,.034,.011,steel)
   cyl(x,.8,v,.032,.064,i===2?0x681725:0xd19231,.035)
   if(i!==2)cyl(x,.836,v,.035,.01,white)
  }
  if(i===0){
   // La cabecera del fondo queda libre de sillas y reúne el servicio
   // de mesa. Los otros tres lados reciben sus pedidos por separado.
   chair(1.86,z+.79,-PI/2)
   cruetSet(frame(1.86,z-.381,-.1),print,glass)
   continue
  }
  const x=1.81,v=z+(i===2?.315:-.304)
  cyl(x,.846,v,.038,.17,0x375323)
  cyl(x,.953,v,.038,.044,0x375323,.016)
  cyl(x,1.01,v,.016,.075,0x375323)
  cyl(x,1.047,v,.019,.016,0xe5bc68)
  cyl(x,.86,v,.039,.084,white)
  cyl(x,.86,v,.0395,.04,i===2?0x963333:0xb87720)
  cyl(x,.767,z,.086,.013,white,.105)
  cyl(x,.784,z,.096,.03,white,.113)
  for(let k=0;k<15;k++)ball(x+sin(k*2.4)*.021*Math.sqrt(k),.803+rand()*.01,z+cos(k*2.4)*.021*Math.sqrt(k),.016,.014,.019,i===1?0xc36839:k%3?0x7d7a29:0x9ea14b)
  if(i===2)continue
  const napkins=frame(1.982,z+.37,.19)
  napkins.box(0,.826,0,.158,.131,.086,steel)
  napkins.box(0,.827,0,.16,.096,.087,0x8e2015)
  for(let k=0;k<6;k++)napkins.box(0,.89+rand()*.03,k*.008-.02,.13,.053,.007,white)
 }
}

function games({frame,print,glass,rand},tables){
 const scores=print(192,256,(g,w,h)=>{
  g.fillStyle='#fff9dc';g.fillRect(0,0,w,h)
  g.textAlign='center';g.fillStyle='#223957';g.font='italic bold 26px Georgia'
  g.fillText('Nos',47,32);g.fillText('Ellos',145,32)
  g.fillRect(94,8,2,238)
  for(let i=0;i<7;i++)g.fillRect(7,40+32*i,178,1)
  for(const [i,n] of [15,10,26,22,10,16,19,23,12,15].entries()){
   g.save();g.translate(i%2?145:47,65+32*Math.floor(i/2));g.rotate(rand()*.18-.09)
   g.fillText(n,0,0);g.restore()
  }
 })
 for(const [i,z] of tables.entries()){
  if(i===0)continue
  const {box,cyl,ball,panel}=frame(boardX,z)
  panel(.375,.7665,.39,.119,.157,scores,-PI/2)
  box(.455,.771,.388,.007,.008,.147,0x283962,.06)
  for(const s of [-1,1]){
   const x=.38*s,d=-s*.39
   cyl(x,.767,d,.053,.003,0xe6d6ad)
   cyl(x,.824,d,.03,.111,0xc0e4eb,.039,glass)
   cyl(x,.772,d,.03,.008,steel)
   cyl(x,.798,d,.028,.05,s<0?0xaf5e20:0x651326,.033)
   if(s<0)cyl(x,.826,d,.033,.007,white)
  }
  if(i===1){
   // En el mus se apartan las piedras ganadas por cada pareja.
   for(let j=0;j<20;j++){
    const r=Math.sqrt(j)*.021
    ball(.091+sin(j*2.39)*r,.773,-.015+cos(j*2.39)*r,.013,.008,.009,j%5?0xd4b384:0xac6a3b)
   }
   for(const s of [-1,1])for(let n=0;n<(s===1?4:7);n++)
    ball(s*.238,.773,-.06+n*.022,.014,.008,.01,0xd4b384)
  }
 }
}

function cruetSet({box,cyl,panel},print,glass){
 box(0,.767,0,.334,.012,.135,wood)
 box(0,.774,0,.327,.005,.128,0x784927)
 box(-.045,.847,0,.167,.141,.098,steel)
 box(-.045,.918,0,.142,.004,.046,black)
 for(let i=0;i<6;i++)box(-.045,.93+i*.003,i*.006-.015,.13,.034,.005,white,.05*sin(i))
 const sign=print(256,128,(g,w,h)=>{
  g.fillStyle='#881811';g.fillRect(0,0,w,h)
  g.strokeStyle='#e8b664';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8)
  g.textAlign='center';g.fillStyle='#fff0cc'
  g.font='bold 42px Georgia';g.fillText('Bar Nuevo',128,62)
  g.font='bold 21px Arial';g.fillText('R O B L E D O',128,98)
 })
 panel(-.045,.846,.05,.156,.078,sign)
 for(const [x,tone] of [[.073,white],[.131,0x412923]]){
  cyl(x,.818,0,.024,.083,0xccdeeb,.018,glass)
  cyl(x,.811,0,.022,.063,tone,.017)
  cyl(x,.866,0,.02,.018,steel,.016)
  for(let i=0;i<6;i++)cyl(x+.009*sin(i*PI/3),.875,.009*cos(i*PI/3),.0014,.001,black)
 }
}

function picture(f,u,y,w,h,art){
 f.box(u,y,.037,w+.07,h+.07,.056,wood)
 f.box(u,y,.067,w+.019,h+.019,.012,brass)
 f.panel(u,y,.075,w,h,art)
}
function backWall({print,rand},f,sales){
 const {box,panel,rod,ball}=f
 const door=print(384,832,(g,w,h)=>{
  const gold=g.createRadialGradient(174,278,3,200,280,318)
  gold.addColorStop(0,'#fffada');gold.addColorStop(1,'#b5924d')
  g.fillStyle='#482b1c';g.fillRect(0,0,w,h)
  for(let i=0;i<1800;i++){
   g.fillStyle=i%2?'#2a110b32':'#ad774526';g.fillRect(rand()*w,rand()*h,rand()*2,rand()*240)
  }
  for(const x of [38,199]){
   g.lineWidth=8;g.strokeStyle='#83583d';g.strokeRect(x,612,147,169)
   for(let i=0;i<3;i++){
    const y=95+i*158
    g.beginPath();g.moveTo(x,y)
    if(i===0&&x===38)g.bezierCurveTo(x+65,y,x+87,48,x+147,48)
    else if(i===0){g.lineTo(x,48);g.bezierCurveTo(x+65,48,x+87,y,x+147,y)}
    else g.lineTo(x+147,y)
    g.lineTo(x+147,y+146);g.lineTo(x,y+146)
    g.closePath()
    g.fillStyle=gold;g.fill()
    g.lineWidth=3;g.strokeStyle='#a77c51';g.stroke()
   }
  }
 })
 box(0,1.1,.053,1.21,2.2,.12,wood)
 panel(0,1.056,.118,1.062,2.112,door)
 for(const x of [-.563,.563])box(x,1.08,.12,.021,2.16,.024,0x75452e)
 ball(.424,.986,.142,.028,.062,.025,brass)
 rod(.424,.99,.195,.298,.99,.195,.017,brass)
 rod(.424,.99,.141,.424,.99,.195,.019,brass)
 const village=print(768,448,(g,w,h)=>{
  g.fillStyle='#a39564';g.fillRect(0,0,w,h)
  for(let i=0;i<180;i++){
   g.save();g.translate(rand()*w,rand()*h);g.rotate(rand()*.7)
   g.fillStyle=['#a69662','#c5a868','#705f38','#a87c44','#85914f'][i%5]
   g.fillRect(-57,-29,115,58);g.restore()
  }
  for(let i=0;i<1800;i++){
   const x=(rand()+rand()-1),y=(rand()+rand()-1)
   if(x*x+y*y>.84||Math.abs(x-.35*y)<.02||Math.abs(y+.3*x)<.03)continue
   g.save();g.translate(384+x*344,224+y*211);g.rotate(y>.3?.36:-.24)
   g.fillStyle='#564334';g.fillRect(-8,0,18,14)
   g.fillStyle='#f8eaca';g.fillRect(-7,-3,15,12)
   g.fillStyle=i%2?'#954d32':'#bd6c44';g.fillRect(-7,-5,15,9)
   g.restore()
  }
  g.strokeStyle='#eee2bc';g.lineWidth=14;g.strokeRect(0,0,w,h)
 })
 picture(f,-1.74,2.188,1.54,.9,village)
 box(-1.699,1.276,.054,.78,.72,.084,0x825632)
 for(const [u,y,w,h,red] of [[-1.773,1.442,.38,.16,true],[-1.765,1.163,.223,.326,false],[-1.322,1.631,.3,.2,false]]){
  panel(u,y,.105,w,h,print(252,196,(g,w,h)=>{
   g.fillStyle=red?'#aa3328':'#e9dfca';g.fillRect(0,0,w,h)
   g.fillStyle=red?'white':'#312c29';g.textAlign='center'
   g.font='bold 41px Arial';g.fillText(red?'AVISO':'TORNEO',126,61)
   for(let i=0;i<5;i++)g.fillRect(39,87+16*i,141+rand()*39,6)
  }))
 }
 for(const u of [1.22,2.52]){
  box(u,1.91,.056,.65,.063,.078,0x996c44)
  for(const d of [-.245,-.082,.082,.245]){
   rod(u+d,1.91,.09,u+d,1.943,.173,.016,wood)
   ball(u+d,1.943,.173,.024,.024,.024,0x936743)
  }
 }
 const poster=print(256,304,(g,w,h)=>{
  g.fillStyle='#e7d4a9';g.fillRect(0,0,w,h)
  g.fillStyle='#702f21';g.textAlign='center';g.font='bold 34px Georgia';g.fillText('ROBLEDO',128,44)
  g.drawImage(village.map.image,12,56,232,133)
  g.font='bold 24px Georgia';g.fillText('Fiestas',128,226)
  for(let i=0;i<4;i++)g.fillRect(32,242+11*i,192,3)
 })
 picture(f,1.87,2.28,.44,.28,village)
 picture(f,1.87,1.746,.34,.41,poster)
 const chalk=print(640,384,(g,w,h)=>{
  g.fillStyle='#203533';g.fillRect(0,0,w,h)
  for(let i=0;i<900;i++){
   g.fillStyle=i%2?'#ffffff06':'#0000000f'
   g.fillRect(rand()*w,rand()*h,rand()*102+8,rand()*12)
  }
  g.strokeStyle='#cabb8d';g.lineWidth=3;g.strokeRect(12,12,w-24,h-24)
  g.textAlign='center';g.fillStyle='#f6d495'
  g.font='bold 54px Georgia';g.fillText('Bar Nuevo',320,79)
  g.font='italic 35px Georgia';g.fillStyle='#f2e7d4'
  g.fillText('Campeonato de parejas',320,133)
  g.fillRect(82,163,476,2)
  g.font='bold 38px Georgia';g.fillText('MUS',192,224);g.fillText('DOMINÓ',448,224)
  g.fillRect(319,183,2,152)
  for(let i=0;i<3;i++){
   g.save();g.translate(192+25*(i-1),288);g.rotate(.26*(i-1));g.fillRect(-25,-38,50,76)
   g.strokeStyle='#376a62';g.strokeRect(-20,-33,40,66);g.restore()
  }
  g.translate(448,287);g.rotate(-.16);g.fillRect(-54,-27,108,54)
  g.fillStyle='#203533';g.fillRect(-1,-23,2,46)
  for(const i of [-1,1])for(const x of [11,43])for(const d of [-1,1]){
   g.beginPath();g.arc(i*x,d*14,5,0,2*PI);g.fill()
  }
  g.beginPath();g.arc(27,0,5,0,2*PI);g.fill()
 })
 picture(f,boardX+(sales?.1:-.33),2.08,1.5,.9,chalk)
 // Dos chaquetas sobre los percheros, con las mangas recogidas hacia la pared.
 for(const [u,color,trim] of [[1.14,0x989d90,0xaab3a4],[2.442,0x1d2532,0x293449]]){
  rod(u,1.082,.19,u,1.694,.19,.137,color)
  ball(u,1.698,.19,.158,.185,.126,color)
  ball(u,1.093,.19,.136,.04,.14,color)
  for(const s of [-1,1]){
   rod(u+s*.106,1.821,.173,u+s*.193,1.221,.199,.063,color)
   rod(u+s*.116,1.817,.227,u,1.646,.29,.028,trim)
   rod(u+s*.183,1.236,.2,u+s*.186,1.182,.2,.064,trim)
  }
  ball(u,1.882,.18,.093,.069,.061,trim)
  rod(u,1.694,.326,u,1.073,.328,.007,trim)
 }
}

function entrance({print,rand},f){
 const {box,rod,panel,cyl}=f
 const curtains=print(96,512,(g,w,h)=>{
  for(let i=0;i<4;i++){
   const x=i*w/4,v=rand()*5,m=g.createLinearGradient(x,0,x+24,0)
   m.addColorStop(0,'#baa684');m.addColorStop(.26,'#e1d5bc')
   m.addColorStop(.46+v*.035,'#fffcec');m.addColorStop(1,'#baa684')
   g.fillStyle=m;g.fillRect(x,0,24,h)
  }
  g.fillStyle='#fffae475';g.fillRect(0,h-24,w,16)
  const glow=g.createLinearGradient(0,0,0,h)
  glow.addColorStop(0,'#41231687');glow.addColorStop(.52,'#fffbe966');glow.addColorStop(1,'#b8825312')
  g.fillStyle=glow;g.fillRect(0,0,w,h)
 })
 const reflections=print(256,192,(g,w,h)=>{
  const shine=g.createLinearGradient(0,0,w,h*.58)
  for(const [t,a] of [[0,.12],[.19,.015],[.22,.1],[.32,.03],[.34,.08],[.36,0],[.85,0],[1,.09]])
   shine.addColorStop(t,'rgba(211,235,255,'+a+')')
  g.fillStyle=shine;g.fillRect(0,0,w,h)
 },true)
 const half=windowWidth/2,mid=sill+windowHeight/2
 for(const offset of barWindows){
  const x=-offset
  panel(x,mid,-.194,windowWidth,windowHeight,reflections)
  for(const y of [sill,sill+windowHeight])box(x,y,-.08,windowWidth+.12,.075,.29,wood)
  for(const s of [-1,1]){
   box(x+s*half,mid,-.08,.084,windowHeight,.29,wood)
   const edge=x+s*(half+.092)
   panel(edge,1.773,.152,.206,1.57,curtains)
   for(const dx of [-.08,0,.08])rod(edge+dx,2.536,.151,edge+dx,2.59,.189,.009,brass)
  }
  box(x,mid,-.186,.054,windowHeight,.085,wood)
  box(x,mid,-.137,.022,.118,.016,brass)
  rod(x,mid+.028,-.122,x+.08,mid+.028,-.122,.011,brass)
  rod(x-1.026,2.58,.185,x+1.026,2.58,.185,.021,brass)
  box(x,sill-.058,.075,1.984,.06,.182,wood)
  for(let i=0;i<17;i++)box(x+(i-8)*.075,.445,.113,.055,.617,.145,0xbfae8c)
  for(const h of [.194,.68])rod(x-.7,h,.12,x+.7,h,.12,.028,0xa49679)
 }
 for(const s of [-1,1])box(s*.826,1.173,-.027,.08,2.346,.365,0x443028)
 box(0,2.386,-.027,1.735,.092,.365,0x443028)
 box(0,-.024,-.067,1.59,.046,.273,steel)
 panel(0,2.52,.053,.5,.176,print(256,90,(g,w,h)=>{
  g.fillStyle='#0a7f51';g.fillRect(0,0,w,h)
  g.fillStyle='white';g.font='bold 54px Arial';g.textAlign='center';g.fillText('SALIDA',128,64)
  g.strokeStyle='white';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8)
 }))
 cyl(1.115,1.113,.14,.094,.418,0xcf2017)
 cyl(1.115,1.344,.14,.094,.057,0xc41c18,.042)
 box(1.115,1.396,.14,.17,.044,.035,black)
 box(1.115,1.124,.233,.119,.155,.01,white)
 rod(1.207,1.365,.143,1.253,1.008,.15,.02,black)
 for(const x of [-1.124,1.124]){
  box(x,2.446,.173,.284,.395,.305,black)
  rod(x,2.395,.322,x,2.395,.337,.107,0x3c3934)
  rod(x,2.395,.34,x,2.395,.35,.051,black)
 }
 for(const x of [-.558,.551]){
  box(x,2.382,.1,.132,.068,.123,black)
  cyl(x,2.48,.1,.016,.136,brass)
  cyl(x,2.591,.1,.032,.136,brass,.086)
  cyl(x,2.661,.1,.089,.009,0xfedb93)
 }
}

function rightWall({print,rand,glass},f){
 const {box,panel,cyl}=f
 // La vitrina enfriadora está entre la equipación roja y los dos cuadros pequeños.
 const u=-1.175
 box(u,1.016,.303,.864,2.032,.57,0x818991)
 for(let i=0;i<5;i++)box(u,.028+i*.016,.596,.76,.006,.02,black)
 box(u,.922,.594,.766,1.588,.02,0x27323a)
 for(let row=0;row<5;row++){
  const y=.159+.308*row
  box(u,y,.624,.74,.018,.104,0xe7ded4)
  for(let j=0;j<7;j++){
   const x=u+(j-3)*.1,col=row%3===0?0x67432a:0x1e462c
   cyl(x,y+.096,.636,.038,.17,col)
   cyl(x,y+.201,.636,.039,.04,col,.015)
   cyl(x,y+.247,.636,.015,.055,col)
   cyl(x,y+.274,.636,.017,.01,brass)
   cyl(x,y+.091,.636,.039,.073,[0xecc362,0xa6271f,0xf5ebca][row%3])
   cyl(x,y+.107,.636,.0395,.009,brass)
   box(x,y+.084,.675,.048,.024,.004,row%3===1?white:0x502e18)
  }
 }
 for(const s of [-1,1])box(u+.4*s,.929,.651,.044,1.642,.118,steel)
 for(const y of [.137,1.722])box(u,y,.65,.82,.055,.11,steel)
 box(u,.931,.698,.748,1.544,.015,0x97aebe,0,glass)
 box(u-.387,1,.746,.028,.381,.084,black)
 box(u,1.818,.612,.825,.093,.083,0x393e3d)
 panel(u+.17,1.817,.657,.152,.058,print(128,48,(g,w,h)=>{
  g.fillStyle='#160f11';g.fillRect(0,0,w,h)
  g.font='bold 40px monospace';g.fillStyle='#ff5944';g.fillText('3.5°',19,37)
 }))
 box(u,1.942,.612,.85,.153,.083,0xbecdd3)
 panel(u,1.942,.66,.72,.132,print(512,96,(g,w,h)=>{
  g.fillStyle='#bbced2';g.fillRect(0,0,w,h)
  g.textAlign='center';g.font='italic bold 50px Georgia';g.fillStyle='#24424b';g.fillText('Cervezas',256,66)
 }))
 for(const [x,red,num] of [[-2.37,true,'7'],[.93,false,'10'],[1.87,false,'9']]){
  const art=print(320,384,(g,w,h)=>{
   g.fillStyle=red?'#e7d5bc':'#2e2e33';g.fillRect(0,0,w,h)
   g.fillStyle=red?'#952324':'#efe9d9'
   g.beginPath()
   for(const p of [[93,30],[128,23],[191,23],[232,33],[302,103],[253,144],[230,119],[239,356],[76,354],[86,122],[64,148],[17,105]])g.lineTo(...p)
   g.closePath();g.fill()
   g.strokeStyle=red?'#f4cbad':'#907742'
   g.lineWidth=8;g.beginPath();g.arc(160,21,32,0,PI);g.stroke()
   g.lineWidth=4
   for(const s of [-1,1])for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(160+s*(46+i*10),32);g.lineTo(160+s*(119+i*6),114-i*5);g.stroke()
   }
   g.fillStyle=red?'#edbd8a':'#383433';g.textAlign='center';g.font='bold 25px Arial';g.fillText('ROBLEDO',160,122)
   g.font='bold 100px Arial';g.fillText(num,160,222)
   for(let i=0;i<23;i++){
    g.lineWidth=1.6;g.strokeStyle=red?'#f3d9b469':'#241b197e'
    const a=94+rand()*105,b=66+rand()*265
    g.beginPath();g.moveTo(a,b)
    for(let j=1;j<12;j++)g.lineTo(a+j*3,b+(rand()-.5)*25-j)
    g.stroke()
   }
  })
  picture(f,x,2.053,.79,.994,art)
 }
 for(let i=0;i<2;i++)picture(f,-.269,1.713+.412*i,.435,.291,print(280,176,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,140)
  grad.addColorStop(0,'#879099');grad.addColorStop(1,'#ecc587')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  g.fillStyle='#26201e';g.fillRect(0,126,w,h)
  g.save();g.translate(140,90);g.scale(i?1:-1,1)
  g.beginPath();g.ellipse(6,0,55,21,0,0,2*PI);g.fill()
  g.beginPath()
  for(const p of [[-16,-10],[-45,-40],[-50,-52],[-55,-43],[-76,-27],[-69,-21],[-50,-26],[-43,7]])g.lineTo(...p)
  g.fill()
  for(const a of [-42,-30,37,47])g.fillRect(a,8,7,37)
  g.restore()
 }))
}

function darts({print},f){
 const {box,rod,panel}=f
 const cabinet=0x143d31
 box(0,.521,.048,.654,1.04,.454,black)
 box(0,1.615,-.052,.692,1.369,.276,cabinet)
 box(0,1.022,.123,.694,.204,.259,black)
 box(0,2.568,-.082,.384,.232,.085,black)
 panel(0,2.568,-.035,.328,.184,print(64,32,(g,w,h)=>{
  g.fillStyle='#fff9d6';g.fillRect(0,0,w,h)
 }))
 box(0,2.284,.096,.73,.147,.38,0x542a22)
 box(0,2.2,.118,.625,.025,.267,0xffdb94)
 rod(0,1.691,.08,0,1.691,.146,.328,black)
 const dart=print(512,512,g=>{
  g.translate(256,256);g.fillStyle='#141618';g.fillRect(-256,-256,512,512)
  const nums=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
  for(let i=0;i<20;i++){
   for(const [r,band] of [[204,true],[192,false],[129,true],[117,false]]){
    g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-PI*.55,-PI*.45);g.closePath()
    g.fillStyle=band?(i%2?'#197456':'#b52e1b'):(i%2?'#e7d9b2':'#221d1a')
    g.fill();g.lineWidth=1.6;g.strokeStyle='#c2b397';g.stroke()
   }
   g.fillStyle='#eee1ce';g.font='28px Arial';g.textAlign='center';g.fillText(nums[i],0,-214)
   g.rotate(PI/10)
  }
  for(const [r,c] of [[21,'#06684f'],[11,'#cc402d']]){
   g.beginPath();g.arc(0,0,r,0,PI*2);g.fillStyle=c;g.fill();g.stroke()
  }
 })
 panel(0,1.691,.15,.652,.652,dart)
 panel(0,1.024,.279,.533,.143,print(512,128,(g,w,h)=>{
  g.fillStyle='#1f1817';g.fillRect(0,0,w,h)
  g.fillStyle='#ef3824';g.font='bold 80px monospace';g.fillText('501',18,90);g.fillText('501',344,90)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   g.fillStyle=j===1?'#e6ad42':'#afa695';g.fillRect(208+i*27,28+j*27,18,18)
  }
 }))
}

function television({print,glass,rand},f){
 const {box,panel,ball,cyl}=f
 box(0,2.175,0,1.31,.772,.1,black)
 const football=print(768,432,(g,w,h)=>{
  for(let i=0;i<12;i++){
   g.fillStyle=i%2?'#488a43':'#519649';g.fillRect(i*64,0,64,h)
  }
  g.strokeStyle='#ececd6';g.lineWidth=3
  g.strokeRect(38,-6,694,444);g.strokeRect(384,-5,348,442)
  g.beginPath();g.arc(384,216,83,0,2*PI);g.stroke()
  for(let i=0;i<2;i++){
   g.strokeRect(i?612:38,83,118,266);g.strokeRect(i?684:38,151,46,130)
   for(let j=0;j<11;j++){
    const x=j?80+i*215+rand()*384:62+i*644,y=j?rand()*362+51:209
    g.fillStyle='#193e236e';g.fillRect(x-4,y+11,21,6)
    g.fillStyle=i?'#b41619':'white';g.fillRect(x-5,y-7,10,14)
    g.fillStyle='#271f1a';g.fillRect(x-3,y-13,6,6)
    g.fillStyle=i?'#1a2d49':'#ededed';g.fillRect(x-6,y+7,4,8);g.fillRect(x+3,y+7,4,8)
   }
  }
  g.fillStyle='white';g.beginPath();g.arc(470,246,5,0,7);g.fill()
  g.fillStyle='#132946';g.fillRect(24,18,310,40)
  g.fillStyle='#b12824';g.fillRect(111,18,71,40)
  g.fillStyle='#fff';g.font='bold 26px Arial';g.fillText('ROB   2 - 1   VIS    86:24',38,48)
 })
 panel(0,2.175,.054,1.248,.707,football)
 for(const i of [-1,0,1]){
  const x=i*.399,h=i===0?1.433:1.168,col=i===0?0xf9b517:0x9a201a
  box(x,.34,0,.249,.68,.283,black)
  box(x,.743,0,.344,.25,.355,col)
  box(x,.753,.186,.126,.118,.028,steel)
  box(x,.756,.203,.082,.022,.009,black)
  if(i===0){
   box(x,1.161,-.134,.361,.637,.078,col)
   for(const s of [-1,1])box(s*.159,1.16,.031,.039,.614,.294,col)
   box(x,1.179,.174,.298,.59,.017,0xadd7de,0,glass)
   box(x,1.492,0,.366,.069,.364,col)
  }else{
   ball(x,1.04,0,.187,.209,.187,0xd7e9ef,glass)
   cyl(x,1.237,0,.108,.041,col,.062)
  }
  for(let j=0;j<(i===0?48:20);j++){
   const palette=[0xe8a420,0x91c745,0x134b9c,0xa02321,0xeee9bf,0x7d4186]
   ball(x+((j%3)-1)*.091+rand()*.015,.894+Math.floor(j/6)*.071,(j%6<3?-.054:.076)+rand()*.018,.047,.049,.048,palette[Math.floor(rand()*6)])
  }
 }
}
