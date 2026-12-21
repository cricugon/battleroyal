import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'

// Use the same walls, terrain and barriers as the server, without a WebGL client.
const dir=fileURLToPath(new URL('../',import.meta.url))
const {outputFiles}=await build({
 stdin:{resolveDir:dir,contents:`
  export {Pack} from './server/dogs.js'
  export {installObstacles,canMove,floorY} from './shared/physics.js'
  export {places,prng} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={}
new Function('module',outputFiles[0].text)(bundle)
const {Pack,installObstacles,canMove,floorY,places,prng}=bundle.exports
installObstacles()
const at=(x,z)=>({x,z,y:floorY({x,z})})
const spawns=places.map(([x,z])=>at(x,z)).filter(p=>canMove(p,p.x,p.z))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const start=100000

function duel(t,n=1){
 t.mock.method(Math,'random',prng(1234))
 const user=(id,team,pos)=>({...pos,id,team,dead:false,shieldUntil:0,connected:true,life:1})
 const owner=user('owner','red',at(-41,-884))
 const rivals=spawns.slice(0,n).map((pos,i)=>user('rival'+i,'blue',pos))
 const players=new Map([owner,...rivals].map(p=>[p.id,p]))
 const pack=new Pack(owner.team,owner,start)
 const bites=[]
 const match={players,spawns,now:start,
  damage(...args){bites.push({args,time:this.now-start});return true}}
 function advance(ms){
  for(let i=0;i<ms;i+=25){match.now+=25;pack.step(match,.025)}
 }
 return {owner,pack,match,rivals,bites,advance}
}

test('La jauría se reparte por el mapa, repone perros abatidos y termina a los 30 s',t=>{
 const {pack,match,rivals}=duel(t,12)
 const other=new Pack('blue',rivals[0],start)
 for(const p of [pack,other])p.step(match,0)
 assert.equal(pack.dogs.length,9)
 assert.equal(other.dogs.length,4)
 const ids=new Set()
 for(const d of [...pack.dogs,...other.dogs]){
  assert.ok(!ids.has(d.id))
  ids.add(d.id)
  assert.ok(canMove(d,d.x,d.z))
  for(const p of match.players.values())assert.ok(distance(d,p)>=14)
 }
 const killed=pack.dogs[0]
 assert.equal(other.kill(killed),false)
 assert.equal(pack.kill(killed),true)
 assert.equal(pack.kill(killed),false)
 pack.step(match,0)
 assert.equal(pack.dogs.length,8)
 match.now+=2500
 pack.step(match,0)
 assert.equal(pack.dogs.length,9)
 assert.ok(pack.dogs.some(d=>!ids.has(d.id)))
 assert.ok(!pack.dogs.includes(killed))
 match.now=start+30000
 pack.step(match,0)
 assert.equal(pack.dogs.length,0)
})

test('La persecución respeta las colisiones y da tiempo a responder entre dos mordiscos',t=>{
 const {pack,owner,match,rivals:[rival],bites,advance}=duel(t)
 pack.step(match,0)
 owner.life++
 assert.equal(pack.dogs.length,4)
 for(let i=0;i<200;i++){
  const before=pack.dogs.map(d=>({...d}))
  advance(25)
  assert.ok(pack.dogs.filter(d=>d.target===rival.id).length<=2)
  for(const [j,d] of pack.dogs.entries()){
   assert.ok(canMove(d,d.x,d.z))
   assert.equal(d.y,floorY(d))
   assert.ok(distance(d,before[j])<=8.5*.025+.0001)
  }
 }
 assert.equal(bites.length,2)
 assert.ok(bites[0].time>1500)
 assert.ok(bites[1].time-bites[0].time>=1800)
 for(const bite of bites)assert.deepEqual(bite.args,[rival,owner,'dogs',1])
})

test('En un duelo 1 contra 1 las patrullas alcanzan al rival tras su reaparición protegida',t=>{
 const {pack,match,rivals:[rival],bites,advance}=duel(t)
 rival.dead=true
 pack.step(match,0)
 const first=new Set(pack.dogs)
 advance(5000)
 rival.dead=false
 rival.shieldUntil=match.now+7000
 advance(7000)
 assert.equal(bites.length,0)
 advance(13000)
 assert.ok(pack.dogs.some(d=>!first.has(d)))
 assert.ok(bites.length>0)
})

test('Un perro rodea el contenedor de Huertas para llegar a su objetivo',t=>{
 const {pack,match,rivals:[rival],bites,advance}=duel(t)
 pack.step(match,0)
 pack.dogs.length=1
 const dog=pack.dogs[0]
 Object.assign(dog,at(-118.83,-892.63),{yaw:Math.PI,heading:Math.PI,steerAt:match.now,target:rival.id})
 Object.assign(rival,at(-118.83,-885.85))
 assert.ok(!canMove(dog,-118.83,-888.63))
 let detour=0
 for(let i=0;i<80;i++){
  advance(25)
  assert.ok(canMove(dog,dog.x,dog.z))
  detour=Math.max(detour,Math.abs(dog.x+118.83))
 }
 assert.ok(detour>1)
 assert.equal(bites.length,1)
})

test('Los perros no muerden a través del muro de Cubillico ni atacan a aliados o desconectados',t=>{
 const {pack,match,rivals:[rival],bites}=duel(t)
 pack.step(match,0)
 pack.dogs.length=1
 const dog=pack.dogs[0]
 Object.assign(dog,at(241.4,-819))
 Object.assign(rival,at(241.4,-820.2))
 assert.ok(distance(dog,rival)<1.3&&canMove(dog,dog.x,dog.z)&&canMove(rival,rival.x,rival.z))
 pack.step(match,0)
 Object.assign(rival,at(241.4,-818),{team:'red'})
 pack.step(match,0)
 Object.assign(rival,{team:'blue',connected:false})
 pack.step(match,0)
 assert.equal(bites.length,0)
 rival.connected=true
 pack.step(match,0)
 match.now+=1000
 pack.step(match,0)
 assert.equal(bites.length,1)
})
