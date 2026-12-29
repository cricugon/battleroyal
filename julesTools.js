import * as T from 'three'
import {piece,baseGroup,attach} from './corderoModel.js'

const {PI,cos,sin}=Math
const black=0x2a2926,steel=0x4c4941,iron=0xa7a89d,yellow=0xe6a221,red=0xc33819,blue=0x296586
function hitch({rod,box},color){
 box(color,0,.565,.229,3.015,.113,.144)
 for(const s of [-1,1]){
  rod(color,s*.659,.561,.228,0,1.08,.629,.053)
  rod(steel,s*.579,.566,.22,s*.56,.444,.781,.049)
 }
 rod(black,0,1.049,.621,0,1.081,.781,.052)
}

function plow(kit){
 const {rod,box,part}=kit
 hitch(kit,blue)
 for(let i=0;i<6;i++){
  const x=-1.24+.485*i,z=-.26+.101*i
  rod(blue,x,.56,.264,x,.557,z-.173,.059)
  rod(steel,x,.563,z,x-.067,.062,z-.119,.046)
  // Reja brillante y vertedera curva, cada cuerpo desfasado del anterior.
  part(new T.CylinderGeometry(.208,.236,.395,9,1,true,0,PI*.95)
   .rotateX(1.48).rotateZ(.69).rotateY(-.51),iron,x+.067,.182,z-.197)
  box(0x877761,x,.051,z-.093,.328,.085,.244,.019,-.202)
 }
}

function rotary(kit){
 const {rod,box,part}=kit
 hitch(kit,red)
 box(red,0,.65,0,3.22,.136,.757,.045)
 box(yellow,0,.873,-.027,.417,.337,.556,.036)
 rod(black,-1.47,.245,0,1.47,.245,0,.116,14)
 for(let i=-6;i<=6;i++){
  const x=i*.225
  part(new T.CylinderGeometry(.244,.244,.022,10).rotateZ(PI/2).rotateY(.31),steel,x,.245,0)
  box(iron,x,.283,-.434,.057,.127,.067,0,.43)
 }
 rod(steel,-1.55,.309,-.444,1.55,.309,-.444,.039)
}

function level(kit){
 const {rod,box}=kit
 hitch(kit,yellow)
 for(let i=0;i<6;i++)box(yellow,0,.129+.128*i,-.133+.013*(i-2)**2,3.26,.152,.073,0,(i-2)*.18)
 box(steel,0,.043,-.102,3.246,.095,.086)
 for(let i=-7;i<=7;i++)rod(iron,.21*i,.06,-.177,.21*i,.06,-.042,.016)
 for(const s of [-1,1]){
  box(yellow,1.61*s,.374,.106,.068,.747,.598)
  rod(black,s*1.22,.739,-.035,s*.739,.586,.233,.041)
 }
}

function sow(kit){
 const {box,rod}=kit
 hitch(kit,red)
 box(red,0,1.091,-.045,2.965,.542,.712,.055)
 box(0xefe3bc,0,1.28,-.047,2.983,.087,.729)
 box(0xe4b248,0,1.366,-.072,2.784,.017,.578)
 box(red,0,.862,-.049,2.76,.203,.47)
 for(let i=-6;i<=6;i++){
  const x=i*.212
  rod(0xe2d6c1,x,.906,-.09,x,.296,-.29,.033)
  rod(steel,x,.302,-.298,x,.102,-.41,.039)
  rod(black,x-.025,.139,-.394,x+.025,.139,-.394,.141,10)
  box(steel,x,.089,-.096,.026,.173,.162)
 }
 for(const s of [-1,1]){
  rod(black,s*1.422,.354,0,s*1.622,.354,0,.354,16)
  rod(iron,s*1.417,.354,0,s*1.631,.354,0,.19,12)
  rod(red,s*1.426,.352,0,s*1.426,1.041,.014,.042)
 }
}

function tank({rod,box,oval,ring}){
 const green=0x568544
 box(green,0,.547,.138,.855,.172,3.128)
 rod(green,0,.547,1.38,0,.449,2.176,.092)
 rod(black,-1.02,.459,-.202,1.02,.459,-.202,.09)
 rod(iron,0,1.207,-1.229,0,1.207,1.224,.666,20)
 for(const s of [-1,1]){
  oval(iron,0,1.207,s*1.222,.662,.662,.242,0,0,16)
  ring(green,0,1.207,s*.896,.67,.029)
  rod(green,.343*s,.556,-1.372,.448*s,.795,-1.544,.039)
  box(red,.39*s,.578,-1.45,.161,.077,.055)
 }
 rod(black,0,1.87,.528,0,1.998,.528,.337,12)
 rod(green,0,1.995,.528,0,2.043,.528,.368,12)
 rod(steel,0,1.203,-1.442,0,.532,-1.712,.076)
 rod(green,-1.531,.52,-1.694,1.531,.52,-1.694,.055)
 for(let i=-5;i<=5;i++)rod(black,i*.285,.519,-1.701,i*.285,.429,-1.769,.029)
}

