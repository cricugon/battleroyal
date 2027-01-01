import * as T from 'three'
import {hairColors,skinColors} from './avatarCatalog.js'
import {fieldColors,paintEchato} from './echatoOutfit.js'

// Garment prints are projected in the bind pose, before the skeleton moves.
// Each design is shared by both bodies. Front, back and sleeves occupy
// separate columns so a number never runs across the arms or reads backwards.
const cloths=new Map(),cuts=new WeakMap()
const privateCuts={
 builder:{cache:new WeakMap(),width:.24,depth:128},
 echato:{cache:new WeakMap(),width:.31,depth:160},
 caballista:{cache:new WeakMap(),width:.22,depth:103},
 tendero:{cache:new WeakMap(),width:.26,depth:124}
}
const designs=[
 ['#974034','#294666','#dac398'],['#1f5346','#18362f','#e6bc51'],
 ['#ff641c','#313d52','#fff13f'],['#727248','#666340','#c6bd83'],
 ['#273141','#242a37','#f2dc32'],['#2464a7','#215693','#f1b553'],
 ['#c91f32','#18305c','#ffda67'],['#f5f4ea','#18334d','#18334d','#56b2df'],
 ['#b52e35','#364862','#241b29'],['#146351','#253042','#f0b858','#f3e7c9'],
 ['#12a3af','#163e58','#f4f8ff'],['#272c35','#1a1d23','#f9b72e'],
 ['#e44332','#bd2323','#f9fafb'],['#562696','#211844','#51f2ef'],
 ['#ddeafa','#536a8a','#156096'],['#161921','#161921','#f3c25c']
]
// Estampados propios de los habitantes del pueblo, fuera del catálogo.
const groundskeeper=['#573a32','#38403e','#ecdab0']
const rider=['#f1f1ec','#202945','#a56d46']
const investor=['#433123','#25303a','#d7ad68','#e5d7ba']
const grocer=['#202941','#343944','#ffcb50']
const tobacconist=['#37534f','#3b3634','#bda371']
function colors(outfit){
 if(outfit==='builder')return ['#206080','#273746','#f5ae3c']
 if(outfit==='labourer')return ['#df621b','#2d404a','#f7d449','#24354a']
 if(outfit==='mueblista')return ['#386355','#33414e','#f3c26b']
 if(outfit==='axel')return ['#727f40','#394733','#daad60','#497259']
 if(outfit==='mechanic')return ['#23579f','#184586','#8acbff']
 if(outfit==='municipal')return ['#a8c9de','#303d52','#1a5066']
 if(outfit==='estanquero')return tobacconist
 return outfit==='tendero'?grocer:outfit==='echato'?fieldColors:outfit==='alguacil'?groundskeeper:outfit==='caballista'?rider:outfit==='investor'?investor:designs[outfit]
}
export function sleeveColors(outfit){
 const [shirt,,trim,sleeve=shirt]=colors(outfit)
 return [sleeve,trim]
}

