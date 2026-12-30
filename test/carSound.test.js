import test from 'node:test'
import assert from 'node:assert/strict'
import {createCarAudio,createPedaloRadio,cupraPlaylist,missionStation,playRadio,radioTitle,tuneRadio} from '../carSound.js'
import {createCar as riverCar} from '../shared/crayfish.js'

function setup(t){
 const station={url:'/radio.mp3',title:'Emisora de prueba'}
 const track={duration:125.5}
 const old=globalThis.robledoRadio
 globalThis.robledoRadio=station
 t.after(()=>{
  if(old)globalThis.robledoRadio=old
  else delete globalThis.robledoRadio
 })
 const playing=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v}})
 const node=()=>({pan:param(),gain:param(),Q:param(),frequency:param(),playbackRate:param(),
  connect(to){this.output=to},start(now,offset){this.offset=offset;playing.push(this)},stop(){this.stopped=true}})
 const ctx={currentTime:0,createGain:node,createBufferSource:node,createBiquadFilter:node,createStereoPanner:node,
  createBuffer(_,length,rate){return {length,duration:length/rate,getChannelData:()=>new Float32Array(length)}},
  decodeAudioData:async()=>track}
 const buses={ambience:node(),radio:node(),guitar:node()}
 const miniStation={url:'/mini.mp3',title:'Rise Up · Radio Edit',loopStart:1.05,duration:169.3}
 const mowerStation={url:'/mower.mp3',title:'Baila Conmigo',loopStart:.1,duration:189.65,gain:.76}
 const pickupStation={url:'/como-antes.mp3',title:'Como Antes · Nani Cortés',loopStart:.3,duration:245.6,gain:2.5}
 const sound=createCarAudio(ctx,buses,{duration:2},{mini:miniStation,mower:mowerStation,pickup:pickupStation})
 const radio=()=>playing.filter(n=>n.buffer===track)
 const car={id:'car1',driver:'Ana',x:3,z:0,speed:0}
 const listener={x:0,z:0,yaw:0}
 return {station,miniStation,mowerStation,pickupStation,track,ctx,buses,sound,playing,radio,car,listener}
}

test('La Nava · motor en ambos tractores y emisora general solo en el Vega 105',t=>{
 const {station,track,ctx,playing,radio,car,listener,sound}=setup(t)
 station.buffer=track
 const sierra={...car,tractor:true,farmModel:'sierra'}
 const vega={...sierra,id:'vega',farmModel:'vega'}
 sound.update([sierra],listener,sierra.id,0)
 assert.ok(playing.length>0)
 assert.deepEqual(radio(),[])
 ctx.currentTime=1
 sound.update([sierra],listener,null,1000)
 assert.deepEqual(radio(),[])
 ctx.currentTime=2
 sound.update([vega],listener,vega.id,2000)
 const [song]=radio()
 assert.equal(song.offset,2)
 assert.ok(playing.some(n=>n!==song&&!n.stopped))
 ctx.currentTime=3
 sound.update([sierra,vega],listener,sierra.id,3000)
 assert.ok(song.stopped)
 ctx.currentTime=4
 sound.update([vega],listener,null,4000)
 assert.equal(radio().at(-1).offset,4)
})

