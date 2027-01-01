import {plotAt,plots} from '../shared/vega.js'
import {bagCapacity,ITEMS} from '../shared/catalog.js'
import {furniture,ARMORY_KG,SHED_KG,woodStock} from '../shared/woodStore.js'
import {AVIARY_CAPACITY} from '../shared/aviary.js'
import {describe,freeCages} from '../shared/birds.js'
import {lynxBaitRecipe,lynxBaitState} from '../shared/lynxBait.js'
import {navigate} from '../gamepadMenu.js'
import {showLayout,coordinates} from './woodLayout.js'
import {illustration} from './woodArt.js'
import {cabinView,collectionView} from './cabinRoom.js'

const number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
const kg=n=>number.format(n)+'\u00a0kg'
const choices=['deposit','withdraw']
const titles={deposit:'Guardar',withdraw:'Sacar'}
const descriptions={
 rack:'Solo leña, sin límite.',
 armory:'Solo armas y munición · '+kg(ARMORY_KG),
 shed:'Capturas, semillas y más · '+kg(SHED_KG),
 coop:'Hasta 20 gallinas. Para criarlas, aprende con Axel en la Vega.',
 cabin:'Orienta la puerta en el plano y entra a decorar la cabaña.',
 table:'Para cualquier animal disecado en peana.',
 shelf:'Para conejo, perdiz o torcaz en peana.',
 showcase:'Para cualquier pieza en peana, tras el cristal.',
 bed:'Cama de pino para el dormitorio de tu casa o cabaña.',
 sofa:'Asiento de madera para el salón de tu casa o cabaña.',
 aviary:AVIARY_CAPACITY+' jaulas bajo techo. Deja aquí tus pájaros para oírlos cantar.'
}
const hints={
 rack:'Este leñero solo admite leña.',
 armory:'Aquí puedes guardar armas y munición. Para sacar un arma necesitas una ranura libre.',
 shed:'Cada tronco ocupa 1 kg en la mochila. Las armas y la munición van en el armero.'
}

export function transferLimit(storage,op,item){
 if(item.blocked)return 0
 const deposit=op==='deposit'
 if(storage.kind==='aviary'){
  const space=deposit?storage.capacity-storage.inside.length:freeCages({cages:storage.cages,birds:storage.outside},storage.reserved)
  return space>0?1:0
 }
 const carried=!/^(seed|produce)-/.test(item.id)
 if(deposit?!storage.capacity:!carried)return item.count
 const left=deposit?storage.capacity-storage.kg:bagCapacity(storage)-storage.bagKg
 return Math.max(0,Math.min(item.count,Math.floor((left+1e-6)/item.weight)))
}

// El nivel desbloquea la receta. Los muebles ya fabricados se pueden
// colocar siempre, incluido el leñero de la lección de Axel.
export function recipeCard(kind,stock,level,{lesson,mission,plot,placing=false}){
 const {name,cost,cols,rows,level:required}=furniture[kind],count=stock[kind],missing=cost-stock.logs
 const locked=!placing&&!lesson&&level<required
 const badge=placing?'En inventario':lesson?'Con Axel':required>1?'Nivel '+required:'Libre'
 const deficit=(missing===1?'Falta ':'Faltan ')+missing
 const action=locked?'Bloqueado':missing>0?deficit:'Fabricar'
 return `<article${locked?' class="wdLocked"':''}>${illustration(kind)}
  <div><h3>${name}<span class="wdLevel">${badge}</span></h3>
  <span>${furniture[kind].indoor?'Cabaña o casa de la Bolea · 1 casilla':cols+' × '+rows+(cols*rows===1?' casilla':' casillas')}${placing?'':' · '+cost+' de leña'}</span>
  <p>${descriptions[kind]}</p></div>
  <div class="wdActions">
   ${placing?'':`<button class="wdGood" data-make="${kind}" ${locked||missing>0||mission&&!lesson?'disabled':''} aria-label="Fabricar ${name}${locked?', requiere nivel '+required:missing>0?', '+deficit.toLowerCase()+' de leña':''}">${action}</button>`}
   ${lesson?'':`<button data-place="${kind}" ${!count||!plot||mission?'disabled':''} aria-label="Colocar ${name}, disponibles ${count}">Colocar · ${count}</button>`}
  </div></article>`
}

