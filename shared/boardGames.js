// La baraja usa 0..39 por palos. En el dominó el identificador es 7 * menor + mayor.
// El servidor conserva el pozo ordenado. Para calcular acciones basta conocer su tamaño.
export const suits=['oros','copas','espadas','bastos']
export const rank=id=>[1,2,3,4,5,6,7,10,11,12][id%10]
export const suit=id=>Math.floor(id/10)
export const points=id=>[11,0,10,0,0,0,0,2,3,4][id%10]
export const halves=id=>[Math.floor(id/7),id%7]
export const tileId=(a,b)=>7*Math.min(a,b)+Math.max(a,b)
export const stockSize=g=>g.stock.length??g.stock
export const pieceName=(game,id)=>id<0?'Boca abajo':game==='domino'?halves(id).join(' · '):
 ({1:'As',10:'Sota',11:'Caballo',12:'Rey'}[rank(id)]||rank(id))+' de '+suits[suit(id)]

function randomIndex(n){
 const u=new Uint32Array(1),limit=2**32-2**32%n
 do{crypto.getRandomValues(u)}while(u[0]>=limit)
 return u[0]%n
}

function around(g,seat){
 const i=g.order.indexOf(seat)
 return g.order.slice(i).concat(g.order.slice(0,i)).filter(s=>!g.out.includes(s))
}
function remaining(g,seat){
 return around(g,seat).filter(s=>s!==seat)
}
const sum=id=>Math.floor(id/7)+id%7
function opener(g){
 let best=-1
 for(const s of g.order)for(const id of g.hands[s]){
  const [a,b]=halves(id)
  const value=(a===b?100:0)+7*sum(id)+b
  if(value>best){best=value;g.first=id;g.turn=s}
 }
}
function countTiles(g){
 for(const s of g.order)g.scores[s]=g.hands[s].reduce((n,id)=>n+sum(id),0)
}

export function createGame(game,order){
 if(!['brisca','domino'].includes(game)||order.length<2||order.length>4||
  new Set(order).size!==order.length||order.some(s=>!Number.isInteger(s)||s<0||s>3))throw Error('Mesa inválida')
 const cards=game==='brisca'
 const g={game,order:[...order],hands:{},stock:[],turn:order[randomIndex(order.length)],phase:'play',
  scores:{},winner:null,serial:0,last:null,out:[]}
 if(cards){
  for(let id=0;id<40;id++)if(order.length!==3||id!==31)g.stock.push(id)
  g.trick=[]
  g.won=[]
  g.draw=[]
 }else{
  for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)g.stock.push(tileId(a,b))
  g.chain=[]
  g.passed=[]
 }
 for(let i=g.stock.length-1;i>0;i--){
  const j=randomIndex(i+1),t=g.stock[i]
  g.stock[i]=g.stock[j]
  g.stock[j]=t
 }
 for(const s of order){
  g.hands[s]=g.stock.splice(-(cards?3:7))
  g.scores[s]=0
 }
 if(cards)g.trump=g.stock[0]
 else{opener(g);countTiles(g)}
 return g
}

function exchange(g,seat){
 if(g.last?.kind==='swap'||!stockSize(g)||g.won.at(-1)!==seat||g.draw[0]!==seat)return
 const value=points(g.trump)?7:2
 if(rank(g.trump)!==value)return g.hands[seat].find(id=>rank(id)===value&&suit(id)===suit(g.trump))
}

export function legalMoves(g,seat=g.turn){
 if(g.winner!=null||seat!==g.turn||!g.hands[seat]||g.out.includes(seat))return []
 const hand=g.hands[seat]
 if(g.game==='brisca'){
  if(g.phase==='play')return hand.map(piece=>({move:'play',piece}))
  const piece=exchange(g,seat)
  return [{move:'draw'},...(piece==null?[]:[{move:'swap',piece}])]
 }
 const moves=[]
 for(const piece of hand){
  if(!g.chain.length){
   if(piece===g.first)moves.push({move:'play',piece})
   continue
  }
  const ends=halves(piece)
  if(ends.includes(g.chain[0][0]))moves.push({move:'play',piece,side:'left'})
  if(ends.includes(g.chain.at(-1)[1]))moves.push({move:'play',piece,side:'right'})
 }
 return moves.length?moves:[{move:stockSize(g)?'draw':'pass'}]
}

function win(g,seat,reason){
 g.winner=seat
 g.reason=reason
 g.turn=null
 g.phase='done'
}

