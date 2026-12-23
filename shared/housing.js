import {levels,point,local,siteFloor} from './obra.js'

export const TITLE='Tu primera ¿vivienda?'
export const PRICE=100
export const FLATS=['bajo','primero','segundo','tercero'].flatMap(floor=>['A','B'].map(letter=>floor+' '+letter))
export const randomFlat=()=>FLATS[Math.floor(Math.random()*FLATS.length)]

export const START={x:108,z:-836,y:39.6668,yaw:-2.646}
const [x,z]=point(4,4.6)
export const ROOF={x,z,y:levels[levels.length-1]}
export const START_RADIUS=2.1,ROOF_RADIUS=1.35
const onFoot=p=>!p.dead&&!p.vehicle&&!p.vault&&!p.crossing&&!p.jump&&!p.vy&&!p.tunnel
export const atPatio=p=>onFoot(p)&&p.deck==null&&Math.hypot(p.x-START.x,p.z-START.z)<=START_RADIUS&&Math.abs(p.y-START.y)<.65
export const canStartHousing=p=>!p.housingReserved&&atPatio(p)
export function onRoof(p){
 if(!onFoot(p)||p.deck!==ROOF.y||Math.abs(p.y-ROOF.y)>.03)return false
 const [u,v]=local(p.x,p.z)
 return u>=2.45&&u<=13.06&&v>=.94&&v<=6.92&&siteFloor(p.x,p.z,p.y,0)===ROOF.y
}

// Diez caracteres por segundo y al menos dos segundos con la frase entera.
function sequence(lines){
 let t=0
 return lines.map(text=>{
  const start=t
  t+=Math.ceil(text.length/5)/2+2.5
  return [start,t,text]
 })
}
export const dialogue={
 intro:sequence([
  'Tranquilo, llevo tiempo observándote.',
  'He visto que saltas y entras y sales como quieres de mi casa.\nNo me importa.',
  'Sé que tú no eres como esos vándalos que están continuamente\nsubiendo al ático para Dios sepa qué perrerías.',
  'Tengo una propuesta que hacerte.',
  'Sube al edificio y observa las maravillosas vistas primero.'
 ]),
 panorama:[[0,4.8,'']],
 offer:sequence([
  'Como habrás podido observar, estamos hablando de la mejor\ncasa del pueblo después de la mía.',
  'Yo ya no estoy para estos trotes, pero un chaval joven como tú\nseguro que podría terminar esa obra',
  'y quedarse una de las nueve viviendas del edificio.',
  'El ático me lo quedaría yo, porque no queremos\nque ningún indeseable se nos meta ahí.',
  'Pero tú podrías quedarte, por ejemplo, el {vivienda}.',
  'Sí, ese piso sin duda es el ideal para ti.',
  'Ahora mismo hay mucha demanda en este pueblo.\nCada vez veo más jóvenes deambulando',
  'y no van a tardar en quitármelos de las manos.\nNo hay para todos, está claro.',
  'Si estás interesado, tan solo por 100 monedas\npuedo reservarte tu piso',
  'y te avisaría en cuanto terminemos la obra.'
 ]),
 accept:sequence([
  'Claro que sí, con gente valiente como tú se arregla el mundo.',
  'Vete tranquilo, que ya te llamaré cuando tu piso esté listo.'
 ]),
 decline:sequence([
  'Bueno, allá tú. No van a tardar en comprármelos.\nAquí sigo si te interesa.'
 ])
}
export const duration=phase=>dialogue[phase]?.at(-1)[1]*1000
export const isFilm=phase=>Object.hasOwn(dialogue,phase)
export const inConversation=phase=>phase==='choice'||phase==='saving'

export function beginHousing(now,flat=randomFlat()){
 return {kind:'housing',phase:'intro',started:now,since:now,flat}
}
export function changePhase(m,phase,now){
 m.phase=phase
 m.since=now
 delete m.skip
 delete m.error
}
export function skipHousing(m){
 if(isFilm(m.phase))m.skip=true
}

export function advanceHousing(m,now,p){
 if(m.phase==='climb'){
  if(onRoof(p))changePhase(m,'panorama',now)
 }else if(m.phase==='return'){
  if(atPatio(p))changePhase(m,'offer',now)
 }else if(isFilm(m.phase)&&(m.skip||now-m.since>=duration(m.phase))){
  switch(m.phase){
   case 'intro':return changePhase(m,'climb',now)
   case 'panorama':return changePhase(m,'return',now)
   case 'offer':return changePhase(m,'choice',now)
   case 'accept':case 'decline':{
    const pay=m.phase==='accept'
    changePhase(m,'saving',now)
    return pay?'pay':'reject'
   }
  }
 }
}
