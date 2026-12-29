export const BIRDS_PER_HOUR=9

// Las últimas nueve ventas bastan para saber cuándo queda sitio para otra.
// Cada una deja de contar al cumplir una hora, incluso al cambiar de día.
export function nextBirdSale(sales){
 return sales?.length>=BIRDS_PER_HOUR?sales.at(-BIRDS_PER_HOUR)+3600000:0
}

export function birdWait(p,now){
 if(p.birdClock!=null||!(p.birdSellAt>now))return ''
 const seconds=Math.ceil((p.birdSellAt-now)/1000)
 return 'Axel · '+BIRDS_PER_HOUR+'/'+BIRDS_PER_HOUR+' vendidos · Vuelve en '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

export function saleFirst(p,now){
 return !!p.birdGear?.birds.length&&!(p.birdSellAt>now)
}
