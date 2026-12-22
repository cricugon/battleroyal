import {houses,ground,prng,rand} from './world.js'
import {face,lod,tint,addTex,chunk} from './geometry.js'
import {baseboard,overhead,reveal,skipFinish,tileLip,wallSkin} from './exteriors.js'
import {aperture,light} from './correos.js'
import {carasTerraza,frente,lado,pilar,antepecho,dintel} from './shared/terrazaZapateros.js'

const piedra=0xeee0ca,cal=0xf9f6ec,crema=0xe8d4b9,metal=0x5c5148
const colores={revoco:crema,pilar:cal,albardilla:piedra,fondo:0xd9ac84,techo:0xcfb091,interior:0x9c7658}
// Las dos caras de la terraza se dibujan juntas y comparten el pilar.
function terraza(top){
 for(const [panel,parte] of carasTerraza(houses[153].pts,top)){
  const c=colores[parte],[[x,y,z],[X,,Z],[,h]]=panel
  const w=Math.hypot(X-x,Z-z)/3.4
  const uv=h===y?panel.flatMap(([a,,b])=>[a/3.4,b/3.4]):[0,0,w,0,w,(h-y)/3.4,0,(h-y)/3.4]
  face(panel,c,'plaster',uv)
 }
}

function alero(f,L,H,tile,R){
 f.box(0,H-.161,.048,2*L+.18,.135,.219,piedra,true)
 f.box(0,H-.081,.087,2*L+.29,.093,.316,cal,true)
 lod(1)
 tileLip(f,2*L,H,tile,false,R)
 f.rod(-L-.18,H-.068,.284,L+.18,H-.068,.284,.071,0xcab79e,7)
 lod(0)
}

function ventana(f,x,y,w,h,reja=true){
 const {plane,box}=f
 reveal(f,x,y,w,h,.14,.08,piedra)
 plane(x,y+h/2,.055,w-.02,h-.02,0xf5f2ee)
 for(const s of [-1,1])box(x+s*(w+.118)/2,y+h/2,.079,.12,h+.25,.153,piedra,true)
 for(const t of [y-.062,y+h+.062])box(x,t,.086,w+.25,.124,.173,piedra,true)
 box(x,y-.038,.12,w+.27,.075,.252,cal,true)
 if(!reja)return
 // Persianas blancas detrás de las rejas claras.
 for(const t of [y+.065,y+h-.062])box(x,t,.129,w,.042,.04,cal)
 const n=Math.ceil(w/1.26)
 for(let i=1;i<n;i++)box(x+w*(i/n-.5),y+h/2,.111,.064,h,.054,cal)
 lod(1)
 for(let k=.1;k<h;k+=.1)plane(x,y+k,.065,w-.02,.005,0xd3cfc6)
 const m=Math.ceil(w/.109)
 for(let i=0;i<=m;i++){
  const u=x+w*(i/m-.5)
  plane(u,y+h/2,.149,.026,h,0xc7bdae)
  plane(u-.006,y+h/2,.154,.014,h,cal)
 }
 lod(0)
}

function portal(f,u,y){
 const {box,plane,rod}=f
 reveal(f,u,y,1.37,2.38,.123,.08,piedra)
 plane(u,y+1.183,.055,1.335,2.36,cal)
 for(const s of [-1,1])box(u+.755*s,y+1.19,.075,.14,2.38,.151,piedra,true)
 box(u,y+2.457,.076,1.655,.164,.152,piedra,true)
 box(u,y+.021,.107,1.596,.076,.349,0xc4b49f)
 const door=u+.165
 plane(u-.495,y+1.195,.078,.273,2.21,0x697077,'glass')
 for(const x of [-.56,-.44])box(u+x,y+1.193,.094,.03,2.22,.026,cal)
 for(const t of [.45,1.12,1.79])box(u-.495,y+t,.101,.287,.032,.026,cal)
 for(const t of [.56,1.68]){
  plane(door,y+t,.067,.841,.914,0xd4cbbc)
  plane(door,y+t,.071,.785,.864,0xfaf8f3)
 }
 box(door-.378,y+1,.091,.053,.172,.028,metal)
 rod(door-.378,y+1.04,.106,door-.378,y+1.04,.168,.019,0xc49356)
 rod(door-.378,y+1.04,.168,door-.272,y+1.04,.168,.016,0xc49356)
 rod(door,y+1.62,.072,door,y+1.62,.096,.026,metal)
}

function contador(f,u,h){
 f.box(u,h,.097,.424,.462,.171,0xccc6b8,true)
 for(const s of [-1,1])f.plane(u+s*.099,h+.045,.187,.108,.125,metal)
 f.box(u,h-.127,.19,.272,.017,.024,0x8c8173)
}

