import {frame,face,blob,tint} from './geometry.js'
import {churchGarden} from './churchGround.js'
import {lamps,sconces} from './churchFinishes.js'

const {dx,dz}=churchGarden
const iron=0x282222,brass=0xc09047,oak=0x69402a,dark=0x3e2318,light=0x905638,red=0x74162b
const cream=0xf2e5ce,stone=0xd7b995,axis=-4.268
const tau=2*Math.PI

function bulb(f,x,y,z,size=1){
 const {pt}=f
 const ring=i=>pt(x+.044*size*Math.cos(tau*i/6),y,z+.044*size*Math.sin(tau*i/6))
 for(let i=0;i<6;i++)for(const s of [-1,1])
  face([ring(i),pt(x,y+s*.081*size,z),ring(i+1)],0xfffbe0,'churchLight')
 const r=size*.238
 for(const [a,b] of [[r,0],[0,r]]){
  face([pt(x-a,y-r,z-b),pt(x+a,y-r,z+b),pt(x+a,y+r,z+b),pt(x-a,y+r,z-b)],
   0xffffff,'churchGlow',[0,0,1,0,1,1,0,1])
 }
}

// Arañas de hierro con seis cadenas y brazos curvados. Los perfiles de
// las cintas se extruyen en segmentos para no duplicar tapas en cada giro.
function pendant(f,x,y){
 const {pt,rod}=f
 const z=axis
 rod(x,y+.83,z,x,7.14,z,.012,iron,5)
 rod(x,y+.77,z,x,y+.858,z,.078,brass,8,.029)
 rod(x,y-.428,z,x,y+.833,z,.023,iron,6)
 rod(x,y-.444,z,x,y-.332,z,.069,iron,8,.098)
 for(let i=0;i<30;i++){
  const p=(j,h)=>pt(x+.48*Math.cos(tau*j/30),y+h,z+.48*Math.sin(tau*j/30))
  face([p(i,-.049),p(i,.049),p(i+1,.049),p(i+1,-.049)],iron)
  face([p(i,-.04),p(i,-.032),p(i+1,-.032),p(i+1,-.04)],brass)
 }
 for(let i=0;i<6;i++){
  const a=i*tau/6,c=Math.cos(a),s=Math.sin(a)
  const pos=(r,h)=>[x+c*r,y+h,z+s*r]
  rod(...pos(.018,.824),...pos(.472,.012),.009,0x806953,4)
  const arm=[[.02,-.35],[.25,-.28],[.424,-.16],[.492,-.008],[.536,.062],[.627,.084],[.683,.045],[.69,.004],[.66,.018]]
  const side=(j,d)=>pt(x+c*arm[j][0]-s*d,y+arm[j][1],z+s*arm[j][0]+c*d)
  for(let j=1;j<arm.length;j++){
   face([side(j-1,-.027),side(j,-.027),side(j,.027),side(j-1,.027)],iron)
   const low=k=>f.pt(...pos(arm[k][0],arm[k][1]-.024))
   face([side(j-1,0),side(j,0),low(j),low(j-1)],iron)
  }
  rod(...pos(.628,.081),...pos(.628,.134),.031,iron,7,.069)
  rod(...pos(.628,.134),...pos(.628,.19),.021,brass,6)
  bulb(f,...pos(.628,.234))
 }
}

