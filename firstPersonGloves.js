import * as T from 'three'
import {finish} from './finish.js'
import {detailed} from './quality.js'

const cloth=finish('cloth')
const up=new T.Vector3(0,1,0), forward=new T.Vector3(0,0,1)
const weave=0x323438, hide=0x49443e, suede=0x574e44, grip=0x1e2022
const tau=Math.PI*2

// One indexed mesh per moving part, including the cuff and sleeve. All
// measurements are in the same local millimetres as the weapon parts.
function glove(bindSleeve){
  const pos=[],rgb=[],indices=[],bands=[]
  function vertex(p,color,light){
    pos.push(p.x,p.y,p.z)
    rgb.push(color.r*light,color.g*light,color.b*light)
  }
  function quad(a,b,c,d){
    indices.push(a,b,c,c,b,d)
  }

  // Sections run from fingertip to wrist (or along the arm). The first
  // radius is in the direction of the reference axis projected onto the
  // cross section. This keeps the seams on the outside as a finger curls.
  function loft(color,sections,axis=up,n=detailed?20:14,fold){
    const base=pos.length/3, tint=new T.Color(color)
    const centers=sections.map(row=>new T.Vector3().fromArray(row))
    const rings=sections.map(([,,,a,b],i)=>{
      const center=centers[i],last=centers.length-1
      const tangent=centers[Math.min(last,i+1)].clone().sub(centers[Math.max(0,i-1)]).normalize()
      const v=tangent.clone().cross(axis).normalize(),u=v.clone().cross(tangent)
      return angle=>center.clone().addScaledVector(u,a*Math.cos(angle)).addScaledVector(v,b*Math.sin(angle))
    })
    for(let i=0;i<sections.length;i++){
      const row=base+i*n
      for(let j=0;j<n;j++){
        const angle=tau*j/n,point=rings[i](angle)
        const light=fold?fold(i,angle,point,centers[i]):1
        vertex(point,tint,light*(sections[i][5]??1))
        if(i){
          const a=row+j,b=row+(j+1)%n
          quad(a-n,b-n,a,b)
        }
      }
    }
    const last=base+n*(sections.length-1)
    for(let j=1;j<n-1;j++){
      indices.push(base,base+j+1,base+j,last,last+j,last+j+1)
    }

    // Raised leather and rubber panels follow the actual curved surface.
    // The bevel shades the hem and the stitch line follows the cut edge.
    function panel(hex,start,end,angle,span,rise,stitch=false,ribs=0){
      const col=new T.Color(hex)
      const height=ribs?ribs*(detailed?6:4):Math.ceil(end-start)+2
      const width=Math.max(4,Math.ceil(span*n/tau)+1)
      function sample(t,s){
        const k=Math.min(Math.floor(t),rings.length-2)
        const edge=Math.min(1,(t-start)*2,(end-t)*2)
        const arc=angle+s*span*.5*(.74+.26*edge)
        const p=rings[k](arc).lerp(rings[k+1](arc),t-k)
        const center=centers[k].clone().lerp(centers[k+1],t-k)
        const normal=p.clone().sub(center).normalize()
        const round=Math.min(1,(1-Math.abs(s))*width*.5,edge)
        // The flex channels are part of the pad so its silhouette stays
        // continuous when the player looks along the thumb.
        const ridge=ribs?Math.sin(ribs*Math.PI*(t-start)/(end-start))**2:0
        const height=(rise+ridge*1.35)*(.74+.26*(1-s*s))
        p.addScaledVector(normal,height*(.67+.33*round))
        return {p,normal,shade:(.45+.55*round)*(ribs ? .62+.38*ridge : 1)}
      }
      // Turn the cut edge back into the cloth instead of leaving a gap
      // under the patch, even on the inside of a tight bend.
      const border=[]
      for(let i=0;i<=height;i++){
        let t=start+(end-start)*i/height
        if(!ribs&&i>0&&i<height)t=start+.5+(end-start-1)*(i-1)/(height-2)
        for(let j=0;j<=width;j++){
          const {p,shade,normal}=sample(t,2*j/width-1)
          const b=pos.length/3
          vertex(p,col,shade)
          if(i&&j)quad(b-width-2,b-width-1,b-1,b)
          if(!i||!j||i===height||j===width){
            const edge=!i?j:j===width?width+i:i===height?2*width+height-j:2*(width+height)-i
            border[edge]={b,p:p.addScaledVector(normal,-rise-1)}
          }
        }
      }
      const first=pos.length/3
      for(const [j,{p,b}] of border.entries()){
        vertex(p,col,.17)
        const next=(j+1)%border.length
        quad(b,first+j,border[next].b,first+next)
      }
      if(!stitch)return
      const thread=new T.Color(0x95836c)
      for(let t=start+.6;t<end-.65;t+=.55){
        const a=pos.length/3
        for(const h of [t,Math.min(end-.5,t+.315)])for(const s of [.5,.55]){
          const {p,normal}=sample(h,s)
          vertex(p.addScaledVector(normal,.25),thread,.85)
        }
        quad(a,a+1,a+2,a+3)
      }
    }
    return panel
  }

  function finger(points,axis=up){
    // Flatten the tip where it presses on the grip. Small variations in
    // radius and occlusion define the two flexion creases.
    const sections=points.map(([x,y,z,r,shade])=>[x,y,z,r,r*1.04,shade])
    return loft(weave,sections,axis,detailed?12:8)
  }
  function thumb(sections){
    const panel=loft(weave,sections,up,detailed?24:16,(i,a)=>.7+.3*Math.cos(a-.72))
    panel(hide,.4,4.6,.59,3.15,1.25,true)
    panel(suede,7.1,14.55,.85,2.42,1.85,true)
    panel(0x353639,8.1,12.2,.26,1.12,3,false,3)
  }
  function sleeve(start,end){
    const a=new T.Vector3(...start),dir=new T.Vector3(...end).sub(a)
    const length=dir.length()
    dir.normalize()
    const rows=profile=>profile.map(([d,r,f])=>[...a.clone().addScaledVector(dir,d).toArray(),r*.9,r,f])
    const strap=loft(grip,rows([[-22,25],[-6,30],[3,33],[6,35],[9,35],[22,36],[28,36],[32,35],[44,35]]))
    strap(hide,2.5,6.8,.4,2.7,1.8,true)
    strap(weave,3,6,.31,1.42,3.4)
    const base=0x32465a
    const profile=[[30,32,.39],[33,38,.63],[36,42],[44,43],[55,43,.84],
      [57,42,.64],[60,45],[66,46],[68,45],[71,44,.7],[75,44,.8],
      [87,48],[99,50],[106,46,.57],[112,48,.89],[124,52],[141,52],
      [152,49,.74],[161,53],[193,56],[215,54],[length,62]]
    const startColor=rgb.length,n=detailed?24:16
    loft(base,rows(profile),up,n,(i,angle,point,center)=>{
      const strength=Math.min(1,Math.max(0,(i-3)/6))
      const ripple=Math.cos(angle*3+i*.62)+.48*Math.sin(angle*5-i*.84)
      point.sub(center).multiplyScalar(1+strength*.078*ripple).add(center)
      point.addScaledVector(dir,Math.sin(angle*2+i*.36)*strength*8)
      return 1+.19*strength*ripple
    })
    // Contiguous colour ranges match the five outfit swatches.
    let from=startColor
    for(const count of [2,6,9,11,profile.length]){
      const to=startColor+count*n*3
      bands.push([from,to,base])
      from=to
    }
  }
  function mesh(name){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    if(bands.length)bindSleeve?.(geometry.attributes.color,bands)
    const result=new T.Mesh(geometry,cloth)
    result.name=name
    return result
  }
  return {loft,finger,thumb,sleeve,mesh}
}

