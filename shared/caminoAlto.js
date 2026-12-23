// Las dos ramas del camino alto rodean la finca. Coordenadas en metros
// sobre la ortofoto del PNOA, alturas y acabados según las fotos de calle.
export const llegadaCuadras=[60.52,-606.83,'Cuadras de caballos',-25*Math.PI/180,'pin']
// Puntos para Recorrer Robledo, en orden desde la salida hasta el Calvario.
export const vistasAltas=[
 ['bolea-alto',26.27,-719.35,181,'Bolea · Subida entre las paredes de piedra'],
 ['camino-alto',30.73,-663.2,157,'Camino alto · Entrada al olivar'],
 ['cuadras',...llegadaCuadras.slice(0,2),25,'Cuadras de caballos · Entrada desde el camino'],
 ['boxes',63.44,-609.6,356,'Cuadras · Pesebres y boxes'],
 ['horquilla',87.75,-572.2,331,'Bifurcación · Vuelta hacia las cuadras'],
 ['porton-cuadras',112.65,-626.64,293,'Mayor · Portón verde y silo'],
 ['mayor-alto',126.63,-669.77,354,'Mayor · Regreso a la Cruz del Calvario']
].map(([id,x,z,heading,name])=>[id,x,z,heading,+(38.75-z/111000).toFixed(7),+(-2.45+x/86927).toFixed(7),name])

// Ante el testero sur queda un paso desde las rodadas hasta los boxes.
const rincon=[83.25,-578.88],vuelta=[87.38,-580.43]
const finca=[[92.44,-593.65],[99.7,-609.3],[104.02,-619.16]]
const blanca=[111.95,-636.9],entrada=[106.68,-625.68],salida=[108.61,-630.08]
const acceso=[118.47,-657.1],fin=[119.54,-660.6]
const pie=[[29.83,-717.44],[28.93,-715.52],[28.67,-705.1],[28.9,-697.12],
 [29.92,-686.66],[31.78,-673.73],[34.36,-657.37],[35.56,-651.11],[39.59,-645.21]]
const oeste=[[22.47,-715.39],[23.43,-711.4],[23.71,-699.14],[24.64,-688.55],
 [25.76,-680.54],[26.62,-673.52],[27.87,-663.83],[28.57,-656.23],[29.24,-650.75]]
const olivar=[oeste.at(-1),[42.63,-629.88],[54.59,-611.37],[69.94,-588],[76.02,-577.67]]
const sur=[[63.41,-607.23],[73.32,-591.82],rincon,vuelta,...finca]
export const piedraAlta=[
 {pts:olivar,height:.79,mesh:true},
 {pts:sur,height:.94,mesh:true},
 {pts:pie,height:.91},
 {pts:oeste,height:.82},
 {pts:[oeste[0],[18.39,-714.67],[9.18,-714.21],[-2.2,-713.93]],height:.48},
 {pts:[pie[0],[36.67,-721.12],[43.29,-721.83],[55.72,-727.26]],height:.62},
 {pts:[olivar.at(-1),[72.72,-575.47],[56.21,-571.36],[29.24,-564.57],[5.3,-557.21]],height:.61},
 {pts:[[32.86,-664.87],[43.42,-666.31],[58.95,-668.21],[59.43,-666.42]],height:.74},
 {pts:[[65.56,-667.43],[62.7,-692.37],[65.96,-694.6],[89.98,-701.19],[101.08,-712.09]],height:.69},
 {pts:[[110.46,-682.31],[111.83,-676.11],[115.43,-675.04]],height:.76}
]
const tapia=(pts,height)=>({pts,type:'wall',height,camino:'tapia',coping:true})
const porton=(a,b)=>({pts:[a,b],type:'gate',height:2.08,camino:'porton'})
const piedras=piedraAlta.map(({pts,height,mesh})=>({
 pts,type:'low',rough:true,camino:'piedra',height:mesh?height+.9:height,baseHeight:height,permeable:mesh
}))
// Sustituir solo las cinco líneas simplificadas del levantamiento original.
// Conservar los índices del resto, que también son semillas de los materiales.
export function cierresAltos(fences){
 const result=fences.slice()
 result.splice(243,5,piedras[0],piedras[1],tapia([blanca,[113.57,-640.54],acceso],2.08),
  porton(acceso,fin),{pts:[fin,[121.44,-667.14],[115.43,-675.04],[66.51,-658.73]],
   type:'wall',blocks:true,coping:true,hedge:3.43,color:0xd9d3c3,height:2.09})
 return [...result,...piedras.slice(2),tapia([finca.at(-1),entrada],2.06),porton(entrada,salida),
  tapia([salida,blanca],2.07),
  {pts:[[94.72,-617.23],[104.02,-619.16]],type:'wall',height:1.88,color:0xeee9da,coping:true}]
}