function print(outfit,lite){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=lite?512:1024
 const c=canvas.getContext('2d')
 if(lite)c.scale(.5,.5)
 const [shirt,trousers,accent,sleeve=shirt]=colors(outfit)
 const sport=outfit===6||outfit===7
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(x,y,w,h,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)
 }
 function path(color,...xy){
  c.beginPath()
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.closePath();c.fillStyle=color;c.fill()
 }
 function label(text,x,y,w,size,color,edge){
  c.font='900 '+size+'px Arial,sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  if(edge){c.strokeStyle=edge;c.lineWidth=size*.065;c.strokeText(text,x,y,w)}
  c.fillStyle=color;c.fillText(text,x,y,w)
 }
 function snap(x,y,r=4){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#0d151def';c.fill()
  rect(x-1,y-2,3,2,'#d7e1d5')
 }
 function pocket(x,y,w,h){
  rect(x+2,y+5,w,h,'#05131c70')
  rect(x,y,w,h,shirt)
  rect(x+w*.38,y,w*.18,h,'#0002')
  line(x+3,y+3,w-6,h-6,'#fff3',1.5)
  path('#0b111864',x,y+3,x+w,y+3,x+w,y+22,x+w*.5,y+32,x,y+22)
  path(shirt,x,y,x+w,y,x+w,y+17,x+w*.5,y+27,x,y+17)
  rect(x,y,w,16,'#fff1');snap(x+w*.5,y+16)
 }
 function stripe(y,h){
  rect(0,y,1024,h,accent)
  rect(0,y+h*.21,1024,h*.58,'#dae5d9')
  rect(0,y+h*.22,1024,2,'#fff')
  rect(0,y+h,1024,2,'#0006')
 }
 function badge(x,y){
  path('#e7c86d',x-24,y-25,x+24,y-25,x+22,y+9,x,y+28,x-22,y+9)
  path('#1a3444',x-20,y-21,x+20,y-21,x+18,y+6,x,y+23,x-18,y+6)
  if(sport){
   rect(x-14,y-14,28,5,accent)
   label('R',x,y+3,28,23,'#fff')
  }else if(outfit===1){
   path(accent,x-15,y-14,x-9,y-14,x+12,y+10,x+10,y+13)
   path(accent,x+15,y-14,x+9,y-14,x-12,y+10,x-10,y+13)
   rect(x-10,y-31,20,5,accent)
  }else label('112',x,y,34,15,'#f8e696')
 }
 rect(0,0,1024,620,shirt)
 rect(0,620,1024,404,trousers)
 rect(896,0,128,1024,sleeve)
 if(outfit===3){
  // Repeatable, irregular clusters in four tones, without touching game RNG.
  let seed=131
  function noise(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
  for(let i=0;i<1450;i++){
   const x=noise()*1024,y=noise()*1024,s=8+noise()*31
   const shape=[]
   for(let j=0;j<13;j++){
    const a=6.283*j/13,r=s*(.38+noise())
    shape.push(x+r*Math.cos(a)*1.24,y+r*Math.sin(a)*.78)
   }
   path(['#434b30','#978554','#353327','#5b6741','#a49a71'][i%5],...shape)
  }
 }
 if(outfit==='builder'||outfit==='labourer'){
  rect(0,0,896,125,'#243545')
  rect(0,116,896,10,accent)
  rect(217,0,16,576,'#152c41')
  for(let y=125;y<558;y+=62)snap(225,y)
  pocket(80,210,109,99)
  rect(113,169,10,44,'#e84329')
  rect(131,159,9,54,'#ffd140')
  rect(274,208,92,42,'#213e55')
  label('OBRAS',320,230,80,22,'#fff')
  label('OBRAS',672,208,276,51,'#fff')
  label('LA BOLEA',672,268,276,51,accent)
  stripe(420,37)
  if(outfit==='labourer')stripe(480,37)
  rect(0,576,896,41,'#28282a')
  rect(199,578,50,37,'#a7a291')
  stripe(877,25)
 }else if(outfit==='mechanic'){
  rect(0,0,896,126,'#16365d')
  rect(0,119,896,10,accent)
  rect(895,140,130,38,'#103565')
  rect(895,149,130,15,accent)
  rect(215,0,18,626,'#112944')
  rect(222,0,4,595,'#b1b8c2')
  path('#152a42',124,0,163,109,224,45,287,109,324,0)
  for(const x of [68,278])pocket(x,193,101,96)
  label('GG',331,163,84,48,'#ecf5ff')
  label('TALLER',672,205,296,49,'#97c3ed')
  label('GARCÍA',672,275,296,68,'#fff')
  label('GONZÁLEZ',672,337,296,52,'#fff')
  rect(0,589,895,31,'#16365d')
  rect(0,932,895,13,'#85abd2')
 }else if(outfit==='municipal'){
  for(let i=0;i<1024;i+=10)rect(i,0,1.8,i<896?620:1024,'#224e7924')
  rect(212,0,23,620,'#82a2bd')
  path('#d7e4f0',109,0,152,112,224,45,296,112,339,0)
  for(let y=76;y<590;y+=83)snap(224,y,5)
  pocket(285,194,88,84)
  rect(284,162,94,29,accent)
  label('ROBLEDO',331,177,76,15,'#fff')
  rect(0,595,896,26,'#492d1d')
 }else if(outfit==='axel'){
  // Franela de cuadros bajo el chaleco. Las mangas tienen su propia escala UV.
  const leather='#70482c',edge='#364327'
  rect(0,0,448,620,sleeve)
  for(const [x,w,dx,dy] of [[0,448,52,54],[896,128,19,40]]){
   for(let i=0;i<w;i+=dx){
    rect(x+i,0,dx*.32,620,'#152c2688')
    rect(x+i+dx*.6,0,dx*.07,620,'#dfdfa78c')
   }
   for(let j=0;j<620;j+=dy){
    rect(x,j,w,dy*.32,'#11281c77')
    rect(x,j+dy*.6,w,dy*.07,'#e1ddac80')
   }
  }
  rect(896,515,128,74,'#294939')
  rect(896,520,128,3,'#b3b58a')
  snap(956,553,7)
  rect(214,0,20,190,'#234533')
  snap(224,124,6)
  // Canesú de ante, ribetes y cuatro bolsillos de fuelle con corchetes.
  rect(448,0,448,108,edge)
  rect(448,100,448,3,'#b0a374')
  line(527,274,290,245,edge,4)
  rect(518,265,308,46,edge)
  for(const s of [-1,1]){
   c.save();c.translate(224,0);c.scale(s,1)
   path(shirt,82,0,224,0,224,620,0,620,0,182)
   path(edge,82,0,95,0,11,190,11,620,0,620,0,180)
   path(leather,94,0,224,0,224,170,51,117)
   path('#bd985d',55,108,224,160,224,164,54,112)
   path('#84976a',0,53,60,7,82,45,56,111)
   pocket(36,196,108,110)
   pocket(27,401,133,156)
   rect(27,391,133,13,edge)
   rect(36,186,108,13,edge)
   c.restore()
  }
  rect(221,182,6,424,'#b89c63')
  rect(217,180,14,30,accent);rect(221,189,6,15,leather)
  // Trucha bordada sobre el bolsillo izquierdo.
  path(edge,282,260,340,260,337,283,311,297,285,283)
  path(accent,289,275,302,266,319,273,331,267,329,283,319,277,302,283)
  rect(298,272,4,4,edge)
  rect(0,586,896,31,edge)
  rect(0,612,896,19,leather)
  line(202,609,44,24,accent,4)
  for(const x of [68,255]){
   rect(x,789,125,70,'#293828')
   line(x+5,793,115,62,'#899467')
  }
  rect(0,885,896,139,'#5e422e')
  rect(0,885,896,12,'#33261d')
  rect(0,899,896,2,'#b99b6d')
 }else if(outfit==='echato'){
  paintEchato({rect,line,path,pocket,snap})
 }else if(outfit==='estanquero'){
  // Chaqueta de punto con dos bolsillos, camisa cruda y bolígrafo en el pecho.
  for(let x=0;x<1024;x+=5)rect(x,0,1.3,612,'#d7e8d526')
  path('#eee6c9',107,0,341,0,224,274)
  for(const s of [-1,1]){
   path('#263b35',224+s*121,0,224+s*106,0,224,246,224,282)
   path('#fff8dc',224+s*31,0,224+s*99,38,224+s*54,106,224,58)
   rect(224+s*138-48,478,96,11,'#223730')
  }
  rect(212,264,24,343,'#263b35')
  for(let y=274;y<610;y+=81)snap(224,y,8)
  rect(328,159,9,65,'#262238');rect(330,161,4,36,accent)
  rect(283,207,98,72,shirt);rect(282,199,100,11,'#273b35')
 }else if(outfit==='mueblista'){
  // Camisa de cuadros, mandil de cuero, remaches y lápiz de carpintero.
  for(let i=0;i<1024;i+=43){
   rect(i,0,13,620,'#152c2980')
   rect(i+19,0,2,620,'#bad29a76')
   if(i<620){
    rect(0,i,1024,13,'#152c2980')
    rect(0,i+19,1024,2,'#bad29a76')
   }
  }
  const leather='#99552e'
  rect(0,488,896,41,'#63371e')
  for(const s of [-1,1]){
   path('#cc8543',224+s*71,0,224+s*94,0,224+s*116,211,224+s*91,211)
   path('#285044',224,61,224+s*60,0,224+s*81,82,224+s*42,133)
  }
  path(leather,0,619,0,498,83,374,102,171,346,171,365,374,448,498,448,619)
  rect(108,186,232,4,accent)
  for(const x of [126,322])snap(x,211,7)
  rect(307,233,12,116,'#e7441c')
  rect(308,236,10,7,accent)
  rect(228,295,116,76,'#723b24')
  line(234,300,104,64,accent)
  line(59,433,331,159,accent,3)
  rect(59,429,331,14,'#613a23')
  rect(182,439,4,149,accent)
 }else if(outfit==='tendero'){
  // El mandil sigue la deformación de la camisa al atender a un cliente.
  const bib='#315794'
  rect(0,484,896,35,bib)
  rect(896,320,128,704,'#dfad8e')
  rect(896,320,128,9,'#522b2244')
  rect(896,295,128,6,'#eee8df')
  rect(896,306,128,6,accent)
  for(const s of [-1,1]){
   path(bib,224+s*81,0,224+s*105,0,224+s*94,222,224+s*71,222)
   path('#ccdbfa',224+s*83,0,224+s*85,0,224+s*75,189,224+s*73,189)
  }
  path(bib,0,620,0,497,91,380,119,189,329,189,357,380,448,497,448,620)
  rect(123,195,202,5,accent)
  for(const x of [141,307])snap(x,213,6)
  label('M',224,290,145,128,accent)
  label('SÚPER M',224,377,183,36,'#fffaf1')
  line(122,453,204,121,'#aec0d2');rect(120,450,208,6,accent)
  rect(268,455,2,118,'#aec0d2')
 }else if(outfit==='investor'){
  // Chaleco ribeteado, camisa de lino, pañuelo de seda y hebilla de latón.
  const leather='#70402a',seam='#bd8854',scarf='#9c2621'
  rect(0,0,448,619,sleeve)
  for(let x=14;x<448;x+=12)rect(x,0,1.5,591,'#693e2f26')
  rect(214,0,20,600,'#a391704d')
  for(let y=252;y<597;y+=71)snap(224,y,5)
  for(const s of [-1,1]){
   c.save()
   c.translate(224,0)
   c.scale(s,1)
   path(shirt,78,0,224,0,224,598,89,618,23,562,23,322)
   path(leather,80,2,163,0,147,107,117,131,144,157,24,342)
   path(seam,144,157,23,345,23,338,140,154)
   path('#0004',145,157,24,355,24,345)
   path(leather,45,403,168,387,168,407,45,423)
   path(accent,45,403,168,387,168,390,45,406)
   path('#e8d9ba',82,93,0,198,65,21)
   path(scarf,0,56,84,38,77,91,0,214)
   path('#561613',0,114,77,75,0,150)
   path('#e1b580',0,180,69,101,0,187)
   for(let i=1;i<5;i++){
    const x=12*i,y=149-14*i
    path(accent,x-6,y,x,y-6,x+6,y,x,y+6)
   }
   c.restore()
  }
  for(const y of [365,443,521]){
   rect(189,y-6,70,12,leather)
   for(const x of [190,258]){
    c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fillStyle=accent;c.fill()
    snap(x,y)
   }
  }
  rect(896,470,128,72,leather)
  for(const y of [475,534])rect(896,y,128,3,seam)
  for(const x of [939,981])snap(x,502,7)
  rect(0,586,896,52,'#261914')
  for(const y of [592,632])rect(0,y,896,2,seam)
  for(const x of [117,314,543,780])rect(x,583,16,58,leather)
  for(const [rx,ry,col] of [[53,32,accent],[47,26,shirt],[41,22,seam],[26,18,accent],[19,12,'#287e80']]){
   c.beginPath();c.ellipse(224,610,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()
  }
 }else if(outfit==='caballista'){
  // Cuadros de dos azules con una raya tostada. La manga tiene otra escala.
  function plaid(x,y,w,h,dx,dy){
   c.save()
   c.beginPath();c.rect(x,y,w,h);c.clip()
   for(const [color,f,size] of [['#2758a5a8',0,.23],['#75a7e38a',.49,.22],['#87503259',.72,.095]]){
    for(let i=0;i<w;i+=dx)rect(x+i+f*dx,y,dx*size,h,color)
    for(let i=0;i<h;i+=dy)rect(x,y+i+f*dy,w,dy*size,color)
   }
   c.restore()
  }
  plaid(0,0,896,620,48,53)
  plaid(896,0,128,375,18,40)
  rect(896,315,128,6,'#001c4666')
  rect(896,324,128,46,'#fff5')
  rect(896,370,128,5,'#001c46a8')
  rect(896,375,128,649,'#c38b6d')
  rect(896,375,128,9,'#522b2244')
  rect(208,0,32,590,'#fff2')
  for(const x of [208,238])rect(x,0,2,590,'#16284f99')
  for(let y=149;y<589;y+=82){
   for(const [r,color] of [[7,'#18325799'],[5,'#fffcee'],[1.9,'#47516c']]){
    c.beginPath();c.arc(224,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
   }
  }
  line(259,199,103,103,'#193255a0')
  rect(259,199,103,12,'#f3f5ff66')
  rect(0,582,896,56,'#59301e')
  for(const y of [587,631])rect(0,y,896,2,accent)
  for(const x of [128,316,551,766])rect(x,581,17,60,trousers)
  line(192,591,60,37,'#d8d1b8',6)
  rect(228,608,31,5,'#e1d4b8')
  for(const x of [66,263,522,703])line(x,645,118,78,'#b0927155')
 }else if(outfit==='alguacil'){
  // Camiseta de la cuadrilla municipal con una encina serigrafiada.
  for(const x of [224,672]){
   label('ROBLEDO',x,212,214,44,accent)
   c.beginPath();c.arc(x,304,58,0,Math.PI*2);c.strokeStyle=accent;c.lineWidth=4;c.stroke()
   path(accent,x-30,334,x-6,328,x-6,308,x-28,293,x-22,286,x,300,x+22,282,x+31,287,x+6,310,x+7,328,x+29,334)
   for(const [u,v,r] of [[-25,288,14],[-8,279,17],[10,277,15],[24,286,15]]){
    c.beginPath();c.arc(x+u,v,r,0,Math.PI*2);c.fillStyle=accent;c.fill()
   }
   label('MANTENIMIENTO',x,390,215,25,accent)
  }
  for(const y of [318,328])rect(896,y,128,5,accent)
  rect(0,599,896,31,'#221b19')
  line(197,599,55,31,'#9b8565',4)
  for(const x of [62,263])line(x,693,118,74,'#b3a885',2)
 }else if(sport){
  for(const x of [224,672]){
   for(let i=-2;i<=2;i++)rect(x+94*i-23,0,46,620,outfit===7?'#56b2df':'#8c0c2426')
   for(const side of [-1,1]){
    for(let i=0;i<3;i++)rect(x+side*(143+i*12)-3,0,6,620,accent)
    rect(x+side*145-4,630,9,355,shirt)
   }
  }
  rect(896,0,128,615,outfit===7?'#56b2df':shirt)
  rect(896,332,128,18,accent)
  rect(896,356,128,7,accent)
  const n=outfit===6?'10':'9'
  label('ROBLEDO',672,173,244,48,accent,shirt)
  label(n,672,342,274,282,accent,shirt)
  label(n,224,381,138,122,accent,shirt)
  label(n,132,723,53,40,accent)
  badge(300,234)
  path( accent,121,240,143,224,159,224,137,240)
  rect(0,603,896,10,accent)
  rect(0,793,896,16,accent)
  rect(0,809,896,220,outfit===7?'#f5f4ea':'#c91f32')
  for(const y of [833,847])rect(0,y,896,7,accent)
 }else if(outfit>=8){
  // Front and back centres are 224 and 672. The rightmost strip wraps
  // both sleeves and is sampled at 78% of the torso's vertical scale.
  const dark='#151a23',ivory='#fff4db'
  function chevron(x,y,h,tint){
   path(tint,x-224,y,x,y+128,x+224,y,x+224,y+h,x,y+128+h,x-224,y+h)
  }
  function zipper(){
   rect(218,0,12,596,'#0e1224ba')
   rect(223,0,2,596,'#ffffff95')
   rect(220,172,8,27,'#c7c7bb')
  }
  function checks(x,y,n,rows,d){
   for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    rect(x+i*d,y+j*d,d,d,(i+j)%2?dark:'#fff')
   }
  }
  if(outfit===8){
   for(let x=0;x<1024;x+=64){
    rect(x,0,34,620,'#190e2088')
    rect(x+14,0,3,620,'#edc0a444')
   }
   for(let y=0;y<620;y+=64){
    rect(0,y,1024,34,'#150c1dbb')
    rect(0,y+14,1024,3,'#edc0a44c')
   }
   pocket(258,269,97,92)
   rect(216,0,16,620,'#261626aa')
   for(let y=179;y<600;y+=75)snap(224,y,5)
   rect(0,594,896,26,'#462c1f')
   line(198,596,52,22,'#ac7946',5)
  }
  if(outfit===9){
   for(const y of [564,585,607])rect(0,y,896,10,ivory)
   for(const y of [406,433])rect(896,y,128,15,shirt)
   for(let y=170;y<555;y+=69)snap(224,y,6)
   for(const s of [-1,1]){
    const x=224+s*107
    path(ivory,x-10,411,x+7,411,x+44*s+7,493,x+44*s-10,493)
   }
   label('R',299,251,92,116,ivory,accent)
   label('ROBLEDO',672,223,297,58,ivory,accent)
   label('76',672,360,196,186,ivory,accent)
  }
  if(outfit===10){
   rect(0,0,1024,190,trousers)
   for(const [x,y,r] of [[298,253,41],[672,279,78],[960,224,29]]){
    rect(x-r,y-r/3,2*r,2*r/3,accent)
    rect(x-r/3,y-r,2*r/3,2*r,accent)
   }
   label('112',145,255,90,49,ivory)
   label('EMERGENCIAS',672,407,290,34,ivory)
   stripe(448,34);stripe(492,13);stripe(858,22)
   zipper()
  }
  if(outfit===11){
   for(const x of [224,672]){
    for(let i=0;i<5;i++)chevron(x,74+16*i,11,'#ffffff20')
    chevron(x,158,24,accent);chevron(x,190,7,ivory)
    for(const s of [-1,1])rect(x+s*125,648,11,214,accent)
   }
   for(const y of [220,254])rect(896,y,128,19,accent)
   zipper()
   rect(566,316,212,86,dark);line(569,319,206,80,accent,5)
   label('N-322',672,362,182,57,ivory)
   label('ROBLEDO',672,428,143,23,accent)
   label('322',300,297,68,31,ivory)
  }
  if(outfit===12){
   rect(0,0,1024,179,dark)
   checks(0,178,32,2,32);checks(0,557,32,1,32)
   for(const x of [224,672]){
    rect(x-91,264,182,159,accent)
    line(x-85,270,170,147,dark,5)
    label('22',x,349,150,117,dark)
    label('RALLY',x,471,184,47,'#fff')
    for(const s of [-1,1])rect(x+s*129,611,20,410,dark)
   }
  }
  if(outfit===13){
   for(const x of [224,672]){
    chevron(x,36,205,'#251346')
    for(const [y,h,color] of [[61,8,accent],[84,44,'#ec44a5'],[143,38,accent],[196,12,'#fff1c8']]){
     chevron(x,y,h,color)
     rect(896,y+36,128,h,color)
    }
    for(const s of [-1,1]){
     rect(x+134*s,634,16,310,accent)
     rect(x+121*s,634,8,310,'#ec44a5')
    }
   }
   zipper()
  }
  if(outfit===14){
   for(let i=0;i<310;i++){
    const x=(i*17%83)*13,y=(i*i*31+i*7)%1024
    const color=['#87a2c6','#476a92','#fff','#325279','#b8cce1'][i%5]
    rect(x,y,39,26,color);rect(x+13,y-13,39,26,color)
   }
   for(const x of [224,672]){
    rect(x-224,195,448,102,trousers)
    for(const s of [-1,1])rect(x+110*s-14,0,28,597,'#202e45')
   }
   label('ALPINO',672,247,162,36,'#fff')
   label('❄',284,249,75,64,'#fff')
   rect(0,567,1024,43,dark)
   zipper()
  }
  if(outfit===15){
   const gold=c.createLinearGradient(0,0,1024,0)
   for(let i=0;i<=16;i++)gold.addColorStop(i/16,[accent,'#fff3b3','#c77925','#fee092'][i%4])
   for(const x of [224,672]){
    chevron(x,9,10,gold);chevron(x,30,30,gold)
    for(const s of [-1,1]){
     rect(x+137*s-7,607,14,380,gold)
     rect(x+119*s-2,607,4,380,gold)
    }
   }
   for(const [x,y,size] of [[302,283,.39],[672,320,1]]){
    c.save();c.translate(x,y);c.scale(size,size)
    label('100',0,0,180,99,gold)
    for(const s of [-1,1])for(let i=0;i<11;i++){
     const a=i*.174+.1
     c.save();c.scale(s,1);c.rotate(-a);c.translate(0,124)
     path(gold,0,1,8,9,30,19,17,3)
     path(gold,0,1,7,-11,24,-22,14,-3)
     c.restore()
    }
    c.restore()
   }
   label('ROBLEDO',672,500,164,29,gold)
   zipper()
   for(const y of [351,379,407])rect(896,y,128,15,gold)
   rect(0,588,896,12,gold)
  }
 }else{
  if(outfit===1){
   rect(0,0,1024,194,trousers)
   rect(0,193,1024,4,accent)
   label('GUARDIA',672,240,240,47,'#f8f2d6')
   label('CIVIL',672,288,165,47,'#f8f2d6')
   badge(302,240)
   rect(100,226,91,26,'#112920')
   label('GUARDIA CIVIL',145,240,82,15,'#f9f4d3')
  }
  if(outfit===2||outfit===4){
   stripe(394,47);stripe(467,47)
   stripe(820,24);stripe(863,24)
   if(outfit===2){
    for(const x of [224,672])for(const side of [-1,1]){
     rect(x+side*115-18,0,36,394,accent)
     rect(x+side*115-11,0,22,394,'#e1e4dc')
    }
    rect(574,191,196,86,trousers)
    label('CONSERVACIÓN',672,214,178,22,'#fff')
    label('CARRETERAS',672,250,178,26,accent)
    rect(260,225,65,28,'#b8212b')
    line(261,226,63,26,'#fff')
    label('N-322',292,240,54,17,'#fff')
   }else{
    rect(0,0,1024,176,'#ac2720')
    label('BOMBEROS',672,239,258,47,'#f8e64a')
    label('ROBLEDO',672,286,165,26,'#eee')
    badge(297,229)
    label('BOMBEROS',145,224,99,19,'#f6df44')
   }
  }
  if(outfit===5){
   rect(0,0,1024,180,'#18355a')
   rect(0,177,1024,9,accent)
   rect(557,198,230,106,'#173454')
   line(562,203,220,96,'#cfdeec')
   label('FONTANERÍA',672,234,201,29,'#fff')
   label('ROBLEDO',672,273,183,34,accent)
   rect(251,211,95,34,'#f7f5de')
   label('ROBLEDO',299,230,87,18,'#193456')
   for(let i=0;i<3;i++)rect(113+i*9,242-i*6,7,46,['#ffab16','#ddd','#ec3c35'][i])
  }
  if(outfit===3){
   for(const x of [104,252]){
    rect(x,224,92,26,'#383d25')
    label(x<200?'ROBLEDO':'EJÉRCITO',x+46,237,85,18,'#dbd4a0')
   }
  }
  if(outfit>0){
   rect(218,0,12,620,'#0c172754')
   rect(221,0,2,620,'#dcd7ad91')
   if(outfit!==3){
    pocket(92,269,102,105)
    pocket(254,269,102,105)
   }
   rect(0,576,896,41,'#28282a')
   for(const x of [132,320,565,755])rect(x,573,16,46,'#12151c')
   rect(199,578,50,37,'#73716a')
   rect(204,583,40,27,'#2b2c2d')
   rect(896,574,128,33,'#161c2db3')
  }else{
   pocket(258,268,98,105)
   for(let y=230;y<575;y+=70)snap(224,y)
  }
  if(outfit===1||outfit===3){
   rect(931,236,58,39,'#b81e30')
   rect(931,246,58,19,'#f9c638')
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.flipY=false
 return tex
}

// The lapels, undershirt and sleeve UVs almost touch. Identify whole islands
// from interior texels to keep the printed designs off neighbouring surfaces.
function panels(g,female){
 const {uv}=g.attributes,idx=g.index.array
 const ids=Uint16Array.from({length:uv.count},(_,i)=>i)
 function find(i){
  while(ids[i]!==i){
   ids[i]=ids[ids[i]]
   i=ids[i]
  }
  return i
 }
 for(let i=0;i<idx.length;i+=3){
  const first=find(idx[i])
  ids[find(idx[i+1])]=first
  ids[find(idx[i+2])]=first
 }
 const parts=new Map()
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i)*1536,v=uv.getY(i)*1024,side=Math.abs(u-512)
  if(u>1024)continue
  if(female&&side<14&&v>473&&v<605)parts.set(find(i),'lining')
  if(side>270&&(female?v>300&&v<490:v>470&&v<845))parts.set(find(i),'arm')
 }
 return i=>parts.get(find(i))
}

// The supplied models have different UV islands for sleeves, hands and
// footwear. Keep all original skinning, normal maps and facial blend weights.
function cut(mesh,female,style){
 const source=mesh.geometry
 const stout=privateCuts[style],cache=stout?.cache??cuts
 if(cache.has(source))return cache.get(source)
 const echato=style==='echato',tendero=style==='tendero'
 const g=source.clone(),{position,uv}=g.attributes
 const panel=panels(g,female)
 const base=mesh.skeleton.boneInverses[0].elements
 const fabric=[],remove=new Set()
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i)*1536,v=uv.getY(i)*1024
  const x=(position.getX(i)*base[0]+base[12])*1000
  const y=(position.getY(i)*base[5]+base[13])*1000+(female?919:895)
  const z=(position.getZ(i)*base[10]+base[14])*1000
  if(stout&&panel(i)!=='arm'){
   // Round the waist in the bind pose. Fade before the sleeves and
   // follow the original bone weights through aiming and crouching.
   const smooth=T.MathUtils.smoothstep
   const waist=(1-smooth(Math.abs(y-1090),28,370))*(1-smooth(Math.abs(x),169,205))
   const chin=echato?(1-smooth(Math.abs(y-1604),10,68))*smooth(z,12,70):0
   position.setX(i,position.getX(i)+x*(stout.width*waist+.115*chin)/(base[0]*1000))
   position.setZ(i,position.getZ(i)+waist*(stout.depth*smooth(z,-52,128)-14)/(base[10]*1000))
   if(!echato&&u>1024&&y>1525){
    // Milímetros en reposo. Dar volumen al mentón y los pómulos sin
    // desplazar las órbitas ni las uniones con las orejas y la visera.
    const h=y-1587,side=Math.abs(x)
    const jaw=(1-smooth(Math.abs(h+6),6,62))*smooth(z,10,75)
    const cheek=(1-smooth(Math.abs(h-52),5,37))*smooth(side,19,51)*smooth(z,40,90)
    const nose=(1-smooth(side,8,26))*(1-smooth(Math.abs(h-54),6,29))*smooth(z,114,136)
    const lip=(1-smooth(Math.abs(h-24),4,15))*(1-smooth(side,26,44))*smooth(z,100,118)
    let smile=0
    if(tendero&&side<55&&h>-10&&h<58){
     // La línea que separa los labios varía en las comisuras. Levantarlas
     // y entreabrir la boca conserva la dentadura incluso con la malla ligera.
     const seam=22.15+(.07-.125*Math.sign(x))*smooth(side,2,8)-.23*smooth(side,11,16)
     const open=(smooth(h-seam,-.02,.02)-.42)*(1-smooth(side,8,24))*(1-smooth(Math.abs(h-22),1,10))
     const corners=smooth(side,3,29)*(1-smooth(side,32,55))*(1-smooth(Math.abs(h-24),6,34))*smooth(z,78,111)
     smile=3.9*open*lip+4*corners
    }
    position.setX(i,position.getX(i)+x*(.14*jaw+.062*cheek-.1*nose+(tendero?-.025:-.11)*lip)/(base[0]*1000))
    position.setY(i,position.getY(i)+(3.2*nose-3*jaw+(2.6+.15*(h-24))*lip+smile)/(base[5]*1000))
    position.setZ(i,position.getZ(i)+(5*cheek+(tendero?7:2)*jaw-5*nose)/(base[10]*1000))
   }
  }
  if(u>1024){
   // The original ponytail also occupies part of the face tile. Drop
   // these triangles, including from the depth and shadow passes.
   if(v>512||female&&u>1270&&v>320&&z< -85&&y>1500)remove.add(i)
   const eyesOrMouth=u<1198&&v>309&&y>(female?1500:1540)
   fabric.push(x,y-(female?1521:1587),z+(female?25:-8),eyesOrMouth?0:-1)
   continue
  }
  const side=Math.abs(u-512)
  const hand=female?side>335&&v<249&&y>600:side>278&&v>853&&y>600
  if(hand){fabric.push(0,0,0,-1);continue}
  if(stout&&side>155&&side<255&&y>1440){
   // The separate, folded collar must sample the flannel, not the chest.
   fabric.push(224+Math.sign(x)*90,y-1440,1,5.4)
   continue
  }
  if(panel(i)==='lining'){fabric.push(x,y-1521,z+25,-1);continue}
  const pants=female?side>196&&v>549&&v<899:side>220&&v<450
  const arm=panel(i)==='arm'
  if(stout&&arm&&y<1160){
   // Taper the original cuffs to the wrists under the short sleeves.
   const taper=.32*(1-T.MathUtils.smoothstep(y,860,1160))
   const cx=Math.sign(x)*(266-(y-860)*.13),cz=22-(y-860)*.25
   position.setX(i,position.getX(i)+(cx-x)*taper/(base[0]*1000))
   position.setZ(i,position.getZ(i)+(cz-z)*taper/(base[10]*1000))
  }
  const feet=y<(female?344:142)&&!pants
  if(feet){
   // Lower the pronounced heel of the original dress boots. The toe and
   // sole retain ground contact and all ankle skinning remains intact.
   const arch=female?Math.min(y,Math.max(0,164-y))*(1-T.MathUtils.smoothstep(z,-28,70))*.76:0
   if(arch)position.setY(i,position.getY(i)-arch/(base[5]*1000))
   fabric.push(x,y-arch,z,-2)
   continue
  }
  // Preserve the original wrinkles by measuring the local diffuse
  // luminance relative to the midtone of the underlying fabric.
  const scale=pants?(female?7.2:2.55):(female?44:5.4)
  const waist=female?940:1000
  const row=pants?620+Math.max(0,waist-y)*395/waist:(waist+550-y)*620/550
  const col=arm?960+(female?(v-400)*.51:(side-370)*.37):(x+5)*(female?1.16:1)
  fabric.push(col,Math.min(1020,Math.max(3,arm?row*.78:row)),z+(female?23:0),scale)
 }
 if(remove.size){
  const keep=[],idx=g.index.array
  for(let i=0;i<idx.length;i+=3){
   if(remove.has(idx[i])||remove.has(idx[i+1])||remove.has(idx[i+2]))continue
   keep.push(idx[i],idx[i+1],idx[i+2])
  }
  g.setIndex(keep)
 }
 g.setAttribute('cut',new T.Float32BufferAttribute(fabric,4))
 cache.set(source,g)
 source.addEventListener('dispose',()=>{g.dispose();cache.delete(source)})
 return g
}

