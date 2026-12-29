// Bundle the same modules as the client and the authoritative server. This
// also resolves the game's JSON imports in a Node process without WebGL.
const es=require('esbuild'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..'),outfile=path.join(root,'test-build/mapa.cjs')
es.buildSync({
 stdin:{resolveDir:root,contents:`
  export {installObstacles,canMove,moveStep,floorY,rayLimit} from './shared/physics.js'
  export {places,blocked,roads,ground,meshHeight,street,freePosition} from './world.js'
  export {createCars,drive} from './shared/driving.js'
  export {locations,viewpoint} from './shared/views.js'
  export {approach,passable,stairways} from './shared/tunnel.js'
  export {poolPath,serviceGate} from './shared/poolLane.js'
  export {at as barPoint,garages} from './shared/barWalk.js'
 `},platform:'node',bundle:true,format:'cjs',outfile
})
const world=require(outfile)
world.installObstacles()
module.exports=world

if(require.main===module){
 // Flood from Plaza Mayor on a 50 cm grid. Search beyond the saved extent
 // so open plots around the edge remain reachable via the countryside.
 const x0=-279,x1=298,z0=-1189,z1=-548,pad=80
 const w=(x1-x0+2*pad)*2+1,h=(z1-z0+2*pad)*2+1
 const idx=(x,z)=>Math.round((z-z0+pad)*2)*w+Math.round((x-x0+pad)*2)
 const cells=new Uint8Array(w*h),queue=new Int32Array(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  if(world.blocked(x0-pad+i/2,z0-pad+j/2,.328))cells[j*w+i]=1
 }
 let head=0,tail=0
 function visit(k){
  if(cells[k])return
  cells[k]=2
  queue[tail++]=k
 }
 visit(idx(...world.places[0]))
 if(!tail)throw Error('La plaza está bloqueada')
 while(head<tail){
  const k=queue[head++],x=k%w
  if(x)visit(k-1)
  if(x<w-1)visit(k+1)
  if(k>=w)visit(k-w)
  if(k<w*(h-1))visit(k+w)
 }
 const rows=[]
 for(let z=z0;z<=z1;z++){
  const row=[]
  let closed=false
  for(let x=x0;x<=x1;x++){
   const next=cells[idx(x,z)]!==2
   if(next!==closed)row.push(x)
   closed=next
  }
  if(closed)row.push(x1+1)
  rows.push(row)
 }
 const file=path.join(root,'geo/closed.json'),output=JSON.stringify(rows)
 if(process.argv.includes('--write'))fs.writeFileSync(file,output)
 else if(fs.readFileSync(file,'utf8').trim()!==output)throw Error('Actualiza geo/closed.json con node tools/mapa.cjs --write')
 console.log('Accesibilidad verificada en '+rows.length+' filas del mapa.')
}
