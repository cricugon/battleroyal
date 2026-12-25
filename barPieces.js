import {canvas,texture} from './geometry.js'
import {rank,suit,halves} from './shared/boardGames.js'

const faces=new Map(),urls=new Map()
const ink='#342637',gold='#ffca41',red='#bc2f32',blue='#215789',green='#237150',ivory='#fff9e6'
const colors=['#a9630a',red,blue,green]
function disc(c,x,y,r,color,line=true){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 if(line)c.stroke()
}
function shape(c,d,color){
 const path=new Path2D(d)
 c.fillStyle=color;c.fill(path);c.stroke(path)
}
function emblem(c,palo,x,y,k){
 c.save();c.translate(x,y);c.scale(k,k)
 c.strokeStyle=ink;c.lineWidth=2;c.lineJoin='round'
 if(palo===0){
  disc(c,0,0,22,gold)
  disc(c,0,0,15,'#ed9236')
  shape(c,'M0 -14 L4 -5 14 0 4 5 0 14 -4 5 -14 0 -4 -5 Z',ivory)
  for(let i=0;i<12;i++){disc(c,18.5,0,1.3,ink,false);c.rotate(Math.PI/6)}
 }else if(palo===1){
  shape(c,'M-16 21 Q-3 15 -4 6 Q-21 -1 -19 -20 H19 Q21 -1 4 6 Q3 15 16 21 Z',red)
  shape(c,'M-21 -21 H21 V-15 H-21 Z M-7 5 H7 V10 H-7 Z M-17 18 H17 V23 H-17 Z',gold)
  disc(c,0,-6,5,gold)
 }else if(palo===2){
  c.rotate(.39)
  shape(c,'M-4 9 L-7 -16 0 -29 7 -16 4 9 Z',blue)
  shape(c,'M0 -24 L3 -16 0 6 Z',ivory)
  shape(c,'M-15 5 L-3 8 H3 L15 5 V13 H4 V23 H-4 V13 H-15 Z',gold)
  disc(c,0,24,4,red)
 }else{
  c.rotate(-.43)
  shape(c,'M-3 21 L-7 7 -12 6 -10 -2 Q-19 -23 -5 -25 L6 -26 Q18 -23 10 -7 L12 -2 6 3 3 21 Z',green)
  shape(c,'M-5 -19 L-1 -8 2 -21 M-4 18 H4 V25 H-4 Z',gold)
 }
 c.restore()
}
const pips=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]]]
pips.push([...pips[4],[0,0]],[...pips[4],[-1,0],[1,0]],[...pips[4],[-1,0],[1,0],[0,0]])
function court(c,n,palo){
 c.save();c.translate(80,113);c.strokeStyle=ink;c.lineWidth=3
 const coat=[red,blue,green,red][palo]
 shape(c,'M-44 66 L-38 -2 Q0 -42 38 -2 L44 66Z',coat)
 shape(c,'M-25 -5 L8 55 18 42 -11 -12Z',gold)
 disc(c,0,-38,30,'#f3ba85')
 shape(c,'M-31 -26 Q-10 -66 21 -54 L28 -24 Q43 -77 0 -76 Q-38 -78 -31 -26',ink)
 disc(c,6,-36,2,ink);disc(c,-12,-36,2,ink)
 shape(c,'M-10 -24 Q-4 -18 3 -23',red)
 if(n===12){
  shape(c,'M-29 -59 L-35 -86 -13 -74 0 -91 13 -74 35 -86 29 -59Z',gold)
  shape(c,'M-28 -27 Q-4 -4 24 -26 Q24 4 -4 18 Q-28 3 -28 -27',ivory)
 }else if(n===11){
  shape(c,'M-42 68 L-12 21 -16 -2 6 9 Q37 5 46 39 L32 48 13 34 8 68Z','#e7c4a0')
  disc(c,11,20,3,ink)
 }else shape(c,'M-39 -58 Q-32 -93 20 -76 L35 -60Z',red)
 emblem(c,palo,-36,18,.77)
 c.restore()
}
function card(c,id){
 c.fillStyle=ivory;c.fillRect(0,0,160,240)
 c.lineJoin='round';c.lineWidth=3;c.strokeStyle=ink;c.strokeRect(7,7,146,226)
 if(id<0){
  c.fillStyle=red;c.fillRect(11,11,138,218)
  c.strokeStyle='#ffde9a';c.lineWidth=1.6
  for(let x=14;x<153;x+=11)for(let y=14;y<229;y+=11)c.strokeRect(x,y,6,6)
  disc(c,80,120,40,ivory);emblem(c,0,80,120,1.5)
  return
 }
 const n=rank(id),palo=suit(id)
 for(let i=0;i<2;i++){
  c.save()
  if(i){c.translate(160,240);c.rotate(Math.PI)}
  c.fillStyle=colors[palo];c.textAlign='center';c.font='bold 34px Georgia,serif';c.fillText(n,32,41)
  emblem(c,palo,128,29,.6)
  c.fillStyle=ivory
  for(let j=0;j<palo;j++)c.fillRect(76+14*(j-(palo-1)/2),3,8,9)
  c.restore()
 }
 if(n>=10)court(c,n,palo)
 else if(n===1)emblem(c,palo,80,120,2.4)
 else if(n<=3)for(let i=0;i<n;i++)emblem(c,palo,80,120+(i-(n-1)/2)*(n===2?76:55),n===2?1.32:.93)
 else for(const [x,y] of pips[n])emblem(c,palo,80+x*(n===7?43:32),120+y*54,n===7?.8:.9)
}
function tile(c,id){
 c.fillStyle=id<0?'#364243':'#fff9e8';c.fillRect(0,0,120,240)
 c.strokeStyle='#b9ae98';c.lineWidth=4;c.strokeRect(2,2,116,236)
 if(id<0)return
 c.fillStyle='#50483d';c.fillRect(9,118,102,4)
 disc(c,60,120,6,'#cc9830',false)
 halves(id).forEach((n,i)=>{
  for(const [x,y] of pips[n])disc(c,60+x*32,60+120*i+y*32,11,'#172634',false)
 })
}

export function pieceTexture(game,id){
 const key=game+id
 if(!faces.has(key)){
  const domino=game==='domino'
  const img=canvas(domino?120:160,240,c=>domino?tile(c,id):card(c,id))
  faces.set(key,texture(img,false))
 }
 return faces.get(key)
}
export function pieceImage(game,id){
 const key=game+id
 if(!urls.has(key))urls.set(key,pieceTexture(game,id).image.toDataURL())
 return urls.get(key)
}
