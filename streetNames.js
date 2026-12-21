// Ayuntamiento de Robledo, POM 2023, planos PI-07.1 y PI-14.1.
// https://robledo.es/pom-2023/
// Varios ejes de OSM cambian de nombre en un cruce. No cortar la red de
// tráfico y colisiones, que utiliza los índices de los ejes originales.
// La placa frente a la sacristía confirma que la avenida llega a la iglesia.
export function municipalStreets(roads){
 const names={
  12:'Calle Federico García Lorca',
  21:'Calle Correos',
  41:'Calle Veracruz',49:'Calle Veracruz',51:'Calle Veracruz',72:'Calle Veracruz',
  52:'Calle Correos',53:'Travesía Mayor',
  57:'Calle Horno',58:'Calle Horno',
  76:'Calle Huertas'
 }
 return roads.flatMap((r,i)=>{
  const section=(name,a,b)=>({...r,name,pts:r.pts.slice(a,b)})
  // El cruce con Zapateros divide ambas travesías.
  if(i===17)return [section('Travesía Milagros',0,4),section(r.name,3)]
  // Mayor continúa tras el paso inferior. Al norte, el acceso a la zona
  // deportiva prolonga Travesía Huertas (Memoria informativa, § 5.4.1.1).
  if(i===24)return [section('Calle Mayor',0,4),section('Travesía Huertas',5)]
  return names[i]?[{...r,name:names[i]}]:r.name?[r]:[]
 })
}
