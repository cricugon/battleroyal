import {hallFlags} from './flags.js'
import {hallTextures,tower,frieze} from './ayuntamiento.js'
import {installTownHall} from './townHallInterior.js'
import {hallDoorHalf,hallDoorHeight,hallFloor} from './shared/townHall.js'
export {updateFlags} from './flags.js'
import {fragua} from './fragua.js'
import {fraguaAlta} from './fraguaAlta.js'
import {mayorAlta} from './mayorAlta.js'
import {mayorBaja} from './mayorBaja.js'
import {naveCalvario} from './naveCalvario.js'
import {cuadras} from './cuadras.js'
import {cruceFragua} from './cruceFragua.js'
import eaves from './terrain/eaves.json'
import {front} from './row.js'
import {streetFront,travesia} from './fachadas.js'
import {solarPlot} from './shared/barcelona.js'
import {anexoMunicipal} from './anexoMunicipal.js'
import {solarMunicipal} from './solarMunicipal.js'
import {houseShell} from './shared/houseShell.js'
import {lorcaFront} from './lorca.js'
import {hunterPlot} from './shared/hunterHouse.js'
import {hunterHouse} from './hunterHouse.js'
import {bajadaN322} from './bajadaN322.js'
import {huertasEntradaFront} from './huertasEntrada.js'
import {huertasMayorFront,storeWall} from './huertasMayor.js'
import {storePlot} from './shared/superM.js'
import {installSuperM} from './superM.js'
import {huertasFront} from './huertas.js'
import {vecinosMayor} from './estancoVecinos.js'
import {estancoFront,estancoWall} from './estanco.js'
import {estancoPlot} from './shared/estanco.js'
import {installEstanco} from './estancoInterior.js'
import {correosFront} from './correos.js'
import {calleCorreosFront,tejasCorreos} from './calleCorreos.js'
import {calleIglesiaFront} from './calleIglesia.js'
import {mayorFront,partyFront,limePanel} from './mayorFront.js'
import {zapaterosFront} from './esquinaZapateros.js'
import {calleZapateros} from './calleZapateros.js'
import {tejasZapateros} from './rejaZapateros.js'
import {tapiaMayor} from './tapiaMayor.js'
import {solarPlaceta} from './shared/mayor.js'
import {casaRosaMayor} from './casaRosaMayor.js'
import {fachadasBolea} from './boleaCasas.js'
import {fachadasSalida} from './boleaSalida.js'
import {fachadasCubillico} from './cubillicoCasas.js'
import {healthFront} from './sanidad.js'
import {housing,baseboard,wallSkin,wires,pavement,tileLip,reveal,skipFinish} from './exteriors.js'
import {hedge} from './foliage.js'
import {buildChurch} from './iglesia.js'
import {churchInterior} from './churchInterior.js'
import {shade} from './surfaces.js'
import {houses,ground,dist,rand,prng,pick,clamp,solid} from './world.js';
import {streetPlaques,reserve} from './streetSigns.js'
import {chunk,face,frame,blob,tube,tint,lod,addTex,flush} from './geometry.js';
const brick=0xa44936,iron=0x29343b,oak=0x865037,glass=0x172b3b,white=0xfff8e9;
function sign(key,label,bg='#22405d',fg='#ffffff',wid=384,h=96){
 addTex(key,wid,h,(g,w,h)=>{
 g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
 g.font='bold '+h*.55+'px Arial';g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(label,w/2,h*.54,w-28)
 })
}
function hip(f,y,w,d,h,col){
 const {pt}=f, p=pt(0,y+h,0);
 const vs=[pt(-w,y,d),pt(w,y,d),pt(w,y,-d),pt(-w,y,-d)];
 for(let i=0;i<4;i++){let s=i%2?d:w;face([vs[i],vs[(i+1)%4],p],col,'tile',[0,0,s,0,s/2,1.3]);tube(vs[i],p,.064,.06,tint(col,1.18),6)}
 f.box(0,y-.08,0,w*2,.16,d*2,tint(col,.72))
}
function doorway(f,u,y,w,h,wood,trim,grand=false,garage=false,town=false){
 reserve(f,u,w+.46,y,y+h+.27)
 const {box:b,plane:p}=f;
 let stone=town||grand||rand()<.37,sw=town?.119:stone?.139:.038,z=.135
 if(!town)p(u,y+h/2,.029,w+.076,h+.069,0x231e1a)
 for(let sign of [-1,1])b(u+sign*(w/2+sw/2),y+h/2,.068,sw,h,.139,trim,true)
 b(u,y+h+sw/2,.064,w+sw*2,sw,.145,trim,true)
 if(stone)b(u,y+h+sw+.048,.083,w+sw*2.23,.093,.194,trim,true)
 if(!town)reveal(f,u,y,w,h,z,.09,trim)
 if(town){
 const sill=hallFloor-f.pt(0,0,0)[1]
 const lintel=hallDoorHeight+sill
 for(const sign of [-1,1])b(u+sign*(hallDoorHalf+.021),y+h/2,.015,.045,h,.22,oak)
 b(u,lintel+(y+h-lintel)/2,.016,w,y+h-lintel,.084,oak)
 p(u,y+h-.23,.06,w-.17,.276,0xaab5b9)
 for(let j=0;j<3;j++)b(u,y+h+.035+j*.069,.191,w-.043,.014,.026,tint(trim,.681))
 f.rod(u+.914,y+1.476,.13,u+.914,y+1.476,.165,.035,iron,8)
 }else if(garage){
 if(rand()<.4)p(u,y+h/2,.053,w-.065,h-.048,tint(wood,1.08),'wood')
 else{
 p(u,y+h/2,.054,w-.054,h-.056,wood,'shutter',1.45)
 for(let j=0;j<4;j++)b(u,y+h*(.12+j*.249),.077,w-.05,.049,.043,tint(wood,.79),true)
 }
 }else{
 let n=grand?2:rand()>.52?1:2;
 p(u,y+h/2,.041,w-.09,h-.035,tint(wood,1.52),'wood')
 lod(1)
 for(let i=0;i<n;i++){
 let k=u+w*((i+.5)/n-.5)
 for(let j=0;j<4;j++){
 b(k,y+(j+.53)*h*.247,.065,w/n-.11,h*.25-.109,.041,tint(wood,.72),true)
 p(k,y+(j+.53)*h*.247,.09,w/n-.18,h*.25-.165,tint(wood,1.13),'wood',1.64)}
 }
 b(u+(n===1?.368:.089),y+h*.495,.136,.076,.073,.098,0xcdb27a)
 lod(0)
 }
 b(u,y+.041,.23,w+.17,.115,.475,0xc6beb4)
}
function windowBay(f,u,y,w,h,wd,tr,bal,grate,shutter=false,grand=false,shutterColor=null,lr=0){
 reserve(f,u,w+(bal?.61:.3),y-.19,y+h+.12)
 const {box:b,plane:p,rod,pt}=f,mid=y+h/2,W=w+(grand?.76:.41)
 let sw=grand?.106:.064;
 for(let s of [-1,1]){
 b(u+s*(w/2+sw/2),mid,.067,sw,h+sw*2,.132,tr,true)
 b(u+s*(w/2-.039),mid,.071,.061,h,.065,wd,true)
 }
 b(u,mid+h/2+sw/2,.067,w,sw,.131,tr,true)
 reveal(f,u,y,w,h,.134,.073,tr)
 p(u,mid,.044,w-.087,h-.098,0xe6e1d8,'glass')
 b(u,mid,.079,.062,h,.053,wd,true)
 if(grand||rand()<.67)b(u,mid+.06,.075,w,.038,.045,wd,true)
 b(u,y-.055,.095,w+.24,.112,.29,tr,true)
 if(grand){
 for(let j of [-.247,.247])b(u,mid+h*j,.077,w,.033,.038,wd,true)
 b(u,y+h+.164,.09,w+.239,.132,.179,tr,true)
 for(let t of [-1,1])b(u+t*(w/2+.116),mid,.067,.092,h+.24,.145,tr,true)
 }
 if(shutter){
 let s=h*(typeof shutter==='number'?shutter:.17+rand()*.791)
 p(u,y+h-s/2,.117,w-.042,s,shutterColor||pick([0xdfccb5,0xd7d5c9,0x988b78,0xc8b098,0x765040,0xb39c84]),'shutter',1.56)
 b(u,y+h-s,.139,w-.06,.032,.048,shutterColor||0xb4a58c,true)
 }
 lod(1)
 if(bal||grate){
 let d=bal?.607:.225,ht=bal?.962:h+.135,v=y-(bal?0:.065),rail=bal?W:w+.087;
 let count=Math.ceil(rail/.139);
 if(bal){
 b(u,y-.06,d/2,W+.14,.119,d+.21,0xd5cfc4)
 b(u,y-.149,d/2,W+.027,.062,d+.1,0x9b8b79)
 for(let s of [-1,1]){
 b(u+s*W/2,v+ht,d/2,.041,.045,d+.046,iron)
 for(let k=.119;k<d;k+=.153)b(u+s*W/2,v+ht/2,k,.022,ht,.026,iron)
 }}
 for(let j=0;j<=count;j++){
 let a=u+rail*(j/count-.5)
 p(a,v+ht/2,d,j%count?.025:.043,ht,iron)
 if(j%count===0||grand)b(a,v+ht/2,d,.028,ht,.032,iron)
 if(grand&&bal){
 for(let dy of [.287,.773])p(a,v+dy,d+.019,.058,.079,iron)
 if(j!==count)for(let k=0;k<8;k++){
 let corner=q=>pt(a+rail/count/2+.064*Math.cos(q*Math.PI/4),v+.176+.099*Math.sin(q*Math.PI/4),d+.016)
 tube(corner(k),corner(k+1),.01,.01,iron,3)
 }
 if(j%count===0){rod(a,v+ht,d,a,v+ht+.079,d,.018,iron);blob(...pt(a,v+ht+.104,d),.044,.067,.044,iron)}
 }
 }
 for(let j of (bal?[ht,.072,ht-.179,.3]:[ht,.108,ht*.52,ht-.16]))b(u,v+j,d,rail+.042,.032,.039,iron)
 if((bal&&!grand&&rand()<.18)||lr===1){
 let t=bal?d+.035:.26
 b(u,v+.179,t,.768,.164,.165,0xa04836)
 for(let j=-1;j<2;j++){
 let [x,Y,z]=f.pt(u+j*.231,v+.327,t);blob(x,Y,z,.18,.15,.17,0x4c792d)
 blob(x,Y+.09,z,.13,.109,.115,pick([0xe32f49,0xdd4a51,0xef2486]))}
 }
 }
 lod(0)
}
export function lamp(x,z,y=ground(x,z),h=3.45,wall=false){
 const f=frame(x,y,z),{rod,box}=f
 if(!wall){rod(0,-.21,0,0,.22,0,.14,iron,8,.117);rod(0,.15,0,0,1.04,0,.089,iron,8,.071);solid(x,z,.1)}
 rod(0,wall?h-.22:.98,0,0,h,0,.051,iron,8,.035)
 for(let j of [.22,1,h-.07])if(!wall||j>2)rod(0,j,0,0,j+.059,0,.092,iron);
 rod(0,h,0,0,h+.47,0,.149,0xffe6af,4,.214);
 for(let i=0;i<4;i++){let a=Math.PI*.5*i;rod(.15*Math.cos(a),h,.15*Math.sin(a),.22*Math.cos(a),h+.49,.22*Math.sin(a),.021,iron,4)}
 rod(0,h-.065,0,0,h+.024,0,.13,iron,4,.181);
 rod(0,h+.47,0,0,h+.66,0,.29,iron,4,.056);rod(0,h+.66,0,0,h+.78,0,.047,iron,5,.008)
}
function hall(f,scene){
 let {plane:p,pt,box:b,rod}=f; const tr=0xa95d58,dark=0x8e4943;
 b(0,8.48,-1.89,3.8,3.45,4.04,white)
 b(0,6.96,.21,3.95,.19,.27,tr)
 for(let s of [-1,1]){
 b(s*1.86,5.08,.2,.17,10.22,.19,tr)
 b(s*1.86,.51,.22,.28,1.09,.24,dark)
 b(s*6.28,3.43,.036,.235,6.92,.17,tr)
 b(s*3.86,.4,.046,4.66,.79,.109,tr)
 for(let n=0;n<9;n++){
 let u=s*(1.55+n*.54)
 p(u,.39,.107,.026,.79,white)
 b(u,.757,.114,.098,.058,.025,white,true)
 }
 b(s*3.973,.79,.079,4.79,.038,.1,white,true)
 b(s*6.28,6.68,.057,.237,.28,.13,tr,true)
 windowBay(f,s*3.82,1,1.36,1.59,oak,tr,false,true,.74,true,0xb87e59)
 windowBay(f,s*3.82,3.48,1.56,2.38,oak,tr,true,false,s===1?.932:.819,true,0xc08255)
 let [x,y,z]=pt(s*4.68,0,1.29);lamp(x,z);
 let [A,B,C]=pt(s*3.37,0,1.17);hedge(scene,A,ground(A,C)-.115,C);solid(A,C,.81)
 // Fajas molduradas que enmarcan los tres cuerpos.
 for(const offset of [-.062,.062])b(s*1.86+offset,5.559,.302,.017,8.969,.016,dark)
 for(const h of [.805,.941,1.094,6.901,7.049])b(s*1.86,h,.243,.29,.061,.215,tr)
 }
 windowBay(f,0,3.48,1.79,2.46,oak,tr,true,false,.571,true,0xc48858)
 doorway(f,0,.088,1.63,2.71,oak,tr,true,false,true);
 b(0,.016,.32,2.43,.094,.87,0xafa395)
 p(0,6.485,.216,1.139,.584,white,'ayun');p(0,7.495,.175,.526,.698,0xffffff,'shield');
 p(5.916,3.15,.123,.513,.294,white,'mayor')
 p(0,3.131,.051,.075,.105,white,'numberOne')
 hallFlags(scene,f)
 tower(f,tr)
 for(let i=-1.52;i<1.6;i+=.213)rod(i,10.05,.26,i,9.78-rand()*.27,.26,.0049,0xbfb8aa,3)
 const [x,,z]=pt(0,0,0),[a,,d]=pt(1,0,0)
 hip(frame(...pt(0,0,-1.89),a-x,d-z),10.32,2.217,2.29,.61,0xc7633a)
}
function specialSigns(){
 hallTextures()
 addTex('numberOne',64,92,g=>{
  g.fillStyle='#fffbec';g.fillRect(0,0,64,92)
  g.fillStyle='#283544';g.font='bold 80px serif';g.fillText('1',12,76)
 })
 addTex('mayor',288,165,(g,w,h)=>{
  g.fillStyle='#214064';g.fillRect(0,0,w,h)
  g.strokeStyle=g.fillStyle='#fff9e9';g.lineWidth=3;g.strokeRect(5,5,w-10,h-10)
  g.textAlign='center';g.font='bold 56px Arial'
  g.fillText('PLAZA',w/2,68);g.fillText('MAYOR',w/2,138)
 })
}
function series(house,edge,L,H,f,wood,trim,paint,levels){
 const {pt,box:b,plane:p}=f
 const Y=x=>{let [a,b,c]=pt(x,0,.2);return ground(a,c)-b+.069}
 const door=(x,w,c=wood,garage=false,t=false)=>doorway(f,x,Y(x),w,garage?2.45:2.33,c,t?0xc4946c:paint,false,garage)
 const grate=(x,w=1.03)=>windowBay(f,x,Y(x)+.996,w,1.235,wood,paint,false,true,.18)
 const upper=(x,w=1.1,tall=true,bal=true,sh=.69,shcolor=wood)=>windowBay(f,x,H-(tall?2.88:2.09),w,tall?2.14:1.28,wood,paint,bal,false,sh,false,shcolor)
 if(house===13){
 if(edge===1){
 for(let q=0;q<18;q++){
 let x=-L+.263+q*.541
 p(x,.39,.041,.506,.748,0x9d473b)
 p(x,.798,.042,.545,.058,0x8c4239)
 }
 b(-L+.127,3.47,.05,.255,6.927,.138,0xa84b41)
 b(L-.12,3.47,.05,.214,6.927,.138,0xa84b41)
 // Calle Barcelona. Los dos huecos inferiores son ventanas enrejadas.
 for(const x of [-1.57,1.57]){
  windowBay(f,x,.956,1.17,1.628,oak,0xa95d58,false,true,.64+rand()*.21,true,tint(0xb98059,.93+rand()*.12))
 }
 for(let x of [-1.57,1.57])windowBay(f,x,3.54,1.27,2.29,oak,0xb2675e,true,false,.87,true,0xc38963)
 frieze(f,-L+.22,L-.22,12,6.795,.137,0xa95d58)
 const [lx,ly,lz]=pt(1.021,0,.842)
 f.rod(1.021,3.208,.024,1.021,3.208,.849,.023,iron)
 f.rod(1.021,2.945,.024,1.021,3.208,.625,.018,iron)
 lamp(lx,lz,ly,3.329,true)
 }
 return true
 }
 if(house===104&&edge===2){
 grate(-1.819,.86);door(.038,1.02,0x563925);grate(1.862,.976)
 windowBay(f,1.895,H-1.706,.806,.939,0x59382b,paint,false,false,.11)
 p(-L+.72,3.072,.141,.557,.318,0xffffff,'mayor')
 return true
 }
 if(house===104&&edge===1){
 door(-5.472,2.565,0x46382d,true);grate(-2.885,.79);grate(2.94,.97)
 return true
 }
 if(house===105&&edge===0){
 for(let k=0;k<4;k++){
 let a=(k-1.5)*3.81
 upper(a,1.24,true,true,.88,0x597269)
 if(k===1||k===3)door(a,1.28)
 else grate(a,1.38)
 }
 return true
 }
 if(house===106&&edge===0){
 door(-2.87,1.04);door(1.1,2.97,0x844729,true);grate(3.876,1.07)
 for(let x of [-3.02,1.06,3.79])upper(x,1.06,false,false,.77,0x9b6c48)
 return true
 }
 if(house===107&&edge===0){door(1.089,1.045);grate(-.71);upper(.12,1.37,false,false,.372);return true}
 if(house===108&&edge===0){door(-.78,1.1);grate(.86);upper(.09,1.33,false,false,.26);return true}
 if(house===109&&edge===0){grate(-1.62);door(.61,1.1);return true}
 if(house===109&&edge===2){door(.11,2.28,wood,true);return true}
 if(house===128&&edge===1){
 door(-2.73,1.18,0x5c5142);door(2.42,2.68,0x567c8d,true)
 upper(-2.73,1.2,true,true,.971,0xa3897b);upper(2.23,1.05,false,false,.9,0x895441)
 return true
 }
 if(house===129&&edge===0){
 grate(-2.4,1.21);grate(2.36,1.09);upper(-2,1.12,false,false,.48);upper(2.296,1.046,false,false,.93)
 return true
 }
 if(house===227&&edge===2){grate(.69,1.26);door(-.86,1.035);upper(.122,1.46,false,false,.31,0xb3ada2)
 b(-.116,1.51,.132,.309,.397,.166,0xf6bd1c);p(-.118,1.579,.227,.259,.044,0x252015)
 return true}
 if(house===228&&edge===1){
 door(.027,2.61,0x643a2d,true)
 for(let k=0;k<15;k++){
 let p=(q,t)=>pt(t*Math.cos(Math.PI*q/15),3.83+t*Math.sin(Math.PI*q/15),.138)
 face([p(k,1.05),p(k+.96,1.05),p(k+.96,1.479),p(k,1.479)],k%2?0xeed3af:0xe1bb93)
 }
 b(0,3.209,.21,2.6,.105,.474,0xe6ccaa)
 b(0,3.82,.398,2.52,.066,.059,iron)
 for(let a=-1.24;a<1.27;a+=.134)b(a,3.478,.396,.026,.64,.029,iron)
 return true
 }
 if(house===158&&edge===0){
 door(2.37,2.418,0x779944,true);grate(-2.499,1.72)
 b(0,3.112,.543,2*L,.148,1.12,0xcbbb9d)
 b(0,4,.975,2*L,.06,.053,0x547054)
 for(let k=-L;k<L;k+=.163)p(k,3.583,.973,.024,.84,0x687d54)
 upper(-2.385,1.172,true,false,.88,0xb9a395);upper(2.27,1.159,true,false,.632,0x9b8e73)
 return true
 }
 if(house===248&&edge===7){
 door(-5.4,1.207,wood)
 for(let k=0;k<4;k++){let x=-4.5+3.26*k;windowBay(f,x,H-1.78,.924,1.154,wood,paint,false,true,1,false,0xc18a60)}
 return true
 }
 return false
}
// Tiradas de forma y acabado de los frentes sustituidos en la Bolea y Cubillico.
// Mantener la secuencia de las demás fachadas y chimeneas del pueblo.
const sorteosFachadas={
 82:{0:[48,59],1:[32,48]},
 83:{0:[33,85],7:[19,32]},
 85:{0:[129,170],1:[49,62],2:[138,171],3:[49,62]},
 89:{0:[29,79],1:[0,4],2:[8,12]},
 90:{1:[37,42]},
 92:{2:[43,42],3:[27,30]},
 264:{0:[16,40],1:[23,41]},
 265:{0:[25,74],1:[1,54]},
 266:{9:[16,41]},
 267:{1:[18,51],2:[25,60]},
 268:{3:[9,26]},
 270:{2:[18,40],3:[8,26],7:[9,21]},
 294:{0:[24,61],1:[15,34]},
 295:{0:[19,56],1:[10,24],2:[9,15]},
 297:{2:[24,69],3:[21,45],4:[29,68]},
 298:{0:[35,46]},
 388:{0:[21,69],1:[18,46],2:[11,23],3:[0,6],4:[8,12],5:[0,6],6:[19,45]},
}
export function buildings(scene){
 installSuperM(scene)
 installEstanco(scene)
 installTownHall(scene)
 specialSigns()
 const plaques=streetPlaques()
 for(let [i,h] of houses.entries()){
 if(i>=379&&i<=385||[7,14,16,27,35,353,364,376,378].includes(i))continue
 let {pts,ctr,edges,area}=h;chunk(...ctr)
 if(i===13)anexoMunicipal()
 if(i===solarPlot){
  solarMunicipal()
  // Conservar los acabados de todas las viviendas posteriores al derribo.
  for(let n=0;n<198;n++)rand()
  skipFinish(253)
  continue
 }
 if(i>=355&&i<=357){
  cuadras(i,pts)
  // Mantener la secuencia de fachadas y acabados del resto del pueblo.
  const [formas,acabados]=[[11,5],[56,6],[59,231]][i-355]
  for(let n=0;n<formas;n++)rand()
  skipFinish(acabados)
  continue
 }
 if(i===183){fragua(windowBay,doorway);continue}
 if(i===280){
  naveCalvario()
  // Mantener los acabados de las demás calles al retirar la casa automática.
  for(let n=0;n<239;n++)rand()
  skipFinish(369)
  continue
 }
 // La caseta se dibuja con el parque. Conservar los sorteos de las calles siguientes.
 if(i===28){for(let j=0;j<34;j++)rand();skipFinish(74);continue}
 if(i===hunterPlot){
  hunterHouse(eaves[i])
  // Mantener la secuencia de fachadas de Huertas y del resto del pueblo.
  for(let n=0;n<156;n++)rand()
  skipFinish(220)
  continue
 }
 // Solar entre la chapa y los corrales de Mayor, sin cambiar las casas siguientes.
 if(i===60){for(let j=0;j<162;j++)rand();skipFinish(187);continue}
 if(i===389){for(let j=0;j<13;j++)rand();skipFinish(5);continue} // Nave de la Bolea.
 if(i===solarPlaceta){
  tapiaMayor(pts)
  // Conservar los sorteos que consumía la vivienda, incluida la chimenea.
  for(let n=0;n<351;n++)rand()
  skipFinish(434)
  continue
 }
 if(i===12){buildChurch(h,lamp,scene);churchInterior();continue}
 let {soc,mat,paint,wall,wood,n:levels,H:height,tile}=housing(i,h)
 let hc=i===13,ind=h.type==='industrial'
 const e=eaves[i]
 levels=e.n
 let base=hc?ground(-42.1,-895.61):e.base,top=hc?base+7.04:e.eave
 const fl=clamp((top-base)/levels,2.585,3.523)
 const {walls,tiles,gables}=houseShell(i,h,top,e.peak)
 if(hc||[82,83,85,92,264,265,267].includes(i))tile=0xbb704c
 if(i===109||i===111)tile=i===109?0x80614e:0x735543
 if(i===388)tile=0xd9cbb0
 if(i===34){tile=0xceaf8f;paint=0xfffdf7;wall='plaster'}
 if(i===157)tile=0xbc7652
 if(i===179)tile=0xad6154
 if(i===224)tile=0xba6845
 if(i===282||i===326)tile=0xb85540
 if(i===328)tile=0xb26b49
 if(i===294||i===295)tile=0xb58a67
 if(i===297)tile=0xc56843
 let tr=rand()<.52?paint:pick([0xcfb695,0xe0c7a6,0xe9d5bd,0xfcf1db,0xbdb9ae])
 let hasBal=rand()<.419
 let best=0,score=0;
 for(let j=0;j<pts.length;j++){
 let q=pts[(j+1)%pts.length],d=dist(...pts[j],...q),scr=d/(1+edges[j]);
 if(edges[j]>=0&&scr>score){best=j;score=scr}
 }
 if(e.front>=0&&edges[e.front]>=0)best=e.front
 const baseH=hc?.77:Math.min(1.167,.49+rand()*.697)
 for(const [j,[[x,z],[X,Z],wallTop,part]] of walls.entries()){
 let len=dist(x,z,X,Z),dx=(X-x)/len,dz=(Z-z)/len
 if(len<.1)continue
 let a=ground(x,z),b=ground(X,Z),y=hc?base:(a+b)*.5
 const f=frame((x+X)/2,y,(z+Z)/2,dx,dz),{plane:p,box,pt}=f,H=wallTop-y,L=len*.5
 if(fachadasBolea(i,j,f,L,H,a-y,b-y,tile)||fachadasSalida(i,j,f,L,H,a-y,b-y,tile)||fachadasCubillico(i,j,f,L,H,a-y,b-y,tile)){
  const [formas,acabados]=sorteosFachadas[i][j]
  for(let n=0;n<formas;n++)rand()
  skipFinish(acabados)
  continue
 }
 if(part==='party'){
  partyFront(i,j,f,L,H,a-y,b-y)
  continue
 }
 if(mayorBaja(i,j,f,L,H,a-y,b-y))continue
 if(mayorAlta(i,j,f,L,H,a-y,b-y,tile)||fraguaAlta(i,j,f,L,H,a-y,b-y,tile))continue
 if(cruceFragua(i,j,f,L,H,a-y,b-y))continue
 if(calleZapateros(i,j,f,L,H,a-y,b-y,tile))continue
 if(zapaterosFront(i,j,f,L,H,a-y,b-y,tile))continue
 if(i===213&&casaRosaMayor(j,f,L,H,a-y,b-y,tile)){
  for(let n=0;n<(j===0?40:48);n++)rand()
  skipFinish(j===0?50:71)
  continue
 }
 if(i===206){
  paint=j===1?0xf9eed7:j===2?0xd4c0a3:0xfffdf6
  wall=j===2?'old':'plaster'
 }
 lod(5)
 if(i===storePlot&&j===2)storeWall(f,L,H,paint,wall)
 else if(i===estancoPlot&&j===0)estancoWall(f,L,H,a-y,b-y,paint,wall)
 else if(hc&&j===0){
  // Dejar el hueco de la puerta sin mover los dos ventanales de la plaza.
  for(const s of [-1,1]){
   const side=frame(...f.pt(s*(L+hallDoorHalf)*.5,0,0),dx,dz)
   wallSkin(side,a-y,b-y,H,(L-hallDoorHalf)*.5,paint,wall,true)
  }
  const top=hallFloor-y+hallDoorHeight
  for(const [low,high] of [[-1.2,hallFloor-y],[top,H+.001]])
   face([f.pt(-hallDoorHalf,low,-.004),f.pt(hallDoorHalf,low,-.004),f.pt(hallDoorHalf,high,-.004),f.pt(-hallDoorHalf,high,-.004)],
    paint,'plaster',[0,0,.42,0,.42,(high-low)/3.74,0,(high-low)/3.74])
 }
 else wallSkin(f,a-y,b-y,H,L,paint,wall,part||edges[j]>=0)
 lod(0);if(edges[j]<0)continue;
 if(mayorFront(i,j,f,L,H,a-y,b-y,tile))continue
 if(lorcaFront(i,j,f,L,H,a-y,b-y,tile))continue
 if(i===estancoPlot&&(j===0||j===10)){
  estancoFront(j,f,L,H,a-y,b-y,tile)
  continue
 }
 if(vecinosMayor(i,j,f,L,H,a-y,b-y,tile))continue
 if(correosFront(i,j,f,L,H,a-y,b-y,tile))continue
 if(calleCorreosFront(i,j,f,L,H,tile))continue
 if(calleIglesiaFront(i,j,f,L,H,tile))continue
 if(huertasEntradaFront(i,j,f,L,H,a-y,b-y,tile)||huertasFront(i,j,f,L,H,a-y,b-y,tile)||huertasMayorFront(i,j,f,L,H,a-y,b-y,tile))continue
 box(0,H-.091,.056,len+.076,.148,.253,paint,true)
 box(0,H-.027,.121,len+.08,.055,.266,tint(tile,.66),true)
 lod(1);if(!ind)tileLip(f,len,H,tile,hc,part==='gable'?prng(i):undefined)
 if(i===34&&j===6){
  // Mantener los sorteos que consumía la fachada automática de la bajada.
  for(let n=0;n<26;n++)rand()
  bajadaN322(top)
  continue
 }
 if(part){
  if(part==='road'||part==='lane')wires(f,L,H,y,i,j)
  lod(0)
  travesia(f,L,H,part)
  continue
 }
 if(len>2&&edges[j]<8&&H>2.82&&i!==36&&i!==377&&(rand()<.776||hc)){
  wires(f,L,H,y,i,j)
  const Y=hc?3.23:clamp(H-.37,2.77,3.34)
  reserve(f,0,len,Y-.06,Y+.15)
  reserve(f,L-.57,.33,Y-.26,Y+.29)
 }
 lod(0)
 if(hc&&j===0){hall(f,scene);continue}
 if(hc&&j===7){
  // Farol de forja en el lateral que da al paso de la plaza.
  const u=-.87,[lx,ly,lz]=pt(u,0,.79)
  box(u,3.02,.051,.14,.56,.11,iron)
  f.rod(u,3.19,.08,u,3.19,.8,.034,iron)
  f.rod(u,2.82,.08,u,3.19,.62,.021,iron)
  lamp(lx,lz,ly,3.36,true)
 }
 if(streetFront(i,j,f,L,H))continue
 if(healthFront(i,j,f,L,H))continue
 if(front(i,j,f,L,H,paint,windowBay,doorway))continue
 if(i===36||i===377||i===41||i===42&&j!==0)continue
 baseboard(f,L,a-y,b-y,Math.min(baseH,Math.max(.175,top-Math.max(a,b)-.32)),hc?0xbd6f62:soc,hc?'plaster':mat)
 if(len<1.87||edges[j]>17&&rand()<.64)continue
 let n=Math.max(1,Math.floor(len/(ind?6.6:3.376)+.36)),doorIdx=Math.floor(rand()*n)
 let signed=false
 const groundCeil=H-fl*(levels-1)
 const valid=[]
 for(let k=0;k<n;k++){
  const [X,,Z]=f.pt(len*((k+.5)/n-.5),0,.227)
  if(groundCeil-(ground(X,Z)-y)>2.623)valid.push(k)
 }
 doorIdx=valid.length?valid[doorIdx%valid.length]:-1
 if(!series(i,j,L,H,f,wood,tr,paint,levels))for(let k=0;k<n;k++){
 let u=len*((k+.5)/n-.5),[px,,pz]=pt(u,0,.23),v=ground(px,pz)-y+.066
 let garage=ind||(rand()<.184&&len/n>3.1)
 let clearance=groundCeil-v
 if(clearance<1.014)garage=false
 if((garage||k===doorIdx&&(j===best||len>10||rand()<.33))&&clearance>2.506){
 doorway(f,u,v,garage?Math.min(len/n-.55,ind?4.8:2.85):Math.min(1.22,len/n-.58),Math.min(clearance-.25,garage&&ind?3.12:2.28),garage?pick([0x9c9b8a,wood,0x63787b,0x874537,0xc4b197]):wood,tr,false,garage)
 if(h.name&&j===best&&i!==129&&clearance>2.863){
 let key='shop'+i;sign(key,h.name.toUpperCase(),'#874532','#fff',475,96)
 p(u,Math.min(groundCeil-.311,(ind?3.58:2.693)+v),.221,Math.min(2.67,len/n-.14),.487,white,key);signed=true
 }}
 else if(!ind&&clearance>1.036){
 let sill=Math.max(v+.187,groundCeil-2.145),wh=Math.min(1.307,groundCeil-.52-sill)
 if(wh>.26)windowBay(f,u,sill,Math.min(len/n-.525,1.03+rand()*.334),wh,wood,tr,false,rand()<.81,rand()<.64)
 if(sill-v>2.47&&rand()<.81)windowBay(f,u,v+.282,Math.min(1.68,len/n-.559),.687,wood,tr,false,true,.2)
 }
 for(let q=1;q<levels;q++){
 let low=H-(levels-q)*fl;if(low<v+.1)continue
 let balcony=(hasBal||rand()<.11)&&len/n>2.16
 windowBay(f,u,H-(levels-q)*fl+(balcony?.04:.79),Math.min(1.107+rand()*.388,len/n-.69),balcony?2.166:1.326,wood,tr,balcony,false,rand()<.78,false,null,i===120?1:0)
 }
 }
 lod(1)
 if(len>3&&edges[j]<9&&rand()<.72){
 let u=L-.216,c=pick([0x7f6858,0x827875,0x9a8a74,0xeee7d9])
 f.rod(u,-1,.143,u,H,.143,.061,c,7)
 f.rod(-L,H-.106,.248,L,H-.106,.248,.082,c,7)
 for(let h=.383;h<H;h+=1.682)f.rod(u,h,.143,u,h+.046,.143,.075,tint(c,.64),7)
 }
 if(len>3&&edges[j]<8){
 const tie=rand()
 if(!signed)plaques.consider(f,i,j,L,H,dx,dz,tie)
 }
 if(len>4&&H>3.5&&edges[j]<8&&rand()<.162){
 f.rod(L-.44,3.03,.07,L-.44,3.38,.81,.032,iron)
 let [px,py,pz]=pt(L-.44,0,.82);lamp(px,pz,py,3.54,true)
 }
 lod(0)
 }
 lod(5)
 if(gables)for(const panel of gables)limePanel(panel)
 let long=0,dx=1,dz=0
 for(let j=0;j<pts.length;j++){
 let [x,z]=pts[j],[X,Z]=pts[(j+1)%pts.length],l=dist(x,z,X,Z)
 if(l>long){long=l;dx=(X-x)/l;dz=(Z-z)/l}
 }
 if(i===224)tejasZapateros(tiles,tile)
 else if(i===206)tejasCorreos(tiles)
 else for(let tri of tiles){
 if(i===26&&tri===tiles.at(-1))face(tri,0xd6ac91,'rock',tri.flatMap(([x,y,z])=>[(x*.89-z*.46)/2.86,y/2.86]))
 else face(tri,i===21?0xcbbba1:tile,i===179?'sheetMetal':ind||i===21||i===388?'plaster':'tile',tri.flatMap(([x,,z])=>[(x*dx+z*dz)*.358,(-x*dz+z*dx)*.36]))
 }
 lod(0)
 if(!hc&&rand()<.74&&area>40){
 // En Correos la chimenea forma parte de la cubierta y tiene colisión.
 if(i===206||i===388||i===85){rand();continue}
 let f=frame(ctr[0],top,ctr[1]);f.box(0,1,0,.515,1.83,.56,paint)
 f.box(0,1.927,0,.563,.139,.596,tile);f.box(0,2.055,0,.403,.175,.42,iron);f.box(0,2.17,0,.685,.102,.74,tile)
 if(rand()<.53){f.rod(1,0,0,1,3.26,0,.022,iron);for(let k=0;k<4;k++)f.rod(.48,2.9,k*.201-.29,1.53,2.9,k*.201-.29,.016,iron)
 f.rod(1,2.9,-.47,1,2.9,.49,.024,iron)}
 }
 if(i%80===79)flush(scene,true)
 }
 plaques.draw()
 flush(scene)
}