// Melee rotates the forearm independently of the clenched hand. The wrist
// is the origin and the handle runs vertically through the four fingers.
export function guardSleeve(bindSleeve){
  const g=glove(bindSleeve)
  g.sleeve([0,0,0],[0,0,450])
  return g.mesh('guard-sleeve')
}

// Mano izquierda alrededor de un vaso. El pulgar queda del lado de la
// cámara, frente a los otros cuatro dedos que rodean el cristal.
export function glassGlove(){
  const g=glove()
  const back=g.loft(weave,[
    [-48,1,-17,32,8],[-51,1,-10,41,12],[-53,1,1,44,14],[-53,1,13,44,16],
    [-53,0,26,41,19],[-51,0,38,39,23],[-48,0,48,36,26],[-44,0,59,32,29],[-42,0,71,29,25]
  ])
  back(hide,.7,6.6,1.56,2.38,1.5,true)
  back(grip,1,4.9,1.53,1.92,2.3)
  for(let i=0;i<4;i++){
    const r=10.4-.39*i
    const finger=g.finger(Array.from({length:10},(_,k)=>{
      const a=.1+k*(.25-i*.009)
      return [-48*Math.cos(a),30-i*19.7,-48*Math.sin(a),r*(k===9?.48:k===8?.91:1)]
    }))
    finger(hide,.8,4.6,1.58,2.31,1.4,i===0)
  }
  g.finger([[-40,0,46,16],[-26,8,47,15],[-13,17,48,14],
    [0,23,49,13],[15,26,45,12],[26,27,40,11],[32,26,35,6]])
  return g.mesh('glass-glove')
}

