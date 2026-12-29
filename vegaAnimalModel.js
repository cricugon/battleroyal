import * as T from 'three'

const {sin,cos,PI}=Math
const TAU=2*PI
const shapes=new Map(),finishes=new Map()
const down=new T.Vector3(0,-1,0),forward=new T.Vector3(0,0,1),delta=new T.Vector3()

export function legBone(node,x,y,z,X,Y,Z,length){
 node.position.set(x,y,z)
 delta.set(X-x,Y-y,Z-z)
 node.scale.y=delta.length()/length
 node.quaternion.setFromUnitVectors(down,delta.normalize())
}

export function neckBone(node,length,base,tip){
 node.position.copy(base)
 delta.subVectors(tip,base)
 node.scale.z=delta.length()/length
 node.quaternion.setFromUnitVectors(forward,delta.normalize())
}

// Secciones elípticas encadenadas sobre un eje curvo. Una geometría
// indexada por articulación, compartida entre vivos, capturas y carga.
function sculpture(){
 const positions=[],indices=[],colors=[],uv=[]
 const color=new T.Color(),ref=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3()
 const p=new T.Vector3(),axis=new T.Vector3()
 function loft(rows,paint,n=10,pelt=0){
  const first=positions.length/3,centers=rows.map(r=>new T.Vector3(...r.slice(0,3)))
  const last=rows.length-1
  axis.subVectors(centers[last],centers[0]).normalize()
  if(Math.abs(axis.x)>.77)ref.set(0,0,1)
  else ref.set(1,0,0)
  let length=0
  for(let i=0;i<rows.length;i++){
   const start=positions.length/3,[,,,a,b=a,tint=paint]=rows[i]
   axis.subVectors(centers[Math.min(i+1,last)],centers[Math.max(i-1,0)]).normalize()
   w.crossVectors(axis,ref).normalize()
   v.crossVectors(w,axis).normalize()
   if(i)length+=centers[i].distanceTo(centers[i-1])
   for(let j=0;j<n;j++){
    const t=j*TAU/n,u=cos(t),s=sin(t)
    p.copy(centers[i]).addScaledVector(v,a*u).addScaledVector(w,b*s)
    positions.push(p.x,p.y,p.z)
    // Para el moteado del lince se despliega medio perímetro por costado.
    // Así la piel no tiene una costura visible en el lomo ni en el vientre.
    if(pelt)uv.push(pelt*(.5+Math.asin(s)/PI),length*2.4)
    else uv.push(a*u*5,length*3.1)
    color.setHex(typeof tint==='function'?tint(s,i,u):tint)
    colors.push(color.r,color.g,color.b)
    if(i){
     const x=start+j,y=start+(j+1)%n
     indices.push(x-n,y-n,x,y-n,y,x)
    }
   }
  }
  const end=positions.length/3-n
  for(let j=1;j<n-1;j++)indices.push(first,first+j+1,first+j,end,end+j,end+j+1)
 }
 function oval(c,x,y,z,a,b,d,n=10){
  const rows=[]
  for(let i=0;i<=6;i++){
   const t=(i/6-.5)*3.02
   rows.push([x,y,z+d*sin(t),a*cos(t),b*cos(t)])
  }
  loft(rows,c,n)
 }
 function tube(c,r,...pts){loft(pts.map(([x,y,z])=>[x,y,z,r]),c,7)}
 function join(){
  const g=new T.BufferGeometry()
  for(const [name,array,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]]){
   g.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
 }
 return {loft,oval,tube,join}
}

// Trama de pelo fino en la dirección del lomo, sin recursos de red.
let hair
function material(tint){
 if(!hair){
  let seed=127
  const pixels=new Uint8Array(128*128*4)
  for(let x=0;x<128;x++)for(let y=0;y<128;y++){
   if(y%8===0)seed=(1664525*seed+1013904223)>>>0
   const c=255-(seed%43)*(1-.29*cos(y*PI/4))
   pixels.set([c,c,c,255],4*(x+y*128))
  }
  hair=new T.DataTexture(pixels,128,128)
  hair.wrapS=hair.wrapT=T.RepeatWrapping
  hair.generateMipmaps=true
  hair.minFilter=T.LinearMipmapLinearFilter
  hair.magFilter=T.LinearFilter
  hair.needsUpdate=true
 }
 if(!finishes.has(tint))finishes.set(tint,new T.MeshStandardMaterial({color:tint,map:hair,vertexColors:true,roughness:.88}))
 return finishes.get(tint)
}
const eye=0x1b1411,hoof=0x282422,ivory=0xffecd0
const stag={back:0x643a25,side:0xac6c3e,light:0xd59961,chest:0x75432c,belly:0xe9c493,hair:0x553320}
const boar={back:0x332a26,side:0x59483d,light:0x856f59,chest:0x473b35,belly:0x665549,hair:0x281e1b}
const fur=(c,s)=>s>.78?c.back:s<-.65?c.belly:s<-.35?c.light:c.side

