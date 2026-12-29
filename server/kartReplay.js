import {driveHz,driveKart,resetKart,tracks} from '../shared/kartDrive.js'
import {lapPose,poseInterval} from '../shared/kartLap.js'

const track=tracks.town,fields=Object.keys(lapPose(resetKart()))
const abs=Math.abs
const valid=p=>p&&fields.every(key=>Number.isFinite(p[key]))&&
 Number.isSafeInteger(p.ticks)&&Number.isInteger(p.index)&&p.index>=0&&p.index<track.points.length&&
 abs(p.yaw)<=Math.PI&&abs(p.pitch)<.5&&abs(p.steer)<=1&&abs(p.spin)<=3.9&&
 p.gas>=0&&p.gas<=1&&p.wheelspin>=0&&p.wheelspin<=1

// El servidor conserva los controles, el número de vuelta y el reloj.
// Las coordenadas de la referencia solo corrigen diferencias diminutas.
function align(k,p){
 if(!valid(p)||p.ticks!==k.ticks||abs(k.index-p.index)>1)return
 for(const key of fields)if(key!=='index'&&abs(k[key]-p[key])>.015)return
 Object.assign(k,lapPose(p))
}

function atLine(p,stats){
 if(!valid(p)||!Number.isFinite(p.fraction)||p.fraction<0||p.fraction>1||
  p.progress<0||p.progress>1||abs(p.distance-p.progress)>.001||
  p.speed< -4.1||p.speed>76/3.6*stats.speed*1.08||abs(p.side)>8)return false
 const a=track.points[p.index]
 return Math.min(a.s,track.length-a.s)<=1&&Math.hypot(p.x-a.x,p.z-a.z)<=3
}

// Tras descartar una vuelta se puede validar la siguiente desde su paso
// por meta, sin conceder una marca por el tramo que no se pudo comprobar.
export function lapStart(run,{seq,path}){
 if(seq===run.k.lap+1)return {...run.k}
 if(seq<=run.k.lap||!Array.isArray(path))return
 const p=path[0],missed=seq-1-run.k.lap
 const fastest=track.length/(76/3.6*run.stats.speed*1.08)
 if(!atLine(p,run.stats)||p.ticks-run.k.ticks<missed*fastest*driveHz)return
 return {...resetKart(),...lapPose(p),lap:seq-1,startMs:(p.ticks-p.fraction)*1000/driveHz}
}

export function replayLap(k,stats,bytes,path){
 const count=bytes.length/2,seq=k.lap+1,previous=k.startMs
 if(path!==undefined&&(!Array.isArray(path)||path.length!==Math.ceil(count/poseInterval)+1))return
 let crossing
 for(let i=0;i<count;i++){
  if(path&&i%poseInterval===0)align(k,path[i/poseInterval])
  if(driveKart(k,track,stats,bytes.readUInt16LE(i*2))){
   if(crossing||i<count-1-(path?3:0))return
   crossing=i+1
  }
 }
 // Un cliente antiguo no envía referencias. Su vuelta sigue usándose
 // cuando la repetición termina exactamente en el paso de meta.
 if(!path)return crossing===count?k:undefined
 const end=path.at(-1)
 if(crossing===count){align(k,end);return k}
 if(!atLine(end,stats)||end.ticks!==k.ticks)return
 // Redondear de forma distinta al rozar la valla puede mover el cruce unos
 // fotogramas. Exigir todos los controles y ambas trayectorias junto a meta.
 if(!crossing&&(k.next!==track.gates.length||k.progress<track.length-1||k.wrongWay))return
 if(Math.hypot(k.x-end.x,k.z-end.z)>1||abs(k.speed-end.speed)>1||
  abs(k.side-end.side)>1||abs(k.yaw-end.yaw)>.2)return
 const time=(k.ticks-end.fraction)*1000/driveHz
 return {...k,...lapPose(end),lap:seq,next:1,lastMs:Math.round(time-previous),startMs:time,elapsedMs:0}
}
