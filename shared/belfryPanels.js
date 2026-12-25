import {shaft} from './spiral.js'

// Colisión de proyectiles. Misma planta y cotas de los arcos de iglesia.js,
// descontando los 23,5 cm entre el origen de la fachada y la solería.
export function belfryPanels(face,pt,box){
 const x=-1.928,z=-3.755
 // Caña de la torre y encuentros con la nave. La pared entre los dos
 // tramos y los pisos se generan con sus respectivas escaleras.
 box(-3.7535,-3.52,-5.3215,-2.1885,8.6155,-2)
 box(-3.52,-.103,-5.3215,-5.12,8.6155,-2)
 box(-3.52,-.103,-2.42,-2.1885,8.6155,-2)
 box(-.103,.16,-5.12,-3.84,3.12,-2)
 box(-.103,.16,-3.70,-2.42,3.12,2.25)
 box(-.103,.16,-5.12,-2.42,5.935,5.37)
 box(-.103,0,-5.12,-2.42,8.6155,5.935)

 // Los cuatro vuelos son aros. Una tapa de lado a lado bloquearía el
 // hueco por el que sube la escalera. El más ancho cuenta al tirar abajo.
 const {left,right,front,back}=shaft
 for(const [w,d,b,h] of [
  [3.813,3.292,8.6155,8.7645],[4.053,3.526,8.725,8.927],
  [4.195,3.657,8.9085,9.0255],[4.192,3.666,9.014,9.106]
 ]){
  box(x-w/2,left,z-d/2,z+d/2,h,b)
  box(right,x+w/2,z-d/2,z+d/2,h,b)
  box(left,right,z-d/2,back,h,b)
  box(left,right,front,z+d/2,h,b)
 }

 // Se conservan en obstacles.json los machones a los lados de los
 // huecos y las cuatro aguas de la cubierta. Añadimos jambas, alféizar,
 // intradós y las dos caras de cada arco de medio punto.
 const r=.514,spring=11.361,ceiling=12.163
 function arch(du,dv,sill){
  const u=x+du*1.5725,v=z+dv*1.3805
  const inside=du?(du<0?u-left:right-u):dv<0?v-back:front-v
  const p=(a,h,d)=>pt(u-dv*a+du*d,v+du*a+dv*d,h)
  function block(a,A,b,h,d,D){
   const l=u-dv*a+du*d,L=u-dv*A+du*D
   const t=v+du*a+dv*d,T=v+du*A+dv*D
   box(Math.min(l,L),Math.max(l,L),Math.min(t,T),Math.max(t,T),h,b)
  }
  block(-r,r,9.1,sill,inside,0)
  block(-.7405,.7405,sill-.109,sill,-.06009,.18891)
  for(const s of [-1,1])block(s*r,s*(r+.149),sill,spring,0,.113)
  const arc=i=>[r*Math.cos(i*Math.PI/16),spring+r*Math.sin(i*Math.PI/16)]
  for(let i=0;i<16;i++){
   const [a,h]=arc(i),[A,H]=arc(i+1)
   for(const d of [0,inside])face([p(a,h,d),p(A,H,d),p(A,ceiling,d),p(a,ceiling,d)])
   face([p(a,h,.113),p(A,H,.113),p(A,H,inside),p(a,h,inside)])
  }
 }
 arch(-1,0,9.45)
 arch(0,-1,9.45)
 arch(0,1,9.45)
 arch(1,0,9.751)
 box(-3.5005,-.3555,-5.1355,-2.3745,13.09,ceiling)
 for(const v of [z-1.01,z-.39,z+.39,z+1.01])box(-3.5005,-.3555,v-.0805,v+.0805,ceiling,11.975)

 // El lado que da al tejado conserva la reja y la campana. Cada
 // barrote tiene su ancho real para dejar paso entre ellos.
 for(let j=-4;j<=4;j++){
  const a=j*.111
  box(-.4355,-.4115,z+a-.011,z+a+.011,spring+Math.sqrt(r*r-a*a),9.751)
 }
 for(const h of [10.075,11.254])box(-.4415,-.4075,z-.5225,z+.5225,h+.018,h-.018)
 box(-.911,-.729,z-.57,z+.57,11.697,11.505)
 box(-.907,-.733,z-.285,z+.285,12.085,11.697)
 // Perfil simplificado del badajo, el labio, la falda y la corona.
 const profile=[[9.905,.024],[9.962,.057],[10.033,.019],[10.061,.019],
  [10.061,.357],[10.221,.265],[10.629,.189],[10.75,.17],[10.808,.073],[11.065,.079]]
 const bell=(i,[h,r])=>pt(-.82+r*Math.cos(i*Math.PI/6),z+r*Math.sin(i*Math.PI/6),h+.44)
 for(let i=0;i<12;i++)for(let j=1;j<profile.length;j++){
  const a=profile[j-1],b=profile[j]
  face([bell(i,a),bell(i+1,a),bell(i+1,b),bell(i,b)])
 }
}