function trunk({loft,oval},deer,c){
 // Z, línea del vientre, cruz y anchura. El jabalí carga más peso delante.
 const rings=deer?
  [[-.66,-.014,.096,.028],[-.61,-.133,.235,.141],[-.50,-.206,.293,.200],
   [-.36,-.219,.292,.205],[-.22,-.215,.263,.188],[-.01,-.258,.271,.217],
   [.17,-.300,.305,.236],[.32,-.318,.34,.224],[.44,-.308,.308,.21],
   [.561,-.240,.217,.164],[.635,-.134,.115,.116],[.668,-.059,.024,.044]]:
  [[-.665,-.02,.054,.047],[-.61,-.125,.159,.133],[-.51,-.180,.208,.182],
   [-.37,-.216,.256,.218],[-.20,-.231,.282,.242],[0,-.249,.322,.265],
   [.185,-.252,.38,.28],[.31,-.245,.399,.264],[.43,-.23,.359,.245],
   [.51,-.21,.295,.206],[.60,-.166,.218,.173],[.675,-.12,.132,.125]]
 loft(rings.map(([z,low,top,r])=>[0,(low+top)/2,z,r,(top-low)/2]),
  (s,i)=>deer&&i>8?(s<-.48?c.light:c.chest):fur(c,s),20)
 if(deer){
  oval(c.belly,0,.022,-.572,.161,.163,.097)
  oval(ivory,0,.013,-.603,.122,.125,.082)
 }else{
  // Cerdas rígidas de la crin que siguen la curva del espinazo.
  for(let i=0;i<74;i++){
   const x=.089*sin(4.1*i),z=.445-.0126*i
   const y=.274+.121*cos((z-.24)*2.65)-.036*Math.abs(sin(4.1*i))
   loft([[x,y-.092,z+.038,.024],[x,y+.01,z,.018],[x,y+.036+.02*sin(i*7),z-.077,.002]],i%4?c.hair:c.chest,5)
  }
 }
}
function antlers({loft,oval},count){
 if(!count)return
 const horn=0x896340
 for(const s of [-1,1]){
  const h=.63+.064*count,girth=count>6?1.26:1
  const branch=pts=>loft(pts.map(([x,y,z,r,t=horn])=>[s*(.071+x*h),.122+y*h,z*h,r*girth,r*girth,t]),horn,8)
  oval(0x563e26,s*.078,.146,-.022,.052,.044,.052)
  branch([[0,0,-.019,.032,0x563e26],[.023,.085,-.04,.037,0x6a4629],[.094,.18,-.082,.031],
   [.196,.299,-.193,.026],[.241,.387,-.304,.02],[.257,.50,-.38,.014,0xb89c71],[.266,.62,-.42,.002,ivory]])
  const tines=[
   [[.036,.106,-.05,.022],[.044,.146,.039,.018],[.053,.221,.109,.012,0xbb935e],[.052,.29,.128,.002,ivory]],
   [[.138,.231,-.139,.021],[.205,.287,-.061,.014],[.226,.391,-.026,.009,0xc3a475],[.24,.462,0,.002,ivory]],
   [[.212,.34,-.24,.020],[.275,.423,-.207,.014],[.29,.544,-.194,.01,0xd1ae7b],[.288,.631,-.165,.002,ivory]],
   [[.244,.416,-.327,.016],[.356,.50,-.36,.010,0xc09c6e],[.4,.581,-.36,.002,ivory]],
   [[.252,.463,-.36,.014],[.179,.534,-.327,.009,0xc39d70],[.112,.634,-.322,.002,ivory]],
   // El ciervo de cebo tiene doble luchadera, dos candiles a media
   // altura y tres horquillas en la corona, abiertas en distintos planos.
   [[.081,.162,-.074,.020],[.098,.214,-.036,.016],[.115,.301,.02,.011,0xc49b70],[.122,.38,.059,.002,ivory]],
   [[.18,.28,-.183,.018],[.258,.322,-.145,.014],[.333,.38,-.111,.01,0xd1ae7b],[.368,.459,-.074,.002,ivory]],
   [[.212,.34,-.24,.018],[.15,.408,-.223,.014],[.088,.462,-.19,.01,0xc5a175],[.056,.54,-.135,.002,ivory]],
   [[.33,.48,-.353,.012],[.391,.509,-.412,.01],[.435,.591,-.454,.008,0xd1ae7b],[.451,.673,-.463,.002,ivory]],
   [[.25,.447,-.35,.016],[.237,.495,-.444,.012],[.21,.573,-.511,.009,0xd1ae7b],[.194,.686,-.55,.002,ivory]],
   [[.286,.516,-.197,.011],[.332,.574,-.219,.01],[.352,.646,-.204,.007,0xd1ae7b],[.349,.716,-.18,.002,ivory]]]
  for(let n=0;n<count-1&&n<tines.length;n++)branch(tines[n])
 }
}
function deerHead(kit,count){
 const {loft,oval,tube}=kit
 loft([[0,.023,-.186,.042,.062],[0,.016,-.11,.12,.128],[0,.006,-.03,.134,.15],
  [0,-.012,.045,.123,.134],[0,-.038,.106,.082,.10],[0,-.083,.185,.067,.067],
  [0,-.11,.23,.069,.056],[0,-.112,.247,.037,.039]],s=>s<-.51?0xeed6aa:s>.42?0x84512e:0xbd7944,16)
 oval(0xeed4b0,0,-.148,.188,.064,.04,.078)
 oval(hoof,0,-.101,.243,.069,.042,.038)
 for(const s of [-1,1]){
  oval(0x130e0b,s*.038,-.099,.266,.017,.013,.012,8)
  tube(0x553723,.005,[s*.066,-.135,.196],[s*.055,-.146,.234],[0,-.148,.263])
  oval(0xf0cea2,s*.114,.01,.054,.019,.045,.052)
  oval(0x533625,s*.122,.016,.06,.021,.034,.041)
  oval(eye,s*.13,.014,.066,.019,.025,.031)
  oval(0xeac181,s*.144,.010,.070,.005,.012,.017,8)
  oval(eye,s*.148,.012,.073,.004,.005,.016,8)
  oval(0xffffff,s*.146,.025,.079,.005,.005,.005,7)
 }
 antlers(kit,count)
}
function boarHead({loft,oval,tube},count,c){
 loft([[0,.04,-.20,.12,.16],[0,.021,-.11,.201,.216],[0,.012,-.02,.196,.196],
  [0,-.004,.088,.156,.144],[0,-.046,.165,.111,.092],[0,-.06,.233,.094,.084],
  [0,-.05,.309,.085,.075]],s=>s>.7?c.hair:s<-.55?c.belly:c.side,16)
 oval(0x302728,0,-.051,.312,.093,.076,.045)
 oval(0x75524b,0,-.046,.348,.079,.059,.014)
 oval(c.chest,0,-.12,.165,.114,.066,.141)
 for(const s of [-1,1]){
  oval(eye,s*.036,-.038,.36,.018,.024,.007,8)
  tube(eye,.007,[s*.117,-.092,.147],[s*.10,-.1,.207],[s*.072,-.106,.266])
  oval(0x271c15,s*.166,.048,.067,.033,.027,.037)
  oval(0xa3672d,s*.188,.049,.079,.014,.019,.02)
  oval(eye,s*.195,.05,.083,.01,.015,.014)
  oval(0xffffff,s*.202,.056,.091,.004,.004,.004,7)
  if(count>4){
   // Las navajas grandes se abren al salir de la mandíbula y vuelven
   // hacia la mejilla. Las amoladeras superiores rozan la cara interna.
   loft([[s*.088,-.099,.157,.037,.037,0xb18a5a],[s*.141,-.095,.187,.035,.035,0xe3c394],
    [s*.206,-.071,.201,.031],[s*.265,-.023,.197,.028],[s*.294,.053,.166,.022],
    [s*.292,.119,.133,.016],[s*.265,.175,.1,.009],[s*.227,.211,.075,.002]],ivory,12)
   loft([[s*.084,-.026,.218,.026],[s*.132,-.04,.222,.024],[s*.171,-.061,.217,.015],
    [s*.189,-.091,.192,.002]],0xe4c89e)
  }else{
   const k=.58+.16*count
   loft([[s*.074,-.134,.185,.024],[s*.123,-.119,.201,.024],[s*(.112+.049*k),-.104+.046*k,.191,.018],
    [s*(.112+.057*k),-.107+.09*k,.172,.012],[s*(.106+.052*k),-.105+.14*k,.131,.002]],ivory)
   loft([[s*.081,-.051,.225,.017],[s*.116,-.073,.218,.014],[s*.133,-.106,.205,.003]],0xd7b792)
  }
  for(let i=0;i<6;i++){
   const y=.066-.037*i
   loft([[s*.145,y,0,.031],[s*.182,y-.01,-.066,.024],[s*(.219+.014*cos(i)),y-.066,-.129,.003]],
    i%2?c.back:c.chest,6)
  }
 }
}

