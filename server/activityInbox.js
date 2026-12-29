// Canal de una sola dirección. La conexión nunca da de alta ni prolonga
// una partida. Solo recibe avisos mientras siguen llegando sus latidos.
export function setupActivityInbox(app,auth,online){
 const streams=new Set()
 let closing=false
 const ready=res=>!res.destroyed&&!res.writableEnded&&!res.writableNeedDrain
 const keepAlive=setInterval(()=>{
  for(const res of streams)if(ready(res))res.write(': ping\n\n')
 },20000).unref()
 function stop(res){
  if(!res.destroyed&&!res.writableEnded)res.end('event: stop\ndata: {}\n\n')
 }
 app.get('/api/activity/inbox',async(req,res)=>{
  res.set('Cache-Control','private, no-store, no-transform')
  if(req.method!=='GET'||closing)return res.sendStatus(204)
  const {session}=req.query
  if(typeof session!=='string'||!session||session.length>64)return res.sendStatus(400)
  const key=auth.sessionKey(req),user=key&&await auth.identify(req)
  if(res.destroyed)return
  if(!user)return res.sendStatus(401)
  if(closing)return res.sendStatus(204)
  const release=online.attachInbox(user.id,key,session,{
   send(offer){
    if(!ready(res))return false
    res.write('data: '+JSON.stringify(offer)+'\n\n')
    return true
   },
   close:()=>stop(res)
  })
  // El estado 204 también impide la reconexión automática de EventSource.
  if(!release)return res.sendStatus(204)
  res.set({'Content-Type':'text/event-stream; charset=utf-8','X-Accel-Buffering':'no'})
  streams.add(res)
  res.once('close',()=>{release();streams.delete(res)})
  res.on('error',()=>res.destroy())
  res.write(': listo\n\n')
 })
 return ()=>{
  closing=true
  clearInterval(keepAlive)
  for(const res of streams)stop(res)
 }
}
