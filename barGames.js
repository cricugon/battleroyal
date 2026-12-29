import {canSitBoard,boardSeats,stakes,boardDrinks,boardSips,drinkBalance,sipping} from './shared/boardTable.js'
import {barOrderToken} from './shared/barMenu.js'
import {legalMoves,pieceName,suit,suits,rank} from './shared/boardGames.js'
import {pieceImage} from './barPieces.js'
import {coinIcon} from './online/coinIcon.js'
import {createQueueInvites,inviteLabel} from './online/queueInvites.js'
import {navigate} from './gamepadMenu.js'
import {touchDevice} from './touchDevice.js'
import {canKnock} from './shared/boardKnocks.js'
import {createBoardReaction} from './barKnockView.js'
import {visitCamera} from './barKeeperVisit.js'

const gameNames={brisca:'Brisca',domino:'Dominó'}
const coins=n=>n+(n===1?' moneda':' monedas')
const cash=n=>'<strong class="bgCash">'+n+coinIcon+'</strong>'
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const player=(b,s)=>escape(b.seats[s]?.name||b.names?.[s]||'Silla '+(s+1))
const tile=(game,id)=>'<img draggable="false" alt="'+pieceName(game,id)+'" src="'+pieceImage(game,id)+'">'
const button=(id,label,disabled=false,cls='')=>'<button type="button" class="'+cls+'" data-do="'+id+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
const main=(id,label,disabled)=>button(id,label,disabled,'bgGold')
function rules(){
 return `<section class="bgPanel bgRules">
 <h2>Reglas del Bar Nuevo</h2>
 <p>De dos a cuatro, todos por su cuenta. Quien se apunta primero elige juego y apuesta por persona. Las monedas se descuentan al empezar. El ganador cobra el bote completo. Si te retiras o agotas los 45 segundos del turno, pierdes tu apuesta. Desde fuera se ven todas las manos.</p>
 <p>Puedes dar un golpe aunque le toque a otro. Si el Tabernero viene a avisaros, el turno se pausa. Si vuelve, os echa y el bote es para quien iba ganando en ese momento. Si el líder dio el último golpe, se lo reparten los demás que seguían jugando.</p>
 <p>En brisca cuentan los puntos de las bazas ganadas. En dominó va delante quien tiene menos puntos en la mano. Si aún no se puede desempatar, se reparten el bote los empatados salvo quien dio el golpe.</p>
 <h3>Brisca</h3>
 <p>Tres cartas por persona, con la última del mazo descubierta para marcar el triunfo. Con tres jugadores se retira el dos de bastos. Puedes echar cualquier carta. Gana la más alta de triunfo o, si no hay, la más alta del palo que abrió la baza.</p>
 <p>De mayor a menor, as (11 puntos), tres (10), rey (4), caballo (3), sota (2), siete, seis, cinco, cuatro y dos (0). Quien gana la baza roba primero y abre la siguiente. Antes de robar puede cambiar el siete de triunfo por una carta de valor o el dos por una sin valor. El triunfo se roba al final.</p>
 <p>Gana quien sume más puntos. En caso de empate, quien ganó la última baza entre los empatados.</p>
 <h3>Dominó</h3>
 <p>Siete fichas por persona. Sale el doble más alto. Si no hay dobles, la de mayor suma y luego mayor extremo. Encaja un número igual en cualquiera de las dos puntas. Si valen ambas, elige dónde colocarla.</p>
 <p>Si no tienes jugada, roba de una en una hasta poder jugar. Con el pozo vacío, pasa. Gana quien se quede sin fichas. Si todos pasan, gana la mano con menos puntos. En empate se cuenta desde quien cerró la cadena, siguiendo el turno.</p>
 ${main('back','Volver a la mesa')}</section>`
}

function seats(b,me){
 const g=b.state
 return '<div class="bgSeats">'+b.seats.map((a,i)=>{
  const left=g?.out.includes(i),inGame=g?.order.includes(i)
  const status=left?'Se retiró':inGame?(g.game==='domino'?g.hands[i].length+' fichas':g.scores[i]+' pts'):
   !a?'Libre':b.admin===i?'Organiza':b.queue.includes(i)?'En cola':'En la silla'
  return '<span class="'+(g?.turn===i||g?.winner===i?'bgCurrent':'')+'"><b>'+
   (a||inGame?player(b,i)+(i===me?' · tú':''):'Silla '+(i+1))+'</b>'+status+'</span>'
 }).join('')+'</div>'
}