function statue(p,x,cloth){
 const {box,rod,pt}=p
 const y=1.386
 // Hornacina con dovelas, peana y talla policromada.
 const rim=(i,r,z=.031)=>pt(x+r*Math.cos(i*Math.PI/14),y+1.156+r*Math.sin(i*Math.PI/14),z)
 for(let i=0;i<14;i++){
  face([rim(i,.398),rim(i+1,.398),pt(x,y+1.15,.016)],0xaf9270)
  face([rim(i,.396),rim(i+1,.396),rim(i+1,.486),rim(i,.486)],i%2?stone:cream)
 }
 p.plane(x,y+.578,.014,.795,1.158,0xb29978)
 for(const s of [-1,1]){
  box(x+s*.443,y+.58,.038,.09,1.16,.068,cream)
  box(x+s*.442,y+1.137,.058,.127,.067,.117,stone)
 }
 box(x,y-.048,.12,1.036,.098,.29,stone)
 box(x,y-.132,.115,.842,.072,.277,cream)
 rod(x,y-.47,.086,x,y-.161,.086,.036,oak,7,.168)
 rod(x,y,.129,x,y+.093,.129,.226,dark,10,.187)
 rod(x,y+.088,.142,x,y+.87,.134,.185,cloth,11,.107)
 for(let k=-2;k<=2;k++)
  rod(x+k*.068,y+.1,.217,x+k*.029,y+.826,.209,.041,tint(cloth,k%2?.83:1.28),6,.017)
 rod(x,y+.359,.24,x,y+.792,.235,.087,cream,6,.067)
 rod(x,y+1.07,.041,x,y+1.07,.079,.168,brass,16)
 blob(...pt(x,y+1.004,.158),.109,.147,.097,0x472924,1)
 blob(...pt(x,y+.99,.209),.082,.109,.081,0xebbf8d,1)
 rod(x,y+.81,.153,x,y+.924,.147,.144,cloth,9,.086)
 for(const s of [-1,1]){
  rod(x+s*.109,y+.822,.165,x+s*.16,y+.614,.19,.072,cloth,7,.054)
  rod(x+s*.16,y+.614,.19,x+s*.033,y+.731,.281,.05,cloth,6,.032)
  blob(...pt(x+s*.023,y+.749,.285),.029,.064,.03,0xebbf8d)
  blob(...pt(x+s*.029,y+1.005,.279),.009,.006,.007,dark)
 }
}

function sideWall(p,sign){
 for(const u of sconces){
  const x=sign*(u+.16),y=2.305
  p.box(x,y-.17,.048,.095,.413,.067,iron)
  p.rod(x,y-.273,.047,x,y-.089,.287,.021,iron,6)
  p.rod(x,y-.085,.037,x,y-.085,.272,.024,iron,6)
  p.rod(x,y-.105,.269,x,y-.042,.269,.028,brass,7,.075)
  p.rod(x,y-.042,.269,x,y+.05,.269,.028,iron)
  bulb(p,x,y+.11,.269,1.23)
  if(u>6)p.box(x-sign*.55,y-.256,.064,.128,.556,.112,0xe5d6c6)
 }
 for(const u of [1.32,4.59,6.35,8.85,10.96,12.41,14.95,16.17,18.42,20.22,22.58]){
  if(u<6.45&&sign<0)continue
  const x=u*sign,h=u<4?2.36:3.039
  p.plane(x,h,.021,.39,.45,0xffffff,'churchRelief')
  p.box(x,h+.247,.025,.023,.118,.023,brass)
  p.box(x,h+.268,.025,.086,.019,.023,brass)
 }
 statue(p,sign*19.4,sign>0?red:0x33557c)
 statue(p,sign*9.88,sign<0?0x51736d:0x86453a)
 statue(p,sign*13.72,sign>0?0x644533:0x3d6478)
 for(const u of [2.77,11.44,21.43]){
  const h=u>20?.89:.48
  p.box(sign*u,h,.055,.965,.541,.102,0xbdb7a5)
  for(let i=-6;i<=6;i++)p.box(sign*u+i*.072,h,.111,.063,.527,.023,cream)
 }
}

// Hoja de cuarterones abierta contra la pared, con clavazón y tirador.
function leaf(p,x,b,d,w,h,side){
 p.box(x,b+h/2,d,w,h,.066,dark)
 for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
  const a=x+j*w/3,y=b+h*(.125+i*.25)
  p.box(a,y,d+.036,w*.291,h*.212,.028,light)
  p.box(a,y,d+.054,w*.25,h*.182,.016,oak)
 }
 for(const i of [1,3]){
  p.box(x,b+i*h/4,d+.064,w-.033,.041,.018,iron)
  for(let j=-2;j<=2;j++)p.box(x+w*j*.182,b+i*h/4,d+.083,.023,.022,.021,brass)
 }
 const a=x+side*(w*.5-.124)
 p.box(a,b+h*.427,d+.08,.087,.132,.029,iron)
 p.rod(a,b+h*.427,d+.084,a,b+h*.427,d+.172,.045,brass,8,.026)
}

