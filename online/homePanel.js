import * as T from 'three'
import {homePlan,homePlans,cellError,garageCell,insideHome,homeKinds} from '../shared/homes.js'
import {furniture} from '../shared/furniture.js'
import {houseModel} from '../boleaHomes.js'
import {illustration} from './woodArt.js'
import {navigate} from '../gamepadMenu.js'

const number=n=>n.toLocaleString('es-ES')
export const floorTitle=n=>['Sótano','Planta baja','Primera planta','Segunda planta'][n+1]
const arrows=['↓','→','↑','←']
const total=homePlans.reduce((sum,t)=>sum+t.price,0)
const short={table:'Mesa',shelf:'Est.',showcase:'Vitr.',bed:'Cama',sofa:'Sofá'}

// La maqueta solo se renderiza al editar, girar o cambiar de tamaño.
function preview(parent,variant){
 const el=document.createElement('canvas')
 el.setAttribute('aria-label','Maqueta de la casa. Arrastra para girar.')
 parent.append(el)
 let renderer
 try{renderer=new T.WebGLRenderer({antialias:true,canvas:el,alpha:true})}
 catch{
  el.replaceWith('La vista 3D no está disponible en este dispositivo.')
  return {show(){},turn(){},dispose(){}}
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,120)
 const sun=new T.DirectionalLight(0xffe6c6,2.4)
 sun.position.set(6,12,8)
 scene.add(new T.HemisphereLight(0xfff8e9,0xc2b7a0,1.95),sun)
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75))
 let yaw=.56,drag,model,size,cut=false
 function draw(){
  const w=parent.clientWidth,h=parent.clientHeight
  if(!w||!h||!model)return
  const aspect=w/h,diag=Math.hypot(size.x,size.z)
  const range=Math.max(cut?(diag*.46+size.y*.24)*1.04:size.y*.56+diag*.245,diag*.53/aspect)
  renderer.setSize(w,h,false)
  camera.left=-range*aspect;camera.right=-camera.left;camera.top=range;camera.bottom=-range
  camera.updateProjectionMatrix()
  camera.position.set(30*Math.sin(yaw),cut?59:14,30*Math.cos(yaw))
  camera.lookAt(0,0,0)
  renderer.render(scene,camera)
 }
 const watch=new ResizeObserver(draw)
 watch.observe(parent)
 el.onpointerdown=e=>{drag={x:e.clientX,yaw};el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{if(drag){yaw=drag.yaw+(drag.x-e.clientX)/85;draw()}}
 el.onlostpointercapture=()=>{drag=null}
 function clear(){
  if(!model)return
  scene.remove(model)
  model.userData.dispose()
  model=null
 }
 return {
  show(level,items,floor=null){
   clear()
   if(cut!==(floor!==null))yaw=floor===null?.56:0
   cut=floor!==null
   model=houseModel(level,items,variant,floor)
   const box=new T.Box3().setFromObject(model)
   size=box.getSize(new T.Vector3())
   model.position.sub(box.getCenter(new T.Vector3()))
   scene.add(model)
   draw()
  },
  turn(dir){yaw+=dir*Math.PI/4;draw()},
  dispose(){watch.disconnect();clear();renderer.dispose();renderer.forceContextLoss()}
 }
}