// Índice y corazón pinzan el cigarrillo. El eje de la boquilla es -Z,
// así que el mismo agarre sirve en la cámara y en el esqueleto remoto.
export function smokingGlove(cigar){
  const g=glove()
  const palm=g.loft(weave,[[43,-17,-43,31,9],[48,-17,-44,40,16],[57,-20,-42,45,21],
    [68,-25,-39,47,24],[80,-32,-36,45,25],[99,-45,-31,39,29],
    [117,-54,-26,34,30],[128,-62,-23,33,29],[142,-68,-20,26,23]])
  palm(hide,.5,6.6,1.43,2.1,1.5,true)
  palm(grip,1,4.6,1.53,1.62,2.5,false,3)
  const gap=cigar?19:14.5
  for(const s of [1,-1]){
    const h=gap*s
    const finger=g.finger([[-25,h-2,-30,3],[-22,h,-30,8],[-14,h,-30,10.5],
      [-3,h,-31,10.5,.87],[3,h,-32,10.5],[13,h,-34,10.8],[22,h-2,-38,11,.75],
      [29,h-3,-40,11.8],[44,h-5,-46,12],[53,h-7,-47,13],[60,h-7,-46,12]])
    finger(hide,.98,8.5,1.2,2.43,1,true)
  }
  for(let i=0;i<2;i++){
    const y=-35-17*i,r=10-i
    g.finger([[31,y-4,-23,3],[24,y,-26,8],[21,y,-37,r],[16,y,-44,r,.78],
      [18,y,-53,r],[24,y,-57,r],[34,y,-59,r+1],[45,y,-58,r,.74],[62,y,-50,r+3]])
  }
  const thumb=g.loft(weave,[[21,-19,-12,4,4],[25,-18,-12,10,9],[35,-19,-12,12,11],
    [48,-21,-11,13,13,.74],[60,-23,-10,14,13],[74,-29,-10,17,14],[87,-37,-11,20,16],
    [96,-42,-14,20,17],[110,-49,-20,16,14]])
  thumb(hide,.67,6.1,1.07,2.05,1.1,true)
  return g.mesh('smoking-glove')
}

