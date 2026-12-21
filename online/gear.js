import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// All straps, piping and pouches are batched into one mesh per outfit.
// Coordinates are relative to the upper spine, before scaling to the wearer.
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
export function equipmentVest(type){
 const armor=type!=='rig',plate=type==='plate',parts=[]
 const fabric=plate?0x37484e:armor?0x626647:0x363732
 const tape=plate?0x283237:armor?0x424633:0x272928
 const edge=plate?0x48585c:armor?0x797858:0x464744
 const yellow=0xf5b329
 function add(geo,c){
  const g=geo.index?geo.toNonIndexed():geo
  const p=g.attributes.position,n=g.attributes.normal,color=new T.Color(c),values=[]
  for(let i=0;i<p.count;i++){
   const k=.88+.16*n.getY(i)+.08*Math.sin(p.getY(i)*74)
   values.push(k*color.r,k*color.g,k*color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(values,3))
  parts.push(g)
 }
 function cushion(x,y,z,w,h,d,r,c,angle=0){
  add(new RoundedBoxGeometry(w,h,d,1,r).rotateY(angle).translate(x,y,z),c)
 }
 if(armor){
  const jacket=new T.SphereGeometry(1,24,16)
  const p=jacket.attributes.position
  for(let i=0;i<p.count;i++){
   const v=p.getY(i),t=Math.sign(v)*Math.abs(v)**.58
   const a=Math.atan2(p.getZ(i),p.getX(i)),u=Math.cos(a),w=Math.sin(a)
   const k=(1-Math.abs(t)**5)**.23/(Math.abs(u)**3+Math.abs(w)**3)**(1/3)
   p.setXYZ(i,u*k*(.212-.047*Math.max(t,0)),t*.188-.067,w*k*.157+.009)
  }
  jacket.computeVertexNormals()
  add(jacket,fabric)
  for(const s of [-1,1]){
   const z=.01+.147*s
   cushion(0,-.045,z,.302,.276,.055,.027,tape)
   cushion(0,-.032,z+.016*s,.274,.251,.041,.018,fabric)
   for(let i=0;i<5;i++)cushion(0,.026-i*.032,z+.037*s,.238,.016,.005,.002,edge)
   cushion(0,.048,z+.039*s,.108,.022,.005,.002,plate?0x82c4cd:0xbcb89f)
   for(let j=-1;j<=1;j++){
    const x=.089*j,depth=z+(.061-.009*Math.abs(j))*s
    cushion(x,-.138,depth,.081,.132,.066,.015,tape,j*.14*s)
    cushion(x,-.104,depth+.019*s,.085,.064,.043,.012,fabric,j*.14*s)
    cushion(x,-.112,depth+.043*s,.016,.051,.009,.004,edge)
   }
  }
 }else{
  cushion(0,-.057,-.132,.286,.368,.159,.068,fabric)
  cushion(0,-.091,-.192,.254,.245,.097,.045,tape)
  cushion(0,-.087,-.216,.237,.207,.062,.03,fabric)
  cushion(.093,.003,-.141,.07,.155,.069,.016,tape)
  cushion(.115,.12,-.149,.009,.145,.009,.004,tape)
  cushion(0,-.025,-.25,.126,.017,.007,.003,yellow)
 }
 for(const s of [-1,1]){
  const path=new T.CatmullRomCurve3([
   [.121,-.18,.103],[.13,-.061,.132],[.121,.064,.123],[.119,.14,.088],
   [.118,.164,.009],[.117,.151,-.061],[.12,.071,-.125],[.12,-.127,-.134]
  ].map(([x,y,z])=>new T.Vector3(x*s,y,z)))
  // Flatten a tube along the path into a woven shoulder strap.
  const g=new T.TubeGeometry(path,16,.009,8,false),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setX(i,.12*s+(p.getX(i)-.12*s)*2.8)
  g.computeVertexNormals()
  add(g,tape)
  cushion(s*.138,.001,.137,.057,.063,.029,.009,edge)
  cushion(s*.138,.002,.154,.045,.019,.005,.002,yellow)
 }
 return new T.Mesh(mergeGeometries(parts),material)
}