function ear({loft},deer,c){
 const l=deer?1:.73
 loft([[0,0,0,.021,.023],[0,.044,0,.041,.03],[0,.104*l,0,.059,.026],[0,.179*l,-.018,.043,.018],
  [0,.247*l,-.02,.005,.006]],s=>s<-.52?(deer?0xf9cb9d:0x996c58):c.chest)
}

// Los codos de las patas delanteras y los corvejones traseros se pliegan
// en sentidos opuestos. La pezuña partida pivota sobre el menudillo.
function thigh({loft},front,deer,c){
 const a=front?-.043:.05
 const w=deer?1:1.13
 loft([[0,.128,0,.055,.064],[0,0,0,.108*w,.153*w],[0,-.13,a*.34,.105*w,.12*w],
  [0,-.266,a,.064*w,.085*w],[0,-.34,a*.4,.043,.059],[0,-.38,0,.045,.049]],
   (s,i)=>i>3?c.light:s>.72?c.chest:c.side,12)
}
function shin({loft,oval},deer,c){
 const w=deer?1:1.25
 loft([[0,.039,0,.022],[0,0,0,.046*w],[0,-.068,0,.04*w],[0,-.19,0,.028*w],[0,-.32,0,.026*w],[0,-.384,0,.036*w]],s=>s<-.48?c.belly:c.light)
 oval(c.chest,0,-.366,-.024,.027,.034,.03,8)
}
function foot({oval,loft},c){
 loft([[0,.027,0,.026],[0,0,0,.035],[0,-.059,.032,.036]],c.chest)
 for(const s of [-1,1]){
  oval(hoof,.022*s,-.067,.044,.021,.04,.060,8)
  oval(0x1c1513,.019*s,-.09,.068,.018,.018,.045,7)
 }
}

