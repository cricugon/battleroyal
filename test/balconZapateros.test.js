import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'

// Chaflán de la casa de ladrillo, desde la medianera del solar hacia
// Zapateros. La normal exterior apunta a la calle.
const facade=Math.atan2(1.2,.63),nx=Math.sin(facade),nz=Math.cos(facade)
const point=(u,d)=>({x:35.51+nz*u+nx*d,z:-913.01-nx*u+nz*d})
function local({x,z}){
 const a=x-35.51,b=z+913.01
 return [a*nz-b*nx,a*nx+b*nz]
}

for(const team of [undefined,'blue']){
 test('Zapateros 13 · del bidón al balcón y vuelta a la calle en '+(team?'duelo por equipos':'todos contra todos'),()=>{
  const m=new Match({crowd:false})
  const p=m.join({id:'1',name:'Ana'},team?'mobile':'pc',team)
  const step=()=>m.step(.025,m.now+25)
  const input=(yaw,forward=0)=>m.input(p,{yaw,pitch:0,right:0,forward,run:false})
  function jump(){
   m.action(p,{type:'jump'})
   assert.ok(p.vault,'No arranca la trepada desde '+local(p))
   for(let i=0;i<80&&p.vault;i++)step()
   assert.ok(!p.vault&&!p.dead&&p.jump===0)
  }
  Object.assign(p,point(.41,1.46),{yaw:facade,pitch:0,shieldUntil:0})
  for(let i=0;i<4;i++){input(facade,1);step()}
  const street=p.y
  jump()
  const [u,d]=local(p)
  assert.ok(Math.hypot(u-.41,d-.33)<.31&&Math.abs(p.y-street-.94)<.1)
  assert.equal(p.deck,p.y)
  // Soltar el avance y volver a saltar sin corregir la cámara.
  input(facade)
  step()
  jump()
  assert.equal(m.privateState(p).deck,33.41)
  assert.equal(m.publicState(p).y,33.41)

  function checkBalcony(){
   const [u,d]=local(p)
   assert.ok(!p.dead&&!p.vault&&p.deck===33.41&&u>-.44&&u<3.3&&d>-.6&&d<.62,
    'Salida del balcón en '+[u,d])
  }
  // Saltar hacia los vecinos y la pared no da acceso a otros tejados.
  for(const yaw of [facade+Math.PI/2,facade-Math.PI/2,facade]){
   for(let i=0;i<42;i++){
    input(yaw,1)
    if(i===7)m.action(p,{type:'jump'})
    step()
    checkBalcony()
   }
  }
  // Volver al centro del frente sin atravesar la barandilla a pie.
  const target=point(1.5,.43)
  for(let i=0;i<45;i++){
   const x=p.x-target.x,z=p.z-target.z
   input(Math.atan2(x,z),Math.min(1,Math.hypot(x,z)*3))
   step()
   checkBalcony()
  }
  assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<.25,'No se llega a la barandilla')
  // Recorrer la barandilla hasta el extremo del solar. El tiro tiene que
  // pasar por fuera de la medianera, también al apuntar cuesta abajo.
  for(let i=0;i<35;i++){
   input(facade+Math.PI/2,1)
   step()
   checkBalcony()
  }
  input(facade)
  for(let i=0;i<15;i++)step()
  assert.ok(local(p)[0]<-.21,'No se alcanza la orilla del solar')
  const rival=m.join({id:'2',name:'Eva'},'pc',team?'red':undefined)
  p.weapons[0]={id:'pistol',mag:12}
  for(const [x,z] of [[6,-924],[-1.4,-940.1]]){
   Object.assign(rival,{x,z,shieldUntil:0})
   for(let i=0;i<12;i++)step()
   const hp=rival.hp,yaw=Math.atan2(p.x-x,p.z-z)
   const pitch=Math.atan2(rival.y+1.15-p.y-1.62,Math.hypot(p.x-x,p.z-z))
   m.action(p,{type:'fire',yaw,pitch})
   assert.ok(rival.hp<hp,'Tiro bloqueado hacia '+[x,z])
  }
  input(facade-Math.PI)
  jump()
  assert.ok(local(p)[1]>1&&!p.tunnel&&p.deck==null&&Math.abs(p.y-street)<.3)
  assert.equal(p.hp,100)
  assert.equal(p.deaths,0)
 })
}
