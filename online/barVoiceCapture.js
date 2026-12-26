// Autocontenida para ejecutar la misma captura en AudioWorklet y en los
// navegadores que solo ofrecen ScriptProcessor.
function sampler(rate,emit){
 // Filtro paso bajo a 4,8 kHz con ventana de Hann antes de bajar a 12 kHz.
 // El historial duplicado permite recorrerlo sin saltos al cerrar el anillo.
 const radius=Math.ceil(rate/1500),size=radius*2+2
 const cutoff=Math.min(4800/rate,.45)
 const kernel=Float32Array.from({length:size-1},(_,i)=>{
  const x=(i-radius)*Math.PI
  return x?Math.sin(2*cutoff*x)/x*(.5+.5*Math.cos(x/radius)):2*cutoff
 })
 const history=new Float32Array(size*2)
 let cursor=0,phase=0,frame=new Int16Array(720),n=0,power=0,peak=0,tail=0
 return input=>{
  for(let i=0;i<input.length;i++){
   history[cursor]=history[cursor+size]=input[i]
   if(++cursor===size)cursor=0
   phase+=12000
   while(phase>=rate){
    phase-=rate
    // Interpolar entre instantes contiguos sin redondear el reloj a 44,1 kHz.
    const fraction=phase/12000
    let value=0
    for(let k=0;k<kernel.length;k++){
     const next=history[cursor+k+1]
     value+=kernel[k]*(next+fraction*(history[cursor+k]-next))
    }
    frame[n++]=Math.max(-32768,Math.min(32767,Math.round(value*32768)))
    peak=Math.max(peak,Math.abs(value))
    power+=value*value
    if(n===720){
     // Admitir ataques cortos y conservar 180 ms tras la última sílaba.
     if(power>=720*.0035**2||peak>=.025)tail=4
     if(tail){
      tail--
      emit(frame)
      frame=new Int16Array(720)
     }
     n=power=peak=0
    }
   }
  }
 }
}

const modules=new WeakMap()
async function install(ctx){
 const code=`
  const sampler=${sampler}
  registerProcessor('voice-capture',class extends AudioWorkletProcessor {
   constructor(){
    super()
    this.feed=sampler(sampleRate,frame=>this.port.postMessage(frame,[frame.buffer]))
    this.port.onmessage=()=>{this.feed=null}
   }
   process(inputs){
    if(!this.feed)return false
    if(inputs[0][0])this.feed(inputs[0][0])
    return true
   }
  })`
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 try{await ctx.audioWorklet.addModule(url)}
 finally{URL.revokeObjectURL(url)}
}

export function captureFrames(ctx,media,emit,onError){
 let source,node,stopped=false
 function release(){
  source?.disconnect()
  if(node?.port){
   node.onprocessorerror=node.port.onmessage=null
   node.port.postMessage('stop')
   node.port.close()
  }else if(node)node.onaudioprocess=null
  node?.disconnect()
  source=node=null
 }
 function stop(){
  stopped=true
  release()
 }
 function deliver(frame){
  if(!stopped)emit(frame)
 }
 function fallback(){
  if(stopped)return
  release()
  try{
   const feed=sampler(ctx.sampleRate,deliver)
   source=ctx.createMediaStreamSource(media)
   node=ctx.createScriptProcessor(1024,1,1)
   node.onaudioprocess=e=>feed(e.inputBuffer.getChannelData(0))
   source.connect(node)
   // ScriptProcessor necesita una salida conectada. Se deja siempre a cero.
   node.connect(ctx.destination)
  }catch(error){
   stop()
   onError?.(error)
  }
 }
 async function start(){
  if(!ctx.audioWorklet||typeof AudioWorkletNode!=='function')return fallback()
  if(!modules.has(ctx))modules.set(ctx,install(ctx))
  await modules.get(ctx)
  if(stopped)return
  node=new AudioWorkletNode(ctx,'voice-capture',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'})
  node.port.onmessage=e=>deliver(e.data)
  node.onprocessorerror=fallback
  source=ctx.createMediaStreamSource(media)
  source.connect(node)
 }
 start().catch(fallback)
 return stop
}
