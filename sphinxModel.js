import * as T from 'three'
import {machineParts} from './machineParts.js'

// El centro del zócalo está en el suelo. El rostro y las garras miran a +Z.
const gold=0xefad37,light=0xffdb70,edge=0xffe6a1,bronze=0xb46a1f,shadow=0x713619
const lapis=0x104690,blue=0x092358,turquoise=0x19bcae,red=0xb52a13,ink=0x120e1c
const {PI,sin,cos}=Math
let statue

// Secciones elípticas de radio variable para el lomo, la mandíbula y la
// corona. El mismo perfil sirve de guía para las incrustaciones del nemes.
function surface(rows,n,horizontal=false,start=0,arc=2*PI){
 const g=new T.PlaneGeometry(1,1,n,rows.length-1)
 const p=g.attributes.position
 for(const [j,[level,w,h,center]] of rows.entries())for(let i=0;i<=n;i++){
  const a=start+arc*i/n
  const x=w*sin(a),d=h*cos(a)
  if(horizontal)p.setXYZ(j*(n+1)+i,-x,center-d,level)
  else p.setXYZ(j*(n+1)+i,-x,level,center+d)
 }
 g.computeVertexNormals()
 if(arc===2*PI){
  const normal=g.attributes.normal
  for(let i=0;i<normal.count;i+=n+1){
   const seam=new T.Vector3().fromBufferAttribute(normal,i).add(new T.Vector3().fromBufferAttribute(normal,i+n)).normalize()
   normal.setXYZ(i,seam.x,seam.y,seam.z)
   normal.setXYZ(i+n,seam.x,seam.y,seam.z)
  }
 }
 return g
}