// El pulgar se mueve solo para girar la rueda del mechero.
export function lighterGlove(){
  const g=glove()
  const palm=g.loft(weave,[[-21,-53,-16,32,12],[-28,-54,-14,42,18],
    [-39,-56,-11,46,22],[-54,-61,-6,44,26],[-70,-71,0,42,30],
    [-86,-82,8,35,28],[-99,-89,14,30,27],[-110,-99,17,24,21]])
  palm(hide,.67,5.4,-1.23,1.8,1.7,true)
  for(let i=0;i<4;i++){
    const y=-26-i*18,r=10.4-.54*i,x=16-i*i*1.35
    const finger=g.finger([[x-12,y,18,3],[x-8,y,17,8],[x-1,y,14,r],[x+3,y,9,r,.73],
      [x+5,y,0,r],[x+3,y,-9,r],[x-5,y,-17,r,.78],[x-19,y,-20,r+1],[-28,y,-20,r+2]])
    finger(hide,.8,4.7,-1.55,2.11,1)
  }
  const thumb=glove()
  const pad=thumb.loft(weave,[[39,25,-8,3,3],[36,25,-8,8,9],[27,23,-7,11,11],
    [17,21,-4,12,11,.77],[7,15,-1,13,13],[0,2,0,16,15],[-5,-10,-2,18,16],[-13,-28,-5,19,17],[-21,-36,-13,15,14]])
  pad(hide,.65,6,1.4,1.72,1.28,true)
  return {hand:g.mesh('lighter-glove'),thumb:thumb.mesh('lighter-thumb')}
}

export function closedHand(holding=false){
  const g=glove()
  const back=g.loft(weave,[
    [19,1,-80,23,7],[20,1,-74,36,13],[20,1,-64,43,17],
    [18,1,-53,45,19],[15,1,-40,44,21],[8,0,-28,43,26],
    [3,0,-18,40,31],[0,0,-6,35,32],[0,0,8,29,30],[0,0,19,24,25]
  ])
  back(hide,.65,7.45,-1.37,2.52,1.52,true)
  back(grip,1,5.25,-1.48,2.2,2.55)
  for(let i=0;i<4;i++){
    const r=10.65-i*.42,y=30-i*19.7,z=-82+Math.max(0,i-1)*3
    const curl=holding?0:11
    const folded=g.finger([
      [-9+curl*1.6,y,-37-i*2,r*.48],[-15+curl*1.5,y,-40-i*2,r*.89],[-19+curl,y,-47-i*2,r],
      [-22+curl*.7,y,-59,r*.98,.72],[-21+curl*.38,y,z+11,r],[-14,y,z+4,r],[-5,y,z,r],
      [5,y,z-1,r*.97,.72],[16,y,z,r+1],[22,y,z+7,r+1],[23,y,z+16,r+1]
    ])
    if(i===0)folded(hide,3,9.5,-.82,2.61,1.1,true)
    else if(detailed)folded(hide,3.8,8.7,-1.58,1.95,1.06)
    back(0x454548,.8,4.54,-.58-i*.565,.54,4.75)
  }
  // The heel of the palm fills the pocket behind the curled fingers.
  g.loft(weave,[[-6,-8,-57,19,7],[-8,-7,-45,28,10],[-10,-4,-34,32,14],
    [-11,-3,-23,34,17],[-7,-1,-12,30,18],[0,0,1,25,20]])
  if(!holding)g.loft(weave,[[0,0,-75,29,8],[0,2,-64,40,17],[0,2,-54,41,20],[0,0,-36,39,20]])
  // Keep the thumb outside the index and middle fingers.
  const thumb=[
    [-31,-6,-71,2,2],[-32,-4,-70,6,6],[-33,0,-69,9,9],
    [-34,5,-67,10,10],[-35,10,-65,11,11],[-35,13,-63,10.4,10.2,.72],
    [-35,16,-61,11,11],[-35,19,-58,11.5,11.5,.87],[-34,22,-54,12,12],
    [-32,25,-49,12.5,13],[-29,27,-44,13,14],[-25,27,-39,14,15],
    [-21,26,-34,15,16],[-16,22,-29,17,18],[-13,17,-23,19,19],
    [-10,12,-16,20,20],[-6,7,-9,21,21],[-2,2,-3,20,20]
  ]
  if(!holding)for(const [i,row] of thumb.entries()){
    const fold=1-T.MathUtils.smoothstep(i,4,16)
    row[0]+=5*fold
    row[1]+=9*fold
  }
  g.thumb(thumb)
  return g.mesh('closed-hand')
}