test('Cupra · las canciones y sus títulos se alternan con el reloj de la primera subida y se oyen al pasar',async t=>{
 const {ctx,buses,playing,car,listener}=setup(t)
 const cupra=cupraPlaylist({tangana:'/demasiadas-mujeres.mp3',bisbal:'/ave-maria.mp3'})
 const [first,second]=cupra.tracks
 const sound=createCarAudio(ctx,buses,null,{cupra})
 const c={...car,cupra:true,driver:null}
 const update=(ms,own=null,on=true)=>{
  ctx.currentTime=ms/1000
  sound.update([c],listener,own,60000+ms,false,on)
 }
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
 const requests=()=>fetch.mock.calls.map(x=>x.arguments[0])
 update(0)
 assert.deepEqual(requests(),[])
 await tuneRadio(ctx,cupra)
 assert.deepEqual(requests(),[first.url])
 Object.assign(c,{driver:'Ana',radioStartedAt:60000})
 update(100,c.id)
 assert.equal(radioTitle(cupra,100),'Demasiadas Mujeres · C. Tangana')
 const [song]=playing
 assert.equal(song.offset,0)
 assert.equal(song.buffer,first.buffer)
 const gain=song.output.output.gain,inside=gain.value
 c.driver=null
 update(120000)
 assert.ok(gain.value>0&&gain.value<inside&&!song.stopped)
 assert.deepEqual(requests(),[first.url])
 update(142000)
 assert.deepEqual(requests(),[first.url,second.url])
 await second.loading
 update(152500)
 assert.equal(radioTitle(cupra,152500),'Ave María · David Bisbal')
 assert.ok(song.stopped)
 assert.equal(playing[1].offset,.25)
 assert.equal(playing[1].buffer,second.buffer)
 c.x=58
 update(155000)
 assert.ok(playing[1].stopped)
 c.x=5
 update(172500)
 assert.equal(playing[2].offset,20.25)
 update(175000,null,false)
 assert.ok(playing[2].stopped)
 update(365300)
 assert.equal(playing[3].offset,4)
 assert.equal(radioTitle(cupra,365300),first.title)
 assert.deepEqual(requests(),[first.url,second.url])
 ctx.currentTime++
 sound.update([],listener,null,426300,false)
 assert.ok(playing.every(n=>n.stopped))
})

test('El hidropedal del Inversor mantiene la canción entre escenas y la apaga en tierra',async t=>{
 const {ctx,buses,radio}=setup(t)
 const cue=createPedaloRadio(ctx,buses,{url:'/ella-y-yo.mp3',loopStart:.35})
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
 const trip={kind:'fishing',phase:'cast',started:1}
 cue(trip,2000,true)
 cue({kind:'angling',lake:true},2100,true)
 assert.equal(fetch.mock.callCount(),0)
 cue({...trip,phase:'invite'},2500,true)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(fetch.mock.calls[0].arguments[0],'/ella-y-yo.mp3')
 assert.deepEqual(radio(),[])
 const boat={...trip,lake:true,phase:'ride',boardedAt:3000}
 cue(boat,3100,true)
 const [song]=radio()
 assert.ok(song.loop)
 assert.equal(song.offset,0)
 for(const phase of ['bait','cast','wait','dry','return'])cue({...boat,phase},9000,true)
 assert.equal(radio().length,1)
 assert.ok(!song.stopped)
 cue(boat,10000,false)
 assert.ok(song.stopped)
 cue(boat,11500,true)
 assert.equal(radio()[1].offset,8.5)
 cue({...trip,phase:'outro'},13000,true)
 assert.ok(radio()[1].stopped)
 assert.equal(buses.guitar.gain.value,1)
 cue({kind:'angling',lake:true},14000,true)
 assert.equal(radio().length,2)
 assert.equal(fetch.mock.callCount(),1)
})

test('El Ribera y el hidropedal comparten Ella y Yo desde que subes al coche',t=>{
 const {ctx,buses,listener,radio,track,car}=setup(t)
 const investor={title:'Ella y Yo',buffer:track,loopStart:.35}
 const sound=createCarAudio(ctx,buses,null,{investor})
 const cue=createPedaloRadio(ctx,buses,investor)
 const trip={kind:'fishing',phase:'drive',started:1}
 const ribera={...car,investor:true,radioStartedAt:5000}
 assert.equal(missionStation(ribera,{investor}),investor)
 sound.update([ribera],listener,ribera.id,5100,false)
 cue(trip,5100,true)
 assert.deepEqual(radio().map(song=>song.offset),[0])
 ctx.currentTime=63
 sound.update([],listener,null,68000,false)
 cue({...trip,lake:true,phase:'ride',radioStartedAt:5000,boardedAt:68000},68100,true)
 assert.ok(radio()[0].stopped)
 assert.deepEqual(radio().map(song=>song.offset),[0,63.1])
})

