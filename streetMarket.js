import {addTex,blob,chunk,face,frame,lod,tint} from './geometry.js'
import {meshHeight} from './world.js'
import {marketStalls,counters,counter,awning,uprights} from './shared/streetMarket.js'

const colors={fruit:0xc93330,furniture:0x245791,flowers:0x12876d}
const cream=0xffefcf,oak=0x9a5429,pine=0xd69957,walnut=0x5e341f,iron=0x424746
const sides=[-1,1]

// Los tres rótulos van en la misma textura y el resto en el lote del barrio.
function signs(){
 addTex('streetMarket',512,384,(g,w)=>{
  for(const [i,title] of ['FRUTA','MUEBLES','FLORES'].entries()){
   g.save()
   g.translate(0,i*128)
   g.fillStyle=['#892328','#12385c','#115746'][i]
   g.fillRect(0,0,w,128)
   g.strokeStyle='#efc579'
   g.lineWidth=4
   g.strokeRect(7,7,w-14,114)
   g.fillStyle='#fff5d5'
   g.font='900 83px Georgia, serif'
   g.textAlign='center'
   g.textBaseline='middle'
   g.fillText(title,w/2,69,w-103)
   for(const x of [36,w-36]){
    g.save()
    g.translate(x,64)
    g.rotate(Math.PI/4)
    g.fillStyle='#efc579'
    g.fillRect(-10,-10,20,20)
    g.restore()
   }
   g.restore()
  }
 })
}

function shelter(p,i,f,base){
 const {box,rod,pt}=f,color=colors[p.kind],w=p.width/2
 const {back,front,edge,rise}=awning,ridge=(back+front)/2
 for(const s of sides){
  const u=s*(w-.07)
  for(const z of uprights){
   const [x,,a]=pt(u,0,z),lo=meshHeight(x,a)-base-.025
   box(u,(lo+edge)/2,z,.06,edge-lo,.06,iron)
   box(u,lo+.064,z,.111,.138,.111,walnut)
   box(u,edge-.09,z,.079,.12,.079,pine)
   rod(u,edge-.32,z,u,edge,z+.29*(z<0?1:-1),.019,iron,5)
  }
  box(u,edge-.035,ridge,.071,.064,front-back,iron)
  rod(u,edge-.04,ridge,u,edge+rise,ridge,.022,iron,6)
  face([pt(s*w,edge,back),pt(s*w,edge+rise,ridge),pt(s*w,edge,front)],color)
 }
 // Lona a dos aguas con bandas continuas y un volante festoneado.
 const n=11
 for(let j=0;j<n;j++){
  const l=-w+2*w*j/n,r=-w+2*w*(j+1)/n,c=j%2?cream:color
  for(const z of [back,front]){
   face([pt(l,edge,z),pt(r,edge,z),pt(r,edge+rise,ridge),pt(l,edge+rise,ridge)],c)
   const ends=[pt(l,edge-.112,z),pt(r,edge-.112,z)]
   face([pt(l,edge,z),pt(r,edge,z),ends[1],ends[0]],c)
   face([ends[0],ends[1],pt(r-.065,edge-.164,z),pt(l+.065,edge-.164,z)],c)
  }
 }
 const sw=Math.min(1.58,w*1.14),y=edge+.038,z=front+.029
 box(0,y,z,sw+.066,.414,.055,walnut)
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
 face(corners.map(([a,b])=>pt(a*sw/2,y+b*.189,z+.03)),0xffffff,'streetMarket',
  corners.flatMap(([a,b])=>[(a+1)/2,1-(i+.5-.49*b)/3]))
}

function desk(p,{box,pt},base,color){
 const {width:w,depth:d,height:h}=p
 for(const s of sides){
  for(const a of sides){
   const u=s*(w/2-.095),v=a*(d/2-.09)
   const [x,,z]=pt(u,0,v),lo=meshHeight(x,z)-base-.028
   box(u,(lo+h)/2,v,.084,h-lo,.084,walnut)
  }
  box(s*(w/2-.095),.29,0,.065,.09,d-.1,oak)
  box(s*(w/2-.043),.505,0,.025,.621,d-.024,tint(color,.73))
 }
 box(0,h-.05,0,w,.09,d,oak)
 box(0,h-.012,0,w+.022,.024,d+.018,pine)
 // Pliegues suaves en el mantel, vivo claro y travesaño trasero.
 box(0,.61,-d/2+.065,w-.1,.18,.049,walnut)
 for(let j=0;j<20;j++){
  const u=w*((j+.5)/20-.5),z=d/2+.018*(j%2)
  box(u,.477,z,w/20+.002,.665,.026,tint(color,j%2?.83:1))
  for(const h of [.185,.246])box(u,h,z+.014,w/20,.021,.005,cream)
 }
}

