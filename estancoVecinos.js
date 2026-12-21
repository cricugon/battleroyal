import {lod,tint} from './geometry.js'
import {baseboard,reveal,skipFinish,tileLip} from './exteriors.js'
import {ground,prng,rand} from './world.js'

const iron=0x262323,cream=0xe7d8c4
function floor(f,u){
 const [x,y,z]=f.pt(u,0,.15)
 return ground(x,z)-y+.114
}

function bars({box,plane},x,y,w,h,d){
 const n=Math.ceil(w/.137)
 box(x,y+h,d,w+.036,.032,.036,iron)
 box(x,y+.045,d,w+.036,.029,.036,iron)
 lod(1)
 for(let i=0;i<=n;i++)plane(x+w*(i/n-.5),y+h/2,d+.014,.021,h,iron)
 plane(x,y+h*.38,d+.017,w,.023,iron)
 lod(0)
}

function vent(f,x){
 const y=floor(f,x)+.36
 f.plane(x,y,.043,.471,.231,cream)
 f.plane(x,y,.051,.43,.19,iron)
 lod(1)
 for(let i=-1;i<=1;i++)f.plane(x,y+.047*i,.063,.428,.016,0x686460)
 lod(0)
}

function opening(f,x,y,w,h,kind){
 const {plane,box,rod}=f,door=kind==='door',bal=kind==='balcony'
 reveal(f,x,y,w,h,.106,.08,0xcb9b78)
 box(x,y+h+.081,.064,w+.43,.162,.148,0x804526,true)
 for(const s of [-1,1]){
  const u=x+s*(w/2+.088)
  box(u,y+h/2,.055,.176,h,.105,0xd7b497,true)
  lod(1)
  const n=Math.round(h/.068)
  for(let i=0;i<n;i++)plane(u,y+h*(i+.5)/n,.112,.174,h/n-.011,i%3?0xb57653:0xa36147)
  lod(0)
 }
 box(x,y-.035,.095,w+.28,.068,.216,cream)
 if(door){
  plane(x,y+h/2,.057,w-.05,h-.04,0x78442d)
  lod(1)
  for(let i=1;i<9;i++)plane(x+w*(i/9-.5),y+h/2,.064,.008,h-.044,0x572e20)
  rod(x,y+1,.057,x,y+1,.137,.051,0xcba25f,9,.036)
  lod(0)
 }else{
  plane(x,y+h/2,.061,w-.048,h-.051,0x6a4836,'shutter',1.29)
  if(bal){
   box(x,y-.065,.21,w+.37,.12,.536,0xb99781)
   for(const s of [-1,1])box(x+s*(w/2+.12),y+.92,.265,.032,.039,.452,iron)
   bars(f,x,y,w+.24,.92,.477)
  }else bars(f,x,y,w,kind==='upper'?.31:h,.122)
 }
}

function stoneHouse(f,L,H){
 // Las aberturas de abajo siguen la cuesta, las de arriba comparten dintel.
 const door=-L+1.38,second=-L+10.17
 for(const x of [door,second])opening(f,x,floor(f,x),1.03,2.24,'door')
 for(const d of [4.39,7.37,13.23,16.56]){
  const x=d-L
  opening(f,x,floor(f,x)+1.08,1.43,1.19,'window')
  vent(f,x-1.42)
 }
 for(const d of [1.38,4.39,7.37,13.23,16.56])opening(f,d-L,H-1.96,1.05,1.25,'upper')
 opening(f,second,H-2.67,1.32,1.96,'balcony')
 const {rod,box}=f,drain=-L+.117,brown=0x5b3928
 rod(drain,floor(f,drain)-.13,.089,drain,H-.41,.089,.057,brown)
 rod(drain,H-.41,.089,drain,H-.18,.246,.058,brown)
 rod(-L,H-.18,.246,L,H-.18,.246,.075,brown)
 // Luminaria mural junto a la bajante del estanco.
 const u=-L+.47,y=floor(f,u)+4.22
 box(u,y,.061,.142,.32,.13,iron)
 rod(u,y,.11,u,y+.265,.713,.029,0x666665)
 rod(u,y+.265,.713,u,y+.285,1.08,.031,0x666665)
 box(u,y+.278,1.21,.253,.123,.493,0x737776)
 box(u,y+.205,1.21,.212,.05,.402,0xe5e2ce)
 lod(1)
 for(let k=0;k<2;k++)rod(-L,H-.32-k*.053,.076,L,H-.32-k*.053,.076,.013,iron,4)
 lod(0)
}

function whiteHouse(f,L,H,a,b){
 baseboard(f,L,a,b,.89,0xb7afac,'stone')
 const {box,plane}=f
 const garage=-L+2.01,y=floor(f,garage)-.13
 reveal(f,garage,y,3.23,2.31,.119)
 plane(garage,y+1.155,.061,3.19,2.285,0x762c34,'sheetMetal',2.24)
 box(garage,y+1.155,.081,.033,2.29,.033,0x451c25)
 const door=-.17,v=floor(f,door)
 reveal(f,door,v,1.07,2.28,.114)
 plane(door,v+1.14,.051,1.03,2.26,0x673029,'sheetMetal',1.93)
 vent(f,L-.91)
 const win=L-2.52,Y=floor(f,win)+.93
 reveal(f,win,Y,1.53,1.37,.11)
 plane(win,Y+.684,.065,1.5,1.34,0x84766d,'shutter',1.4)
 bars(f,win,Y,1.53,1.37,.144)
 for(const x of [garage,win]){
  const h=H-2.31,w=x===win?1.55:2.13
  reveal(f,x,h,w,1.89,.113)
  plane(x,h+.945,.055,w-.039,1.85,0xafa398,'shutter',1.4)
  box(x,h-.064,.193,w+.47,.128,.533,0xe5ded5)
  bars(f,x,h,w+.37,.86,.436)
  for(const s of [-1,1])box(x+s*(w+.37)/2,h+.86,.218,.027,.037,.433,iron)
 }
}

export function vecinosMayor(i,j,f,L,H,a,b,tile){
 const stone=i===319&&j===0
 if(!stone&&!(i===251&&j===8))return false
 // Conservar los dos generadores del resto de casas y aleros.
 for(let k=0;k<(stone?61:41);k++)rand()
 skipFinish(stone?86:47)
 if(stone)stoneHouse(f,L,H)
 else whiteHouse(f,L,H,a,b)
 f.box(0,H-.096,.083,L*2,.158,.22,stone?0x946546:0xe9ddd4,true)
 f.box(0,H-.034,.113,L*2,.064,.266,tint(tile,.66),true)
 lod(1)
 tileLip(f,L*2,H,tile,false,prng(i*29+j))
 lod(0)
 return true
}
