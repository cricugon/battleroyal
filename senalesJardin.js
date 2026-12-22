import {addTex,face,grain,materials} from './geometry.js'

// Las dos caras comparten un atlas. Desde el reverso cambia el sentido
// de las flechas y se conserva la lectura de cada destino.
const placas=['RESTAURANTES','ESTANCO','SUPERMERCADO','CENTRO MÉDICO','FARMACIA','CEMENTERIO','GUARDIA CIVIL']
const lado=i=>i<5?1:-1
function rotulos(g,w,h){
 grain(g,w,h,17,243)
 g.fillStyle='#ca945746';g.fillRect(0,0,w,h)
 g.textAlign='center';g.textBaseline='middle'
 g.font='bold 27px Arial, sans-serif'
 g.lineCap='round';g.lineJoin='round'
 for(const [i,nombre] of placas.entries())for(const cara of [1,-1]){
  const s=lado(i)*cara
  g.save()
  g.translate(cara===1?192:576,(i+.5)*80)
  g.fillStyle=g.strokeStyle='#49372b'
  g.fillText(nombre,-27*s,1,242)
  g.scale(s,1)
  // Peatón y doble chevrón en el extremo libre.
  g.lineWidth=4.5
  g.beginPath();g.arc(114,-19,5.5,0,Math.PI*2);g.fill()
  for(const path of [[[110,-10],[106,5],[95,19]],[[106,5],[117,10],[121,20]],
   [[94,0],[100,-10],[110,-10],[117,-2],[124,-2]],
   [[141,-12],[151,0],[141,12]],[[155,-12],[165,0],[155,12]]]){
   g.beginPath()
   for(const p of path)g.lineTo(...p)
   g.stroke()
  }
  g.restore()
 }
}

export function indicadores({pt,box}){
 if(!materials.destinosJardin)addTex('destinosJardin',768,560,rotulos)
 const hierro=0x613e30
 box(0,1.456,0,.075,3.108,.066,hierro)
 box(0,3.016,0,.086,.023,.079,0x684b39)
 box(0,.026,0,.176,.052,.161,0x46362f)
 for(let i=0;i<placas.length;i++){
  const s=lado(i),u=s*.434,y=i<5?2.83-i*.178:2.667-(i-5)*.178
  box(u,y,0,.732,.156,.036,0xb99469)
  for(const cara of [1,-1]){
   const l=cara===1?0:.5,b=1-(i+1)/7,t=1-i/7
   const p=(a,h)=>pt(u+cara*a,y+h,.019*cara)
   face([p(-.365,-.077),p(.365,-.077),p(.365,.077),p(-.365,.077)],
    0xfffaf0,'destinosJardin',[l,b,l+.5,b,l+.5,t,l,t])
   box(s*.061,y,.027*cara,.099,.151,.014,hierro)
   for(const h of [-.045,.045]){
    const bolt=(a,b)=>pt(s*.081+a*cara,y+h+b,.036*cara)
    for(const d of [-1,1])face([bolt(-.009,0),bolt(-.005,.008*d),bolt(.005,.008*d),bolt(.009,0)],d>0?0xc6b89c:0x9c9081)
   }
  }
 }
}

// Perfil de fundición por anillos. Cada tramo puede cambiar de acabado.
function torno({pt},v,n,perfil){
 const p=(j,[h,r])=>pt(r*Math.cos(j*2*Math.PI/n),h,v+r*Math.sin(j*2*Math.PI/n))
 for(let i=1;i<perfil.length;i++){
  const a=perfil[i-1],b=perfil[i]
  for(let j=0;j<n;j++){
   const tramo=[p(j,a),p(j,b),p(j+1,b),p(j+1,a)]
   if(!b[1])tramo.splice(2,1)
   face(tramo,b[2])
  }
 }
}

export function fuente(f){
 const {box,rod}=f,negro=0x263335,borde=0x445252,laton=0xb08b49
 // Peana de obra con desagüe bajo el pulsador.
 box(0,.108,0,.574,.38,.618,0xf5f0e2)
 box(0,.309,0,.6,.052,.64,0xfff9ed)
 box(0,.339,.142,.352,.01,.256,0x242827)
 for(let j=-5;j<=5;j++)box(j*.031,.346,.142,.012,.008,.247,0x596062)
 const v=-.129
 torno(f,v,14,[
  [.332,.132],[.372,.132,negro],[.39,.102,borde],[.495,.089,negro],[.52,.092,borde],
  [.534,.069,negro],[.844,.069,negro],[.859,.091,borde],[.887,.091,negro],
  [.902,.078,borde],[1.028,.078,negro],[1.04,.105,borde],[1.068,.105,negro],
  [1.124,.039,negro],[1.15,.048,borde],[1.183,.041,negro],[1.21,0,negro]
 ])
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,x=.068*Math.cos(a),z=v+.068*Math.sin(a)
  rod(x,.528,z,x,.854,z,.009,borde,4)
 }
 rod(0,.965,-.073,0,.965,-.038,.052,laton,10)
 rod(0,.965,-.04,0,.965,.159,.024,laton,8)
 rod(0,.982,.152,0,.908,.152,.025,laton,8)
 rod(0,.921,.152,0,.901,.152,.03,0x705631,8)
 rod(0,.979,.033,0,1.021,.033,.019,laton,8)
 rod(0,1.014,.033,0,1.033,.033,.033,0x8e7446,8)
}

export function papelera(f){
 const {rod,box}=f,metal=0x445456,aro=0x637273
 rod(0,-.108,-.163,0,1.035,-.163,.031,metal,8)
 rod(0,-.03,-.163,0,.043,-.163,.084,metal,8)
 box(0,.734,-.148,.098,.199,.071,metal)
 torno(f,0,14,[
  [.456,.118],[.489,.149,aro],[.861,.176,metal],[.875,.187,aro],[.908,.187,aro],
  [.908,.166,aro],[.835,.157,0x273234],[.764,0,0x141d20]
 ])
 box(0,.729,.167,.121,.092,.012,0xd7dace)
}
