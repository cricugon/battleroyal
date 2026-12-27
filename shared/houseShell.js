import {bajos} from './zapaterosBajos.js'
import {hunterPlot,hunterShell} from './hunterHouse.js'
import {anexoZapateros} from './anexosZapateros.js'
import {tejadoFragua} from './fraguaAlta.js'
import {esquina} from './calvario.js'
import {roofShell} from './tejadoZapateros.js'
import {correosShell} from './tejadosCorreos.js'
import {solarPlaceta,tapiasPlaceta} from './mayor.js'
import {naveBolea} from './boleaInicio.js'
import {adosadosBolea} from './boleaSalida.js'
import {cubiertaCuadras} from './cuadras.js'

// Mayor, frente a la explanada de Zapateros. Los hastiales encalados
// sobresalen de las cubiertas. Las alturas son cotas del mundo, estimadas
// a partir de la vista de calle. El espesor queda hacia dentro del solar.
function partyWalls(i,walls,top){
 const gables=[]
 // Cada sección va del paramento exterior al interior. En los quiebros
 // se ajusta el inglete para que ambos sigan dentro de la huella.
 const corner=(j,k,y,dx=.19,dz=-.03)=>{
  const [[x,z],[X,Z]]=walls[j]
  const u=x+k*(X-x),v=z+k*(Z-z)
  return [[u,y,v],[u+dx,y,v+dz]]
 }
 const path=i===151?[corner(5,.64,36.27),corner(5,1,36.54,.19,-.04)]:[
  corner(5,0,38.17),corner(5,.39,39.97),corner(5,.84,39.29),
  corner(5,.84,38.75),corner(6,0,38.98,.21,.096),corner(7,0,39.46,.26,.09),
  corner(8,0,38.28,.07,-.24),corner(8,1,36.69,-.065,-.18)
 ]
 for(let j=5;j<=(i===151?5:9);j++)walls[j][3]='party'
 const base=([x,,z])=>[x,top,z]
 const end=([p,q])=>gables.push([base(p),p,q,base(q)])
 end(path[0])
 for(let j=1;j<path.length;j++){
  const [a,c]=path[j-1],[b,d]=path[j]
  gables.push([a,b,d,c])
  if(a[0]===b[0]&&a[2]===b[2])continue // salto vertical entre los dos faldones
  gables.push([base(a),base(b),b,a],[d,c,base(c),base(d)])
 }
 end(path.at(-1))
 return gables
}

// Wall heights and tiled surfaces are shared by the renderer and rayLimit.
export function houseShell(i,{pts,roof},top,peak){
 if(i===hunterPlot)return hunterShell(top,peak)
 if(i>=355&&i<=357)return cubiertaCuadras(i,pts)
 if(i===389)return naveBolea(pts)
 if(i===85)return adosadosBolea(pts)
 if(i===solarPlaceta)return {walls:tapiasPlaceta(pts),tiles:[]}
 if(i===206)return correosShell
 const rise=i===13?1:(peak-top)/Math.max(.001,...roof.flatMap(t=>t.map(p=>p[2])))
 const lift=([x,z,h])=>[x,top+h*rise,z]
 const walls=pts.map((a,j)=>[a,pts[(j+1)%pts.length],top])
 if(i===388){
  const p=pts.map(([x,z])=>[x,top,z])
  return {walls,tiles:p.slice(2).map((v,j)=>[p[0],p[j+1],v])}
 }
 if(i===224)return roofShell(walls)
 if(i===328)return tejadoFragua(pts,walls,top,peak)
 if(i===326){
  // Prolongación del bajo de Mayor hasta las dos cocheras de la Fragua.
  const [a,b,c,d]=esquina
  const [A,B,C,D]=esquina.map(([x,z])=>[x,top,z])
  const caballete=[B,C].map(([x,y,z])=>[x,y+.61,z])
  walls.push([a,b,top],[b,c,top+.61],[c,d,top])
  const hastial=(p,q,r)=>[[(p[0]+q[0])/2,top,(p[2]+q[2])/2],q,r,p]
  return {walls,tiles:[...roof.map(t=>t.map(lift)),[A,...caballete],[A,caballete[1],D]],
   gables:[hastial(A,B,caballete[0]),hastial(C,D,caballete[1])]}
 }
 if(i===21){
  // La escalera del porche de García Lorca llega a la azotea baja.
  // El bloque de tres plantas se alza hacia la N-322.
  const [a,b,c,d,e,f]=pts,terraza=27.17
  const corte=(u,v)=>u.map((n,k)=>n+.75*(v[k]-n))
  const p=corte(a,b),q=corte(e,d)
  walls[0][1]=p
  for(let j=1;j<=3;j++)walls[j][2]=terraza
  walls.push([p,b,terraza])
  const bajo=([x,z])=>[x,terraza,z],alto=([x,z])=>[x,top,z]
  const panel=(u,v)=>[bajo(u),bajo(v),alto(v),alto(u)]
  const tiles=[[a,p,q],[a,q,e],[a,e,f]].map(t=>t.map(alto))
  for(const t of [[p,b,c],[p,c,d],[p,d,q]])tiles.push(t.map(bajo))
  return {walls,tiles,gables:[panel(p,q),panel(q,e)]}
 }
 if(i===28){
  // Azotea plana de la caseta exterior de la biblioteca.
  const [a,b,c,d]=pts.map(([x,z])=>[x,top,z])
  return {walls,tiles:[[a,b,c],[c,d,a]]}
 }
 if(i===170||i===172)return bajos(i,pts,walls,roof,lift)
 if(i===174||i===178)return anexoZapateros(i,pts,walls,roof,lift)
 if(i===151||i===152)return {walls,tiles:roof.map(t=>t.map(lift)),gables:partyWalls(i,walls,top)}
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
