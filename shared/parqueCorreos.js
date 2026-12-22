// Correos baja hacia el norte. La entrada ancha del parque queda en el
// extremo sur, entre la tapia del solar y el arranque del muro de piedra.
const lerp=([x,z],[a,b],t)=>[x+(a-x)*t,z+(b-z)*t]
const mouth=[127.87,-1005.86],bend=[132.1,-1036.14]
const north=[143.23,-1030.74],east=[153.78,-1031.14],south=[149.92,-1002.77]
export const parkOutline=[mouth,bend,north,east,south]
const inner=[[131.49,-1008.57],[134.74,-1031.16],[142.58,-1027.51],[150.06,-1027.78],[147.22,-1006.42]]
export const parkPaths=parkOutline.map((pt,i)=>{
 const j=(i+1)%parkOutline.length
 return [pt,parkOutline[j],inner[j],inner[i]]
})
export const parkMeadow=[mouth,south,[146.58,-976.28],[134.11,-977.97],[123.66,-979.7],[127.23,-1001.28]]
// La verja da la vuelta por la calle lateral y termina contra el edificio.
const flank=[116.99,-1069.78],returnEnd=[129.46,-1076.76]
export const barracksGarden=[north,bend,flank,returnEnd,[136.78,-1053.38],[144.12,-1032.87]]

export const parkTrees=[
 [129.71,-1013.64,2.52,true],[131.94,-1030.73,2.82,true],
 [137.24,-1005.41,2.35,true],[145.95,-1004.22,2.17,true],
 [151.51,-1020.43,2.37,true],[152.47,-1026.96,2.68,true],
 [134.2,-1039.68,3.54,true],[132.25,-1047.72,3.75,true],
 [124.06,-1063.54,2.93,true],[128.4,-1071.36,2.65,true]
]
// Bancos del paseo y banco de la esquina de la Fragua, mirando a Correos.
export const seats=[
 [129.52,-1011.85,.138,-.9904],[130.74,-1020.65,.138,-.9904],
 [131.74,-1027.92,.138,-.9904],[151.91,-1022.88,-.135,.9908],
 [150.32,-1011.32,-.135,.9908],[146.74,-1030.03,.9993,-.0379],
 [118.02,-942.29,-.483,.876]
]
export const lanterns=[[131.89,-1009.04],[134.64,-1026.85],[147.85,-1027.89],[147.33,-1006.48]]
export const board=[129.24,-1009.64,-.138,.9904]
export const sculpture=[140.58,-1017.14]

// Los segmentos del pretil son más cortos en el tramo que gana altura.
// Cada vano de la verja blanca constituye un peldaño horizontal.
export const stoneWalls=[],ironFence=[]
function run(list,a,b,n,low,high=low){
 for(let i=0;i<n;i++){
  const h=low+(high-low)*(i+.5)/n
  list.push([...lerp(a,b,i/n),...lerp(a,b,(i+1)/n),h])
 }
}
run(stoneWalls,[123.73,-979.81],[127.23,-1001.28],1,.42)
run(stoneWalls,[127.23,-1001.28],mouth,1,.42)
run(stoneWalls,lerp(mouth,bend,.105),bend,9,.36,1.31)
run(stoneWalls,north,east,1,.91)
run(stoneWalls,east,south,1,.91)
run(stoneWalls,south,mouth,1,.91)
run(ironFence,bend,flank,13,2.28)
run(ironFence,flank,returnEnd,5,2.28)
run(ironFence,returnEnd,barracksGarden[4],9,2.28)
run(ironFence,bend,north,4,2.28)
run(ironFence,north,barracksGarden[5],1,2.28)

export const parkSegments=[
 ...stoneWalls.map(([x,z,a,b,h])=>[x,z,a,b,.186,h,{height:h,spacing:1.44,post:0}]),
 ...ironFence.map(([x,z,a,b,h])=>[x,z,a,b,.12,h])
]
const [x,z,u,v]=board
parkSegments.push([x-.67*u,z-.67*v,x+.67*u,z+.67*v,.072,1.87,undefined,[.08,1.26,-.3,.81]])
export const parkCircles=[
 ...lanterns.map(([x,z])=>[x,z,.1,3.63,.053]),
 ...seats.flatMap(([x,z,u,v])=>[-.64,0,.64].map(t=>[x+t*u,z+t*v,.32,1.04,.28])),
 [...sculpture,1.17,.29,1.14]
]
