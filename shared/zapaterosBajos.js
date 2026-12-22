// Las dos parcelas son pasantes. Los cuerpos de Correos conservan su altura,
// pero en Zapateros hay una cochera de una planta y un corral sin cubierta.
const same=([x,z],[u,v])=>x===u&&z===v
const at=([x,z],h)=>[x,h,z]
const panel=(p,q,base,top)=>[at(p,base),at(q,base),at(q,top),at(p,top)]

function cochera(pts,walls,roof,lift){
 const top=walls[0][2],eave=33.85
 const ring=pts.slice(6,12)
 for(let j=6;j<=10;j++)walls[j][2]=eave
 // La separación entre ambos tejados sigue la diagonal 6–11 de la cubierta
 // original. El hastial de la casa alta queda detrás de las portadas.
 const tiles=roof.filter(t=>!t.every(p=>ring.some(q=>same(q,p)))).map(t=>t.map(lift))
 const [a,b,c,d,e,f]=ring.map(p=>at(p,eave))
 const u=[89.51,34.58,-974.09],v=[85.59,34.58,-969.85]
 tiles.push([a,b,u],[b,c,u],[c,d,u],[d,e,v],[d,v,u],[e,f,v],[f,a,v],[a,u,v])
 return {walls,tiles,gables:[panel(pts[6],pts[11],eave,top)]}
}

function corral(pts,walls,roof,lift){
 const [a,b,c,d]=pts.slice(3,7),height=32.4,top=walls[0][2]
 const back=(p,q)=>p.map((v,k)=>v+.48*(q[k]-v))
 const left=back(b,a),right=back(c,d)
 walls[3][1]=left
 walls[4][2]=height
 walls[5][0]=right
 const point=p=>{
  if(same(p,b))return at(left,top)
  if(same(p,c))return at(right,top)
  // Mover las dos limatesas con el nuevo frente de la casa.
  if(p[0]<100)return lift([p[0]+5.73,p[1]+3.26,p[2]])
  return lift(p)
 }
 return {walls,tiles:roof.map(t=>t.map(point)),gables:[
  panel(left,b,29,height),panel(c,right,29,height),panel(left,right,29,top)
 ]}
}

export function bajos(i,pts,walls,roof,lift){
 return (i===170?cochera:corral)(pts,walls,roof,lift)
}
