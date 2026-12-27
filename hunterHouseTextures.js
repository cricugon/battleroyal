import {canvas,texture} from './geometry.js'
import {prng} from './world.js'

// Cada vuelta de UV mide 2,40 m, también en la esquina curva.
const size=512,mask=size-1

// Sumar vetas a varias escalas, interpolando también entre los bordes opuestos.
function grain(random){
 const field=new Float32Array(size*size)
 for(let power=5;power>=2;power--){
  const scale=1<<power,n=size/scale
  const grid=new Float32Array(n*n)
  for(let i=0;i<grid.length;i++)grid[i]=random()-.5
  for(let y=0;y<size;y++){
   const row=(y>>power)*n,next=(row+n)%grid.length,v=(y%scale)/scale
   for(let x=0;x<size;x++){
    const a=x>>power,b=(a+1)&(n-1),u=(x%scale)/scale
    field[y*size+x]+=(grid[row+a]*(1-u)+grid[row+b]*u)*(1-v)+(grid[next+a]*(1-u)+grid[next+b]*u)*v
   }
  }
 }
 return field
}

function brick(paint,random){
 const tones=Float32Array.from({length:320},()=>random()*26-13)
 return paint((data,i,x,y,grain,rough,fleck)=>{
  // Aparejo a soga. La llaga queda hundida entre dos cantos de barro.
  const v=y+.55*grain,row=Math.floor(v/16)
  const u=(x+.55*rough)*10/size+10+(row&1)*.5,col=Math.floor(u)
  const dx=(u-col)*size/10,dy=v-row*16
  const top=Math.min(dx,dy),bottom=Math.min(size/10-dx,16-dy)
  const edge=Math.min(top,bottom)
  const tone=grain*11+rough*10+tones[(row&31)*10+col%10]+fleck
  if(edge<1){
   const light=tone*.5+(top<bottom?-24:8)
   data[i]=204+light
   data[i+1]=178+light
   data[i+2]=146+light
  }else{
   const groove=Math.abs(dy-5+grain)<.6||Math.abs(dy-10-rough)<.5
   const light=tone+(edge<2?(top<bottom?40:-49):0)-(groove?16:0)
   data[i]=186+light
   data[i+1]=94+light
   data[i+2]=55+light*.83
  }
 })
}

function stone(paint,random,field){
 // Centros irregulares de las piedras. Una misma pieza puede cruzar la costura.
 const cols=8,rows=10
 const blocks=Array.from({length:cols*rows},()=>({
  x:.02+random()*.96,y:.02+random()*.96,shade:random()*55-28,warmth:random()*23-10
 }))
 return paint((data,i,x,y,grain,rough,fleck)=>{
  const u=x*cols/size+.132*grain,v=y*rows/size+.138*rough
  let first=9,second=9,closest,face=0,other=0
  const col=Math.floor(u),row=Math.floor(v)
  for(let j=row-1;j<=row+1;j++)for(let k=col-1;k<=col+1;k++){
   const block=blocks[(j+rows)%rows*cols+(k+cols)%cols]
   const dx=k+block.x-u,dy=j+block.y-v,d=dx*dx+dy*dy
   if(d<first){
    second=first
    other=face
    first=d
    closest=block
    face=dy+dx*.53
   }else if(d<second){
    second=d
    other=dy+dx*.53
   }
  }
  // Luz rasante sobre los cantos partidos de la caliza y sombra en las juntas.
  const edge=(second-first)/Math.sqrt(second)-Math.max(0,first-.12)*.38+.086*grain
  const relief=(face-other)*Math.max(0,1-edge*3.2)
  const shade=edge<.066?-69+fleck:closest.shade+face*35-43*first+relief*132
  const warm=closest.warmth,above=field[((y-3)&mask)*size+((x+1)&mask)]
  const chisel=Math.abs(grain+.35*face)-Math.abs(above+.35*face)
  const light=shade+grain*45+rough*39+chisel*74+fleck*1.6
  data[i]=202+light+warm*.3
  data[i+1]=188+light
  data[i+2]=166+light-warm
 })
}

function tiles(paint,random){
 const tones=Float32Array.from({length:128},()=>random()*34-17)
 return paint((data,i,x,y,grain,rough,fleck)=>{
  // Teja árabe. La cobija solapa la canal y se ensancha hacia el alero.
  const dx=x%64-32+.75*grain,dy=(y+.8*rough)/64
  const width=13+3*(dy+.0625-Math.floor(dy+.0625))
  const cover=Math.abs(dx)<width
  const height=cover?dy+.0625:dy
  const row=Math.floor(height),col=Math.floor(x/64)*2+(cover?1:dx>0?2:0)
  const v=height-row
  const curve=cover?dx/width:(dx-Math.sign(dx)*32)/(32-width)
  const shape=cover?26-63*curve*curve-18*curve:-12-36*curve*curve+16*curve
  const lip=v<.08?-55+520*v:v>.963?30:0
  const light=shape+lip+tones[(row&7)*16+col%16]+grain*10+rough*7+fleck*.7
  data[i]=193+light
  data[i+1]=99+light*.94
  data[i+2]=60+light*.86
 })
}

let maps
export function hunterHouseTextures(){
 if(maps)return maps
 const random=prng(45293),field=grain(random)
 const paint=pixel=>texture(canvas(size,size,g=>{
  const img=g.createImageData(size,size),data=img.data
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const n=y*size+x,i=n*4
   pixel(data,i,x+.5,y+.5,field[n],field[((x+63)&mask)*size+((y+83)&mask)],(random()-.5)*25)
   data[i+3]=255
  }
  g.putImageData(img,0,0)
 }))
 maps={brick:brick(paint,random),stone:stone(paint,random,field),tiles:tiles(paint,random)}
 return maps
}
