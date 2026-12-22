import {addTex,chunk,face,frame,grain,lod,tint} from './geometry.js'
import {barrier,prng,solid} from './world.js'
import {tennis,workout} from './sportsGround.js'

const steel=0x505862,blue=0x2455a3,cap=0x202935,bolt=0xc0c6c2
const green=0x316851,white=0xf5f2e7,tau=2*Math.PI

function platform({box,pt,rod}){
 const {L,W,pit:[a,b],uprights}=workout
 addTex('workoutMat',512,256,(g,w,h)=>{
  grain(g,w,h,56,231)
  const random=prng(213)
  for(let i=0;i<3800;i++){
   g.fillStyle=i%2?'#39202638':'#fff0c936'
   g.fillRect(random()*w,random()*h,random()*1.7,.9)
  }
  // Sombra de contacto en torno a las placas de anclaje.
  g.translate(w/2,h/2)
  g.scale(w/(2*L),h/(2*W))
  for(const [u,v] of uprights){
   const shadow=g.createRadialGradient(u,v,.07,u,v,.31)
   shadow.addColorStop(0,'#1c152089')
   shadow.addColorStop(1,'#1c152000')
   g.fillStyle=shadow
   g.fillRect(u-.32,v-.32,.64,.64)
  }
 })
 lod(3)
 box(0,-.34,0,L*2,.65,W*2,0xa4907d)
 face([pt(-L,0,-W),pt(-L,0,W),pt(L,0,W),pt(L,0,-W)],0xab5956,'workoutMat',[0,1,0,0,1,0,1,1])
 // Alcorque circular dentro del caucho, con el árbol al lado de las paralelas.
 rod(a,-.008,b,a,.012,b,.326,0x522f2b,18)
 rod(a,.012,b,a,.016,b,.29,0x886545,18)
 for(const s of [-1,1])box(s*(L-.04),-.013,0,.082,.048,2*W,0xa37e68)
 box(0,-.013,-W+.04,2*L,.048,.082,0xa37e68)
 // El muro verde vuelve hasta la valla de la pista, a una cota más baja.
 lod(4)
 const end=L+.97,len=end+L
 box(.485,-.014,W,len,1.08,.22,green)
 box(.485,.548,W,len,.063,.247,0xcdc6b7)
 for(let i=0;i<=6;i++){
  const u=-L+i*len/6
  rod(u,.56,W,u,2.93,W,.034,green)
  if(i===1||i===5)rod(u,.55,W,u+Math.sign(u)*len/6,2.38,W,.022,green)
 }
 for(const y of [.65,2.89])rod(-L,y,W,end,y,W,.019,green)
 face([pt(-L,.59,W),pt(end,.59,W),pt(end,2.88,W),pt(-L,2.88,W)],0x344c3a,'cyclone',
  [0,0,len/.34,0,len/.34,2.29/.34,0,2.29/.34])
 // Testero blanco con mechinales bajo la pista de tenis.
 box(L+.47,-.235,0,.94,.46,W*2,0xd1c9b6)
 box(L+.93,-.235,0,.116,.48,W*2,white)
 for(const v of [-2.26,0,2.26])rod(L+.975,-.261,v,L+1,-.261,v,.053,0x57534c)
}

function bars({rod}){
 const {uprights,rails,ladder:[a,b,v]}=workout
 function clamp(u,v,h){
  rod(u,h-.037,v,u,h+.037,v,.07,blue,8)
  lod(1)
  rod(u-.073,h,v,u+.073,h,v,.011,bolt,5)
  lod(4)
 }
 for(const [u,v,h] of uprights){
  rod(u,-.04,v,u,h,v,.058,steel,9)
  rod(u,h-.009,v,u,h+.04,v,.062,cap,9,.044)
  lod(0)
  rod(u,.005,v,u,.057,v,.1,cap,8,.08)
  lod(4)
 }
 for(const [u,v,U,V,h] of rails){
  rod(u,h,v,U,h,V,.023,blue,7)
  clamp(u,v,h)
  clamp(U,V,h)
 }
 for(let i=0;i<8;i++){
  const h=.29+i*.287
  rod(a,h,v,b,h,v,.02,blue,6)
  clamp(a,v,h)
  clamp(b,v,h)
 }
}

function bench({pt,box,rod}){
 const [a,b,v]=workout.bench
 for(const [u,h] of [[a,.29],[b,.68]]){
  for(const side of [-.235,.235]){
   rod(u,0,v+side,u,h+.113,v+side,.044,steel)
   rod(u,h+.11,v+side,u,h+.136,v+side,.047,cap)
  }
  box(u,h-.061,v,.096,.073,.51,blue)
 }
 // Apoyo para los pies y listones inclinados de madera clara.
 rod(b,.79,v-.23,b,.79,v+.23,.032,blue)
 for(const side of [-.115,.115])rod(b,.79,v+side-.096,b,.79,v+side+.096,.05,cap)
 for(let i=-1;i<=1;i++){
  const z=v+i*.132,c=tint(0xdcb57a,1+.07*i)
  const p=(u,d,y=0)=>pt(u,.29+.39*(u-a)/(b-a)+y,z+d)
  const left=a-.07,right=b+.07
  face([p(left,-.062),p(left,.062),p(right,.062),p(right,-.062)],c,'wood',[0,0,.1,0,.1,1,0,1])
  for(const side of [-.062,.062]){
   face([p(left,side),p(right,side),p(right,side,-.04),p(left,side,-.04)],c)
  }
  for(const u of [left,right]){
   face([p(u,-.062),p(u,.062),p(u,.062,-.04),p(u,-.062,-.04)],c)
   const x=u===left?a:b
   rod(x,.29+.39*(x-a)/(b-a),z,x,.295+.39*(x-a)/(b-a),z,.011,steel,5)
  }
 }
}

// Los soportes quedan fuera de las líneas de fondo y de los accesos laterales.
function baskets(){
 const {x,z,y,dx,dz}=tennis
 chunk(x,z,4)
 for(const s of [-1,1]){
  const {box,rod}=frame(x,y+.046,z,s*dx,s*dz)
  const u=workout.basket,d=u-1.42
  box(u,1.713,0,.14,3.43,.14,green)
  box(u-.71,3.36,0,1.42,.115,.115,green)
  for(const v of [-.56,.56])rod(u,2.44,0,d,3.31,v,.036,green)
  box(d,3.48,0,.066,1.05,1.8,white)
  lod(0)
  for(const j of [-1,1]){
   box(d-.041,3.29,j*.272,.017,.444,.045,0x353538)
   box(d-.041,3.29+j*.2,0,.017,.046,.58,0x353538)
  }
  box(d-.123,3.05,0,.19,.04,.14,0xb63b23)
  for(let i=0;i<12;i++){
   const a=tau*i/12,A=a+tau/12
   const X=d-.42+.225*Math.cos(a),Z=.225*Math.sin(a)
   rod(X,3.05,Z,d-.42+.225*Math.cos(A),3.05,.225*Math.sin(A),.015,0xc84828,4)
   for(const t of [A,a-tau/12])rod(X,3.05,Z,d-.42+.138*Math.cos(t),2.68,.138*Math.sin(t),.006,white,3)
  }
  lod(4)
 }
}

export function calistenia(){
 const {x,z,y,dx,dz,posts,segments}=workout
 const f=frame(x,y+.046,z,dx,dz)
 chunk(x,z)
 platform(f)
 bars(f)
 bench(f)
 baskets()
 for(const [x,z,r] of posts)solid(x,z,r)
 for(const [x,z,X,Z,r] of segments)barrier([x,z],[X,Z],r)
}