function lobby(b,me,wallet,game,stake,online){
 const ready=b.queue.includes(me),host=b.admin===me,locked=b.admin!=null
 const games=Object.keys(gameNames).map(key=>button(key,
  '<span class="bgSample">'+(key==='brisca'?tile(key,0)+tile(key,19):tile(key,10)+tile(key,48))+'</span>'+gameNames[key],
  locked&&game!==key,game===key?'bgChosen':'')).join('')
 const price=stake?coins(stake):'sin apuesta'
 const invite=online&&ready&&b.phase==='lobby'?'<button type="button" data-do="queueInvite" aria-haspopup="dialog">'+inviteLabel+'</button>':''
 return `<section class="bgPanel">
 <div class="bgRow"><h2>Bar Nuevo <small>Mesa de juegos</small></h2>${invite}${cash(wallet)}</div>
 ${seats(b,me)}
 <div class="bgTypes">${games}</div>
 <div class="bgBets"><b>Apuesta por persona</b>${stakes.map(n=>button('bet'+n,n?cash(n):'Gratis',locked&&n!==stake||n>wallet,n===stake?'bgChosen':'')).join('')}</div>
 <p>${b.phase==='starting'?'Preparando la partida…':ready?(host?
  (b.queue.length<2?'Falta otra persona en la cola. Tú decides cuándo empezar.':'Puedes empezar ya o esperar hasta tener cuatro.'):
  'Estás en cola. Empieza cuando dé la salida '+player(b,b.admin)+'.'):
  stake>wallet?'Te faltan monedas para esta apuesta.':locked?'La mesa juega a '+gameNames[game].toLowerCase()+'. Acepta para entrar en cola.':
  'Elige juego y apuesta. El ganador se lleva todo el bote.'}</p>
 <div class="bgRow bgButtons">${button('rules','Reglas')}${button('look','Mirar')}${button('stand','Levantarse')}
 ${ready?button('leave','Salir de la cola',b.phase!=='lobby')+(host?main('start','Empezar · '+b.queue.length+'/4',b.queue.length<2||b.phase!=='lobby'):''):
  main('join',(locked?'Aceptar':'Apuntarme')+' · '+price,stake>wallet||b.phase!=='lobby')}</div>
 </section>`
}

function drinks(b,seat,wallet,selected,round){
 const available=drinkBalance(b,seat,wallet),item=boardDrinks[selected]
 const count=b.seats.filter(Boolean).length,quantity=round?count:1
 const options=Object.entries(boardDrinks).map(([id,d])=>button(id,d.name+cash(d.price*quantity),
  d.price*quantity>available,id===selected?'bgChosen':'')).join('')
 const total=item?.price*quantity,action=round?'Invitar':'Pedir'
 const modes=count<2?'':`<div class="bgRow bgDrinkMode">
  ${button('single','Para mí',!!b.seats[seat]?.drink,round?'':'bgChosen')}
  ${button('round','Pedir ronda · '+count,false,round?'bgChosen':'')}</div>`
 const playing=b.phase==='playing'&&b.queue.includes(seat)
 const turn=playing?(b.state.turn===seat?'Te toca jugar. ':'Turno de '+player(b,b.state.turn)+'. ')+'El tiempo sigue corriendo.':''
 return `<section class="bgPanel bgDrinks">
  <div class="bgRow"><h2>Bebidas</h2>${cash(wallet)}</div>
  ${modes}
  <p>${round?'Pagas tú las '+count+' copas, incluida la tuya. Se sustituyen todas las bebidas. ':''}${boardSips} tragos por vaso, sin efectos.</p>
  <div class="bgRow">${options}</div>
  <p>${available<wallet?'Tras reservar tu apuesta te quedan '+coins(available)+'. ':''}
  ${Object.values(boardDrinks).every(d=>d.price*quantity>available)?'Saldo insuficiente. ':''}${turn}</p>
  <div class="bgRow">${button('back','Volver')}${main('order',item?action+' por '+coins(total):action,!item||available<total)}</div>
 </section>`
}

