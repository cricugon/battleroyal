import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient,ObjectId} from 'mongodb'
import {createService} from '../dist/service.mjs'
import {setupRewards} from '../server/rewards.js'
import {MAX_LEVEL,MAX_XP,xpForLevel,levelForXp,duelExperience,levelRewards,skinLevel,
 requiredLevel,avatarLevel,unlockedRewards} from '../shared/levels.js'
import {AVATAR_LIMITS} from '../shared/avatar.js'
import {getSkin} from '../shared/skins.js'
import {furniture} from '../shared/furniture.js'

const uri=process.env.MONGO_TEST_URI
const integration={skip:!uri&&'Requiere MongoDB de prueba.',timeout:30000}
const player={team:'red',kills:5,deaths:5}

test('La curva tiene 99 ascensos cada vez más caros y 1.000 victorias de referencia',()=>{
 assert.equal(levelForXp(),1)
 assert.equal(xpForLevel(1),0)
 assert.equal(xpForLevel(MAX_LEVEL),MAX_XP)
 let cost=0
 for(let n=2;n<=100;n++){
  const threshold=xpForLevel(n),difference=threshold-xpForLevel(n-1)
  assert.ok(difference>cost)
  assert.equal(levelForXp(threshold-1),n-1)
  assert.equal(levelForXp(threshold),n)
  cost=difference
 }
 let total=0
 for(let i=1;i<=1000;i++){
  const xp=duelExperience(player,'red',total)
  total=xp.total
  assert.equal(xp.earned,100)
  if(i===1)assert.equal(xp.level,2)
  if(i<1000)assert.ok(xp.level<100)
 }
 assert.equal(levelForXp(total),100)
 assert.equal(duelExperience(player,'red',total).earned,0)
 assert.equal(duelExperience(player,'red',MAX_XP-2).earned,2)
})

test('La experiencia separa equipo y rendimiento, con tope de bajas',()=>{
 for(const [winner,team] of [['red',80],[null,40],['blue',20]]){
  const result=duelExperience(player,winner)
  assert.equal(result.team,team)
  assert.equal(result.individual,20)
  assert.equal(result.earned,team+20)
 }
 for(const [kills,deaths,individual] of [[0,0,0],[1,2,3],[2,1,11],[10,14,30],[99,0,35]]){
  assert.equal(duelExperience({...player,kills,deaths},'red').individual,individual)
 }
})

test('Cada ascenso da un acabado distinto por orden de rareza y los accesorios tienen nivel',()=>{
 const skins=new Set(),gear=new Set()
 let tier=0
 for(let n=2;n<=MAX_LEVEL;n++){
  const [weapon,...extras]=levelRewards(n)
  const skin=getSkin(weapon.id)
  assert.equal(weapon.field,'skin')
  assert.equal(skinLevel(skin.id),n)
  assert.ok(skin.tier>=tier)
  tier=skin.tier
  skins.add(skin.id)
  for(const {field,index} of extras){
   if(field==='furniture')continue
   assert.ok(index<AVATAR_LIMITS[field])
   assert.equal(requiredLevel(field,index),n)
   assert.equal(avatarLevel({[field]:index}),n)
   gear.add(field+index)
  }
 }
 assert.equal(skins.size,99)
 assert.equal(tier,4)
 assert.equal(gear.size,17)
 for(const [field,first] of Object.entries({outfit:8,glasses:4,hat:1})){
  for(let i=0;i<AVATAR_LIMITS[field];i++)assert.equal(requiredLevel(field,i)===1,i<first)
 }
 assert.equal(avatarLevel({outfit:15,hat:4,glasses:4}),100)
 assert.deepEqual(levelRewards(101),[])
})

test('Mi progreso · cada receta aparece en el nivel de la mesa y se anuncia al subir',()=>{
 const recipes=rows=>rows.filter(r=>r.field==='furniture').map(r=>r.id)
 const seen=[]
 for(let n=1;n<=MAX_LEVEL;n++){
  const ids=recipes(levelRewards(n))
  for(const id of ids)assert.equal(furniture[id].level,n)
  seen.push(...ids)
 }
 assert.deepEqual(seen.sort(),Object.keys(furniture).sort())
 assert.ok(recipes(levelRewards(1)).includes('shed'))
 for(const id of ['rack','armory'])assert.ok(recipes(unlockedRewards({from:6,level:7})).includes(id))
 assert.deepEqual(recipes(unlockedRewards({from:11,level:12})),['coop'])
 assert.ok(recipes(unlockedRewards({from:13,level:15})).includes('cabin'))
 assert.deepEqual(recipes(unlockedRewards({from:15,level:16})),['table','shelf','showcase'])
 assert.deepEqual(recipes(unlockedRewards({from:16,level:17})),['bed','sofa'])
 assert.deepEqual(recipes(unlockedRewards({from:17,level:18})),['aviary'])
 assert.deepEqual(unlockedRewards({from:7,level:7}),[])
})

