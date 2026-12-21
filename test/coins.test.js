import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'

const drops=m=>m.listLoot().filter(l=>l.item==='coin')
function duel(teams=['red','blue','red','blue']){
 const m=new Match({crowd:false})
 m.loot.clear()
 const players=teams.map((team,i)=>m.join({id:String(i),name:'Jugador'+i},'pc',team))
 return {m,players,step:()=>m.step(0,m.now+25)}
}
function beside(a,b,offset=0){
 Object.assign(a,{x:b.x+offset,y:b.y,z:b.z,jump:0,deck:null,vault:null,tunnel:false})
}

test('Las monedas requieren dos personas de cada equipo y nunca salen en la sala pública',()=>{
 for(const teams of [[null,null,null,null],['red','blue'],['red','blue','red'],['red','blue','red','red']]){
  const {m,players:[a,b]}=duel(teams)
  assert.ok(!('coins' in m.privateState(a)))
  m.eliminate(a,b,'pistol',b.life)
  assert.equal(drops(m).length,0)
 }
})

test('Un jugador deja una moneda más todas las que lleva, incluso si muere por caída',()=>{
 const {m,players:[a,b,c,d],step}=duel()
 assert.equal(m.privateState(b).coins,0)
 assert.ok(!('coins' in m.publicState(b)))
 m.eliminate(a,b,'pistol',b.life)
 assert.equal(drops(m)[0].count,1)
 // Un objeto que sigue en el suelo no caduca con el botín normal.
 a.respawnAt=m.now+125000
 m.step(0,m.now+121000)
 assert.equal(drops(m).length,1)
 const coin=drops(m)[0]
 m.action(b,{type:'pickup',id:coin.id})
 assert.equal(b.coins,0)
 beside(b,coin,.65)
 step()
 assert.equal(b.coins,1)
 assert.equal(drops(m).length,0)
 assert.equal(m.privateState(b).weight,0)
 assert.deepEqual(b.bag,{})
 m.eliminate(b,null,'fall')
 assert.equal(b.coins,0)
 assert.equal(m.eliminate(b,null,'fall'),false)
 assert.equal(drops(m)[0].count,2)
 beside(c,drops(m)[0],.4)
 beside(d,drops(m)[0],1.2)
 step()
 assert.equal(c.coins,2)
 assert.equal(d.coins,0)
 assert.ok(!m.roster().players.some(p=>'coins' in p))
 m.eliminate(c,d,'dogs',d.life)
 assert.equal(drops(m)[0].count,3)
 step()
 assert.equal(d.coins,3)
 assert.equal(drops(m).length,0)
})

test('No se puede coger dinero del suelo con la acción de la mochila, en coche o desde otra planta',()=>{
 const {m,players:[a,b,c],step}=duel()
 m.eliminate(a,null,'fall')
 const pile=drops(m)[0]
 beside(b,pile)
 m.action(b,{type:'pickup',id:pile.id})
 assert.deepEqual(b.bag,{})
 assert.equal(b.coins,0)
 // Una persona en coche y otra tres metros por encima.
 b.vehicle=m.cars[0]
 beside(c,pile);c.y+=3
 assert.equal(m.coins.collect([a,b,c]),false)
 b.vehicle=null
 beside(c,pile,.2)
 step()
 assert.equal(b.coins,1)
 assert.equal(c.coins,0)
 assert.equal(drops(m).length,0)
})

test('Se pausa la recogida al perder el mínimo, la reconexión conserva lo llevado y salir no genera dinero',()=>{
 const {m,players:[a,b,c,d],step}=duel()
 m.eliminate(a,null,'fall')
 beside(b,drops(m)[0])
 step()
 assert.equal(b.coins,1)
 m.disconnect(b)
 assert.equal(m.privateState(c).coinsActive,false)
 m.eliminate(c,null,'fall')
 assert.equal(drops(m).length,0)
 const same=m.join({id:b.id,name:b.name})
 assert.equal(same,b)
 assert.equal(m.privateState(b).coins,1)
 assert.equal(m.privateState(b).coinsActive,true)
 m.leave(b)
 assert.equal(drops(m).length,0)
 assert.equal([...m.coins.piles.values()].reduce((s,p)=>s+p.count,0),1)
 assert.equal(m.privateState(d).coinsActive,false)
})

test('Con más de dos por equipo, abandonar suelta solo las monedas en juego y cualquiera puede recuperarlas',()=>{
 const {m,players:[a,b,c],step}=duel(['red','blue','red','blue','blue'])
 m.eliminate(a,null,'fall')
 beside(b,drops(m)[0])
 step()
 m.leave(b)
 assert.equal(drops(m)[0].count,1)
 beside(c,drops(m)[0])
 step()
 assert.equal(c.coins,1)
 assert.equal(b.coins,0)
})
