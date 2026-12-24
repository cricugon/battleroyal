// La partida solo necesita transmitir el artículo y el instante de uso.
// Ambas cámaras pueden muestrear el gesto aunque se pierda un fotograma.
export const SMOKE_MS=7200
export const PUFFS=[1650,3430,5260]

function ease(t,a,b){
 const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
export function smokingPhase(t){
 const raise=ease(t,0,660)-ease(t,6520,SMOKE_MS)
 const lighter=ease(t,270,910)-ease(t,1760,2530)
 const open=ease(t,745,925)-ease(t,1910,2050)
 const strike=ease(t,980,1100)-ease(t,1700,1940)
 const flame=ease(t,1080,1200)-ease(t,1660,1770)
 let lips=0,draw=0,burn=0
 for(const end of PUFFS){
  const first=end===PUFFS[0]
  lips+=ease(t,first?610:end-1100,first?1020:end-620)-ease(t,end+60,end+610)
  draw+=ease(t,end-570,end-240)-ease(t,end,end+365)
  burn+=ease(t,end-500,end+180)
 }
 return {raise,lighter,open,strike,flame,lips,draw,burn}
}
