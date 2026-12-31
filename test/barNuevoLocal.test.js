import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshBasicMaterial} from 'three'
import {atBarDoor,barEntrance} from '../barEntrance.js'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {barPlot,barPoint,barLocal,barFloor,insideBar,barLockedNotice,boardX,barTables,barRight,
 barFrontPanels,barWindows,barDoorOffset} from '../shared/barNuevo.js'
import {canSit} from '../shared/barMenu.js'
import {boardSeats,boardStandPoint,canSitBoard} from '../shared/boardTable.js'
import {nearSalesBoard,salesBoardPoint,salesBoardX,salesBoardZ} from '../shared/salesBoard.js'
import {safeZone,shopAt,counterAt} from '../shared/shops.js'

const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles,canMove,moveStep,floorY,rayLimit,PLAYER_RADIUS} from './shared/physics.js'
  export {planVault} from './shared/vault.js'
  export {barWalkY} from './shared/barWalk.js'
  export {houses,blocked,street,meshHeight} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,canMove,moveStep,floorY,rayLimit,PLAYER_RADIUS,planVault,barWalkY,houses,blocked,street,meshHeight}=api.exports
installObstacles()

test('Bar Nuevo · la puerta coincide con la fachada y la cota del umbral',()=>{
 const [[x,z],[a,b]]=houses[barPlot].pts.slice(15,17),door=barPoint(0,0),step=barPoint(0,.2)
 // La portada conserva su posición en el paño de piedra, ahora asimétrico.
 assert.ok(Math.hypot(door.x-9.905,door.z+1053.205)<.001)
 assert.ok(Math.abs((x-door.x)*(b-z)-(z-door.z)*(a-x))<.001)
 assert.ok(Math.abs(barLocal({x:a,z:b}).x-barRight-.2)<.001)
 assert.ok(Math.abs(door.y-barWalkY(step.x,step.z)-.04)<.001)
 const from=barPoint(0,2)
 const hit=rayLimit(from.x,from.y+1.62,from.z,-Math.sin(from.yaw),0,-Math.cos(from.yaw),8)
 assert.ok(Math.abs(hit-2)<.01)
})

test('Bar Nuevo · las tres ventanas dejan ver la calle y siguen parando jugadores y disparos',()=>{
 assert.equal(barWindows.length,3)
 for(const panels of [barFrontPanels(-barDoorOffset,barRight+.2,-4.243,4.327),barFrontPanels(-3.65,barRight+.01,-.001,2.961)]){
  const walls=[...panels]
  const covered=(x,y)=>walls.some(([a,b,c,d])=>x>a&&x<b&&y>c&&y<d)
  assert.ok(!covered(0,1.62)&&covered(0,2.55))
  for(const x of barWindows){
   for(const dx of [-.65,.65])for(const y of [1.12,1.62,2.2])assert.equal(covered(x+dx,y),false)
   assert.ok(covered(x,.9)&&covered(x,2.4)&&covered(x-.86,1.6)&&covered(x+.86,1.6))
  }
 }
 for(const x of barWindows){
  const from=barPoint(x,2),target=barPoint(x,-.25)
  const hit=rayLimit(from.x,from.y+1.62,from.z,-Math.sin(from.yaw),0,-Math.cos(from.yaw),8)
  assert.ok(Math.abs(hit-2)<.01)
  for(const solo of [true,false])assert.equal(canMove({...from,barAccess:true},target.x,target.z,solo),false)
 }
})

test('Bar Nuevo · las tiras se apartan sin pedir el interior hasta que se abre la vidriera',()=>{
 const scene=new Group(),curtain=new MeshBasicMaterial()
 const portal=barEntrance(scene,barPoint(0,0),()=>({
  frame:()=>({box(){},rod(){},panel(){}}),print:()=>curtain,finish(){},rand:()=>.5
 }))
 const door={x:0,z:1.55}
 assert.ok(atBarDoor(door))
 assert.ok(!atBarDoor({x:0,z:3.2})&&!atBarDoor({x:2,z:1.55}))
 for(let i=0;i<60;i++)assert.equal(portal(door,false,1/30),false)
 const strips=scene.children[0].children.find(mesh=>mesh.morphTargetInfluences)
 assert.ok(strips.morphTargetInfluences[0]>0)
 assert.equal(portal(door,true,.1),true)
 assert.equal(portal(null,false,1),false)
 assert.equal(portal({x:0,z:.6},true,.01),true)
})