function sculpt(){
 const {part,rod,box,join}=machineParts()
 function oval(col,x,y,z,w,h,d,angle=0){
  part(new T.SphereGeometry(1,16,10).scale(w,h,d).rotateX(angle),col,x,y,z)
 }
 function line(col,r,points,segments=12){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  part(new T.TubeGeometry(path,segments,r,6,false),col,0,0,0)
 }
 function ring(col,x,y,z,r,wire){
  part(new T.TorusGeometry(r,wire,6,16),col,x,y,z)
 }

 // Peana de cantos biselados. Entre los dos listeles, cenefa azul,
 // rombos de cornalina y una cruz ansada en el frente.
 box(bronze,0,.026,0,.84,.052,1.94,.014)
 box(gold,0,.037,0,.838,.021,1.937,.009)
 box(blue,0,.073,0,.802,.068,1.9,.012)
 box(light,0,.115,0,.832,.032,1.926,.011)
 box(gold,0,.131,0,.78,.014,1.884,.006)
 for(const s of [-1,1]){
  for(let i=-9;i<=9;i++){
   const z=i*.097
   part(new T.BoxGeometry(.008,.028,.028).rotateX(PI/4),i%2?turquoise:gold,s*.402,.073,z)
   box(light,s*.402,.073,z+.048,.008,.052,.006)
  }
  for(let i=1;i<=5;i++){
   const x=s*(.038+i*.064)
   part(new T.BoxGeometry(.026,.026,.008).rotateZ(PI/4),i%2?light:red,x,.073,.95)
   box(gold,x,.075,-.95,.016,.045,.009)
  }
 }
 ring(light,0,.087,.955,.011,.003)
 box(light,0,.062,.955,.006,.029,.006)
 box(light,0,.074,.955,.035,.005,.006)

 // León recostado, cadera recogida y pecho alzado detrás de los codos.
 part(surface([[-.846,.025,.02,.319],[-.805,.158,.138,.336],[-.736,.23,.197,.355],
  [-.57,.266,.214,.366],[-.33,.238,.179,.339],[-.1,.204,.172,.34],
  [.124,.227,.221,.378],[.254,.249,.275,.414],[.38,.243,.29,.446],
  [.475,.205,.216,.466],[.534,.14,.151,.47],[.566,.026,.039,.458]],24,true),gold,0,0,0)
 for(const s of [-1,1]){
  oval(gold,s*.193,.338,-.58,.155,.211,.242,.34)
  oval(gold,s*.251,.211,-.47,.098,.073,.273)
  oval(gold,s*.265,.209,-.26,.083,.069,.118)
  oval(gold,s*.183,.381,.264,.098,.205,.156,.13)
  oval(gold,s*.184,.236,.453,.101,.091,.334,.085)
  oval(gold,s*.183,.212,.748,.124,.08,.157)
  for(let j=0;j<4;j++){
   const x=s*(.096+.058*j),z=.839-.017*Math.abs(j-1)
   oval(light,x,.199,z,.036,.054,.074,.22)
   oval(bronze,x,.179,z+.057,.018,.024,.021)
  }
  for(let j=0;j<3;j++)oval(gold,s*(.219+.041*j),.195,-.167,.029,.046,.057)
 }
 line(bronze,.033,[[.064,.32,-.785],[.065,.205,-.862],[-.121,.177,-.874],
  [-.311,.17,-.786],[-.365,.179,-.548],[-.353,.205,-.426]],22)
 oval(gold,-.354,.212,-.411,.038,.045,.074,-.4)

 // Pectoral de cuentas y collar ancho con filetes de oro.
 oval(gold,0,.681,.441,.164,.16,.118,.24)
 for(let i=0;i<6;i++){
  const r=.216-i*.015,y=.571+i*.028
  const points=[]
  for(let j=-10;j<=10;j++){
   const a=j*.15
   points.push([r*sin(a),y-(.123-i*.009)*cos(a),.378+(.189+i*.001)*cos(a)])
  }
  line([bronze,light,lapis,turquoise,red,light][i],.016,points,20)
 }
 for(let j=-6;j<=6;j++){
  const a=j*.174
  oval(light,.212*sin(a),.602-.111*cos(a),.392+.191*cos(a),.008,.014,.008)
 }
 oval(bronze,0,.441,.575,.047,.048,.014)
 ring(light,0,.445,.586,.037,.006)
 oval(turquoise,0,.447,.586,.025,.03,.01)

 // Nemes. Bandas radiales sobre la coronilla y pliegues transversales
 // en los dos faldones que caen por delante de los hombros.
 const crown=[[.664,.153,.127,.325],[.78,.256,.207,.347],[.884,.303,.246,.368],
  [.967,.291,.258,.387],[1.046,.241,.245,.402],[1.105,.171,.187,.404],
  [1.138,.102,.127,.403],[1.15,.003,.004,.399]]
 for(let i=0;i<44;i++)part(surface(crown,2,false,(i-.5)*PI/22,PI/22),i%2?lapis:light,0,0,0)
 for(const s of [-1,1]){
  const flap=[[.46,.176,.232,.504],[.514,.166,.251,.535],[.64,.148,.257,.548],
   [.754,.123,.286,.537],[.866,.137,.325,.504],[.925,.18,.293,.516],[1.018,.14,.254,.548]]
  const border=[]
  let strip=0
  for(let i=0;i<flap.length-1;i++){
   const row=flap[i],next=flap[i+1],n=Math.ceil((next[0]-row[0])/.025)
   const slice=t=>row.map((v,j)=>v+(next[j]-v)*t)
   for(let j=0;j<n;j++){
    const [y,l,r,z]=slice(j/n),[Y,L,R,Z]=slice((j+1)/n)
    const g=new T.PlaneGeometry(1,1,12,1)
    for(let k=0;k<=12;k++){
     const theta=PI*(s>0?k/6:1-k/6),a=.5-.5*cos(theta),bulge=(sin(theta)>0?.022:.046)*sin(theta)-.057*a*a
     g.attributes.position.setXYZ(k,s*(L+(R-L)*a),Y,Z+bulge)
     g.attributes.position.setXYZ(k+13,s*(l+(r-l)*a),y,z+bulge)
    }
    g.computeVertexNormals()
    part(g,strip++%2?gold:lapis,0,0,0)
   }
  }
  for(const [y,l,r,z] of flap)border.push([s*r,y,z-.057])
  line(light,.011,border,16)
  line(light,.009,flap.map(([y,l,r,z])=>[s*l,y,z]),16)
  oval(light,s*.203,.462,.478,.032,.011,.044)
  oval(gold,s*.161,.876,.573,.036,.057,.032)
  oval(bronze,s*.167,.879,.595,.018,.04,.013)
  ring(light,s*.169,.835,.602,.018,.005)
 }

 // Cara de faraón. Pómulos, mentón y mandíbula en un único perfil.
 part(surface([[.692,.044,.053,.576],[.712,.082,.108,.564],[.759,.119,.14,.546],
  [.808,.143,.151,.543],[.865,.157,.16,.541],[.929,.154,.151,.539],
  [.994,.156,.15,.533],[1.026,.129,.125,.51]],36),gold,0,0,0)
 // Curvar las incrustaciones con la sien para que sigan al rostro de perfil.
 const faceZ=(x,y)=>.541-(y-.865)*.04+(.16-(y-.865)*.14)*Math.sqrt(1-(x/.155)**2)
 for(const s of [-1,1]){
  function inlay(col,w,h,d,offset,x=.067,y=.896){
   const g=new T.SphereGeometry(1,14,8).scale(w,h,d).translate(x*s,y,offset),p=g.attributes.position
   for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+faceZ(p.getX(i),p.getY(i)))
   g.computeVertexNormals()
   part(g,col,0,0,0)
  }
  const eye=(x,y,d)=>[x*s,y,faceZ(x,y)+d]
  inlay(ink,.048,.02,.009,.001)
  inlay(edge,.034,.013,.007,.008)
  inlay(ink,.013,.014,.005,.014)
  inlay(0xfff9cd,.003,.003,.002,.018,.064,.901)
  line(ink,.005,[eye(.021,.895,.005),eye(.064,.913,.007),eye(.101,.904,.006),eye(.124,.912,.003),eye(.14,.921,0)])
  line(blue,.007,[eye(.016,.934,.003),eye(.067,.955,.005),eye(.113,.948,.003),eye(.14,.944,0)])
  oval(gold,s*.021,.839,.706,.021,.015,.017)
  oval(shadow,s*.021,.833,.718,.008,.005,.006)
 }
 part(surface([[.824,.01,.01,.708],[.841,.026,.025,.712],[.863,.019,.018,.708],
  [.925,.014,.012,.691],[.946,.021,.01,.68]],14),gold,0,0,0)
 oval(bronze,0,.791,.695,.051,.011,.01)
 oval(light,0,.782,.693,.045,.009,.011)
 line(shadow,.003,[[-.045,.793,.7],[0,.789,.705],[.045,.793,.7]])
 // Barba ceremonial, diadema y cobra sobre la frente.
 for(let i=0;i<11;i++)box(i%2?blue:light,0,.594+.011*i,.68-.002*i,.055,.012,.055,.005)
 for(const [y,col] of [[.98,bronze],[.996,light],[1.012,red],[1.026,light]]){
  const path=[]
  for(let j=-9;j<=9;j++)path.push([.181*sin(j*.17),y,.526+.16*cos(j*.17)])
  line(col,.01,path,20)
 }
 oval(blue,0,1.019,.694,.029,.063,.017)
 oval(light,0,1.058,.708,.026,.041,.013)
 line(gold,.011,[[0,.99,.718],[0,1.047,.725],[0,1.096,.703],[0,1.102,.736]])
 oval(gold,0,1.099,.735,.019,.015,.025)
 oval(red,0,1.012,.735,.01,.015,.007)
 return join()
}

export function createSphinx(){
 if(!statue){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.38,side:T.DoubleSide})
  statue=new T.Mesh(sculpt(),material)
  statue.name='Esfinge de oro'
  statue.castShadow=statue.receiveShadow=true
 }
 return statue.clone()
}
