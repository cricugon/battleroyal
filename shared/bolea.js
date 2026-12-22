import {cierresInicio} from './boleaInicio.js'
import {cierresSalida} from './boleaSalida.js'

// La Bolea desde las primeras casas hasta el ensanche de los adosados.
// Cotas comunes para las dos cocheras de piedra y la terraza sobre la cancela.
export const cocheras=[[-190.36,-783.7],[-180.37,-784.05],[-180.21,-794.42],[-190.61,-794.03]]
export const alero=46.34,cumbrera=47.72
const porche=[[-137.98,-782.26],[-130.89,-776.22]]
export const terraza=[...porche,[-126.61,-781.41],[-135.51,-782.24],[-135.51,-783.19],[-138.07,-783.03]]

export function faldonesGaraje(face){
 const [a,b,c,d]=cocheras
 const punto=([x,z],[X,Z],t,h=alero)=>[x+(X-x)*t,h,z+(Z-z)*t]
 for(const t of [.25,.75]){
  const p=punto(a,b,t,cumbrera),q=punto(d,c,t,cumbrera)
  for(const [A,B,m] of [[a,b,p],[d,c,q]])face([punto(A,B,t-.25),punto(A,B,t+.25),m])
  for(const u of [t-.25,t+.25])face([punto(a,b,u),p,q,punto(d,c,u)])
 }
}

// Los muros no forman un cercado continuo. Entre los bancales hay pasos
// al prado desde la curva de la calle Nueva y desde la calle de los adosados.
export const prado=[[-148,-775],[-157.85,-777.36],[-165.26,-778.41],[-193.08,-778.41],
 [-197.68,-776.92],[-169.91,-723.25],[-151.3,-744.22],[-153.67,-765.77]]
export const eras=[
 [1.01,.31,[[-151,-771.28],[-151.89,-774.9],[-157.84,-776.54],[-162.32,-777.35]]],
 [.74,.32,[[-162.4,-777.38],[-168.4,-777.72],[-171.3,-777.43]]],
 [.33,.24,[[-176.54,-777.38],[-183.87,-776.61],[-188.33,-774.72],[-191.09,-771.25]]],
 [.47,.23,[[-193.81,-768.14],[-190.11,-763.02],[-185.37,-755.17],[-182.5,-750.19]]],
 [.53,.32,[[-159.27,-774.19],[-157.96,-767.55],[-162.42,-758.56],[-166.6,-756.72],[-177.82,-755.61]]],
 [.34,.29,[[-164.43,-758.02],[-166.88,-766.75],[-170.51,-769.22],[-176.34,-768.27],[-184.06,-763.17]]],
 [.77,.36,[[-151.51,-744.93],[-162.87,-746.12],[-176.72,-743.25],[-180.43,-741.49]]]
]
export const cierresEras=eras.flatMap(([h,r,pts])=>pts.slice(1).map((b,i)=>[...pts[i],...b,h,r,h+.11]))
export const cierresBolea=[...cierresInicio,...cierresEras,...cierresSalida]

export const margenEra=[[-146.79,-774.7],[-149.24,-775.59],[-156.78,-777.32],[-165.26,-778.41],
 [-193.08,-778.41],[-196.44,-777.91],[-198.36,-777.04]]

export const deposito=[-160.13,-774.36,1.29]
