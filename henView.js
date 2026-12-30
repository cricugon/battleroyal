import {coopAt,stationAt,stationNames} from './shared/henVisit.js'
import {TITLE} from './shared/henLesson.js'
import {HEN_LIMIT} from './shared/henCare.js'

const ha=area=>(area/10000).toLocaleString('es-ES',{maximumFractionDigits:4})+' ha'
export function createCoopVisit(p,{request,message,now}){
 const bar=document.createElement('div')
 bar.id='coopStatus'
 bar.hidden=true
 bar.innerHTML='<strong></strong><span></span><small></small>'
 document.getElementById('hud').append(bar)
 let visit,action
 function show(title,tasks='',detail=''){
  for(const [i,s] of [title,tasks,detail].entries()){
   const node=bar.children[i]
   if(node.textContent!==s)node.textContent=s
  }
 }
 function update(v,r){
  const c=r?.coops?.find(row=>row.plot===v.plot&&row.cell===v.cell)
  v.data=c?{...c,woodRev:r.woodRev,feed:r.feed,stock:r.stock}:null
  v.retry=now()+(c?20000:3500)
  v.error=r?.error
  v.pending=false
  if(!c){
   show('Gallinero · '+v.plot,v.error||'Consultando los cuidados…')
   return
  }
  const header='Gallinas '+c.count+'/'+HEN_LIMIT+' · '+c.eggs+(c.eggs===1?' huevo':' huevos')+' en el nido'
  const food=c.mask&1?'Pienso ✓':r.feed<c.needFeed?'Falta pienso · '+r.feed+'/'+c.needFeed:'Pienso a la izquierda × '+c.needFeed
  const water=c.mask&2?'Agua ✓':'Agua a la derecha'
  const care=c.count?food+' · '+water:'Compra gallinas en el árbol de Axel'
  const note=c.lost?'Bajas por falta de cuidados · '+c.lost:c.missed?'Días sin atender · '+c.missed+'/4':
   c.eggs?'Recoge los huevos bajo techo':c.count?'Gallinaza en la Nava · '+ha(r.stock):''
  show(header,care,note)
 }
 async function send(v,q){
  v.pending=true
  let r
  try{r=await request({type:'hens',...q})}catch{}
  if(v===visit)update(v,r)
  if(q.action!=='care')return
  if(!r||r.error)return message(r?.error||'Comprueba el gallinero antes de repetir la tarea.')
  if(r.collected)return message('Huevos recogidos × '+r.collected+' · Véndelos en Súper M o el estanco.')
  if(r.produced)return message('Cuidados completos · Gallinaza para '+ha(r.produced)+' en la Nava.')
  message(q.index===0?'Ya tienen pienso.':'Agua renovada.')
 }
 function paint(plot,position){
  const b=plot&&coopAt(p.cabins?.[plot],position)
  bar.hidden=!b
  action=null
  if(!b){visit=null;return}
  if(!p.hensDone){
   show('Gallinero · '+plot,'Completa «'+TITLE+'» con Axel en el parque de Angelón.')
   return
  }
  if(visit?.plot!==plot||visit.cell!==b.cell||visit.rot!==b.rot){
   visit={plot,cell:b.cell,rot:b.rot,retry:0}
   show('Gallinero · '+plot,'Consultando los cuidados…')
  }
  if(!visit.pending&&now()>=visit.retry)send(visit,{action:'info'})
  const c=visit.data
  if(!c||visit.pending)return
  const index=stationAt(b,position)
  if(index<0||(index===2?!c.eggs:!c.count||(c.mask&(1<<index))))return
  action={action:'care',plot,cell:b.cell,rev:c.rev,woodRev:c.woodRev,index}
  return stationNames[index]+(index===2?' × '+c.eggs:'')
 }
 function act(){
  if(visit&&!visit.pending&&action)send(visit,action)
 }
 return {paint,act}
}