function lastPlay(b){
 const {game,state:g}=b,l=g.last
 if(!l)return 'Reparto inicial'
 if(l.trick)return player(b,l.to)+' gana la baza · +'+l.total
 const what=l.kind==='play'?pieceName(game,l.piece):l.kind==='pass'?'Pasa':
  l.kind==='draw'?'Roba':l.kind==='swap'?'Cambia el triunfo':'Se retira'
 return player(b,l.seat)+' · '+what
}
function tableInfo(g){
 if(g.game==='domino')return (g.chain.length?'Puntas '+g.chain[0][0]+' y '+g.chain.at(-1)[1]:g.first==null?'Primera ficha':'Abre '+pieceName(g.game,g.first))+' · Pozo '+g.stock
 return 'Triunfo · '+(g.stock?pieceName('brisca',g.trump):suits[suit(g.trump)])+' · Mazo '+g.stock
}
function table(b,me,choice,waiting){
 const {game,state:g}=b
 const moves=waiting?[]:legalMoves(g,me)
 const side=moves.filter(v=>v.move==='play'&&v.piece===choice)
 const turn=g.turn===me,hand=g.hands[me]||[]
 const prompt=waiting?'Recogiendo la baza…':!turn?'Turno de '+player(b,g.turn):
  side.length?'Elige la punta':moves.some(v=>v.move==='draw')?'Te toca robar':
  moves.some(v=>v.move==='pass')?'Sin jugada':game==='domino'?'Coloca una ficha':'Echa una carta'
 const log=g.trick?.length>1?g.trick.map(({piece})=>rank(piece)+' '+suits[suit(piece)]).join(' → '):lastPlay(b)
 const parts=hand.map(id=>{
  const legal=moves.some(v=>v.move==='play'&&v.piece===id)
  return button('piece'+id,tile(game,id),!legal,'bgPiece'+(id===choice?' bgChosen':''))
 }).join('')
 const actions=side.length?button('back','Volver')+main('left','Izquierda · '+g.chain[0][0])+main('right','Derecha · '+g.chain.at(-1)[1]):
  moves.filter(v=>v.move!=='play').map(v=>main(v.move,v.move==='swap'?'Cambiar por '+pieceName(game,g.trump):v.move==='draw'?'Robar':'Pasar')).join('')
 const winner=g.winner
 const done=winner!=null
 const why={out:'Sin fichas',blocked:'Cierre · '+g.scores[winner]+' puntos',points:g.scores[winner]+' puntos',forfeit:'Por retirada'}
 return `<section class="bgTop">
  <div class="bgRow"><h2>${gameNames[game]}</h2>${b.stake?'Bote '+cash(b.pot):'Sin apuesta'}
   ${seats(b,me)}${button('rules','Reglas')}${button('look','Mirar')}${done?'':button('stand','Salir')}</div>
 </section>
 ${done?`<section class="bgPanel bgResult"><small>Fin de la partida</small><h2>${me===winner?'¡Has ganado!':'Gana '+player(b,winner)}</h2>
  <p>${why[g.reason]}${b.stake?' · Bote '+cash(b.pot):''}</p>
  ${game==='domino'?g.order.filter(s=>!g.out.includes(s)).map(s=>player(b,s)+' · '+g.scores[s]).join(' &nbsp; '):''}
  <p>${b.phase==='paying'?'Confirmando el saldo…':'La mesa se prepara para otra partida.'}</p>${button('stand','Levantarse')}</section>`:
 `<section class="bgBottom">
 <div class="bgMeta"><span>${tableInfo(g)}</span><span>${log}</span></div>
 <div class="bgRow bgTurn"><b>${prompt}</b>${actions}
 ${b.queue.includes(me)?'<button type="button" class="bgKnock" data-do="knock" aria-label="Dar un golpe en la mesa" aria-keyshortcuts="G"><kbd>G</kbd>Golpe</button>':''}</div>
 <div class="bgHand">${parts}</div>
 </section>`}`
}

