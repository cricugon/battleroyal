import survey from '../geo/recorrido.json'
import {vistasAltas} from './caminoAlto.js'

// Each record gives the target, game coordinates, bearing from north, WGS84
// coordinates and an optional label for a closer look at a landmark.
const lastBolea=survey.findIndex(([id])=>id==='bolea-n322')+1
export const locations=[...survey.slice(0,lastBolea),...vistasAltas,...survey.slice(lastBolea)]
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
