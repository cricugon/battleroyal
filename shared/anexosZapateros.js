// Los anexos bajos de Zapateros comparten parcela con las casas de Iglesia.
// Las diagonales 2–9 y 4–1 separan los faldones en cada parcela.
export function anexoZapateros(i,pts,walls,roof,lift){
 const top=walls[0][2],eave=i===174?33.36:32.69
 const indices=i===174?[0,1,2,9]:[2,3,4,1]
 const anexo=indices.map(j=>[pts[j][0],eave,pts[j][1]])
 const [a,b,c,d]=anexo
 for(const j of [indices[0],indices[1],indices[3]])walls[j][2]=eave
 // Las limatesas del cuerpo alto no se mueven. La diagonal de separación
 // ya pertenece a la triangulación de la cubierta original.
 const dentro=([x,z])=>anexo.every(([u,,v],j)=>{
  const [U,,V]=anexo[(j+1)%4]
  return (U-u)*(z-v)-(V-v)*(x-u)<=1e-5
 })
 const tiles=roof.filter(t=>!t.every(dentro)).map(t=>t.map(lift))
 const ridge=(t,h)=>[0,1,2].map(k=>k===1?eave+h:
  ((a[k]+b[k])*(1-t)+(c[k]+d[k])*t)/2)
 const u=ridge(.22,.62),v=ridge(.78,.55)
 tiles.push([a,b,u],[b,c,v],[b,v,u],[c,d,v],[d,a,u],[d,u,v])
 const gables=[[d,c,[c[0],top,c[2]],[d[0],top,d[2]]]]
 return {walls,tiles,gables}
}