test('Bar Nuevo · el cierre y el aviso se aplican en Individual, Todos contra todos y Duelo',()=>{
 const target=barPoint(0,-3)
 for(const [solo,team] of [[true],[false],[false,'blue'],[false,'red']]){
  const p={...barPoint(0,1.9),team}
  assert.equal(barLockedNotice(p),'')
  moveStep(p,target.x-p.x,target.z-p.z,undefined,solo)
  assert.ok(barLocal(p).z>=PLAYER_RADIUS)
  assert.equal(barLockedNotice(p),'Completa antes la misión «No sirve cualquier vino»')
  assert.equal(safeZone(p),false)
  assert.equal(canMove(p,target.x,target.z,solo),false)
  assert.ok(!planVault(p))
 }
 for(const p of [barPoint(-1.6,.6),barPoint(1.6,.6),barPoint(0,-.8),
  ...[{vehicle:'car1'},{dead:true},{bot:true},{y:barFloor+4}].map(actor=>({...barPoint(0,.45),...actor}))]){
  assert.equal(barLockedNotice(p),'')
 }
})

test('Bar Nuevo · la protección se ciñe a la sala, sin mostrador de armas, botín ni acceso al segundo salón',()=>{
 const p=barPoint(0,-1),end=barPoint(0,-10)
 assert.ok(insideBar(p)&&safeZone(p))
 assert.equal(shopAt(p),null)
 assert.equal(counterAt(p),null)
 assert.ok(blocked(p.x,p.z,.6))
 assert.equal(street(p.x,p.z),'Bar Nuevo')
 assert.equal(floorY(p),barFloor)
 for(const q of [barPoint(0,.1),barPoint(barRight+.1,-3),barPoint(-3.77,-2),barPoint(0,-7.7),
  {...p,y:barFloor+3.1},{...p,y:barFloor-1},{...p,deck:30}]){
  assert.equal(safeZone(q),false)
 }
 // Simular desde el interior, sin abrir la puerta ni inventar progreso.
 moveStep(p,end.x-p.x,end.z-p.z)
 assert.ok(barLocal(p).z< -7&&barLocal(p).z>=-7.5+PLAYER_RADIUS)
 for(const [x,z] of [[-1.1,-2],[-.52,-2.28],[-.52,-4.85],[1,-2.03],[1,-4.16],[1,-6.27],[6,-.75],[6.1,-5],[6.1,-6.93],[0,-.2]]){
  const q=barPoint(x,z)
  assert.equal(canMove(p,q.x,q.z),false)
 }
})

test('La fila del mus conserva el paso desde la puerta, las sillas y dos zonas de interacción distintas',()=>{
 for(const solo of [false,true]){
  const p={...barPoint(0,-.85),barAccess:true,barGuards:true}
  const walk=q=>{
   moveStep(p,q.x-p.x,q.z-p.z,undefined,solo)
   assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.001)
   assert.equal(floorY(p),barFloor)
   assert.ok(safeZone(p))
  }
  assert.ok(canSit(p)&&!canSitBoard(p))
  walk(barPoint(.17,-3.11))
  walk(barPoint(3.36,-3.11))
  walk(boardStandPoint())
  assert.ok(!canSit(p)&&canSitBoard(p))
  for(const seat of boardSeats){
   assert.ok(insideBar(seat))
   assert.ok(!canMove(p,seat.x,seat.z,solo))
  }
  walk(barPoint(3.36,-6.94))
  for(const z of barTables){
   const q=barPoint(boardX,z)
   assert.ok(!canMove(p,q.x,q.z,solo))
  }
 }
})

test('La ampliación está dentro de la huella y por encima del terreno, sin entradas laterales',()=>{
 for(let x=3.64;x<barRight;x+=.29)for(let z=-.16;z>-7.5;z-=.3){
  const p=barPoint(x,z)
  assert.ok(blocked(p.x,p.z,.01,true))
  assert.ok(meshHeight(p.x,p.z)<barFloor)
  assert.ok(insideBar(p))
 }
 const p={...barPoint(barRight+1,-2),barAccess:true},q=barPoint(barRight-.12,-2)
 assert.ok(!canMove(p,q.x,q.z))
})

test('El tablón del Bar Nuevo se alcanza desde la puerta por el pasillo, sin invadir las mesas',()=>{
 const p={...barPoint(0,1),barAccess:true,barGuards:true}
 for(const to of [barPoint(.17,-3.11),barPoint(3.35,-3.11),salesBoardPoint,barPoint(3.35,-7.1)]){
  moveStep(p,to.x-p.x,to.z-p.z)
  assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<.001)
  assert.equal(nearSalesBoard(p),barLocal(to).z< -5)
  if(nearSalesBoard(p))assert.ok(safeZone(p)&&!canSit(p)&&!canSitBoard(p))
 }
 for(const change of [barPoint(salesBoardX,salesBoardZ-.01),boardStandPoint(),{y:barFloor+3.1},
  {barAccess:false},{dead:true},{bot:true},{team:'blue'},{vehicle:'car1'},{deck:28},
  {jump:.1},{vy:1},{vault:true},{barSeat:0},{boardSeat:0}])
  assert.equal(nearSalesBoard({...p,...change}),false)
})
