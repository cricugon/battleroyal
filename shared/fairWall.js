// South edge of the municipal pool lawn. The westernmost bay is the
// vehicle gate. Keep the two bends aligned with the asphalt and the map.
export const fairBoundary=[
 [-173.28,-999.32],[-165.35,-995.38],[-121.98,-991.66],[-109.39,-983.54]
]
export const sill=.72,meshTop=2.08,pierTop=2.22

// Each post belongs to exactly one span, including the two changes of
// direction. The rails and the matching collision panels follow the grade.
export function fairLayout(ground){
 const posts=[],bays=[]
 for(let i=1;i<fairBoundary.length;i++){
  const [x,z]=fairBoundary[i-1],[X,Z]=fairBoundary[i]
  const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
  const n=Math.round(length/4.42)
  for(let j=0;j<=n;j++){
   if(j===0&&i!==1)continue
   const a=x+(X-x)*j/n,b=z+(Z-z)*j/n
   const post={x:a,z:b,y:ground(a,b),dx,dz}
   if(posts.length){
    const start=posts[posts.length-1]
    bays.push({start,end:post,dx,dz,length:length/n,gate:i===1&&j===1})
   }
   posts.push(post)
  }
 }
 return {posts,bays}
}

export function fairWallObstacles({barrier,solid,face,ground}){
 const {posts,bays}=fairLayout(ground)
 for(const {start:a,end:b,gate,dx,dz} of bays){
  barrier([a.x,a.z],[b.x,b.z],gate?.045:.123)
  if(!face)continue
  const point=(p,h,v)=>[p.x-dz*v,p.y+h,p.z+dx*v]
  const side=(v,lo,hi)=>face([point(a,lo,v),point(b,lo,v),point(b,hi,v),point(a,hi,v)])
  // The mesh blocks shots in the same way as the neighbouring court fence.
  side(0,gate?.058:sill,meshTop)
  if(gate)continue
  for(const v of [-.123,.123])side(v,-.2,sill)
  face([point(a,sill,.149),point(b,sill,.149),point(b,sill,-.149),point(a,sill,-.149)])
 }
 for(const {x,y,z,dx,dz} of posts){
  solid(x,z,.177)
  if(!face)continue
  const ring=(r,h)=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([u,v])=>
   [x+u*dx-v*dz,y+h,z+u*dz+v*dx])
  const bottom=ring(.15,-.18),top=ring(.15,pierTop-.1)
  const rim=ring(.19,pierTop-.1),cap=ring(.19,pierTop)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face([bottom[i],bottom[j],top[j],top[i]])
   face([rim[i],rim[j],cap[j],cap[i]])
  }
  face(cap)
 }
}
