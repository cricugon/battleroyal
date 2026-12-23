// El patio del 31, entre Mayor y Cubillico. Ambos portones están cerrados
// y se saltan como los paños de ocultación. La medianera de atrás es alta.
const corner=[101.37,-839.93],house=[104.22,-827.07],works=[114.11,-841.4]
// La alfombra de césped llega hasta los portones y sigue el retranqueo de la casa.
const wall=[112.94,-832.8],end=[114.94,-834.03]
export const patioOutline=[corner,works,end,wall,[113.56,-829.24],[105.93,-827.47],house]
// X, Z, altura de la copa y orientación. Quedan libres ambos saltos y la obra.
export const palms=[[107.42,-831.82,4.14,.74],[112.63,-833.93,3.54,2.38],[104.76,-837.94,4.58,4.89]]
export const fountain=[111.61,-831.74,.87,1.37]
const facing=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const gateA=facing(corner,house,.626),gateB=facing(corner,house,.864)
const gateC=facing(works,corner,.083),gateD=facing(works,corner,.323)
const fence=(a,b,type='mesh',height=1.64)=>({pts:[a,b],type,height})
export const patioFences=[
 fence(corner,gateA),fence(gateA,gateB,'gate'),fence(gateB,house),
 fence(works,gateC,'rail'),fence(gateC,gateD,'gate'),fence(gateD,corner),
 fence(wall,end,'wall',2.52)
]
export const patioSegments=patioFences.map(({pts:[a,b],height,type})=>[
 ...a,...b,.102,height,type==='wall'?undefined:{height,spacing:1.44,post:0}
])
export const poles=[[100.98,-839.13],[101.34,-835.17]]
export const seat=[104.06,-825.43,.20887,.97794]
const [fx,fz,rim,jet]=fountain
export const patioCircles=[
 ...palms.map(([x,z,h])=>[x,z,.32,h,.185]),
 [fx,fz,rim,.42],[fx,fz,.2,jet,.22],
 ...poles.map(([x,z])=>[x,z,.09,6.12,.074]),
 ...[-.63,0,.63].map(t=>[seat[0]+seat[2]*t,seat[1]+seat[3]*t,.317,.99,.274])
]
