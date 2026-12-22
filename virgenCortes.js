// Retablo de azulejos del patio de Mayor, 31. Se pinta una sola vez al crear la casa.
export function virgenCortes(g){
 const blue='#284f86',ink='#704234',gold='#d79a39',light='#fff0b0',ivory='#fff9e6'
 g.lineJoin=g.lineCap='round'
 function paint(shape,fill,edge,width=1){
  if(fill){g.fillStyle=fill;g.fill(shape)}
  if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(shape)}
 }
 const path=(d,...style)=>paint(new Path2D(d),...style)
 function oval(x,y,w,h,...style){
  const p=new Path2D()
  p.ellipse(x,y,w,h,0,0,Math.PI*2)
  paint(p,...style)
 }
 function at(x,y,s,fn){
  g.save();g.translate(x,y);g.scale(s,s);fn();g.restore()
 }
 function pair(fn){
  g.save();fn();g.translate(512,0);g.scale(-1,1);fn();g.restore()
 }
 function star(x,y,r){
  at(x,y,r/8,()=>path('M0 -9L2 -3L8 -4L4 0L8 4L2 3L0 9L-2 3L-8 4L-4 0L-8 -4L-2 -3Z',light,gold,1.3))
 }

 // Cielo con nubes y rayos que salen de la cabeza de la Virgen.
 const sky=g.createRadialGradient(256,165,10,256,165,325)
 sky.addColorStop(0,ivory);sky.addColorStop(.51,'#c7e0ef');sky.addColorStop(1,'#87abd2')
 g.fillStyle=sky;g.fillRect(0,0,512,512)
 at(256,165,1,()=>{
  for(let i=0;i<60;i++){
   path('M0 0L-9 -233L4 -222Z',i%3?'#fffbd455':'#fffad398')
   g.rotate(Math.PI/30)
  }
 })
 for(const [x,y,r] of [[15,112,.88],[87,173,.61],[2,222,1.12],[430,121,.74],[332,197,1],[418,245,1.13],[10,288,.7]]){
  at(x,y,r,()=>path('M0 17Q13 4 35 6Q55 -15 79 4Q95 0 111 11L152 16Q83 29 0 17','#ffffff87'))
 }

 function face(){
  oval(0,0,17,20,'#8a5130',ink)
  path('M-14 -5Q-10 -16 -4 -13Q2 -9 14 -8Q16 13 0 17Q-14 16 -14 -5','#f2bf8e',ink)
  path('M-10 -2Q-8 -5 -4 -3M4 -3Q8 -5 10 -2M-2 6L1 7M-3 10Q0 12 3 10',null,ink,1.3)
  for(const x of [-7,7]){
   oval(x,0,1.8,2.1,'#423538')
   oval(x,5,3.8,2,'#dc76604d')
  }
 }
 // Angelitos entre las nubes y ramas de olivo bajo el manto.
 pair(()=>{
  for(const [x,y,s] of [[91,69,.79],[113,108,.61]]){
   at(x,y,s,()=>{
    for(const dir of [-1,1]){
     g.save();g.scale(dir,1)
     path('M0 21Q-31 34 -46 -10Q-29 -14 -10 3Z',ivory,'#738eae',1.8)
     path('M-43 -6L-16 12M-39 4L-16 16M-28 15L-11 20',null,'#9babc1',2)
     g.restore()
    }
    face()
   })
  }
  path('M52 345Q58 313 80 337Q114 297 146 341L187 392Q83 439 67 382Z','#667960')
  for(let i=0;i<30;i++){
   at(57+i*2.7,359+28*Math.sin(i*9.41+.6*i),.63+i%4*.13,()=>{
    g.rotate(Math.cos(i)*1.3)
    path('M0 5Q-12 -6 0 -19Q9 -5 0 5',i%2?'#8a925a':'#536849','#556753')
   })
  }
 })

 // Aureola de estrellas, arco dorado y diadema calada.
 pair(()=>{
  const arc='M229 156Q134 201 104 391'
  path(arc,null,'#af702c',9)
  path(arc,null,light,4)
  for(let i=1;i<=12;i++){
   const t=i/12
   star(225-190*t+65*t*t,155+90*t+145*t*t,7)
  }
 })
 oval(256,152,52,55,light,gold,4)
 oval(256,152,44,47,ivory,'#b88336',2)
 for(let i=-9;i<=9;i++){
  const a=i*Math.PI/12
  star(256+60*Math.sin(a),152-63*Math.cos(a),i%2?7:10)
 }
 function crown(){
  path('M-22 0L-31 -26L-13 -16L0 -32L13 -16L31 -26L22 0Z',gold,ink,1.7)
  path('M-23 -4H23M-24 -11Q0 -6 24 -11M0 -30V-42M-5 -37H5',null,light,3)
  for(const x of [-27,-14,0,14,27])oval(x,x===0?-27:Math.abs(x)*-.4-9,3.5,4,light,'#ae7223')
  oval(0,-10,3.7,5,'#b32e23',ivory,1.6)
 }
 const robe=g.createLinearGradient(94,0,418,0)
 for(const [t,c] of [[0,'#a33923'],[.27,'#eb7735'],[.5,'#a02d24'],[.73,'#e97432'],[1,'#9d3626']])robe.addColorStop(t,c)
 path('M256 172C164 185 144 322 98 396Q256 457 414 396C368 322 348 185 256 172',robe,ink,3)
 pair(()=>{
  path('M241 180Q165 208 107 392Q177 419 254 419M219 203Q186 293 160 404M214 232L197 412',null,gold,6)
  path('M233 182Q165 207 105 395Q176 420 258 420M214 209Q188 270 157 404',null,light,2)
  for(let i=0;i<5;i++){
   const y=257+i*32,x=183-i*14
   path('M'+x+' '+y+'q25 12 57 11',null,gold,3)
   star(x+14,y-7,6.6)
   if(i>=2)star(x+40,y-1,5.3)
  }
 })
 path('M236 189L276 189L304 410Q256 424 208 410Z',ivory,gold,6)
 path('M255 248L239 394M267 248L278 394M211 380Q256 396 301 380',null,'#d7c7ae',4)
 for(let y=286;y<390;y+=30)star(256,y,10)
 path('M208 210Q213 131 256 130Q299 131 304 210L278 193L256 214L234 193Z',ivory,'#aa7b3b',3)
 oval(256,165,27,34,'#c9a477',gold,3)
 at(256,160,1.35,face)
 at(256,140,1,crown)
 path('M207 223Q229 261 275 248L271 227Q234 236 223 209Z',ivory,gold,3)
 oval(264,238,12,6,'#edb68a',ink)
 at(284,211,.71,()=>{
  oval(0,0,27,28,light,gold,3)
  path('M-12 9L13 9L30 76Q0 87 -31 76Z',ivory,gold,5)
  face();at(0,-13,.63,crown);star(0,54,10)
 })
 oval(303,243,8,12,'#edb68a',ink)
 // Peana, cartela y orla de cerámica de cobalto.
 path('M162 416Q256 438 350 416L333 448H179Z','#ab753b',ink,2)
 path('M169 425Q256 443 343 425',null,light,4)
 path('M76 440Q256 455 436 440L423 461L436 482Q256 492 76 482L89 461Z',ivory,gold,3)
 g.textAlign='center';g.fillStyle=blue;g.font='bold 22px Georgia, serif'
 g.fillText('VIRGEN DE CORTES',256,473)
 for(const [d,c,w] of [[9,blue,18],[10,ivory,10],[20,blue,2]]){
  g.strokeStyle=c;g.lineWidth=w;g.strokeRect(d,d,512-d*2,512-d*2)
 }
 for(let i=0;i<4;i++){
  for(let x=10;x<502;x+=16)at(x,10,1,()=>path('M-8 0L0 -5L8 0L0 5Z',blue))
  g.translate(512,0);g.rotate(Math.PI/2)
 }
 // Juntas finas y reflejo del borde vidriado de cada pieza.
 const tile=512/17
 g.lineWidth=.85
 for(let i=0;i<17;i++)for(let j=0;j<17;j++){
  const x=i*tile,y=j*tile
  g.fillStyle=(i*19+j*7)%11<6?'#fffbdd10':'#45426b0b'
  g.fillRect(x,y,tile,tile)
  g.strokeStyle='#fff9d96e';g.strokeRect(x+1,y+1,tile-1,tile-1)
  g.strokeStyle='#51423250';g.strokeRect(x,y,tile,tile)
 }
}
