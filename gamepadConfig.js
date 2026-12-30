// Los nombres de las acciones son comunes a las tres modalidades. Un mismo
// control físico se puede reutilizar en situaciones que nunca coinciden.
export const groups={
 'A pie':{
  forward:'Avanzar',back:'Retroceder',left:'Izquierda',right:'Derecha',
  lookUp:'Mirar arriba',lookDown:'Mirar abajo',lookLeft:'Mirar a la izquierda',lookRight:'Mirar a la derecha',
  run:'Correr',jump:'Saltar o trepar',crouch:'Agacharse o tumbarse',
  pickup:'Recoger',heal:'Usar cura',armor:'Equipar mejor blindaje',inventory:'Inventario',weather:'Cambiar el tiempo'
 },
 'Combate':{
  aim:'Apuntar',fire:'Disparar o golpear',reload:'Recargar',next:'Arma siguiente',prev:'Arma anterior',holster:'Guardar o sacar arma',
  uav:'Usar UAV',airstrike:'Bombardeo',slot1:'Arma 1',slot2:'Arma 2',slot3:'Arma 3',slot4:'Arma 4',slot5:'Arma 5',slot6:'Arma 6',slot7:'Cuchillo'
 },
 'Coche':{car:'Subir o bajar',accelerate:'Acelerar',reverse:'Frenar o retroceder',steerLeft:'Girar a la izquierda',steerRight:'Girar a la derecha',brake:'Freno de mano',recover:'Viajar o restablecer vehículo de misión',resetWoodTruck:'Restablecer 4×4 en la Vega'},
 'Menús':{
  pause:'Pausa o continuar',map:'Mapa',scores:'Jugadores',sound:'Silenciar o activar sonido',fullscreen:'Pantalla completa',
  accept:'Iniciar o aceptar',cancel:'Volver',skip:'Saltar escena o repetición',
  pagePrev:'Pestaña o página anterior',pageNext:'Pestaña o página siguiente',
  up:'Menú · arriba',down:'Menú · abajo',west:'Menú · izquierda',east:'Menú · derecha'
 }
}
export const actions=Object.assign({},...Object.values(groups))
const common=['pause','map','scores','sound','fullscreen','car']
const pages=['pagePrev','pageNext']
const menus=['pause','accept','cancel',...pages,'up','down','west','east']
export const contexts={
 foot:[...common,...Object.keys(groups['A pie']),...Object.keys(groups.Combate)],
 kart:[...common,...Object.keys(groups.Coche).slice(1).filter(a=>a!=='resetWoodTruck'),'lookLeft','lookRight','lookUp','lookDown'],
 car:[...common,...Object.keys(groups.Coche).slice(1)],
 replay:['skip','pause'],cinematic:['skip','pause'],initial:['accept','pause'],menu:menus,pause:menus
}
export const camera=['lookLeft','lookRight','lookUp','lookDown']
export function conflicts(bindings,action,code){
 if(!code)return []
 const others=new Set()
 for(const list of Object.values(contexts)){
  if(list.includes(action))for(const other of list)if(other!==action&&bindings[other]===code)others.add(other)
 }
 return [...others]
}
export function preset(alternative=false){
 return {
  left:'a0-',right:'a0+',forward:'a1-',back:'a1+',lookLeft:'a2-',lookRight:'a2+',lookUp:'a3-',lookDown:'a3+',
  jump:'b0',car:'b1',reload:'b2',next:'b3',pickup:'b4',prev:'b5',aim:'b6',fire:'b7',map:'b8',pause:'b9',run:'b10',holster:'b11',
  uav:'b12',inventory:'b13',heal:'b14',airstrike:'b15',scores:'b17',
  accelerate:'b7',reverse:'b6',brake:'b0',steerLeft:'a0-',steerRight:'a0+',recover:'b2',resetWoodTruck:'b3',
  accept:'b0',cancel:'b1',skip:'b0',pagePrev:'b4',pageNext:'b5',up:'b12',down:'b13',west:'b14',east:'b15',
  ...alternative&&{aim:'b4',fire:'b5',pickup:'b6',prev:'b7'}
 }
}
export const storageKey='robledo-gamepad-v1'
export function preferences(data){
 const bindings=preset()
 for(const action of Object.keys(actions)){
  // Si solo se asignó el antiguo botón de tumbarse, conservarlo para ambos gestos.
  let code=data?.bindings?.[action]
  if(action==='crouch'&&!code&&data?.bindings?.prone)code=data.bindings.prone
  if(typeof code==='string'&&/^(?:b\d{1,3}|a\d{1,3}[-+<>]|)$/.test(code))bindings[action]=code
 }
 // Los nuevos atajos no deben pisar botones personalizados en versiones anteriores.
 for(const action of [...pages,'recover','resetWoodTruck']){
  if(data?.bindings?.[action]===undefined&&conflicts(bindings,action,bindings[action]).length)bindings[action]=''
 }
 const number=(n,min,max,fallback)=>Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback
 return {enabled:data?.enabled===true,invert:data?.invert===true,
  speed:number(data?.speed,30,360,165),deadzone:number(data?.deadzone,0,50,16),bindings}
}
export function readPreferences(){
 try{return preferences(JSON.parse(localStorage.getItem(storageKey)))}catch{return preferences()}
}
export function devices(){
 try{return Array.from(navigator.getGamepads()).filter(p=>p&&p.connected!==false)}catch{return []}
}

