// Un turismo aguanta seis impactos graves o 50 tiros de fusil de cerca.
const durability=1800
export const wreckSeconds=12
export function crashDamage(speed,car){
 const kmh=Math.abs(speed)*3.6
 if(car?.tractor||car?.investor||car?.crayfish||car?.cupra||car?.vespino||car?.montero||car?.woodTruck||kmh<25)return 0
 // La maquinaria conserva su desgaste. La pickup absorbe además el 98 %
 // del golpe, tanto al chocar como al recibir la embestida de otro coche.
 const fullImpact=durability/(car?.mini||car?.mower?2:6)
 return Math.round(fullImpact*Math.min(1,(kmh-20)/20)*(car?.pickup ? .02 : 1))
}
export function enginePower(car){
 return .48+.52*Math.min(1,(car.integrity??100)/80)
}
export function repairCar(car){
 car.integrity=100
 car.destroyed=false
 car.revive=0
}

// Devuelve true solo en el impacto que provoca la explosión.
export function damageCar(car,amount){
 if(car.tractor||car.investor||car.crayfish||car.cupra||car.vespino||car.montero||car.woodTruck||car.destroyed||!(amount>0))return false
 const remaining=Math.max(0,Math.round((car.integrity??100)*durability/100)-amount)
 car.integrity=100*remaining/durability
 if(remaining)return false
 car.destroyed=true
 car.speed=car.steer=0
 car.revive=wreckSeconds
 return true
}

export function carCondition(car){
 return {integrity:car.destroyed?0:Math.max(1,Math.round(car.integrity??100)),destroyed:!!car.destroyed}
}

export function missionVehicle(car){
 if(car?.tractor)return 'tractor'
 if(car?.mower)return 'mower'
 if(car?.mini)return 'mini'
 if(car?.pickup)return 'pickup'
 if(car?.crayfish)return 'crayfish'
 if(car?.investor)return 'investor'
 if(car?.cupra)return 'cupra'
}
