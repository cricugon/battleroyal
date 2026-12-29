import {plotAt} from '../shared/vega.js'
import {CAPACITY} from '../shared/catalog.js'
import {furniture,SHED_KG,woodStock} from '../shared/woodStore.js'
import {placementPlan,planImage,footprintImage} from './woodPlan.js'
import {illustration} from './woodArt.js'

const number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
const kg=n=>number.format(n)+' kg'
const coordinates=(plot,cell)=>'Fila '+(Math.floor(cell/plot.cols)+1)+' · Columna '+(cell%plot.cols+1)
const moves={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0]}
const choices=['deposit','withdraw']
const titles={deposit:'Guardar',withdraw:'Sacar'}

export function transferLimit(storage,op,item){
 const deposit=op==='deposit'
 const carried=item.id!=='logs'&&!/^(seed|produce)-/.test(item.id)
 if(deposit?!storage.capacity:!carried)return item.count
 const left=deposit?storage.capacity-storage.kg:CAPACITY-storage.bagKg
 return Math.max(0,Math.min(item.count,Math.floor((left+1e-6)/item.weight)))
}

export function createWoodWorkshop(p,{request,enter,resume,message,changed,tools}){
 const dialog=document.createElement('dialog')
 dialog.id='woodWorkshop'
 dialog.setAttribute('aria-labelledby','wdTitle')
 dialog.innerHTML=`<header><div><small></small><h2 id="wdTitle"></h2></div>
  <button class="wdClose" aria-label="Cerrar">✕</button></header>
  <section class="woodScroll"></section><output role="status"></output>`
 document.body.append(dialog)
 const find=selector=>dialog.querySelector(selector)
 const body=find('section'),status=find('output')
 let serial=0,busy=false,stock,plot,mission,lesson,move,nearby,tab
 function tell(text='',error=false){
  status.textContent=text
  status.classList.toggle('wdError',error)
 }
 function view(tag,title,markup){
  move=null
  find('small').textContent=tag
  find('h2').textContent=title
  body.innerHTML=markup
  body.scrollTop=0
  tell()
 }
 function begin(){
  enter()
  serial++
  busy=body.inert=false
  if(!dialog.open)dialog.showModal()
 }
 function finish(restore=true){
  if(!dialog.open)return
  serial++
  move=plot=nearby=null
  body.replaceChildren()
  dialog.close()
  if(restore)resume()
 }
 function cancel(){
  if(!busy&&move)return recipes()
  finish()
 }
 dialog.oncancel=e=>{e.preventDefault();cancel()}
 find('.wdClose').onclick=()=>finish()
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.ctrlKey||e.altKey||e.metaKey||busy)return
  if(e.code==='KeyI')return finish()
  if(move&&(moves[e.code]||e.code==='KeyR')){
   e.preventDefault()
   if(!e.repeat||e.code!=='KeyR')move(e.code)
  }
 }

 // Descartar respuestas de menús ya cerrados al morir, perder el foco
 // o cambiar de parcela. Cada operación usa la revisión que mostró la UI.
 async function run(q,caption,done){
  if(busy)return
  const token=serial,previous=document.activeElement
  busy=body.inert=true
  tell(caption)
  let result
  try{result=await request({type:'wood',...q})}
  catch{result={error:'Sin respuesta. Vuelve a abrir el panel para comprobar el inventario.'}}
  if(token!==serial)return
  busy=body.inert=false
  if(result.error){
   previous?.focus()
   return tell(result.error,true)
  }
  if(result.wood)stock=woodStock(result.wood)
  if(result.farm)changed(q.plot,result.farm,result.owner)
  done(result)
 }

 function workbench(me){
  mission=me.mission
  lesson=mission?.kind==='wood'&&mission.phase==='craft'
  stock=woodStock(me.wood)
  if(!stock.bench&&!lesson)return
  const here=plotAt(p.x,p.z)
  plot=here&&p.vegaOwned?.includes(here.id)?here:null
  begin()
  recipes()
 }
 function recipes(success){
  const cards=(lesson?['rack']:Object.keys(furniture)).map(kind=>{
   const {name,cost,cols,rows}=furniture[kind],count=stock[kind],missing=cost-stock.logs
   const info=kind==='rack'?'Solo leña, sin límite.':'Capturas, semillas y más. Hasta '+kg(SHED_KG)+'.'
   return `<article>${illustration(kind)}
    <div><h3>${name}</h3><span>${cols} × ${rows} ${kind==='rack'?'casilla':'casillas'} · ${cost} de leña</span>
    <p>${info}</p></div>
    <div class="wdActions">
     <button class="wdGood" data-make="${kind}" ${missing>0||mission&&!lesson?'disabled':''} aria-label="Fabricar ${name}">${missing>0?'Faltan '+missing:'Fabricar'}</button>
     ${lesson?'':`<button data-place="${kind}" ${!count||!plot||mission?'disabled':''} aria-label="Colocar ${name}, disponibles ${count}">Colocar · ${count}</button>`}
    </div></article>`
  }).join('')
  view('Inventario · Leña × '+stock.logs,'Mesa de trabajo','<div class="wdChoices">'+cards+'</div>')
  tell(success||(lesson?'Fabrica un leñero para continuar con Axel.':mission?'Termina el encargo para usar la mesa.':
   plot?'Coloca tus muebles en tierra libre de '+plot.id+'. Solo tú podrás abrirlos.':'Entra en una huerta tuya para colocar los muebles que fabriques.'))
  for(const btn of body.querySelectorAll('[data-make]'))btn.onclick=()=>{
   const kind=btn.dataset.make
   run({op:'craft',kind,rev:stock.rev},'Fabricando…',()=>{
    if(lesson){finish();message('Leñero fabricado');return}
    recipes(furniture[kind].name+' fabricado · Te quedan '+stock.logs+' de leña.')
    find('[data-place="'+kind+'"]:enabled')?.focus()
   })
  }
  for(const btn of body.querySelectorAll('[data-place]'))btn.onclick=()=>{
   run({type:'field',plot:plot.id},'Consultando la huerta…',r=>{
    if(!r.farm||plotAt(p.x,p.z)!==plot)return tell('Entra en tu huerta para colocar el mueble.',true)
    layout(btn.dataset.place,r.farm)
   })
  }
  body.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 function layout(kind,farm){
  const plan=placementPlan(p,plot,farm,kind),name=furniture[kind].name
  view('Huerta '+plot.id+' · '+name,'Elige un sitio',`
   <div class="wdPlan"><div>${planImage(plan)}</div><aside>
   <h3></h3><span></span><p>Elige la esquina superior izquierda dentro del círculo. El punto blanco eres tú.</p>
   <div class="wdDirections">${Object.keys(moves).map((code,i)=>
    '<button data-key="'+code+'" aria-label="Mover '+['a la izquierda','arriba','abajo','a la derecha'][i]+'">'+['←','↑','↓','→'][i]+'</button>').join('')}
   ${kind==='shed'?'<button data-key="KeyR" aria-label="Girar (R)">↻ Girar</button>':''}</div>
   <div class="wdActions"><button class="wdBack">Volver</button><button class="wdGood">Colocar</button></div>
   </aside></div>`)
  const svg=find('.wdPlot'),submit=find('.wdGood')
  function refresh(moved){
   find('.wdMark').innerHTML=footprintImage(plan)
   find('aside h3').textContent=name+' · '+plan.w+' × '+plan.h
   find('aside span').textContent=coordinates(plot,plan.cell)
   submit.disabled=!moved||!!plan.error
   const issue=!plan.valid?'No hay sitio libre aquí. Acércate a otra zona y vuelve a abrir la mesa.':
    !moved?'Elige una casilla de tu huerta a 5 metros o menos.':plan.error
   tell(issue||'Tierra libre. Puedes colocar el mueble.',!!issue)
  }
  move=k=>refresh(k==='KeyR'?plan.turn():plan.move(...moves[k]))
  for(const b of body.querySelectorAll('[data-key]'))b.onclick=()=>move(b.dataset.key)
  svg.onclick=e=>{
   const rect=svg.getBoundingClientRect()
   refresh(plan.choose(Math.floor((e.clientX-rect.x)*11/rect.width),Math.floor((e.clientY-rect.y)*11/rect.height)))
  }
  find('.wdBack').onclick=()=>recipes()
  submit.onclick=()=>run({op:'place',kind,rev:stock.rev,plot:plot.id,cell:plan.cell,rot:plan.rot},'Colocando…',()=>{
   message(name+' colocado en '+plot.id)
   finish()
  })
  refresh(true)
  find('[data-key]').focus({preventScroll:true})
 }

 function store(here,pieces){
  if(!pieces?.length)return
  plot=here
  nearby=pieces
  tab='deposit'
  begin()
  open(pieces[0])
 }
 function open(piece){
  view('Huerta '+plot.id,furniture[piece.kind].name,'<button class="wdTools">Sacar aperos</button>')
  find('.wdTools').onclick=takeTools
  run({op:'open',plot:plot.id,cell:piece.cell},'Abriendo…',r=>{
   tab=r.outside.length?'deposit':'withdraw'
   storage(r)
  })
 }
 function takeTools(){
  const here=plot
  finish()
  tools(here)
 }
 function storage(r,confirmation){
  const {kind,capacity,cell}=r,name=furniture[kind].name
  const list=tab==='deposit'?r.outside:r.inside
  const usage=capacity?kg(r.kg)+' de '+kg(capacity):'Leña × '+(r.inside[0]?.count||0)+' · Sin límite'
  const picker=nearby.length>1?'<select aria-label="Mueble cercano"></select>':'<span>'+coordinates(plot,cell)+'</span>'
  const actions=`<div class="wdPlace">${picker}<button class="wdTools">Sacar aperos</button>
   <button class="wdPack" ${r.inside.length?'disabled':''}>Recoger mueble</button></div>`
  const tabs=choices.map((key,i)=>'<button data-tab="'+key+'" aria-pressed="'+(key===tab)+'">'+titles[key]+
   ' · '+(i?r.inside:r.outside).length+'</button>').join('')
  const vacant=tab==='deposit'?'No llevas nada que puedas guardar aquí.':'El mueble está vacío.'
  view('Huerta '+plot.id+' · Almacén privado',name,`
   ${actions}<div class="wdUsage"><strong>${usage}</strong><span>Mochila · ${kg(r.bagKg)} / ${kg(CAPACITY)}</span></div>
   ${capacity?'<meter max="'+capacity+'" value="'+r.kg+'" aria-label="Ocupación del cobertizo"></meter>':''}
   <nav>${tabs}</nav>
   <div class="wdItems woodScroll">${list.length?'':'<p>'+vacant+'</p>'}</div>`)
  const pickerEl=find('select')
  if(pickerEl){
   for(const f of nearby)pickerEl.add(new Option(furniture[f.kind].name+' · '+coordinates(plot,f.cell),f.cell,false,f.cell===cell))
   pickerEl.onchange=()=>open(nearby.find(f=>f.cell===Number(pickerEl.value)))
  }
  find('.wdTools').onclick=takeTools
  find('.wdPack').onclick=()=>run({op:'pack',plot:plot.id,cell,rev:stock.rev},'Recogiendo…',()=>{
   finish()
   message(name+' guardado en el inventario.')
  })
  for(const btn of body.querySelectorAll('[data-tab]'))btn.onclick=()=>{
   tab=btn.dataset.tab
   storage(r)
  }
  const items=find('.wdItems')
  for(const item of list){
   const row=document.createElement('div')
   const max=transferLimit(r,tab,item)
   row.innerHTML=`<div><h4></h4><small></small></div>
    <div class="wdQuantity">${max>1?'<button aria-label="Quitar una unidad">−</button><input type="number" aria-label="Cantidad" inputmode="numeric" min="1" value="1" max="'+max+'"><button aria-label="Añadir una unidad">+</button><button>Máx.</button>':''}
    <button class="wdGood" ${max?'':'disabled'}>${max?titles[tab]:'Sin sitio'}</button></div>`
   const submit=row.querySelector('.wdGood'),input=row.querySelector('input')
   row.querySelector('h4').textContent=item.name+(item.count>1?' × '+item.count:'')
   row.querySelector('small').textContent=[item.detail,kg(item.weight)+(item.count>1?' por unidad':'')].filter(Boolean).join(' · ')
   submit.setAttribute('aria-label',titles[tab]+' '+item.name)
   if(input){
    const [minus,plus,all]=row.querySelectorAll('button')
    const update=()=>{submit.disabled=!input.value||!input.checkValidity()}
    minus.onclick=()=>{input.stepDown();update()}
    plus.onclick=()=>{input.stepUp();update()}
    all.onclick=()=>{input.value=max;update()}
    input.oninput=update
   }
   submit.onclick=()=>{
    const count=input?input.valueAsNumber:1,top=items.scrollTop,y=body.scrollTop,index=Array.from(items.children).indexOf(row)
    run({op:tab,plot:plot.id,cell,rev:stock.rev,id:item.id,count},'Trasladando…',result=>{
     storage(result,(tab==='deposit'?'Has guardado ':'Has sacado ')+item.name+' × '+count+'.')
     const next=find('.wdItems')
     next.scrollTop=top
     body.scrollTop=y
     const target=next.children[index]||next.lastElementChild
     target?.querySelector('button:enabled')?.focus({preventScroll:true})
    })
   }
   items.append(row)
  }
  find('nav [aria-pressed=true]').focus({preventScroll:true})
  tell(confirmation||(r.inside.length?'Para recoger el mueble, vacíalo primero.':
   kind==='rack'?'Este leñero solo admite leña.':'La leña, las semillas y la cosecha solo pesan dentro del cobertizo.'))
 }
 return {workbench,store,finish,get open(){return dialog.open},get plot(){return plot?.id}}
}
