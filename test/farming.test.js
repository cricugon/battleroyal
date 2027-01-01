import test from 'node:test'
import assert from 'node:assert/strict'
import {tools,crops,dayAt,ready,needed,waterUntil,workFarm,advanceFarm} from '../shared/farming.js'

const start=Date.UTC(2026,6,9,13),day=86400000
function field(plot={rows:3,cols:5}){
 const farm={cells:{},water:null}
 const stock={tools:{hoe:true,can:true,shovel:true,sickle:true},seeds:{},produce:{}}
 const act=(action,index,now=start,crop)=>workFarm(plot,farm,stock,{action,index,crop},now)
 function sow(i,crop='beans',now=start){
  stock.seeds[crop]=(stock.seeds[crop]??0)+1
  assert.equal(act('till',i,now),null)
  assert.equal(act('sow',i,now,crop),null)
 }
 return {farm,stock,act,sow,advance:now=>advanceFarm(plot,farm,now)}
}

test('Huerta · ciclos, rebrotes, valor total de una semilla y recogida con la hoz',()=>{
 assert.equal(Object.keys(crops).length,8)
 for(const {price} of Object.values(tools))assert.ok(price>=20&&price<=30)
 for(const [id,spec] of Object.entries(crops)){
  assert.ok(spec.price>=5&&spec.price<=15)
  const {act,farm,stock,sow,advance}=field()
  sow(0,id)
  sow(1,id)
  assert.equal(stock.seeds[id],0)
  let now=start
  for(let cut=0;cut<spec.harvests;cut++){
   const days=cut?spec.regrow:spec.days
   assert.equal(needed(farm.cells[0]),days)
   for(let i=0;i<days;i++){
    assert.ok(!ready(farm.cells[0]))
    assert.ok(act('harvest',0,now))
    assert.equal(act('water',0,now),null)
    if(!cut)assert.equal(act('water',1,now),null)
    assert.ok(act('water',0,now+1))
    assert.equal(farm.cells[0].growth,i)
    now+=day
    advance(now)
   }
   assert.ok(ready(farm.cells[0]))
   assert.equal(act('harvest',0,now),null)
   assert.ok(act('harvest',0,now))
   assert.equal(stock.produce[id],(cut+1)*spec.yield)
   if(!cut)assert.ok(ready(farm.cells[1]))
  }
  assert.equal(farm.cells[0],undefined)
  const factor=stock.produce[id]*spec.sell/spec.price
  assert.ok(factor>=5&&factor<=10)
 }
})

test('Huerta · retirar una mata exige hoz, deja tierra sin labrar y respeta el riego de las demás',()=>{
 const {act,farm,stock,sow,advance}=field()
 sow(5)
 sow(6)
 assert.equal(act('dig',0),null)
 assert.equal(act('dig',1),null)
 assert.equal(act('open',0),null)
 stock.tools.sickle=false
 assert.match(act('uproot',5),/hoz/)
 stock.tools.sickle=true
 const before=structuredClone(stock)
 assert.ok(act('harvest',5))
 assert.ok(act('uproot',0))
 assert.equal(act('uproot',5),null)
 assert.equal(farm.cells[5],undefined)
 assert.deepEqual(stock,before)
 assert.ok(act('uproot',5))
 advance(start+60000)
 assert.equal(farm.cells[5],undefined)
 assert.equal(farm.cells[6].watered,dayAt(start))
 assert.equal(act('till',5,start+60000),null)
 assert.ok(act('uproot',5,start+60000))
})

test('Huerta · si la mata madura antes de confirmar se conserva y solo se puede retirar el rebrote verde',()=>{
 const {act,farm,stock,sow}=field()
 sow(0,'tomato')
 const {days,yield:units}=crops.tomato
 for(let i=0;i<days;i++)assert.equal(act('water',0,start+i*day),null)
 const now=start+days*day
 assert.ok(!ready(farm.cells[0]))
 assert.match(act('uproot',0,now),/madura/)
 assert.ok(ready(farm.cells[0]))
 assert.deepEqual(stock.produce,{})
 assert.equal(act('harvest',0,now),null)
 assert.equal(act('uproot',0,now),null)
 assert.equal(farm.cells[0],undefined)
 assert.deepEqual(stock.produce,{tomato:units})
 assert.equal(stock.seeds.tomato,0)
})

test('Huerta · se pierde la mata tras tres días completos sin riego, también al volver sin conexión',()=>{
 const {act,farm,sow,advance}=field()
 sow(0)
 sow(1)
 sow(2)
 act('water',0)
 act('water',1)
 advance(start+day)
 advance(start+3*day)
 assert.equal(farm.cells[0].growth,1)
 assert.equal(farm.cells[2].growth,0)
 assert.equal(act('water',0,start+3*day),null)
 advance(start+4*day)
 assert.equal(farm.cells[0].growth,2)
 assert.deepEqual(farm.cells[1],{type:'dry'})
 assert.deepEqual(farm.cells[2],{type:'dry'})
 assert.ok(act('water',1,start+4*day))
 assert.ok(act('uproot',1,start+4*day))
 assert.equal(act('till',1,start+4*day),null)
 assert.equal(farm.cells[1].type,'soil')
 advance(start+365*day)
 assert.equal(farm.cells[0].type,'dry')
 assert.equal(advance(start+365*day),false)
})

