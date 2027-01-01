import {doorAt,homePlan} from '../shared/homes.js'
import {floorTitle} from './homePanel.js'

export function homeDoor(p,{dialog,panel,finish,message,request,status}){
 let busy=false,open,strip
 function prompt(){
  if(p.vehicle)return
  if(p.homeBell)return {bell:p.homeBell,text:p.homeBell.name+' llama a la puerta · Responder'}
  if(p.homeVisit)return {visit:p.homeVisit,text:'De visita · Cambiar de planta o salir'}
  if(p.homeWaiting)return {op:'cancel',text:'Esperando respuesta · Cancelar llamada'}
  const plot=doorAt(p)
  if(plot&&plot.id!==p.homePlot)return {op:'knock',text:'Llamar a la puerta · '+plot.id}
 }
 async function send(data){
  if(busy)return
  busy=true
  try{
   const r=await request({type:'door',...data})
   if(open&&dialog.open)finish()
   if(r.message||r.error)message(r.message||r.error)
  }catch{message('Comprueba la conexión e inténtalo de nuevo.')}
  finally{busy=false}
 }
 function button(el,text,data,primary=false){
  const b=document.createElement('button')
  b.textContent=text
  if(primary)b.className='vgPrimary'
  b.onclick=()=>send(data)
  el.append(b)
  return b
 }
 function answer(el,bell){
  const name=document.createElement('strong')
  name.textContent=bell.name+' llama a la puerta'
  el.append(name)
  button(el,'Abrir la puerta',{op:'answer',id:bell.id,accept:true},true)
  button(el,'Rechazar',{op:'answer',id:bell.id,accept:false})
 }
 function act(action){
  if(action.op)return send({op:action.op})
  const {bell,visit}=action
  const body=panel(bell?'Recibir visita':'De visita','La Bolea · '+(visit||bell.plot))
  dialog.querySelector('[data-help]').hidden=true
  body.className='boDoor'
  open=action
  if(bell){
   answer(body,bell)
   status('El permiso solo sirve para esta visita. Si sales de casa, tus visitas volverán a la puerta.')
  }else{
   for(const floor of homePlan(p.homes[visit].level).floors){
    const b=button(body,floorTitle(floor),{op:'floor',floor})
    if(floor===p.homeFloor){b.disabled=true;b.textContent+=' · Estás aquí'}
   }
   button(body,'Salir de casa',{op:'leave'},true)
   status('Zona segura. Si sales, tendrás que volver a llamar para entrar.')
  }
 }
 function update(){
  if(open&&!dialog.open)open=null
  if(open&&!busy&&(open.visit?open.visit!==p.homeVisit:open.bell.id!==p.homeBell?.id)){
   open=null
   finish()
  }
  // No interrumpas una obra o la colocación de un mueble al recibir una llamada.
  if(strip&&(!dialog.open||!strip.isConnected||strip.call!==p.homeBell?.id)){
   strip.remove()
   strip=null
  }
  if(!strip&&p.homeBell&&dialog.open&&dialog.querySelector('.boHome')){
   strip=document.createElement('aside')
   strip.className='boKnock'
   strip.call=p.homeBell.id
   answer(strip,p.homeBell)
   dialog.append(strip)
  }
 }
 return {prompt,act,update}
}