function zapateros(f,L,H,j){
 const {pt,box,rod}=f,principal=j===4
 const esquina=principal?L:-L,s=principal?-1:1,ancho=principal?frente:lado
 const piso=u=>{const [x,y,z]=pt(u,0,.13);return ground(x,z)-y+(principal?.012:.108)}
 // La cornisa, las hiladas del zócalo y el peto giran a la misma cota.
 const pie=H-4.92
 for(let k=0;k<5;k++){
  const y=pie-k*.345
  f.plane(0,y-.174,.018,2*L,.346,tint(piedra,.91-k*.045),'plaster',2.94)
  f.plane(0,y,.025,2*L,.012,0xbbad97)
  for(let u=-L+.44+(k%2)*.44;u<L;u+=.88)f.plane(u,y-.173,.024,.01,.342,0xc3b398)
 }
 box(0,pie,.037,2*L,.068,.109,piedra)
 for(let k=0;k<7;k++){
  const w=k%2?.282:.416
  box(esquina+s*w/2,pie+.2+k*.414,.028,w,.409,.081,piedra,true)
 }
 const center=esquina+s*ancho/2,alto=H-antepecho
 box(center,alto,.036,ancho,.096,.17,cal)
 box(esquina+s*(ancho+.067),alto+(antepecho-dintel)/2,.038,.147,antepecho-dintel,.087,piedra)
 box(esquina+s*pilar/2,H-1.11,.025,pilar,1.73,.064,cal)
 box(0,H-.242,.019,2*L,.097,.116,piedra)
 if(principal){
  ventana(f,-L+1.04,H-1.83,.715,1.054,false)
  portal(f,-L+2.32,piso(-L+2.32))
  ventana(f,L-3.18,pie+.215,3.38,1.49)
  contador(f,-L+.584,piso(-L+.584)+1.4)
  rod(-L+.14,piso(-L+.14)-.06,.107,-L+.14,H-.214,.107,.041,0xc6b59e,7)
  rod(L-1.36,piso(L-1.36)-.06,.107,L-1.36,pie+1.53,.107,.037,metal,7)
  // Placa estrecha junto a la bajante, y chimenea de lamas sobre la cubierta.
  box(L-.864,pie+1.35,.157,.857,.237,.088,0xb7a58d)
  f.plane(L-.864,pie+1.35,.204,.799,.191,cal,'placaZapateros')
  box(1.81,H+.978,-1.62,.548,1.684,.498,0x998e7b)
  for(let k=0;k<4;k++)box(1.81,H+1.525+k*.096,-1.62,.636,.051,.572,0x514839)
  light(f,-L+.087,4.12)
  // Del brazo de la farola y la medianera a la esquina salmón de Mayor.
  overhead(38.2,-909.39,22.32,-906.41,4.63,2)
  overhead(35.43,-913.21,22.32,-906.41,5.29,2)
  chunk(...houses[153].ctr)
 }else{
  for(const u of [-L+1.62,-L+3.89,-L+6.16])ventana(f,u,pie+.215,1.82,1.49)
  ventana(f,-L+4.34,H-2.054,1.42,1.39,false)
  ventana(f,-L+7.13,H-2.054,1.39,1.39,false)
  portal(f,L-1.38,piso(L-1.38))
 }
}

addTex('placaZapateros',256,64,(g,w,h)=>{
 g.fillStyle='#efe5cf';g.fillRect(0,0,w,h)
 g.fillStyle=g.strokeStyle='#705d46';g.lineWidth=3;g.strokeRect(4,4,w-8,h-8)
 g.font='bold 30px serif';g.textAlign='center';g.fillText('ZAPATEROS',w/2,43,w-24)
})

// En el retranqueo tras la tapia hay una segunda puerta, junto a la reja.
function casaBaja(j,f,L,H,a,b){
 baseboard(f,L,a,b,.327,0xd1cabe,'plaster')
 if(j===8){
  aperture(f,0,.98,1.06,1.21,{barred:true,shutter:0x84644f})
 }else if(j===9){
  const ancho=2*L+.1
  f.box(-.07,1.112,.064,ancho,2.4,.137,0x134033)
  f.plane(-.07,1.14,.136,ancho,2.33,0x236040,'sheetMetal',1.72)
  for(const s of [-1,1])f.box(-.07+s*(ancho+.155)/2,1.091,.081,.155,2.45,.177,0xb7b8b2)
  f.box(-.07,2.385,.081,ancho+.311,.177,.177,0xc8cac4)
  f.box(-.07,1.104,.16,.026,2.385,.048,0x113625)
  f.box(.025,1.01,.172,.143,.031,.064,metal)
 }else if(j===10){
  aperture(f,0,.927,.817,1.24,{barred:true,shutter:0x6a584b})
 }else if(j===12){
  contador(f,-.17,1.44)
  f.rod(-.17,1.51,.062,-.17,H-.186,.062,.015,metal,4)
 }
}

// Conservar las secuencias de las casas y aleros siguientes del pueblo.
const draws={153:{0:[38,52],4:[38,45]},154:{6:[8,12],7:[13,15],8:[7,20],9:[0,5],10:[0,6],11:[0,3],12:[0,6]}}
export function zapaterosFront(i,j,f,L,H,a,b,tile){
 const n=draws[i]?.[j]
 if(!n)return false
 for(let k=0;k<n[0];k++)rand()
 skipFinish(n[1])
 lod(5)
 if(i===154)wallSkin(f,a,b,H,L,cal,'plaster',true)
 else if(j===0)terraza(f.pt(0,H,0)[1])
 lod(0)
 alero(f,L,H,tile,prng(i*97+j))
 if(i===153)zapateros(f,L,H,j)
 else casaBaja(j,f,L,H,a,b)
 return true
}
