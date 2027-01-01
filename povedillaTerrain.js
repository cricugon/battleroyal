import {national,spur,southX} from './shared/povedilla.js'
import {RIVER_ROAD} from './shared/river.js'
import {quarryRoad} from './shared/quarry.js'
import {rightTurn,returnTurn} from './shared/povedillaScenery.js'

// Dos franjas en una misma textura. A la izquierda va la nacional de
// norte a sur y a la derecha el ramal, girado para aprovechar el espacio.
export function southSurface(g){
 function paint(){
  function path(points,c,w=0){
   g.beginPath()
   for(const p of points)g.lineTo(...p)
   if(w){g.lineJoin=g.lineCap='round';g.lineWidth=w;g.strokeStyle=c;g.stroke()}
   else {g.fillStyle=c;g.fill()}
  }
  path(national,'#00bc00',11.61)
  path([[-490,1990],[-490,2170]],'#00bc00',11.61)
  path(spur,'#00bc00',10.7)
  path(RIVER_ROAD,'#00bc00',9.38)
  path(quarryRoad,'#00ff00',9.3)
  path([[-475,255],[-494,260],[-496,251],[-524,248],[-524,280],[-494,276],[-491,269],[-468,274]],'#00ff00')
  path([[-670,1785],[-681,1778],[-700,1778],[-704,1782],[-704,1799],[-699,1802],[-680,1802],[-670,1795]],'#ab0000')
  path([[-475,1458],[-476,1596],[-494,1598],[-498,1458]],'#009900')
  path([[-495,1974],[-495,1943],[-506,1975],[-526,1987]],'#00bf00')
  path([[-454,407],[-465,407],[-465,586],[-454,593]],'#009900')
  path([[-1589,1973],[-1589,2008],[-1550,2008],[-1536,1990],[-1550,1972]],'#a90000')
  path(national,'#8f0000',9.36)
  path([[-490,1985],[-490,2170]],'#8f0000',9.36)
  path([[-493,1805],[-498.45,1854],[-498.45,1967],[-493,1967]],'#8f0000')
  path(spur,'#940000',8.35)
  path(RIVER_ROAD,'#940000',7.46)
  path([[-494,1815],[-500,1823],[-506,1826],[-506,1834],[-500,1838],[-495,1846]],'#8f0000')
  path([...rightTurn(19.24),[-490,1990],[-490,1966]],'#8f0000')
  path([...returnTurn(20.3),[-490,1990],[-490,2015]],'#8f0000')
  // Entrada y salida de la travesía de El Horcajo.
  for(const z of [442,513,563])path([[-465,z],[-423,z]],'#ac0000',4.93)
  path([[-447,431],[-438,434],[-437,472],[-447,479]],'#a90000')
  path([[-455,498],[-461,504],[-461,521],[-455,528]],'#a90000')
  path([[-446,490],[-440,496],[-440,512],[-446,512]],'#a90000')
  path([[-1462,1990],[-1508,1990]],'#ad0000',9.95)
  path([[-1577,1990],[-1510,1990]],'#ad0000',20.69)
  path([[-1581,1985],[-1500,1985]],'#b20000',4.53)
  path([[-1581,1995],[-1500,1995]],'#b20000',4.53)
  // Apartaderos de las naves, el bar y la estación de servicio de Alcaraz.
  for(const s of [-1,1]){
   for(const [a,b] of [[1060,1165],[1189,1325],[1383,1450]]){
    if(a===1383&&s===-1)continue
    for(let z=a;z<b;z+=5){
     const x=southX(z),u=southX(z+5)
     const edge=a===1060?16.8:4
     path([[x+s*edge,z],[x+s*26,z],[u+s*26,z+5],[u+s*edge,z+5]],'#a90000')
    }
   }
  }
  path([[-491,1558],[-463,1558],[-449,1553],[-438,1532],[-420,1524],[-414,1504]],'#ac0000',6.9)
  path([[-486,1514],[-477,1541],[-465,1558],[-488,1558]],'#990000')
 }
 g.save()
 g.beginPath();g.rect(0,0,640,3072);g.clip()
 g.translate(760,870)
 paint()
 g.restore()
 g.save()
 g.beginPath();g.rect(640,0,384,3072);g.clip()
 g.transform(0,-1,1,0,-1160,0)
 paint()
 g.restore()
}

