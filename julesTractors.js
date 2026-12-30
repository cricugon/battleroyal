import * as T from 'three'
import {piece,attach} from './corderoModel.js'

const steel=0x535960,dark=0x242a31,iron=0xa7acac,cream=0xe6e1cc,amber=0xfda420
const glass=new T.MeshStandardMaterial({color:0x7ab5c5,roughness:.2,metalness:.16,
 transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})

// Los tres modelos comparten el enganche, la columna de dirección y la
// posición de las manos. El capó, la cabina y los ejes son específicos.
export const farmTractors={
 sierra:{paint:0xc03626,rim:0xe9dfca,front:.409,rear:.739},
 vega:{paint:0x1962ad,rim:0xcdced1,front:.527,rear:.76},
 nava:{paint:0x378032,rim:0xf5bd20,front:.623,rear:.837}
}

function bonnet({box,rod,part},model,paint,rim){
 const classic=model==='sierra',large=model==='nava'
 const z=classic?1.812:large?2.185:1.961
 const x=classic?.373:large?.559:.476
 // Capó corto con morro redondeado y faros de cazoleta en el Sierra.
 if(classic){
  box(paint,0,1.261,.982,.746,.564,1.673,.129)
  box(dark,0,1.163,z,.619,.492,.048,.024)
  for(let i=-5;i<=5;i++)box(iron,i*.052,1.157,z+.029,.019,.454,.022)
  for(const s of [-1,1]){
   rod(steel,.28*s,1.213,z-.22,.491*s,1.213,z-.22,.033)
   rod(paint,.466*s,1.276,z-.308,.466*s,1.276,z-.171,.106,12)
   rod(cream,.466*s,1.276,z-.173,.466*s,1.276,z-.15,.088,12)
   for(let i=0;i<5;i++)rod(steel,s*.292,.762,.546+.187*i,s*.382,1.084,.431+.187*i,.041)
  }
  rod(steel,.235,1.488,.748,.235,2.079,.748,.046)
  rod(dark,.235,2.079,.748,.235,2.128,.748,.099,12)
 }else{
  // El Vega tiene frontal alto y cuadrado. El Nava lleva el radiador
  // adelantado, un capó inclinado y dos grupos ópticos en ángulo.
  box(paint,0,1.31,z/2+.102,2*x,.69,z-.18,large?.123:.047,large?.165:.036)
  box(dark,0,1.187,z,x*1.77,.572,.103,.057)
  for(let j=0;j<9;j++)box(steel,0,.957+j*.048,z+.051,x*1.656,.012,.014)
  for(const s of [-1,1]){
   const angle=large?.223*s:0
   for(const [color,y,w,h,d] of [[dark,1.418,.403,.145,.058],[cream,1.431,.321,.083,.073]]){
    part(new T.BoxGeometry(w,h,d).rotateZ(angle),color,s*x*.463,y,z+.077)
   }
   box(steel,s*x,1.205,.935,.02,.319,.863)
   for(let j=0;j<8;j++)box(dark,s*(x+.016),1.201,.568+.105*j,.017,.278,.043,0,.28)
   if(large){
    box(paint,s*.913,1.31,1.234,.485,.08,.834,.03)
    box(paint,s*.913,1.172,.719,.482,.069,.365,.027,-.86)
   }
  }
 }
 for(const s of [-1,1]){
  box(rim,s*x,1.414,1.014,.018,.052,z-.45,0,large?.147:.02)
  for(let i=0;i<3;i++)box(steel,s*.376,.752,.517+i*.181,.097,.28,.112)
 }
 const width=large?6:classic?2:4
 box(dark,0,.682,z+.115,.879,.186,.33)
 for(let i=-width;i<=width;i++)box(steel,i*.099,.627,z+.236,.083,.351,.364,.02)
}

