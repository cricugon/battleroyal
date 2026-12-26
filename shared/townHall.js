import {doorPosition} from './superM.js'

// Plaza Mayor, 1. X crece a la derecha mirando desde la plaza, Z hacia la calle.
export const hallPlot=13,hallFloor=31.075,hallDoorHalf=.78,hallDoorHeight=2.27,hallHeight=2.96
const x0=-42.10,z0=-895.61,len=Math.hypot(11.72,-5.5),dx=11.72/len,dz=-5.5/len
const yaw=Math.atan2(-dz,dx)
const near=(x,z)=>Math.abs(x-x0)<9&&Math.abs(z-z0)<9
export function hallPoint(x,z){
 return {x:x0+x*dx-z*dz,y:hallFloor,z:z0+x*dz+z*dx,yaw}
}
export function hallLocal(p){
 const x=p.x-x0,z=p.z-z0
 return {x:x*dx+z*dz,z:z*dx-x*dz}
}
export const hallNotice={...hallPoint(5,-1.7),yaw:yaw-Math.PI/2}

// Escalera tras el cordón, tabique con paso a la derecha y mostrador sin huecos.
const fixtures=[
 [-1.50,1.48,-4.95,-3.15],
 [1.48,1.67,-4.95,-2.62],[1.48,3.34,-.88,0],
 [1.67,6.20,-4.95,-3.08]
]
function inside(x,z,r){
 if(x< -1.50+r||x>6.20-r||z< -4.95+r||z>r)return false
 if(z>-.18-r&&Math.abs(x)>hallDoorHalf-r)return false
 for(const [a,b,c,d] of fixtures){
  const across=Math.max(0,a-x,x-b),along=Math.max(0,c-z,z-d)
  if(across*across+along*along<r*r)return false
 }
 return true
}
const pedestrian=p=>p&&!p.team&&!p.bot&&!p.vehicle&&!p.car&&p.deck==null
export function insideHall(p){
 if(!p||!near(p.x,p.z)||!pedestrian(p)||p.y!=null&&(p.y<hallFloor-.45||p.y>hallFloor+hallHeight))return false
 const {x,z}=hallLocal(p)
 return z<=0&&inside(x,z,.001)
}
export function isAtNotice(p){
 if(!insideHall(p)||p.dead||p.jump||p.vault)return false
 const {x,z}=hallLocal(p)
 return x>=4.37&&Math.abs(z+1.70)<=1.18
}
export function hallPassage(p,x,z,r){
 if(!near(x,z)||!pedestrian(p))return false
 return inside((x-x0)*dx+(z-z0)*dz,(z-z0)*dx-(x-x0)*dz,r)
}
export function hallY(x,z){
 if(!near(x,z))return
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(inside(u,v,.001)||Math.abs(u)<.9&&v>0&&v<.47)return hallFloor
}
export function hallCeiling(p){
 if(!near(p.x,p.z)||p.deck!=null)return Infinity
 const {x,z}=hallLocal(p)
 if(Math.abs(x)<hallDoorHalf&&Math.abs(z)<.55)return hallDoorHeight
 if(x>=1.13&&x<=2.02&&z<-.79&&z> -2.62)return hallDoorHeight
 return inside(x,z,.001)?hallHeight:Infinity
}
function sensor(p){
 if(!pedestrian(p)||p.dead||p.connected===false||!near(p.x,p.z))return false
 const {x,z}=hallLocal(p)
 return Math.abs(x)<1.55&&Math.abs(z)<2.78
}
export function hallDoor(state,dt,player,others,duel){
 return doorPosition(state,dt,player,others,duel,sensor)
}