export const southShader=`
 if (p.y > -650. && p.x < -290. && p.y < 2190. && p.x > -1700.) {
  vec2 q=p+irregular*1070.;
  vec2 uv=q.x< -691. && q.y>1810. ? vec2(q.y-1160.,3072.+q.x) : vec2(q.x+760.,2202.-q.y);
  vec2 pave=texture2D(southMap,uv/vec2(1024.,3072.)).rg;
  float ramp=smoothstep(-650.,-560.,p.y)*(1.-smoothstep(2110.,2190.,p.y));
  roadway=mix(roadway,vec3(pave.r,0.,0.),ramp);
  lot=mix(lot,vec3(0.,pave.g,0.),ramp);
 }
`
export const countrysideShader=`
 if(p.y > 120.) {
  float stream=smoothstep(120.,293.,p.y)*(1.-smoothstep(545.,784.,p.y));
  float farmyard=smoothstep(1340.,1470.,-p.x)*smoothstep(1710.,1880.,p.y);
  float creek=(1.-smoothstep(20.,75.,abs(718.+p.x)+cloud.r*6.))*(1.-smoothstep(57.,126.,abs(p.y-1790.)));
  float orchard=max(max(stream,farmyard),creek);
  float plateau=smoothstep(1570.,1840.,p.y)*(1.-orchard);
  float fields=smoothstep(.21,.72,cloud.r+.08*patchiness);
  vec3 clay=mix(vec3(.246,.102,.056),vec3(.426,.226,.103),fields);
  float rows=sin(dot(p,vec2(4.09,2.13))+2.*cloud.r);
  base=mix(base,clay*(.75+.56*wear.g+.12*rows*closeUp),plateau*.86);
  base=mix(base,mix(vec3(.134,.216,.041),growth*vec3(.61,1.34,.57),variation),orchard*.91);
  if(creek>0.){
   float wrack=abs(718.+p.x)-4.+(wear.r-.5)*.8+(cloud.g-.5)*1.9;
   float shore=(1.-smoothstep(.2,2.1,abs(wrack)))*(1.-smoothstep(8.,16.,abs(p.y-1790.)));
   base=mix(base,mix(dry*.81,gravel*.74,wear.g),shore*.86);
   base*=1.-creek*.27*(1.-smoothstep(.22,.65,cloud.g+.24*grit.r));
  }
  asp*=1.+.45*farmyard-.46*stream;
  asp=mix(asp,vec3(.114,.101,.082),cracks*farmyard);
 }
`

// Las celdas del paisaje distante miden hasta 80 m. Acercar a 5 m solo
// la banda transitable. Las celdas vecinas cosen cada borde subdividido
// a su centro, preservando los mismos vértices también entre sectores.
export function southMesh(axis,n,reliefCell){
 const near=new Set(),offset=[-n,1,n,-1]
 for(let j=1;j<axis.length;j++){
  const z=axis[j-1]-950,v=axis[j]-950
  if(v< -825||z>2380)continue
  for(let i=1;i<n;i++){
   const x=axis[i-1]+50,u=axis[i]+50
   const middle=(v+z)/2,dx=southX(middle)
   if(x<dx+68&&u>dx-68||v>1930&&z<2050&&x< -470&&u> -1650||
    v>1700&&z<2380&&x< -140&&u> -850||
    v>1380&&z<1680&&x< -250&&u> -475)near.add(j*n+i)
  }
 }
 return (i,j,id,ix)=>{
  const k=j*n+i,x=axis[i-1]+50,u=axis[i]+50,z=axis[j-1]-950,v=axis[j]-950
  if(v< -880||x> -140||u-x===5&&v-z===5)return false
  if(near.has(k)){
   for(let a=x;a<u;a+=5)for(let b=z;b<v;b+=5){
    if(a>=-745&&a<=-695&&b>=1715&&b<=1860&&reliefCell(a,b,id,ix))continue
    const p=id(a,b),q=id(a,b+5),r=id(a+5,b+5),s=id(a+5,b)
    ix.push(p,q,r,p,r,s)
   }
   return true
  }
  if(!offset.some(d=>near.has(k+d)))return false
  const mx=x+5*Math.floor((u-x)/10),mz=z+5*Math.floor((v-z)/10)
  const center=id(mx,mz)
  function edge(a,b,c,d,delta){
   const count=near.has(k+delta)?Math.max(Math.abs(c-a),Math.abs(d-b))/5:1
   let prev=id(a,b)
   for(let h=1;h<=count;h++){
    const next=id(a+(c-a)*h/count,b+(d-b)*h/count)
    ix.push(prev,next,center)
    prev=next
   }
  }
  edge(x,z,x,v,-1);edge(x,v,u,v,n);edge(u,v,u,z,1);edge(u,z,x,z,-n)
  return true
 }
}
