// El camino se estrecha al este y termina dentro de la misma alambrada.
// La línea queda abierta entre los dos extremos que lindan con las casas.
export const cubillicoMesh=[
 [230.31,-867.17],[236.79,-874.17],[238.59,-881],[238.65,-890.07],
 [240.35,-892.51],[244.89,-892.41],[253.97,-893.03],[257.54,-892.82],
 [262.96,-889.13],[267.62,-882.29],[273.39,-876.12],[278.67,-866.38],
 [282.64,-859.15],[285.72,-849.32],[290.78,-835.88],[293.86,-831.96],
 [301.77,-829.32],[308.14,-825.46],[308.08,-816.53],[307.2,-813.8],
 [305.26,-813.3],[296.59,-818.57],[289.91,-821.06],[277.41,-827.79],
 [266.65,-832.29],[258.73,-837.78]
]
const left=[224.38,-859.9],right=[229.06,-859.51]
const west=[222.61,-860.29],east=[230.87,-858.41]
const bank=[[238.87,-852.9],[239.55,-849.14]]
export const yardAsphalt=[
 ...cubillicoMesh,[260.3,-841.92],[251.56,-846.66],[240.17,-854.24],east,
 [222.47,-846.42],[217.61,-837.92],[215.33,-836.19],[216.3,-842.07],[218.63,-848.94],west,
 [223.82,-862.56],[226.22,-863.18],[229.35,-865.92]
]
export const yardIsland=[
 [254.52,-864.4],[255.8,-869.2],[260.62,-870.46],[265.43,-872],[268.94,-870.77],
 [270.55,-866.82],[274.53,-861.96],[277.56,-855.65],[278.31,-851.03],[276.69,-849.97],
 [272.25,-851.55],[268.32,-856.67],[263.65,-859.4],[258.17,-859.04],[255.21,-860.99]
]
export const yardTrees=[
 [259.38,-863.75,4.52,true,false],[270.78,-862.13,2.1,true,false],
 [272.09,-859.77,1.83,true,false],[273.72,-857.14,1.96,true,false],
 [275.32,-854.48,1.77,true,false],
 [241.27,-897.2,2.4],[248.68,-897.7,2.22],[263.38,-897.1,2.34],[270.61,-897.66,2.15],
 [277.96,-896.9,2.14],[285.2,-896.88,2.39],[270.46,-904.5,2.32],[278.19,-904.28,2.52],
 [285.34,-904.15,2.09],[292.44,-903.87,2.52],[284.91,-912.01,2.19],[291.85,-911.81,2.31]
]
export const yardPosts=[[...left,.28,2.1],[...right,.28,2.1],[218.91,-848.52,.092,6.32],[226.12,-863.68,.49,.54]]
const brick={type:'wall',height:.94,color:0xa94e43}
export const yardFences=[
 {type:'mesh',pts:cubillicoMesh,height:1.9,color:0x50625a,baseHeight:.14,permeable:true,baseColor:0xa9a498},
 {...brick,pts:[west,left]},{...brick,pts:[right,east]},
 {type:'stone',height:.66,color:0xb5a38c,rough:true,pts:bank}
]

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function cubillicoGround(x,z,original){
 // Distancias en metros a lo largo del callejón y hacia la fachada del garaje.
 const u=.446*(x-215.33)-.895*(z+836.19),v=.895*(x-215.33)+.446*(z+836.19)
 const ramp=smooth(Math.min((u-1)/5,(v+10)/5,(21-v)/7))
 const drop=4.14*smooth((u-7+1.35*smooth((v-4)/9))/27)
 // La era continúa a nivel más allá de la curva. El talud de las traseras
 // arranca en la linde de las casas, sin hundir los patios de la calle alta.
 const cut=34-8*smooth((v-13)/11)-6.8*smooth((v-24)/18)
 const yard=smooth((u-cut+6)/6)
 const edge=smooth(Math.min((v+13)/8,(102-v)/9,(80-u)/10,
  (107-u-v)/10+Math.max(0,v-64)/10,(z+905)/11,(320-x)/11))
 const level=47.69-drop-(4.14-drop)*yard
 return original+(level-original)*Math.max(ramp,yard)*edge
}
