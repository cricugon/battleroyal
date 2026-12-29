// La era de Cubillico. +Z es el morro de las máquinas en coordenadas locales.
export const julesStart={x:244.8,z:-888.25,yaw:0}
export const julesFence={x:244.95,z:-891.1,yaw:-.09}
export const julesParking={x:249.4,z:-885.6,yaw:-.59}

// Los aperos reposan sobre sus patas, dejando libre la entrada, los dos
// pasos junto a la isleta y la salida del tractor de la misión.
export const yardMachines=[
 {type:'blue',x:240.92,z:-883.8,yaw:.33},
 {type:'green',x:255.1,z:-886.75,yaw:-.17},
 {type:'plow',x:241.36,z:-888.62,yaw:.23},
 {type:'sow',x:260.86,z:-883.8,yaw:-.44},
 {type:'feed',x:266.55,z:-880.68,yaw:-1.07},
 {type:'level',x:246.58,z:-854.58,yaw:-.61},
 {type:'rotary',x:243.48,z:-857.53,yaw:-.63},
 {type:'bales',x:251.56,z:-890.83,yaw:-.05},
 {type:'bales',x:235.13,z:-858.08,yaw:-.58}
]

// Cada columna describe apoyo, radio de bloqueo y altura de cobertura.
// Se comparte la transformación con el dibujo y con los rayos del servidor.
const tractor=[[0,-.96,1.02,2.77],[0,.09,.91,2.65],[0,1.12,.8,1.43],[0,1.68,.46,1.27]]
const row=(h,r=.58)=>[-1,0,1].map(x=>[x,0,r,h])
const volumes={
 blue:tractor,green:tractor,plow:[...row(.88),[0,.62,.44,1.06]],
 sow:row(1.48,.69),feed:[[0,-.92,.88,1.75],[0,0,.98,1.9],[0,1,.85,1.74],[0,1.92,.4,.52]],
 level:row(1),rotary:row(1.15),bales:row(1.79,.68)
}
export const yardMachinePosts=yardMachines.flatMap(({type,x,z,yaw})=>{
 const u=Math.sin(yaw),v=Math.cos(yaw)
 return volumes[type].map(([a,b,r,h])=>[x+v*a+u*b,z+v*b-u*a,r,h])
})
