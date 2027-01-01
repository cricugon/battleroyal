import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {publicMissions,soloMissionKinds,huntEligible,wineProgress} from '../server/wineProgress.js'

// La guía importa las mismas escenas que el juego, incluidas las coordenadas del mapa.
const {outputFiles}=buildSync({
 entryPoints:[fileURLToPath(new URL('../missionGuide.js',import.meta.url))],
 platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {guideRows}=bundle.exports
const completed=kinds=>Object.fromEntries(kinds.map(kind=>[kind,{runs:1}]))
const byId=rows=>Object.fromEntries(rows.map(row=>[row.id,row]))

test('Guía · catálogo completo sin sesión y en cada modo, incluidos vino y cordero antes de poder iniciarlos',()=>{
 const guest=guideRows(),online=guideRows({missions:{}}),solo=guideRows({local:true})
 assert.deepEqual(guest.map(r=>r.id).sort(),[...publicMissions].sort())
 assert.deepEqual(online.map(r=>r.id),guest.map(r=>r.id))
 assert.deepEqual(solo.map(r=>r.id).sort(),[...soloMissionKinds].sort())
 for(const row of [...online,...solo]){
  assert.ok(row.name&&row.place&&row.task&&row.unlock&&row.prize&&row.repeat)
  assert.ok(!JSON.stringify(row).includes('undefined'))
 }
 assert.ok(guest.every(r=>r.required.every(c=>c.met===null)))
 assert.ok(solo.every(r=>r.prize==='Sin monedas ni experiencia.'))
 assert.ok(online.every(r=>r.prize.includes('80 XP la primera vez')))
 const local=byId(solo),publicRows=byId(online)
 assert.deepEqual(local.wine.required.map(r=>r.kind),['mowing','forage','fiesta'])
 assert.ok(publicRows.wine.required.some(r=>r.kind==='housing'))
 assert.equal(publicRows.cordero.state,'Bloqueada')
 assert.equal(publicRows.fishing.state,'Desbloqueada')
 assert.equal(publicRows.kart.state,'Desbloqueada')
 assert.match(publicRows.ambush.unlock,/taxidermia/)
})

test('Guía · los siete encargos del Cazador coinciden con el servidor y no exigen pagar por el piso',()=>{
 const kinds=['mowing','forage','housing','fiesta','wine','cordero','harina']
 for(const except of [...kinds,null]){
  const missions=completed(kinds.filter(kind=>kind!==except))
  const guide=byId(guideRows({missions}))
  assert.equal(guide.hunt.state==='Desbloqueada',huntEligible({missions}))
  assert.deepEqual(guide.hunt.required.filter(r=>!r.met).map(r=>r.kind),except?[except]:[])
  if(!missions.wine)assert.equal(guide.wine.state==='Desbloqueada',wineProgress({missions}).wineEligible)
  assert.equal(guide.sphinx.state,'Bloqueada')
 }
 const all=byId(guideRows({missions:completed(publicMissions),access:{reserved:true,sphinxPaid:true}}))
 assert.match(all.mowing.prize,/6 monedas/)
 assert.match(all.mowing.state,/Repetible/)
 assert.match(all.housing.state,/reservado/)
 assert.match(all.sphinx.state,/confirmado/)
 assert.match(all.hunt.unlock,/Montero/)
 assert.match(all.ambush.prize,/Sin premio en monedas/)
 assert.equal(all.hunt.required.length,7)
})

test('Guía · las compras, la espera del Inversor y la visita a la Vega se distinguen de los encargos previos',()=>{
 const missions=completed(['wood','housing','hunt'])
 const locked=byId(guideRows({missions,access:{reserved:true,sphinxAt:Date.now()+3600000}}))
 assert.match(locked.sphinx.required[0].name,/Disponible el/)
 for(const id of ['sphinx','nava','pigs','hens','ambush'])assert.equal(locked[id].state,'Bloqueada')
 const ready=byId(guideRows({missions,access:{sphinxReady:true,knowsVega:true,garden:true,field:true}}))
 for(const id of ['sphinx','nava','pigs','hens','poaching'])assert.equal(ready[id].state,'Desbloqueada')
 assert.match(ready.pigs.task,/3\.000/)
 assert.match(ready.hens.unlock,/nivel 12/)
 assert.match(ready.cordero.prize,/20 monedas por entrega o 10/)
})

test('De piedra y madera · la visita solo depende del solar y no se repite al cambiar de propiedad',()=>{
 assert.equal(byId(guideRows({local:true})).builder,undefined)
 const lesson=(plot,runs=0)=>byId(guideRows({missions:{builder:{runs}},access:{plot}})).builder
 assert.equal(lesson(false).state,'Bloqueada')
 assert.equal(lesson(true).state,'Desbloqueada')
 assert.equal(lesson(true).required.length,1)
 assert.equal(lesson(true,1).state,'Completada')
 assert.equal(lesson(false,1).state,'Completada')
 assert.match(lesson(true,1).repeat,/Una vez por cuenta/)
})
