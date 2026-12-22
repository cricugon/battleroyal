import fences from '../geo/fences.json'

// Los dos lados del vado son la pared de Mayor 27 y el murete de Correos.
// Los puntos del fondo se comparten con el cierre físico de la cochera.
const [left,right]=fences.find(q=>q.correos==='cochera').pts
const [,end]=fences.find(q=>q.correos==='barandillaBaja').pts
export const explanada=[left,right,end,[94.43,-835.42],[86.119,-839.477],[89.96,-843.97]]
const slope=(end[0]-right[0])/(end[1]-right[1])

export function fuenteGround(x,z,original){
 // El rellano de las portadas queda más bajo que Correos. Recuperar la
 // pendiente de la calle al llegar a la fuente y por detrás del pretil.
 const rail=right[0]+slope*(z-right[1])
 const t=Math.min(1,(x-90)/2.3,(rail+.51-x)/.58,(z+848.6)/.65,(-837.15-z)/5)
 if(t<=0)return original
 const slab=37.76+.008*(x-left[0])+.014*(z-left[1])
 return original+(slab-original)*t*t*(3-2*t)
}
