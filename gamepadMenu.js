// Los diálogos pueden abrirse encima de la guía, la pausa u otro diálogo.
// La cola y los resultados siguen siendo interactivos sin personaje activo.
export function menuPanel(mode){
 const dialog=document.querySelector('dialog[open]')
 if(dialog)return document.activeElement?.closest('dialog[open]')||dialog
 if(mode==='home')return document.querySelector('#guide:not([hidden])')||document.getElementById('home')
 if(mode==='initial')return document.getElementById('hud')
 if(mode==='housing')return document.querySelector('#housingChoice:not([hidden]),#fiestaChoice:not([hidden]),.jobAnswers:not([hidden])')
 if(mode==='blocked')return document.querySelector('#duelQueue:not([hidden]),#duelResult:not([hidden]),#lost:not([hidden])')
  ||document.querySelector('.loading #cancel')?.parentElement
 if(mode==='pause'||mode==='menu')return document.querySelector('#modal:not([hidden]) > .panel:not([hidden]),#bag:not([hidden]),#sales:not([hidden])')
}

const back={guide:'guideClose',duelQueue:'duelLeave',duelResult:'duelHome',lost:'return',loader:'cancel'}
export function goBack(root,action){
 if(root.matches('dialog')){
  const inner=root.querySelector('.histBack:not([hidden]),#endPreview:not([hidden]),#shopAgain')
  // Respetar el veto de una compra o guardado en curso y la vuelta del perfil.
  if(inner)inner.click()
  else if(root.requestClose)root.requestClose()
  else if(root.dispatchEvent(new Event('cancel',{cancelable:true})))root.close()
 }else if(back[root.id]){
  if(action==='cancel')root.querySelector('#'+back[root.id]).click()
 }else return false
 return true
}

function choices(root,selector='button:enabled,input:enabled,select:enabled,a[href]'){
 return [...root.querySelectorAll(selector)].filter(el=>{
  if(!el.getClientRects().length||el.closest('[inert],[hidden]'))return false
  const style=getComputedStyle(el)
  return style.visibility==='visible'&&style.pointerEvents!=='none'
 })
}

function focus(el){
 if(!el)return
 el.focus({preventScroll:true})
 el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}

function tabContent(root){
 if(root.id==='market')return root.querySelector('[data-offer][aria-pressed=true]')
 const mods=root.querySelector('.weaponPane:not([hidden]) .weaponMods:not([hidden])')
 if(mods)return mods.querySelector('[data-mod]')||root.querySelector('[data-weapons=mods]')
 // Entrar directamente en el grupo activo, incluso si hay decenas de diseños.
 const field=root.querySelector('.avScroll section:not([hidden]) [data-field]')
 return field?.querySelector('[aria-pressed=true]')||field?.querySelector('button:enabled')
  ||root.querySelector('.skinGrid:not([hidden]) .inspected,.padRows button:enabled')
  ||root.querySelector('.skinGrid:not([hidden]) button:enabled,.padBody section:not([hidden]) .padProfiles [aria-pressed=true]')
}

export function startMenu(root){
 if(root.id==='wardrobe')return focus(tabContent(root)||root.querySelector('nav [aria-pressed=true]'))
 if(root.id==='matchHistory'||root.id==='progressDialog'||root.id==='missionHistory'||root.id==='captureHistory')return focus(root.querySelector('nav:not([hidden]) [aria-pressed=true],.capFilters button')||root.querySelector('button'))
 const setting=root.querySelector('.gfxPresets [aria-pressed=true],.soundRow.master input')||root.querySelector('.gfxPresets button')
 if(setting)return focus(setting)
 if(root.contains(document.activeElement))return
 // Al esperar jugadores o cargar el mapa no seleccionar «Salir» por defecto.
 if(root.id==='loader')return
 if(root.id==='duelQueue')return focus(root.querySelector('#duelStart:enabled:not([hidden])')||root.querySelector('#duelList'))
 if(root.id==='home')return focus(root.querySelector('#connect:enabled'))
 if(root.id==='hud')return focus(root.querySelector('#begin'))
 focus(root.querySelector('#resume')||choices(root)[0])
}

