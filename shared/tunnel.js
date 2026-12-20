import {walkingY} from '../walking.js'
import {ground,clamp,mix} from '../world.js';
const x0=-68.59,z0=-985.895,co=.83265,si=.5538;
const uv=(x,z)=>[(x-x0)*co+(z-z0)*si,(z-z0)*co-(x-x0)*si]
const pt=(u,y,v)=>[x0+co*u-si*v,y,z0+si*u+co*v]
function surface(u,v){
 let [x,,z]=pt(u,0,v);return ground(x,z)
}
function road(u,v){
 let y=20.879+.063*u+.011*v
 if(u< -8)y=mix(y,surface(u,v),clamp((-8-u)/8))
 if(u>6)y=mix(y,surface(u,v),clamp((u-6)/13))
 return y
}
export function approach(x,z){
 let [u,v]=uv(x,z);return Math.abs(v)<2.57&&(u>5.7&&u<19||u< -5.7&&u> -16)
}
export function underfoot(p,x,z){
 if(Math.abs(x-x0)>22||Math.abs(z-z0)>22)return walkingY(x,z)
 let [u,v]=uv(x,z)
 if(Math.abs(v)<2.77&&(p.tunnel||Math.abs(u)>5.7)&&u>-16&&u<19)return road(u,v)
 return ground(x,z)
}
export function passable(p,x,z){
 if(Math.abs(x-x0)>22||Math.abs(z-z0)>22)return true;
 let [u,v]=uv(x,z);
 if(p.tunnel&&u>-15.36&&u<18.49)return Math.abs(v)<2.33;
 if(Math.abs(v)>2.7||u<=-15.35||u>=18.48)return true
 return Math.abs(u)<=5.47
}

export {x0,z0,co,si,uv,pt,surface,road}
