import {addTex,blob,chunk,face,frame,lod,tint,tube} from './geometry.js'
import {meshHeight,prng} from './world.js'
import {cypress} from './cypress.js'
import {gate,barnGate,farmSheds,laneSigns,linesOfPoles,lane} from './shared/cementerio.js'

const cal=0xefe9dc,limestone=0xcebc98,iron=0x302d28
function cross(f,u,h,z,k,color){
 f.box(u,h,z,.089*k,k,.094*k,color)
 f.box(u,h+.127*k,z,.621*k,.087*k,.093*k,color)
}
function churchyard(R){
 const [[x,z],[a,b]]=gate,l=Math.hypot(a-x,b-z)
 const origin=(x+a)/2,depth=(z+b)/2
 const f=frame(origin,meshHeight(origin,depth),depth,(a-x)/l,(b-z)/l)
 const {box,rod}=f
 chunk(x,z,4)
 for(const s of [-1,1]){
  const u=s*(l/2+.188)
  box(u,1.39,0,.49,2.95,.49,cal)
  box(u,.29,0,.55,.72,.56,limestone)
  box(u,2.68,0,.62,.107,.622,limestone)
  box(u,2.84,0,.66,.122,.66,cal)
  box(u,2.95,0,.53,.105,.53,limestone)
  rod(u,3,0,u,3.21,0,.267,cal,4,.052)
  rod(u,3.18,0,u,3.32,0,.094,limestone,8,.014)
 }
 box(0,2.64,.01,4.27,.138,.19,iron)
 for(let i=0;i<16;i++){
  const arc=i=>[1.99*Math.cos(i*Math.PI/16),2.68+.54*Math.sin(i*Math.PI/16),0]
  rod(...arc(i),...arc(i+1),.033,iron)
  rod(...arc(i),Math.cos(i*Math.PI/16)*1.99,2.65,0,.018,iron)
 }
 cross(f,0,3.62,0,.914,iron)
 addTex('cemeteryTile',768,144,g=>{
  g.fillStyle='#fffae9';g.fillRect(0,0,768,144)
  g.fillStyle=g.strokeStyle='#224771';g.lineWidth=7;g.strokeRect(9,8,750,128)
  g.font='bold 59px Georgia';g.textAlign='center'
  g.fillText('CEMENTERIO',384,91)
  g.fillStyle='#4b677e52'
  for(let i=1;i<6;i++)g.fillRect(i*128,0,2,144)
 })
 f.plane(-4.2,1.68,.125,2.22,.416,0xffffff,'cemeteryTile')
 for(const u of [-5.62,4.1,-13.6,-21.6,-26.4])
  cypress(f,u,0,-2.36,5.47+R()*3.2,.88,.79,R,false,true,true)

 // Hileras de lápidas, nichos y cruces que asoman tras la tapia.
 for(let row=0;row<8;row++){
  const d=-9-row*10.4
  chunk(212,z+d,5)
  box(-13,1.198,d,26.2,2.55,1.77,0xe9dfcd)
  box(-13,2.55,d,26.45,.17,2,0xa56c4b)
  for(const u of [-24,-17,-10,-3])cross(f,u,2.99,d,.81,iron)
  lod(0)
  for(let i=0;i<18;i++){
   const u=-25.3+i*1.447
   for(const h of [.602,1.735]){
    box(u,h,d+.904,1.28,1.015,.057,i%5===0?0xc1bba7:0x867b70)
    cross(f,u,h+.073,d+.954,.384,cal)
   }
   box(u,.217,d+4.87,1.15,.518,2.13,0xada99d)
   box(u,.851,d+3.99,.91,1.164,.137,0x72685f)
   cross(f,u,1.418,d+3.99,.607,limestone)
   if(i%3===0)blob(...f.pt(u+.33,.611,d+4.29),.23,.19,.28,i%2?0xa03424:0xe49961)
  }
 }
}
function sheds(){
 for(const [i,[x,z,w,d,h,angle]] of farmSheds.entries()){
  chunk(x,z,5)
  const {box,plane,pt}=frame(x,meshHeight(x,z),z,Math.cos(angle),Math.sin(angle))
  const roof=i?0xa75135:0x93938b
  box(0,(h-1.6)/2,0,w,h+1.6,d,cal)
  box(0,-.17,0,w+.047,1.42,d+.059,i?0xc4a987:0xb8b7b0)
  for(const s of [-1,1]){
   const edge=s*(d/2+.33),tip=h+1.69
   face([pt(-w/2-.34,h,edge),pt(w/2+.34,h,edge),pt(w/2+.34,tip,0),pt(-w/2-.34,tip,0)],
    roof,i?'tile':'sheetMetal',[0,0,w/2,0,w/2,d/4,0,d/4])
   face([pt(w*s/2,h,-d/2),pt(w*s/2,h,d/2),pt(w*s/2,tip,0)],cal)
   box(0,h,edge,w+.69,.21,.13,roof)
  }
  lod(4)
  if(i){
   box(0,1.025,d/2,1.19,2.26,.085,0x4f3424)
   for(const s of [-1,1])for(const u of [3.4,6.45]){
    box(u*s,1.74,d/2,1.44,1.52,.087,0x33404a)
    for(const a of [-1,1])box(u*s+.98*a,1.74,d/2,.521,1.594,.118,0x47604d)
    box(u*s,1,d/2,1.66,.08,.23,limestone)
   }
   box(0,3.67,-1.23,.817,2.032,.83,cal)
   box(0,4.76,-1.23,.971,.129,.97,roof)
  }else{
   for(let j=0;j<7;j++){
    const u=-16.6+j*5.45
    if(!j||j===3){
     box(u,1.86,d/2+.033,4.75,3.88,.113,0x2a2924)
     plane(u+1.41,1.874,d/2+.109,1.9,3.84,0x626461,'sheetMetal',1.81)
     for(const y of [.42,.91,1.39])box(u-1.02,y,d/2+.151,2.89,.044,.049,0xac8d62)
     box(u,3.918,d/2+.116,5.184,.134,.21,0x56595b)
    }else{
     box(u,2.39,d/2,.96,.874,.071,0x263336)
     box(u,1.95,d/2,1.1,.089,.2,0x99978c)
    }
   }
  }
 }
 const [[x,z],[a,b]]=barnGate,L=Math.hypot(a-x,b-z)
 const f=frame((a+x)/2,meshHeight(x,z),(b+z)/2,(a-x)/L,(b-z)/L)
 chunk(x,z,4)
 for(const s of [-1,1]){
  const u=L/2*s
  f.box(u,.72,0,.336,1.824,.336,0xa26246)
  f.plane(u,.786,.17,.337,1.644,0xda9574,'lightBrick',1.08)
  f.box(u,1.663,0,.428,.121,.428,0xcfbfa6)
  for(const y of [.135,1.381])f.box(u/2,y,0,L/2,.078,.073,0x823926)
  f.box(.041*s,.756,0,.073,1.28,.071,0x833e28)
  f.rod(u,.146,0,.037*s,1.373,0,.035,0x883b28,5)
  f.plane(u/2,.75,.012,L/2,1.26,0x987457,'wireMesh',1.76)
 }
 // El zócalo azul rodea la nave ya existente junto a la curva de la valla.
 for(const [[x,z],[a,b]] of [
  [[435.04,-1693.79],[442.38,-1703.17]],[[442.38,-1703.17],[474.61,-1678.02]],
  [[436.53,-1686.32],[466.65,-1664.18]]]){
  const len=Math.hypot(a-x,b-z)
  chunk(x,z,4)
  const side=frame((x+a)/2,meshHeight(x,z),(z+b)/2,(a-x)/len,(b-z)/len)
  side.box(0,.266,0,len,.93,.118,0x325996)
  if(len<18)side.box(0,1.52,0,3.23,3.14,.195,0x385887)
 }
}
function signs(){
 addTex('countryTurn',512,170,(g,w,h)=>{
  g.fillStyle='#fffcdf';g.fillRect(0,0,w,h)
  g.fillStyle=g.strokeStyle='#222825';g.lineWidth=7;g.strokeRect(6,6,w-12,h-12)
  g.font='bold 54px Arial';g.fillText('Cementerio',22,69)
  g.font='bold 49px Arial';g.fillText('Robledo',22,135)
  g.beginPath();g.moveTo(359,84);g.lineTo(472,84)
  g.moveTo(427,43);g.lineTo(472,84);g.lineTo(427,125);g.lineWidth=13;g.stroke()
 })
 addTex('countryLodge',512,256,(g,w,h)=>{
  g.fillStyle='#f9f6ec';g.fillRect(0,0,w,h)
  g.textAlign='center';g.fillStyle='#2e4933';g.font='italic 49px Georgia'
  g.fillText('La Estación',256,65)
  g.fillStyle='#883220';g.font='bold 60px Georgia';g.fillText('Casas Rurales',256,148,478)
  g.fillStyle='#383a31';g.font='33px Georgia';g.fillText('· ROBLEDO ·',256,222)
 })
 for(const key of ['stop','limit'])addTex('country'+key,192,192,(g,w,h)=>{
  const stop=key==='stop'
  g.fillStyle=stop?'#b72216':'#bf2a1b';g.fillRect(0,0,w,h)
  if(stop){
   g.strokeStyle='#fff';g.lineWidth=6
   g.beginPath()
   for(let j=0;j<8;j++){
    const a=(j+.5)*Math.PI/4
    g.lineTo(96+87*Math.cos(a),96+87*Math.sin(a))
   }
   g.closePath();g.stroke()
  }else{
   g.fillStyle='#fffcf3';g.beginPath();g.arc(96,96,76,0,Math.PI*2);g.fill()
  }
  g.font=stop?'bold 55px Arial':'bold 92px Arial'
  g.textAlign='center';g.fillStyle=stop?'white':'#222';g.fillText(stop?'STOP':'40',96,stop?115:128)
 })
 for(const [x,z,angle,key] of laneSigns){
  chunk(x,z,4)
  const {box,pt,plane}=frame(x,meshHeight(x,z),z,Math.cos(angle),Math.sin(angle))
  const rural=key==='rural',direction=key==='direction',h=direction?1.86:rural?2.16:key==='limit'?1.26:1.55
  const w=rural?2.15:2.48
  box(0,h/2-.02,0,.084,h+.18,.078,0x89887e)
  if(direction||rural){
   const H=rural?1.07:.826
   box(0,h,.067,w,H,.066,0x81847f)
   plane(0,h,.103,w,H,0xffffff,direction?'countryTurn':'countryLodge')
   for(const v of [-1,1])box(0,h+.31*H*v,0,w*.97,.047,.061,0x6a6b63)
  }else{
   const n=key==='limit'?24:8,r=n===8?.423:.371
   const edge=i=>{const a=(i+.5)*Math.PI*2/n;return [Math.cos(a),Math.sin(a)]}
   for(let i=0;i<n;i++){
    const [u,v]=edge(i),[a,b]=edge(i+1)
    for(const d of [.087,.06])face([pt(0,h,d),pt(u*r,h+v*r,d),pt(a*r,h+b*r,d)],
     d>.08?0xffffff:0x939185,d>.08?'country'+key:'std',[.5,.5,.5+.5*u,.5+.5*v,.5+.5*a,.5+.5*b])
   }
  }
 }
}
function powerLines(){
 for(const line of linesOfPoles){
  let last
  for(const [x,z] of line){
   chunk(x,z,5)
   const y=meshHeight(x,z),f=frame(x,y,z)
   f.rod(0,-.22,0,0,8.52,0,.143,0x756251,7,.097)
   f.box(0,8.37,0,2.351,.096,.102,0x524535)
   for(const d of [-1,0,1]){
    f.rod(0,7.36,0,d,8.35,0,.037,0x64615a,4)
    f.rod(d,8.38,0,d,8.65,0,.069,0x345052,6)
    if(!last)continue
    const [a,b,H]=last
    const point=t=>[a+d+(x-a)*t,8.65+H+(y-H)*t-3.89*t*(1-t),b+(z-b)*t]
    for(let i=0;i<6;i++)tube(point(i/6),point((i+1)/6),.012,.012,0x292621,3)
   }
   last=[x,z,y]
  }
 }
}
function verges(R){
 // Piedras de linde, aliagas y matas en grupos irregulares. El detalle
 // pequeño se agrupa en sectores que desaparecen al alejar la cámara.
 for(let i=1;i<lane.length;i++){
  const [a,b]=lane[i-1],[u,v]=lane[i],length=Math.hypot(u-a,v-b)
  const dx=(u-a)/length,dz=(v-b)/length
  for(let n=0;n<length;n+=.7+R()*2.2){
   const s=R()<.5?1:-1,d=s*(2.85+1.93*R())
   const x=a+dx*n-dz*d,z=b+dz*n+dx*d
   if(z< -1445&&z> -1454&&x<238||x<27||z> -1179||x>309&&x<321&&z> -1554)continue
   const y=meshHeight(x,z)
   chunk(x,z,1)
   const f=frame(x,y,z)
   for(let j=0;j<6;j++){
    const k=R()*.48+.11,h=R()*.26+.087
    const q=R()-.5
    face([f.pt(q-k*.32,-.035,q),f.pt(q+k*.32,-.035,q),f.pt(q+k*.4,h,q-.14)],j%2?0xa9a267:0x88854e)
   }
   if(R()<.54){
    lod(0)
    const w=R()*.26+.065
    blob(x,y+.012,z,w,w*.69,w*1.22,tint(0xbea987,.55+.64*R()),0,.38,R)
   }
   if(R()<(x<126||z< -1760?.27:.064)&&Math.abs(d)>3.4){
    lod(0)
    for(let j=0;j<4;j++)blob(x+R()-.5,y+.23,z+R()-.5,.59,.52,.62,
      tint(0x5d6734,.55+R()*.5),0,.41,R)
   }
  }
 }
}
export function cemeteryScenery(){
 const R=prng(14962)
 churchyard(R)
 sheds()
 signs()
 powerLines()
 verges(R)
 lod(0)
}
