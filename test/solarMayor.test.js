import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'

test('La chapa de Mayor cierra el solar en ambos lados del pilar y deja pasar los tiros altos',()=>{
 const pts=[[-42.54,-971.35],[-33.05,-970.52],[-24.19,-969.29]]
 for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[u,v]=pts[i],len=Math.hypot(u-a,v-b)
  const nx=(b-v)/len,nz=(u-a)/len
  for(let j=0;j<=32;j++){
   const x=a+(u-a)*j/32,z=b+(v-b)*j/32,y=map.floorY({x,z})
   const p={x:x-nx,z:z-nz}
   assert.ok(map.canMove(p,p.x,p.z))
   for(const h of [.25,1.58,2.1]){
    const hit=map.rayLimit(p.x,y+h,p.z,nx,0,nz,1.6)
    assert.ok(hit>.84&&hit<.94)
   }
   if(j===16)assert.equal(map.rayLimit(p.x,y+2.35,p.z,nx,0,nz,1.6),1.6)
   map.moveStep(p,2*nx,2*nz)
   assert.ok((p.x-x)*nx+(p.z-z)*nz<-.35)
  }
 }
})

test('El solar de Mayor queda al aire libre y el viaje desde el mapa termina fuera de la tapia',()=>{
 const x=-38,z=-966
 assert.equal(map.rayLimit(x,map.floorY({x,z})+1,z,0,1,0,10),10)
 const [X,Z]=map.freePosition(x,z,true)
 assert.ok(Math.hypot(X-x,Z-z)>5)
 assert.ok(map.canMove({},X,Z))
})
