import {CanvasTexture,SRGBColorSpace} from 'three'

// Filas de embalajes propios de la tienda. El segundo color también se usa
// en los tapones, las banderolas de ofertas y los pliegues de los paquetes.
const packs=[
 ['Copos','f4c630','ba2225'],['Chocos','402425','29a3d8'],['Miel','ef9031','e74c2e'],['Galletas','c83822','264189'],
 ['Café','613931','24a076'],['Cacao','edb20f','864028'],['María','efcd94','0878b5'],['Tostadas','9d3420','ffda48'],
 ['Fideos','1758b2','f2af3c'],['Espirales','d82431','f7cd53'],['Espagueti','2f4c93','ffcf48'],['Arroz','f9eeda','2c8044'],
 ['Guisantes','197355','dfc88d'],['Merluza','f4e4b7','1a71a3'],['Verdura','327834','ffc224'],['Patatas','da2923','efc748'],
 ['Atún','1853a6','edad2a'],['Maíz','f7cf35','178840'],['Tomate','c52322','186338'],['Guisantes','2d8139','72aa37'],
 ['Melocotón','df6f22','115ca5'],['Piña','ffba16','138745'],['Olivas','85ab37','1f682d'],['Pimientos','bf282d','466738'],
 ['Patatas','fab80d','912228'],['Onduladas','1b6ba0','f6b71c'],['Crujientes','e23529','27265d'],['Ruedas','fc7b18','902755'],
 ['Trigos','71a659','e8c513'],['Nachos','a32c21','ff882b'],['Fritos','de4230','f9c708'],['Maíz','99337c','ecd12e'],
 ['Leche','f3f5f0','0570a1'],['Entera','1672bd','37b7bb'],['Semi','ffffff','18a16f'],['Desnatada','f0f3f9','d03578'],
 ['Cremoso','2043ad','68bf40'],['Fresa','f7edf0','e52f65'],['Nata','228fdf','fafafa'],['Queso','f4c84f','cb332a'],
 ['Polo','cd2320','f5edec'],['Cero','282628','df3429'],['Limón','dfd535','348750'],['Naranja','f78026','187ec4'],
 ['Sierra','369fc5','1765b8'],['Malta','b01a1e','cea363'],['Lager','126848','e0b367'],['Rubia','cbaf68','203c76'],
 ['Reserva','4e2625','ebdcaa'],['Tinaja','f7e9d8','8a2c2d'],['Cosecha','283635','ce9449'],['Oliva','618436','efcc47'],
 ['Limón','efbb20','56672a'],['Gel','5e63d0','d9e8ff'],['Manzana','91b734','245876'],['Aroma','f17a19','478839'],
 ['Limpio','39c5db','2161bd'],['Jabón','245db2','f44342'],['Suave','fbf3ff','c354c1'],['Brillo','50b361','ffed32']
]
export const colours=packs.map(([,a,b])=>[parseInt(a,16),parseInt(b,16)])
export const sign={
 logo:72,deli:73,fruit:74,dairy:75,drinks:76,frozen:77,fresh:78,deal:79,
 private:80,orchard:81,electric:82,clean:83,home:84,register:85,scale:86,grill:87,
 price:88,list:120,fruitPrice:121,batteries:133,paint:134,coil:138
}
const headings=[
 'SUPER M','CHARCUTERÍA','FRUTERÍA','LÁCTEOS','BEBIDAS FRÍAS','CONGELADOS',
 'FRESCOS','OFERTA','PRIVADO','','ELECTRICIDAD','LIMPIEZA','HOGAR'
]
const navy='#293d6a',gold='#f8c64b'
export function labels(){
 const canvas=document.createElement('canvas'),uv=[]
 canvas.width=canvas.height=1024
 const g=canvas.getContext('2d')
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function oval(x,y,w,h,c,r=0){
  g.beginPath();g.ellipse(x,y,w,h,r,0,Math.PI*2);g.fillStyle=c;g.fill()
 }
 function text(value,x,y,w,size,color='#fff',font='Arial'){
  g.font='900 '+size+'px '+font+', sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=color;g.fillText(value,x,y,w)
 }
 // El borde de dos píxeles impide que el filtrado mezcle etiquetas vecinas.
 function tile(x,y,w,h,draw){
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
  draw()
  g.restore()
  uv.push([(x+2)/1024,(y+2)/1024,(x+w-2)/1024,(y+h-2)/1024])
 }
 packs.forEach(([name,a,b],i)=>tile(i%12*84,Math.floor(i/12)*96,84,96,()=>{
  a='#'+a;b='#'+b
  rect(0,0,84,96,a)
  const dark=[0,5,6,11,13,17,21,24,32,34,35,37,39,42,47,49,52,53,58].includes(i)
  for(let k=0;k<8;k++)rect(10*k,0,5,96,'#fff1')
  oval(45,76,80,32,b,-.3)
  oval(41,63,27,19,'#0003')
  if(i===13||i===16){
   oval(42,62,28,18,'#fff')
   oval(38,61,19,10,'#4ea8ce')
   oval(30,60,2,2,navy)
   for(const a of [-1,1])oval(57,61+a*3,8,3,navy,a*.76)
  }else if(i===12||i===14||i===19||i===22){
   oval(41,63,29,17,'#fff')
   for(let j=0;j<20;j++){
    const x=41+Math.sin(j*17)*18,y=60+Math.cos(j*2.9)*10
    oval(x,y,6,5,'#4a6318',j)
    oval(x,y-1,5,4,i===14&&j%3===0?'#ff8a24':'#9db943',j)
   }
  }else if(i<16||i>=24&&i<32){
   oval(41,61,24,16,'#fff9da')
   for(let j=0;j<20;j++){
    const x=41+Math.sin(j*17)*17,y=59+Math.cos(j*2.9)*11
    oval(x,y,i<4?3:6,3,'#793814',j)
    oval(x,y-1,i<4?3:6,3,['#f9d689','#ba632e','#ed9c36','#ffc140'][j%4],j)
   }
  }else if(i<24||i===37||i===42||i===43||i>=54&&i<56){
   const fruit=i===37?'#cc1729':i===42?'#f6ec4f':i===43?'#ff8324':['#e78a72','#ffd531','#d92725','#71ae39','#fc862c','#fce142','#719028','#e33e25'][i%8]
   for(let j=0;j<3;j++){
    const x=27+j*15,y=j===1?52:66
    oval(x,y,11,10,'#0006');oval(x,y-2,11,10,fruit);oval(x-4,y-6,4,2,'#fff6',-.6)
    oval(x+3,y-11,6,2,'#4d8c34',-.5)
   }
  }else{
   oval(42,59,19,19,'#fff9dc');oval(42,59,16,16,b)
   text(i>46?'M':i>=40?'★':'R',42,60,26,22,'#202e4a','Georgia')
  }
  rect(0,6,84,9,b)
  text('ROBLEDO',42,11,55,8,'#fff')
  text(name,43,32,76,24,'#0005','Georgia')
  text(name,42,30,76,24,dark?'#123057':'#fff',i%3?'Arial':'Georgia')
  rect(5,83,74,1,'#fff8');text(i>=40?'1 L':'Selección',40,89,52,7)
  const shine=g.createLinearGradient(0,0,84,0)
  for(const [x,c] of [[0,'#0006'],[.11,'#ffffff25'],[.27,'#fff0'],[.89,'#14080b14'],[1,'#0005']])shine.addColorStop(x,c)
  rect(0,0,84,96,shine)
 }))
 // Salchichón, mortadela, lomo, filete con veta, queso, fondo de estante,
 // reflejo del cristal, sombra de contacto, aluminio, chapa y blanco.
 for(let i=0;i<12;i++)tile(i*84,480,84,96,()=>{
  if(i<5){
   const skin=['#943d2d','#df9376','#ae3a27','#b72d34','#ecd48d'][i]
   rect(0,0,84,96,skin)
   for(let j=0;j<210;j++){
    const w=i===4?1+j%4:1+(j%13)*.32
    oval((j*37)%85,48+48*Math.cos(j*1.17),w,w*.61,j%3===0?'#75271b42':i===4?'#ffe9a7a8':'#ffe6c1a8',j)
   }
   if(i===3)for(let k=0;k<6;k++){
    g.beginPath();g.moveTo(-2,33*k-47);g.bezierCurveTo(20,33*k-32,54,33*k-42,89,33*k-4)
    g.lineWidth=2;g.strokeStyle='#ffdedba0';g.stroke()
   }
  }else if(i===7){
   const glow=g.createRadialGradient(42,48,3,42,48,42)
   glow.addColorStop(0,'#140b02b0');glow.addColorStop(1,'#12080000')
   rect(0,0,84,96,glow)
  }else if(i===11)rect(0,0,84,96,'white')
  else if(i===9){
   rect(0,0,84,96,'#ead7ad')
   for(let j=0;j<66;j++)rect(0,j*7%96,84,1+j%2,j%3===0?'#fff5':'#6f380c29')
  }else{
   const grad=i===6?g.createLinearGradient(0,0,84,45):g.createLinearGradient(0,0,0,96)
   const colors=i===5?['#676360','#a8a39c','#d6d1c6','#a29e96']:i===6?['#e3f6ff70','#c0dbec35','#ffffffcc','#d0f3ff66','#c4f6ff20','#ffffff99','#e3f6ff44']:i===10?['#fff','#e7e8e8','#ababa9']:['#a9b5b7','#f7f7ff','#bbc9c5','#f2f1e8','#868e94']
   colors.forEach((c,j)=>grad.addColorStop(j/(colors.length-1),c))
   rect(0,0,84,96,grad)
  }
 })
 for(let i=0;i<16;i++)tile((i%4)*204,576+Math.floor(i/4)*80,204,80,()=>{
  g.scale(204/256,1)
  if(i===0){
   rect(0,0,256,80,'#fffcf3')
   text('UPER',125,45,128,56,navy)
   for(const [letter,x] of [['S',37],['M',218]]){
    g.lineWidth=6;g.strokeStyle=navy
    g.font='900 67px Arial';g.strokeText(letter,x,42,51)
    text(letter,x,42,51,67,gold)
   }
  }else if(i===9){
   rect(0,0,256,80,'#205339')
   for(const [x,c] of [[85,'#ed4e29'],[128,'#ffb221'],[171,'#b1d844']]){
    oval(x,46,22,22,c)
    oval(x-10,37,6,3,'#fff8',-.77)
    oval(x+7,20,11,5,'#79bb51',-.55)
   }
  }else if(i===13||i===14){
   rect(0,0,256,80,'#16252f')
   text(i===13?'CAJA  01':'kg      €/kg     €',128,18,216,25,'#f3fcdf')
   text(i===13?'BIENVENIDO':'0,000    0,00    0,00',128,53,234,32,'#7dfce6','monospace')
  }else if(i===15){
   rect(0,0,256,80,'#b1b8bf')
   for(let j=0;j<6;j++)for(let k=0;k<4;k++){
    rect(6+k*62,4+j*13,57,9,'#354048');rect(6+k*62,13+j*13,57,2,'#fbfff7')
   }
  }else{
   const bg=i===1?'#93362d':i===6?'#3b704a':i===7?'#c32924':i===2?'#205339':i===10?'#172936':navy
   rect(0,0,256,80,bg);rect(8,7,240,2,gold);rect(8,71,240,2,gold)
   text(headings[i],128,41,227,i===2?54:42,i===7?gold:'white')
  }
 })
 for(let i=0;i<32;i++)tile(i%16*64,896+Math.floor(i/16)*32,64,32,()=>{
  g.scale(1,.5)
  rect(0,0,64,64,i%5?'#fffef2':'#ffce24')
  rect(0,0,64,15,i%5?navy:'#c71b25');text(i%5?'SUPER M':'OFERTA',32,9,50,12)
  text((Math.floor((i*13)%6)+1)+','+['19','75','50','95'][i%4]+'€',32,35,57,29,'#142234')
  for(let k=0;k<17;k++)rect(6+k*3,51,k%3+1,9,'#101522')
 })
 tile(816,576,208,320,()=>{
  const ink='#242126'
  rect(0,0,208,320,'#fffef9')
  const pencil='"Segoe Print","Comic Sans MS",cursive'
  text('CONGELADOS',102,25,176,25,ink,pencil)
  rect(14,42,178,2,ink)
  const list=['Merluza','Calamares','Gambas','Guisantes','Verdura','Croquetas','Patatas','Nuggets','Empanadillas','Helados']
  list.forEach((name,i)=>{
   g.save();g.translate(17,61+26*i);g.rotate(Math.sin(i*3.1+.61)*.036)
   g.fillStyle=ink
   g.font='bold 17px '+pencil
   g.textAlign='left';g.fillText(name,0,0,114)
   g.textAlign='right';g.fillText((i*3+5)%7+1+','+(i%2?'50':'95')+' €',174,0,56)
   g.restore()
  })
 })
 // Pizarras de la frutería y productos de la estantería junto a la caja.
 const fruit=[
  ['Sandía','0,89'],['Melón','1,25'],['Mango','2,99'],['Aguacate','3,50'],
  ['Peras','1,89'],['Manzanas','1,69'],['Naranjas','1,50'],['Ciruelas','2,25'],
  ['Plátanos','1,95'],['Granny','2,10'],['Limones','1,79'],['Melocotón','2,40']
 ]
 fruit.forEach(([name,price],i)=>tile(i%6*64,960+Math.floor(i/6)*32,64,32,()=>{
  rect(0,0,64,32,'#172a27')
  text(name,32,9,55,12,'#fffde1')
  text(price+' €/kg',32,23,56,13,'#ffe367')
 }))
 const inks=['#ef4e2f','#186ba6','#eab029','#108a79','#28466b']
 tile(384,960,64,64,()=>{
  rect(0,0,64,64,'#b03620');rect(2,20,60,44,'#e5e3d6')
  rect(24,4,16,4,'#212937');text('PILAS',32,14,55,10)
  rect(6,23,52,30,'#a5a9a7')
  for(let k=0;k<6;k++){
   const x=10+k*8
   rect(x,28,5,21,'#2e3739');rect(x,26,3,22,gold)
   rect(x-1,26,5,3,'#192537')
   for(let j=0;j<5;j++)rect(x,31+j*4,2,1,'#4e4f4f')
  }
  text('30 ud.',32,58,50,8,'#202326')
 })
 for(let i=0;i<4;i++)tile(448+i*64,960,64,64,()=>{
  rect(0,0,64,64,'#f3efe2');rect(3,5,58,40,inks[i])
  oval(32,25,27,17,'#ffffed')
  text(['Mate','Color','Spray','Barniz'][i],32,26,48,18,'#162a38')
  text('ROBLEDO',32,53,51,10,navy)
 })
 for(let i=0;i<5;i++)tile(704+i*64,960,64,64,()=>{
  rect(0,0,64,64,'#22303a')
  for(let r=28;r>8;r-=4){
   oval(32,32,r,r,inks[i]);oval(32,32,r-2,r-2,'#162027')
  }
  rect(24,14,16,35,'#fef5d5');text(i*5+5+'m',32,32,15,12,'#121514')
 })
 const map=new CanvasTexture(canvas)
 map.flipY=false;map.colorSpace=SRGBColorSpace;map.anisotropy=4
 return {map,uv}
}
