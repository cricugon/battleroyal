// Plaza de toros. The OSM ring gives a diameter of 29.3 m. IGN imagery
// shows the main approach on the ENE side and a fan of seating to the north.
import {grounds,ground,solid,prng} from './world.js'
import {chunk,frame,face,tint,lod,addTex,grain} from './geometry.js'

const red=0x9d3021,white=0xfaf2df,metal=0x3c3934,ochre=0xc39c6c
const N=96,step=Math.PI*2/N,rad=14.52
function textures(){
  addTex('albero',512,512,(g,w,h)=>{
    const r=prng(556)
    grain(g,w,h,64,217)
    for(let i=0;i<8700;i++){
      const x=r()*w,y=r()*h
      g.fillStyle=i%2?'#70441e35':'#fff4cd61'
      g.fillRect(x,y,1+r()*3,.6+r()*1.5)
    }
    for(let i=0;i<85;i++){
      const x=r()*w,y=r()*h
      g.strokeStyle=i%2?'#93683c21':'#fffbd142'
      g.lineWidth=r()*3+.6
      g.beginPath();g.arc(x,y,r()*68+6,r()*2,r()*3.32);g.stroke()
    }
  })
  addTex('torosRobledo',768,164,(g,w,h)=>{
    g.fillStyle='#fffbec';g.fillRect(0,0,w,h)
    g.lineWidth=7;g.strokeStyle='#863025';g.strokeRect(6,6,w-12,h-12)
    g.textAlign='center';g.fillStyle='#822719';g.font='bold 59px Georgia'
    g.fillText('PLAZA DE TOROS',w/2,76)
    g.font='bold 46px Georgia';g.fillText('R O B L E D O',w/2,134)
  })
  // Keep the letters opaque so narrow strokes survive mipmapping down the lane.
  addTex('torosEste',1024,512,(g,w,h)=>{
    grain(g,w,h,34,214)
    const paint=g.createLinearGradient(0,0,0,224)
    paint.addColorStop(0,'#3e201df8');paint.addColorStop(.16,'#672e28ed')
    paint.addColorStop(.85,'#552721ef');paint.addColorStop(1,'#391e19f5')
    g.fillStyle=paint;g.fillRect(0,0,w,224)
    g.textAlign='center'
    function title(text,size,width,y){
      g.save();g.translate(w/2,y)
      g.font='italic bold '+size+'px Georgia, serif'
      g.scale(width/g.measureText(text).width,1)
      g.lineWidth=3;g.strokeStyle='#a26e56';g.strokeText(text,0,1.4)
      g.strokeStyle='#2e1713';g.strokeText(text,0,-1)
      g.lineWidth=2;g.strokeStyle='#fff9e9';g.strokeText(text,0,0)
      g.fillStyle='#fff9e9';g.fillText(text,0,0)
      g.restore()
    }
    title('PLAZA DE TOROS',102,927,106)
    title('ROBLEDO',77,431,188)
    // Generic festival posters. The dates and programme aren't legible.
    for(let i=0;i<2;i++){
      const ink=i?'#99382a':'#242322',paper=i?'#edcf82':'#fff4d9'
      g.save();g.translate(8+i*176,238)
      g.fillStyle=paper;g.fillRect(0,0,164,262)
      g.fillStyle=ink;g.fillRect(6,7,152,45)
      g.fillStyle='#fff5df';g.font='bold 21px Georgia, serif'
      g.fillText('ROBLEDO',82,38,141)
      g.fillStyle=ink;g.beginPath()
      g.moveTo(81,185);g.lineTo(53,166);g.lineTo(43,116)
      g.quadraticCurveTo(10,110,15,67);g.quadraticCurveTo(28,101,49,94)
      g.quadraticCurveTo(82,73,115,94);g.quadraticCurveTo(137,101,149,67)
      g.quadraticCurveTo(154,110,121,116);g.lineTo(111,166);g.fill()
      g.font='bold 19px Georgia, serif';g.fillText('FESTEJOS',82,213,147)
      g.fillText('TAURINOS',82,238,147)
      g.restore()
      const y=238+i*136
      g.fillStyle='#fff9e9';g.fillRect(368,y,648,126)
      g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(377,y+9,630,108)
      g.fillStyle=ink;g.font='bold 45px Georgia, serif'
      g.fillText(i?'ROBLEDO':'FESTEJOS TAURINOS',692,y+80,594)
    }
  })
}

function notice(points,x,y,w,h){
  const l=(x+2)/1024,r=(x+w-2)/1024,t=1-(y+2)/512,b=1-(y+h-2)/512
  face(points,0xffffff,'torosEste',[l,b,r,b,r,t,l,t])
}

