import {ground,prng} from './world.js'
import {face,lod,tint} from './geometry.js'
import {wallSkin,tileLip,reveal} from './exteriors.js'
import {mampuesto} from './zapaterosTapias.js'

const cal=0xfcfaf4,hierro=0x302e2c
function rasante({pt},u,d=.12){
 const [x,y,z]=pt(u,0,d)
 return ground(x,z)-y
}

// Los dos portones de chapa se ven desde sentidos opuestos de Zapateros.
// Cada umbral se ajusta al encuentro del paño retranqueado con la calzada.
function portada(f,L,H,color,placa){
 const {box,rod,plane,pt}=f
 const w=2*L-.52,y=Math.max(rasante(f,-w/2),rasante(f,w/2))+.033,h=H-.396-y
 reveal(f,0,y,w,h,.143,.1,cal)
 const edge=w/2-.01,span=w/.974
 face([pt(-edge,y,.055),pt(edge,y,.055),pt(edge,y+h,.055),pt(-edge,y+h,.055)],
  color,'sheetMetal',[0,0,span,0,span,1,0,1])
 const borde=tint(color,.6)
 box(0,y+h/2,.081,.037,h,.043,borde)
 for(const s of [-1,1]){
  box(s*(w+.088)/2,y+h/2,.055,.092,h,.111,cal)
  box(s*(w-.036)/2,y+h/2,.077,.034,h,.039,borde)
  box(s*w/4,y+.059,.087,w*.49,.105,.041,borde)
 }
 box(0,y+h+.09,.077,w+.27,.18,.17,cal,true)
 const toe=u=>pt(u,rasante(f,u,.51)+.018,.51)
 const head=u=>pt(u,y,.157)
 face([head(-L),head(L),toe(L),toe(-L)],0xb6ab99,'old',[0,0,1.3,0,1.3,.19,0,.19])
 for(const u of [-L,L])face([head(u),toe(u),pt(u,y-.27,.157)],0x918679)
 box(0,y-.089,.113,w+.2,.187,.116,0xbfb8aa)
 lod(1)
 for(const s of [-1,1]){
  for(const v of [.25,h-.334])rod(s*(w/2-.022),y+v,.111,s*(w/2-.022),y+v+.14,.111,.023,hierro,6)
 }
 box(.063,y+.964,.09,.075,.153,.038,borde)
 box(.109,y+1.007,.122,.14,.026,.067,0x939181)
 if(placa){
  box(.31,y+1.78,.086,.328,.333,.032,0x939e96)
  plane(.31,y+1.78,.105,.284,.269,0xe5e4d7)
  for(let i=0;i<4;i++)plane(.31,y+1.849-i*.042,.109,.203,.015,0xadb2a9)
 }
 lod(0)
}

function reja(f,x,y,w,h,remate=false){
 const {rod,box,plane}=f
 reveal(f,x,y,w,h,.09,.06,cal)
 plane(x,y+h/2,.049,w-.025,h-.023,0x5c5547,'shutter',1.72)
 box(x,y-.029,.066,w+.117,.056,.169,0xe2dfd3)
 const n=Math.ceil(w/.105)
 for(let i=0;i<=n;i++){
  const u=x+w*(i/n-.5)
  box(u,y+h/2,.104,.018,h,.025,hierro)
 }
 for(const t of [0,.163,h-.149,h])box(x,y+t,.118,w+.048,.022,.021,hierro)
 if(!remate)return
 lod(1)
 const top=y+h
 for(const s of [-1,1]){
  rod(x+s*w/2,top,.103,x,top+.139,.103,.015,hierro,5)
  rod(x+s*w/2,top,.103,x+s*w/2,top+.082,.103,.023,hierro,5,.002)
  for(let i=0;i<9;i++){
   const arc=k=>{
    const a=k*.615,r=.068-k*.005
    return [x+s*(.113-r*Math.sin(a)),top+.057+r*Math.cos(a),.109]
   }
   rod(...arc(i),...arc(i+1),.01,hierro,4)
  }
 }
 lod(0)
}

function chimenea({box},H){
 const ladrillo=0xb36a45
 box(.54,H+.85,-1.47,.67,1.97,.59,0xeee7d7)
 box(.54,H+1.84,-1.47,.76,.093,.691,ladrillo)
 for(const u of [.31,.77])for(const d of [-1.69,-1.25])box(u,H+2.01,d,.131,.286,.131,0x995031)
 box(.54,H+2.18,-1.47,.888,.081,.827,ladrillo)
}

function corral(f,L,H,a,b,j,R){
 lod(5)
 if(j===4)mampuesto(f,-L,L,H,H,.145,R)
 else wallSkin(f,a,b,H,L,0xf1ece2,'old',true)
 lod(0)
 if(j!==4)f.box(0,H-.087,.039,2*L+.109,.159,.229,0xddd4c6)
}

// El frente de Correos permanece independiente, en calleCorreos.js.
export function zapaterosPortadas(i,j,f,L,H,a,b,tile){
 if(!(i===171&&j>=1&&j<=4||i===170&&j>=6&&j<=10||i===172&&j>=3&&j<=5))return false
 const R=prng(i*194+j)
 if(i===172){
  corral(f,L,H,a,b,j,R)
  return true
 }
 const verde=i===171&&j===4,garaje=i===170&&j===8
 lod(5)
 wallSkin(f,a,b,H,L,i===171?cal:0xf7f6f1,'calFina',true)
 lod(0)
 f.box(0,H-.086,.034,2*L+.062,.134,.161,0xe7e2d9,true)
 if(i===171||garaje){
  lod(1)
  tileLip(f,2*L,H,verde?0xc57147:garaje?0x9d715a:tile,false,R)
  lod(0)
 }else f.box(0,H-.022,.061,2*L+.075,.062,.28,0xd3cdbc)
 if(verde||garaje){
  portada(f,L,H,verde?0x468672:0x516a4e,verde)
  if(verde)chimenea(f,H)
 }else if(i===171&&j===3)reja(f,.409,rasante(f,.409)+.743,.638,1.54,true)
 else if(i===170&&j===9)reja(f,-1.36,rasante(f,-1.36)+.814,.706,1.22)
 else if(i===170&&j===10)portada(f,L,H,0xe1e0d9,false)
 return true
}
