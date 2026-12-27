import * as T from 'three'
import {graphics} from './quality.js'
import {prng} from './world.js'

// Dos canales de ruido periódico suavizado, en coordenadas del mundo. Las
// ondulaciones pequeñas se filtran con los mipmaps al mirar hacia el fondo.
export function ripples(){
 const n=128,r=prng(2031)
 const raw=Float32Array.from({length:n*n},r)
 const at=(x,z)=>raw[(x&127)+n*(z&127)]
 const data=new Uint8Array(n*n*2)
 for(let z=0,k=0;z<n;z++)for(let x=0;x<n;x++){
  data[k++]=127+101*(at(x-1,z)-at(x+1,z))
  data[k++]=127+101*(at(x,z-1)-at(x,z+1))
 }
 const t=new T.DataTexture(data,n,n,T.RGFormat)
 t.minFilter=T.LinearMipmapLinearFilter
 t.magFilter=T.LinearFilter
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.generateMipmaps=true
 t.needsUpdate=true
 return t
}

// Captura solo las laderas, el cantil y los árboles. Se reutilizan las
// mallas y el último encuadre mientras se mueve el rizo de la superficie.
export function lakeWater(scene,landscape,geometry){
 const mirrorScene=new T.Scene(),eye=new T.Vector3(),forward=new T.Vector3()
 const mirror=new T.PerspectiveCamera(),project=new T.Matrix4(),heading=new T.Quaternion()
 const plane=new T.Vector4(),corner=new T.Vector4()
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
 const wave=ripples(),phase=new T.Vector2(),stamp=new T.Vector3()
 const light=new T.DirectionalLight(0xffe6cd,2.1)
 light.position.set(-31,62,55)
 mirrorScene.add(light,new T.HemisphereLight(0xc9dfff,0xdbc2ac,1.5))
 mirrorScene.background=new T.Color()
 mirrorScene.fog=scene.fog
 // No duplicar buffers de instancias. Solo se crea un segundo nodo ligero.
 landscape.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.userData.reflect)return
  const clone=mesh.isInstancedMesh?new T.InstancedMesh(mesh.geometry,mesh.material,0):new T.Mesh(mesh.geometry,mesh.material)
  if(mesh.isInstancedMesh){
   clone.instanceMatrix=mesh.instanceMatrix
   clone.instanceColor=mesh.instanceColor
   clone.count=mesh.count
  }
  mesh.updateWorldMatrix(true,false)
  clone.matrix.copy(mesh.matrixWorld)
  clone.matrixAutoUpdate=false
  mirrorScene.add(clone)
 })
 const useMirror={value:0}
 const material=new T.MeshLambertMaterial({vertexColors:true})
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   waves:{value:wave},drift:{value:phase},mirrorMap:{value:target.texture},
   shoreProject:{value:project},capture:useMirror
  })
  shader.vertexShader='varying vec3 surfacePoint; varying vec4 lakeUV; uniform mat4 shoreProject;\n'+shader.vertexShader
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    surfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;
    lakeUV=shoreProject*vec4(surfacePoint,1.);`)
  shader.fragmentShader=`varying vec3 surfacePoint;
   varying vec4 lakeUV;
   uniform sampler2D waves,mirrorMap;
   uniform vec2 drift;
   uniform float capture;
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 p=surfacePoint.xz+4000.;
    vec2 n=texture2D(waves,p*vec2(.031,.077)+drift).rg-.5;
    n+=.61*(texture2D(waves,vec2(p.x-.35*p.y,p.y+.35*p.x)*vec2(.09,.15)-drift.yx).rg-.5);
    vec3 normalLake=normalize(vec3(n.x*.16,1.,n.y*.18));
    vec3 viewLake=normalize(cameraPosition-surfacePoint);
    float incidence=clamp(dot(viewLake,normalLake),0.,1.);
    float grazing=pow(1.-incidence,4.);
    vec3 sheen=vec3(.30,.49,.59);
    if(capture>.5&&lakeUV.w>.01){
     vec2 st=.5+.5*lakeUV.xy/lakeUV.w+n*.035;
     float edge=max(abs(st.x-.5),abs(st.y-.5));
     sheen=mix(texture2D(mirrorMap,clamp(st,0.,1.)).rgb,sheen,smoothstep(.43,.50,edge));
    }else{
     float edgeLight=smoothstep(.0,.32,viewLake.y+.12*n.y);
     sheen=mix(vec3(.107,.159,.119),sheen,edgeLight);
    }
    vec3 sky=reflect(-viewLake,normalLake);
    float sparkle=pow(clamp(dot(sky,normalize(vec3(-.5,1.,.89))),0.,1.),350.);
    outgoingLight=mix(outgoingLight*(1.+n.x*.31+n.y*.32),sheen,.095+grazing*.55);
    outgoingLight+=vec3(.99,.88,.67)*sparkle;
    #include <opaque_fragment>
   `)
 }
 const mesh=new T.Mesh(geometry,material)
 mesh.receiveShadow=true
 let last=-Infinity
 mesh.onBeforeRender=(renderer,world,camera)=>{
  const quality=graphics.reflections
  if(!quality||!camera.isPerspectiveCamera||!renderer.isWebGLRenderer){useMirror.value=0;return}
  camera.getWorldPosition(eye)
  const now=performance.now(),width=quality===2?600:352
  const dist2=stamp.distanceToSquared(eye),angle=Math.abs(heading.dot(camera.quaternion))
  const moved=dist2>.36||angle<.998
  // En un cambio de plano la proyección anterior ya no cubre el agua.
  if(dist2<16&&angle>.97&&target.width===width&&camera.aspect===mirror.aspect&&now-last<(moved?130:2400))return
  last=now
  heading.copy(camera.quaternion)
  stamp.copy(eye)
  target.setSize(width,Math.max(120,Math.round(width/camera.aspect)))
  mirror.position.copy(eye)
  mirror.position.y*=-1
  camera.getWorldDirection(forward)
  forward.y*=-1
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion)
  mirror.up.set(-mirror.up.x,mirror.up.y,-mirror.up.z)
  mirror.lookAt(forward.add(mirror.position))
  mirror.aspect=camera.aspect
  mirror.fov=Math.min(135,camera.fov*1.35+6)
  mirror.near=.04
  mirror.far=650
  mirror.updateProjectionMatrix()
  mirror.updateMatrixWorld()
  // Recortar la captura en la propia lámina de agua. Desde la arena la
  // cámara reflejada queda bajo tierra y no debe ver el lecho sumergido.
  const m=mirror.projectionMatrix.elements,view=mirror.matrixWorld.elements
  plane.set(view[1],view[5],view[9],view[13])
  corner.set(Math.sign(plane.x),Math.sign(plane.y),1,1).applyMatrix4(mirror.projectionMatrixInverse)
  plane.multiplyScalar(2/plane.dot(corner))
  m[2]=plane.x;m[6]=plane.y;m[10]=plane.z+1;m[14]=plane.w
  project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  mirrorScene.background.copy(scene.fog?.color??new T.Color(0xc9dfff)).multiplyScalar(.77)
  const dest=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
  try{
   renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(target)
   renderer.state.buffers.depth.setMask(true)
   if(!renderer.autoClear)renderer.clear()
   renderer.render(mirrorScene,mirror)
   useMirror.value=1
  }finally{
   renderer.setRenderTarget(dest)
   renderer.shadowMap.autoUpdate=shadows
  }
 }
 return {
  mesh,
  update(t){phase.set((t*.014)%1,(t*.029)%1)},
  dispose(){
   target.dispose()
   wave.dispose()
   for(const node of mirrorScene.children)if(node.isInstancedMesh)node.dispose()
   mirrorScene.clear()
  }
 }
}
