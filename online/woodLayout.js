import {validCell} from '../shared/vega.js'
import {furniture,furnitureAt} from '../shared/woodStore.js'
import {facing,footprintSize} from '../shared/furniture.js'
import {AVIARY_CAPACITY} from '../shared/aviary.js'
import {placementPlan,planImage,footprintImage} from './woodPlan.js'

const moves={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0]}
export const coordinates=(plot,cell)=>'Fila '+(Math.floor(cell/plot.cols)+1)+' · Columna '+(cell%plot.cols+1)
const orientation=({kind,rot=0})=>(kind==='cabin'||kind==='coop'?'Entrada al ':'Frente al ')+facing[rot]

export function showLayout({find,tell,view,plot,owned,stock,result,kind,from,selected,changePlot,save,back,decorate}){
 const {farm,filled=[]}=result,pieces=farm.furniture??[]
 const {cols,rows}=plot
 const center=Math.floor(rows/2)*cols+Math.floor(cols/2)
 const tabs=owned.map(p=>`<button data-plot="${p.id}" aria-pressed="${p===plot}">${p.id}</button>`).join('')
 view('Mis huertas · '+cols+' × '+rows,'Huerta '+plot.id,`
  <div class="wdPlan">
   <div class="wdMap">
    <div class="wdViewport">${planImage(plot,farm)}</div>
    <div class="wdLegend"><span>Mueble</span><span>Cultivo</span><span>Reguera</span></div>
   </div>
   <aside>
    <div class="wdToolbar">${tabs}<button class="wdZoom" aria-pressed="false">＋ Ampliar</button></div>
    <div class="wdEdit"></div>
   </aside>
  </div>`)
 const viewport=find('.wdViewport'),svg=find('.wdPlot'),edit=find('.wdEdit'),zoom=find('.wdZoom')
 const roof=piece=>svg.querySelector('[data-piece="'+piece.cell+'"]')
 let plan,source,active,anchor,chosen=false,large=false
 function reveal(){
  if(!large)return
  const cell=plan?.cell??active?.cell??anchor??center
  const size=active&&footprintSize(active.kind,active.rot)
  const width=plan?.w??size?.cols??1
  const height=plan?.h??size?.rows??1
  const w=svg.clientWidth/cols,h=svg.clientHeight/rows
  viewport.scrollLeft=(cell%cols+width/2)*w-viewport.clientWidth/2
  viewport.scrollTop=(Math.floor(cell/cols)+height/2)*h-viewport.clientHeight/2
 }
 zoom.onclick=()=>{
  large=!large
  zoom.setAttribute('aria-pressed',String(large))
  zoom.textContent=large?'− Ver todo':'＋ Ampliar'
  viewport.classList.toggle('wdLarge',large)
  const size=Math.max(26,Math.min(36,Math.floor((viewport.clientHeight-6)/6)))
  svg.style.width=large?cols*size+'px':''
  svg.style.height=large?rows*size+'px':''
  reveal()
 }
 for(const button of find('.wdToolbar').querySelectorAll('[data-plot]')){
  button.onclick=()=>{
   if(button.dataset.plot!==plot.id)changePlot(button.dataset.plot,plan&&!source?kind:null)
  }
 }

 // Tanto al ajustar el zoom como al girar el móvil, la transformación del
 // propio SVG incluye el desplazamiento del plano y los márgenes de encaje.
 svg.onclick=e=>{
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const x=Math.floor(point.x),z=Math.floor(point.y),cell=z*cols+x
  if(x<0||x>=cols||!validCell(plot,cell)){
   if(plan){chosen=false;refresh()}
   return tell('Esa casilla queda fuera de tu huerta.',true)
  }
  if(plan){
   plan.choose(x,z)
   chosen=true
   refresh()
   reveal()
  }else{
   const piece=furnitureAt(plot,farm,cell)
   browse(piece,cell)
  }
 }
 function clear(){
  find('.wdMark').replaceChildren()
  svg.querySelector('.wdSelected')?.classList.remove('wdSelected')
  svg.querySelector('.wdSource')?.classList.remove('wdSource')
 }
 function browse(piece,cell){
  clear()
  plan=source=null
  active=piece
  anchor=cell
  if(piece)roof(piece).classList.add('wdSelected')
  const locations=pieces.map(f=>`<option value="${f.cell}" ${piece===f?'selected':''}>${furniture[f.kind].name} · ${coordinates(plot,f.cell)}</option>`).join('')
  const full=piece&&filled.includes(piece.cell)
  const actions=piece?`
   <p>${orientation(piece)}${piece.kind==='aviary'?' · Jaulas ocupadas · '+(piece.birds?.length??0)+' / '+AVIARY_CAPACITY:
    piece.kind==='cabin'?', en el centro de la fachada.':piece.kind==='coop'?
    ' · '+(full?(piece.count??0)+'/20 aves · '+(piece.eggs===1?'1 huevo':(piece.eggs??0)+' huevos'):'Vacío'):full?' · Con objetos guardados':' · Mueble vacío'}</p>
   ${piece.kind==='cabin'?'<div class="wdActions"><button class="wdGood wdDecorate">Decorar cabaña</button></div>':''}
   <div class="wdActions"><button class="wdGood wdMove">Mover o girar</button><button class="wdPack" ${full?'disabled':''}>Guardar</button></div>`:
   `<p>${cell!=null?coordinates(plot,cell):'No hay muebles colocados.'}</p>
    <div class="wdActions">${Object.entries(furniture).filter(([,f])=>!f.indoor).map(([id,f])=>
     `<button data-put="${id}" ${stock[id]?'':'disabled'}>${f.name} × ${stock[id]}</button>`).join('')}</div>`
  edit.innerHTML=`
   <h3>${piece?'Muebles · '+pieces.length:'Colocar aquí'}</h3>
   ${pieces.length?`<select aria-label="Muebles de la huerta">${!piece?'<option value="">Elegir un mueble colocado</option>':''}${locations}</select>`:''}
   ${actions}<button class="wdBack">Volver a la mesa</button>`
  find('.wdBack').onclick=back
  const picker=find('select')
  if(picker)picker.onchange=()=>{
   const next=pieces.find(f=>f.cell===Number(picker.value))
   if(!next)return
   browse(next)
   reveal()
   find('select').focus({preventScroll:true})
  }
  if(piece){
   if(piece.kind==='cabin')find('.wdDecorate').onclick=()=>decorate(plot,piece.cell)
   find('.wdMove').onclick=()=>prepare(piece.kind,piece)
   find('.wdPack').onclick=()=>save({op:'pack',cell:piece.cell},piece.kind)
   tell(piece.kind==='aviary'?(full?'Puedes moverlo con las aves. Recupéralas antes de guardar el expositor.':'Acércate al expositor para dejar aquí tus pájaros.'):
    full?'Puedes moverlo con su contenido. Vacíalo antes de guardarlo en el inventario.':
    'Toca un mueble para elegirlo. Guardar lo devuelve al inventario.')
  }else{
   if(cell!=null)find('.wdMark').innerHTML=footprintImage({x:cell%cols,z:Math.floor(cell/cols),w:1,h:1})
   for(const btn of edit.querySelectorAll('[data-put]'))btn.onclick=()=>prepare(btn.dataset.put,null,cell)
   tell(Object.keys(furniture).some(id=>!furniture[id].indoor&&stock[id])?'Toca una casilla y elige qué colocar. También puedes tocar un mueble para moverlo.':
    pieces.length?'Toca un mueble para moverlo o guardarlo.':'Fabrica un mueble en la mesa de trabajo para colocarlo aquí.')
  }
 }
 function refresh(){
  find('.wdMark').innerHTML=chosen?footprintImage(plan):''
  find('.wdSize').textContent=furniture[kind].name+' · '+plan.w+' × '+plan.h
  find('.wdPosition').textContent=(chosen?coordinates(plot,plan.cell):'Elige una casilla')+' · '+orientation(plan)
  const same=source&&plan.cell===source.cell&&plan.rot===(source.rot??0)
  find('.wdApply').disabled=!chosen||!!plan.error||same
  if(kind==='cabin'||kind==='coop'){
   if(!chosen||same)return tell('Toca la esquina superior izquierda o pulsa Girar (R). La flecha marca la entrada.')
   return tell(plan.error||'La flecha marca la entrada. Confirma la posición o toca otra casilla.',!!plan.error)
  }
  if(!chosen||same)return tell(kind==='shed'?'Toca la esquina superior izquierda. El cobertizo se extiende hacia la derecha y hacia abajo.':'Toca la casilla donde quieres dejar el '+furniture[kind].name.toLowerCase()+'.')
  tell(plan.error||(source?'Puedes moverlo aquí. Se conserva todo lo que contiene.':'Tierra libre. Confirma la posición o toca otra casilla.'),!!plan.error)
 }
 function adjust(code){
  if(!plan)return false
  if(code==='KeyR'){
   if(!plan.turn())return false
  }else if(moves[code]){
   if(!plan.move(...moves[code]))return true
   chosen=true
  }else return false
  refresh()
  reveal()
  return true
 }
 function prepare(item,piece,cell){
  clear()
  kind=item
  source=piece
  if(source)roof(source).classList.add('wdSource')
  plan=placementPlan(plot,farm,item,source,cell??center)
  chosen=!!source||cell!=null
  edit.innerHTML=`
   <h3 class="wdSize"></h3><span class="wdPosition"></span>
   <div class="wdDirections">${Object.keys(moves).map((code,i)=>
    '<button data-key="'+code+'" aria-label="Mover '+['a la izquierda','arriba','abajo','a la derecha'][i]+'">'+['←','↑','↓','→'][i]+'</button>').join('')}
   ${plan.canTurn?'<button data-key="KeyR" aria-label="Girar (R)">↺ Girar</button>':''}</div>
   <div class="wdActions"><button class="wdBack">Cancelar</button><button class="wdGood wdApply">${source?'Confirmar':'Colocar'}</button></div>`
  for(const b of edit.querySelectorAll('[data-key]'))b.onclick=()=>adjust(b.dataset.key)
  find('.wdBack').onclick=cancel
  find('.wdApply').onclick=()=>save({op:source?'move':'place',kind,cell:plan.cell,rot:plan.rot,...(source&&{from:source.cell})},kind)
  refresh()
  find('[data-key]').focus({preventScroll:true})
 }
 function cancel(){
  if(!plan)return back()
  if(source)browse(source)
  else if(anchor!=null)browse(null,anchor)
  else back()
 }
 const original=pieces.find(f=>f.cell===from)
 if(original)prepare(original.kind,original)
 else if(kind&&stock[kind])prepare(kind,null)
 else browse(pieces.find(f=>f.cell===selected)??pieces[0])
 return {adjust,cancel}
}
