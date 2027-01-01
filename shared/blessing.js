export const BLESSING_MS=10*60*1000
export const blessingTitle='Estás bendecido. No puedes delinquir.'

export function blessingTime(ms){
 const s=Math.max(0,Math.ceil(ms/1000))
 return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
export const blessingMessage=ms=>blessingTitle+' Quedan '+blessingTime(ms)
const vehicleJobs=new Set(['missionStart','forageStart','fiestaStart','corderoStart','harinaStart','huntStart','poachingStart','ambushStart','fishingStart','crayfishStart','riverTravel','sphinxStart','woodStart','hensStart'])
export const needsVehicle=type=>type==='quarryTravel'||type==='navaStart'||vehicleJobs.has(type)