function tailor(shader,uniforms){
 Object.assign(shader.uniforms,uniforms)
 shader.vertexShader='attribute vec4 cut; varying vec4 vCut;\n'+shader.vertexShader.replace(
  '#include <begin_vertex>', '#include <begin_vertex>\n vCut = cut;')
 shader.fragmentShader='varying vec4 vCut; uniform sampler2D uniformMap; uniform vec3 complexion; uniform vec3 roots; uniform float kit; uniform vec3 lining;\n'+
 shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  #if defined(CABALLISTA) || defined(TENDERO)
  float soften=0.;
  #endif
  // Differentiate the continuous projection before switching columns.
  // Otherwise the side seams sample the coarsest mip level.
  vec2 slope=vCut.xy/1024.;
  vec2 cutDx=dFdx(slope),cutDy=dFdy(slope);
  if(vCut.w > 0.1){
   float tone=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*vCut.w;
   float x=vCut.x>800.0?vCut.x:(vCut.z<0.0?672.0-vCut.x:224.0+vCut.x);
   vec3 cloth=textureGrad(uniformMap,vec2(x,vCut.y)/1024.,cutDx,cutDy).rgb;
   float contrast=kit>5.5&&kit<7.5?.24:.58;
   #ifdef ECHATO
   if(x<445.0 && vCut.y<617.)contrast*=smoothstep(42.,105.,abs(vCut.x));
   if(x>895.0 && vCut.y>340.)contrast*=.25;
   #endif
   #ifdef CABALLISTA
   if(x>895.0 && vCut.y>375.)contrast*=.26;
   #endif
   #ifdef TENDERO
   if(x>895.0 && vCut.y>320.)contrast*=.23;
   #endif
   diffuseColor.rgb=cloth*clamp(1.+contrast*(tone-1.),.44,1.58);
  }else if(vCut.w < -1.5){
   float leather=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
   if(kit>5.5&&kit<7.5){
    vec3 sock=kit<6.5?vec3(.58,.014,.032):vec3(.92,.9,.82);
    vec3 boot=vCut.y<22.?vec3(.86):vec3(.027,.036,.058);
    diffuseColor.rgb=mix(boot,sock,smoothstep(92.,106.,vCut.y))*clamp(.53+leather*11.,.53,1.5);
   }else if(kit>.5)diffuseColor.rgb=vec3(.47,.52,.57)*(leather+.01);
  }else if(vCut.w < -.5){
   vec3 original=diffuseColor.rgb;
   diffuseColor.rgb=original*complexion;
   // Continue a crew-neck undershirt across the neck and lapel UV islands.
   float neckline=vCut.y+113.-.0048*vCut.x*vCut.x;
   if(neckline<1.){
    vec3 crew=lining*(.91+.18*smoothstep(-6.,-5.,neckline));
    diffuseColor.rgb=mix(crew,diffuseColor.rgb,smoothstep(-.4,.4,neckline));
   }
   #ifdef ECHATO
   if(vMapUv.x > .66667){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    // Blend the baked hair into sun-browned skin above the temples.
    float scalp=max(smoothstep(119.,148.,y),1.-smoothstep(-24.,10.,z));
    scalp=max(scalp,smoothstep(54.,76.,x)*smoothstep(80.,113.,y));
    float shade=clamp(original.r*.64+.77,.78,1.15);
    vec3 skin=vec3(.62,.304,.175)*shade;
    float fringe=(1.-smoothstep(97.,138.,y))*smoothstep(29.,70.,y)*smoothstep(33.,65.,x);
    vec3 grey=roots*(.49+original.r*3.);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(skin,grey,fringe),scalp*(1.-smoothstep(.15,.55,original.r)));
    // Fine creases over the brow and soft shadows below both eyes.
    float brow=y+.003*x*x+.48*sin(x*.37);
    float crease=abs(mod(brow,8.)-4.);
    float fold=(1.-smoothstep(.1,.95+fwidth(brow),crease))*smoothstep(119.,124.,brow)*(1.-smoothstep(140.,144.,brow));
    float bag=length(vec2((x-33.)*.49,y-84.));
    float under=(1.-smoothstep(1.,4.,abs(bag-11.)))*(1.-smoothstep(73.,80.,y));
    diffuseColor.rgb*=1.-(.15*fold+.21*under)*smoothstep(80.,109.,z);
   }
   #elif defined(ALGUACIL)
   if(vMapUv.x > .66667 && vMapUv.y < .28){
    // Retirar el pelo original de las entradas y marcar el entrecejo.
    float x=abs(vCut.x),y=vCut.y;
    float forehead=max(smoothstep(133.,150.,y)*smoothstep(15.,58.,vCut.z),smoothstep(155.,181.,y));
    vec3 skin=vec3(.57,.282,.159)*(.94+original.r*.24);
    diffuseColor.rgb=mix(diffuseColor.rgb,skin,forehead*(1.-smoothstep(.15,.55,original.r)));
    // La sombra de las raíces suaviza la transición de la coronilla despejada.
    float crown=length(vec2(x,(vCut.z-7.)*.88));
    float fibre=sin(47.*x/max(1.,crown)+.36*vCut.z+sin(1.7*x));
    float shade=smoothstep(1.,20.,crown+1.6*fibre)*(1.-smoothstep(25.,34.,crown));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.061,.047,.039),shade*smoothstep(190.,200.,y));
    float brow=y+.003*x*x+.48*sin(x*.37);
    float fold=abs(mod(brow,8.)-4.);
    diffuseColor.rgb*=1.-.13*(1.-smoothstep(.15,.9+fwidth(brow),fold))
     *smoothstep(122.,126.,brow)*(1.-smoothstep(147.,150.,brow))*smoothstep(65.,94.,vCut.z);
    // Las cejas se prolongan hacia el puente de la nariz con vello más fino.
    float arch=y-106.-.17*x+.009*max(0.,x-30.)*max(0.,x-30.);
    float strand=sin(x*2.7+arch*.83+sin(5.*x));
    float hairs=1.-smoothstep(.85,5.+fwidth(arch),abs(arch)+.42*strand);
    float density=(.31+.42*smoothstep(1.,11.,x))*(1.-smoothstep(32.,58.,x));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.031,.023),
     density*hairs*(.94+.06*strand)*smoothstep(78.,99.,vCut.z));
   }
   #else
   if(vMapUv.x > .66667 && vMapUv.y < .28){
    float high=smoothstep(100.,120.,vCut.y);
    float temple=smoothstep(.037,.049,abs(vMapUv.x-.833333));
    float hairline=max(1.-smoothstep(-14.,3.,vCut.z),high*temple);
    hairline=max(hairline,smoothstep(141.,155.,vCut.y));
    hairline*=1.-smoothstep(66.,76.,abs(vCut.x))*(1.-high);
    float mask=hairline*(1.-smoothstep(.07,.31,original.r));
    diffuseColor.rgb=mix(diffuseColor.rgb,roots*(.42+original.r*6.),mask);
   }
   #if defined(CABALLISTA) || defined(TENDERO)
   if(vMapUv.x > .66667){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    // Reducir las ojeras y los surcos del rostro base, respetando los
    // párpados, las aletas de la nariz y el contorno de la boca al hablar.
    float front=smoothstep(72.,100.,z);
    float eyes=1.-smoothstep(6.,14.,length(vec2((x-33.)*.49,y-92.)));
    float lips=(1.-smoothstep(5.,11.,abs(y-24.)))*(1.-smoothstep(23.,33.,x));
    float nose=(1.-smoothstep(3.,11.,abs(y-45.)))*(1.-smoothstep(13.,24.,x));
    float skin=smoothstep(12.,44.,z)*(1.-smoothstep(115.,143.,y))*smoothstep(-119.,-98.,y);
    soften=skin*(1.-front*max(eyes,max(lips,nose)));
    float cheeks=1.-smoothstep(8.,39.,length(vec2(x-45.,y-62.)));
    vec3 tone=mix(vec3(.58,.278,.211),vec3(.62,.19,.155),cheeks);
    // Grano de la barba en coordenadas del rostro, estable al moverse.
    vec2 patchUV=vec2(102.*atan(vCut.x,max(z,1.))+.004*vCut.x*y,y+.26*z)*vec2(.55,.45);
    float pixel=max(length(dFdx(patchUV)),length(dFdy(patchUV)));
    vec3 seed=fract(floor(patchUV.xyx)*vec3(.1031,.103,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    vec3 jitter=fract((seed.xxy+seed.yzz)*seed.zyx)-.5;
    vec2 tip=fract(patchUV)-.5-.73*jitter.xy;
    tip.x+=.6*jitter.z*tip.y;
    float hair=1.-smoothstep(.06,.43,length(tip*vec2(1.34,.74)));
    // A distancia conservar la sombra media sin que parpadeen los puntos.
    hair=mix(hair*(.8+.4*jitter.z),.15,smoothstep(.16,.78,pixel));
    #ifdef TENDERO
    // Barba corta y clara en las mejillas, algo más poblada bajo el mentón.
    // Dejar libres los labios al sonreír.
    diffuseColor.rgb=mix(diffuseColor.rgb,tone,.62*soften);
    float ridge=y-.008*x*x;
    float jaw=(1.-smoothstep(9.,32.,ridge))*smoothstep(-36.,-11.,y)*smoothstep(8.,42.,z);
    float side=smoothstep(61.,72.,x)*smoothstep(21.,33.,z)*(1.-smoothstep(47.,57.,z));
    float moustache=(1.-smoothstep(5.,12.,abs(y-32.+.008*x*x)))*(1.-smoothstep(22.,36.,x));
    float opening=(1.-smoothstep(4.,8.,abs(y-22.)))*(1.-smoothstep(18.,26.,x));
    float beard=max(max(jaw,moustache*front),.88*side*smoothstep(-7.,41.,y));
    float grain=(hair-.15)*.42+jitter.z*.14*(1.-smoothstep(.3,1.,pixel));
    vec3 bristle=vec3(.033,.029,.03)*(.84+.27*smoothstep(16.,40.,y));
    float density=.61-.16*smoothstep(-6.,38.,y);
    diffuseColor.rgb=mix(diffuseColor.rgb,bristle,clamp((density+grain)*beard*(1.-opening),0.,1.));
    float arch=y-106.-.13*x+.013*pow(max(0.,x-32.),2.);
    float brow=(1.-smoothstep(1.,5.6+fwidth(arch),abs(arch)+grain))*smoothstep(4.,15.,x)*(1.-smoothstep(37.,60.,x));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.021,.016),(.88+.21*grain)*brow*front);
    #else
    // Sombra suave de la barba, difuminada hacia los pómulos.
    float beard=(1.-smoothstep(9.,39.,y-.008*x*x))*smoothstep(-52.,-21.,y);
    tone=mix(tone,vec3(.26,.177,.155),.79*beard);
    diffuseColor.rgb=mix(diffuseColor.rgb,tone,soften*(.49+.18*front));
    // Barba de tres días. Los pelos siguen la piel en reposo al hablar.
    float moustache=(1.-smoothstep(3.,9.,abs(y-35.+.007*x*x)))*(1.-smoothstep(21.,32.,x));
    float stubble=max(beard*soften,.85*moustache*skin*(1.-max(.72*lips,nose)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.033,.023,.02),stubble*(.27+.49*hair));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.174,.144),.18*front*lips);
    // Cejas más rectas, con pelo fino en ambos extremos y sombra de la visera.
    float arch=y-105.-.109*x+.012*pow(max(0.,x-32.),2.);
    float fibre=sin(x*2.7-arch*.78+sin(1.7*x));
    float brow=1.-smoothstep(.6,5.5+fwidth(arch),abs(arch)+.55*fibre);
    brow*=smoothstep(3.,16.,x)*(1.-smoothstep(36.,56.,x));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.021,.016),(.91+.07*fibre)*brow*front);
    diffuseColor.rgb*=1.-.24*smoothstep(79.,119.,y)*front;
    // Patillas cortas y oscuras que nacen bajo la gorra, delante de la oreja.
    float edge=z-.12*(y-50.);
    float strand=sin(edge*2.7+.05*y+sin(edge*.93));
    float temple=smoothstep(60.,68.,x)*smoothstep(45.,52.,y-.12*(z-42.)+strand);
    float side=temple*smoothstep(23.,31.,edge)*(1.-smoothstep(50.,57.,edge+strand));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.024,.021)*(.93+.23*strand),.94*side);
    #endif
   }
   #elif defined(ESTANQUERO)
   if(vMapUv.x > .66667 && vMapUv.y < .28){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    float chin=(1.-smoothstep(8.,30.,y-.008*x*x))*smoothstep(-44.,-15.,y);
    float lip=(1.-smoothstep(4.,9.,abs(y-23.)))*(1.-smoothstep(20.,27.,x));
    float moustache=(1.-smoothstep(3.,10.,abs(y-35.+.007*x*x)))*(1.-smoothstep(20.,34.,x));
    float grain=sin(x*3.+y*.7+sin(y*4.))*(1.-smoothstep(.2,2.,fwidth(x)));
    float beard=max(chin,moustache)*smoothstep(12.,44.,z)*(1.-lip);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.12,.102),(.42+.23*grain)*beard);
    float brow=y+.003*x*x+.48*sin(x*.37);
    float fold=1.-smoothstep(.2,1.1+fwidth(brow),abs(mod(brow,8.)-4.));
    diffuseColor.rgb*=1.-.19*fold*smoothstep(121.,124.,brow)*(1.-smoothstep(145.,149.,brow))*smoothstep(68.,87.,z);
   }
   #elif defined(INVESTOR)
   if(vMapUv.x > .66667){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    // Arrugas en frente, surcos nasolabiales y sombra bajo el ala.
    float brow=y+.003*x*x+.48*sin(x*.37);
    float crease=abs(mod(brow,6.)-3.);
    float fold=(1.-smoothstep(.1,1.+fwidth(brow),crease))*smoothstep(113.,120.,brow)*(1.-smoothstep(145.,149.,brow));
    float arc=length(vec2(x-8.,.56*(y-8.)));
    float smile=(1.-smoothstep(.6,2.4+fwidth(arc),abs(arc-28.)))*smoothstep(7.,53.,x)*(1.-smoothstep(45.,58.,y));
    float bag=length(vec2((x-35.)*.48,y-86.));
    float lines=(1.-smoothstep(.3,1.6+fwidth(bag),abs(bag-17.)))*(1.-smoothstep(70.,78.,y));
    diffuseColor.rgb*=1.-(.31*fold+.36*smile+.24*lines)*smoothstep(50.,96.,z);
    diffuseColor.rgb*=1.-.24*smoothstep(82.,126.,y);
    float beard=smoothstep(-48.,-9.,y)*(1.-smoothstep(-2.,14.,y-.008*x*x))*smoothstep(50.,90.,z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.4,.36),.37*beard);
   }
   #elif defined(JAVIER)
   if(vMapUv.x > .66667){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    float cheek=1.-smoothstep(8.,34.,length(vec2(x-42.,y-60.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.27,.15),.29*cheek*smoothstep(42.,90.,z));
    // Barba corta y oscura con las patillas unidas a la mandíbula.
    float beard=(1.-smoothstep(22.,32.,y-.007*x*x))*smoothstep(-52.,-21.,y);
    float side=smoothstep(62.,70.,x)*smoothstep(20.,32.,z)*(1.-smoothstep(42.,51.,z));
    float moustache=(1.-smoothstep(3.,8.,abs(y-35.+.007*x*x)))*(1.-smoothstep(22.,31.,x));
    float lips=(1.-smoothstep(4.,8.,abs(y-24.)))*(1.-smoothstep(21.,29.,x));
    float mask=max(max(beard,moustache)*smoothstep(12.,44.,z),side*smoothstep(3.,41.,y));
    float grain=sin(x*2.7+.3*y+sin(x))*(1.-smoothstep(.2,2.,fwidth(x)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.021,.015),(.91+.06*grain)*mask*(1.-lips));
   }
   #endif
   #endif
  }
  #if defined(CABALLISTA) || defined(TENDERO)
  else if(vCut.y>75.){
   // El iris comparte el atlas con la boca. Se conserva el brillo del ojo.
   diffuseColor.rgb*=mix(vec3(.54,.31,.2),vec3(1.),smoothstep(.2,.48,diffuseColor.r));
  }
  #endif
 `).replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  #if defined(CABALLISTA) || defined(TENDERO)
  normal=normalize(mix(normal,nonPerturbedNormal,.77*soften));
  #endif
 `)
}

