import {addTex,chunk,face,lod,materials,tube} from './geometry.js'
import {laneEdge} from './shared/tunnelPlan.js'
import {counterY as top,counterPoint as point,counterTop,counterBody,boxPanels} from './shared/garage.js'
import {road} from './shared/tunnel.js'
import {prng} from './world.js'

// El faldón y el acero cepillado de la encimera comparten una textura.
function acabados(){
 if(materials.barraMayor)return
 addTex('barraMayor',1024,512,(g,w)=>{
  const R=prng(32216)
  const metal=g.createLinearGradient(0,256,0,512)
  for(const [t,c] of [[0,'#939d9f'],[.12,'#bac5ca'],[.42,'#e1e3dc'],[.84,'#bdc9ce'],[1,'#9bacae']])metal.addColorStop(t,c)
  g.fillStyle=metal;g.fillRect(0,256,w,256)
  for(let i=0;i<2400;i++){
   g.fillStyle=i%2?'#ffffff26':'#30414e16'
   g.fillRect(w*R(),256+R()*256,7+R()*180,R())
  }
  for(const [x,y] of [[150,328],[215,338],[856,431]]){
   g.strokeStyle='#8c6f4a44';g.lineWidth=1.6
   g.beginPath();g.ellipse(x,y,16,12,0,.4,5.6);g.stroke()
  }
  const red=g.createLinearGradient(0,0,0,256)
  for(const [t,c] of [[0,'#641a17'],[.17,'#b82c21'],[.7,'#a52721'],[1,'#821a18']])red.addColorStop(t,c)
  g.fillStyle=red;g.fillRect(0,0,w,256)
  g.strokeStyle='#efbd68';g.lineWidth=4;g.strokeRect(17,17,w-34,222)
  g.textAlign='center'
  g.font='bold 124px Georgia, serif'
  g.fillStyle='#611b18';g.fillText('CERVEZA',512,151,648)
  g.fillStyle='#fff4db';g.fillText('CERVEZA',512,145,648)
  g.fillStyle='#ffd992';g.font='bold 37px Arial, sans-serif'
  g.fillText('D E   B A R R I L',512,204)
  for(const s of [-1,1]){
   g.fillRect(512+167*s,189,s*152,3)
   // Espigas doradas a los lados del rótulo.
   g.save();g.translate(512+357*s,206);g.scale(s,1);g.rotate(.39)
   g.fillRect(-2,-146,4,146)
   for(let j=0;j<5;j++)for(const d of [-1,1]){
    g.beginPath();g.ellipse(d*14,-51-21*j,8,19,-d*.76,0,Math.PI*2);g.fill()
   }
   g.beginPath();g.ellipse(0,-153,8,18,0,0,Math.PI*2);g.fill()
   g.restore()
  }
 })
}

export function barraMayor(){
 acabados()
 // X crece hacia la derecha mirando al garaje. D mide la distancia al
 // portón, de manera que ambas aristas largas quedan paralelas a él.
 const [x,,z]=point(0,0,.585)
 const steel=0x9ca9ad,bright=0xe0e6e3,iron=0x596568,black=0x242627
 const rod=(a,b,r,c,w=r)=>tube(point(...a),point(...b),r,w,c,8)
 function slab(l,r,h,H,b,f,c){
  boxPanels(point,[l,r,h,H,b,f],face,c)
 }
 chunk(x,z,4)
 const [l,r,low,,back,front]=counterTop
 slab(l,r,low,-.001,back,front-.003,steel)
 face([point(-1.32,0,1.04),point(1.32,0,1.04),point(1.32,0,.13),point(-1.32,0,.13)],
  0xffffff,'barraMayor',[0,.003,1,.003,1,.497,0,.497])
 slab(...counterBody,0x97251d)
 face([point(-1.25,-.73,.982),point(1.25,-.73,.982),point(1.25,-.051,.982),point(-1.25,-.051,.982)],
  0xffffff,'barraMayor',[0,.503,1,.503,1,.997,0,.997])
 slab(-1.275,1.275,-.768,-.728,.165,.992,iron)
 for(const s of [-1,1])for(const d of [.205,.939]){
  // Patas telescópicas que compensan el desnivel de la calle Mayor.
  const a=s*1.231,y=road(16-a,laneEdge(16-a,1)-d)-top
  slab(a-.045,a+.045,-.786,-.045,d-.054,d+.054,steel)
  rod([a,y,d],[a,-.77,d],.027,iron)
  rod([a,y-.025,d],[a,y+.035,d],.061,black)
 }
 lod(0)
 // Tirador doble en un extremo. El centro queda libre para trepar.
 const a=-1.071
 rod([a,0,.392],[a,.046,.392],.092,iron,.074)
 rod([a,.046,.392],[a,.396,.392],.058,steel)
 rod([a-.193,.376,.392],[a+.193,.376,.392],.065,bright)
 for(const s of [-1,1]){
  const u=a+s*.112
  rod([u,.376,.424],[u,.376,.574],.029,iron)
  rod([u,.376,.574],[u,.29,.585],.023,bright,.014)
  rod([u,.376,.554],[u,.437,.561],.014,bright)
  rod([u,.437,.561],[u,.541,.579],.018,s>0?black:0xad2921,.033)
 }
 lod(1)
 slab(-1.309,1.309,-.014,-.006,1.037,1.04,bright)
 // Rejilla escurridora desmontable y asas de transporte laterales.
 slab(a-.202,a+.202,.001,.012,.481,.737,iron)
 for(let i=0;i<12;i++){
  const u=a-.187+i*.033
  slab(u,u+.012,.012,.017,.488,.729,bright)
 }
 for(const s of [-1,1]){
  const u=s*1.27
  for(const d of [.46,.7])rod([u,-.28,d],[u+s*.033,-.28,d],.021,iron)
  rod([u+s*.033,-.28,.46],[u+s*.033,-.28,.7],.015,bright)
 }
 lod(0)
}