test('Ribera · El hombre y la Tierra arranca al subir y al volver se oye el mismo punto del bucle',t=>{
 const {station,track,ctx,buses,listener,playing,car}=setup(t)
 station.buffer=track
 const crayfish={url:'/rio.mp3',title:'El hombre y la Tierra',buffer:{duration:180.05},duration:180}
 const stations={crayfish,montero:{buffer:{duration:173}}}
 const ribera={...riverCar('crayfish-1'),x:3,z:0}
 assert.equal(radioTitle(missionStation(ribera,stations)),crayfish.title)
 assert.equal(missionStation({montero:true},stations),stations.montero)
 assert.equal(missionStation({...car,harinaRoute:'river'},stations),undefined)
 const sound=createCarAudio(ctx,buses,null,stations)
 const update=(ms,own=null,cars=[ribera])=>{
  ctx.currentTime=ms/1000
  sound.update(cars,listener,own,60000+ms,false)
 }
 update(0)
 assert.equal(playing.length,0)
 Object.assign(ribera,{driver:'Ana',radioStartedAt:61000})
 update(1050,ribera.id)
 const [song]=playing
 assert.equal(song.buffer,crayfish.buffer)
 assert.equal(song.offset,0)
 assert.ok(song.loop)
 assert.equal(song.loopEnd,crayfish.duration)
 const gain=song.output.output.gain,inside=gain.value
 ribera.driver=null
 update(5000)
 assert.ok(!song.stopped&&gain.value>0&&gain.value<inside)
 ribera.x=60
 update(9000)
 assert.ok(song.stopped)
 ribera.x=4
 update(184500)
 assert.equal(playing[1].buffer,crayfish.buffer)
 assert.equal(playing[1].offset,3.5)
 update(185000,car.id,[ribera,car])
 assert.ok(playing[1].stopped)
 assert.equal(playing[2].buffer,track)
})

test('La pickup lleva Como Antes desde la primera subida y retoma el bucle tras el control',t=>{
 const {station,pickupStation,track,ctx,sound,playing,car,listener}=setup(t)
 station.buffer=track
 pickupStation.buffer={duration:247.22}
 const pickup={...car,id:'pickup-1',pickup:true,driver:null}
 const update=(ms,own=null)=>{
  ctx.currentTime=ms/1000
  sound.update([pickup],listener,own,60000+ms,false)
 }
 update(0)
 assert.equal(playing.length,0)
 Object.assign(pickup,{driver:'Ana',radioStartedAt:61000})
 update(1050,pickup.id)
 const [song]=playing
 assert.equal(song.buffer,pickupStation.buffer)
 assert.equal(song.offset,0)
 assert.ok(song.loop)
 assert.equal(song.loopEnd,245.6)
 const volume=song.output.output.gain,inside=volume.value
 pickup.driver=null
 update(5000)
 assert.ok(!song.stopped&&volume.value>0&&volume.value<inside)
 sound.stop()
 pickup.driver='Bea'
 update(247600,pickup.id)
 assert.ok(song.stopped)
 assert.equal(playing.length,2)
 assert.equal(playing[1].buffer,pickupStation.buffer)
 assert.ok(Math.abs(playing[1].offset-1.3)<1e-6)
 pickup.destroyed=true
 update(248000)
 assert.ok(playing[1].stopped)
})

