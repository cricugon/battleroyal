import {point,pond} from './charca.js'

// Al otro lado de la charca respecto al paseo de pesca. El árbol de sombra
// está en U=-1.3, V=-8.25. En la práctica se mira a lo largo del paseo.
const [x,z]=point(-1.3,-6.76),[u,v]=point(5.83,-6.59)
const yaw=Math.atan2(-pond.dz,pond.dx)
export const START={x,y:15.0482,z,yaw}
export const LESSON={x:u,y:15.1609,z:v,yaw:yaw-Math.PI/2}

// Al otro lado del palo según se llega del árbol, a 2,39 m. Queda
// fuera del halo y de la trayectoria del jilguero, mirando al cebo.
const [a,b]=point(8.11,-5.88)
export const AXEL_WAIT={x:a,y:pond.y,z:b,yaw:Math.atan2(u-a,v-b)}

// Al devolver el control se ven el palo y el niño juntos en vertical.
// Dejar libre la derecha para el arma que puede llevar el jugador.
export const WAIT_VIEW={x:-195.52264,y:15.11783,z:-1067.22640,yaw:-2.23,pitch:-.22}
export const TREE_VIEW={x:-200.50324,y:15.05864,z:-1070.03215,yaw:-1.28,pitch:.12}
