// Versión negociada al abrir el socket. Cambiarla si cambia el orden de los bits.
export const FRAME_VERSION=1
const fields=['x','y','z','yaw','pitch','jump','shield','speed','steer','posture',
 'backSlope','vault','gap','ledge','vx','vy','vz','reload','respawn','uav']

// Los valores numéricos viajan con la precisión original. El primer entero
// indica qué campos siguen, en orden. No dependen del movimiento anterior.
export function describe(row,inherit){
 const base={},motion=[0]
 for(const key in row){
  if(row[key]===undefined||inherit&&row[key]===inherit[key])continue
  if(!fields.includes(key))base[key]=row[key]
 }
 for(let i=0;i<fields.length;i++){
  const key=fields[i],value=row[key]
  if(value===undefined||inherit&&value===inherit[key])continue
  motion[0]|=1<<i
  motion.push(value)
 }
 // Comparar por contenido también detecta cambios in situ de mochila y armas.
 return {base,signature:JSON.stringify(base),motion}
}

export function describeRoom({players,support}){
 const rows=players.map(p=>describe(p))
 // El duelo sin apoyos es el caso habitual.
 const empty=support&&!support.dogs.length&&!support.packs.length&&!support.strikes.length&&!support.fallen.length
 return {rows,players,support:empty?0:support}
}

// Cada conexión conserva sus propias firmas. La base 0 es privada, la 1
// corresponde a Echato y las siguientes a los jugadores por orden de sala.
// Solo las tramas que cambian bases necesitan entrega fiable y ordenada.
export function encodeFrame(signatures,room,me,{echato,echatoRadar}={}){
 let changes
 function row(index,part){
  if(signatures[index]!==part.signature){
   signatures[index]=part.signature
   changes??={}
   changes[index]=part.base
  }
  return part.motion
 }
 const i=room.players.findIndex(p=>p.id===me.id)
 const p=room.rows.map((part,j)=>row(j+2,part))
 const m=row(0,describe(me,room.players[i]))
 const e=echato&&row(1,describe(echato))
 signatures.length=p.length+2
 return {i,p,m,e,r:echatoRadar&&[echatoRadar.x,echatoRadar.z],s:room.support,b:changes}
}

function restore(target,motion){
 for(let mask=motion[0],i=0,j=1;mask;i++,mask>>>=1){
  if(mask&1)target[fields[i]]=motion[j++]
 }
 return target
}

export function decodeFrame(bases,frame){
 if(!frame.p)return frame // Servidor anterior o conexión sin negociación.
 if(frame.b)for(const index in frame.b)bases[index]=frame.b[index]
 bases.length=frame.p.length+2
 // Cada muestra tiene objetos propios. La repetición conserva los anteriores.
 const players=frame.p.map((motion,j)=>restore({...bases[j+2]},motion))
 const me=restore({...players[frame.i],...bases[0]},frame.m)
 const data={me,players}
 if(frame.e)data.echato=restore({...bases[1]},frame.e)
 if(frame.r)data.echatoRadar={x:frame.r[0],z:frame.r[1]}
 if(frame.s!==undefined)data.support=frame.s===0?{strikes:[],packs:[],dogs:[],fallen:[]}:frame.s
 return data
}