export function createBarGames(p,{socket,send,label,enter,resume,now,active,scene,knockSound}){
 const touch=touchDevice()
 const hud=document.getElementById('hud')
 const prompt=document.createElement('div'),watch=document.createElement('div')
 prompt.id='boardPrompt'
 watch.id='boardWatch'
 hud.append(prompt,watch)
 prompt.hidden=watch.hidden=true
 const menu=document.createElement('dialog')
 menu.id='barGames'
 menu.setAttribute('aria-label','Mesa de juegos del Bar Nuevo')
 menu.innerHTML=`<div class="bgContent"></div><output></output><time></time>
  <section class="bgVisitCaption" hidden><b></b><span></span></section>`
 document.body.append(menu)
 const invites=createQueueInvites(socket)
 const reaction=createBoardReaction(p,hud,menu,scene,knockSound)
 const body=menu.firstElementChild,time=menu.querySelector('time'),notice=menu.querySelector('output')
 const caption=menu.querySelector('.bgVisitCaption')
 const visiting=()=>b?.visit&&b.queue.includes(seat)
 function film(){
  const visit=b.visit,age=p.boardNow-visit.at
  const outcome=age>=9000
  let title='Tabernero',visible=visit.text.slice(0,Math.max(0,Math.floor((age-2600)/100)))
  if(outcome&&visit.expel){
   title='Fuera del bar'
   visible='Último golpe de '+visit.by+'. Se acabó la partida.'
   if(visit.paid){
    const name=s=>b.seats[s]?.name??b.names[s]
    const [first]=visit.paid
    title='Último golpe de '+visit.by
    if(visit.leader===first)visible=name(first)+' iba ganando y se lleva '+coins(b.pot)+'.'
    else if(visit.leader!=null)visible='El líder dio el golpe. '+(visit.paid.length===1?name(first)+' cobra ':'Los demás se reparten ')+coins(b.pot)+'.'
    else visible='Empate. '+(visit.paid.length===1?name(first)+' cobra ':visit.paid.map(name).join(', ')+' se reparten ')+coins(b.pot)+'.'
   }
  }else if(outcome&&b.state.winner==null){
   title='Se reanuda la partida'
   visible=b.state.turn===seat?'Te toca jugar.':'Turno de '+b.seats[b.state.turn].name+'.'
  }
  caption.hidden=!visible
  if(caption.firstElementChild.textContent!==title)caption.firstElementChild.textContent=title
  if(caption.lastElementChild.textContent!==visible)caption.lastElementChild.textContent=visible
  return visitCamera(p)
 }
 let me,b,seat,nearSeat,showHands=false,lastWatch,lastPrompt,lastMenu,choice,selected,screen='',game='brisca',stake=0,errorTimer
 let round=false
 const prefix=(action,key)=>(label(action)||(touch?'':key))?((label(action)||key)+' · '):''
 function draw(){
  if(!menu.open||!b||visiting())return
  const g=b.state,local=b.seats[seat]
  const until=(b.phase==='finished'?b.until:b.phase==='lobby'?local?.due||b.due:b.due)||0
  const wait=b.readyAt>now()
  const seconds=Math.max(0,Math.ceil((until-now())/1000))
  const timer=until&&!wait?seconds+' s':''
  if(time.textContent!==timer)time.textContent=timer
  if(invites.visible)return
  const next=[b.phase,b.round,b.game,b.stake,b.queue.join(),b.seats.map(a=>a?.id).join(),g?.serial,wait,me.wallet,choice,selected,screen,round,game,stake].join('/')
  if(lastMenu===next)return
  if(screen==='rules'&&body.querySelector('.bgRules'))return
  lastMenu=next
  const before=body.querySelector(':focus')?.dataset.do
  const playing=g&&b.queue.includes(seat)&&g.winner==null
  if(screen==='confirm'&&!playing)screen=''
  if(b.admin!=null){game=b.game;stake=b.stake}
  if(!g||g.turn!==seat)choice=undefined
  menu.classList.toggle('bgLive',!!g&&!screen)
  body.innerHTML=screen==='rules'?rules():screen==='drinks'?drinks(b,seat,me.wallet??0,selected,round):screen==='confirm'?
   '<section class="bgPanel"><h2>¿Dejar la partida?</h2><p>Si te levantas pierdes '+(b.stake?'tu apuesta de '+coins(b.stake):'la partida')+'.</p><div class="bgRow">'+main('back','Seguir jugando')+button('quit','Retirarme')+'</div></section>':
   g?table(b,seat,choice,wait):lobby(b,seat,me.wallet??0,game,stake,!!socket)
  const find=id=>body.querySelector('[data-do="'+id+'"]:enabled')
  const target=screen==='drinks'?find(before)||find('cubata')||find('back'):
   screen?find('back'):find('left')||find('draw')||find('pass')||
   body.querySelector('.bgPiece:enabled')||find('start')||find(before)||find('join')||find('rules')
  target?.focus({preventScroll:true})
  if(target?.classList.contains('bgPiece'))target.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function open(page='',invite=false){
  if(seat==null||!b)return
  if(!menu.open){
   const view=boardSeats[seat]
   p.yaw=view.yaw;p.pitch=view.pitch
   enter()
   menu.showModal()
  }
  screen=page
  round=invite
  selected=choice=lastMenu=undefined
  notice.textContent=''
  draw()
 }
 function finish(play=true){
  invites.close()
  if(!menu.open)return
  menu.close()
  screen=''
  if(play)resume()
 }
 function stand(){
  if(seat==null||visiting())return
  if(b.phase==='playing'&&b.queue.includes(seat))open('confirm')
  else send({type:'boardStand'})
 }
 function back(){
  if(visiting())return
  if(screen==='drinks')return finish()
  if(screen||choice!=null){screen='';choice=lastMenu=undefined;draw()}
  else finish()
 }
 function move(action){
  send({type:'boardMove',round:b.round,serial:b.state.serial,...action})
  choice=undefined
 }
 function knock(){
  if(!screen&&canKnock(b,seat,now()))send({type:'boardKnock',round:b.round})
 }
 menu.oncancel=e=>{e.preventDefault();back()}
 menu.onkeydown=e=>{
  if(visiting()){e.preventDefault();return}
  const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.code]
  if(dir){e.preventDefault();navigate(menu,dir)}
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
  if(e.code==='KeyR'&&!e.repeat&&!screen)stand()
  if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)knock()
 }
 body.onclick=e=>{
  const id=e.target.closest('button:enabled')?.dataset.do
  if(!id||seat==null||!b||visiting())return
  if(id==='queueInvite')return invites.open(b.game)
  if(id==='back')return back()
  if(screen==='drinks'){
   if(id==='round'||id==='single'){
    round=id==='round'
    selected=undefined
    draw()
   }else if(Object.hasOwn(boardDrinks,id)){
    selected=id
    draw()
    body.querySelector('[data-do="order"]:enabled')?.focus({preventScroll:true})
   }
   else if(id==='order'&&selected&&!me.barPending&&(round||!b.seats[seat]?.drink)){
    const order=round?{type:'boardRound',version:b.drinkVersion}:{type:'boardOrder'}
    finish()
    send({...order,item:selected,request:barOrderToken()})
   }
   return
  }
  if(id==='look')return finish()
  if(id==='knock')return knock()
  if(id==='stand')return stand()
  if(id==='quit')return send({type:'boardStand'})
  if(id==='rules')screen='rules'
  else if(id==='join')return send({type:'boardJoin',game,stake})
  else if(id==='leave')return send({type:'boardLeave'})
  else if(id==='start')return send({type:'boardStart'})
  else if(id==='domino'||id==='brisca')game=id
  else if(id.startsWith('bet'))stake=Number(id.slice(3))
  else if(b.state&&b.readyAt<=now()){
   const moves=legalMoves(b.state,seat)
   if(id.startsWith('piece')){
    const piece=Number(id.slice(5)),matches=moves.filter(v=>v.move==='play'&&v.piece===piece)
    if(matches.length===1)return move(matches[0])
    choice=piece
   }else{
    const found=moves.find(v=>v.move===id||(v.piece===choice&&v.side===id))
    if(found)return move(found)
   }
  }
  draw()
 }
 function sync(next){
  const was=seat
  const changed=screen==='drinks'&&round&&b?.drinkVersion!==next.board?.drinkVersion
  if(b?.round&&!next.board?.round){
   if(screen!=='drinks')screen=''
   stake=0
   choice=undefined
  }
  me=next
  seat=p.boardSeat=next.boardSeat
  b=p.board=next.board
  if(invites.visible&&(b?.phase!=='lobby'||!b.queue.includes(seat)))invites.close()
  // La escena es compartida, incluso desde Mirar o con la carta abierta.
  if(visiting()){
   if(!menu.open&&active())open()
   menu.classList.add('bgVisit')
   return
  }
  if(menu.classList.contains('bgVisit')){
   menu.classList.remove('bgVisit')
   caption.hidden=true
   lastMenu=undefined
  }
  if(!b||seat==null||screen==='drinks'&&(me.barPending||(round?b.seats.filter(Boolean).length<2:b.seats[seat]?.drink)))finish()
  else if(changed){
   selected=undefined
   announce('Ha cambiado la mesa. Vuelve a elegir la bebida.')
   draw()
  }
  else if(was==null&&active())open()
  if(!b?.state||seat!=null)showHands=false
 }
 function act(){
  if(prompt.hidden)return false
  if(seat!=null)open()
  else if(nearSeat!=null)send({type:'boardSit',seat:nearSeat})
  return true
 }
 function drink(){
  if(prompt.hidden||seat==null||!b||me.barPending||menu.open)return
  const glass=b.seats[seat]?.drink
  if(!glass)open('drinks')
  else if(glass.sips&&!sipping(glass,now()))send({type:'boardSip',sips:glass.sips})
 }
 function invite(){
  if(!prompt.hidden&&seat!=null&&!me.barPending&&!menu.open&&b.seats.filter(Boolean).length>=2)open('drinks',true)
 }
 prompt.onclick=e=>{
  const id=e.target.closest('button:enabled')?.dataset.do
  if(id==='stand')stand()
  else if(id==='drink')drink()
  else if(id==='invite')invite()
  else if(id)act()
 }
 function toggle(){
  if(seat!=null){invite();return true}
  if(watch.hidden)return false
  showHands=!showHands
  return true
 }
 watch.onclick=toggle
 function spectate(enabled){
  const g=b?.state
  const watching=!!(enabled&&g&&seat==null)
  if(watch.hidden===watching)watch.hidden=!watching
  if(watch.hidden)return
  const next=[b.round,g.serial,showHands,label('holster')].join('/')
  if(next===lastWatch)return
  lastWatch=next
  watch.innerHTML=button('watch',prefix('holster','T')+(showHands?'Ocultar manos':'Ver manos'))+
   (showHands?'<section><b>'+gameNames[g.game]+' · '+(g.winner!=null?'Gana '+player(b,g.winner):lastPlay(b))+'</b>'+
    g.order.filter(i=>!g.out.includes(i)).map(i=>'<div><span>'+player(b,i)+'</span>'+
     g.hands[i].map(id=>tile(g.game,id)).join('')+'</div>').join('')+'</section>':'')
 }
 function paint(enabled){
  if(b)p.boardNow=now()
  if(visiting()&&!menu.open&&active())open()
  draw()
  reaction.paint(enabled||menu.open)
  if(menu.open&&visiting()){
   prompt.hidden=watch.hidden=true
   return film()
  }
  if(!b&&prompt.hidden&&watch.hidden)return
  spectate(enabled)
  const available=!!(enabled&&b&&(seat!=null||b.phase==='lobby'&&canSitBoard(p)))
  if(prompt.hidden===available)prompt.hidden=!available
  if(prompt.hidden)return
  const sitting=seat!=null
  const glass=b.seats[seat]?.drink,busy=sipping(glass,p.boardNow)||glass?.sips===0
  const next=[sitting,b.phase,b.seats.map(a=>a?.id).join(),b.game,b.queue.join(),b.state?.turn,label('pickup'),label('heal'),label('holster'),me.barPending,glass?.item,glass?.sips,busy].join('/')
  if(lastPrompt===next&&sitting)return
  let best=Infinity
  nearSeat=null
  if(b.phase==='lobby')boardSeats.forEach((s,i)=>{
   const d=(s.x-p.x)**2+(s.z-p.z)**2
   if(!b.seats[i]&&d<best){nearSeat=i;best=d}
  })
  if(lastPrompt===next)return
  lastPrompt=next
  const heading=b.game?gameNames[b.game]+(b.state?' · En juego':' · '+b.queue.length+'/4 en cola'):'Brisca y dominó'
  const amount=glass?' · '+boardDrinks[glass.item].name+' · '+glass.sips+'/'+boardSips+' tragos':''
  const serve=me.barPending?'Sirviendo…':busy?'Bebiendo…':prefix('heal','Q')+(glass?'Beber':'Pedir')
  const treat=sitting&&b.seats.filter(Boolean).length>1?button('invite',prefix('holster','T')+'Pedir ronda',me.barPending):''
  prompt.innerHTML='<span>'+heading+(sitting&&b.state?.turn===seat?' · Tu turno':'')+amount+'</span>'+
   (sitting?button('open',prefix('pickup','E')+'Ver mesa')+button('drink',serve,me.barPending||busy)+treat+button('stand',prefix('reload','R')+'Levantarse'):
    nearSeat==null?button('busy','Mesa llena',true):main('sit',prefix('pickup','E')+'Sentarse'))
 }
 function announce(text){
  if(!menu.open)return
  notice.textContent=text
  clearTimeout(errorTimer)
  errorTimer=setTimeout(()=>notice.textContent='',3600)
 }
 return {sync,paint,act,stand,drink,finish,toggle,announce,portrait:reaction.portrait}
}
