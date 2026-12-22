import {roadside} from '../libraryGround.js'
// [east, south, rotation, colour, width, height, municipal mark, rounded lid] outside the kerb.
export const containers=[
 [-124.61,-760.46,.63,0x546d46,.71,1.11,true],
 [-190.14,-778.62,.06,0x54724e,.72,1.13,true],
 // Tras la cancela de servicio de la piscina, junto a la acera interior.
 [-87.3,-998.16,-.899,0xba4639,1.23,1.17],
 // N-322 entre la puerta lateral de la caseta y el tablón de anuncios.
 ...[15.8,17.31].map((s,i)=>[...roadside.at(s,.76),Math.atan2(roadside.dz,roadside.dx),i?0x46654a:0x527852,1.31,1.21,true]),
 [113.16,-761.61,-1.855,0x55714a,.61,1.04],
 [112.86,-762.66,-1.855,0xe5bc39,1.36,1.45],
 [112.45,-764.07,-1.855,0x37589f,1.36,1.45],
 [124.56,-732.72,-1.53,0x466040,.69,1.07],
 [103.71,-1072.69,-.74,0x6a8555,1.16,1.22],
 [104.45,-1073.36,-.74,0x559054,.63,1.13],
 [105.31,-1074.14,-.74,0x637448,1.16,1.22],
 // Correos, delante del parque y junto al ensanche del 18.
 [128.23,-1019.1,1.709,0x597c4f,1.19,1.22,true],
 [102.35,-880.8,1.61,0x597b47,1.2,1.22,true],
 [102.3,-879.45,1.61,0x4c7049,1.18,1.19,true],
 [-21.39,-1034.65,2.586,0xd3ab32,1.36,1.45],
 [-20.12,-1035.44,2.586,0x305b99,1.36,1.45],
 [-13.28,-1039.96,2.586,0x38734b,.68,1.09],
 [-12.24,-1040.61,2.586,0x3b6449,1.24,1.21],
 [-118.83,-888.63,-3.01,0x375692,1.36,1.45],
 // Frente a la placeta, junto al árbol de la tapia.
 [6.05,-922.10,2.616,0x55714a,.64,1.08],
 [4.76,-921.34,2.616,0x656651,.58,.94],
 [3.70,-920.89,2.616,0xe2ad38,1.39,1.58,false,true],
 // Huertas, junto a la ochava de bloques de la travesía.
 [45.95,-1018.69,-.028,0x63814d,1.28,1.19,true],
 [47.39,-1018.72,-.012,0x546d46,1.28,1.2,true],
 [64.46,-862.26,-2.3,0x566244,1.28,1.15] // Mayor 25, frente a la esquina blanca
]
export const glassBins=[[-14.56,-1039.18],[-173.12,-1064.48],[2.22,-920.26]]

export function* containerSolids(){
 for(const [x,z] of glassBins)yield [x,z,.76,1.69,.72]
 for(const [x,z,a,,w,h] of containers){
  const radius=w<1?.3:.428
  for(const u of (w<1?[0]:[-.31*w,.31*w])){
   yield [x+u*Math.cos(a),z+u*Math.sin(a),radius,h,radius]
  }
 }
}
