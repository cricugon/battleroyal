// Los adosados suben casi tres metros desde la esquina con la Bolea.
// Cada vivienda tiene su propia cornisa y una medianera entre faldones.
export const cornisas=[50.65,51.25,51.84,52.44,53.01]
const entre=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t)
const elevar=([x,z],y)=>[x,y,z]

export function adosadosBolea([a,b,c,d]){
 const bajo=cornisas[0],alto=cornisas.at(-1)
 const walls=[[a,b,bajo,null,alto],[b,c,alto],[c,d,alto,null,bajo],[d,a,bajo]]
 const tiles=[],gables=[]
 function perfil(i,h){
  const t=i/cornisas.length,p=entre(a,b,t),q=entre(d,c,t)
  return [elevar(p,h),elevar(entre(p,q,.5),h+1.85),elevar(q,h)]
 }
 let prev
 for(const [i,h] of cornisas.entries()){
  const u=perfil(i,h),v=perfil(i+1,h)
  for(let k=0;k<2;k++){
   tiles.push([u[k],v[k],u[k+1]],[v[k],v[k+1],u[k+1]])
   if(prev)gables.push([prev[k],prev[k+1],u[k+1],u[k]])
  }
  if(i===0)gables.push(u)
  prev=v
 }
 gables.push(prev)
 return {walls,tiles,gables}
}

// Chalet bajo, al otro lado de la valla de los pinos.
const pts=[[-241.7,-799],[-229.3,-795.4],[-227,-803.8],[-239.4,-807.4]]
const alto=44.12
const [a,b,c,d]=pts.map(p=>elevar(p,alto))
const u=elevar(entre(pts[0],pts[3],.5),alto+1.43)
const v=elevar(entre(pts[1],pts[2],.5),alto+1.43)
export const chaletBolea={pts,alto,tiles:[[a,b,u],[b,v,u],[u,v,d],[d,v,c]],gables:[[a,u,d],[b,v,c]]}

export const frenteAdosados=[[-207.2,-777],[-190.5,-745.29]]
export const vueltaAdosados=[frenteAdosados[1],[-188.3,-740.66],[-190.8,-739.28]]
export const bloquesSalida=[[-260.72,-775.37],[-244.26,-751.31]]
export const fondoPinar=[[-281.66,-810.36],[-277.3,-812.44],[-263.1,-817.95],[-248.5,-823.7],[-227.85,-810.1],[-217.89,-790.69]]

// La verja sobre el ladrillo deja pasar los tiros a la altura de los ojos.
const tramos=(line,h,r,limite)=>line.slice(1).map((b,i)=>[...line[i],...b,h,r,limite])
export const cierresSalida=[
 ...tramos(frenteAdosados,.96,.13,1.94),...tramos(vueltaAdosados,.51,.09,1.68),
 ...tramos(bloquesSalida,2.4,.15,2.4),...tramos(fondoPinar,0,.06,1.67)
]

export const arbolesSalida=[
 [-276.63,-808.6,3.8,false],[-271.1,-807.4,4.23,false],[-268.5,-803.62,3.92,false],
 [-266.49,-813.4,3.85,false],[-261.37,-807.51,4.07,false],[-261.2,-800.2,3.76,false],
 [-255.38,-815.48,4.4,false],[-256.17,-802.39,4.13,false],[-249.8,-811.76,3.85,false],
 [-246.3,-805.41,3.75,false],[-239.39,-812.21,3.74,false],[-222.79,-793.26,3.1,false],
 [-228,-777.1,3.78,false],[-237.31,-779.96,2.93,true,true],[-238.84,-770.5,4.11,false],
 [-213.85,-769.53,3.65,false],[-210.21,-775.05,2.15,true],[-205.7,-771.61,1.57,true]
]
