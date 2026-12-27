// Solo cuentan los finales confirmados en Todos contra todos. La visita
// al Inversor cuenta tanto si se reserva el piso como si se rechaza.
const required=['mowing','forage','housing','fiesta']
export const publicMissions=[...required,'wine','cordero','harina','hunt']
export const soloMissionKinds=['mowing','forage','fiesta','wine','cordero','harina']
// Entrar al bar durante el encargo de Echato no equivale a completarlo.
export const corderoEligible=account=>account.missions?.fiesta?.runs>0&&account.missions?.wine?.runs>0
export const progressFields={}
export const wineRequirements={}
for(const kind of publicMissions)progressFields['missions.'+kind+'.runs']=1
for(const kind of required)wineRequirements['missions.'+kind+'.runs']={$gt:0}

export function wineProgress(account){
 const done=kind=>account.missions?.[kind]?.runs>0
 const wineDone=done('wine')
 // En versiones anteriores se guardaba barUnlockedAt al salir de las
 // tiendas. Solo una entrega registrada acredita el acceso permanente.
 return {wineDone,wineEligible:!wineDone&&required.every(done),barAccess:wineDone}
}
