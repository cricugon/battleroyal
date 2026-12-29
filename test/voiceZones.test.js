import test from 'node:test'
import assert from 'node:assert/strict'
import {voiceZone} from '../shared/voiceZones.js'
import {vegaEntry,vegaEnd,plots} from '../shared/vega.js'
import {deep,beach,docks,parking} from '../shared/arquillo.js'
import {cubilloEntry,mechanic,practice} from '../shared/cubillo.js'
import {DUEL_BOUNDS} from '../shared/perimeter.js'
import {roadX,bonanzaPlaces} from '../shared/bonanza.js'
import {lane,gate,roadCheck} from '../shared/cementerio.js'
import {RIVER_GATE,RIVER_ENTRY,RIVER_ROAD,RIVER_SPOTS} from '../shared/river.js'
import {HORCAJO,ALCARAZ,POVEDILLA,spur} from '../shared/povedilla.js'

const point=([x,z])=>({x,z})
const north=z=>({x:roadX(z),z})
function check(zone,points){
 for(const p of points)assert.equal(voiceZone(p),zone,JSON.stringify(p))
}

test('La orilla y las barcas comparten zona, igual que el taller y su explanada o toda la Vega',()=>{
 check('la laguna del Arquillo',[parking,beach,...docks,deep])
 check('El Cubillo',[cubilloEntry,practice,mechanic])
 check('la Vega',[vegaEntry,plots[9].inside,{x:vegaEntry.x,z:vegaEnd+1}])
})

test('La proximidad se mantiene hasta salir del perímetro de Robledo por cada acceso',()=>{
 check(null,[...DUEL_BOUNDS.map(point),{x:-60,z:-900},north(-1240),point(lane[0]),RIVER_GATE])
 check('la N-322 hacia Albacete',[north(-1242),north(-1850),north(-2250)])
 check('Venta Bonanza',[north(-2260),...bonanzaPlaces.map(point)])
 check('el camino del Cementerio',[point(lane[1]),...gate.map(point),roadCheck])
})

test('Los viajeros del sur comparten la N-322 hasta el desvío del río o de Povedilla',()=>{
 check('la N-322 hacia Jaén',[RIVER_ENTRY,HORCAJO,ALCARAZ,point(RIVER_ROAD[0]),point(spur[0])])
 check('el río',[...RIVER_ROAD.slice(1).map(point),...RIVER_SPOTS])
 check('Povedilla',[...spur.slice(1).map(point),POVEDILLA])
})
