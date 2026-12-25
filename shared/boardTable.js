import {barLocal,barPoint,barYaw,barTables,boardX,insideBar} from './barNuevo.js'

export const stakes=[0,1,2,5,10,20]
const z=barTables[0]
export const boardSeats=[[-1,0],[1,0],[0,1],[0,-1]].map(([side,end])=>({
 ...barPoint(boardX+side*.79,z+end*.79),yaw:barYaw+Math.atan2(side,end),pitch:-.77
}))

export function canSitBoard(p){
 if(!insideBar(p)||p.dead||p.jump||p.vy||p.vault||p.barSeat!=null||p.boardSeat!=null)return false
 const q=barLocal(p)
 return q.x>=3.36&&Math.abs(q.z-z)<1.45
}

export function boardStandPoint(){
 return {...barPoint(3.38,z+.79),yaw:barYaw-1.08,pitch:-.19}
}
