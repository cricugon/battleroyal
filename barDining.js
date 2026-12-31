import {barMenu,barOrderToken,canSit,seats} from './shared/barMenu.js'
import {coinIcon} from './online/coinIcon.js'
import {navigate} from './gamepadMenu.js'
import {touchDevice} from './touchDevice.js'
import {nearSalesBoard} from './shared/salesBoard.js'

const coins=n=>n+(n===1?' moneda':' monedas')
const effect=({hp,armor})=>(hp>0?'+':'')+hp+' vida'+(armor?' · +'+armor+' blindaje':'')

function options(drink){
 return Object.entries(barMenu).filter(([,item])=>!!item.drink===drink).map(([id,item])=>
  '<button data-dish="'+id+'" aria-pressed="false"><span>'+item.name+'<small>'+effect(item)+'</small></span>'+
  '<b aria-label="'+coins(item.price)+'">'+item.price+coinIcon+'</b></button>').join('')
}

export function createBarDining(p,{send,account,enter,resume,label,message,openSales}){
 const touch=touchDevice()
 const prompt=document.createElement('div')
 prompt.id='barTable'
 prompt.hidden=true
 prompt.innerHTML='<span></span><div><button id="barAct"></button><button id="barStand"></button></div>'
 document.getElementById('hud').append(prompt)
 const info=prompt.firstElementChild,actButton=prompt.querySelector('#barAct'),standButton=prompt.querySelector('#barStand')
 const menu=document.createElement('dialog')
 menu.id='barCarta'
 menu.setAttribute('aria-labelledby','barTitle')
 menu.innerHTML=`
  <header><h2 id="barTitle">Bar Nuevo</h2><strong></strong><button aria-label="Cerrar la carta">×</button></header>
  <div class="barList">
   <section><h3>Raciones</h3>${options(false)}</section>
   <section><h3>Bebidas y café</h3>${options(true)}</section>
  </div>
  <footer><span></span><button id="barPay"></button></footer>`
 document.body.append(menu)
 const balance=menu.querySelector('strong'),pay=menu.querySelector('#barPay'),summary=menu.querySelector('footer span')
 const rows=[...menu.querySelectorAll('[data-dish]')]
 const customers=Array(3),orders=Array(3)
 let selected,choice,customer=p,canAct=false,atBoard=false
 function sync(me,players){
  customer=me
  p.barSeat=me.barSeat
  p.barGuards=!!me.barGuards
  if(me.barSeat==null&&!p.barOrders&&!p.barAccess)return
  customers.fill(null)
  if(players)for(const a of players)if(a.barSeat!=null)customers[a.barSeat]=a
  if(me.barSeat!=null)customers[me.barSeat]=me
  for(let i=0;i<3;i++){
   const other=customers[i]
   if(me.barSeat!=null&&i!==me.barSeat&&other?.barItem&&orders[i]!==other.barItem){
    message(other.name+' ha pedido '+barMenu[other.barItem].name.toLowerCase()+'.')
   }
   orders[i]=other?.barItem
  }
  p.barOrders=p.barAccess?orders:null
  if(menu.open){
   if(me.barSeat==null||me.barItem||me.dead)finish()
   else if(menu.dataset.balance!==String(me.wallet))update()
  }
 }
 function update(){
  const cash=customer.wallet??0,guest=!account()
  balance.textContent=guest?'Invitado':coins(cash)
  menu.dataset.balance=String(customer.wallet)
  for(const row of rows){
   const id=row.dataset.dish
   row.disabled=guest||barMenu[id].price>cash
   row.setAttribute('aria-pressed',String(selected===row))
  }
  const item=selected&&barMenu[selected.dataset.dish]
  pay.disabled=!item||selected.disabled
  pay.textContent=item?'Pedir por '+coins(item.price):'Pedir'
  summary.textContent=guest?'Entra con tu cuenta para pedir.':!cash?'No te quedan monedas.':
   item?item.name+' · '+effect(item):'Elige una consumición.'
 }
 for(const row of rows)row.onclick=()=>{
  selected=row
  update()
  // Un segundo gesto confirma el gasto, también con el mando.
  if(!touch||label('pickup'))pay.focus({preventScroll:true})
 }
 function finish(play=true){
  if(!menu.open)return
  menu.close()
  if(play)resume()
 }
 pay.onclick=()=>{
  if(pay.disabled||customer.barSeat==null||customer.barPending||customer.barItem)return
  const item=selected.dataset.dish
  finish()
  send({type:'barOrder',item,request:barOrderToken()})
 }
 menu.querySelector('header button').onclick=()=>finish()
 menu.oncancel=e=>{e.preventDefault();finish()}
 menu.onkeydown=e=>{
  const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.code]
  if(dir){e.preventDefault();navigate(menu,dir)}
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
 }
 function act(){
  if(!canAct)return false
  if(atBoard){
   if(nearSalesBoard(p))openSales('board')
   return true
  }
  if(customer.barSeat==null){
   if(choice!=null)send({type:'barSit',seat:choice})
  }else if(!customer.barPending&&!menu.open){
   if(customer.barItem)send({type:'barEat'})
   else{
    enter()
    selected=null
    update()
    menu.showModal()
    menu.querySelector('.barList').scrollTop=0
    rows.find(row=>!row.disabled)?.focus({preventScroll:true})
   }
  }
  return true
 }
 function stand(){
  if(customer.barSeat!=null&&!customer.barPending&&!menu.open)send({type:'barStand'})
 }
 actButton.onclick=act
 standButton.onclick=stand
 const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
 const prefix=(action,key)=>{
  const k=label(action)||(touch?'':key)
  return k?k+' · ':''
 }
 function paint(enabled){
  const sitting=customer.barSeat!=null
  atBoard=enabled&&!!openSales&&nearSalesBoard(p)
  canAct=atBoard||enabled&&(sitting||p.barAccess&&canSit(p))
  if(prompt.hidden===!!canAct)prompt.hidden=!canAct
  if(!canAct)return
  let text
  if(standButton.hidden===sitting)standButton.hidden=!sitting
  if(atBoard){
   write(info,'Bar Nuevo · Ventas de jugadores')
   if(actButton.disabled)actButton.disabled=false
   text='Tablón de ventas'
  }else if(sitting){
   const item=barMenu[customer.barItem]
   const pending=!!customer.barPending
   text=pending?'Sirviendo…':item?(item.drink?'Beber':'Comer'):'Pedir'
   if(actButton.disabled!==pending)actButton.disabled=pending
   if(standButton.disabled!==pending)standButton.disabled=pending
   write(standButton,prefix('reload','R')+'Levantarse')
   write(info,item?item.name+'  ·  '+effect(item):
    'Vida '+(customer.hp??100)+'  ·  Blindaje '+(customer.armor??0)+(account()?'  ·  '+coins(customer.wallet??0):''))
  }else{
   let best=Infinity,free=0
   choice=null
   for(const [i,s] of seats.entries()){
    if(customers[i])continue
    free++
    const d=(s.x-p.x)**2+(s.z-p.z)**2
    if(d<best){best=d;choice=i}
   }
   write(info,free?'Mesa para tres  ·  '+free+(free===1?' silla libre':' sillas libres'):'Mesa completa')
   if(actButton.disabled===!!free)actButton.disabled=!free
   text=free?'Sentarse':'Sin sitio'
  }
  write(actButton,(actButton.disabled?'':prefix('pickup','E'))+text)
 }
 return {sync,paint,act,stand,finish}
}
