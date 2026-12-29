import survey from '../geo/recorrido.json'
import {vistasAltas} from './caminoAlto.js'
import {bonanzaPlaces} from './bonanza.js'

// Each record gives the target, game coordinates, bearing from north, WGS84
// coordinates and an optional label for a closer look at a landmark.
const lastBolea=survey.findIndex(([id])=>id==='bolea-n322')+1
const extra=[
 ['cubillico21',215.74,-838.95,'Cubillico 21 · Callejón de bajada',-.45],
 ['bajada-cubillico',221,-850,'Cubillico · Entrada entre los pilares',-.464],
 ['explanada-cubillico',238,-871,'Cubillico · Árboles de la explanada',-1.859],
 ['subida-cubillico',241,-872,'Cubillico · Subida a las casas',2.43],
 ['solar-ayuntamiento',-44.6,-923.1,'Solar y paso a la Plaza Mayor',-3.42],
 ['bajada-barcelona',-34,-900.23,'Ayuntamiento desde la calle Barcelona',.762],
 ['casa-cazador',110.66,-1075.61,'Casa del Cazador desde Federico García Lorca',-.367],
 ['portal-cazador',123.75,-1079.14,'Portal del Cazador en Huertas',1.024],
 ['camino-cementerio',217,-1407,'Camino del Cementerio',-.32],
 ['cementerio',237,-1440,'Puerta del cementerio',.95],
 ['desvio-cementerio',21.3,-1835,'Cruce de la N-322 con el camino del cementerio',-.44],
 ['n322-bonanza',-43.9,-2305,'Entrada a Venta Bonanza',-.52],
 ...bonanzaPlaces.map((p,i)=>[['bonanza','canoil','itv'][i],...p])]
const extraViews=extra.map(([id,x,z,title,yaw])=>[
 id,x,z,-yaw*180/Math.PI,+(38.75-z/111001).toFixed(7),+(-2.45+x/86930).toFixed(7),title
])
export const locations=[...survey.slice(0,lastBolea),...vistasAltas,...survey.slice(lastBolea),...extraViews]
export function viewpoint(id,side){
 const row=locations.find(q=>q[0]===id)
 if(!row)return null
 const [,x,z,axis,lat,lng]=row
 const offset=side==='izq'?-57:side==='der'?57:0
 const heading=Math.round((axis+offset+360)*100)%36000/100
 // En el cruce hay dos pisos en las mismas X y Z. El tramo 74 y la
 // vista interior empiezan bajo la bóveda sin pasar por las entradas.
 const underBridge=id==='74-0'||id==='boveda'
 return {x,z,lat,lng,heading,yaw:-heading*Math.PI/180,underBridge}
}
