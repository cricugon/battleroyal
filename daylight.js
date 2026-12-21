import * as T from 'three'
import {canvas,materials} from './geometry.js'
import {prng} from './world.js'

// A small, prefiltered panorama for reflective surfaces. It is only an
// illumination probe; the visible sky and cloud motion live in atmosphere.js.
export function daylight(renderer,scene,weapon){
 const R=prng(284)
 const sky=canvas(768,384,(g,w,h)=>{
  const gradient=g.createLinearGradient(0,0,0,h)
  for(const [p,c] of [[0,'#548bc5'],[.34,'#87b6ed'],[.5,'#fffae7'],[.56,'#ac9882'],[1,'#655f53']])gradient.addColorStop(p,c)
  g.fillStyle=gradient;g.fillRect(0,0,w,h)
  let x=0
  while(x<w){
   const span=22+Math.floor(R()*63),height=12+R()*37,z=h*.53-height
   g.fillStyle=['#a99880','#e5d6be','#f5eee4','#95897f'][Math.floor(R()*4)]
   g.fillRect(x,z,span,height)
   g.fillStyle='#885a46'
   g.beginPath();g.moveTo(x,z);g.lineTo(x+span*.54,z-9);g.lineTo(x+span,z);g.fill()
   g.fillStyle='#433931'
   for(let j=6;j<span-6;j+=15)g.fillRect(x+j,z+4,6,9)
   if(R()<.51)for(let k=0;k<8;k++){
    g.fillStyle=k%2?'#3e5135':'#68784c'
    g.beginPath();g.arc(x+R()*18,188-R()*13,7+R()*13,0,6.284);g.fill()
   }
   x+=span
  }
 })
 const texture=new T.CanvasTexture(sky)
 texture.colorSpace=T.SRGBColorSpace
 texture.mapping=T.EquirectangularReflectionMapping
 const filter=new T.PMREMGenerator(renderer)
 const probe=filter.fromEquirectangular(texture)
 filter.dispose();texture.dispose()
 scene.environment=weapon.scene.environment=probe.texture
 weapon.scene.environmentIntensity=.58
 return (w,direct)=>{
  scene.environmentIntensity=.27+.15*direct-.09*w.rain
  weapon.scene.environmentIntensity=.4+.2*direct
 }
}

// Add relief to the generated materials without replacing the art used for
// the village's distinctive chequered pavements, shutters and red brick.
export function townFinishes(){
 for(const [key,roughness,metalness,bump] of [
  ['curb',.86,0,.0029],['pattern',.76,0,.002],['lightBrick',.92,0,.006],
  ['sheetMetal',.46,.39,.0028],['shutter',.58,.18,.0025],['glass',.115,.42,0],
  ['sewer',.61,.67,.006]
 ]){
  const map=materials[key].map
  const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,vertexColors:true,roughness,metalness})
  if(bump){m.bumpMap=map;m.bumpScale=bump}
  materials[key].dispose()
  materials[key]=m
 }
}