function entrance(f,w){
 for(const s of [-1,1]){
  const x=5.44+s*1.304
  f.box(x,1.472,-.746,.125,2.944,1.178,oak)
  f.box(x,2.962,-.739,.19,.076,1.236,light)
  for(const z of [-1.288,-.185])f.box(x,1.473,z,.164,2.943,.095,dark)
  for(let i=0;i<4;i++)f.box(x, .387+i*.712,-.736,.138,.604,.887,light)
  const side=frame(...f.pt(x-s*.134,0,0),-s*dz,s*dx)
  leaf(side,-s*.699,.014,0,1.038,2.279,-s)
  // El cristal alto y los avisos de la mampara se ven desde la nave.
  const panel=frame(...f.pt(x+s*.075,0,0),s*dz,-s*dx)
  panel.box(s*.732,1.973,.006,1.01,.818,.029,0x51453b)
  for(const a of [-1,1]){
   panel.box(s*.732+a*.237,1.98,.025,.413,.729,.016,0x817767)
   panel.box(s*.732+a*.201,1.306,.028,.328,.429,.016,a===1?cream:0x3f3934)
  }
  panel.plane(s*.732-.201,1.31,.04,.32,.341,0xffffff,'churchRelief')
  for(let i=0;i<8;i++)panel.box(s*.732+.201,1.421-i*.032,.038,i===0?.194:.251,i===0?.018:.007,.01,dark)
  for(const y of [.205,1.319,2.315])f.box(x,y,-1.34,.173,.077,.074,light)
 }
 f.box(5.44,2.969,-1.294,2.814,.09,.121,dark)
 f.box(5.44,2.892,-1.291,2.747,.067,.096,light)
 for(let i=0;i<16;i++){
  const top=(j,h=0)=>[5.44+(j-8)*.156,2.323+.442*(1-((j-8)/8)**2)+h,-1.326]
  const a=top(i),b=top(i+1)
  face([f.pt(...a),f.pt(...b),f.pt(b[0],2.855,b[2]),f.pt(a[0],2.855,a[2])],oak)
  f.rod(...a,...b,.031,light,5)
 }
 leaf(w,1.738,.021,.223,1.205,2.21,-1)
 leaf(w,5.789,3.136,.222,1.208,2.201,-1)
 leaf(w,1.738,3.136,.223,1.205,2.201,1)
 const store=frame(...f.pt(0,0,-8.751),-dx,-dz)
 leaf(store,-18.49,.018,0,1.111,2.194,1)
 const end=frame(...f.pt(23.344,0,0),-dz,dx)
 leaf(end,-10.875,.018,0,1.033,2.04,1)
}

