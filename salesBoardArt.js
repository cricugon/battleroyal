// El mismo corcho en el salón y en la visita de portada. Las láminas son
// ilustraciones de especies, nunca nombres ni precios de anuncios reales.
export function paintSalesBoard(g){
 const ink='#193739',gold='#ffd77d'
 function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function dot(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function shape(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
 const cork=g.createRadialGradient(480,70,80,480,70,760)
 cork.addColorStop(0,'#e6a862');cork.addColorStop(1,'#97512e')
 rect(cork,0,0,960,720)
 for(let i=0;i<7200;i++){
  rect(i%2?'#5225143f':'#ffd89c50',Math.random()*960,Math.random()*720,Math.random()*9,Math.random()*6)
 }
 g.textAlign='center'
 rect('#431f1590',0,0,960,178)
 rect(ink,0,0,960,167)
 g.strokeStyle=gold;g.lineWidth=4;g.strokeRect(16,16,928,135)
 g.fillStyle='#ffedbb';g.font='bold 80px Georgia, serif'
 g.fillText('TABLÓN DE VENTAS',480,115,850)
 for(const x of [37,923])dot(gold,x,84,7)
 for(const [x,y,a,species,body,wing,band] of [
  [190,254,-.1,'Jilguero','#e4bc81','#26313e','#ffca28'],
  [480,225,.063,'Canario','#ffd33f','#ec9621','#fff495'],
  [770,267,-.06,'Mirlo','#273340','#121f2b','#496378']
 ]){
  g.save();g.translate(x,y);g.rotate(a)
  rect('#40201275',-126,11,266,326)
  rect('#fff2cd',-131,0,262,322)
  rect('#e0d5ae',-112,36,224,210)
  dot('#78ada0',0,136,92)
  shape('#496452','M-113 212L111 195V202L-113 222Z')
  shape('#9b621b','M-18 169L-30 215H-12L-21 207L-10 169M8 169L13 211H27L19 206L17 169')
  shape(wing,'M-49 140L-112 187L-97 198L-32 170Z')
  shape('#ffac26','M64 82L106 101L62 105Z')
  shape(body,'M-80 156Q-45 133 -13 86C9 42 79 48 78 99C76 188 -17 212 -80 156Z')
  if(species==='Jilguero'){
   shape('#fff7e2','M-15 90Q23 19 75 82L69 113Q25 154 -15 90Z')
   shape(wing,'M-17 108Q-12 44 53 60L65 72Q24 62 12 86L3 118Z')
   shape('#d13a26','M34 65Q83 58 78 108L56 126Q25 107 34 65Z')
  }
  shape(wing,'M-94 172Q-37 74 9 111C39 137 -41 167 -94 172Z')
  shape(band,'M-52 122Q-45 143 -25 155L-9 147Q-29 134 -32 111Z')
  dot('#ffdc94',54,85,11);dot('#152323',54,85,8);dot('#fff',56,82,2.6)
  g.font='bold 44px Georgia, serif';g.fillStyle=ink
  g.fillText(species,0,299,235)
  dot('#5b261c78',4,27,17);dot('#a22623',0,20,16);dot('#dc4733',-2,16,12);dot('#ffc6a5',-5,13,4)
  g.restore()
 }
 rect('#5b2b1c90',243,626,480,70)
 rect(ink,240,620,480,70)
 g.fillStyle=gold;g.font='bold 34px Georgia, serif'
 g.fillText('BAR NUEVO  ·  ROBLEDO',480,668,433)
}
