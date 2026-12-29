import strips from '../geo/sidewalks.json'
import {barcelonaCurb} from './barcelona.js'

// La acera gris continúa desde el edificio histórico hasta el ensanche.
export const walks=strips.filter((_,i)=>![40,41,193,194,195].includes(i))
walks.push([...strips[195],'greyPavers'])
walks.push([222.96,-847.41,217.61,-837.92,.76,0,0])
for(let i=1;i<barcelonaCurb.length;i++){
 walks.push([...barcelonaCurb[i-1],...barcelonaCurb[i],.65,0,0,'greyPavers'])
}

// Los bordillos giran alrededor de la esquina de la casa. Calcular el
// arco con las normales de las dos aceras, respetando ambos anchos.
export const sidewalkCorners=new Map()
for(const [x,z] of [
 ...barcelonaCurb.slice(0,-1),
 [216.3,-842.07],[217.61,-837.92], // Entrada del callejón de Cubillico
 [112.835,-1080.848],[113.568,-1080.152],[115.315,-1080.492],[116.748,-1080.997], // Cancela del Cazador
 [8.13,-1048.22], // Esquina del anexo de piedra frente a Bar Nuevo
 [66.961,-1091.939], // Avenida del Ayuntamiento, junto a la mesa de ping-pong
 [70.73,-863.98],[74.65,-859], // Mayor, acceso a Correos
 [102.83,-848.62],[104.51,-846.55],[101.37,-839.93],[104.22,-827.07], // Cubillico
 [101.82,-867.85],[101.16,-880.8],[103.11,-893.27],[119.16,-950.96], // Correos
 [109.31,-808.19], // Estanco, de Caracol a Mayor
 [119.31,-729.43],[118.76,-723.25],[127.07,-741.47], // Mayor alta y la cochera de Fragua
 [44.95,-980.14], // Iglesia 3, frente a las portadas
 [-54.07,-853.71], // Milagros, entre la casa roja y la tapia del patio
 [6.52,-936.88],[-5.63,-936.06], // Placeta de Mayor y Huertas
 [3.15,-944.81],[2.35,-953.05],[-.64,-953.39],[40.03,-1010.91],[49.62,-1019.79],[63.28,-1032.61],[76.06,-1037.51],
 [97.63,-1122.98],[94.34,-1149] // García Lorca, giro del seto y casa con celosía
]){
 const [a,b,,,from]=walks.find(w=>w[2]===x&&w[3]===z)
 const next=walks.find(w=>w[0]===x&&w[1]===z)
 const start=Math.atan2(x-a,b-z),end=Math.atan2(next[2]-x,z-next[3])
 const turn=Math.atan2(Math.sin(end-start),Math.cos(end-start))
 sidewalkCorners.set(next,{x,z,start,turn,from,to:next[4],finish:next[7]})
}
