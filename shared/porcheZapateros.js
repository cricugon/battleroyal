// El vuelo de teja y las cuatro columnas del 19 siguen la fachada,
// ligeramente oblicua respecto a la valla de la calle.
export const solera=31.49,alero=34.34,cumbrera=34.85,vuelo=2.48,semiancho=6.34
const dx=-8.56/Math.hypot(8.56,8.96),dz=8.96/Math.hypot(8.56,8.96)
const p=(u,y,v)=>[71.23+dx*u-dz*v,y,-947.43+dz*u+dx*v]
export const ejes=[-5.85,-2.62,.84,4.92],fondoPilar=2.08
export const columnasPorche=ejes.map(u=>{
 const [x,,z]=p(u,0,fondoPilar)
 return [x,z,.126,2.95,.104]
})

// Desde la portada para vehículos hasta los arbustos de la esquina.
const postes=[
 [62.76,-942.72],[65.508,-945.599],[68.884,-949.137],[69.906,-950.208],[75.3,-955.86]
]
export const vallaPorche=postes.slice(1).map((b,i)=>({
 porche:true,pts:[postes[i],b],type:i%2?'rail':'gate',
 height:1.83,baseHeight:i%2?.63:.33,color:0x312c29
}))

export function* cubiertaPorche(){
 const a=semiancho,b=vuelo,t=alero-.206
 const A=p(-a,cumbrera,0),B=p(a,cumbrera,0),C=p(a,alero,b),D=p(-a,alero,b)
 const E=p(-a,t,0),F=p(a,t,0),G=p(a,t,b),H=p(-a,t,b)
 yield [A,B,C,D]
 yield [E,F,G,H]
 yield [D,C,G,H]
 yield [A,D,H,E]
 yield [C,B,F,G]
}
