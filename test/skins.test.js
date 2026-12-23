import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {io} from 'socket.io-client'
import {MongoClient} from 'mongodb'
import {ITEMS} from '../shared/catalog.js'
import {getSkin,SKINS,TIERS,WEAPONS,validLoadout} from '../shared/skins.js'
import {boxWeights,drawReward,eligiblePlayers,setupRewards} from '../server/rewards.js'
import {createService} from '../dist/service.mjs'
import {Match} from '../dist/match.mjs'

test('Cada arma tiene los cinco niveles y sus propios acabados',()=>{
 const weapons=Object.keys(ITEMS).filter(k=>ITEMS[k].type==='weapon')
 assert.deepEqual(new Set(WEAPONS),new Set(weapons))
 assert.equal(new Set(SKINS.map(s=>s.id)).size,360)
 for(const weapon of weapons){
  for(const [tier] of TIERS.entries()){
   const pool=SKINS.filter(s=>s.weapon===weapon&&s.tier===tier)
   assert.equal(pool.length,12)
   for(const s of pool){
    assert.equal(getSkin(s.id),s)
    assert.ok(validLoadout({[weapon]:s.id}))
    assert.equal(s.colors.length,3)
    assert.ok(s.colors.every(color=>/^#[0-9a-f]{6}$/.test(color)))
   }
  }
 }
 for(const v of [null,[],1,{smg:'pistol-gold'},{pistol:'gold'},{pistol:1},{any:'__proto__'}]){
  assert.ok(!validLoadout(v))
 }
})

test('Sin dos jugadores conectados en cada equipo no hay sorteo',()=>{
 const all=['red','blue','red','blue','red'].map(team=>({team,connected:true}))
 for(let n=0;n<4;n++)assert.equal(eligiblePlayers({players:all.slice(0,n)}).length,0)
 assert.equal(eligiblePlayers({players:all}).length,5)
 all[4].connected=false
 assert.equal(eligiblePlayers({players:all}).length,4)
 all[1].connected=false
 assert.equal(eligiblePlayers({players:all}).length,0)
 all[4].connected=true
 assert.equal(eligiblePlayers({players:all}).length,0)
})

test('El resultado, las bajas y la eficacia mejoran las probabilidades, con tope de 0,50 % de legendaria',()=>{
 const weights=(kills,deaths,winner)=>boxWeights({team:'blue',kills,deaths},winner)
 const rarePlus=w=>w.slice(2).reduce((a,b)=>a+b,0)
 const values=[weights(0,0,'red'),weights(0,0,null),weights(0,0,'blue'),weights(8,10,'blue'),weights(8,2,'blue'),weights(95,0,'blue')]
 for(const [i,w] of values.entries()){
  assert.equal(w.reduce((a,b)=>a+b),10000)
  assert.ok(w.every(n=>Number.isInteger(n)&&n>0))
  if(i)assert.ok(rarePlus(w)>rarePlus(values[i-1]))
 }
 assert.equal(values[0][4],10)
 assert.equal(values.at(-1)[4],50)
})

test('El premio coincide con el nivel de la caja y admite repetir el mismo acabado',()=>{
 const player={team:'red',kills:4,deaths:3},weights=boxWeights(player,'red')
 let roll=0
 for(const [tier,w] of weights.entries()){
  const pool=SKINS.filter(s=>s.tier===tier)
  const random=n=>n===10000?roll:n-1
  const prize=drawReward(player,'red',random)
  assert.equal(prize.tier,tier)
  assert.equal(prize.skinId,pool.at(-1).id)
  assert.equal(prize.odds[tier],w/100)
  roll+=w-1
  const repeat=drawReward(player,'red',random)
  assert.equal(repeat.skinId,prize.skinId)
  assert.equal(getSkin(repeat.skinId).tier,tier)
  roll++
 }
})

test('Un arma soltada cambia al acabado de quien la recoge y conserva su munición',()=>{
 const m=new Match({crowd:false})
 m.loot.clear()
 m.spawns=[m.spawns[0]]
 const a=m.join({id:'a',name:'Ana',equippedSkins:{rifle:'rifle-gold'}})
 const b=m.join({id:'b',name:'Berta',equippedSkins:{rifle:'rifle-olive'}})
 const c=m.join({id:'c',name:'Carla'})
 m.addLoot(a,'rifle',1,21)
 for(const [p,expected] of [[a,'rifle-gold'],[b,'rifle-olive'],[c,undefined],[a,'rifle-gold']]){
  const [loot]=m.listLoot()
  assert.ok(!loot.skin)
  m.action(p,{type:'pickup',id:loot.id,skin:'rifle-midas'})
  assert.equal(m.publicState(p).weaponSkin,expected)
  assert.equal(m.privateState(p).weapons[p.slot].skin,expected)
  assert.equal(p.weapons[p.slot].mag,21)
  m.action(p,{type:'drop',slot:p.slot})
 }
})

const uri=process.env.MONGO_TEST_URI
test('Duelo 2 contra 2, persistencia, reentrada, control de propiedad y aplicación automática en los dos modos online',{
 skip:!uri&&'Requiere MongoDB de prueba.',timeout:30000
},async t=>{
 const database='skins_'+randomUUID().replaceAll('-','')
 const svc=await createService({uri,database})
 const sockets=[]
 t.after(async()=>{
  for(const s of sockets)s.disconnect()
  await svc.close()
  const cleaner=new MongoClient(uri)
  try{await cleaner.db(database).dropDatabase()}finally{await cleaner.close()}
 })
 svc.server.listen(0,'127.0.0.1')
 await once(svc.server,'listening')
 const url='http://127.0.0.1:'+svc.server.address().port
 async function api(endpoint,cookie='',data,status=200){
  const res=await fetch(url+'/api/'+endpoint,{method:data?'POST':'GET',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(data)})
  assert.equal(res.status,status,endpoint)
  return {...await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]}
 }
 async function connect(account,mode='duel',duelId,event=duelId?'duel:result':mode==='public'?'welcome':'duel:queue'){
  const s=account.socket=io(url,{auth:{mode,duelId},forceNew:true,reconnection:false,autoConnect:false,
   transports:['websocket'],extraHeaders:{Cookie:account.cookie}})
  sockets.push(s)
  const response=once(s,event)
  s.connect()
  const [data]=await response
  if(event==='duel:queue'){
   const ready=new Promise(resolve=>{
    const handler=q=>{
     if(q.players.some(p=>p.id===account.user.id&&p.ready)){
      s.off('duel:queue',handler)
      resolve()
     }
    }
    s.on('duel:queue',handler)
   })
   s.emit('duel:ready')
   await ready
  }
  return data
 }
 async function start(group){
  for(const acc of group)await connect(acc)
  const welcomes=Promise.all(group.map(p=>once(p.socket,'welcome')))
  group[0].socket.emit('duel:start')
  const [[{duel}]]=await welcomes
  return svc.duels.get(duel.id)
 }
 async function finish(room,group){
  const promise=Promise.all(group.map(p=>once(p.socket,'duel:result').then(([data])=>data)))
  room.endsAt=Date.now()-1
  return promise
 }
 const players=[]
 const avatar={body:0,hair:2,hairColor:3,skin:3,outfit:5,glasses:1}
 for(let i=0;i<4;i++){
  const credentials={name:'Jugador'+i,password:randomUUID()}
  const acc=await api('register','',{...credentials,ownedSkins:['pistol-gold'],equippedSkins:{pistol:'pistol-gold'},coins:2000,skinCounts:{'pistol-gold':10}},201)
  assert.ok(!acc.user.ownedSkins&&!acc.user.equippedSkins&&!acc.user.coins&&!acc.user.skinCounts)
  players.push({...acc,credentials})
 }
 const [a,b]=players
 await api('avatar',a.cookie,{avatar,equippedSkins:{pistol:'pistol-gold'}},403)
 await api('avatar',a.cookie,{avatar,equippedSkins:{pistol:'sniper-gold'}},400)
 const room=await start(players)
 const me=room.match.players.get(a.user.id)
 const target=room.match.online.find(p=>p.team!==me.team)
 me.kills=9
 for(let i=0;i<6;i++){
  if(target.dead)room.match.spawn(target)
  Object.assign(target,{x:me.x,y:me.y,z:me.z})
  room.match.eliminate(target,me,'pistol',me.life)
 }
 let collected
 do{
  const [state]=await once(a.socket,'state')
  collected=state.me.coins
 }while(collected===0)
 assert.equal(collected,6)
 assert.equal((await api('me',a.cookie)).user.coins??0,0)
 // Un participante que sale al menú y vuelve cuenta una sola vez
 // para el mínimo de jugadores, el reparto de premios y el historial.
 const closed=once(b.socket,'disconnect')
 b.socket.emit('leave')
 await closed
 assert.equal(room.match.coins.active,false)
 const back=await connect(b,'duel',room.id,'welcome')
 assert.equal(back.me.coinsActive,true)
 assert.equal(back.duel.id,room.id)
 const results=await finish(room,players)
 assert.equal(results[0].players.length,4)
 assert.equal((await api('history',b.cookie)).matches.length,1)
 for(const [i,result] of results.entries()){
  const {reward}=result
  assert.ok(reward)
  assert.equal(getSkin(reward.skinId).tier,reward.tier)
  assert.deepEqual(result.players,results[0].players)
  assert.ok(result.players.every(p=>!p.reward&&!p.ownedSkins&&!('coins' in p)&&!('collected' in p)))
  const self=result.players.find(p=>p.id===players[i].user.id)
  const team=self.team===me.team?2:1
  const medals=self.id===me.id?['streak','ratio','survivor','kills']:self.id===target.id?[]:['survivor']
  assert.equal(self.bestStreak,i===0?6:0)
  assert.deepEqual(self.awards,{team,medals,total:team+medals.length})
  assert.deepEqual(reward.awards,self.awards)
  const {user}=await api('me',players[i].cookie)
  const won=self.team===me.team
  const xp=i===0?115:won?80:20
  assert.equal(reward.xp.earned,xp)
  assert.equal(user.xp,xp)
  assert.equal(user.level,won?2:1)
  assert.deepEqual(user.ownedSkins,[...new Set(won?['pistol-clay',reward.skinId]:[reward.skinId])])
  const same=won&&reward.skinId==='pistol-clay'
  assert.equal(reward.duplicate,same)
  assert.equal(user.skinCounts[reward.skinId],same?2:1)
  assert.equal(reward.copies,same?2:1)
  assert.equal(reward.collected,i===0?6:0)
  assert.equal(reward.coins,reward.collected+self.awards.total)
  assert.equal(user.coins,reward.coins)
 }
 const reward=results[0].reward
 assert.equal(reward.odds[4],.5)
 assert.deepEqual(await connect(a,'duel',room.id),results[0])
 assert.deepEqual(await setupRewards(svc.db)(room.id,me,me.team,6),reward)
 assert.equal((await api('me',a.cookie)).user.coins,12)
 const {matches}=await api('history',a.cookie)
 const {match}=await api('history/'+matches[0].id,a.cookie)
 assert.deepEqual(match.reward,reward)
 assert.deepEqual(match.ranking,results[0].players.map(({id,name,team,kills,deaths,awards,bestStreak})=>({
  name,team,kills,deaths,awards,bestStreak,self:id===me.id
 })))
 const skin=getSkin(reward.skinId),loadout={[skin.weapon]:skin.id}
 const owned=[...new Set(['pistol-clay',skin.id])]
 const other=SKINS.find(s=>s.weapon===skin.weapon&&!owned.includes(s.id))
 await api('avatar',a.cookie,{avatar,equippedSkins:{[skin.weapon]:other.id}},403)
 const skinsOnly=await api('avatar',a.cookie,{equippedSkins:loadout})
 assert.deepEqual(skinsOnly.user.equippedSkins,loadout)
 assert.equal(skinsOnly.user.avatar,undefined)
 const {user}=await api('avatar',a.cookie,{avatar,equippedSkins:loadout})
 assert.deepEqual(user.equippedSkins,loadout)
 assert.deepEqual(user.ownedSkins,owned)
 // El formato antiguo del vestuario conserva las armas.
 assert.deepEqual((await api('avatar',a.cookie,avatar)).user.equippedSkins,loadout)
 const login=await api('login','',a.credentials)
 assert.deepEqual(login.user.equippedSkins,loadout)
 a.cookie=login.cookie
 await connect(a,'public')
 await connect(b,'public')
 const inspect=m=>{
  const p=m.players.get(a.user.id)
  p.weapons[0]={id:skin.weapon,mag:3}
  p.weapons[1]={id:WEAPONS.find(k=>k!==skin.weapon),mag:5}
  assert.equal(m.privateState(p).weapons[0].skin,skin.id)
  assert.equal(m.publicState(p).weaponSkin,skin.id)
  assert.ok(!('ownedSkins' in m.publicState(p)))
  m.action(p,{type:'equip',slot:1})
  assert.equal(m.publicState(p).weaponSkin,undefined)
  m.action(p,{type:'equip',slot:0})
  assert.equal(m.publicState(p).weaponSkin,skin.id)
 }
 inspect(svc.match)
 // Ignore snapshots queued before the equipment change.
 let observed
 do{
  const [state]=await once(b.socket,'state')
  observed=state.players.find(p=>p.id===a.user.id)
 }while(!observed?.weapon)
 assert.equal(observed.weaponSkin,skin.id)
 // Las 12 del primer duelo y la primera entrada en Todos contra todos.
 await svc.match.publicCoins.flush()
 const balance=reward.coins+1
 assert.equal((await api('me',a.cookie)).user.coins,balance)
 for(const p of [a,b]){
  const end=once(p.socket,'disconnect')
  p.socket.emit('leave')
  await end
 }
 const again=await start(players)
 inspect(again.match)
 assert.equal(again.match.players.get(a.user.id).coins,0)
 again.match.players.get(a.user.id).coins=11
 const gone=once(players[3].socket,'disconnect')
 players[3].socket.emit('leave')
 await gone
 for(const result of await finish(again,players.slice(0,3))){
  assert.ok(!result.reward)
  assert.ok(result.players.every(p=>!p.awards))
 }
 const reset=await api('avatar',a.cookie,{equippedSkins:{}})
 assert.deepEqual(reset.user.avatar,avatar)
 assert.deepEqual(reset.user.equippedSkins,{})
 assert.deepEqual(reset.user.ownedSkins,owned)
 assert.equal(reset.user.xp,115)
 assert.equal(reset.user.coins,balance)
 const bought=await api('shop',a.cookie,{version:0,tier:0,orderId:randomUUID().replaceAll('-','')})
 assert.equal(bought.user.coins,balance-6)
 assert.equal(getSkin(bought.reward.skinId).tier,0)
 assert.equal(Object.values(bought.user.skinCounts).reduce((a,b)=>a+b),3)
})
