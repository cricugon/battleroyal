// Franjas longitudinales con cabeceras libres para dar la vuelta.
// Cada entero de marks cubre una franja de hasta 21 tramos.
export function furrows(t){
 const cols=Math.round(t.width/20),rows=Math.round((t.depth-32)/8)+1
 const dx=t.width/cols,dz=(t.depth-32)/(rows-1)
 return {cols,rows,dx,dz,x:t.x+dx/2,z:t.z+16,total:cols*rows}
}
export const farmLabels={plow:'Labrar',sow:'Sembrar',feed:'Abonar',harvest:'Cosechar'}
