import {addTex,face,lod,materials,tint} from './geometry.js'
import {prng} from './world.js'
import {cypress} from './cypress.js'

// La cancela del chalet está de lado, contra la esquina de la casa alta.
// Ocupa el primer vano del cerramiento sobre el que se apoya la hiedra.
export function puertaChalet({box,rod,plane},len,base,h){
 const L=len/2,y=base(0),reja=0x262524
 for(const s of [-1,1]){
  const u=s*(L-.072)
  box(u,y+h/2-.052,0,.148,h+.29,.16,reja)
  box(u,y+h+.094,0,.193,.052,.203,0x43403d)
  const x=s*(L-.13)/2
  for(const a of [.18,.47,h-.31,h-.102])box(x,y+a,0,L-.128,.048,.062,reja)
  box(s*.028,y+h/2,0,.042,h-.18,.084,reja)
  for(let i=1;i<=7;i++){
   const a=s*i*(L-.13)/8
   box(a,y+h/2,0,.023,h-.166,.023,reja)
   lod(0)
   rod(a,y+h-.09,0,a,y+h,0,.042,reja,4,.002)
   lod(4)
  }
 }
 box(0,y+.942,0,.145,.218,.104,reja)
 box(.083,y+.991,-.077,.187,.024,.044,0xb7aa86)
 box(.818,y+1.226,-.093,.294,.335,.142,0x343737)
 plane(.818,y+1.307,-.167,.22,.031,0x131515)
}

// Una ramita de hojas trilobuladas sirve para el fondo tupido y para
// los brotes colgantes que se recortan contra la piedra y el cielo.
export function hojasHiedra(){
 if(materials.hiedra)return
 const r=prng(322)
 addTex('brote',192,256,g=>{
  for(let i=0;i<5;i++){
   const x=38+29*i,fin=116+r()*94,deriva=34*r()-17
   g.strokeStyle='#665838';g.lineWidth=2
   g.beginPath();g.moveTo(x,0);g.lineTo(x+deriva,fin);g.stroke()
   for(let j=0;j<13;j++){
    const t=j/12,d=(j+i)%2?1:-1,k=19+r()*16
    g.save()
    g.translate(x+deriva*t,t*fin);g.rotate(d*(.54+.71*r()))
    g.scale(k*.86,k)
    const color=100+18*r(),l=17+18*r()
    for(let s=0;s<2;s++){
     g.beginPath();g.moveTo(0,0);g.lineTo(.41,-.09);g.lineTo(.38,.16)
     g.lineTo(.58,.46);g.lineTo(.26,.41);g.lineTo(0,1)
     g.fillStyle='hsl('+color+',41%,'+(l+s*6)+'%)';g.fill()
     g.scale(-1,1)
    }
    g.strokeStyle='#b9cc8761';g.lineWidth=.039
    g.beginPath();g.moveTo(0,0);g.lineTo(0,.82);g.stroke()
    g.restore()
   }
  }
 })
 materials.brote.alphaTest=.44
 addTex('hiedra',512,512,(g,w,h)=>{
  const rama=materials.brote.map.image
  g.fillStyle='#182a16';g.fillRect(0,0,w,h)
  for(let i=0;i<115;i++){
   const x=w*r(),y=h*r(),l=82+r()*80
   for(const a of [x,x-w])for(const b of [y,y-h]){
    if(a+l>0&&b+l>0)g.drawImage(rama,a,b,l*.75,l)
   }
  }
 })
}

export function hiedraN322(f,len,base,alto,tramo,r){
 hojasHiedra()
 const L=len/2,n=Math.ceil(len/.45),frente=tramo===3
 // Los cipreses sobresalen a la izquierda del árbol de copa ancha.
 if(frente)for(const [s,h,w] of [[11.7,7.2,.73],[12.52,8.85,.56],[13.31,7.6,.89],[14.36,8.14,.72],[15.11,7.36,.63]]){
  cypress(f,s-L,base(s-L),.31,h,w,.69,r,false,true)
 }
 // En el extremo de la curva asoman varios postes de la malla.
 function perfil(i){
  const s=i*len/n,u=s-L,y=base(u)
  const loma=(centro,radio)=>Math.exp(-1*((s-centro)/radio)**2)
  const h=alto+.17*Math.sin(1.7*s)+.3*(r()-.5)+(frente?1.53*loma(14,3.36)-1.61*loma(24,3.22):0)
  const d=.32+.105*r()
  const seccion=[[-.16,-.052,.32],[-d,.36*h,.61],[-d,.81*h,.79],[-.17,h-.065,1],
   [.24,h,1.08],[d,h*.83,.87],[.23,h*.35,.62],[.14,-.041,.41]]
  const borde=seccion.map(([v,t,l],k)=>({
   p:f.pt(u,y+t,v),uv:[s/1.94,(t+(k>=4?.25:0))/1.94],c:tint(0xf6ffe1,l*(.76+r()*.3))
  }))
  if(i===0||i===n)for(let k=0;k<3;k++){
   const ids=[k,k+1,6-k,7-k]
   face(ids.map(j=>borde[j].p),{corners:ids.map(j=>borde[j].c)},'hiedra',
    ids.flatMap(j=>[seccion[j][0]/1.94,seccion[j][1]/1.94]))
  }
  return borde
 }
 let prev=perfil(0)
 for(let i=1;i<=n;i++){
  const next=perfil(i)
  for(let k=1;k<next.length;k++){
   const q=[prev[k-1],prev[k],next[k],next[k-1]]
   face(q.map(v=>v.p),{corners:q.map(v=>v.c)},'hiedra',q.flatMap(v=>v.uv))
  }
  // Tallos cortos en el lomo y cortinas más largas en la cara exterior.
  lod(0)
  for(let j=0;j<5;j++){
   const x=(i-r())*len/n-L,h=.45+r()*.53
   const t=next[4].p[1]-h*.31-(j<2?0:r()*(next[4].p[1]-next[0].p[1])*.68),v=j<2?-.18:-.36
   const pt=(a,b)=>f.pt(x+a*h*.46,t+b*h*.5,v+.19*a*(j%3-1)+b*.127)
   face([pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)],tint(0xf4ffe6,.67+r()*.4),'brote',[0,0,1,0,1,1,0,1])
  }
  lod(4)
  prev=next
 }
}