export function dress(person,avatar){
 const mesh=person.children[0],source=mesh.geometry,base=mesh.material
 const {outfit,body,skin,hairColor}=avatar
 const echato=outfit==='echato'
 const keeper=outfit==='alguacil'
 const caballista=outfit==='caballista'
 const tendero=outfit==='tendero'
 const western=outfit==='investor'
 const javier=avatar.hair==='javier'
 const lite=base.map.image.width<1024,key=outfit+(lite?designs.length:0)
 if(!cloths.has(key))cloths.set(key,{texture:print(outfit,lite),count:0})
 const cloth=cloths.get(key)
 cloth.count++
 const mid=new T.Color(body?'#e1ac8e':'#d99b7c')
 const scale=new T.Color(skinColors[skin]).multiply(new T.Color(1/mid.r,1/mid.g,1/mid.b))
 const under=['#d0cfc4','#163029','#273947','#3c402e','#222734','#112746','#8e1826','#295478']
 const uniforms={
  uniformMap:{value:cloth.texture},complexion:{value:scale},roots:{value:new T.Color(hairColors[hairColor])},
  kit:{value:typeof outfit==='string'?0:outfit},lining:{value:new T.Color(echato||caballista?'#c58863':keeper?groundskeeper[0]:western?'#9c2621':under[outfit]??colors(outfit)[1])}
 }
 const material=base.clone()
 if(echato)material.defines={...material.defines,ECHATO:1}
 if(keeper)material.defines={...material.defines,ALGUACIL:1}
 if(caballista)material.defines={...material.defines,CABALLISTA:1}
 if(tendero)material.defines={...material.defines,TENDERO:1}
 if(outfit==='estanquero')material.defines={...material.defines,ESTANQUERO:1}
 if(western)material.defines={...material.defines,INVESTOR:1}
 if(javier)material.defines={...material.defines,JAVIER:1}
 material.onBeforeCompile=shader=>tailor(shader,uniforms)
 material.customProgramCacheKey=()=>'robledoTailor'
 mesh.geometry=cut(mesh,body===1,javier?'caballista':outfit)
 mesh.material=material
 let disposed=false
 return ()=>{
  if(disposed)return
  disposed=true
  mesh.geometry=source
  mesh.material=base
  material.dispose()
  cloth.count--
  if(!cloth.count){
   cloth.texture.dispose()
   cloths.delete(key)
  }
 }
}
