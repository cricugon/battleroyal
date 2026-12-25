import * as T from 'three'

// View-space ambient occlusion for architectural corners and the small gap
// between an object and its shadow. The weapon and HUD never enter this pass.
const vertexShader=`
 varying vec2 uv0;
 void main(){
  uv0=uv;
  gl_Position=vec4(position.xy,0.,1.);
 }`
const depth=`
 uniform sampler2D depthTex;
 uniform vec2 projection,clipPlanes,pixel;
 varying vec2 uv0;
 float distanceAt(vec2 uv){
  float z=texture2D(depthTex,uv).r;
  return clipPlanes.x*clipPlanes.y/(clipPlanes.y*(1.-z)+clipPlanes.x*z);
 }
 vec3 positionAt(vec2 uv){
  return vec3((2.*uv-1.)*projection,-1.)*distanceAt(uv);
 }`
const occlusion=depth+`
 uniform int samplesAO;
 void main(){
  vec3 p=positionAt(uv0);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(p.z < -58.){gl_FragColor=vec4(0.);return;}
  vec3 eye=normalize(-p);
  float radius=clamp(-p.z*.09,.24,1.14);
  float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 dir=vec2(cos(phi),sin(phi));
  float occ=0.;
  for(int i=0;i<20;i++){
   if(i>=samplesAO)break;
   float t=(float(i)+.63)/float(samplesAO);
   vec2 offset=dir*(t*t*.87+.022)*radius/(-p.z*2.*projection);
   vec3 delta=positionAt(uv0+offset)-p;
   float d=max(.0001,length(delta));
   occ+=max(0.,dot(n,delta)/d-.095)*max(0.,1.-d/radius);
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float fade=(1.-smoothstep(27.,58.,-p.z))*smoothstep(.0,.13,dot(n,eye));
  gl_FragColor=vec4(min(.58,3.8*occ/float(samplesAO))*fade,0.,0.,1.);
 }`
const composite=depth+`
 uniform sampler2D sceneTex,aoTex;
 uniform int samplesAO;
 void main(){
  vec3 light=texture2D(sceneTex,uv0).rgb;
  float z=distanceAt(uv0);
  if(z<58.){
   float value=0.,weight=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    // Five depth-aware taps on medium. Retain the full 3x3 filter on high.
    if(samplesAO==10&&i!=0&&j!=0)continue;
    vec2 k=vec2(i,j);
    vec2 at=uv0+k*pixel;
    float w=(1.-.19*dot(k,k))/(1.+48.*abs(distanceAt(at)-z)/z);
    value+=texture2D(aoTex,at).r*w;
    weight+=w;
   }
   light*=1.-value/weight;
  }
  gl_FragColor=vec4(light,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`

export function contactPass(renderer,camera,antialias){
 const buffer=new T.WebGLRenderTarget(1,1,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  depthTexture:new T.DepthTexture(1,1),samples:antialias?2:0
 })
 const ao=new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RedFormat})
 const uniforms={
  depthTex:{value:buffer.depthTexture},sceneTex:{value:buffer.texture},aoTex:{value:ao.texture},
  pixel:{value:new T.Vector2()},projection:{value:new T.Vector2()},
  clipPlanes:{value:new T.Vector2(camera.near,camera.far)},samplesAO:{value:12}
 }
 const shader=fragmentShader=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false})
 const compute=shader(occlusion),result=shader(composite)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),compute)
 quad.frustumCulled=false
 const pass=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 pass.add(quad)
 let enabled=false
 return (scene,level,prepare)=>{
  if(!level){
   if(enabled){buffer.dispose();ao.dispose();enabled=false}
   prepare?.()
   renderer.clear();renderer.render(scene,camera)
   return
  }
  enabled=true
  const {width:w,height:h}=renderer.domElement
  const scale=level===1?.5:.8
  buffer.setSize(w,h)
  ao.setSize(Math.ceil(w*scale),Math.ceil(h*scale))
  const matrix=camera.projectionMatrix.elements
  uniforms.projection.value.set(1/matrix[0],1/matrix[5])
  uniforms.pixel.value.set(1/ao.width,1/ao.height)
  uniforms.samplesAO.value=level===1?10:20
  renderer.setRenderTarget(buffer)
  prepare?.()
  renderer.clear();renderer.render(scene,camera)
  renderer.setRenderTarget(ao)
  quad.material=compute;renderer.render(pass,eye)
  renderer.setRenderTarget(null)
  renderer.clear()
  quad.material=result;renderer.render(pass,eye)
 }
}
