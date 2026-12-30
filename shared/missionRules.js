// Las misiones nuevas se completan una vez por modo. Solo se incluyen
// aquí las excepciones. El Inversor comprueba además si ya se le pagó.
const repeatable=new Set(['mowing','forage','fiesta','cordero','harina','housing','sphinx'])
export const canRepeatMission=kind=>repeatable.has(kind)
