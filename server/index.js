import {createService} from './service.js'
const port=Number(process.env.PORT||3000)
let svc
for(let n=0;n<6;n++){
 try{svc=await createService();break}
 catch(err){
  console.error('Comprueba MongoDB y MONGODB_URI.',err.name)
  if(n===5)process.exit(1)
  await new Promise(resolve=>setTimeout(resolve,2400))
 }
}
svc.server.listen(port,process.env.HOST||'0.0.0.0',()=>console.log('Robledo en línea · puerto '+port))
let closing=false
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{
 if(closing)return
 closing=true;await svc.close()
})
