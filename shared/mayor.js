// El árbol del portal ocupa el alcorque de Mayor, fuera de la calzada.
export const estancoTree=[111.47,-795.8,1.34,0,1.307]

// Solar cercado al otro lado de Zapateros, frente a la casa rosa (213).
// La huella incluye el recinto completo, sin cubierta.
export const solarPlaceta=123

// Cotas de coronación en metros. Las dos calles tienen distinta pendiente.
// Cada tramo comparte los extremos y las dos alturas con la prueba de rayos.
export function tapiasPlaceta(pts){
 const top=[32.01,33.13,33.46,33.31,33.4,33.42,33.51,33.68,33.08,33.01,31.89]
 const walls=[]
 for(const [j,a] of pts.entries()){
  const k=(j+1)%pts.length,b=pts[k]
  if(j===9){
   // El paño reconstruido con bloques queda un poco más bajo que el revoco.
   const cut=t=>a.map((v,i)=>v+(b[i]-v)*t)
   const p=cut(.139),q=cut(.344)
   walls.push([a,p,top[j],'esquina',32.84],[p,q,32.62,'bloques',32.48],
    [q,b,32.59,'mayor',top[k]])
  }else{
   const part=j===7?'zapateros':j===8?'chaflan':j===10?'contenedores':'fondo'
   walls.push([a,b,top[j],part,top[k]])
  }
 }
 return walls
}

// Mayor 11, mirando hacia Zapateros. Del muro blanco al chaflán y al
// extremo de la parcela. El bordillo es bajo y se puede cruzar a pie.
export const kerb=[
 [27.87,-932.52],[13.26,-929.37],[12.72,-928.89],[12.54,-927.84],
 [12.87,-926.96],[23.58,-915.37],[29.24,-909.39],[30.08,-909.25],[35.51,-913.01]
]
export const openPlot=[
 ...kerb,[31.55,-920.89],[27.8,-919.38],[26.32,-921.99],[29.31,-923.36],[28.56,-928.12]
]
export const concrete=[
 [6.52,-936.88],[18.82,-942.21],[25.41,-947.68],...kerb,
 [35.12,-911.38],[26.95,-905.63],[21.14,-911.46],[20.63,-911.59],
 [19.11,-913.27],[8.98,-924.45],[9.12,-927.12],[4.81,-934.21],[5.41,-936.41]
]

// Dos troncos junto a los portales y dos plantones en el borde del solar.
export const prunedTrees=[
 [7.35,-936.2,1.36,.147],[17.8,-930.08,1.07,.062],[23.59,-931.32,.93,.053],
 [11.38,-937.89,1.56,.158],
 [-53.03,-982.04,1.62,.147] // junto al portón con faroles de la subida
]
export const benchMayor=[17.69,-941.22,.9175,-.3976]
