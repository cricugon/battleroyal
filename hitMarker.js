const zones={head:'Cabeza',torso:'Torso',legs:'Pierna',feet:'Pie',car:'Carrocería'}

// Keep one marker for the whole burst. Only the shooter sees the label.
export function markHit(marker,zone){
 marker.classList.toggle('headshot',zone==='head')
 marker.dataset.zone=zones[zone]??''
 return zone==='head'?.5:.36
}