test('Baila Conmigo empieza en cero, se oye pasar, continúa aparcado y se apaga al retirar el cortacésped',t=>{
 const {station,mowerStation,track,ctx,sound,playing,car,listener}=setup(t)
 station.buffer=track
 mowerStation.buffer={duration:190.008}
 const mower={...car,id:'mower-1',mower:true,driver:null}
 const update=(ms,own=null,cars=[mower])=>{
  ctx.currentTime=ms/1000
  sound.update(cars,listener,own,60000+ms,false)
 }
 update(0)
 assert.equal(playing.length,0)
 Object.assign(mower,{driver:'Ana',radioStartedAt:61000})
 update(1050,mower.id)
 const [song]=playing
 assert.equal(song.buffer,mowerStation.buffer)
 assert.equal(song.offset,0)
 assert.ok(song.loop)
 assert.equal(song.loopStart,.1)
 assert.equal(song.loopEnd,189.65)
 const gain=song.output.output,pan=gain.output
 const inside=gain.gain.value
 assert.equal(inside,.56*.76)
 mower.driver='Bea'
 update(2100)
 assert.ok(pan.pan.value>0&&gain.gain.value<inside)
 mower.x=-4
 update(3250)
 assert.ok(pan.pan.value<0)
 mower.driver=null
 update(7000)
 assert.ok(!song.stopped&&gain.gain.value>0)
 mower.x=-43
 update(8000)
 assert.ok(song.stopped)
 mower.x=2
 update(191650)
 assert.equal(playing.length,2)
 assert.ok(Math.abs(playing[1].offset-1.1)<1e-6)
 update(192000,null,[])
 assert.ok(playing.every(n=>n.stopped))
})

test('Cada conductor oye su canción y a pie manda la máquina más cercana, sin mezclar los dos bucles',t=>{
 const {miniStation,mowerStation,ctx,sound,playing,car,listener}=setup(t)
 miniStation.buffer={duration:172.2}
 mowerStation.buffer={duration:190.008}
 const mini={...car,id:'mini-1',mini:true,x:10,radioStartedAt:1000}
 const mower={...car,id:'mower-1',mower:true,x:2,radioStartedAt:4000}
 const check=(own,buffer,offset)=>{
  ctx.currentTime++
  sound.update([mini,mower],listener,own,10000+ctx.currentTime*1000,false)
  const active=playing.filter(s=>!s.stopped)
  assert.equal(active.length,1)
  assert.equal(active[0].buffer,buffer)
  assert.equal(active[0].offset,offset)
 }
 check(mini.id,miniStation.buffer,10)
 check(mower.id,mowerStation.buffer,8)
 check(null,mowerStation.buffer,8)
 mini.x=-1
 check(null,miniStation.buffer,13)
})

test('La mini empieza en cero, sigue al bajar sin motor y se apaga al retirarla',t=>{
 const {station,miniStation,track,ctx,sound,playing,radio,car,listener}=setup(t)
 station.buffer=track
 miniStation.buffer={duration:172.2}
 const mini={...car,id:'mini-1',mini:true,driver:null}
 const songs=()=>playing.filter(n=>n.buffer===miniStation.buffer)
 const update=(cars,driver,ms)=>{
  ctx.currentTime=ms/1000
  sound.update(cars,listener,driver,124000+ms)
 }
 update([mini],null,0)
 assert.equal(playing.length,0)
 update([mini,car],null,500)
 assert.equal(radio().length,1)
 Object.assign(mini,{driver:'Ana',radioStartedAt:125000})
 update([mini,car],mini.id,1075)
 const [song]=songs()
 assert.ok(radio()[0].stopped)
 assert.equal(song.offset,0)
 assert.ok(song.loop)
 assert.equal(song.loopStart,1.05)
 assert.equal(song.loopEnd,169.3)
 assert.equal(radioTitle(miniStation),miniStation.title)
 assert.equal(radioTitle(),station.title)
 const gain=song.output.output.gain,inside=gain.value
 mini.driver=null
 update([mini],null,6000)
 assert.ok(gain.value>0&&gain.value<inside)
 assert.deepEqual(playing.filter(n=>!n.stopped),[song])
 mini.driver='Bea'
 update([mini],mini.id,344000)
 assert.deepEqual(songs(),[song])
 assert.equal(gain.value,inside)
 update([car],car.id,345000)
 assert.ok(song.stopped)
 assert.equal(radio().length,2)
})

