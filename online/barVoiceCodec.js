import {captureFrames} from './barVoiceCapture.js'

// IMA ADPCM mono. Cada bloque lleva el estado anterior a su primera muestra
// para poder reproducir el siguiente aunque la red descarte uno entero.
const steps=[
 7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,
 97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,
 658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,
 3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,
 13899,15289,16818,18500,20350,22385,24623,27086,29794,32767
]
const changes=[-1,-1,-1,-1,2,4,6,8]
function advance(state,code){
 const step=steps[state.index]
 let delta=step>>3
 if(code&4)delta+=step
 if(code&2)delta+=step>>1
 if(code&1)delta+=step>>2
 state.sample=Math.max(-32768,Math.min(32767,state.sample+(code&8?-delta:delta)))
 state.index=Math.max(0,Math.min(88,state.index+changes[code&7]))
}

export function captureVoice(ctx,media,send,onError){
 const state={sample:0,index:32}
 return captureFrames(ctx,media,samples=>{
  const bytes=new Uint8Array(364)
  new DataView(bytes.buffer).setInt16(0,state.sample,true)
  bytes[2]=state.index
  for(let i=0;i<samples.length;i++){
   const step=steps[state.index]
   let diff=samples[i]-state.sample,code=diff<0?8:0
   diff=Math.abs(diff)
   if(diff>=step){code|=4;diff-=step}
   if(diff>=step>>1){code|=2;diff-=step>>1}
   if(diff>=step>>2)code|=1
   advance(state,code)
   bytes[4+(i>>1)]|=code<<((i&1)*4)
  }
  send(bytes.buffer)
 },onError)
}

export function decodeVoice(data){
 if(data?.byteLength!==364)return null
 const bytes=ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset,364):
  data instanceof ArrayBuffer?new Uint8Array(data):null
 if(!bytes||bytes[2]>88||bytes[3]!==0)return null
 const state={sample:new DataView(bytes.buffer,bytes.byteOffset).getInt16(0,true),index:bytes[2]}
 const samples=new Float32Array(720)
 for(let i=0;i<samples.length;i++){
  const code=(bytes[4+(i>>1)]>>((i&1)*4))&15
  advance(state,code)
  samples[i]=state.sample/32768
 }
 return samples
}
