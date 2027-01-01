// Solo cuentan los finales confirmados en Todos contra todos. La visita
// al Inversor cuenta tanto si se reserva el piso como si se rechaza.
import {priorMissions} from '../shared/missionRules.js'
const required=priorMissions('wine')
const beforeHunt=priorMissions('hunt')
export const publicMissions=[...beforeHunt,'hunt','poaching','ambush','fishing','crayfish','birds','wood','hens','kart','sphinx','nava','pigs','builder']
export const soloMissionKinds=['mowing','forage','fiesta','wine','cordero','harina','fishing','crayfish','birds','nava']
export const knowsVega=user=>!!(user.vegaVisited||user.vegaPlots?.length||['wood','hunt','nava'].some(k=>user.missions?.[k]?.runs>0))
// Entrar al bar durante el encargo de Echato no equivale a completarlo.
export const corderoEligible=account=>account.missions?.fiesta?.runs>0&&account.missions?.wine?.runs>0
// El acceso al encargo es independiente de la licencia de caza ya obtenida.
export const huntEligible=account=>beforeHunt.every(kind=>account.missions?.[kind]?.runs>0)
export const poachingDone=account=>account.missions?.hunt?.runs>0&&account.missions?.poaching?.runs>0
export const progressFields={}
export const wineRequirements={}
export const huntRequirements={}
for(const kind of publicMissions)progressFields['missions.'+kind+'.runs']=1
for(const kind of required)wineRequirements['missions.'+kind+'.runs']={$gt:0}
for(const kind of beforeHunt)huntRequirements['missions.'+kind+'.runs']={$gt:0}

export function wineProgress(account){
 const done=kind=>account.missions?.[kind]?.runs>0
 const wineDone=done('wine')
 // En versiones anteriores se guardaba barUnlockedAt al salir de las
 // tiendas. Solo una entrega registrada acredita el acceso permanente.
 return {wineDone,wineEligible:!wineDone&&required.every(done),barAccess:wineDone}
}
