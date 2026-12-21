// El patio del 31, entre Mayor y Cubillico. Ambos portones están cerrados
// y se saltan como los paños de ocultación. La medianera de atrás es alta.
const corner=[101.37,-839.93],house=[104.22,-827.07],works=[114.11,-841.4]
const facing=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const gateA=facing(corner,house,.626),gateB=facing(corner,house,.864)
const gateC=facing(works,corner,.083),gateD=facing(works,corner,.323)
const fence=(a,b,type='mesh',height=1.64)=>({pts:[a,b],type,height})
export const patioFences=[
 fence(corner,gateA),fence(gateA,gateB,'gate'),fence(gateB,house),
 fence(works,gateC,'rail'),fence(gateC,gateD,'gate'),fence(gateD,corner),
 fence([112.94,-832.8],[114.94,-834.03],'wall',2.52)
]
export const patioSegments=patioFences.map(({pts:[a,b],height,type})=>[
 ...a,...b,.102,height,type==='wall'?undefined:{height,spacing:1.44,post:0}
])
export const poles=[[100.98,-839.13],[101.34,-835.17]]
export const seat=[104.06,-825.43,.20887,.97794]
export const patioCircles=[
 ...poles.map(([x,z])=>[x,z,.09,6.12,.074]),
 ...[-.63,0,.63].map(t=>[seat[0]+seat[2]*t,seat[1]+seat[3]*t,.317,.99,.274])
]
