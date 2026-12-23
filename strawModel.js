import * as T from 'three'
import {prng} from './world.js'
import {machineParts} from './machineParts.js'

let parts

// La era y la pala comparten las mismas cuatro alpacas y una sola textura
// generada con una semilla local. El origen está en el suelo de la pila.
function geometry(){
 const {box,join}=machineParts(),random=prng(718)
 const sheet=document.createElement('canvas')
 sheet.width=512;sheet.height=256
 const g=sheet.getContext('2d')
 g.fillStyle='#be8134';g.fillRect(0,0,512,256)
 const palette=['#683a19','#8a5119','#cc8726','#e2ac40','#f4bd4e','#ffdf77','#ffeeaa']
 for(let i=0;i<160;i++){
  g.strokeStyle=palette[(i*3)%palette.length]
  g.lineWidth=.6+random()*2
  g.beginPath()
  for(let j=0;j<120;j++){
   const x=random()*550-38,y=random()*256
   g.moveTo(x,y);g.lineTo(x+4+random()*38,y+random()*26-13)
  }
  g.stroke()
 }
 const texture=new T.CanvasTexture(sheet)
 texture.colorSpace=T.SRGBColorSpace
 for(const s of [-1,1])for(let row=0;row<2;row++){
  const x=s*.352,y=.166+.327*row,z=-.031*row
  box(s===(row?1:-1)?0xffffff:0xffe6c6,x,y,z,.695,.332,.397,.05)
  for(const k of [-1,1]){
   // Dos cinchas, visibles desde ambos lados del cazo.
   box(0x89553a,x+.185*k,y+.168,z,.021,.016,.417)
   box(0x89553a,x+.185*k,y,z+.204,.021,.347,.014)
   box(0x89553a,x+.185*k,y,z-.204,.021,.347,.014)
  }
 }
 return {shape:join(),material:new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:1})}
}

export function strawStack(){
 parts??=geometry()
 const stack=new T.Mesh(parts.shape,parts.material)
 stack.name='Cuatro alpacas'
 stack.castShadow=stack.receiveShadow=true
 return stack
}