function underChoir(f,w){
 // Confesionario con cortinilla y celosía, andas de Semana Santa y arcón.
 const x=3.59
 f.box(x,1.046,-7.944,1.06,2.083,.836,dark)
 f.box(x,2.097,-7.904,1.121,.122,.941,oak)
 f.box(x,2.169,-7.904,1.069,.042,.874,light)
 f.box(x,2.225,-7.907,.04,.16,.042,brass)
 f.box(x,2.242,-7.907,.106,.023,.042,brass)
 for(let i=-6;i<=6;i++){
  f.box(x+i*.067,1.211,-7.527+(i%2?0:.027),.072,1.59,.046,i%2?0x54101e:red)
  f.box(x+i*.067, .453,-7.478,.073,.024,.021,brass)
 }
 for(const s of [-1,1]){
  f.box(x+s*.457,1.066,-7.481,.091,2.119,.09,light)
  f.box(x+s*.535,1.31,-7.942,.02,.641,.414,iron)
  for(let i=-2;i<=2;i++){
   f.box(x+s*.551,1.31,-7.942+i*.073,.027,.692,.021,oak)
   f.box(x+s*.55,1.31+i*.113,-7.942,.026,.034,.42,oak)
  }
 }
 const c=1.613
 f.box(c,.481,-.986,1.635,.961,1.15,red)
 for(let i=-11;i<=11;i++)f.box(c+i*.07,.491,-1.565,.041,.92,.032,i%2?red:0x5c1022)
 for(const [y,h,col] of [[.913,.049,brass],[1.025,.178,dark],[1.139,.048,brass],[1.174,.024,oak]])
  f.box(c,y,-.985,1.692,h,1.217,col)
 for(const s of [-1,1]){
  const v=-.991+s*.576
  f.rod(.454,1.022,v,2.752,1.022,v,.042,oak)
  for(const u of [.842,2.374]){
   f.rod(u,1.151,v,u,1.947,v,.026,oak,7,.016)
   for(const y of [1.223,1.393,1.818,1.951])blob(...f.pt(u,y,v),.037,.041,.037,brass)
  }
 }
 for(let i=-4;i<=4;i++)blob(...f.pt(c+i*.154,1.034,-1.606),.067,.046,.048,brass)
 w.box(7.138,.456,.804,1.664,.9,.846,oak)
 w.box(7.138,.804,.81,1.728,.073,.881,brass)
 w.box(7.138,1.014,.81,1.657,.222,.82,0x829491)
 w.box(7.138,1.152,.815,1.709,.06,.866,dark)
 for(const a of [-.54,0,.54]){
  w.box(7.138+a,.454,1.237,.49,.539,.033,dark)
  w.box(7.138+a,.451,1.26,.429,.435,.032,oak)
  w.rod(7.138+a,.61,1.271,7.138+a,.61,1.303,.032,brass)
 }
}

function storage(f){
 function shelf(p,x,width,n){
  for(let i=0;i<=n;i++)p.box(x-width/2+i*width/n,1.006,.278,.068,2.012,.548,dark)
  for(let i=0;i<5;i++){
   const h=.11+.468*i
   p.box(x,h,.279,width,.046,.568,oak)
   if(i===4)break
   for(let j=0;j<n;j++){
    const u=x-width/2+(j+.5)*width/n
    if((i+j)%3===0){
     for(let k=-3;k<=3;k++){
      const y=.244+(k+3)%3*.041
      p.box(u+k*.118,h+.029+y/2,.287,.102,y,.349,[red,dark,0x3f5546][(k+i+3)%3])
      p.box(u+k*.118,h+.084,.47,.088,.015,.013,brass)
     }
    }else{
     const y=i%2?.331:.274
     p.box(u,h+.025+y/2,.313,.823,y,.431,i%2?0xbf945d:0xaa824e)
     p.box(u,h+.038+y,.314,.842,.032,.448,0x9b703d)
     p.box(u,h+.19,.534,.223,.089,.009,cream)
     p.box(u,h+.107,.534,.135,.036,.012,0x654224)
    }
   }
  }
 }
 shelf(frame(...f.pt(0,0,-13.06),dx,dz),20.36,5.098,5)
 shelf(frame(...f.pt(15.09,0,0),dz,-dx),11.075,3.669,3)
 for(let i=0;i<2;i++){
  const x=19.652+i*.795
  f.box(x,.467,-10.98,.758,.915,.873,light)
  for(const y of [.093,.865])f.box(x,y,-10.984,.785,.066,.916,dark)
  for(const d of [-.239,.239]){
   f.box(x+d,.485,-10.98,.045,.969,.914,iron)
   f.box(x+d,.877,-10.511,.043,.095,.034,brass)
  }
  f.box(x,.966,-10.976,.12,.068,.36,dark)
 }
 f.rod(18,3.559,-10.682,18,3.056,-10.682,.011,iron)
 f.rod(18,2.98,-10.682,18,3.083,-10.682,.147,iron,12,.04)
 bulb(f,18,2.95,-10.682)
}

export function churchDecoration(f,west){
 entrance(f,west)
 underChoir(f,west)
 storage(f)
 sideWall(frame(...f.pt(0,0,-8.376),dx,dz),1)
 sideWall(frame(...f.pt(0,0,-.16),-dx,-dz),-1)
 for(const x of lamps)pendant(f,x,x===lamps[3]?4.78:4.245)
}
