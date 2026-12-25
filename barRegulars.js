import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvas,texture} from './geometry.js'
import {pieceTexture} from './barPieces.js'
import {barTables,boardX} from './shared/barNuevo.js'
import {tileId} from './shared/boardGames.js'

const {PI}=Math

// Las dos partidas de ambiente son locales. No ocupan plazas de la mesa
// de jugadores ni envían posiciones de manos o fichas al servidor.
export function backgroundGames(room,extras){
 // Un atlas permite dibujar la mesa de dominó completa en un solo lote.
 const sheet=canvas(700,1050,c=>{c.fillStyle='#dbcaae';c.fillRect(0,0,700,1050)})
 const ctx=sheet.getContext('2d'),faces=new Map(),fixed=[]
 const map=texture(sheet,false),stock=new T.MeshBasicMaterial({map})
 extras.push(map,stock)
 function picture(game,id){
  const key=game+id
  if(!faces.has(key)){
   const x=(faces.size%7)*100,y=Math.floor(faces.size/7)*150
   ctx.drawImage(pieceTexture(game,id).image,x+2,y+2,96,146)
   faces.set(key,[x+3,y+3])
  }
  return faces.get(key)
 }
 function piece(game,id,thickness){
  const card=game==='brisca'
  const body=new T.BoxGeometry(card?.079:.038,card?.119:.076,thickness||(card?.0014:.013))
  const uv=body.attributes.uv
  for(let i=0;i<16;i++)uv.setXY(i,.98,.01)
  for(const [side,index] of [[id,16],[-1,20]]){
   const [x,y]=picture(game,side)
   for(let i=index;i<index+4;i++)uv.setXY(i,(x+94*uv.getX(i))/700,1-(y+144*(1-uv.getY(i)))/1050)
  }
  return body
 }
 function batch(parts){
  const g=mergeGeometries(parts)
  for(const part of parts)part.dispose()
  extras.push(g)
  return new T.Mesh(g,stock)
 }

 // Mazo y descartes boca abajo junto a las piedras del mus.
 for(const [i,x] of [-.106,-.121,-.164,-.15].entries()){
  const h=i===0?.025:.0016
  fixed.push(piece('brisca',-1,h).rotateX(-PI/2).rotateY(-.1+i*.16)
   .translate(boardX+x,.766+(i===0?h/2:.024+i*.002),barTables[1]+i*.012))
 }
 const hands=[[9,21,4,36],[2,15,37,29],[3,12,17,30],[8,19,32,28]]
 const fans=hands.map(cards=>batch(cards.map((id,i)=>{
  const a=(i-1.5)*.255
  return piece('brisca',id).translate(0,.086,0).rotateZ(a).translate(0,-.078,i*.002)
 })))

 // Doce fichas encadenadas, los dobles atravesados. Las otras dieciséis
 // se reparten entre los cuatro parroquianos, sin repetir ninguna.
 const spare=[]
 for(let i=0;i<=6;i++)for(let j=i;j<=6;j++)spare.push(tileId(i,j))
 function join(a,b,x,z,turn){
  const id=tileId(a,b)
  spare.splice(spare.indexOf(id),1)
  fixed.push(piece('domino',id).rotateX(-PI/2).rotateY(turn+(a>b?PI:0))
   .translate(boardX+x,.7725,barTables[2]+z))
 }
 join(6,6,-.211,-.094,0)
 join(6,3,-.153,-.094,PI/2)
 join(3,2,-.076,-.094,PI/2)
 join(2,2,-.018,-.094,0)
 join(2,4,.040,-.094,PI/2)
 join(4,0,.117,-.094,PI/2)
 join(0,1,.175,-.075,0)
 join(1,1,.175,-.017,PI/2)
 join(1,4,.175,.041,0)
 join(4,5,.117,.060,-PI/2)
 join(5,0,.040,.060,-PI/2)
 join(0,6,-.037,.060,-PI/2)
 const tiles=fans.map((_,i)=>{
  const a=i*PI/2
  for(let j=1;j<=3;j++){
   fixed.push(piece('domino',spare[4*j+i]).rotateY(PI)
    .translate((j-1)*.045-.024,.804,-.37).rotateY(a).translate(boardX,0,barTables[2]))
  }
  const tile=piece('domino',spare[i])
  extras.push(tile)
  return new T.Mesh(tile,stock)
 })
 room.add(batch(fixed))
 return {fans,tiles}
}
