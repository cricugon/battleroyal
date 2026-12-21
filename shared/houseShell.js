// Wall heights and tiled surfaces are shared by the renderer and rayLimit.
export function houseShell(i,{pts,roof},top,peak){
 const rise=i===13?1:(peak-top)/Math.max(.001,...roof.flatMap(t=>t.map(p=>p[2])))
 const lift=([x,z,h])=>[x,top+h*rise,z]
 const walls=pts.map((a,j)=>[a,pts[(j+1)%pts.length],top])
 if(i!==67)return {walls,tiles:roof.map(t=>t.map(lift))}

 // N-322 at Travesía Carretera. Project the back corner of the garage
 // onto the long street edge. No change to the plot or the main ridge.
 const [a,b,c,d]=pts.slice(4)
 const dx=d[0]-c[0],dz=d[1]-c[1]
 const t=((a[0]-c[0])*dx+(a[1]-c[1])*dz)/(dx*dx+dz*dz)
 const join=[c[0]+t*dx,c[1]+t*dz],low=top-2.6
 walls.splice(4,4,[a,b,low,'rear'],[b,c,low,'end'],[c,join,low,'garage'],
  [join,d,top,'road'],[d,pts[0],top,'lane'],[a,join,top,'gable'])

 // The end triangle disappears. The two adjoining slopes now stop
 // at the new upper corner instead of running over the garage.
 const same=([x,z],[u,v])=>x===u&&z===v
 const tiles=roof.filter(tri=>!tri.some(p=>same(p,b))).map(tri=>
  tri.map(p=>same(p,c)?lift([...join,0]):lift(p)))
 const [A,B,C,D]=[a,b,c,join].map(([x,z])=>[x,low,z])
 const ridge=(p,q,r,s)=>[0,1,2].map(k=>k===1?low+.36:
  .4*(p[k]+q[k])+.1*(r[k]+s[k]))
 const left=ridge(B,C,A,D),right=ridge(A,D,B,C)
 tiles.push([A,B,left],[A,left,right],[B,C,left],[C,D,right],[C,right,left],[D,A,right])
 return {walls,tiles}
}
