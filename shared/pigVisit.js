import {inPigBarn,josuaStart} from './pigBarn.js'

export const walking=p=>!p.bot&&!p.team&&!p.dead&&!p.vehicle&&!p.copilot&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&
 !p.smoke&&!p.swing&&!p.hunt&&!p.kartTrial&&!p.trading&&p.deck==null&&inPigBarn(p.x,p.z)
export const besideJosua=p=>walking(p)&&Math.hypot(p.x-josuaStart.x,p.z-josuaStart.z)<=2.4
// El tabique entre corrales queda a 1,70 m del punto donde se trabaja.
export const atStation=(p,t)=>!!t&&walking(p)&&Math.hypot(p.x-t.x,p.z-t.z)<=1.58
export const areaLabel=n=>(n/10000).toLocaleString('es-ES',{maximumFractionDigits:4})+' ha'