function fruit({box,pt}){
 // Cajas de naranjas, manzanas y tomates, con una segunda fila a tresbolillo.
 for(const [i,color] of [0xf48e0e,0x98bd31,0xcd2c20].entries()){
  const u=(i-1)*.745
  box(u,.876,0,.696,.066,.671,walnut)
  for(const s of sides){
   box(u+s*.335,.959,0,.034,.17,.68,pine)
   for(const y of [.924,.997])box(u,y,s*.32,.7,.06,.029,pine)
  }
  for(let k=0;k<2;k++)for(let a=0;a<4-k;a++)for(let b=0;b<4-k;b++){
   const x=u+(a-1.5+k*.5)*.151,z=(b-1.5+k*.5)*.147,y=.993+k*.111
   blob(...pt(x,y,z),.084,.081,.082,tint(color,.84+.08*((a+b+i)%5)),1)
   if(k&&(a+b)%2===0)face([pt(x,y+.068,z),pt(x+.059,y+.134,z-.019),pt(x+.072,y+.096,z+.02)],0x32732c)
  }
 }
}

function flowers({rod,pt}){
 for(let i=0;i<8;i++){
  const x=(i%4-1.5)*.59+(i<4?.092:-.092),z=i<4?-.163:.17
  rod(x,.84,z,x,1.05,z,.094,i%2?0xa64a2b:0xc27848,9,.143)
  rod(x,1.01,z,x,1.066,z,.154,0xea975b,9)
  rod(x,1.064,z,x,1.071,z,.136,0x453526,8)
  const color=[0xe93f68,0xffd035,0xfef1e3,0x9664d2][(i+(i>>2))%4]
  for(let j=0;j<6;j++){
   const a=j*2.4+i,u=x+.152*Math.cos(a),v=z+.135*Math.sin(a)
   const h=1.19+.078*(j%3)+(i<4?.128:0)
   rod(x,1.065,z,u,h,v,.009,0x416235,4)
   face([pt(x,1.06,z),pt(u-.08,h-.154,v),pt(u*1.6-x*.6,h-.117,v),pt(u+.07,h-.23,v+.08)],j%2?0x519043:0x356531)
   for(let k=0;k<5;k++)blob(...pt(u+.045*Math.cos(k*1.26),h+.045*Math.sin(k*1.26),v),.034,.034,.027,color)
   blob(...pt(u,h,v+.021),.032,.032,.031,0xee991e)
  }
 }
}

function samples({box,rod,pt}){
 // Maderas de muestra, cinta métrica, maza y una casita de sobremesa.
 for(let i=0;i<5;i++){
  const z=(i-2)*.128
  box(-.986,.885,z,.57,.086,.122,[pine,oak,walnut,0xedc47d,0xc17b4b][i])
  box(-.986,.877,z,.56,.014,.123,0x311a0f)
 }
 box(-.58,.933,.12,.062,.015,.41,0xecc152)
 for(let j=0;j<20;j++)box(-.564,.942,-.063+j*.02,j%5?.016:.031,.004,.004,iron)
 box(-.59,.929,-.11,.146,.159,.119,iron)
 box(-.59,.929,-.047,.113,.113,.016,0xecc152)
 rod(.29,.874,.028,.689,.874,.189,.029,pine)
 box(.665,.909,.18,.112,.136,.248,walnut)
 box(1.038,1.03,-.037,.513,.38,.42,pine)
 for(let j=0;j<6;j++)box(1.038,.881+j*.061,.179,.533,.055,.028,j%2?oak:pine)
 box(1.038,.968,.209,.132,.239,.045,walnut)
 for(const s of sides){
  box(1.038+.168*s,1.025,.206,.091,.1,.036,0x355774)
  const end=1.038+.319*s,z=-.037+.213*s
  face([pt(.782,1.211,z),pt(1.294,1.211,z),pt(1.038,1.409,z)],pine)
  for(const h of [1.385,1.422]){
   face([pt(1.038,h,-.301),pt(1.038,h,.24),pt(end,h-.212,.24),pt(end,h-.212,-.301)],walnut)
  }
  for(const v of [-.301,.24])rod(1.038,1.403,v,end,1.191,v,.025,oak,5)
  rod(end,1.191,-.301,end,1.191,.24,.025,oak,5)
 }
 box(1.18,1.38,-.144,.082,.177,.081,oak)
 box(1.18,1.461,-.144,.098,.033,.098,walnut)
}

export function streetMarket(){
 signs()
 for(const [i,p] of marketStalls.entries()){
  chunk(p.x,p.z)
  const q=counters[i],c=Math.cos(p.yaw),s=-Math.sin(p.yaw)
  const y=meshHeight(q.x,q.z),f=frame(q.x,y,q.z,c,s)
  shelter(p,i,frame(p.x,y,p.z,c,s),y)
  desk(q,f,y,colors[p.kind])
  lod(1)
  const products={fruit,furniture:samples,flowers}
  products[p.kind](f)
 }
 lod(0)
}