function page(root,step){
 // En la lista se cambia de página. En la cabecera se cambia de modo.
 if(root.id==='walletHistory'){
  root.querySelector(step<0?'footer:not([hidden]) .waPrev:enabled':'footer:not([hidden]) .waNext:enabled')?.click()
  return
 }
 if(root.id==='captureHistory'&&!root.ownerDocument.activeElement?.closest('nav')){
  root.querySelector(step<0?'footer:not([hidden]) button:first-child:enabled':'footer:not([hidden]) button:last-child:enabled')?.click()
  return
 }
 if(root.id==='missionHistory'){
  const pages=root.ownerDocument.activeElement?.closest('.msPages')||(!root.querySelector('nav')&&root.querySelector('.msPages'))
  if(pages){
   pages.querySelector(step<0?'button:first-child:enabled':'button:last-child:enabled')?.click()
   return
  }
 }
 if(root.ownerDocument.activeElement?.closest('.histScroll')&&root.querySelector('.histPages,.histScroll[aria-busy]')){
  root.querySelector(step<0?'.histPrev:enabled':'.histNext:enabled')?.click()
  return
 }
 if(root.querySelector('.padSettings aside:not([hidden]) button:first-of-type:not([hidden])'))return
 const tabs=choices(root,'nav button[aria-pressed]:enabled')
 const i=tabs.findIndex(tab=>tab.getAttribute('aria-pressed')==='true')
 if(i<0||tabs.length<2)return
 const next=tabs[(i+step+tabs.length)%tabs.length]
 next.click()
 if(next.getAttribute('aria-pressed')==='true')focus(tabContent(root)||next)
}

function adjust(el,step){
 const before=el.value
 if(el.type==='range'){
  if(step>0)el.stepUp()
  else el.stepDown()
 }else{
  const options=[...el.options].filter(o=>!o.disabled&&!o.hidden)
  const i=options.indexOf(el.selectedOptions[0])
  if(!options.length)return
  const next=i<0?(step>0?0:options.length-1):(i+step+options.length)%options.length
  el.selectedIndex=options[next].index
 }
 if(el.value===before)return
 el.dispatchEvent(new Event('input',{bubbles:true}))
 el.dispatchEvent(new Event('change',{bubbles:true}))
}

const lists='.capScroll,.waScroll,.vgManual,.smList,.xpList,.histScroll,.missionScroll,#duelList,#duelRanking,#guide .panel,.padBody,.avScroll,.bg-scroll,.salesScroll,.woodScroll,.jsScroll,.navaOptions,.qiList,#playerProfile,#rows,#destinations,#weaponList'
const column=new WeakMap()

function layout(root,items,el,horizontal){
 const list=el.closest(lists)||root.querySelector(lists)
 const bounds=list?.getBoundingClientRect()
 const overflow=list?Math.max(0,list.scrollHeight-list.clientHeight):0
 const stage=root.querySelector('.avStage:not([hidden]),.skinStage:not([hidden])')
 const side=stage&&stage.getBoundingClientRect().right<=root.querySelector('.avOptions').getBoundingClientRect().left
 const boxes=[]
 for(const item of items){
  // Las flechas a ambos lados del arma duplican el ajuste del selector.
  if(item!==el&&item.matches('[data-cycle]'))continue
  const otherPane=side&&stage.contains(item)!==stage.contains(el)
  if(otherPane&&(!horizontal||el.closest('.tones')))continue
  // El ajuste ocupa toda su etiqueta aunque la barra esté alineada a la derecha.
  const {left,right,top,bottom}=(item.closest('label')||item).getBoundingClientRect()
  let offset=0
  if(overflow){
   // Desplegar la lista en el eje vertical para que las filas ocultas
   // por el desplazamiento no se mezclen con la cabecera ni el pie.
   if(list.contains(item)){
    if(horizontal&&item!==el&&(bottom<=bounds.top||top>=bounds.bottom))continue
    if(!horizontal)offset=list.scrollTop
   }else if(!horizontal&&top>=bounds.bottom-1)offset=overflow
  }
  boxes.push({item,otherPane,left,right,top:top+offset,bottom:bottom+offset,x:(left+right)/2,y:(top+bottom)/2+offset})
 }
 return boxes
}

