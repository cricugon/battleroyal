import {script} from './woodLesson.js'
import {boleaPlots} from './boleaPlots.js'
import {onFoot} from './birds.js'
import {homeFrame,homePlans} from './homes.js'
import {pickaxeOffer} from './farmStock.js'

export const TITLE='De piedra y madera'
export const RADIUS=2.1
const entries=new Map(boleaPlots.map(plot=>[plot.id,{x:plot.entry[0],z:plot.entry[1],yaw:homeFrame(plot).yaw}]))
export const builderEntry=id=>entries.get(id)
export const atBuilder=(p,entry)=>onFoot(p)&&Math.hypot(p.x-entry.x,p.z-entry.z)<=RADIUS&&Math.abs(p.y-entry.y)<1

const foreman='Albañil',helper='Peón'
const base=homePlans[0],total=homePlans.reduce((sum,h)=>sum+h.price,0)
const coins=value=>value.toLocaleString('es-ES')+' monedas'
const plans=[
 [foreman,'¡Buenas! Ya hemos medido tu solar. ¿Dónde quieres que te dejemos la puerta?'],
 ['Tú','De momento, donde está. ¿Cuánto me va a costar el resto?'],
 [foreman,'La casa básica, '+coins(base.price)+'. Pon tú '+base.wood+' de madera y '+base.stone+' de piedra.'],
 [foreman,'Nos vale la madera de la mochila, de tus almacenes de la Vega y del remolque si lo acercas.'],
 [helper,'Pa la piedra, compra un pico. Vale '+coins(pickaxeOffer.price)+' en Súper M o en el estanco.'],
 [foreman,'Sal por Huertas en coche o en Vespino, hacia Alcaraz. Gira a la derecha antes de El Horcajo.']
]
const quarry=[
 [foreman,'En la cantera, baja y mira a la roca. Dale a «Picar piedra». Pa parar, dale otra vez o apártate.'],
 [helper,'Mira, la piedra se va juntando en el remolquillo.'],
 ['Tú','¿Y cuántos viajes me tocan con eso tan chico?'],
 [foreman,'Ni uno. La piedra va derecha al inventario. Puedes guardar toda la que quieras.']
]
const extras=[
 [foreman,'Abre el menú de la casa aquí en la entrada o desde dentro. Ahí verás el coste de cada obra.'],
 [foreman,'Puedes ampliar por etapas. Cada una cuesta más. Las '+homePlans.length+' juntas suman '+coins(total)+'.'],
 [helper,'Con sótano, garaje, más plantas y balcones. Y dentro colocas los muebles a tu gusto.'],
 ['Tú','Pues dejadme la puerta aquí mismo.'],
 [helper,'¿Ves? Te dije que esperáramos pa bajarla de la furgoneta.']
]
export const builderLines=script([...plans,...quarry,...extras])
export const quarryShot=i=>i>=plans.length&&i<plans.length+quarry.length
export const filmMs=Math.round(builderLines.at(-1)[1]*1000)
