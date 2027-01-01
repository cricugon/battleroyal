import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {boleaPlots} from '../shared/boleaPlots.js'
import {homeFrame,worldPoint,TILE} from '../shared/homes.js'
import {roofs,homeRoofY,storey,threshold} from '../boleaHomeRoof.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Match} from './server/match.js'
  export {visible} from './server/echato.js'
  export {ground} from './world.js'
  export {installObstacles,rayLimit} from './shared/physics.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {Match,ground,installObstacles,rayLimit,visible}=bundle.exports
installObstacles()
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' ≠ '+b)

test('La Bolea · las dos hileras frenan los disparos en fachada, tabique y forjado con el solar edificado',()=>{
 for(const plot of boleaPlots){
  const {dx,dz}=plot.sign,origin=homeFrame(plot),homes={[plot.id]:{level:10,items:[]}}
  const y=ground(origin.x,origin.z)+threshold
  const ray=(u,v,h=1.52,floor=0,map=homes)=>{
   const {x,z}=worldPoint(plot,u,v)
   return rayLimit(x,y+h,z,dz,0,-dx,9,true,false,false,undefined,map,floor)
  }
  near(ray(-2,1.3),1.3)
  near(ray(-2,-3),3*TILE-3)
  near(ray(0,1.3),9)
  near(ray(0,1.3,2.84),1.3)
  near(ray(2*TILE,1.3),1.3+3*TILE)
  near(ray(2*TILE,1.3,1.52,1),1.3)
  near(ray(-2,1.3,1.52,0,{}),9)
  const {x,z}=worldPoint(plot,1.3,-1.7)
  near(rayLimit(x,y+1,z,0,1,0,15,true,false,false,null,homes),storey-1)
  near(rayLimit(x,y+16,z,0,-1,0,20,true,false,false,null,homes),16-homeRoofY(roofs[9],1.3,-1.7))
 }
})

function encounter(){
 const plot=boleaPlots[3],shots=[]
 const match=new Match({now:100000,crowd:false,emit:(type,data)=>{if(type==='shot')shots.push(data)}})
 match.homes={[plot.id]:{level:10,items:[]}}
 const [a,b,c]=['Ana','Luis','Maite'].map(name=>match.join({id:name,name,homePlot:plot.id},'pc'))
 function place(p,u,v,homeFloor=0){
  const q=worldPoint(plot,u,v)
  Object.assign(p,q,{y:ground(q.x,q.z),pitch:0,hp:100,dead:false,shieldUntil:0,homeFloor})
 }
 function attack(gun,allowed=true){
  match.now+=1200
  a.weapons=gun?[{id:'pistol',mag:12}]:[]
  a.slot=0
  const count=shots.length
  match.action(a,{type:'fire',yaw:a.yaw,pitch:-.29})
  if(!allowed)return assert.equal(shots.length,count)
  assert.equal(shots.length,count+1)
  assert.equal(shots.at(-1)?.weapon,gun?'pistol':'fists')
 }
 place(c,3,-7)
 return {match,a,b,c,place,attack}
}

test('La Bolea · Echato ve la puerta abierta pero no ve a través de la piedra ni entre plantas',()=>{
 const {match,a,b,place}=encounter()
 place(a,-2,1.4)
 place(b,-2,-1)
 assert.equal(visible(match,a,b),false)
 place(a,0,1.4)
 place(b,0,-1)
 assert.equal(visible(match,a,b),true)
 place(b,0,-1,-1)
 assert.equal(visible(match,a,b),false)
})

for(const gun of [false,true])test('La Bolea · zona segura ante '+(gun?'balas':'golpes')+' desde dentro y desde la calle',()=>{
 const {match,a,b,c,place,attack}=encounter()
 for(const floor of [-1,0,1,2]){
  place(a,0,-1,floor)
  place(b,0,-1.6,floor)
  place(c,0,.7)
  assert.equal(match.publicState(a).homeFloor??0,floor)
  assert.equal(match.privateState(a).homeFloor??0,floor)
  attack(gun,false)
  assert.equal(match.damage(a,c,'knife'),false)
  assert.equal(match.damage(c,a,'knife'),false)
  assert.equal(match.eliminate(b,null,'fall'),false)
  assert.equal(b.hp,100)
 }
 place(a,0,.66)
 place(b,0,-.57)
 place(c,3,-7)
 attack(gun)
 assert.equal(b.hp,100)
 place(a,3,-1)
 attack(gun,false)
 assert.equal(match.damage(a,b,'vehicle',b.life,{amount:100}),false)
 const car={...worldPoint(boleaPlots[3],3,-2),hp:100}
 assert.equal(match.harmCar(car,200,c),false)
 place(a,0,2.1)
 place(b,0,.85)
 attack(gun)
 assert.ok(b.hp<100,'La protección acaba al cruzar el umbral')
})