export function homePanel(plot,p,{panel,status,request,finish,message}){
 const body=panel('Mi casa · '+plot.id,'Calle de la Bolea')
 body.className='boHome'
 body.innerHTML='<div class="boView"><div class="boScene"></div><div class="boTurn"><button aria-label="Girar a la izquierda">↶</button><span></span><button aria-label="Girar a la derecha">↷</button></div></div><div class="boDetails"></div>'
 const find=s=>body.querySelector(s),details=find('.boDetails'),title=find('.boTurn span')
 const card=preview(find('.boScene'),Number(plot.id.slice(1))-1)
 const buttons=body.querySelectorAll('.boTurn button')
 buttons[0].onclick=()=>card.turn(-1)
 buttons[1].onclick=()=>card.turn(1)
 let data,level,decor=false,floor=p.homeFloor??0,pending=false,confirm=false,chosen,source,kind,rot=0
 const alive=()=>body.isConnected&&body.closest('dialog[open]')
 body.onkeydown=e=>{
  const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.key]
  if(dir){e.preventDefault();navigate(body.closest('dialog'),dir)}
 }
 function add(parent,tag,style,text){
  const node=document.createElement(tag)
  if(style)node.className=style
  if(text!=null)node.textContent=text
  parent.append(node)
  return node
 }
 function button(el,text,fn,style='',disabled=false){
  const b=add(el,'button',style,text)
  b.disabled=disabled
  b.onclick=()=>{if(!pending)fn()}
  return b
 }
 function reset(){chosen=source=kind=null;rot=0;confirm=false}
 async function send(op,args={}){
  if(pending)return
  pending=true
  body.inert=true
  status(op==='info'?'Consultando la escritura…':'Guardando los cambios…')
  try{
   const r=await request({type:'house',plot:plot.id,op,rev:data?.home.rev,...args})
   if(!alive())return
   if(!r.home){status(r.error||'No se pudo leer la vivienda.',true);return}
   data=r
   if(!r.error&&op==='floor'){finish();message(floorTitle(floor));return}
   if(!level||op==='build')level=Math.min(homePlans.length,r.home.level+1)
   if(op==='build'&&!r.error)level=r.home.level
   reset()
   paint()
   if(r.error)status(r.error,true)
   else if(op==='build')status('Obra terminada · '+homePlan(r.home.level).name+' · Nivel '+r.home.level)
   else if(op==='store')status('Mueble devuelto al inventario.')
   else if(op!=='info')status('Decoración guardada en '+floorTitle(floor).toLowerCase()+'.')
  }catch{if(alive())status('Comprueba la conexión y vuelve a abrir la vivienda.',true)}
  finally{pending=false;body.inert=false}
 }
 function works(){
  const {home,coins,available,stone,listed}=data
  const plan=homePlan(level),next=level===home.level+1,built=level<=home.level
  const stages=add(details,'div','boSteps')
  for(const s of homePlans){
   const b=button(stages,s.level,()=>{level=s.level;confirm=false;paint()},s.level<=home.level?'boDone':'')
   b.dataset.level=s.level
   b.setAttribute('aria-pressed',String(level===s.level))
   b.title=s.name
  }
  title.textContent='Nivel '+level+' · '+plan.name
  add(details,'h3','',plan.name)
  add(details,'p','',plan.detail+' · '+Math.round(plan.width*plan.depth*plan.floors.length)+' m²')
  const cost=add(details,'div','boCost')
  for(const [name,n,balance] of [['Madera',plan.wood,available],['Piedra',plan.stone,stone],['Monedas',plan.price,coins]]){
   const item=add(cost,'div',balance<n&&!built?'boShort':'')
   add(item,'span','',name)
   add(item,'b','',number(n))
   add(item,'small','',balance<n&&!built?'Faltan '+number(n-balance):'Tienes '+number(balance))
  }
  if(confirm){
   const returned=home.items.filter(i=>cellError(level,i.floor,i.cell)).length
   add(details,'p','boWarn','Se descontarán los tres importes.'+(returned?' Al abrir el garaje, '+returned+' muebles volverán al inventario.':''))
   const actions=add(details,'div','boRow')
   button(actions,'Cancelar',()=>{confirm=false;paint()})
   button(actions,'Confirmar obra',()=>send('build',{level}),'vgPrimary').dataset.build='confirm'
  }else if(!listed&&next){
   button(details,level===1?'Construir mi casa':'Ampliar al nivel '+level,()=>{confirm=true;paint()},'vgPrimary boWide',
    available<plan.wood||stone<plan.stone||coins<plan.price).dataset.build='start'
  }else if(!listed&&home.level<10){
   button(details,'Ver siguiente obra · Nivel '+(home.level+1),()=>{level=home.level+1;paint()},'boWide')
  }
  add(details,'p','boFine','Se usa primero la leña de la mochila, después la del remolque cercano y la de tus leñeros y cobertizos. La piedra llega de la cantera.')
  status(listed?'Casa anunciada con los muebles. Retira el anuncio antes de hacer cambios.':
   built?'Nivel construido · '+home.level+' de 10':!next?'Primero construye el nivel '+(home.level+1)+'.':
   'Los diez niveles suman '+number(total)+' monedas, aparte del solar.')
  card.show(level,home.items)
 }
 function furnish(){
  const {home,wood,listed}=data,plan=homePlan(home.level)
  const floors=add(details,'div','boRow boFloors')
  for(const n of plan.floors){
   const b=button(floors,floorTitle(n),()=>{floor=n;chosen=null;paint()})
   b.setAttribute('aria-pressed',String(floor===n))
  }
  title.textContent=floorTitle(floor)+' · Nivel '+home.level
  const grid=add(details,'div','boGrid')
  grid.style.setProperty('--cols',plan.cols)
  grid.style.setProperty('--rows',plan.rows)
  const itemAt=cell=>home.items.find(m=>m.floor===floor&&m.cell===cell)
  for(let row=plan.rows-1;row>=0;row--)for(let col=-Math.floor(plan.cols/2);col<=Math.floor(plan.cols/2);col++){
   const cell=row*7+col+3,at=itemAt(cell),bay=garageCell(home.level,floor,col,row)
   const text=at?short[at.kind]+arrows[at.rot]:bay?row===1&&col===2?'P':'':col===0?row===0?'↑':'':'·'
   const b=button(grid,text,()=>{
    if(at){
     source=at;chosen=cell;kind=at.kind;rot=at.rot
    }else chosen=cell
    paint()
   },at?'boPlaced':bay?'boGarage':'',listed||!!cellError(home.level,floor,cell))
   b.setAttribute('aria-pressed',String(chosen===cell))
   b.dataset.cell=cell
   b.setAttribute('aria-label',(at?furniture[at.kind].name:bay?'Garaje':!col?'Paso':'Libre')+' · Fila '+(row+1)+' · Columna '+(col+Math.ceil(plan.cols/2)))
  }
  const moving=source&&(source.cell!==chosen||source.floor!==floor)
  const same=source&&!moving
  if(!listed&&!source){
   const list=add(details,'div','boPieces')
   for(const k of homeKinds){
    const b=button(list,'',()=>{kind=k;rot=0;paint()},'',!wood[k])
    b.dataset.kind=k
    b.innerHTML=illustration(k)+'<span>'+short[k]+' × '+wood[k]+'</span>'
    b.title=furniture[k].name
    b.setAttribute('aria-pressed',String(kind===k))
   }
  }
  if(kind&&!listed){
   const row=add(details,'div','boRow')
   button(row,'Girar '+arrows[rot],()=>{rot=(rot+1)%4;paint()})
   if(source)button(row,'Guardar',()=>send('store',{from:source.cell,fromFloor:source.floor}))
   button(row,'Cancelar',()=>{reset();paint()})
   button(row,source?(moving?'Mover':'Aplicar giro'):'Colocar',()=>send(source?'move':'place',
    {kind,from:source?.cell,fromFloor:source?.floor,cell:chosen,rot,floor}),'vgPrimary',
    chosen==null||same&&source.rot===rot)
  }
  if(!kind&&plan.floors.length>1){
   if(insideHome(p,plot,home.level)){
    if(floor!==(p.homeFloor??0))button(details,'Ir a '+floorTitle(floor).toLowerCase(),()=>send('floor',{floor}),'vgPrimary boWide')
   }else add(details,'p','boFine','Entra por la puerta para cambiar de planta a pie.')
  }
  status(listed?'Vivienda anunciada · Solo consulta':source?'Elige otro hueco o planta, gira el mueble o guárdalo.':
   kind?furniture[kind].name+' · Elige una casilla y pulsa Colocar.':
   'Entrada abajo ↑ · Elige un mueble de tu inventario o toca uno del plano.')
  const show=chosen!=null&&kind?home.items.filter(i=>i!==source).concat({kind,cell:chosen,floor,rot}):home.items
  card.show(home.level,show,floor)
 }
 function paint(){
  const focused=document.activeElement
  const before=Array.from(details.querySelectorAll('button')).indexOf(focused)
  const offset=details.scrollTop
  details.replaceChildren()
  const nav=add(details,'div','boRow boNav')
  const tab=(txt,v,disabled)=>button(nav,txt,()=>{decor=v;reset();paint()},'',disabled).setAttribute('aria-pressed',String(decor===v))
  tab('Obras · '+data.home.level+'/10',false)
  tab('Decorar y visitar',true,!data.home.level)
  if(decor)furnish()
  else works()
  details.scrollTop=offset
  if(before>=0)details.querySelectorAll('button')[before]?.focus({preventScroll:true})
 }
 send('info')
 return ()=>card.dispose()
}