test('La mini recupera el punto del bucle tras alejarse o silenciar y cada máquina tiene su propio reloj',t=>{
 const {miniStation,ctx,sound,playing,car,listener}=setup(t)
 miniStation.buffer={duration:172.2}
 const mini={...car,mini:true,driver:null,radioStartedAt:5000}
 const visit=(now,on=true)=>{
  ctx.currentTime=now/1000
  sound.update([mini],listener,null,now,false,on)
 }
 visit(10000)
 assert.equal(playing[0].offset,5)
 mini.x=90
 visit(18000)
 assert.ok(playing[0].stopped)
 mini.x=2
 visit(175300)
 assert.ok(Math.abs(playing[1].offset-2.05)<1e-6)
 visit(179300,false)
 assert.ok(playing[1].stopped)
 visit(344000)
 assert.ok(Math.abs(playing[2].offset-2.5)<1e-6)
 const next={...mini,id:'mini-2',radioStartedAt:345000,driver:'Ana'}
 ctx.currentTime=345
 sound.update([mini,next],listener,next.id,345000,false)
 assert.ok(playing[2].stopped)
 assert.equal(playing[3].offset,0)
 ctx.currentTime++
 sound.update([],listener,null,346000)
 assert.ok(playing.every(n=>n.stopped))
})

test('Si tarda en decodificarse la mini espera al MP3 propio y empieza desde cero',async t=>{
 const {station,miniStation,track,ctx,sound,playing,car,listener}=setup(t)
 station.buffer=track
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
 const mini={...car,mini:true,radioStartedAt:45000}
 sound.update([mini],listener,mini.id,45060,false)
 assert.equal(playing.length,0)
 await tuneRadio(ctx,miniStation)
 assert.equal(fetch.mock.callCount(),1)
 assert.equal(fetch.mock.calls[0].arguments[0],miniStation.url)
 ctx.currentTime=3
 sound.update([mini],listener,mini.id,48060,false)
 assert.equal(playing[0].offset,0)
})

test('Un solo bucle para todos los coches, sincronizado al entrar, salir y volver de pausa',t=>{
 const {station,track,ctx,buses,sound,playing,radio,car,listener}=setup(t)
 station.buffer=track
 const cars=[car,{...car,id:'car2',driver:'Luis',x:-6}]
 sound.update(cars,listener,car.id,275000)
 const [song]=radio()
 assert.equal(radio().length,1)
 assert.ok(song.loop)
 assert.equal(song.offset,24)
 const gain=song.output.output,pan=gain.output,inside=gain.gain.value
 assert.equal(pan.output,buses.radio)
 assert.equal(pan.pan.value,0)
 ctx.currentTime=1
 sound.update(cars,listener,'car2',276000)
 assert.equal(radio().length,1)
 ctx.currentTime=2
 sound.update([car],listener,null,277000)
 assert.ok(gain.gain.value<inside)
 assert.ok(pan.pan.value>0)
 assert.ok(buses.guitar.gain.value<1)
 sound.stop()
 assert.ok(playing.every(n=>n.stopped))
 assert.equal(buses.guitar.gain.value,1)
 sound.update([car],listener,car.id,379000)
 assert.equal(radio().at(-1).offset,2.5)
})

test('El bucle usa la misma duración en dos navegadores con padding MP3 distinto',t=>{
 const {station,ctx,buses,playing}=setup(t)
 station.duration=187.7
 const now=187700*9520000+182201
 for(const duration of [187.744958,187.745]){
  playRadio(ctx,buses.radio,{duration},now)
 }
 assert.deepEqual(playing.map(n=>[n.loopEnd,n.offset]),[[187.7,182.201],[187.7,182.201]])
})

