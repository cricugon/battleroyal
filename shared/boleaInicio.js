// La cámara mira al oeste desde Travesía Zapateros. El portón está a la
// izquierda del armario eléctrico. El recinto sigue bajando hacia el pueblo.
export const accesoNave=[[23.66,-722.5],[21.98,-726.79],[18.54,-724.16],[16,-722.22],[15,-719.77]]
export const mallaNave=[[16,-722.22],[20.56,-725.7],[27.73,-730.26],[19.9,-744.2],
 [11,-752],[-11,-765],[-34,-743],[-21,-723],[0,-720.6],[16,-722.22]]
export const armario=[24.2,-725.94]

// Los ribazos de piedra seca se interrumpen en las entradas a las eras.
// Cada fila indica altura, semiancho y vértices.
export const ribazos=[
 [.73,.29,[[23,-726.79],[27.52,-729.33],[24.34,-735.2],[20.64,-741.66]]],
 [.45,.24,[[-34,-743],[-29.86,-736.67],[-23.1,-725.96]]],
 [.58,.25,[[-59,-737.5],[-54.14,-745.36],[-48.83,-749.47]]],
 [.84,.27,[[-86.8,-736.86],[-92,-727.41],[-95.56,-722.4]]],
 [.78,.27,[[-54.9,-723.9],[-58.47,-714.6],[-59.74,-705.36]]],
 [.44,.22,[[-56.22,-704.36],[-41.7,-701.44],[-22.3,-699.2],[-16.72,-700.13]]],
 [.64,.23,[[-13.2,-713.45],[-13.74,-706.28],[-16.72,-700.13]]]
]
// La tela de la cerca frena al jugador, pero deja pasar los tiros.
const tramos=(pts,h,r,alto=h)=>pts.slice(1).map((b,i)=>[...pts[i],...b,h,r,alto])
export const cierresInicio=[
 ...tramos(mallaNave,0,.052,1.94),
 ...ribazos.flatMap(([h,r,pts])=>tramos(pts,h,r,h+.11)),
 [armario[0],armario[1]-.59,armario[0],armario[1]+.59,1.54,.35]
]

// Un único faldón, con el canalón en el lado de la carretera.
export function naveBolea(pts){
 const alturas=[49.64,49.64,50.89,50.89]
 const [a,b,c,d]=pts.map(([x,z],i)=>[x,alturas[i],z])
 const walls=pts.map((p,i)=>[p,pts[(i+1)%4],alturas[i],null,alturas[(i+1)%4]])
 return {walls,tiles:[[a,b,c],[a,c,d]]}
}
