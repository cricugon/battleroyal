import {Vector3} from 'three'
import {ground} from './world.js'
import {beacon} from './mowingField.js'
import {createWineScene} from './wineScene.js'
import {START,START_RADIUS,TITLE,atHome,atBartender,isFilm,lineAt} from './shared/wine.js'
import {atCounter,insideStore,storePoint} from './shared/superM.js'
import {insideEstanco,estancoPoint,atEstancoCounter} from './shared/estanco.js'
import {barPoint,bartenderName} from './shared/barNuevo.js'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const pin=(point,label,kind='load')=>({...point,label,mission:'wine',kind})
const home=pin(START,TITLE,'start'),busy=pin(START,'Echato está ocupado','busy')
const delivery=pin(START,'Entregar la arroba','return')
const supermarket=pin(storePoint(0,.35),'Súper M'),tobacco=pin(estancoPoint(0,.35),'Estanco')
const tillM=pin(storePoint(-.33,-2.82),'Tendero'),tillE=pin(estancoPoint(-.02,-1.7),'Estanquero')
const bar=pin(barPoint(0,.23),'Bar Nuevo'),keeper=pin(barPoint(-.17,-3.55),bartenderName)
const places={intro:'Cubillico',outro:'Cubillico',super:'Súper M',estanco:'Estanco',saving:'Cubillico'}

export function createWineView(scene){
 const movie=createWineScene(scene)
 const lights=[beacon(),beacon()]
 const up=new Vector3(0,1,0),{x,z}=START
 const slope=new Vector3(ground(x-1,z)-ground(x+1,z),2,ground(x,z-1)-ground(x,z+1)).normalize()
 for(const b of lights)scene.add(b.group,b.diamond)
 function mark(b,p,q,now){
  const show=!!q&&distance(p,q)<125
  b.group.visible=b.diamond.visible=show
  if(!show)return
  const house=q===home||q===busy||q===delivery
  const atDesk=q===tillM||q===tillE||q===keeper
  b.update(q,q.kind,now,house?START_RADIUS:atDesk?.55:.86)
  b.group.quaternion.setFromUnitVectors(up,house?slope:up)
  b.diamond.visible=distance(p,q)>(house?2.45:3.3)
  if(!house){
   b.group.scale.y=.56
   b.diamond.position.y-=.53
  }
 }
 function hide(){
  movie.hide()
  for(const b of lights)b.group.visible=b.diamond.visible=false
 }
 hide()
 function paint(p,m,playing,now){
  const active=m?.kind==='wine'
  const state=active?m.phase:null
  const waiting=state==='saving'
  const film=active&&(isFilm(state)||state==='choice'||waiting)
  if(!film||waiting)movie.hide()
  const near=!m&&p.wineEligible&&atHome(p)
  let point,other,line='',prompt='',action
  if(!m&&p.wineEligible){
   point=p.wineBusy?busy:home
   if(near){
    line=p.wineBusy?'Echato ya ha mandado a alguien a por vino.':'Echato quiere pedirte un favor.'
    if(!p.wineBusy){action='wineStart';prompt='Empezar misión'}
   }
  }else if(state==='shops'){
   if(!m.estanco)point=insideEstanco(p)?tillE:tobacco
   if(!m.super){
    const target=insideStore(p)?tillM:supermarket
    if(!point||distance(p,target)<distance(p,point)){other=point;point=target}
    else other=target
   }
   line=other?'Pregunta por una arroba de vino en el Estanco y en Súper M.':
    m.super?'Pregunta por el vino en el Estanco de la calle Mayor.':'Pregunta por el vino en Súper M, en Huertas.'
   if(!m.estanco&&atEstancoCounter(p)||!m.super&&atCounter(p)){
    if(p.storeBusy)line='El tendero está ocupado. Espera tu turno.'
    else{action='wineTalk';prompt='Pedir una arroba de vino'}
   }
  }else if(state==='bar'){
   point=bar
   line='Entra al Bar Nuevo por la N-322. Tienes un pase para este encargo.'
  }else if(state==='talk'){
   point=keeper
   line='Habla con el tabernero en la barra antes de salir.'
   if(atBartender(p)){action='wineTalk';prompt='Hablar con el tabernero'}
  }else if(state==='return'){
   point=delivery
   line='Sube la caja de vino a casa de Echato, en lo alto de Cubillico.'
   if(atHome(p)){action='wineTalk';prompt='Entregar el vino'}
  }
  p.wineMarker=point
  p.wineOther=other
  mark(lights[0],p,point,now)
  mark(lights[1],p,other,now)
  if(active&&point&&!prompt&&distance(p,point)>=4)line+='  '+Math.round(distance(p,point))+' m'
  return {near,film,locked:waiting||state==='choice',action,prompt,line}
 }
 function shot(m,age){
  const waiting=m.phase==='saving'
  const line=waiting?{speaker:'',text:'Guardando la entrega…',start:0}:lineAt(m,age)
  return {view:waiting?null:movie.update(m,age,line),line,where:places[m.phase]||'Bar Nuevo'}
 }
 const aside=(m,now)=>m.phase==='bar'&&now-m.since<5900&&m.super&&m.estanco?
  {speaker:'Tú',text:'¿Y si miro en el Bar Nuevo?',age:Math.max(0,now-m.since)}:null
 return {paint,shot,hide,aside,title:TITLE}
}