test('El motor cambia de revoluciones y, junto a la radio, de distancia y lado',t=>{
 const {station,track,ctx,buses,sound,playing,radio,car,listener}=setup(t)
 station.buffer=track
 sound.update([car],listener,null,10000)
 const motor=playing[0],engineGain=motor.output,radioGain=radio()[0].output.output
 const idle=motor.playbackRate.value,v=engineGain.gain.value,r=radioGain.gain.value
 assert.ok(idle>0&&v>0&&r>0)
 assert.equal(engineGain.output.output,buses.ambience)
 assert.ok(engineGain.output.pan.value>0)
 car.x=-20;car.speed=10
 ctx.currentTime=2
 sound.update([car],listener,null,12000)
 assert.ok(motor.playbackRate.value>idle)
 assert.ok(engineGain.gain.value<v&&radioGain.gain.value<r)
 assert.ok(engineGain.output.pan.value<0&&radioGain.output.pan.value<0)
 ctx.currentTime=3;car.x=-45
 sound.update([car],listener,null,13000)
 assert.ok(radio()[0].stopped&&!motor.stopped)
 ctx.currentTime=4;car.x=-61
 sound.update([car],listener,null,14000)
 assert.ok(playing.every(n=>n.stopped))
})

test('La explosión apaga tanto el motor como la radio aunque aún figure el conductor',t=>{
 const {station,track,ctx,sound,playing,car,listener}=setup(t)
 station.buffer=track
 car.integrity=10
 sound.update([car],listener,car.id,10000)
 assert.ok(playing.length>0&&playing.every(n=>!n.stopped))
 car.destroyed=true
 ctx.currentTime=1
 sound.update([car],listener,car.id,11000)
 assert.ok(playing.every(n=>n.stopped))
})

test('Casa las Pulgas FM · el turismo y el Vespino comparten la emisión sin decodificar el MP3 entero',t=>{
 const {station,ctx,car,listener,sound,miniStation,playing}=setup(t)
 Object.assign(station,{name:'Casa las Pulgas FM',stream:true,duration:1184,title:'En emisión'})
 const players=[]
 const {Audio,document}=globalThis
 globalThis.document=new EventTarget()
 globalThis.Audio=class{
  paused=true
  constructor(){players.push(this)}
  hasAttribute(key){return key in this}
  removeAttribute(key){delete this[key]}
  async play(){this.paused=false;this.onplaying()}
  pause(){this.paused=true}
  load(){this.currentTime=0}
 }
 t.after(()=>{
  sound.stop()
  if(Audio)globalThis.Audio=Audio
  else delete globalThis.Audio
  if(document)globalThis.document=document
  else delete globalThis.document
 })
 ctx.createMediaElementSource=player=>({connect(out){player.output=out}})
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:false}))
 const moto={...car,id:'vespino',vespino:true}
 const update=(cars,own,ms,enabled=true)=>{
  ctx.currentTime+=1
  sound.update(cars,listener,own,1184000*3456+ms,false,enabled)
 }
 update([car],car.id,9000,false)
 update([{...moto,driver:null}],null,10000)
 assert.equal(players.length,0)
 update([car,moto],car.id,11000)
 const [player]=players
 assert.equal(player.currentTime,11)
 assert.equal(player.src,station.url)
 assert.equal(radioTitle(),'En emisión')
 update([car,moto],moto.id,12000)
 assert.equal(players.length,1)
 const gain=player.output.output.output.gain,inside=gain.value
 update([moto],null,13000)
 assert.ok(gain.value>0&&gain.value<inside)
 sound.stop()
 assert.ok(player.paused&&!player.src)
 update([moto],moto.id,1186450)
 assert.equal(player.currentTime,2.45)
 player.onerror()
 update([moto],moto.id,1187450)
 assert.ok(player.paused)
 assert.equal(radioTitle(),'Sin señal')
 station.retryAt=Date.now()-1
 update([moto],moto.id,1200000)
 assert.equal(player.currentTime,16)
 assert.equal(radioTitle(),'En emisión')
 miniStation.buffer={duration:170}
 update([{...car,mini:true,radioStartedAt:1}],car.id,1201000)
 assert.equal(playing[0].buffer,miniStation.buffer)
 assert.equal(player.output.gain.value,0)
 assert.equal(fetch.mock.callCount(),0)
})