// Columnas de hormigón, postes de madera, y dos luminarias en la horquilla.
export const postesAltos=[
 [29.31,-716.59,-.84,.54],[31.42,-681.48,-.98,.16],[35.63,-651.88,-.88,.47],
 [69.26,-599.4,-.96,.28],[82.07,-579.96,-.62,.78],[87.32,-581.33,.96,.28],
 [97.29,-605.66,.92,.4,true],[105.16,-622.98,.92,.4,true],[120.38,-661.38,.96,.29,true],
 [134.43,-664.81,-.77,.64,true]
]
export const carteles=[[114.94,-626.64,.42,-.907]]
export const almendro=[72.41,-573.42]
export const arbolesAltos=[
 [26.64,-643.1,2.52],[49.39,-604.16,2.2],[58.71,-604.82,2.35],
 [71.46,-607.9,1.53],[78.4,-611.9,1.69],[85.84,-591.32,1.59],
 [92.37,-603.49,1.85],[96.66,-615.48,2.13],[77.31,-621.17,1.68],
 [109.97,-641.21,1.84],[51.25,-660.43,1.67],[64.72,-671.85,1.5],
 [70.6,-601.37,1.92],[81.63,-587.97,1.76],[90.04,-597.57,1.96],
 [88.95,-609.35,1.85],[77.46,-605.68,1.85],[96.35,-621.38,1.61],
 [103.95,-624.39,1.56],[110.32,-645.27,1.97],[105.2,-643.59,2.1],
 [73.45,-640.47,2.1],[91.32,-642.51,2.05],[64.51,-640.01,2.42],
 [64.3,-578.83,2.32],[49.71,-578.65,2.39],[57,-588.43,2.33],
 [44.61,-617.46,2.3],[36.71,-624.45,2.19],[41.58,-599.65,2.31]
]
export const elementosAltos=[
 ...postesAltos.map(([x,z,,,wood])=>[x,z,.126,wood?5.84:6.42,.09]),
 ...carteles.flatMap(([x,z,a,b])=>[-.65,.65].map(t=>[x+t*a,z+t*b,.078,1.83,.053])),
 [...almendro,.23,2.28,.174]
]
export const pradosAltos=[
 [...pie,[55.27,-648],[66,-662],[62.7,-692],[44.86,-722.02]],
 [...oeste,[1,-622],[-22,-704]],
 [...olivar,[72.72,-575.47],[8,-558.63],[-37,-616],[19.71,-639.88]],
 [...sur,[92.61,-616.54],[70.02,-617.78]],
 [[62.7,-692.37],[90.62,-700.13],[106.86,-687.52],[114,-675.71],[66.71,-659.28]]
]
export const corralAlto=[[39.57,-644.94],[77.61,-656.21],[115.66,-670.77],[121.21,-667.14],
 [113.38,-640.61],[104.02,-619.16],[85.7,-606.34],[78.83,-609.48],[62.61,-606.97],[58.15,-611.06]]
export const sembrado=[[91.31,-570.76],[113.51,-621.15],[159.4,-590],[171.66,-549.48],[85.37,-541.81]]
export const carrilesAltos=[
 [[123,-660],[119,-658.9],[99,-652.2],[76,-645],[59.62,-639.27]],
 [[112,-625.62],[107.71,-627.84],[103.54,-629.55],[88.23,-628.07]],
 [[61.83,-606.81],[64.02,-609.18],[70,-611.93],[77.44,-615.9]]
]
