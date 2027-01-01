import {roads} from './world.js'
import {national} from './shared/povedilla.js'
import {RIVER_ROAD} from './shared/river.js'
import {quarryRoad} from './shared/quarry.js'
import {path} from './streetMap.js'

// Salir del parque por Viveros y dar al coche espacio para cambiar
// de sentido en la explanada del bar, al otro lado de la mediana.
export const riverHighway=[...national.slice(0,-1),...RIVER_ROAD]
export const quarryHighway=[...national.filter(([,z])=>z<quarryRoad[0][1]),...quarryRoad]
export const riverWay=[[-159,-1076],...roads[3].pts.slice(1,7),
 [-62,-1039],[-58,-1038],[-54,-1040],[-36,-1057],[-25,-1062],[-18,-1063],[-15,-1060],[-21,-1052],
 ...roads[29].pts.slice(11),...roads[59].pts.slice(1,7),...riverHighway]
export function drawRiverRoute(g,marker,width){
 if(marker?.route)path(g,marker.quarry?quarryHighway:riverWay,null,'#09c5ad',width,false)
}