function cabin({box,rod},model,paint,rim){
 const modern=model==='nava',open=model==='sierra'
 const w=modern?.837:.679,top=modern?2.911:2.732
 for(const s of [-1,1]){
  rod(dark,s*w,1.1,-1.301,s*w,top,-1.386,.053)
  if(open){
   rod(steel,s*w,1.273,-1.313,s*.856,1.613,-1.183,.041)
   rod(steel,s*.582,1.063,.237,s*.582,1.553,.237,.026)
   rod(steel,s*.582,1.553,.237,s*.582,1.518,-.029,.026)
  }else{
   const forward=modern?-.106:.117
   rod(dark,s*w,1.063,.343,s*w,top,forward,.047)
   rod(dark,s*w,1.557,-1.326,s*w,1.557,.253,.03)
   rod(dark,s*w,1.115,-.649,s*w,top,-.732,.037)
   rod(steel,s*w,2.616,forward+.028,s*1.174,2.588,.299,.025)
   box(dark,s*1.184,2.477,.275,.185,.334,.084,.037)
   box(iron,s*1.184,2.48,.232,.151,.278,.013)
   box(steel,s*(w+.037),1.682,-.492,.051,.035,.223,.012)
   for(const z of [-1.52,.263])for(let i=0;i<=(modern?1:0);i++){
    const x=s*(w-.083-.247*i)
    box(dark,x,top-.041,z,.219,.146,.119,.022)
    box(cream,x,top-.041,z+Math.sign(z)*.062,.172,.095,.014)
   }
  }
 }
 if(open)rod(dark,-w,top,-1.386,w,top,-1.386,.067)
 else{
  box(modern?paint:cream,0,top+.098,-.642,w*2+.317,.191,2.082,.071)
  box(modern?dark:paint,0,top+.014,-.66,w*2+.245,.086,2.009)
  // Limpiaparabrisas.
  rod(dark,0,1.52,.315,.364,2.262,modern?.091:.213,.015)
  if(modern){
   rod(steel,-w,top+.16,-1.15,-w-.078,top+.567,-1.172,.009)
   box(rim,0,top+.255,-.188,.427,.141,.327,.066)
   box(dark,0,top+.194,-.188,.45,.05,.35)
  }else{
   // Vega 105. Claraboya ahumada, nervios del techo y asas de acceso.
   box(dark,0,top+.191,-.497,.997,.081,.838,.039)
   box(0x386479,0,top+.23,-.497,.884,.04,.728,.018)
   for(const s of [-1,1]){
    box(paint,.631*s,top+.19,-.517,.097,.057,1.395,.025)
    rod(iron,.695*s,1.14,.229,.807*s,1.264,.178,.025)
    rod(iron,.807*s,1.264,.178,.807*s,1.981,.087,.025)
    rod(iron,.807*s,1.981,.087,.695*s,2.07,.108,.025)
   }
   for(let i=0;i<4;i++)box(steel,0,top+.201,-1.076-.084*i,.834,.03,.044)
   box(dark,0,top+.061,-1.684,.694,.091,.028)
   box(0xed4824,0,top+.063,-1.701,.592,.048,.019)
   // Receptor en el techo, dos altavoces y antena flexible.
   box(dark,0,top-.084,-.086,1.258,.161,.283,.03)
   box(0x72e0df,0,top-.084,-.232,.244,.056,.017)
   for(const s of [-1,1]){
    rod(amber,.171*s,top-.084,-.229,.171*s,top-.084,-.251,.036)
    for(let i=-1;i<2;i++)box(steel,.432*s,top-.084+.036*i,-.229,.246,.013,.017)
   }
   rod(dark,-w,top+.18,-1.336,-w,top+.282,-1.336,.067)
   rod(dark,-w,top+.28,-1.336,-w-.105,top+.874,-1.533,.016)
  }
 }
 for(const sign of modern?[-1,1]:[1]){
  const y=top+(open?.034:.187)
  rod(dark,w*.93*sign,y,-1.32,w*.93*sign,y+.087,-1.32,.102,10)
  rod(amber,w*.93*sign,y+.083,-1.32,w*.93*sign,y+.217,-1.32,.081,10)
 }
}

