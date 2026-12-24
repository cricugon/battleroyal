// Huertas 16, tercer frente de la parcela 147, a 1,45 m del eje de fachada.
// El origen está en el umbral. Mirando desde la calle, X crece hacia los
// pasillos y Z decrece hacia el mostrador. Todas las cotas están en metros.
export const storePlot=147,doorOffset=-1.45,storeFloor=27.245,doorHalf=.84
const ax=13.30,az=-961.52,bx=6.73,bz=-950.68
const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length
const x0=(ax+bx)*.5+doorOffset*dx,z0=(az+bz)*.5+doorOffset*dz
export const storeYaw=Math.atan2(-dz,dx)
export const windows=[3.18,6.04]
// Los dos paramentos comparten los mismos tres huecos de obra.
export function frontPanels(left,right,bottom,top){
 const panes=[[-doorHalf,doorHalf,0,2.24],...windows.map(x=>[x-.985,x+.985,.90,2.35])]
 const walls=[]
 for(const [a,b,c,d] of panes){
  walls.push([left,a,bottom,top],[a,b,d,top])
  if(c>bottom)walls.push([a,b,bottom,c])
  left=b
 }
 walls.push([left,right,bottom,top])
 return walls
}
export function storePoint(x,z){
 return {x:x0+x*dx-z*dz,y:storeFloor,z:z0+x*dz+z*dx,yaw:storeYaw}
}
export function storeLocal(p){
 const x=p.x-x0,z=p.z-z0
 return {x:x*dx+z*dz,z:z*dx-x*dz}
}
const arrival=storePoint(1,3.8)
export const storeDestination=[arrival.x,arrival.z,'Súper M · Huertas 16',storeYaw+Math.atan2(1,3.8),'food']
export const nearStore=(x,z)=>Math.abs(x-x0)<9&&Math.abs(z-z0)<11
export function insideStore(p){
 if(!p||!nearStore(p.x,p.z)||p.vehicle||p.deck!=null||p.y!=null&&(p.y<storeFloor-.45||p.y>storeFloor+2.95))return false
 const {x,z}=storeLocal(p)
 return x>=-2.75&&x<=7.30&&z>=-7.70&&z<=0
}
export function atCounter(p){
 if(!insideStore(p)||p.dead||p.jump||p.vault)return false
 const {x,z}=storeLocal(p)
 return x>=-2.25&&x<=1.55&&z>=-3.90&&z<=-1.95
}
function sensor(p){
 if(!p||p.dead||p.connected===false||p.bot||p.car||p.vehicle||p.deck!=null||!nearStore(p.x,p.z))return false
 const {x,z}=storeLocal(p)
 return Math.abs(x)<1.50&&Math.abs(z)<2.78
}
// Las dos hojas responden al mismo sensor por ambos lados. Abren en
// menos de lo que se tarda en llegar al umbral corriendo a 7 m/s.
export function doorPosition(state,dt,player,others,duel,detect=sensor){
 let active=!duel&&detect(player)
 if(!duel&&!active&&others)for(const p of others)if(detect(p)){active=true;break}
 state.wait=active?.6:Math.max(0,state.wait-dt)
 state.open=duel?0:state.wait>0?Math.min(1,state.open+dt/.32):Math.max(0,state.open-dt/.54)
 return state.open*state.open*(3-2*state.open)
}

// Mismo mobiliario que en superDecor.js. Los extremos del mostrador y
// su pared dejan la trastienda y al tendero fuera de la zona transitable.
export const shelves=[
 // El frutero termina antes de la puerta cerrada, cuyo marco sobresale 7 cm.
 [-2.75,-2.20,-2.93,-.19],[-2.75,-2.68,-3.85,-2.95],
 [-2.75,1.52,-7.70,-3.88],
 [1.52,6.56,-7.70,-7.03],[6.56,7.30,-7.70,-.16],
 [2.64,3.42,-5.65,-1.95],[4.65,5.43,-5.65,-1.95],[1.20,6.56,-.60,-.16]
]
// La parcela sigue cerrada para vehículos, generación de objetos y NPC.
// Solo la huella de un peatón cabe entre las jambas de la tienda abierta.
export function storePassage(p,x,z,r){
 if(!nearStore(x,z)||p.team||p.bot||p.car||p.vehicle||p.deck!=null)return false
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(v>r||v< -7.70+r||u< -2.75+r||u>7.30-r)return false
 if(v>-.16-r&&Math.abs(u)>doorHalf-r)return false
 for(const [a,b,c,d] of shelves){
  const across=Math.max(0,a-u,u-b),along=Math.max(0,c-v,v-d)
  if(across*across+along*along<r*r)return false
 }
 return true
}
export function storeCeiling(p){
 if(!nearStore(p.x,p.z)||p.deck!=null)return Infinity
 const {x,z}=storeLocal(p)
 if(Math.abs(x)<doorHalf&&z>=-.42&&z<=.41)return 2.20
 return x>=-2.75&&x<=7.30&&z>=-7.70&&z<=0?2.95:Infinity
}
export function storeY(x,z){
 if(!nearStore(x,z))return
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(u>=-2.75&&u<=7.30&&v>=-7.70&&v<=0||Math.abs(u)<=doorHalf&&v>0&&v<.23)return storeFloor
}

// El terreno asciende unos 45 cm bajo la casa. Recortarlo en el propio
// solar evita que atraviese las baldosas sin mover la calle ni la acera.
export const storeCut=`
 if (abs(p.y-(${z0}))<11. && abs(p.x-${x0})<9.){
  vec2 q=p-vec2(${x0},${z0});
  vec2 local=mat2(${dx},${-dz},${dz},${dx})*q;
  if(local.x>=-2.76 && local.x<=7.31 && local.y>=-7.71 && local.y<=-.045)discard;
 }`
