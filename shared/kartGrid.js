export const raceLaps=12
export const maxRacers=8
export const racePrizes=n=>Array.from({length:Math.min(3,n)},(_,i)=>(n-i)*10)