// Seen from the fairground, positive u is the north (right) jamb.
const oxide=0x5b3025,iron=0x392824
function eastLintel({pt,box}){
  box(0,2.658,0,4.234,.384,.284,oxide)
  box(0,2.491,.149,4.234,.043,.039,iron,true)
  box(0,2.821,.15,4.234,.052,.044,iron,true)
  face([pt(2.11,2.846,-.041),pt(-2.11,2.846,-.041),
    pt(-2.11,3.78,-.041),pt(2.11,3.78,-.041)],oxide)
  for(const s of [-1,1]){
    const u=s*2.11
    face([pt(u,2.846,-.041),pt(u,2.846,.055),pt(u,3.78,.055),pt(u,3.78,-.041)],iron)
  }
  notice([pt(-2.11,2.846,.055),pt(2.11,2.846,.055),
    pt(2.11,3.784,.055),pt(-2.11,3.784,.055)],0,0,1024,224)
  box(0,3.793,0,4.26,.035,.149,oxide)
  lod(0)
  for(const s of [-1,1]){
    const u=s*1.263
    notice([pt(u-.653,2.532,.148),pt(u+.653,2.532,.148),
      pt(u+.653,2.787,.148),pt(u-.653,2.787,.148)],368,s<0?238:374,648,126)
  }
}

