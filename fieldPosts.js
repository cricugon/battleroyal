import {vegaEntry,vegaEnd,frontage} from './shared/vega.js'
import {navaSigns} from './shared/nava.js'

// Las dos llegadas de cada camino. La zona de lectura es más pequeña
// que la de viaje para no quitarle el botón a quien acaba de llegar.
export const vegaPosts=[
 {guide:'vega',x:frontage+.86,z:vegaEntry.z-9,heading:1.26},
 {guide:'vega',x:frontage+.86,z:vegaEnd+13,heading:Math.PI-1.26}
]
export const navaPosts=navaSigns.filter(s=>s.guide)
const posts=[...vegaPosts,...navaPosts]
export function atFieldPost(p){
 if(p.vehicle||p.dead||p.team||p.hunt||p.huntFocus||p.jump||p.vault)return
 for(const post of posts)if((p.x-post.x)**2+(p.z-post.z)**2<=3.5**2)return post.guide
}
