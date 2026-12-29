import {existsSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {MongoClient} from 'mongodb'
import {readRestartNotice,setRestartNotice} from '../server/restartNotice.js'

async function run(command){
 if(!['activar','desactivar','estado'].includes(command)){
  console.error('Uso: npm run aviso -- activar | desactivar | estado')
  process.exitCode=2
  return
 }
 if(existsSync('.env'))process.loadEnvFile('.env')
 const {MONGODB_URI,MONGODB_DB}=process.env
 if(!MONGODB_URI){
  console.error('Falta MONGODB_URI. Usa la configuración del servidor en el entorno o en .env.')
  process.exitCode=1
  return
 }
 const client=new MongoClient(MONGODB_URI,{serverSelectionTimeoutMS:8000,maxPoolSize:1})
 try{
  await client.connect()
  const db=client.db(MONGODB_DB||undefined)
  const report=state=>console.log('Aviso de reinicio '+(state.active?'ACTIVADO':'DESACTIVADO')+
   (state.seenAt?' · confirmado por el servidor.':' · sin confirmación en directo.'))
  if(command==='estado')return report(await readRestartNotice(db))
  // Evitar crear una colección si la configuración apunta a una base vacía.
  if(!await db.listCollections({name:'users'},{nameOnly:true,authorizedCollections:true}).hasNext()){
   console.error('No se encuentra la base del juego. Comprueba MONGODB_URI y MONGODB_DB.')
   process.exitCode=1
   return
  }
  const change=await setRestartNotice(db,command==='activar')
  const limit=Date.now()+5000
  for(;;){
   const current=await readRestartNotice(db)
   if(current.revision!==change.revision||current.active!==change.active){
    console.error('La orden cambió durante la comprobación. Revisa el estado del aviso.')
    process.exitCode=1
    return
   }
   if(current.seenAt||Date.now()>=limit)return report(current)
   await wait(350)
  }
 }finally{
  await client.close()
 }
}

run(process.argv[2]).catch(error=>{
 // Ningún error de conexión debe revelar la URI o sus credenciales.
 console.error('No se pudo comprobar el aviso de reinicio.',error.name)
 process.exitCode=1
})