// La expulsión usa el mismo tanteo y desempate que el final de la
// partida. Antes de la primera baza o ficha puede no haber desempate.
export function leadingSeats(g){
 const cards=g.game==='brisca'
 const start=cards?g.won.at(-1):g.closer
 const active=around(g,start??g.order[0])
 const best=(cards?Math.max:Math.min)(...active.map(s=>g.scores[s]))
 const tied=active.filter(s=>g.scores[s]===best)
 if(tied.length===1||start==null)return tied
 if(!cards)return [tied[0]]
 // También cuenta una baza ganada sin tantos.
 const last=g.won.findLast(s=>tied.includes(s))
 return last==null?tied:[last]
}

function playDomino(g,s,{move,piece,side}){
 if(move==='draw'){
  const id=g.stock.pop()
  g.hands[s].push(id)
  g.last.piece=id
  g.scores[s]+=sum(id)
  return
 }
 if(move==='pass')g.passed.push(s)
 else{
  const [a,b]=halves(piece)
  if(!g.chain.length)g.chain.push([a,b])
  else if(side==='left')g.chain.unshift(g.chain[0][0]===b?[a,b]:[b,a])
  else g.chain.push(g.chain.at(-1)[1]===a?[a,b]:[b,a])
  g.hands[s].splice(g.hands[s].indexOf(piece),1)
  g.scores[s]-=a+b
  g.passed=[]
  g.closer=s
  if(!g.hands[s].length)return win(g,s,'out')
 }
 nextDomino(g,s)
}
function nextDomino(g,s){
 const players=around(g,g.closer??s)
 if(players.every(i=>g.passed.includes(i))){
  return win(g,leadingSeats(g)[0],'blocked')
 }
 g.turn=remaining(g,s)[0]
}

function nextTrick(g){
 g.phase='play'
 g.draw=[]
 const players=around(g,g.won.at(-1)??g.order[0])
 const lead=players.find(s=>g.hands[s].length)
 if(lead!=null){g.turn=lead;return}
 win(g,leadingSeats(g)[0],'points')
}

function nextDraw(g){
 if(!g.stock.length||!g.draw.length)return nextTrick(g)
 g.turn=g.draw[0]
 g.phase='draw'
}

function nextCard(g,seat){
 const left=remaining(g,seat).find(s=>g.hands[s].length&&!g.trick.some(t=>t.seat===s))
 if(left!=null){g.turn=left;return}
 const lead=suit(g.trick[0].piece)
 const value=id=>(suit(id)===suit(g.trump)?200:suit(id)===lead?100:0)+
  (points(id)?10+points(id):rank(id))
 const eligible=g.trick.filter(t=>!g.out.includes(t.seat))
 const best=eligible.reduce((a,b)=>value(b.piece)>value(a.piece)?b:a)
 const total=g.trick.reduce((n,t)=>n+points(t.piece),0)
 g.scores[best.seat]+=total
 g.won.push(best.seat)
 Object.assign(g.last,{trick:g.trick,to:best.seat,total})
 g.trick=[]
 g.draw=around(g,best.seat).filter(s=>g.hands[s].length<3)
 nextDraw(g)
}

function playBrisca(g,s,{move,piece}){
 const hand=g.hands[s]
 if(move==='draw'){
  const id=g.stock.pop()
  hand.push(id)
  g.last.piece=id
  g.draw.shift()
  return nextDraw(g)
 }
 if(move==='swap'){
  g.last.taken=g.trump
  hand[hand.indexOf(piece)]=g.trump
  g.stock[0]=g.trump=piece
  return
 }
 hand.splice(hand.indexOf(piece),1)
 g.trick.push({seat:s,piece})
 nextCard(g,s)
}

export function play(g,seat,v){
 const action=legalMoves(g,seat).find(a=>a.move===v?.move&&a.piece===v.piece&&a.side===v.side)
 if(!action)return false
 g.last={kind:action.move,seat,...(action.piece!=null&&{piece:action.piece}),...(action.side&&{side:action.side})}
 g.serial++
 if(g.game==='domino')playDomino(g,seat,action)
 else playBrisca(g,seat,action)
 return true
}

export function forfeit(g,s){
 if(g.winner!=null||!g.order.includes(s)||g.out.includes(s))return false
 g.out.push(s)
 g.hands[s]=[]
 g.serial++
 g.last={kind:'forfeit',seat:s}
 const players=remaining(g,s)
 if(players.length===1)win(g,players[0],'forfeit')
 else if(g.game==='domino'){
  if(!g.chain.length)opener(g)
  else if(g.turn===s||players.every(i=>g.passed.includes(i)))nextDomino(g,s)
 }else if(g.phase==='draw'){
  g.draw=g.draw.filter(i=>i!==s)
  nextDraw(g)
 }else if(g.turn===s){
  if(!g.trick.length){
   const next=players.find(i=>g.hands[i].length)
   if(next==null)nextTrick(g)
   else g.turn=next
  }else if(g.trick.every(t=>g.out.includes(t.seat))){
   g.trick=[]
   nextTrick(g)
  }else nextCard(g,s)
 }
 return true
}
