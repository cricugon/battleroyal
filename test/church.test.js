import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {Match} from '../dist/match.mjs'
import {EYE_HEIGHT,ITEMS} from '../shared/catalog.js'
import {stairFaces} from '../shared/spiral.js'

const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {churchBase,churchPoint,churchLocal,choirY,belfryY,pewRows,pewSides,churchFurniture} from './shared/church.js'
  export {installObstacles,canMove,moveStep,floorY,rayLimit,PLAYER_HEIGHT} from './shared/physics.js'
  export {advanceHeight} from './shared/motion.js'
  export {planVault,advanceVault} from './shared/vault.js'
  export {blocked,street} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {churchBase,churchPoint,churchLocal,choirY,belfryY,pewRows,pewSides,churchFurniture,installObstacles,
 canMove,moveStep,floorY,rayLimit,PLAYER_HEIGHT,advanceHeight,planVault,advanceVault,blocked,street}=api.exports
installObstacles()

const at=(u,v)=>({...churchPoint(u,v),yaw:0,jump:0,vy:0,deck:null})
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} ≠ ${b}`)
function go(p,u,v,roam=false){
 const {x,z}=churchPoint(u,v)
 moveStep(p,x-p.x,z-p.z,null,roam)
 assert.equal(advanceHeight(p,.025),false)
 close(p.x,x);close(p.z,z)
}
function clear([u,v,h],[a,b,y]){
 const p=churchPoint(u,v,h),q=churchPoint(a,b,y)
 const x=q.x-p.x,z=q.z-p.z,dy=q.y-p.y,d=Math.hypot(x,z,dy)
 return Math.abs(rayLimit(p.x,p.y,p.z,x/d,dy/d,z/d,d)-d)<.001
}

const modes=['Individual','Todos contra todos','Duelo por equipos']
for(const mode of modes){
 test('Iglesia · '+mode+' entra por el atrio, cruza la nave y sale a la calle por el trastero',()=>{
  const p=at(5.44,1.3)
  const roam=mode==='Individual'
  if(mode==='Duelo por equipos')p.team='blue'
  for(const [u,v] of [[5.44,-1],[5.44,-4.26],[17.2,-4.26],[17.2,-9.805],[22.6,-9.805]]){
   go(p,u,v,roam)
   close(p.y,churchBase)
   assert.equal(street(p.x,p.z),'Iglesia de la Purísima')
   assert.ok(blocked(p.x,p.z,.32,true)) // La huella sigue cerrada para vehículos.
  }
  go(p,24.6,-9.805,roam)
  assert.ok(p.y<churchBase)
  go(p,17.2,-9.805,roam)
  go(p,17.2,-4.26,roam)
  go(p,5.44,-4.26,roam)
  go(p,5.44,1.3,roam)
  assert.notEqual(street(p.x,p.z),'Iglesia de la Purísima')
 })
}

test('Los muros, la sacristía cerrada, los bancos, pilares y muebles impiden el paso',()=>{
 for(const [u,v] of [[8,0],[11,-8.536],[.16,-4.48],[0,-11.66],[23.58,-10.51],[0,-6.8],
  [3.68,-2.86],[3.68,-5.68],...pewRows.flatMap(u=>pewSides.map(([v,V])=>[u,(v+V)/2])),
  ...churchFurniture.map(([u,U,v,V])=>[(u+U)/2,(v+V)/2])]){
  const p=at(u,v)
  assert.equal(canMove(p,p.x,p.z),false,`u=${u}, v=${v}`)
 }
 const p=at(17.2,-4.26)
 for(const [u,h] of [[18.35,0],[18.54,.15],[18.9,.30],[19.25,.45],[19.52,.45]]){
  go(p,u,-4.26)
  close(p.y,churchBase+h)
 }
 go(p,17.2,-4.26)
 close(p.y,churchBase)
})

test('Dos tramos de nueve peldaños, rellano y vuelta. El coro se cruza por debajo sin cambiar de altura',()=>{
 const p=at(2,-4.48)
 close(floorY(p),churchBase)
 go(p,2,-3.06)
 for(let i=1;i<=9;i++){
  go(p,-(i-.5)*2.24/9,-3.06)
  close(p.y,churchBase+1.56*i/9)
 }
 go(p,-2.86,-3.06)
 go(p,-2.86,-4.48)
 close(p.y,churchBase+1.56)
 for(let i=1;i<=9;i++){
  go(p,-2.24+(i-.5)*2.24/9,-4.48)
  close(p.y,churchBase+1.56+1.56*i/9)
 }
 go(p,2,-4.48)
 assert.equal(p.deck,choirY)
 close(p.y,choirY)
 p.vy=4.62
 for(let i=0;i<32;i++){
  moveStep(p,.17,-.097)
  assert.ok(!advanceHeight(p,.025))
  assert.ok(churchLocal(p.x,p.z).u<3.53&&p.y>=choirY)
 }
 go(p,2,-4.48)
 go(p,-2.86,-4.48)
 go(p,-2.86,-3.06)
 go(p,2,-3.06)
 go(p,2,-4.48)
 assert.equal(p.deck,null)
 close(p.y,churchBase)
})

test('Los dinteles limitan la cabeza al saltar y no se cambia al coro saltando desde la nave',()=>{
 for(const [u,v,limit] of [[5.44,0,2.34],[17.2,-8.536,2.25],[23.55,-9.805,2.07],[2,-3.5,2.94]]){
  const p=at(u,v)
  p.vy=4.62
  for(let i=0;i<40;i++){
   assert.equal(advanceHeight(p,.025),false)
   assert.ok(p.jump+PLAYER_HEIGHT<=limit+.001)
   assert.equal(p.deck,null)
  }
  close(p.jump,0)
 }
})

test('Las balas cruzan las puertas y el pasillo central. El coro, los bancos y la mesa cubren a su altura',()=>{
 for(const [from,to] of [
  [[5.44,2,1.5],[5.44,-4.26,1.5]],[[17.2,-4.26,1.5],[17.2,-11,1.5]],[[25,-9.805,1.5],[17,-9.805,1.5]],
  [[1,-3.06,1.4],[-1,-3.06,1.4]],[[2,-4.48,4.52],[-2,-4.48,4.52]],[[2,-4.48,4.52],[20,-4.48,2]],
  [[1,-4.26,1.5],[20,-4.26,1.5]],[[5.44,-2,1.3],[17.2,-2,1.3]],[[17.2,-4.26,1.6],[21.5,-4.26,1.6]],
  [[2,-4.26,2.65],[5,-4.26,2.65]]
 ])assert.ok(clear(from,to),String(from))
 for(const [from,to] of [
  [[5.44,2,2.6],[5.44,-4,2.6]],[[7.5,1,1.5],[7.5,-4,1.5]],[[16,-4,1.5],[16,-11,1.5]],
  [[1,-4.48,1.4],[-1,-4.48,1.4]],[[2,-4.48,4.52],[2,-4.48,1]],[[2,-4.48,3.8],[5,-4.48,3.8]],
  [[5.44,-2,.75],[17.2,-2,.75]],[[17.2,-4.26,1.2],[21.5,-4.26,1.2]],
  [[2,-4.26,2.8],[5,-4.26,2.8]]
 ])assert.ok(!clear(from,to),String(from))
})

for(const duel of [false,true]){
 test('Iglesia · '+(duel?'Duelo por equipos':'Todos contra todos')+' permite hacer daño desde el coro y desde el pasillo',()=>{
  const m=new Match({now:900000,crowd:false})
  const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
  const b=m.join({id:'b',name:'Luis'},'pc',duel?'blue':undefined)
  for(const [p,u] of [[a,3.35],[b,14.4]]){
   Object.assign(p,at(u,-4.268),{shieldUntil:0,armor:0,weapons:[{id:'pistol',mag:ITEMS.pistol.mag},null]})
  }
  a.y=a.deck=choirY
  for(const [from,to] of [[a,b],[b,a]]){
   const x=from.x-to.x,z=from.z-to.z,hp=to.hp
   m.action(from,{type:'fire',yaw:Math.atan2(x,z),pitch:Math.atan2(to.y+1.251-from.y-EYE_HEIGHT,Math.hypot(x,z))})
   assert.ok(to.hp<hp)
  }
 })
}

test('La sala conserva la cota del coro al reconectar y al mirar el estado de otro jugador',()=>{
 const m=new Match({now:900000,crowd:false})
 const user={id:'a',name:'Ana'}
 const p=m.join(user)
 Object.assign(p,at(-1.6,-4.48))
 const target=churchPoint(2,-4.48)
 const yaw=Math.atan2(p.x-target.x,p.z-target.z)
 for(let i=0;i<40;i++){
  m.input(p,{yaw,pitch:0,right:0,forward:1})
  m.step(.025,m.now+25)
 }
 close(p.y,choirY)
 assert.equal(m.privateState(p).deck,choirY)
 assert.equal(m.publicState(p).deck,choirY)
 m.disconnect(p)
 const back=m.join(user)
 m.step(.025,m.now+25)
 close(back.y,choirY)
})

// Recorrido desde la plaza, pasando por la puerta baja del campanario y
// volviendo a entrar por la contigua desde el coro. Cada punto del caracol
// cae dentro de un peldaño, lejos de la línea que lo separa del siguiente.
const approach=[[5.44,1.3],[5.44,-4.26],[2,-4.26],[2,-3.06],[-2.86,-3.06],[-2.86,-4.48],
 [2,-4.48],[2,-3.06],[-.42,-3.06]]
const spiral=Array.from({length:35},(_,i)=>{
 const a=(38+i*12)*Math.PI/180
 return [-1.64+.68*Math.cos(a),-3.77+.68*Math.sin(a),choirY+(i+1)*5.98/35]
})
const route=[...approach,...spiral,[-2.15,-3.06],[-2.65,-3.76]]
// Posición de tiro junto al vano y blanco a pie de calle. Frente a la
// fachada oeste la siguiente casa deja una calle de apenas ocho metros.
const arches=[
 [-2.94,-3.755,-10.44,-3.755],
 [-2.05,-3,-2.05,7],
 [-2.05,-4.55,-2.05,-14.55]
]
function byArch([u,v,a,b]){
 const p=at(u,v),target=churchPoint(a,b)
 p.deck=p.y=belfryY
 p.yaw=Math.atan2(p.x-target.x,p.z-target.z)
 return p
}

test('El rellano y los 35 peldaños del caracol tienen caras con coordenadas finitas',()=>{
 const tops=new Set()
 stairFaces((points,side,n)=>{
  for(const point of points){
   assert.ok(point.length===3&&point.every(Number.isFinite),'Peldaño '+n+' · '+side)
  }
  if(side==='top')tops.add(n)
 })
 assert.equal(tops.size,36)
 assert.ok(tops.has(0))
})

for(const mode of modes){
 const solo=mode==='Individual',duel=mode==='Duelo por equipos'
 test('Campanario · '+mode+' recorre los 35 peldaños y vuelve a la plaza por el coro',()=>{
  const p=at(...approach[0])
  if(duel)p.team='red'
  function walk([u,v,h]){
   go(p,u,v,solo)
   if(h!=null){close(p.deck,h);close(p.y,h)}
  }
  route.forEach(walk)
  close(p.y,churchBase+9.1)
  assert.equal(p.deck,belfryY)
  for(const point of route.slice().reverse())walk(point)
  assert.equal(p.deck,null)
  close(p.y,floorY(p))
 })

 test('Campanario · '+mode+' permite saltar por los tres arcos y la caída es mortal al llegar al suelo',()=>{
  const m=solo?null:new Match({now:900000,crowd:false,duel})
  for(const [i,arch] of arches.entries()){
   const p=solo?{}:m.join({id:'a'+i,name:'Ana '+i},'pc',duel?'red':undefined)
   Object.assign(p,byArch(arch),{shieldUntil:0})
   assert.ok(canMove(p,p.x,p.z,solo))
   if(solo){
    p.vault=planVault(p)
    assert.ok(p.vault?.belfry)
    let fatal=false
    // Misma señal de muerte que consume Individual, con fotogramas desiguales.
    for(let n=0;n<100&&p.vault;n++){
     fatal=advanceVault(p,n%2?.016:.034)
     if(p.vault)assert.ok(!fatal)
    }
    assert.equal(fatal,true)
   }else{
    if(!duel&&i===0){
     p.bag.immunity=1
     m.action(p,{type:'use',item:'immunity'})
     assert.ok(p.immunityUntil>m.now)
    }
    m.action(p,{type:'jump'})
    assert.ok(p.vault?.belfry)
    for(let n=0;n<100&&p.vault;n++){
     m.step(.025,m.now+25)
     if(p.vault)assert.equal(p.dead,false)
    }
    assert.ok(p.dead&&p.hp===0&&p.deaths===1&&p.respawnAt>m.now)
   }
   assert.equal(p.vault,null)
   assert.equal(p.deck,null)
   assert.ok(p.y<churchBase&&canMove(p,p.x,p.z,solo))
   close(p.y,floorY(p))
  }
 })

 if(!solo)test('Campanario · '+mode+' permite hacer daño desde los tres arcos y responder desde la calle',()=>{
  for(const arch of arches){
   const m=new Match({now:900000,crowd:false,duel})
   const a=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
   const b=m.join({id:'b',name:'Luis'},'pc',duel?'blue':undefined)
   Object.assign(a,byArch(arch))
   Object.assign(b,at(arch[2],arch[3]))
   b.y=floorY(b)
   for(const p of [a,b]){
    assert.ok(canMove(p,p.x,p.z))
    Object.assign(p,{shieldUntil:0,armor:0,weapons:[{id:'pistol',mag:ITEMS.pistol.mag},null]})
   }
   for(const [from,to] of [[a,b],[b,a]]){
    const x=from.x-to.x,z=from.z-to.z,hp=to.hp
    m.action(from,{type:'fire',yaw:Math.atan2(x,z),pitch:Math.atan2(to.y+1.52-from.y-EYE_HEIGHT,Math.hypot(x,z))})
    assert.ok(to.hp<hp,'Disparo de '+from.name+' por '+arch)
   }
  }
 })
}

test('La escalera de caracol conserva el peldaño al reconectar y permite seguir hasta arriba',()=>{
 const m=new Match({now:900000,crowd:false})
 const user={id:'a',name:'Ana'}
 const p=m.join(user)
 Object.assign(p,at(...approach[0]))
 for(const [u,v] of [...approach,...spiral.slice(0,17)])go(p,u,v)
 m.step(.025,m.now+25)
 const height=spiral[16][2]
 close(m.privateState(p).deck,height)
 close(m.publicState(p).deck,height)
 m.disconnect(p)
 const back=m.join(user)
 m.step(.025,m.now+25)
 close(back.deck,height)
 close(back.y,height)
 for(const [u,v] of spiral.slice(17))go(back,u,v)
 close(back.y,belfryY)
})

test('El antepecho, el muro, la reja y la campana cubren sin tapar la vista por los huecos',()=>{
 const p=byArch(arches[0])
 p.yaw+=Math.PI
 assert.ok(!planVault(p))
 const wall=churchPoint(-4.5,-3.755)
 moveStep(p,wall.x-p.x,wall.z-p.z)
 assert.equal(p.deck,belfryY)
 assert.ok(churchLocal(p.x,p.z).u> -3)
 const z=-3.755
 assert.ok(clear([-2.935,z,10.7],[-8,z,4.9]))
 assert.ok(!clear([-2.935,z,10.7],[-8,z,2]))
 assert.ok(!clear([-2.8,-3,10.7],[-5,-3,10.7]))
 assert.ok(!clear([-1.4,z,10.7],[-.5,z,10.7]))
 assert.ok(!clear([-.55,z+.222,10.3],[-.3,z+.222,10.3]))
 assert.ok(clear([-.55,z+.278,10.3],[-.3,z+.278,10.3]))
 assert.ok(!clear([-2.6,z,11.8],[-2.6,z,12.25]))
})