// La receta especial usa las plumas. Las aves permanecen en sus jaulas.
export function lynxBaitCard(me){
 const {id,name,level,dailyLimit}=lynxBaitRecipe
 const {ingredients,levelMet,error:locked}=lynxBaitState(me)
 const error=locked||(me.mission?'Termina el encargo para usar la mesa.':
  (me.weight??0)+ITEMS[id].weight>bagCapacity(me)+.0001?'Haz hueco en la mochila para el cebo.':'')
 const birds=ingredients.map(({name,count,have})=>`
  <span>${name} <b class="${have>=count?'wdEnough':''}" aria-label="${have} en jaulas, se necesita ${count}">${have} / ${count}</b></span>`).join('')
 return `<article class="wdBait${error?' wdLocked':''}" tabindex="0" aria-label="Receta especial${error?' bloqueada':''}">
  ${illustration(id)}
  <div><h3>${name} <span class="wdLevel${levelMet?' wdEnough':''}">Nivel ${level}</span></h3>
   <span>Receta exclusiva de la mesa · ${dailyLimit} reclamo al día por cuenta</span>
   <p>${error||'Usa las plumas y conserva las dos aves.'}</p></div>
  <div class="wdFeathers"><small>Plumas de aves en jaulas</small>${birds}</div>
  <button class="wdGood" ${error?'disabled>Bloqueado':'data-make="'+id+'">Fabricar'}</button>
 </article>`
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
 let serial=0,busy=false,stock,level,plot,mission,lesson,layout,nearby,tab,bait
 let nearbyLogs=0,storedLogs=0
 function reserves(result){
  nearbyLogs=result.nearbyLogs??0
  storedLogs=result.storedLogs??0
 }
 function tell(text='',error=false){
  status.textContent=text
  status.classList.toggle('wdError',error)
 }
 function view(tag,title,markup){
  layout=null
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
  layout=plot=nearby=null
  body.replaceChildren()
  dialog.close()
  if(restore)resume()
 }
 function cancel(){
  if(!busy&&layout)return layout.cancel()
  finish()
 }
 dialog.oncancel=e=>{e.preventDefault();cancel()}
 find('.wdClose').onclick=()=>finish()
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.ctrlKey||e.altKey||e.metaKey||busy)return
  if(e.code==='KeyI')return finish()
  if(find('.wdAviary,.wcInterior,.wdCollection')){
   if((e.code==='Enter'||e.code==='Space')&&e.repeat)e.preventDefault()
   const direction={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.code]
   if(direction&&e.target.tagName!=='SELECT'){
    e.preventDefault()
    return navigate(dialog,direction)
   }
  }
  if(layout&&e.code==='KeyR'&&e.repeat)return e.preventDefault()
  if(layout?.adjust(e.code))e.preventDefault()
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

 function ownedPlots(){
  return plots.filter(t=>p.vegaOwned?.includes(t.id)&&!p.vegaLeased?.includes(t.id))
 }
 function workbench(me,section){
  mission=me.mission
  lesson=mission?.kind==='wood'&&mission.phase==='craft'
  stock=woodStock(me.wood)
  level=me.woodLevel??me.level??1
  bait=lesson||!stock.bench?'':lynxBaitCard({...me,level})
  const here=plotAt(p.x,p.z)
  const owned=ownedPlots()
  plot=owned.includes(here)?here:owned[0]
  begin()
  if(section==='collection'){
   view('Taxidermia','Mis trofeos','')
   return collection()
  }
  reserves({})
  recipes()
  if(stock.bench&&!mission&&(plot||stock.trailer))run({op:'list',useStock:true},'Contando la leña…',r=>{
   reserves(r)
   recipes()
  })
 }
 function recipes(success){
  const logs=stock.logs+nearbyLogs+storedLogs
  const placing=!stock.bench&&!lesson
  const kinds=lesson?['rack']:Object.keys(furniture).filter(kind=>!placing||stock[kind])
  const cards=kinds.map(kind=>recipeCard(kind,{...stock,logs},level,{lesson,mission,plot,placing})).join('')
  const maps=lesson||mission||!plot?'':'<button class="wdManage">Mis huertas<span>Mover o guardar muebles</span></button>'
  const decor=lesson||mission?'':'<button class="wdManage wdCabins">Mis cabañas y trofeos<span>Decorar el interior</span></button>'
  const house=lesson||mission||!p.homePlot?'':'<p>Para colocar muebles en la Bolea, ve a tu solar y abre <b>Mi casa → Decorar y visitar</b>.</p>'
  const sources=nearbyLogs||storedLogs?'<p>Se usa primero la mochila ('+stock.logs+'), luego el carro cercano ('+nearbyLogs+') y después tus almacenes ('+storedLogs+').</p>':''
  view(placing?'Inventario':'Nivel '+level+' · Leña × '+logs,placing?'Mis muebles':'Mesa de trabajo',
   house+sources+'<div class="wdChoices">'+cards+'</div>'+bait+maps+decor)
  if(maps)find('.wdManage').onclick=()=>loadPlan()
  if(decor)find('.wdCabins').onclick=()=>collection()
  tell(success||(lesson?'Fabrica un leñero para continuar con Axel.':mission?'Termina el encargo para usar la mesa.':
   plot?'Elige una huerta y toca una casilla del plano.':house?'Puedes decorar tu casa sin tener huerta.':'Necesitas una huerta para colocar muebles en la Vega.'))
  for(const btn of body.querySelectorAll('[data-make]'))btn.onclick=()=>{
   const kind=btn.dataset.make
   run({op:'craft',kind,rev:stock.rev,useStock:!!(nearbyLogs||storedLogs)},'Fabricando…',r=>{
    if(lesson){finish();message('Leñero fabricado');return}
    if(kind===lynxBaitRecipe.id){finish();message('Cebo de lince guardado en la mochila');return}
    reserves(r)
    recipes('Has fabricado '+(kind==='cabin'||furniture[kind].indoor&&kind!=='sofa'?'una ':'un ')+furniture[kind].name.toLowerCase()+' · Leña restante × '+(stock.logs+nearbyLogs+storedLogs)+'.')
    find('[data-place="'+kind+'"]:enabled')?.focus()
   })
  }
  for(const btn of body.querySelectorAll('[data-place]'))btn.onclick=()=>{
   const kind=btn.dataset.place
   if(furniture[kind].indoor)return collection(kind)
   loadPlan(kind)
  }
  body.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 function collection(preferred){
  run({op:'collection'},'Buscando tus trofeos…',result=>{
   collectionView({result,view,find,tell,decorate,preferred,back:level?()=>recipes():null})
  })
 }
 function decorate(here,cell,preferred){
  if(!dialog.open){
   mission=lesson=level=null
   begin()
   view('Interior','Decorar cabaña','')
  }
  plot=here
  function draw(result,selected){
   cabinView({plot,cell,result,find,view,tell,selected,preferred,back:()=>collection(),save:q=>{
    run({op:'furnish',plot:plot.id,cell,rev:stock.rev,...q},'Guardando el interior…',r=>{
     draw(r,{area:q.area,slot:q.to??q.slot})
     tell({take:'Trofeo recuperado.',mount:'Trofeo colocado.',move:'Posición guardada.',place:'Mueble colocado.',pack:'Mueble guardado.'}[q.action])
    })
   }})
  }
  run({op:'room',plot:plot.id,cell},'Consultando la cabaña…',result=>draw(result))
 }
 function loadPlan(kind,from,id=plot.id){
  run({op:'plan',plot:id},'Consultando la huerta…',result=>{
   plot=plots.find(t=>t.id===id)
   if(!plot||!result.farm)return tell('No se pudo consultar la huerta.',true)
   renderPlan(result,{kind,from})
  })
 }
 function renderPlan(result,options){
  layout=showLayout({find,tell,view,plot,owned:ownedPlots(),stock,result,...options,decorate,
   changePlot:(id,kind)=>loadPlan(kind,null,id),back:()=>recipes(),save:savePlan})
 }
 function savePlan(q,kind){
  const progress={place:'Colocando…',move:'Moviendo…',pack:'Guardando…'}
  const done={place:'Has colocado ',move:'Has movido ',pack:'Has guardado '}
  run({...q,plot:plot.id,rev:stock.rev},progress[q.op],result=>{
   renderPlan(result,{selected:q.cell})
   tell(done[q.op]+(kind==='cabin'?'la ':'el ')+furniture[kind].name.toLowerCase()+(q.op==='pack'?' en el inventario.':' en '+plot.id+'.'))
  })
 }

 function store(here,pieces){
  if(!pieces?.length)return
  mission=lesson=null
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
 function aviary(r,confirmation,focusOp){
  const panel=find('.wdAviary')
  for(const op of choices){
   const deposit=op==='deposit',list=deposit?r.outside:r.inside
   const capacity=deposit?r.cages:r.capacity,action=deposit?'Exponer':'Recuperar'
   const tray=document.createElement('div')
   const title=deposit?'Tus jaulas':'En el expositor'
   tray.setAttribute('role','group')
   tray.setAttribute('aria-label',title)
   tray.innerHTML='<h3>'+title+'<span>'+list.length+' / '+capacity+'</span></h3>'
   if(!capacity)tray.innerHTML+='<p>Compra una jaula para transportar pájaros.</p>'
   for(let i=0;i<capacity;i++){
    const bird=list[i],row=document.createElement('div')
    tray.append(row)
    if(!bird){
     row.className='wdVacant'
     row.textContent=deposit&&i<list.length+r.reserved?'Reservada para un palo':'Jaula libre'
     continue
    }
    row.innerHTML='<div><h4></h4><small></small></div><button class="wdGood" data-bird="'+op+'">'+action+'</button>'
    const submit=row.querySelector('button')
    row.querySelector('h4').textContent=bird.name+' · '+bird.color
    row.querySelector('small').textContent=bird.size+' · '+bird.price+' monedas'
    if(bird.rare)row.className='wdRare'
    submit.setAttribute('aria-label',action+' '+describe(bird)+', jaula '+(i+1))
    submit.disabled=!transferLimit(r,op,bird)
    submit.onclick=()=>{
     run({op,plot:plot.id,cell:r.cell,id:bird.id,count:1,rev:stock.rev},'Trasladando…',result=>{
      storage(result,(deposit?'En el expositor · ':'En tus jaulas · ')+describe(bird),op)
     })
    }
   }
   panel.append(tray)
  }
  const focus=focusOp&&find('[data-bird="'+focusOp+'"]:enabled')||find('[data-bird]:enabled')
  const blocked=r.outside[0]?.blocked||r.inside[0]?.blocked
  tell(confirmation||(!focus&&r.inside.length&&r.outside.length?'Libera una jaula de mano para recuperar un pájaro.':
   blocked||'Al exponer un pájaro se libera tu jaula. Necesitarás una libre para recuperarlo.'))
  if(focus){
   focus.focus({preventScroll:true})
   focus.scrollIntoView({block:'nearest'})
  }else find('.wdMove').focus({preventScroll:true})
 }
 function storage(r,confirmation,focusOp){
  const {kind,capacity,cell}=r,name=furniture[kind].name
  const picker=nearby.length>1?'<select aria-label="Mueble cercano"></select>':'<span>'+coordinates(plot,cell)+'</span>'
  const actions=`<div class="wdPlace">${picker}<button class="wdTools">Sacar aperos</button>
   <button class="wdMove">Mover</button><button class="wdPack" ${r.inside.length?'disabled':''}>Guardar mueble</button></div>`
  view('Huerta '+plot.id+' · Almacén privado',name,actions)
  const pickerEl=find('select')
  if(pickerEl){
   for(const f of nearby)pickerEl.add(new Option(furniture[f.kind].name+' · '+coordinates(plot,f.cell),f.cell,false,f.cell===cell))
   pickerEl.onchange=()=>open(nearby.find(f=>f.cell===Number(pickerEl.value)))
  }
  find('.wdTools').onclick=takeTools
  find('.wdMove').onclick=()=>loadPlan(null,cell)
  find('.wdPack').onclick=()=>run({op:'pack',plot:plot.id,cell,rev:stock.rev},'Recogiendo…',()=>{
   finish()
   message(name+' guardado en el inventario.')
  })
  if(kind==='aviary'){
   body.insertAdjacentHTML('beforeend','<div class="wdAviary"></div>')
   return aviary(r,confirmation,focusOp)
  }
  const list=tab==='deposit'?r.outside:r.inside
  const usage=capacity?kg(r.kg)+' de '+kg(capacity):'Leña × '+(r.inside[0]?.count||0)+' · Sin límite'
  const tabs=choices.map((key,i)=>'<button data-tab="'+key+'" aria-pressed="'+(key===tab)+'">'+titles[key]+
   ' · '+(i?r.inside:r.outside).length+'</button>').join('')
  const vacant=tab==='deposit'?'No llevas nada que puedas guardar aquí.':'El mueble está vacío.'
  body.insertAdjacentHTML('beforeend',`
   <div class="wdUsage"><strong>${usage}</strong><span>Mochila · ${kg(r.bagKg)} / ${kg(bagCapacity(r))}</span></div>
   ${capacity?'<meter max="'+capacity+'" value="'+r.kg+'" aria-label="Ocupación del '+name.toLowerCase()+'"></meter>':''}
   <nav>${tabs}</nav>
   <div class="wdItems woodScroll">${list.length?'':'<p>'+vacant+'</p>'}</div>`)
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
    <button class="wdGood" ${max?'':'disabled'}>${max?titles[tab]:item.blocked?'Bloqueado':'Sin sitio'}</button></div>`
   const submit=row.querySelector('.wdGood'),input=row.querySelector('input')
   row.querySelector('h4').textContent=item.name+(item.count>1?' × '+item.count:'')
   row.querySelector('small').textContent=[item.detail,kg(item.weight)+(item.count>1?' por unidad':'')].filter(Boolean).join(' · ')
   if(item.blocked){
    const reason=document.createElement('small')
    reason.className='wdBlocked'
    reason.textContent=item.blocked
    row.firstElementChild.append(reason)
   }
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
  tell(confirmation||(r.inside.length&&tab==='withdraw'?'Puedes moverlo lleno. Para guardarlo en el inventario, vacíalo primero.':hints[kind]))
 }
 return {workbench,store,decorate,finish,get open(){return dialog.open},get plot(){return plot?.id}}
}
