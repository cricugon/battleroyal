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
      f.box(u,1.61,0,.437,3.998,.533,white)
      f.box(u,.36,0,.53,.754,.628,red)
      f.box(u,3.509,0,.586,.166,.642,0xab4432)
      f.box(u,3.658,0,.429,.186,.484,white)
      f.box(u,3.774,0,.504,.084,.551,0xaa432d)
      const [a,,b]=f.pt(u,0,0)
      solid(a,b,.267)
      // Open wooden leaves, hinged back against the jambs.
      f.box(u*.927,.788,.947,.098,1.432,1.687,red)
      for(let j=0;j<9;j++)f.box(u*.927,.788,.203+j*.186,.104,1.414,.171,tint(red,.8+.22*r()))
      for(let h of [.331,1.222])f.box(u*.898,h,.923,.057,.089,1.697,metal)
      for(let j=0;j<4;j++){
        const [X,,Z]=f.pt(u*.923,0,.292+j*.433)
        solid(X,Z,.141)
      }
    }
    f.box(0,3.028,0,3.94,.991,.444,white)
    f.box(0,3.552,0,4.282,.114,.611,0x973b27)
    f.box(0,2.534,0,3.519,.137,.512,0xb1452f)
    lod(0)
    f.plane(0,3.028,.234,3.398,.726,0xffffff,'torosRobledo')
    f.box(0,2.941,-.255,3.428,.041,.067,0xc5ac83)
  }
  lod(0)
}