// The shooting hand stays on the grip when the support hand reaches
// for the magazine. Leave clearance above the web for the moving slide.
export function triggerHand(bindSleeve){
  const g=glove(bindSleeve)
  g.sleeve([25,-73,56],[157,-171,233])
  const back=g.loft(weave,[
    [34,-74,-33,27,6],[35,-73,-23,38,12],[35,-70,-9,45,15],
    [33,-68,8,47,19],[26,-66,21,48,24],[20,-65,32,45,28],
    [18,-69,42,39,28],[19,-75,51,33,27],[24,-80,61,27,25],[33,-82,70,24,23]
  ])
  back(hide,.6,5.6,-1.47,2.25,1.5)
  back(grip,1,4.6,-1.34,2,3.2)
  if(detailed)for(let i=0;i<4;i++)back(0x373738,1.25,4.1,-.53-i*.5,.47,5.3)
  g.thumb([
    [-25,-28,-51,2,2],[-26,-27,-49,6,6],[-27,-26,-45,9,9],
    [-28,-25,-39,10,10],[-28,-25,-32,10.6,10.6],[-28,-26,-29,10.1,10.2,.72],
    [-28,-26,-27,10.8,11],[-28,-26,-23,11.3,11.1,.83],[-28,-26,-14,11,10.7],
    [-27,-28,-5,12.5,12],[-24,-30,5,14,13],[-20,-32,12,15.5,14],
    [-13,-35,18,17,16],[-6,-38,23,19,18],[2,-43,30,22,21],
    [10,-50,38,25,24],[18,-62,49,27,27],[27,-75,60,27,27]
  ])
  g.finger([
    [-8,-37,-77,3],[-5,-37,-78,8],[4,-37,-80,9],[13,-36,-80,9,.72],
    [21,-35,-77,10],[28,-34,-70,10],[34,-33,-56,10],[36,-33,-48,10.7,.73],
    [37,-33,-43,11.3],[38,-34,-28,11],[38,-35,-10,12],[36,-39,8,13],[34,-45,18,11]
  ])
  for(let i=0;i<3;i++){
    const y=-69-i*19,z=-49+i*5,r=10-i*.65
    g.finger([
      [-28,y,z+22-i*4,3],[-27,y,z+18-i*4,7],[-25,y,z+11,9],[-21,y,z+5,r,.73],
      [-13,y,z,r],[1,y,z-1,r],[13,y,z,r-.6,.74],[22,y,z+3,r],
      [29,y,z+10,r],[33,y,z+20,r],[35,y+i,z+36,r+1],[35,y+4,z+49,r+1]
    ])
  }
  return g.mesh('trigger-hand')
}

