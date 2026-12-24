// Los avatares reutilizan materiales. Clonarlos sólo durante la escena
// evita volver translúcidos a todos los que llevan la misma ropa.
export function ghost(a,on){
 if(!!a.ghost===on)return
 if(!on){
  for(const [mesh,original] of a.ghost){
   for(const material of [mesh.material].flat())material.dispose()
   mesh.material=original
  }
  a.ghost=null
  return
 }
 const fade=material=>{
  const ghost=material.clone()
  ghost.transparent=true;ghost.opacity*=.31;ghost.depthWrite=false
  ghost.alphaTest*=.31;ghost.alphaToCoverage=false
  return ghost
 }
 a.ghost=[]
 a.body.traverse(mesh=>{
  if(!mesh.isMesh)return
  a.ghost.push([mesh,mesh.material])
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(fade):fade(mesh.material)
 })
}