// Remolque de gallinaza con caja abierta, piso móvil y dos rotores.
function spreader({box,rod,part}){
 const orange=0xd76521
 box(steel,0,.524,.048,1.355,.177,3.124)
 rod(black,-1.03,.459,-.202,1.03,.459,-.202,.09)
 box(orange,0,.926,-.04,1.899,.143,3.128)
 for(const s of [-1,1]){
  rod(steel,s*.573,.511,1.092,0,.457,2.185,.071)
  rod(steel,s*.684,.568,1.382,s*.793,.954,1.265,.08)
  box(orange,s*.935,1.428,-.058,.061,.942,3.164,.029)
  box(steel,s*.935,1.913,-.058,.122,.084,3.213)
  for(let i=0;i<5;i++){
   const z=-1.569+.754*i
   box(steel,s*.97,1.437,z,.048,.946,.066)
   box(0xece3bd,s*.996,1.795,z,.011,.052,.132)
  }
  box(steel,s*.86,.815,-1.575,.264,.102,.127)
  box(red,s*.86,.82,-1.642,.189,.061,.017)
 }
 box(orange,0,1.434,1.47,1.91,.934,.067)
 box(steel,0,1.935,-1.57,1.938,.122,.282)
 box(0x9e7139,0,1.315,.096,1.787,.651,2.64,.064)
 for(let i=0;i<8;i++)for(let j=0;j<12;j++){
  const y=1.606+.082*sin(i*3.4+j)+.091*cos(j*.857)
  part(new T.IcosahedronGeometry(.161).scale(1,.777,1.28),i%3?0x966437:0xb18846,
   (i-3.5)*.212,y,(j-5.5)*.208+.076)
 }
}

function harvester({box,rod}){
 box(yellow,0,.24,.066,3.21,.107,1.286)
 box(yellow,0,.484,-.565,3.21,.554,.14)
 rod(steel,-1.56,.418,-.222,1.56,.418,-.222,.174,14)
 for(const s of [-1,1]){
  box(yellow,s*1.552,.448,.052,.109,.463,1.353)
  rod(yellow,s*1.555,.557,-.544,s*1.555,.807,.335,.072)
  rod(steel,.42*s,.742,-1.232,s*.587,.446,-.432,.079)
 }
 for(let i=-10;i<=10;i++)box(steel,.146*i,.165,.758,.051,.035,.317,0,.198)
}

function bales({box,rod}){
 for(let layer=0;layer<3;layer++){
  const y=.302+.594*layer
  for(const s of [-1,1]){
   const x=.768*s
   box(layer===1?0xc39441:0xd9ac59,x,y,0,1.516,.586,1.134,.034)
   for(const a of [-.439,.439])box(0x78623a,x+a,y,0,.023,.592,1.14)
   for(let j=0;j<14;j++){
    const k=x-.593+.15*(j%3),h=y-.249+.037*j
    rod(j%3?0xb58748:0xe9c277,k,h,.568,k+.44+(j%4)*.097,h+.023,.569,.007,4)
   }
  }
 }
}

const makers={plow,sow,feed:tank,spreader,harvest:harvester,rotary,level,bales}
export function implement(type){
 const machine=baseGroup('Apero · '+type)
 attach(machine,piece('Cubillico · '+type,makers[type]))
 if(type==='feed'||type==='spreader'){
  const wheels=[-1,1].map(s=>attach(machine,piece('Cuba · rueda',({box,rod})=>{
   rod(black,-.138,0,0,.138,0,0,.456,20)
   rod(iron,-.144,0,0,.144,0,0,.244,14)
   rod(steel,-.159,0,0,.159,0,0,.099)
   for(let j=0;j<4;j++)box(steel,0,.154*cos(j*PI/2),.154*sin(j*PI/2),.321,.031,.031)
  }),s*.856,.459,-.202))
  const rotors=type==='spreader'?[-1,1].map(s=>attach(machine,piece('Rotor · gallinaza',({box,rod})=>{
   rod(steel,0,-.644,0,0,.644,0,.114,12)
   for(let i=0;i<8;i++)box(iron,0,-.578+.146*i,0,i%2?.661:.101,.066,i%2?.101:.661,0,.139)
  }),s*.424,1.259,-1.559)):[]
  machine.userData.pose=(travel,time,working)=>{
   for(const w of wheels)w.rotation.x=travel/.459
   if(working)for(const rotor of rotors)rotor.rotation.y=Math.sign(rotor.position.x)*time*13
  }
 }
 if(type==='harvest'){
  const reel=attach(machine,piece('Molinete · siega',({rod})=>{
   rod(steel,-1.589,0,0,1.589,0,0,.04)
   for(let i=0;i<6;i++){
    const y=.358*cos(i*PI/3),z=.358*sin(i*PI/3)
    rod(black,-1.48,y,z,1.48,y,z,.027)
    for(const x of [-1.451,0,1.451])rod(steel,x,0,0,x,y,z,.024)
   }
  }),0,.807,.335)
  machine.userData.pose=travel=>{reel.rotation.x=travel/.345}
 }
 return machine
}