function eastLeaf({pt,box,rod},u,r){
  const s=Math.sign(u),post=u-s*.146,leaf=u*.927
  const wall=s<0?0xd4a048:0xf4eddb
  // Exposed sides of the rendered pier. The fourth side meets the steel.
  const base=(a,d)=>pt(a,-.389,d),top=(a,d)=>pt(a,2.466,d)
  const corners=[[u+s*.218,-.261],[u+s*.218,.261],[u-s*.073,.261],[u-s*.073,-.261]]
  for(const i of [0,1,3]){
    const a=corners[i],b=corners[(i+1)%4]
    const tile=Math.hypot(a[0]-b[0],a[1]-b[1])*.63
    face([base(...a),base(...b),top(...b),top(...a)],wall,'plaster',[0,0,tile,0,tile,1.8,0,1.8])
  }
  box(post,1.137,0,.146,2.658,.519,oxide)
  box(post,1.245,.266,.111,2.436,.022,iron,true)
  // The door leaves fold out towards the lane, on the old collision line.
  const inner=leaf-s*.023,outer=leaf+s*.023
  for(const x of [inner,outer]){
    face([pt(x,.143,.314),pt(x,.143,1.733),pt(x,1.439,1.733),pt(x,1.439,.314)],
      0xe7d9bb,'sheetMetal',[0,0,.72,0,.72,.69,0,.69])
  }
  for(const d of [.302,1.752])box(leaf,.788,d,.084,1.432,.073,0xc3b28e)
  for(const y of [.109,1.467])box(leaf,y,1.027,.081,.074,1.38,0xcbbc9e)
  lod(0)
  for(const y of [.331,1.222]){
    box(leaf-s*.053,y,1.026,.055,.077,1.513,0x927c5d)
    rod(post,y-.089,.282,post,y+.089,.282,.032,iron,8)
  }
  if(s>0)for(let i=0;i<2;i++){
    const d=.472+i*.581,x=inner-.006
    notice([pt(x,.471,d),pt(x,.467,d+.414),pt(x,1.13,d+.421),
      pt(x,1.134,d+.007)],8+i*176,238,164,262)
  }
  lod(1)
  for(let i=0;i<9;i++){
    const y=i===8?.788:i<4?.331:1.222,d=i===8?1.751:.378+(i%4)*.43
    const x=leaf-s*(i===8?.046:.084)
    face([pt(x,y-.014,d-.009),pt(x,y-.014,d+.009),pt(x,y,d+.016),
      pt(x,y,d-.016)],tint(metal,.72+r()*.45))
    face([pt(x,y,d-.016),pt(x,y,d+.016),pt(x,y+.014,d+.009),pt(x,y+.014,d-.009)],0x675844)
  }
  lod(4)
}
export function arena(){
  const [x,z]=grounds[15].center,y=ground(x,z),r=prng(304)
  textures();chunk(x,z)
  const pt=(i,d,h)=>[x+Math.sin(i*step)*d,y+h,z+Math.cos(i*step)*d]
  const sector=(i,d,h=0)=>frame(...pt(i,d,h),Math.cos(i*step),-Math.sin(i*step))
  function band(i,d,h,D,H,color,k='std',tile=2.7){
    const t=i*d*step/tile,u=(i+1)*d*step/tile,b=Math.hypot(D-d,H-h)/tile
    face([pt(i,d,h),pt(i+1,d,h),pt(i+1,D,H),pt(i,D,H)],color,k,[t,0,u,0,u,b,t,b])
  }
  function block(i,d,R){
    const [a,,b]=pt(i,d,0)
    solid(a,b,R)
  }
  function cap(i,d,D,h,c){
    face([pt(i,d,-.34),pt(i,D,-.34),pt(i,D,h),pt(i,d,h)],c)
  }
  function floor(i,d){
    const ps=[[x,y+.072,z],pt(i,d,.072),pt(i+1,d,.072)]
    face(ps,0xf2d092,'albero',ps.flatMap(([p,,q])=>[(p-x)/5.23,(q-z)/5.23]))
  }
  // Two public entrances, with the wider one aligned to the real access road.
  const gate=i=>(i>=26&&i<30)||(i>=91&&i<95)
  for(let i=0;i<N;i++){
    lod(4)
    floor(i,gate(i)?17.78:14.88)
    for(const d of [10.421,11.632])band(i,d,.082,d+.073,.082,0xfaf1d5)
    if(gate(i)){
      band(i,17.78,.072,18.334,-.074,0xeac88e,'albero',5.23)
      continue
    }
    // The outer wall is continuous, even where the terrain drops away.
    const seats=i>=32&&i<52
    band(i,rad,-.72,rad,1.298,0xae3020,'plaster')
    band(i,rad,1.298,rad,1.392,white)
    band(i,rad,1.392,14.794,1.392,white)
    band(i,14.794,1.392,14.794,-.91,0xf6ebd7,'plaster')
    if(gate((i+N-1)%N))cap(i,rad,14.794,1.39,white)
    if(gate((i+1)%N))cap(i+1,rad,14.794,1.39,white)
    for(let j=0;j<2;j++)block(i+j*.5,14.646,.214)
    lod(0)
    const f=sector(i+.5,rad*Math.cos(step*.5))
    const panel=i>=55&&i<60?tint(red,.637):tint(red,.829+r()*.283)
    f.plane(0,.697,-.01,.944,1.204,panel,'wood',2.2)
    f.box(0,.229,-.049,.96,.095,.105,0xc17a54)
    f.box(0,1.304,-.049,.964,.079,.123,white)
    if(i%2===0){
      const a=sector(i,rad)
      a.box(0,.657,-.059,.063,1.256,.11,0x762217)
      if(!seats)a.box(0,.659,.304,.177,1.429,.189,white)
    }
    if(!seats){
      f.box(0,.302,.29,.961,.632,.039,0xb34635)
      f.box(0,1.369,.196,.99,.081,.367,0xd1b795)
    }
    lod(1)
    for(let j=1;j<6;j++)f.plane(0,.101+j*.191,-.015,.949,.009,0x64271f)
    if(!seats)continue
    // Masonry terraces on the north side. Shorter rises divide each bank.
    lod(4)
    const stairs=i===32||i===41||i===42||i===51
    const n=stairs?12:6
    for(let k=0;k<n;k++){
      const d=15.062+k*4.596/n,D=d+4.596/n,h=.736+k*2.03/n,H=h+2.03/n
      const color=stairs?0xd4c0a3:k%2?0xf9edd7:0xfbf3e5
      band(i,d,h,d,H,stairs?0xb7a58d:0xd9cbb6,'plaster')
      band(i,d,H,D,H,color,'plaster')
      if(i===32||i===51)cap(i===32?i:i+1,d,D,H,0xe9dbbf)
      if(!stairs){
        band(i,d,H-.04,d,H+.017,k%2?0xdebc85:0xc95939)
        band(i,d,H+.017,d+.071,H+.017,k%2?0xdebc85:0xc95939)
      }
    }
    band(i,14.739,.738,15.062,.738,0xc6b399)
    band(i,19.658,-1.92,19.658,2.78,white,'plaster')
    band(i,19.659,-1.91,19.659,.712,0xc5ac91,'rock')
    for(let j=0;j<5;j++)block(i+.5,15.22+j*.968,.626)
    lod(0)
    const g=sector(i+.5,19.562)
    for(let h of [3.272,3.664])g.box(0,h,0,1.332,.042,.053,metal)
    if(i%2===0)g.box(-.61,3.194,0,.063,.982,.067,metal)
    if(i===51)g.box(.61,3.194,0,.063,.982,.067,metal)
    g.box(0,2.751,0,1.34,.097,.253,0xb3462b)
  }
  for(const idx of [28,93]){
    const f=sector(idx,14.736)
    lod(4)
    for(let s of [-1,1]){
      const u=s*1.953
      const [a,,b]=f.pt(u,0,0)
      solid(a,b,.267)
      for(let j=0;j<4;j++){
        const [X,,Z]=f.pt(u*.923,0,.292+j*.433)
        solid(X,Z,.141)
      }
      if(idx===28){eastLeaf(f,u,r);continue}
      f.box(u,1.61,0,.437,3.998,.533,white)
      f.box(u,.36,0,.53,.754,.628,red)
      f.box(u,3.509,0,.586,.166,.642,0xab4432)
      f.box(u,3.658,0,.429,.186,.484,white)
      f.box(u,3.774,0,.504,.084,.551,0xaa432d)
      // Open wooden leaves, hinged back against the jambs.
      f.box(u*.927,.788,.947,.098,1.432,1.687,red)
      for(let j=0;j<9;j++)f.box(u*.927,.788,.203+j*.186,.104,1.414,.171,tint(red,.8+.22*r()))
      for(let h of [.331,1.222])f.box(u*.898,h,.923,.057,.089,1.697,metal)
    }
    if(idx===28){eastLintel(f);continue}
    f.box(0,3.028,0,3.94,.991,.444,white)
    f.box(0,3.552,0,4.282,.114,.611,0x973b27)
    f.box(0,2.534,0,3.519,.137,.512,0xb1452f)
    lod(0)
    f.plane(0,3.028,.234,3.398,.726,0xffffff,'torosRobledo')
    f.box(0,2.941,-.255,3.428,.041,.067,0xc5ac83)
  }
  lod(0)
}

