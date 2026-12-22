// La plataforma continúa el lado de la pista que mira al parque. U positivo
// apunta hacia el tenis, V positivo hacia el murete bajo los árboles.
export function workoutArea(tennis){
 const {dx,dz}=tennis,L=6,W=3.15
 const x=tennis.x-23.3*dx-6.15*dz,z=tennis.z-23.3*dz+6.15*dx
 const point=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v]
 const pit=[.95,2.25],tree=[...point(...pit),1.81,true]
 const posts=[],segments=[],uprights=[],rails=[]
 function post(u,v,h){
  uprights.push([u,v,h])
  posts.push([...point(u,v),.078,h+.05,.059])
 }
 function rail(u,v,U,V,h){
  rails.push([u,v,U,V,h])
  // Se puede disparar entre las barras y pasar bajo las de dominadas.
  if(h<1.78)segments.push([...point(u,v),...point(U,V),.029,0])
 }
 // Cuatro alturas de dominadas y flexiones sobre un bastidor central.
 for(const side of [-.84,.84]){
  post(-.62,side,2.48)
  post(.98,side,side<0?2.16:2.48)
  rail(-.62,side,.98,side,side<0?1.06:2.34)
 }
 rail(-.62,-.84,-.62,.84,2.23)
 rail(.98,-.84,.98,.84,2.02)
 post(.98,-2.36,.71)
 rail(.98,-2.36,.98,-.84,.57)
 // Paralelas, espaldera y banco inclinado.
 for(const v of [.43,1.08]){
  for(const u of [2.78,4.76])post(u,v,1.42)
  rail(2.78,v,4.76,v,1.32)
 }
 const ladder=[-3.98,-2.35,-1.84]
 for(const u of ladder.slice(0,2))post(u,ladder[2],2.42)
 segments.push([...point(ladder[0],ladder[2]),...point(ladder[1],ladder[2]),.04,0])
 const bench=[-4.91,-2.8,.85]
 segments.push([...point(bench[0],bench[2]),...point(bench[1],bench[2]),.223,[.34,.73]])
 // La malla sobre el zócalo no detiene los disparos.
 segments.push([...point(-L,W),...point(L+.97,W),.115,.58])
 const basket=tennis.L-.54
 for(const s of [-1,1])posts.push([tennis.x+dx*basket*s,tennis.z+dz*basket*s,.124,3.54,.084])
 return {x,z,dx,dz,L,W,y:14.43,posts,segments,uprights,rails,ladder,bench,pit,tree,basket}
}
