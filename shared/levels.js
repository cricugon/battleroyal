import {furniture} from './furniture.js'

export const MAX_LEVEL=100
export const MAX_XP=100000

// 60 XP para el primer ascenso. El coste aumenta en cada nivel hasta
// alcanzar el objetivo de 1.000 victorias de 100 XP en el nivel 100.
const thresholds=Array.from({length:MAX_LEVEL},(_,i)=>{
 const t=i/(MAX_LEVEL-1)
 return 10*Math.round(MAX_XP*(.05*t+.95*t*t)/10)
})
export const xpForLevel=level=>thresholds[level-1]
export function levelForXp(xp=0){
 let lo=1,hi=MAX_LEVEL
 while(lo<hi){
  const mid=Math.ceil((lo+hi)/2)
  if(xp>=xpForLevel(mid))lo=mid
  else hi=mid-1
 }
 return lo
}

export function duelExperience({team,kills,deaths},winner,before=0){
 const result=winner==null?40:winner===team?80:20
 const performance=3*Math.min(10,kills)+(kills>0&&kills>=deaths?5:0)
 const total=Math.min(MAX_XP,before+result+performance)
 return {team:result,individual:performance,earned:total-before,total,
  from:levelForXp(before),level:levelForXp(total)}
}

// Stable identifiers, independent of catalogue display order and box odds.
// Each column is a weapon. The last row has one legendary finish per weapon.
const weapons=['pistol','smg','shotgun','marksman','sniper','rifle']
const finishes=[
 'clay olive slate sand wine fir',
 'night sea saffron fog plum rust',
 'olive slate sand wine fir night',
 'sea saffron fog plum rust clay',
 'slate sand wine fir night sea',
 'road sage coral ice lagoon soil',
 'flint orchid hazard field petrol dusk',
 'sage coral ice lagoon soil flint',
 'orchid hazard field petrol dusk road',
 'pool lava jade rally berry reef',
 'venom tundra copper blush nightfall honey',
 'lava jade rally berry reef venom',
 'tundra copper blush nightfall honey pool',
 'aurora cyber ruby plasma hornet moon',
 'glacier firefly flare zebra comet quartz',
 'cyber ruby plasma',
 'onyx emerald nova dragon sapphire gold'
]
const gear={
 outfit:[8,18,30,42,55,70,85,100],
 glasses:[5,27,51,95],
 hat:[3,14,35,60,90]
}
const original={outfit:8,glasses:4,hat:1}
const levels=Array.from({length:MAX_LEVEL+1},()=>[])
const skins=new Map()
let next=2
for(const row of finishes){
 row.split(' ').forEach((key,i)=>{
  const id=weapons[i]+'-'+key
  levels[next].push({field:'skin',id})
  skins.set(id,next++)
 })
}
for(const [field,points] of Object.entries(gear)){
 points.forEach((level,i)=>levels[level].push({field,index:original[field]+i}))
}
// Se habilita la receta en la mesa de Axel. El mueble se fabrica con leña.
for(const [id,{level}] of Object.entries(furniture))levels[level].push({field:'furniture',id})
export const levelRewards=level=>levels[level]??[]
export const skinLevel=id=>skins.get(id)
export const requiredLevel=(field,index)=>gear[field]?.[index-original[field]]??1
export function avatarLevel(avatar){
 return Math.max(...Object.keys(gear).map(field=>requiredLevel(field,avatar[field]??0)))
}
export function unlockedRewards({from,level}){
 return levels.slice(from+1,level+1).flat()
}