function move(root,items,el,horizontal,step){
 const boxes=layout(root,items,el,horizontal)
 const from=boxes.find(b=>b.item===el)
 const last=column.get(root)
 const x=!horizontal&&last?.item===el&&last.x>=from.left&&last.x<=from.right?last.x:from.x
 let best,priority=Infinity,score=Infinity
 for(const b of boxes){
  if(b===from)continue
  const sameRow=b.top<from.y&&b.bottom>from.y||from.top<b.y&&from.bottom>b.y
  // Primero avanzar en la dirección pulsada, luego pasar al panel lateral
  // y sólo al llegar al borde dar la vuelta en la misma fila o columna.
  const gap=step*(horizontal?b.x-from.x:b.y-from.y)
  const order=gap<=0?2:b.otherPane?1:0
  if(order>priority)continue
  let distance=gap
  if(horizontal){
   if(b.otherPane){
    if(gap<=0)continue
    distance+=Math.abs(from.y-b.y)*2
   }else if(!sameRow)continue
  }else{
   // En filas de distinto ancho mantener la columna de partida. Si falta
   // una celda en la última fila, elegir la más próxima de esa misma fila.
   if(sameRow)continue
   const across=Math.max(0,b.left-x,x-b.right)
   distance+=Math.min(across,30)+Math.abs(b.x-x)*.01
  }
  if(order<priority||distance<score){priority=order;score=distance;best=b}
 }
 if(!best){
  // Cuando no hay nada que equipar, el selector es la única fila de la vista del arma.
  if(!horizontal&&el.closest('.skinWeapons')){
   focus(step<0?root.querySelector('nav [aria-pressed=true]'):
    root.querySelector('[data-weapons=mods][aria-pressed=true]')||root.querySelector('.skinTools select'))
  }
  return
 }
 column.set(root,{item:best.item,x:horizontal?best.x:x})
 focus(best.item)
}

export function navigate(root,action){
 if(action==='pagePrev'||action==='pageNext')return page(root,action==='pagePrev'?-1:1)
 const items=choices(root)
 if(!items.length)return
 const el=root.ownerDocument.activeElement,i=items.indexOf(el)
 const horizontal=action==='west'||action==='east'
 const step=action==='up'||action==='west'?-1:1
 if(i<0){
  if(action!=='accept')return focus(step>0?items[0]:items.at(-1))
  // Si el menú se abrió con ratón o teclado puede no haber foco previo.
  const primary=items.find(item=>['duelStart','resume','begin'].includes(item.id))
  if(primary)return primary.click()
  if(root.id!=='duelQueue')focus(items[0])
  return
 }
 if(horizontal&&el.matches('select,input[type=range]'))return adjust(el,step)
 if(action==='accept'){
  if(el.matches('select'))return adjust(el,1)
  const listen=el.closest('.soundRow')?.querySelector('.listen')
  if(el.type==='range'&&listen)return listen.click()
  return el.click()
 }
 move(root,items,el,horizontal,step)
}

export function scrollMenu(root,amount){
 if(!amount||root.classList.contains('targeting'))return
 const list=root.ownerDocument.activeElement?.closest(lists)
 const scroll=[list,...root.querySelectorAll(lists)].find(el=>el?.clientHeight&&el.scrollHeight>el.clientHeight)||root
 scroll.scrollTop+=amount
}
