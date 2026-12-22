// La terraza de la esquina de Mayor con Zapateros abre a dos calles.
// Los ejes siguen las dos paredes, que no forman un ángulo recto exacto.
export const frente=2.72,lado=2.36,pilar=.23,antepecho=2,dintel=.29
export function* carasTerraza(pts,top){
 const [x,z]=pts[0]
 function eje([a,b]){
  const l=Math.hypot(a-x,b-z)
  return [(a-x)/l,(b-z)/l,l]
 }
 const [ux,uz,U]=eje(pts[4]),[vx,vz,V]=eje(pts[1])
 const p=(u,v,h)=>[x+ux*u+vx*v,top-h,z+uz*u+vz*v]
 const vertical=(u,v,a,b,low,high)=>[p(u,v,low),p(a,b,low),p(a,b,high),p(u,v,high)]
 const horizontal=(u,v,a,b,h)=>[p(u,v,h),p(a,v,h),p(a,b,h),p(u,b,h)]
 for(const [u,v,w,d] of [[U,0,frente,0],[0,V,0,lado]]){
  const a=u?pilar:0,b=v?pilar:0
  yield [vertical(0,0,u,v,top-28,antepecho),'revoco']
  yield [vertical(w,d,u,v,antepecho,0),'revoco']
  yield [vertical(0,0,w,d,dintel,0),'revoco']
  yield [vertical(0,0,a,b,antepecho,dintel),'pilar']
  yield [vertical(a,b,pilar,pilar,antepecho,dintel),'pilar']
 }
 yield [horizontal(pilar,0,frente,.17,antepecho),'albardilla']
 yield [horizontal(0,pilar,.17,lado,antepecho),'albardilla']
 const suelo=antepecho+.94
 yield [vertical(.17,.17,frente,.17,suelo,antepecho),'interior']
 yield [vertical(.17,.17,.17,lado,suelo,antepecho),'interior']
 yield [vertical(frente,0,frente,lado,suelo,dintel),'fondo']
 yield [vertical(0,lado,frente,lado,suelo,dintel),'fondo']
 yield [horizontal(0,0,frente,lado,dintel),'techo']
 yield [horizontal(.17,.17,frente,lado,suelo),'interior']
}

export function* panelesTerraza(pts,top){
 for(const [panel] of carasTerraza(pts,top))yield panel
}