test('El tráfico de la calle comparte la emisora incluso sin otros jugadores',t=>{
 const {station,track,sound,playing,radio,listener}=setup(t)
 station.buffer=track
 sound.update([{id:29,x:-3,z:0,speed:5,car:true}],{...listener,y:35},null,52000)
 assert.equal(radio()[0].offset,52)
 assert.ok(playing[0].output.gain.value>0)
})

test('Sin oyentes o con Radio a cero no hay descarga, y las cargas tardías no arrancan solas',async t=>{
 const {station,track,ctx,sound,playing,radio,car,listener}=setup(t)
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
 sound.update([{...car,driver:null}],listener,null,1000)
 ctx.currentTime=1
 sound.update([{...car,x:85}],listener,null,2000)
 assert.equal(playing.length,0)
 ctx.currentTime=2
 sound.update([car],listener,null,3000,true,false)
 assert.ok(playing.length>0)
 assert.equal(fetch.mock.callCount(),0)
 ctx.currentTime=3
 sound.update([car],listener,null,4000)
 assert.equal(radioTitle(),'Sintonizando…')
 sound.stop()
 await tuneRadio(ctx)
 assert.equal(fetch.mock.callCount(),1)
 assert.equal(station.buffer,track)
 assert.equal(radioTitle(),station.title)
 assert.equal(radio().length,0)
 ctx.currentTime=4
 sound.update([car],listener,null,5000,false,true)
 assert.equal(radio()[0].offset,5)
 assert.equal(playing.filter(n=>!n.stopped).length,1)
})

test('Un fallo del MP3 no interrumpe el motor ni repite la petición en cada fotograma',async t=>{
 const {ctx,sound,playing,radio,car,listener}=setup(t)
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:false,status:404}))
 await tuneRadio(ctx)
 assert.equal(radioTitle(),'Sin señal')
 for(let i=0;i<5;i++){
  ctx.currentTime=i
  sound.update([car],listener,null,10000+i*1000)
 }
 assert.equal(fetch.mock.callCount(),1)
 assert.equal(radio().length,0)
 assert.ok(playing.length>0)
})

test('Montero · ambos ocupantes y un peatón comparten la pista incluso al cambiar de conductor',t=>{
 const {ctx,buses,listener,playing}=setup(t)
 const montero={url:'/paloma.mp3',title:'Una Paloma Blanca',buffer:{duration:173.15},loopStart:.23,duration:173.05}
 const car={id:'montero',montero:true,driver:null,x:4,z:0,speed:0}
 const audio=()=>createCarAudio(ctx,buses,null,{montero})
 const driver=audio(),copilot=audio(),street=audio()
 driver.update([car],listener,null,10000,false,true)
 assert.equal(playing.length,0)
 Object.assign(car,{driver:'a',radioStartedAt:10000})
 ctx.currentTime=.5
 driver.update([car],listener,car.id,10500,false,true)
 ctx.currentTime=5
 copilot.update([car],listener,car.id,15000,false,true)
 street.update([car],listener,null,15000,false,true)
 const [first,second,third]=playing
 assert.equal(first.offset,.5)
 assert.equal(second.offset,5)
 assert.equal(third.offset,5)
 assert.equal(second.output.output.gain.value,first.output.output.gain.value)
 assert.ok(third.output.output.gain.value<first.output.output.gain.value)
 ctx.currentTime=6
 car.driver=null
 copilot.update([car],listener,car.id,16000,true,true)
 assert.equal(playing.length,3)
 assert.ok(!second.stopped)
 car.driver='b'
 ctx.currentTime=7
 copilot.update([car],listener,car.id,17000,false,true)
 assert.equal(playing.length,3)
 assert.equal(second.loopEnd,173.05)
 assert.equal(second.loop,true)
})