test('Un duelo puede cruzar dos niveles sin duplicar la experiencia al reintentarlo',integration,async t=>{
 const mongo=new MongoClient(uri)
 const db=mongo.db('niveles_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await mongo.close()}})
 const users=db.collection('users'),_id=new ObjectId(),account={...player,id:_id.toHexString()}
 const grant=setupRewards(db)
 await users.insertOne({_id,xp:50,ownedSkins:['pistol-clay']})
 const results=await Promise.all(Array.from({length:6},()=>grant('doble',account,'red')))
 for(const result of results)assert.deepEqual(result,results[0])
 const {xp,skinId}=results[0]
 assert.deepEqual(xp,{from:1,level:3,total:150,earned:100,team:80,individual:20})
 assert.deepEqual(unlockedRewards(xp),[...levelRewards(2),...levelRewards(3)])
 const saved=await users.findOne({_id})
 assert.equal(saved.xp,150)
 assert.equal(saved.skinCounts['pistol-clay'],2+Number(skinId==='pistol-clay'))
 assert.equal(saved.skinCounts['smg-olive'],1+Number(skinId==='smg-olive'))
 assert.equal(Object.values(saved.skinCounts).reduce((a,b)=>a+b),4)
 await users.updateOne({_id},{$set:{xp:MAX_XP-1}})
 const last=await grant('final',account,'red')
 assert.equal(last.xp.earned,1)
 assert.ok((await users.findOne({_id})).ownedSkins.includes('rifle-gold'))
 assert.equal((await grant('otro',account,'red')).xp.earned,0)
})

test('El nivel del servidor protege el vestuario al registrar, editar y volver a entrar',integration,async t=>{
 const database='avatar_nivel_'+randomUUID().replaceAll('-','')
 const svc=await createService({uri,database})
 t.after(async()=>{
  await svc.close()
  const mongo=new MongoClient(uri)
  try{await mongo.db(database).dropDatabase()}finally{await mongo.close()}
 })
 svc.server.listen(0,'127.0.0.1')
 await once(svc.server,'listening')
 const url='http://127.0.0.1:'+svc.server.address().port+'/api/'
 let cookie=''
 const credentials={name:'Niveles',password:randomUUID()}
 async function request(path,data,status=200){
  const res=await fetch(url+path,{method:data?'POST':'GET',headers:{cookie,'content-type':'application/json'},
   body:JSON.stringify(data)})
  assert.equal(res.status,status,path)
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  return (await res.json()).user
 }
 const avatar={body:0,hair:1,skin:3,hairColor:5,outfit:0,glasses:0}
 await request('register',{...credentials,avatar:{...avatar,hat:1},xp:MAX_XP},403)
 const user=await request('register',{...credentials,xp:MAX_XP,level:100},201)
 assert.equal(user.level,1)
 assert.equal(user.xp,0)
 const users=svc.db.collection('users'),_id=new ObjectId(user.id)
 await users.updateOne({_id},{$unset:{xp:1}})
 assert.equal((await request('me')).level,1)
 await request('avatar',{...avatar,outfit:8},403)
 await request('avatar',{avatar:{...avatar,hat:1},equippedSkins:{}},403)
 await request('avatar',{...avatar,glasses:4},403)
 const award=setupRewards(svc.db)
 const first=await award('uno',{...player,id:user.id},'red')
 assert.equal(first.xp.level,2)
 await request('avatar',{equippedSkins:{pistol:'pistol-clay'}})
 await request('avatar',{...avatar,hat:1},403)
 await award('dos',{...player,id:user.id},'red')
 const saved=await request('avatar',{...avatar,hat:1})
 assert.equal(saved.level,3)
 assert.equal(saved.avatar.hat,1)
 const full={...avatar,outfit:15,glasses:7,hat:5}
 await users.updateOne({_id},{$set:{xp:MAX_XP-1}})
 await request('avatar',full,403)
 await award('ultimo',{...player,id:user.id},'red')
 await request('avatar',{avatar:full,equippedSkins:{rifle:'rifle-gold'}})
 const loggedIn=await request('login',credentials)
 assert.deepEqual(loggedIn.avatar,full)
 assert.equal(loggedIn.level,100)
 assert.equal(loggedIn.xp,MAX_XP)
})