export function farmChassis(model,enamel){
 const {paint,rim,front,rear}=farmTractors[model]
 const modern=model==='nava',classic=model==='sierra'
 const body=piece('Carrocería · '+model,kit=>{
  const {box,rod}=kit
  box(steel,0,.716,-.014,.682,.397,3.349,.06)
  rod(dark,-.887,front,1.18,.887,front,1.18,.103)
  rod(steel,-.935,rear,-1.082,.935,rear,-1.082,.151)
  bonnet(kit,model,paint,rim)
  cabin(kit,model,paint,rim)
  // Depósito, escapes, plataforma, asiento y respaldo.
  const offset=modern?-.578:classic?-.253:-.479
  const exhaust=classic?.593:.403
  rod(dark,offset,1.237,exhaust,offset,2.583,exhaust,.054)
  rod(steel,offset,1.61,exhaust,offset,2.294,exhaust,modern?.113:.078)
  rod(dark,offset,2.577,exhaust,offset,2.689,exhaust+.094,.054)
  box(steel,0,1.016,-.562,1.416,.122,1.768)
  box(dark,0,1.485,-.014,.711,.207,.335,.04,.143)
  rod(steel,.157,1.39,-.034,.157,1.83,-.378,.037)
  box(steel,.157,1.236,-.825,.309,.359,.37)
  box(0x413c35,.157,1.394,-.778,.54,.143,.465,.054)
  box(0x413c35,.157,1.72,-1.029,.526,.558,.107,.04,.126)
  box(0x82725c,.157,1.751,-.968,.423,.389,.046,.017,.127)
  box(dark,-.412,1.223,-.738,.339,.322,.777,.062)
  for(let i=0;i<3;i++)rod(i===1?amber:steel,-.375,1.386,-.591+.092*i,-.353,1.537,-.573+.092*i,.023)
  for(const s of [-1,1]){
   // Guardabarros, luces, escalera y brazos inferiores del tripuntal.
   const height=2*rear+.08
   box(paint,.948*s,height,-1.085,.572,.094,1.186,.038)
   for(const d of [-1,1])box(paint,.948*s,height-.165,-1.085+d*.731,.571,.096,.477,.02,d*.931)
   box(dark,.964*s,height+.053,-1.59,.37,.122,.134)
   box(0xdf3423,.914*s,height+.062,-1.658,.222,.078,.016)
   box(amber,1.067*s,height+.062,-1.658,.083,.078,.016)
   for(let j=0;j<3;j++){
    box(steel,(.935-.066*j)*s,.367+.228*j,.036,.255,.041,.44)
    for(let i=-1;i<=1;i++)box(dark,(.935-.066*j)*s,.388+.228*j,.036+i*.108,.179,.01,.036)
   }
   rod(steel,s*.932,.366,-.092,s*.699,1.088,-.092,.029)
   rod(steel,s*.37,.52,-1.431,s*.57,.417,-2.015,.042)
   rod(iron,s*.557,.41,-1.945,s*.41,1.006,-1.4,.036)
  }
  box(steel,0,.448,-1.914,1.134,.064,.117)
 },enamel)
 if(!classic){
  const w=modern?.837:.679,top=modern?2.911:2.732
  const windows=piece('Cristales · '+model,({box})=>{
   // Los paños se dejan a la altura de los guardabarros.
   const h=top-1.566
   box(cream,0,1.55+h*.5,modern?.065:.189,2*w,h,.01,0,modern?-.236:-.136)
   box(cream,0,1.55+h*.5,-1.347,2*w,h,.01,0,-.045)
   for(const s of [-1,1])box(cream,w*s,1.55+h*.5,-.609,.011,h,modern?1.427:1.551)
  },glass)
  windows.castShadow=false
  attach(body,windows)
 }
 return body
}
