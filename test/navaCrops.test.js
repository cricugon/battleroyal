import test from 'node:test'
import assert from 'node:assert/strict'
import {navaPlots} from '../shared/nava.js'
import {cropChoices,cropStage,yieldQuote} from '../shared/navaCrops.js'
import {normalizeGear,shopOrder,tractors,tools,orderLimit,stockLimit} from '../shared/navaShop.js'

const now=1800000000000
const rig={tractors:['nava'],tools:Object.keys(tools),selected:'nava'}
const pick=(plot,field,time,gear,id)=>cropChoices(plot,field,time,gear).find(c=>c.choice===id)

test('Jules · precio y duración de las pasadas, cambio de modelo y reservas por superficie',()=>{
 let gear=normalizeGear()
 for(const [id,price,seconds] of [['sierra',1500,0],['vega',2840,0],['nava',10000,6]]){
  const q={item:id,action:'buy'}
  const r=shopOrder(gear,q)
  assert.equal(r.amount,-price)
  assert.equal(r.gear.selected,id)
  assert.equal(tractors[id].passMs,seconds*1000)
  assert.equal(tractors[id].manual,id!=='nava')
  assert.ok(!gear.tractors.includes(id))
  assert.ok(shopOrder(r.gear,q).error)
  gear=r.gear
 }
 const select=shopOrder(gear,{action:'select',item:'sierra'})
 assert.equal(select.amount,0)
 assert.equal(select.gear.selected,'sierra')
 assert.equal(gear.selected,'nava')
 const buy=area=>shopOrder(gear,{item:'barley',action:'buy',area})
 for(const area of [-1,0,1.5,'10000',orderLimit+1])assert.ok(buy(area).error)
 for(let area=0;area<stockLimit;area+=orderLimit)gear=buy(orderLimit).gear
 assert.ok(buy(1).error)
})

test('Jules · encargar todas las labores deja beneficio positivo por debajo de la mitad en toda La Nava',()=>{
 for(const plot of navaPlots)for(const crop of ['barley','oats','wheat'])for(const feed of ['pig','poultry','none']){
  for(const id of ['sierra','vega']){
   const gear={...rig,tractors:[id],selected:id,stock:{[crop]:plot.area,[feed]:plot.area}}
   const plow=pick(plot,{},now,gear)
   const sow=pick(plot,plow.field,now,gear,crop)
   const fertilize=pick(plot,sow.field,now,sow.gear,feed)
   const harvest=pick(plot,fertilize.field,sow.field.readyAt,gear)
   const all=[plow,sow,fertilize,harvest].filter(step=>step.choice!=='none')
   assert.ok(all.every(c=>c.manual&&!c.error&&c.hireCost>0))
   const net=yieldQuote(plot,crop,feed).net
   const profit=net-all.reduce((s,c)=>s+c.hireCost,0)
   assert.ok(profit>0&&profit<net/2,[plot.id,id,crop,feed,profit,net].join(' '))
  }
 }
})

test('La Nava · plazos desde la siembra y márgenes netos por hectárea',()=>{
 const plot=navaPlots[0]
 for(const [id,hours,seed,profit] of [['barley',18,103,1008],['oats',21,197,1246],['wheat',24,293,1482]]){
  const gear={...rig,stock:{[id]:plot.area,pig:plot.area}}
  const sow=pick(plot,{stage:'plowed'},now,gear,id)
  const ready=now+hours*3600000
  assert.equal(sow.field.readyAt,ready)
  assert.equal(sow.gear.stock[id],0)
  const pig=pick(plot,sow.field,now+6000,sow.gear,'pig')
  assert.equal(pig.field.readyAt,ready)
  assert.equal(pig.gear.stock.pig,0)
  const quote=yieldQuote(plot,id,'pig')
  assert.deepEqual(quote,{seed,cost:100,net:profit,gross:seed+100+profit})
  const poultry=yieldQuote(plot,id,'poultry')
  assert.equal(poultry.cost,150)
  assert.equal(poultry.net,profit+44)
  const none=pick(plot,sow.field,now+6000,sow.gear,'none')
  for(const field of [none.field,sow.field]){
   assert.equal(cropStage(field,ready-1),field.stage)
   const [harvest]=cropChoices(plot,field,ready,sow.gear)
   assert.equal(harvest.action,'harvest')
   assert.equal(harvest.amount,0)
   const [sale]=cropChoices(plot,harvest.field,ready+6000,sow.gear)
   assert.equal(sale.amount-seed,profit/2)
  }
 }
})

test('La Nava · dejar sin abono da la mitad del beneficio con purín en las veinte fincas',()=>{
 for(const plot of navaPlots)for(const id of ['barley','oats','wheat']){
  const pig=yieldQuote(plot,id,'pig')
  assert.equal(yieldQuote(plot,id).net,Math.round(pig.net/2))
  const purchase=shopOrder(rig,{action:'buy',item:id,area:plot.area})
  assert.equal(purchase.amount,-pig.seed)
  const short=pick(plot,{stage:'plowed'},now,{...rig,stock:{[id]:plot.area-1}},id)
  assert.ok(short.error)
  assert.ok(!short.gear)
 }
})
