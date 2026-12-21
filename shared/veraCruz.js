// Extremos de las medianeras de Vera-Cruz, en orden desde la calle Mayor.
// Las puertas gris, roja y verde ya descansan sobre las casas 245 y 372.
export const veraCruzWalls=[
 {pts:[[50.32,-851.76],[49.41,-850.99]],type:'wall',height:3.26,color:0xeee8db,coping:true,base:'white'},
 {pts:[[44.16,-846.65],[38.24,-845.24]],type:'gate',height:3.34,color:0x825c43,veraCruz:true}
]

// El patio queda a más de nueve metros del eje de la curva. Un salto
// desde el plano debe dejar al jugador en la calle, delante del portón.
export const veraCruzYard=[
 ...veraCruzWalls[1].pts,[33.55,-842.97],[37.24,-834.16],[48.59,-831.4]
]
