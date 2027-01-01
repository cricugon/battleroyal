import {homePlans} from './shared/homes.js'

// Tanto la malla como la lluvia usan el centro de la puerta, la misma
// altura de planta y las mismas pendientes y vuelos.
export const storey=3.2,threshold=.056
export const roofs=homePlans.map(({width,depth,level,floors,balcony})=>{
 const top=storey*(1+floors.at(-1)),half=width/2
 const posts=level>=9?half-.193:level>=5?3.726:2.144
 const dormers=[]
 if(level>=4)for(const side of level===4?[1]:[-1,1]){
  for(const a of level<9?[.358]:[.228,.843])dormers.push({side,x:side*(half-.264),z:-depth*a})
 }
 return {level,top,posts,dormers,balcony,back:-depth-.478,front:.567,
  eave:top-.041,span:half+.486,rise:half*.46+.222}
})

export function homeRoofY(roof,x,z){
 const {level,top,posts,dormers,balcony,back,front,eave,span,rise}=roof,u=Math.abs(x)
 if(u>span||z<back||z>1.64)return null
 if(z<=front){
  let y=eave+rise*(1-u/span)
  for(const d of dormers){
   const run=(d.x-x)*d.side,offset=Math.abs(d.z-z)
   if(run>=-.24&&run<=3.39&&offset<=1.031)y=Math.max(y,top+1.24+.54*(1-offset/1.031))
  }
  return y
 }
 if(level===10&&u<2.822)return top+1.256*(1-u/2.822)
 if(balcony)return u<=posts&&z<=1.28?storey:null
 if(level>=3&&u<=posts+.348&&z<=1.48)return 2.961+.391*(1.48-z)/1.53
 return null
}
