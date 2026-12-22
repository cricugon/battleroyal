// Referencia de las manos y del cuerpo, en metros. El eje u va desde
// la medianera a la puerta gris y d crece hacia la calle.
export const grate={u:.95,spacing:.132,depth:.158,top:34.39}
export const lip={depth:.21,top:35.09}
const x=-7.95,z=-879.21,len=Math.hypot(1.39,2.67)
export const dx=-1.39/len,dz=-2.67/len
export const point=(u,y,d)=>[x+dx*u-dz*d,y,z+dz*u+dx*d]
export const local=(X,Z)=>[(X-x)*dx+(Z-z)*dz,(Z-z)*dx-(X-x)*dz]
