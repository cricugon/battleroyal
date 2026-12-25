import {roads} from './world.js'
import {path} from './streetMap.js'
import {lane} from './shared/cementerio.js'
import {approachN322} from './shared/bonanza.js'
import {PARK as picnic,BAR} from './shared/cordero.js'

// Desde Viveros al rebaño y, de vuelta, las dos salidas del camino.
const picnicWay=[[picnic.x,picnic.z],...roads.find(r=>r.name==='Camino de Viveros').pts.slice(1),
 [-52.32,-1034.96],[-32.13,-1056.41],[-17.33,-1059.47],[-14.27,-1063.66]]
const viaHuertas=[...picnicWay,[9.13,-1050.39],[12.14,-1048.24],[25.11,-1035.44],[44.75,-1012.91],
 [52.03,-1018.37],[70.25,-1034.61],[81.65,-1047.58],[107.25,-1070.63],[112.75,-1072.37],
 [119.49,-1076.22],[126.42,-1082.43],[136.69,-1101],[143.68,-1114.24],[153.01,-1128.39],
 [163.26,-1139.3],[172.12,-1150.91],...lane.slice(0,10),[304,-1541]]
const viaNational=[[304,-1541],...lane.slice(10),...approachN322.slice(0,4).reverse(),
 [89.9,-1217.73],[75.23,-1189.86],[40.87,-1139.03],picnicWay.at(-1)]
const toBar=[...picnicWay.slice(0,-2),[BAR.x,BAR.z]]

export function drawCorderoRoute(g,guide,width){
 if(!guide)return
 if(guide==='back')path(g,viaNational,null,'#ffcb49',width,false)
 path(g,guide==='bar'?toBar:viaHuertas,null,'#09c5ad',width,false)
}
