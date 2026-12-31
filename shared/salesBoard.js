import {barLocal,barPoint,insideBar} from './barNuevo.js'

// Al fondo del pasillo que separa las mesas de tapas de los tapetes.
export const salesBoardX=3.45,salesBoardZ=-7.5
export const salesBoardPoint=barPoint(3.35,-6.32)

export function nearSalesBoard(p){
 if(!insideBar(p)||!p.barAccess||p.team||p.bot||p.dead||p.car||p.jump||p.vy||p.vault||
    p.barSeat!=null||p.boardSeat!=null)return false
 const {x,z}=barLocal(p)
 return Math.hypot(x-salesBoardX,z-salesBoardZ)<=1.85
}