// Los mandos estándar exponen los gatillos como botones analógicos. Algunos
// adaptadores los dan como ejes con reposo en -1 (>) o +1 (<).
const strength=b=>b?.value||Number(!!b?.pressed)
export function readInput(pad,code,deadzone){
 if(!code)return 0
 if(code[0]==='b')return strength(pad.buttons[+code.slice(1)])
 const raw=pad.axes[+code.slice(1,-1)]
 if(!Number.isFinite(raw))return 0
 const dir=code.at(-1)
 const v=dir==='>'?(1+raw)/2:dir==='<'?(1-raw)/2:dir==='+'?raw:-raw
 return Math.max(0,Math.min(1,(v-deadzone)/(1-deadzone)))
}
export function snapshot(pad){
 return {buttons:pad.buttons.map(strength),axes:[...pad.axes]}
}
export function detect(pad,base){
 // No registrar el botón que abrió la escucha ni su liberación.
 for(let i=0;i<pad.buttons.length;i++){
  const v=strength(pad.buttons[i])
  if(v<.2)base.buttons[i]=0
  if(v>.55&&base.buttons[i]<.2)return 'b'+i
 }
 let best=.6,code=''
 for(let i=0;i<pad.axes.length;i++){
  const v=pad.axes[i],rest=base.axes[i]
  if(Math.abs(rest)>.85&&pad.mapping!=='standard'&&Math.abs(v-rest)>1.2)return 'a'+i+(rest<0?'>':'<')
  if(Math.abs(v)<.25&&(pad.mapping==='standard'||Math.abs(rest)<.85))base.axes[i]=0
  if(Math.abs(v)>best&&Math.abs(rest)<.25){
   best=Math.abs(v)
   code='a'+i+(v<0?'-':'+')
  }
 }
 return code
}
const ps=['Cruz ×','Círculo ○','Cuadrado □','Triángulo △','L1','R1','L2','R2','Crear','Options','L3','R3','Cruceta ↑','Cruceta ↓','Cruceta ←','Cruceta →','PS','Panel táctil']
const xbox=['A','B','X','Y','LB','RB','LT','RT','Vista','Menú','LS','RS',...ps.slice(12,16),'Xbox']
export function inputName(code,pad){
 if(!code)return 'Sin asignar'
 const standard=!pad||pad.mapping==='standard'
 if(code[0]==='b'){
  const i=+code.slice(1)
  if(standard){
   if(!pad)return ps[i]&&xbox[i]&&ps[i]!==xbox[i]?ps[i]+' / '+xbox[i]:ps[i]||'Botón '+i
   const names=/054c|dualsense|dualshock|playstation|^wireless controller/i.test(pad.id)?ps:xbox
   if(names[i])return names[i]
  }
  return 'Botón '+i
 }
 const i=+code.slice(1,-1),dir=code.at(-1)
 if(standard&&i<4&&'+-'.includes(dir)){
  return (i<2?'Palanca izq. ':'Palanca der. ')+(i%2?(dir==='+'?'↓':'↑'):(dir==='+'?'→':'←'))
 }
 return 'Eje '+i+' '+({'>':'−1 a +1','<':'+1 a −1'}[dir]||dir)
}
