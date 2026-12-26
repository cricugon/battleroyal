import {validCell,cellSize} from './vega.js'
import {eyeHeight} from './stance.js'

// El terreno de cultivo está a cota cero. La mira corta el plano del
// suelo y se comprueba la distancia hasta el centro, igual que al trabajar.
export function aimedCell(p,plot){
 if(p.pitch>=0||p.jump>0||p.vault)return null
 const distance=eyeHeight(p)/-Math.tan(p.pitch)
 const col=Math.floor((p.x-Math.sin(p.yaw)*distance-plot.x)/cellSize)
 const row=Math.floor((p.z-Math.cos(p.yaw)*distance-plot.z)/cellSize)
 if(col<0||col>=plot.cols)return null
 const i=row*plot.cols+col
 if(!validCell(plot,i))return null
 const dx=plot.x+(col+.5)*cellSize-p.x,dz=plot.z+(row+.5)*cellSize-p.z
 return Math.hypot(dx,dz)<=4.5?i:null
}

export const gestureMs=job=>job==='water'?1150:job==='sow'?780:880
