import {woodBuyer} from './woodBuyer.js'
import {inVega,vegaHeight} from './vega.js'

export const truckCapacity=750
// El modelo y los impactos usan la misma pila de cinco pisos, aunque
// cada troza visible represente varios troncos del inventario.
export const stackColumns=10,stackRows=5,stackPieces=stackColumns*stackRows*5
export const visibleLogs=(logs=0)=>Math.min(stackPieces,Math.ceil(logs*stackPieces/truckCapacity))
export const hitchDistance=2.35,trailerAxle=2.5
export const trailerWidth=1.86,trailerLength=2.72
export const truckFor=(cars,id)=>cars.find(c=>c.woodTruck&&c.owner===id)
const {sin,cos,abs,hypot,atan2,PI}=Math

// La lanza va de la bola trasera hasta el eje. El ángulo es absoluto,
// igual que el rumbo del coche, y el modelo avanza hacia su +Z local.
export function trailerPoint(car){
 const yaw=car.trailerYaw??car.yaw
 return {x:car.x-hitchDistance*sin(car.yaw)-trailerAxle*sin(yaw),y:car.trailerY??car.y,
  z:car.z-hitchDistance*cos(car.yaw)-trailerAxle*cos(yaw)}
}

export function trailerHeading(prev,x,z,yaw){
 // Las ruedas siguen el desplazamiento de la bola sin deslizar de lado.
 // En marcha atrás el tope de la lanza evita plegarla contra el portón.
 const heading=atan2(x-hitchDistance*sin(yaw)-prev.x,z-hitchDistance*cos(yaw)-prev.z)
 const offset=atan2(sin(heading-yaw),cos(heading-yaw)),limit=56*PI/180
 return yaw+Math.max(-limit,Math.min(limit,offset))
}

export function atTrailer(p,car){
 if(!car?.woodTruck||p.vehicle||car.driver!=null||abs(car.speed??0)>.1)return false
 const {x,y,z}=trailerPoint(car)
 // Al aparcar en pendiente el eje puede estar varios metros por debajo
 // del coche. El cliente también conoce la altura del terreno del carro.
 return hypot(p.x-x,p.z-z)<=3.25&&abs(p.y-(inVega(x,z)?vegaHeight(x,z):y))<2.1
}

// El dueño puede quedarse a pie al otro lado de un árbol, sin acceso
// a la puerta. Medir también desde el eje, incluso en pendiente.
export function canResetWoodTruck(p,car){
 if(!p?.id||p.dead||p.team||p.cinematic||p.hunt||p.copilot||!car?.woodTruck||
    car.owner!==p.id||car.destroyed||car.copilot!=null||!inVega(car.x,car.z))return false
 if(p.vehicle)return (p.vehicle===car||p.vehicle===car.id)&&car.driver===p.id
 if(car.driver!=null||!inVega(p.x,p.z))return false
 const axle=trailerPoint(car)
 return hypot(p.x-car.x,p.z-car.z)<=7||hypot(p.x-axle.x,p.z-axle.z)<=7
}

export function truckAtBuyer(car){
 return !!car?.woodTruck&&car.driver==null&&abs(car.speed??0)<=.1&&
  hypot(car.x-woodBuyer.x,car.z-woodBuyer.z)<=20
}