export function pistolSupport(bindSleeve){
  const g=glove(bindSleeve)
  g.sleeve([-42,-90,26],[-175,-195,220])
  const back=g.loft(weave,[
    [-44,-89,-51,23,6],[-49,-88,-45,31,11],[-50,-85,-36,36,15],
    [-47,-82,-24,38,18],[-43,-81,-11,38,22],[-40,-81,1,38,25],
    [-39,-84,13,36,27],[-41,-88,26,32,30],[-47,-95,36,28,29]
  ])
  back(hide,.8,7.4,1.62,2.3,1.3,true)
  back(grip,1.2,6.8,1.48,1.62,2.7)
  for(let i=0;i<4;i++){
    const y=-69-i*17,z=-68+i*4,r=9.6-i*.55
    g.finger([
      [29-i*4,y,z+15,3],[26-i*4,y,z+11,r*.8],[18-i*4,y,z+6,r],
      [7-i*4,y,z+3,r-.6,.7],[-9,y,z+2,r],[-21,y,z+3,r],
      [-31,y,z+4,r-.5,.75],[-41,y,z+8,r],[-49,y,z+16,r+1],
      [-54,y+i,z+26,r+1],[-54,y+4,z+41,r+1]
    ])
    if(detailed)back(0x484644,1.55,5.25,.78+i*.49,.44,4)
  }
  g.thumb([
    [-17,-32,-113,2,2],[-18,-31,-111,6,6],[-19,-31,-107,9,9],
    [-20,-31,-101,10,10],[-22,-31,-94,10.7,10.5],[-23,-32,-91,10.2,10,.75],
    [-24,-32,-88,11,11],[-25,-33,-84,11.6,11.6,.85],[-29,-36,-75,11.5,11.1],
    [-33,-38,-65,12,12],[-38,-41,-55,13.3,13],[-43,-44,-43,15,15],
    [-46,-46,-31,17,17],[-46,-48,-20,19,19],[-46,-53,-9,21,21],
    [-47,-62,1,23,23],[-45,-74,13,25,25],[-42,-89,26,23,24]
  ])
  return g.mesh('pistol-support')
}

// The shotgun pump extends 21 mm below the rifle handguard. Keep the
// fingers cupped against its underside and the thumb along its side.
export function foregripHand(z,wood,short,bindSleeve){
  const g=glove(bindSleeve)
  g.sleeve([-53,-51,36],[-301,-235,short?232:336])
  const back=g.loft(weave,[
    [-35,-22,-43,9,8],[-38,-21,-36,17,12],[-40,-20,-26,22,15],
    [-41,-19,-12,26,19],[-42,-20,1,29,21],[-43,-24,13,31,23],
    [-45,-33,23,32,26],[-49,-43,33,32,30],[-55,-52,42,29,30],[-62,-58,51,26,27]
  ])
  back(hide,.85,7.85,1.62,2.67,1.6,true)
  back(grip,1.4,7.4,1.54,1.87,2.9)
  for(let i=0;i<4;i++){
    const s=-32+i*21,r=10.4-i*.64,h=[13,19,14,5][i]
    g.finger([
      [34,h,s-5,3],[35,h-3,s-5,r*.73],[36,(h-9)*.6,s-4,r*.96],[36,-4,s-3,r,.7],
      [33,-12,s-2,r],[27,-19,s-1,r],[19,-23,s,r],[9,-24,s,r-.5,.74],
      [1,-24,s,r],[-15,-24,s+1,r+.7],[-28,-25,s+1,r+1.5],[-43,-27,s+3,r+2]
    ],forward)
    back(0x454545,1.58+i*1.41,2.93+i*1.41,1.46,1.6,5)
  }
  g.thumb([
    [-32,12,-65,2,2],[-33,12,-63,6,6],[-34,13,-59,9,9],
    [-35,14,-53,10,10],[-36,15,-46,10.8,10.7],[-36,15,-43,10.4,10.1,.7],
    [-36,15,-41,11,11],[-37,15,-37,11.5,11.6,.8],[-37,15,-29,11.3,11.7],
    [-38,14,-21,12,12.2],[-39,12,-13,13.5,13.4],[-40,9,-6,14.4,14],
    [-42,5,1,15,15],[-44,-2,9,17,17],[-46,-11,17,19,19],
    [-47,-21,24,20,20],[-48,-31,30,21,22],[-52,-43,36,22,23]
  ])
  const hand=g.mesh('foregrip-hand')
  hand.position.set(0,wood?-21:0,z)
  return hand
}
