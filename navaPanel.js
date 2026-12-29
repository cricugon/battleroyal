import {cropChoices,cropStage,PASS_MS,cereals} from './shared/navaCrops.js'
import {atEntry} from './shared/vegaTravel.js'

function option(body,title,detail,click){
 const button=document.createElement('button')
 const strong=document.createElement('strong'),small=document.createElement('span')
 strong.textContent=title
 small.textContent=detail
 button.append(strong,small)
 button.onclick=click
 body.append(button)
}
export function destinations(body,p,travel){
 body.className='navaOptions'
 if(atEntry(p)){
  option(body,'Robledo','Volver al camino del cementerio',()=>travel('town'))
  option(body,'La Nava','Entrar por el extremo de la Vega',()=>travel('navaEnd'))
 }else{
  option(body,'La Nava','Secanos de Jules · Camino de las veinte parcelas',()=>travel('nava'))
  option(body,'La Vega','Viaje directo · Sin pasar por la Nava',()=>travel('vega'))
 }
}

export function workSecano(plot,p,{panel,request,finish,status,message,now}){
 const body=panel('Parcela '+plot.id,'La Nava · '+(plot.area/10000).toLocaleString('es-ES')+' ha')
 body.className='navaOptions'
 const stage={fallow:'Tierra por labrar',plowed:'Tierra labrada',sown:'Siembra sin abonar',fed:'Cereal creciendo',harvestable:'Cereal maduro'}
 function paint(){
  if(!body.isConnected||!body.closest('dialog[open]'))return
  const f=p.navaFields?.[plot.id],time=now()
  if(!f)return status('Cargando parcela…')
  const h=document.createElement('h3')
  h.textContent=[cereals[f.cereal]?.name,stage[cropStage(f,time)]].filter(Boolean).join(' · ')
  body.replaceChildren(h)
  const choices=cropChoices(plot,f,time)
  if(!choices.length){
   const working=f.since+PASS_MS>time
   status(working?'Tractor trabajando · '+Math.ceil((f.since+PASS_MS-time)/1000)+' s':
    'Faltan '+Math.ceil((f.readyAt-time)/60000)+' min para la cosecha.')
   setTimeout(paint,1000)
   return
  }
  status('Elige una labor. Los precios corresponden a toda la parcela.')
  for(const c of choices){
   const money=c.amount?(c.amount>0?' +':' −')+Math.abs(c.amount)+' monedas':' Gratis'
   option(body,c.label+' ·'+money,c.hint??(c.action==='plow'?'Preparar el terreno para la siembra':'Después tendrás que volver a labrar.'),async()=>{
    body.inert=true
    status('Preparando el tractor…')
    try{
     const r=await request({type:'navaField',plot:plot.id,action:c.action,choice:c.choice,rev:f.rev})
     if(r.field)p.navaFields[plot.id]=r.field
     if(!body.isConnected||!body.closest('dialog[open]'))return
     if(r.error)return status(r.error,true)
     finish()
     message(c.label+' ·'+money)
    }catch{if(body.isConnected)status('No se pudo confirmar la labor. Revisa la parcela.',true)}
    finally{body.inert=false}
   })
  }
 }
 paint()
}
