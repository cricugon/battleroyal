// Las misiones nuevas se completan una vez por modo. Solo se incluyen
// aquí las excepciones. El Inversor comprueba además si ya se le pagó.
const repeatable=new Set(['mowing','forage','fiesta','cordero','harina','housing','sphinx'])
export const canRepeatMission=kind=>repeatable.has(kind)

// La guía y las comprobaciones del servidor comparten los encargos previos.
// Los requisitos de propiedad, visita y pago se consultan aparte.
export const MISSION_XP=80
const wine=['mowing','forage','housing','fiesta']
const prior={
 wine,cordero:['fiesta','wine'],hunt:[...wine,'wine','cordero','harina'],
 poaching:['hunt'],ambush:['hunt','poaching'],crayfish:['fishing'],birds:['crayfish'],
 wood:['birds'],hens:['wood']
}
const soloWine=wine.filter(kind=>kind!=='housing')
export function priorMissions(kind,solo=false){
 return kind==='wine'&&solo?soloWine:prior[kind]??[]
}