test('Huerta · fechas civiles de Madrid, incluidos los cambios de hora',()=>{
 const next=(a,b)=>dayAt(Date.parse(b))-dayAt(Date.parse(a))
 assert.equal(next('2026-03-28T22:59:59Z','2026-03-28T23:00:00Z'),1)
 assert.equal(next('2026-03-28T23:00:00Z','2026-03-29T21:59:59Z'),0)
 assert.equal(next('2026-03-28T23:00:00Z','2026-03-29T22:00:00Z'),1)
 assert.equal(next('2026-10-24T22:00:00Z','2026-10-25T22:59:59Z'),0)
 assert.equal(next('2026-10-24T22:00:00Z','2026-10-25T23:00:00Z'),1)
})

test('Huerta · validación de parcela, herramientas, siembra e inventario',()=>{
 const {act,stock,farm,sow}=field({cols:4,rows:2,widths:[4,2]})
 for(const i of [6,7,8,-1,'0',.5,undefined,NaN])assert.ok(act('till',i))
 assert.ok(act('__proto__',0))
 assert.ok(act('sow',0,start,'tomato'))
 const owned=stock.tools
 stock.tools={}
 assert.ok(act('till',0))
 assert.ok(act('dig',0))
 stock.tools=owned
 sow(0)
 assert.ok(act('till',0))
 assert.ok(act('dig',0))
 assert.equal(act('till',1),null)
 for(const id of ['__proto__','constructor',['tomato'],'tomato','nada'])assert.ok(act('sow',1,start,id))
 assert.equal(farm.cells[1].type,'soil')
 stock.tools={}
 assert.ok(act('water',0))
 assert.ok(act('harvest',0))
 assert.deepEqual(stock.produce,{})
})

test('Regueras · 30 casillas tardan 15 minutos, sin saltar al comienzo de otra fila',()=>{
 const {act,advance,farm,sow}=field({cols:30,rows:4})
 for(let i=29;i>=0;i--)assert.equal(act('dig',i),null)
 sow(30)
 sow(59)
 sow(89)
 assert.equal(act('dig',90),null)
 assert.ok(act('open',2))
 assert.equal(act('open',0),null)
 assert.equal(waterUntil(farm),start+900000)
 assert.ok(act('open',90))
 assert.ok(act('fill',29))
 advance(start+29999)
 assert.equal(farm.cells[30].watered,null)
 advance(start+30000)
 assert.equal(farm.cells[30].watered,dayAt(start))
 advance(start+899999)
 assert.equal(farm.water.cursor,29)
 assert.equal(farm.cells[59].watered,null)
 advance(start+900000)
 assert.equal(farm.cells[59].watered,dayAt(start))
 assert.equal(farm.cells[89].watered,null)
 assert.equal(farm.water,null)
 assert.equal(waterUntil(farm),0)
 assert.equal(act('open',90,start+900000),null)
})

test('Regueras · curvas, cierre a mano y restitución del terreno',()=>{
 const {act,farm,sow,advance}=field()
 for(const i of [7,2,1,0,8])assert.equal(act('dig',i),null)
 assert.ok(act('dig',5)) // Segunda boca.
 assert.ok(act('dig',6)) // Bifurcación.
 sow(12)
 sow(13)
 assert.equal(act('open',0),null)
 assert.deepEqual(farm.water.path,[0,1,2,7,8])
 assert.equal(act('close',undefined,start+120000),null)
 advance(start+150000)
 assert.equal(farm.cells[12].watered,dayAt(start))
 assert.equal(farm.cells[13].watered,null)
 assert.equal(act('fill',2,start+150000),null)
 assert.equal(act('till',2,start+150000),null)
 assert.equal(act('open',0,start+150000),null)
 assert.deepEqual(farm.water.path,[0,1])
 const other=field()
 for(const i of [1,2,7])assert.equal(other.act('dig',i),null)
 assert.ok(other.act('dig',6)) // Circuito cerrado.
})

test('Regueras · al volver se aplican los riegos a su fecha exacta, también a medianoche',()=>{
 const {farm,act,sow,advance}=field()
 const before=Date.UTC(2026,6,9,21,59,15)
 for(const i of [0,1])act('dig',i)
 sow(5)
 sow(6)
 act('open',0,before)
 const serialized=JSON.parse(JSON.stringify(farm))
 advance(before+30000)
 advance(before+60000)
 assert.equal(farm.cells[5].growth,1)
 assert.equal(farm.cells[6].growth,0)
 advance(before+2*day)
 advanceFarm({cols:5,rows:3},serialized,before+2*day)
 assert.deepEqual(serialized,farm)
 assert.equal(farm.cells[6].growth,1)
})