export function animalSculptor(animal,label){
 const tint=material([0xffffff,0xe8c5a2,0xfcebdc,0xd8d2cf][animal.id%4]??0xffffff)
 return function piece(name,make,map){
  const key=label+' · '+name
  if(!shapes.has(key)){
   const kit=sculpture()
   make(kit)
   shapes.set(key,kit.join())
  }
  let finish=tint
  if(map){
   const skin=tint.uuid+map.uuid
   if(!finishes.has(skin))finishes.set(skin,Object.assign(tint.clone(),{map}))
   finish=finishes.get(skin)
  }
  const node=new T.Mesh(shapes.get(key),finish)
  node.castShadow=node.receiveShadow=true
  node.name=key
  return node
 }
}

export function wildlifeParts(animal){
 const deer=animal.species==='deer',c=deer?stag:boar
 const piece=animalSculptor(animal,deer?'Ciervo':'Jabalí')
 const body=piece('Tronco',kit=>trunk(kit,deer,c))
 const head=piece('Cabeza '+animal.points,kit=>(deer?deerHead:boarHead)(kit,animal.points,c))
 const neck=piece('Cuello',({loft})=>{
  const r=deer?.175:.20
  loft([[0,0,-.10,.086],[0,0,.04,r,r*1.3],[0,0,.26,r*.91,r*1.04],[0,0,.48,r*.69,r*.84],[0,0,.63,r*.66,r*.71]],
    s=>s<-.6?deer?0xcd9867:c.belly:s>.59?c.back:c.chest,14)
 })
 const tail=piece('Cola',({loft})=>{
  loft([[0,0,0,.044],[0,-.078,-.048,deer?.056:.021],[0,-.163,-.053,deer?.04:.014],
   [0,-.209,-.063,.029],[0,-.262,-.077,.003]],(s,i)=>i>2?c.hair:deer&&s>.22?ivory:c.back,8)
 })
 const ears=[],legs=[]
 for(const s of [-1,1]){
  const e=piece('Oreja',kit=>ear(kit,deer,c))
  head.add(e)
  e.position.set(s*(deer?.098:.127),deer?.077:.132,-.068)
  ears.push(e)
  for(const end of [-1,1]){
   const upper=piece(end<0?'Muslo':'Paletilla',kit=>thigh(kit,end>0,deer,c))
   const lower=piece('Caña',kit=>shin(kit,deer,c))
   const hoof=piece('Pezuña',kit=>foot(kit,c))
   body.add(upper,lower,hoof)
   legs.push({s,end,upper,lower,hoof})
  }
 }
 body.add(head,neck,tail)
 tail.position.set(0,deer?.126:.075,-.59)
 return {body,head,neck,tail,ears,legs,deer}
}
