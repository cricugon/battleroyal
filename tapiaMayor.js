import {ground,prng,rand} from './world.js'
import {face,lod,tint} from './geometry.js'
import {baseboard,skipFinish,tileLip,wallSkin} from './exteriors.js'
import {aperture,drain,grille,light} from './correos.js'
import {enamel} from './streetSigns.js'

// La calle sube hacia Zapateros por la izquierda del patio. Las albardillas
// y el ala retranqueada comparten las cotas de shared/houseShell.js.
const cal=0xefdcc3,rosa=0xf0af9a,canto=0xe6ccac,hierro=0x3d3632
function piso(f,u){
 const [x,y,z]=f.pt(u,0,.12)
 return ground(x,z)-y
}
function tapia(j,f,L,H,a,b){
 const {box,plane,rod,pt}=f
 const lateral=j===12
 baseboard(f,L,a,b,lateral?.59:.46,0xbdaa95,'plaster')
 box(0,H-.044,0,2*L+.09,.096,.264,0xdac6aa)
 box(0,H-.132,.015,2*L,.057,.127,0xe8d8c2)
 if(lateral){
  // Paños entre machones y puerta clara del patio sobre la acera estrecha.
  for(let k=0;k<5;k++){
   const x=-L+.123+2*L*k/5,y=piso(f,x)
   box(x,(H+y)/2-.054,.052,.23,H-y-.067,.123,cal)
   box(x,H-.151,.074,.29,.118,.161,0xe4cfb2)
  }
  const u=-L+3*L/5+.1,y=piso(f,u)+.077
  plane(u,y+1.052,.048,1.027,2.104,0x755942)
  plane(u,y+1.04,.061,.942,2.044,0xf5ebd7,'sheetMetal',1.8)
  box(u+.31,y+1.04,.114,.157,.046,.078,hierro)
  return
 }
 if(j!==10)return
 enamel('placetaMayor','Calle Mayor')
 plane(-L+.53,H-.366,.035,.68,.239,0xffffff,'placetaMayor')
 // Mancha de revoco antiguo bajo la placa y dos apoyos de alumbrado.
 plane(-L+.452,H-1.071,.031,.58,.856,0xc0a480,'old',1.145)
 for(const x of [-L+.085,L-1.76]){
  const y=piso(f,x)
  rod(x,y-.13,.094,x,H+2.55,.09,.078,0x978a76,7,.058)
  light(f,x,H+1.42)
 }
 lod(1)
 for(const h of [1.46,1.57]){
  for(let k=0;k<8;k++){
   const x=t=>-L+.085+(2*L-1.845)*t/8,y=t=>H+h-.29*Math.sin(t*Math.PI/8)
   rod(x(k),y(k),.11,x(k+1),y(k+1),.11,.014,hierro,4)
  }
 }
 // Acometidas desde el edificio alto a la esquina de los cubos.
 for(const h of [0,.119]){
  const [x,y,z]=pt(-L+.085,H+1.53+h,.082)
  const p=t=>[x+(14.2-x)*t,y-.52*t-.84*Math.sin(t*Math.PI),z+(-914.38-z)*t]
  for(let k=0;k<9;k++){
   const a=p(k/9),b=p((k+1)/9)
   face([a,b,[b[0],b[1]+.026,b[2]],[a[0],a[1]+.026,a[2]]],hierro)
  }
 }
 lod(0)
}

function casa(j,f,L,H,a,b){
 const {box,plane}=f
 baseboard(f,L,a,b,.795,0xd3b69a,'stone')
 if(j===8){
  enamel('placetaZapateros','Calle Zapateros')
  plane(0,2.492,.067,.83,.284,0xffffff,'placetaZapateros')
  return
 }
 const mayor=j===9,esquina=mayor?-L:L
 if(mayor||j===7){
  for(let k=0;k<13;k++){
   const w=k%2?.28:.439
   box(esquina+(mayor?1:-1)*w/2,H-.31-k*.402,.033,w,.399,.082,canto,true)
  }
 }
 const n=mayor?4:j===7?7:2
 for(let k=0;k<n;k++){
  const u=-L+2*L*(k+.5)/n,y=piso(f,u)+.09
  const door=mayor?k===2:j===7?k%3===1:j===0&&k===1
  if(j===13){
   if(!k)aperture(f,u,H-2.06,1.15,1.16,{shutter:0x443931})
   continue
  }
  aperture(f,u,y+(door?0:.815),door?1.13:1.04,door?2.23:1.38,{door,barred:!door,shutter:0x573f34})
  aperture(f,u,H-2.133,1.04,1.386,{shutter:k%3?0x684936:0xa8785a})
  grille(f,u,H-2.105,1.074,.503,.21)
 }
 if(mayor||j===7)drain(f,mayor?L-.23:-L+.24,H)
}

// Mantener los dos generadores de la calle al sustituir las caras de la manzana.
const draws={0:[58,78],7:[83,108],8:[15,9],9:[81,102],10:[39,43]}
export function patioRosa(j,f,L,H,a,b,part,tile){
 const n=draws[j]
 if(!n&&!part)return false
 if(n){
  for(let k=0;k<n[0];k++)rand()
  skipFinish(n[1])
 }
 const low=part==='tapia'
 lod(5)
 wallSkin(f,a,b,H,L,low?cal:rosa,'plaster',true)
 lod(0)
 if(low)tapia(j,f,L,H,a,b)
 else{
  f.box(0,H-.102,.072,2*L,.169,.242,tint(rosa,.76),true)
  lod(1);tileLip(f,2*L,H,tile,false,prng(870+j));lod(0)
  casa(j,f,L,H,a,b)
 }
 return true
}
