import {point,pond} from './charca.js'

// Al otro lado de la charca respecto al paseo de pesca. El árbol de sombra
// está en U=-1.3, V=-8.25. En la práctica se mira a lo largo del paseo.
const [x,z]=point(-1.3,-6.76),[u,v]=point(5.83,-6.59)
const yaw=Math.atan2(-pond.dz,pond.dx)
export const START={x,y:15.0482,z,yaw}
export const LESSON={x:u,y:15.1609,z:v,yaw:yaw-Math.PI/2}
