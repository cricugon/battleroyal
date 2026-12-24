import {equipment} from './online/arsenal.js'
import {triggerHand,pistolSupport} from './firstPersonGloves.js'
import {meleeHands} from './firstPersonMelee.js'
import {smokingRig} from './smokingView.js'
import {SMOKE_MS} from './shared/smoking.js'
import {paintWeapon} from './online/weaponFinish.js'
import {sleeveColors} from './online/avatarOutfit.js'
import {grate,lip,point as gratePoint} from './shared/rejaZapateros.js'
import {finish} from './finish.js'
import {detailed} from './quality.js'
export {miniWeapon} from './online/arsenal.js'
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Independent view model, in millimetres. Bind the lights to the view model
// scene so aiming is readable, even in narrow shaded streets.
export function makeWeapon() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42,1.77,3,2000);
  scene.add(new THREE.HemisphereLight(0xfff9f1,0x9ca6c0,1.32));
  for (const [tint,intensity,x,y,z] of [[0xffefd7,2.35,-3,6,2],[0xb4dbff,3.55,3,4,-3],[0xffc180,.37,-3,0,-2]]) {
    const light = new THREE.DirectionalLight(tint,intensity);
    light.position.set(x,y,z);
    scene.add(light);
  }

  const V = (...p)=>new THREE.Vector3(...p);
  const pivot = new THREE.Group(), rig = new THREE.Group();
  scene.add(pivot);
  pivot.add(rig);
  rig.position.set(0,54,-38);
  const group = ()=>{
    const g = new THREE.Group();
    rig.add(g);
    return g;
  };
  const slide=group(), left=group(), clip=group(), right=group();
  const iron=finish('metal'),black=finish('polymer'),soft=finish('cloth')
  const glow=new THREE.MeshBasicMaterial({vertexColors:true});
  // Collapse the milled details, hands and trim into one draw per moving material.
  let target=slide, mode=iron;
  const buffers=new Map();
  function append(geo,c,x,y,z,rot) {
    if(!buffers.has(target)) buffers.set(target,new Map());
    const set=buffers.get(target);
    if(!set.has(mode)){
      const paint=(target===slide||target===rig||target===clip)&&mode!==soft&&mode!==glow
      set.set(mode,{pos:[],norm:[],rgb:[],paint:paint?[]:null})
    }
    const {pos,norm,rgb,paint}=set.get(mode);
    if(rot) geo.applyQuaternion(Array.isArray(rot)?new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)):rot);
    const region=Array.isArray(c)?c[1]:c===graphite?1:c===rim?2:c===copper||c===brass?3:0
    const col=new THREE.Color(Array.isArray(c)?c[0]:c);
    const {position:p,normal:n}=geo.attributes, idx=geo.index;
    for(let i=0,end=idx?idx.count:p.count;i<end;i++){
      const j=idx?idx.getX(i):i;
      const X=p.getX(j)+x,Y=p.getY(j)+y,Z=p.getZ(j)+z;
      pos.push(X,Y,Z);
      norm.push(n.getX(j),n.getY(j),n.getZ(j));
      let f=1;
      if(mode===soft) f=THREE.MathUtils.clamp((Math.abs(X)-14)*0.014+0.65,0.54,1.05);
      else if(mode===iron || mode===black) {
        const elevation=THREE.MathUtils.clamp((Y+4)*.03,0,1);
        f=.78+.62*elevation+.24*THREE.MathUtils.clamp(-Z/210,0,1);
      }
      rgb.push(col.r*f,col.g*f,col.b*f);
      paint?.push(region,Math.round(100*f))
    }
    geo.dispose();
  }
  function box(c,x,y,z,w,h,d,r=0,rot) {
    append(r>=.5 ? new RoundedBoxGeometry(w,h,d,detailed&&r>=1.2?2:1,r) : new THREE.BoxGeometry(w,h,d),c,x,y,z,rot);
  }
  function profile(c,p,z,depth,bevel=0){
    const path=new THREE.Shape(p.map(([x,y])=>new THREE.Vector2(x,y)));
    append(new THREE.ExtrudeGeometry(path,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1}),c,0,0,z+bevel);
  }
  function oval(c,x,y,z,w,h,d,rot){
    append(new THREE.SphereGeometry(1,detailed?19:w<14?8:12,detailed?12:w<14?5:7).scale(w,h,d),c,x,y,z,rot);
  }
  function rod(c,a,b,r1,r2=r1,N=16){
    const mid=V(...a).lerp(V(...b),.5), dir=V(...b).sub(V(...a));
    const shape=new THREE.CylinderGeometry(r2,r1,dir.length(),N);
    append(shape,c,...mid.toArray(),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));
  }
  function line(c,path,r,steps=12){
    append(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(q=>V(...q))),steps,r,6,false),c,0,0,0);
  }

  const shade=0x10151c, rim=0x242b32, graphite=0x3a4653, steel=0x68747b;
  const brass=0xb8723e, copper=0xe89541;
  const sides=[-1,1];
  // Slide with angled shoulders, recessed chamber, relief cuts and sight rib.
  const profileA=[[-16,2],[-16,22],[-10,29],[10,29],[16,22],[16,2]];
  profile(graphite,profileA,-212,120,1.2);
  profile(graphite,profileA,-53,51,1.2);
  profile(rim,[[-16.4,1.8],[-16.4,21],[-13,25],[8,25],[16,14],[16,1.8]],-93,41,.65);
  box([shade,1],0,11,-108,33.85,19,205,.5);
  for(const s of sides){
    box(steel,s*17.2,2.85,-107,.35,.7,206);
    box(0x8c949d,s*16.8,23.6,-152,.8,.67,114,0,[0,0,s*.7]);
    box(rim,s*16.92,12.5,-72,1.1,19,47,.5);
    for(let j=0;j<2;j++){
      const base=j?-45:-200;
      for(let i=0;i<7;i++){
        const z=base+i*5.25;
        box(shade,s*17.21,13.3,z,.5,20.4,2.6,.18,[-.17,0,0]);
        box(steel,s*17.43,13.3,z+.93,.35,20,.43,0,[-.17,0,0]);
        box(shade,s*14.65,25.45,z-2.1,.65,6.6,2.55,.2,[0,0,.7*s]);
      }
    }
    box(steel,s*9.85,30.22,-139,.44,.28,87);
    // Fine chamfers, round tool recess and ridge on either side.
    box([0x323d49,1],s*17.13,13.25,-130,.7,12,56,.3);
    box(0x626568,s*17.5,7.1,-130,.4,.6,56);
    box(0x171b23,s*17.5,19.5,-130,.4,.85,56);
    for(let i=0;i<2;i++) box(copper,s*17.7,13.3,-151+i*3.5,.32,6,1.75,0,[-.36,0,0]);
    box(shade,s*17.75,13.3,-130,.4,2.0,24);
    box(steel,s*18,13.2,-138,.3,.85,7);
    rod(shade,[s*17,13,-59],[s*18,13,-59],2.65);
    rod(steel,[s*17,13,-59],[s*18.15,13,-59],1.95);
    box(rim,s*18.2,13,-59,.4,.6,3.8,0,[.4,0,0]);
  }
  box([0x272d36,1],0,30.35,-148,13,.75,109,.3);
  for(let i=-2;i<=2;i++)box(0x485058,i*2.35,30.81,-146,.68,.26,103);
  box(0x222932,0,30.25,-38,15,.8,23,.4);
  for(let i=0;i<4;i++)box(0x101319,0,30.64,-44+4*i,11,.42,1);
  // Barrel hood under the ejection port.
  target=rig;
  box(0x262522,0,23,-73,25,11,45,2);
  box(0x976138,1,23.5,-73,21.5,11,38,1.8);
  box(0xc1894e,1,29,-72,16.3,.5,34,.2);
  box(0x764627,1.5,29.3,-73,5,.25,17,.1);
  box(0xa37044,1.5,29.4,-71,3.5,.2,9);
  rod(0x2a2928,[0,15,-97],[0,15,-217],10.5);
  rod(0x70543a,[0,15,-213],[0,15,-218],9.5);
  rod(shade,[0,15,-213],[0,15,-219],6.9);
  target=slide;
  // Striker cover with double chevron insignia and a recessed pin.
  box(shade,0,15,-2.5,24.5,24,3.6,1.7);
  box([rim,1],0,15,-1.7,21.4,21.6,3.4,1.6);
  for(const s of sides) {
    box(0x666969,s*13.4,13.4,-2.16,.5,16,.47);
    for(let i=0;i<4;i++)box(shade,s*7.55,9+i*3,.27,3,1.1,.65);
    box(0x909598,s*2.31,7.6,.3,5.3,1.65,.6,0,[0,0,s*.46]);
    box(copper,s*2.31,11,.3,5.3,1.6,.6,0,[0,0,s*.46]);
  }
  rod(0x101418,[0,19,-1],[0,19,.83],4.7);
  rod(steel,[0,19,.8],[0,19,1.7],3.7);
  rod(shade,[0,19,1.65],[0,19,2],2.9);
  rod(copper,[0,19,2],[0,19,2.6],1.5);
  mode=black;
  box(shade,0,31,-12,29,4.6,14,1.5);
  for(const s of sides){
    box(0x1a2028,s*9.35,36,-12,11,10,14,1.5);
    box(0x0c1012,s*9.35,36,-5,9.7,7.4,1.3,.6);
    rod(0x775332,[s*9,37,-4.7],[s*9,37,-3.95],2.35);
    mode=glow;
    rod(0xff932d,[s*9,37,-4.1],[s*9,37,-3.9],1.87);
    mode=black;
  }
  box(shade,0,35,-199,6,11.8,13,1.15);
  mode=glow;
  rod(0xffec94,[0,37,-204],[0,37,-192],1.9);
  mode=black;
  // Polymer lower frame, beavertail, accessory rail and trigger.
  target=rig;
  box(0x14181c,0,-1,-104,32,5,205,1.8);
  box([0x444246,1],0,-9,-105,34,13,195,3);
  box(rim,0,-13,-50,37,18,119,4);
  box(rim,0,-8,2,34,12,25,3,[-.24,0,0]);
  box(0x514f4c,0,-5,9,30,4.0,20,1.7,[-.24,0,0]);
  box(0x21242a,0,-3.9,10,26,2,17,.8,[-.24,0,0]);
  for(let i=0;i<4;i++) box(0x55595a,0,-3.84+i*.8,7.5+i*3.2,22,1.2,1.5,.57,[-.24,0,0]);
  box(rim,0,-16,-158,30,9,83,1.8);
  for(let i=0;i<6;i++)box(0x333439,0,-22,-194+12*i,32,6,7,1.3);
  box(0x211f20,0,-39,-108,15,37,8,2.5,[-.18,0,0]);
  box(rim,0,-56,-81,14,7,65,2.2);
  line(copper,[[0,-21,-75],[0,-30,-70],[0,-42,-71],[0,-50,-77]],3.4);
  const gripRot=[-.24,0,0];
  box(0x262930,0,-74,-10,36,117,57,6,gripRot);
  box(0x191b21,0,-79,-9,39,103,52,5,gripRot);
  for(let i=0;i<12;i++)box(0x312f2d,0,-51-i*5.4,11+i*1.3,27,2.4,4,0,gripRot);
  box(0x252327,0,-129,2,42,12,65,3,gripRot);
  target=clip;
  box([0x393a3b,2],0,-79,-10,27,110,44,3,gripRot);
  box(shade,0,-139,5.2,40,9,63,3,gripRot);
  box(copper,0,-143,6,31,2,50,1,gripRot);
  target=rig;
  for(const s of sides) {
    box(0x605e5a,s*17.3,-7,-107,2.5,4,165,1);
    box(rim,s*18,-10,-36,5,12,50,2.5);
    box(shade,s*18.5,-8,-32,7.3,9,28,2.45);
    mode=iron;
    box(brass,s*21.6,-7.2,-32,3.5,6.6,25,1.35);
    for(let i=0;i<5;i++) box(0x503626,s*23.22,-7.2,-40+i*3.8,.65,5,1.4);
    rod(shade,[s*17,-12,-67],[s*20,-12,-67],3.9);
    rod(steel,[s*19,-12,-67],[s*20.2,-12,-67],2.6);
    mode=black;
  }
  const fabric=0x303337, leather=0x3c3937, tan=0x795742, suede=0x553f35;
  const rubber=0x1d2125, blue=0x32465a;
  mode=soft;
  // Sleeves and gloves share a draw call. Recolour only the cloth ranges
  // when the outfit changes, retaining the baked shading on each vertex.
  const sleeves=[]
  let outfit,palette
  function bindSleeve(colors,bands){
    const start=bands[0][0],end=bands[bands.length-1][1]
    const initial=colors.array.slice(start,end)
    function paint(){
      if(!palette)colors.array.set(initial,start)
      else for(const [slot,[from,to,base]] of bands.entries()){
        const tint=palette[slot],shade=new THREE.Color(base)
        const total=shade.r+shade.g+shade.b
        for(let i=from;i<to;i+=3){
          const j=i-start,f=(initial[j]+initial[j+1]+initial[j+2])/total
          colors.setXYZ(i/3,tint.r*f,tint.g*f,tint.b*f)
        }
      }
      colors.clearUpdateRanges()
      colors.addUpdateRange(start,end-start)
      colors.needsUpdate=true
    }
    sleeves.push(paint)
    if(palette)paint()
  }
  function setOutfit(id){
    if(outfit===id)return
    outfit=id
    palette=null
    if(id!==undefined){
      const [base,trim]=sleeveColors(id).map(c=>new THREE.Color(c))
      palette=id===2||id===4
        ?[base,trim,new THREE.Color(0xdae5d9),trim,base]
        :[base,base.clone().multiplyScalar(.53),trim,base.clone().multiplyScalar(.76),base.clone().multiplyScalar(1.13)]
    }
    for(const paint of sleeves)paint()
  }
  function sleeve(a,b,end=1) {
    const A=V(...a),B=V(...b);
    const p=t=>A.clone().lerp(B,t).toArray();
    const band=(c,t1,t2,r1,r2=r1)=>rod(c,p(t1),p(t2),r1,r2,14);
    band(fabric,0,.4,29,39);
    const cloth=buffers.get(target).get(soft)
    cloth.bands=[]
    for(const [color,u,v,r,s] of [[blue,.26,end,44,55],[0x24303c,.26,.38,45,46],
      [0x455b70,.39,.45,46,49],[0x263e54,.45,.50,49,46],[0x3e5366,.53,.64,47,51]]){
      const from=cloth.rgb.length
      band(color,u,v,r,s)
      cloth.bands.push([from,cloth.rgb.length,color])
    }
    band(rubber,.08,.23,36,39);
    band(suede,.11,.21,37.5,39.6);
    band(tan,.14,.15,38.6,38.6);
    band(leather,.20,.21,39.9);
  }
  right.add(triggerHand(bindSleeve))
  left.add(pistolSupport(bindSleeve))
  const shells=[];
  for(let i=0;i<3;i++) {
    target=group(); mode=iron;
    rod(0xe4a349,[0,-11,0],[0,9,0],5.2,5.1,10);
    rod(0xb2793d,[0,8,0],[0,10,0],4.6,4.6,10);
    rod(0xf1ba60,[0,10,0],[0,12,0],5.35,5.35,10);
    rod(0x593b2b,[0,-11.2,0],[0,-11,0],4.2,4.2,10);
    target.visible=false;
    shells.push({g:target,age:99});
  }

  // Open glove with the wrist at the origin and the fingertips hooking
  // over the far edge. The sleeve pivots separately as the body goes by.
  const support=new THREE.Group(),palm=new THREE.Group(),arm=new THREE.Group()
  support.visible=false
  scene.add(support)
  mode=soft
  target=arm
  sleeve([0,0,-12],[0,0,320],2.08)
  target=palm
  oval(fabric,0,0,-42,47,24,64)
  box(suede,0,12,-43,73,18,75,8)
  box(rubber,0,18,-41,61,12,42,6)
  box(leather,0,23,-41,51,6,32,3)
  // Un solo pivote para las falanges que se cierran tras el travesaño.
  const fingers=new THREE.Group()
  fingers.position.z=-101
  for(let i=0;i<4;i++){
    const x=-32+i*21,tip=[130,148,156,147][i],end=x*1.4
    target=palm
    rod(fabric,[x,0,-68],[x*1.18,1,-101],10,10,7)
    oval(fabric,x*1.18,1,-101,10,10,10)
    rod(suede,[x,7,-82],[x*1.18,7,-101],8,7,8)
    box(rubber,x,13,-75,18,14,24,6)
    target=fingers
    const z=101-tip
    line(fabric,[[x*1.18,1,0],[end,-4,z+14],[end,-14,z]],10,5)
    rod(leather,[end,-5,z+12],[end,-14,z],10,8,8)
  }
  target=palm
  line(suede,[[27,-3,-19],[46,-5,-43],[61,-7,-60],[68,-12,-81]],14,8)
  rod(fabric,[64,-8,-68],[69,-11,-85],13,10,9)
  for(const s of sides)line(tan,[[s*27,18,-14],[s*33,20,-42],[s*27,19,-61]],1.3,5)

  for(const [g,mats] of buffers) for(const [mat,{pos,norm,rgb,bands,paint}] of mats) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    if(paint)geo.setAttribute('gunPaint',new THREE.Uint8BufferAttribute(paint,2))
    if(bands)bindSleeve(geo.attributes.color,bands)
    g.add(new THREE.Mesh(geo,mat));
  }
  buffers.clear();
  const otherPalm=palm.clone(),otherArm=arm.clone()
  const otherFingers=fingers.clone()
  palm.add(fingers)
  otherPalm.add(otherFingers)
  otherPalm.scale.x=-1
  support.add(palm,arm,otherPalm,otherArm)
  const pistol=[slide,left,clip,...rig.children.filter(c=>c.isMesh)]
  const inventory=new Map()
  let active='pistol', current=null,activeSkin,meleeRig,smokeRig
  function setWeapon(id,skinId){
    if(id===active&&skinId===activeSkin)return
    if(current)current.root.visible=false
    current=null
    const close=id==='fists'||id==='knife'
    if(close&&!meleeRig){
      meleeRig=meleeHands(bindSleeve)
      scene.add(meleeRig.root)
    }
    if(meleeRig)meleeRig.root.visible=close
    if(close)meleeRig.pose(id,null,t,camera.aspect,0,0,0)
    if(id&&!close&&id!=='pistol'){
      if(!inventory.has(id)){
        const asset=equipment(id,bindSleeve)
        if(asset){rig.add(asset.root);inventory.set(id,asset)}
      }
      current=inventory.get(id)
      if(!current)id=null
    }
    active=id
    activeSkin=skinId
    if(active&&!close)paintWeapon(current?[current.root]:pistol,id,skinId)
    pivot.visible=!!active&&!close
    for(let part of pistol)part.visible=active==='pistol'
    if(current)current.root.visible=true
    const end=current?.end||218
    flare.position.z=-end-8
    fireLight.position.z=-end
    flare.visible=false;fireLight.intensity=0;lastKick=0;shot=99
    for(let shell of shells){shell.g.visible=false;shell.age=99}
  }

  // Short irregular flare and hot core. The first update with a new recoil
  // impulse always shows one frame even at low frame rates.
  const flare=new THREE.Group();
  flare.position.set(0,15,-225);
  rig.add(flare);
  for(let n=0;n<3;n++) {
    const path=new THREE.Shape();
    const count=21;
    for(let i=0;i<count;i++) {
      const t=i/count*Math.PI*2;
      const r=n===0?21+i%3*3:n===1?(i%3===0?59:18):42+(i%3)*26;
      const x=r*Math.cos(t+n),y=r*Math.sin(t+n);
      if(!i)path.moveTo(x,y);else path.lineTo(x,y);
    }
    path.closePath();
    const flash=new THREE.Mesh(new THREE.ShapeGeometry(path),new THREE.MeshBasicMaterial({
      color:[0xffefd0,0xffac27,0xff6a00][n],blending:THREE.AdditiveBlending,transparent:true,
      opacity:[1,.8,.29][n],depthWrite:false,side:THREE.DoubleSide
    }));
    flare.add(flash);
  }
  const fireLight=new THREE.PointLight(0xff912e,0,500,2);
  fireLight.position.set(-30,60,-218); rig.add(fireLight);
  let t=0,lastKick=0,shot=99,caseIndex=0;
  const mix=THREE.MathUtils.lerp, ease=THREE.MathUtils.smoothstep;
  const inverse=new THREE.Quaternion(),edge=new THREE.Quaternion()
  const up=V(0,1,0),back=V(0,0,1),elbow=V(),wrist=V()
  const [barX,,barZ]=gratePoint(grate.u,grate.top,grate.depth)
  function gripBar(hand,digits,sleeve,side,pose,view){
    const {progress:t,nx,nz}=pose
    const delay=side>0?.03:0
    const catchBar=ease(t-delay,.04,.156),reach=ease(t-2*delay,.365,.49)
    const release=ease(t-delay,.665,.75),swing=Math.sin(Math.PI*reach)
    // Los dos puntos de apoyo permanecen fijos mientras sube el cuerpo.
    // Cada mano ocupa un hueco distinto y pasa por fuera de las tejas.
    const depth=1000*(lip.depth-grate.depth)*reach+105*swing
    const height=1000*(mix(grate.top,lip.top+.044,reach)-view.position.y)
    const span=side*grate.spacing*1500
    const p=hand.position
    p.set(1000*(barX-view.position.x)-nx*depth-nz*span,height,
      1000*(barZ-view.position.z)-nz*depth+nx*span).applyQuaternion(inverse)
    hand.quaternion.copy(edge)
    hand.rotateX(.67-.56*ease(t,.18,.39)+.48*swing-.26*ease(t,.55,.69))
    digits.rotation.x=.26*reach-1.42*(ease(t-delay,.124,.19)-ease(t-2*delay,.333,.39))
    p.add(wrist.set(0,25,mix(80,43,reach)).applyQuaternion(hand.quaternion))
    p.x=mix(span*1.48,p.x,catchBar)+side*release*92
    p.y=mix(-432,p.y,catchBar)-340*release
    p.z=mix(-176,p.z,catchBar)
    sleeve.position.copy(p)
    elbow.set(span*1.78,-530,-64).sub(p)
    sleeve.quaternion.setFromUnitVectors(back,elbow.normalize())
  }
  function brace(hand,digits,sleeve,side,pose,view){
    const {progress,distance,top,nx,nz,correos}=pose
    const t=progress-(side===1?.023:0)
    const reach=ease(t,.025,.173),press=ease(t,.12,.215)
    // Aguantar el peso en la primera hilada hasta que suba el pecho.
    const release=correos?ease(t,.57,.71):ease(t,.34,.47)
    const span=side*(correos?Math.min(222,view.aspect*255):Math.min(202,view.aspect*178))
    const depth=1000*distance-52
    const p=hand.position
    p.set(nx*depth-nz*span,(top-view.position.y)*1000+23,nz*depth+nx*span).applyQuaternion(inverse)
    // Keep the extension within arm's reach along the same projection ray.
    p.multiplyScalar(Math.min(1,710/Math.max(1,-p.z)))
    // Both hands start below the frame, lift towards the lip, then lock
    // onto the world-space contact points until they push away.
    p.x=mix(span*(1.55-.63*reach),p.x,press)+side*release*92
    p.y=mix(-436+262*reach,p.y,press)-330*release
    p.z=mix(-188-205*reach,p.z,press)
    hand.quaternion.copy(edge)
    hand.rotateY(-side*.16)
    hand.rotateX((1-press)*.23-release*.32+(correos?.38*press:0))
    digits.rotation.x=correos?-.24*(ease(t,.18,.27)-release):0
    sleeve.position.copy(p)
    elbow.set(span*1.86,-555,-62).sub(p)
    sleeve.quaternion.setFromUnitVectors(back,elbow.normalize())
  }
  function update(dt,aspect,walkPhase=0,walkAmount=0,kick=0,reload=0,aim=0,sprint=0,vault=null,view=null,holstered=false,melee=null,smoke=null) {
    t+=dt;
    if(camera.aspect!==aspect) {
      camera.aspect=aspect;
      camera.fov=Math.max(42,Math.min(68,42/Math.pow(aspect/1.26,.7)));
      camera.updateProjectionMatrix();
    }
    if(smoke?.elapsed>=0&&smoke.elapsed<SMOKE_MS&&!vault){
      if(!smokeRig){
        smokeRig=smokingRig(bindSleeve)
        scene.add(smokeRig.root)
      }
      pivot.visible=support.visible=false
      if(meleeRig)meleeRig.root.visible=false
      smokeRig.root.visible=true
      smokeRig.pose(smoke.kind,smoke.elapsed,aspect,walkPhase,walkAmount)
      return
    }
    if(smokeRig)smokeRig.root.visible=false
    const close=active==='fists'||active==='knife'
    if(meleeRig)meleeRig.root.visible=close&&!holstered&&!vault
    if(close&&!vault){
      support.visible=false
      if(!holstered)meleeRig.pose(active,melee,t,aspect,walkPhase,walkAmount,sprint)
      return
    }
    shot+=dt;
    if(kick>lastKick+.05) {
      shot=0;
      shells[caseIndex++ % shells.length].age=-.025;
    }
    lastKick=kick;
    flare.visible=shot<.048;
    flare.rotation.z=t*31;
    flare.scale.setScalar((current?1.26:1)*(1-ease(shot,.012,.05)));
    fireLight.intensity=90000*(1-ease(shot,.018,.075));
    for(const c of shells) {
      const a=c.age+=dt;
      c.g.visible=a>=0 && a<.55;
      if(c.g.visible){
        c.g.position.set(13+980*a,26+a*(1140-5300*a),-68+380*a);
        c.g.rotation.set(a*26,a*30,a*19);
      }
    }
    const lift=ease(reload,0,.24)-ease(reload,.68,1);
    // Swing clear of the grip, then travel with the magazine until seated.
    const pump=active==='shotgun'
    const reach=ease(reload,.06,.29)-(pump?ease(reload,.5,.7):ease(reload,.72,.97));
    const swing=Math.sin(Math.PI*reach)
    const insert=ease(reload,.29,.45)-ease(reload,.49,.72);
    const rack=ease(reload,.70,.79)-ease(reload,.79,.87);
    const pull=ease(shot,0,.038)-ease(shot,.038,.113);
    slide.position.z=32*(pull+rack);
    clip.position.set(0,-195*insert,46*insert);
    left.position.set(-42*swing,-74*reach+clip.position.y,12*reach+clip.position.z);
    left.rotation.x=-.24*reach;

    if(current){
      current.bolt.position.z=pump?68*(ease(shot,.055,.18)-ease(shot,.19,.323)+rack):48*(pull+rack)
      current.mag.position.set(0,-205*insert,-44*insert)
      current.hand.position.set(-32*swing,-current.handDrop*reach+(pump?0:current.mag.position.y),
        (pump?current.bolt.position.z:current.mag.position.z)+current.handTravel*reach)
    }
    const steady=1-.92*aim;
    const jump=kick*kick;
    const sway=walkAmount*steady;
    const wide=Math.min(1,aspect/1.55);
    const portrait=(1-ease(aspect,.58,1.12))*(1-aim);
    const bx=wide*96*(1-aim)+Math.sin(t*1.67)*1.3*steady+Math.cos(walkPhase)*4.5*sway;
    const by=mix(-79,-37,aim)+Math.sin(t*1.9)*1.4*steady+Math.sin(walkPhase*2)*3*sway;
    pivot.position.set(bx-39*lift-22*sprint+16*portrait,by-54+17*lift-28*sprint-34*portrait,
      -333+38+24*aim+22*jump+8*lift-17*portrait);
    if(current){
      pivot.position.set(wide*118*(1-aim)+Math.sin(t*1.67)*1.3*steady+Math.cos(walkPhase)*4.5*sway-46*lift-22*sprint+16*portrait,
        mix(-119,-current.eye,aim)-54+Math.sin(t*1.9)*1.35*steady+Math.sin(walkPhase*2)*3*sway+11*lift-28*sprint-34*portrait,
        -350+18*aim+12*jump+8*lift-17*portrait)
    }
    pivot.rotation.order='YXZ';
    pivot.rotation.set(.062*(1-aim)+.148*jump+.36*lift-.15*sprint+.008*Math.sin(walkPhase*2)*sway,
      .158*wide*(1-aim)+.02*jump+.27*lift+.5*sprint,
      -.094*(1-aim)+.025*Math.cos(walkPhase)*sway+.42*lift+.05*jump-.25*sprint);
    if(current){
      pivot.rotation.x=.066*(1-aim)+.084*jump+.145*lift-.15*sprint+.008*Math.sin(walkPhase*2)*sway
      pivot.rotation.y=.172*wide*(1-aim)+.014*jump+.296*lift+.435*sprint
    }
    support.visible=!!vault&&(vault.grille||vault.correos?vault.progress>.04&&vault.progress<.78:
      vault.progress>.065&&vault.progress<.52)
    pivot.visible=!!active&&!holstered&&!close
    if(vault){
      const drop=ease(vault.progress,0,.15)-ease(vault.progress,.76,1)
      pivot.position.y-=390*drop
      pivot.rotation.x-=.73*drop
      if(drop===1)pivot.visible=false
    }
    if(support.visible){
      // The weapon camera uses a narrower lens. Match the projected world
      // view for only the supporting arms so the hands stay on the edge.
      const lens=Math.tan(camera.fov*Math.PI/360)/Math.tan(view.fov*Math.PI/360)
      support.scale.set(lens,lens,1)
      inverse.copy(view.quaternion).invert()
      edge.setFromAxisAngle(up,Math.atan2(-vault.nx,-vault.nz)).premultiply(inverse)
      if(vault.grille){
        gripBar(palm,fingers,arm,-1,vault,view)
        gripBar(otherPalm,otherFingers,otherArm,1,vault,view)
      }else{
        brace(palm,fingers,arm,-1,vault,view)
        brace(otherPalm,otherFingers,otherArm,1,vault,view)
      }
    }
  }
  update(0,1.77,0,0,0,0,0,0);
  return {scene,camera,update,setWeapon,setOutfit};
}
