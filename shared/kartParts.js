// Un repuesto por posición. Los del kart de regalo se pueden volver a
// montar gratis. Los cambios se suman en puntos porcentuales sobre la
// configuración de serie, así que el orden de las compras no afecta al motor.
export const attributes={
 speed:'Punta',accel:'Aceleración',brake:'Frenada',grip:'Agarre',turn:'Giro',stability:'Estabilidad'
}
export const slots={
 engine:'Motor',ratio:'Desarrollo',brakes:'Frenos',tire:'Neumáticos',steering:'Dirección',
 wing:'Alerón',side:'Protecciones',nose:'Morro',rim:'Llantas',wheel:'Volante',
 paint:'Carrocería',accent:'Detalles',livery:'Gráficos',plate:'Dorsal'
}
export const parts=[]
export const defaults={}
function add(slot,name,price,delta={},data={}){
 // Estos índices se guardan en la cuenta y en cada vuelta. Añadir siempre
 // las variantes nuevas al final de su grupo para conservar los montajes.
 const variant=parts.filter(p=>p.slot===slot).length
 const id=slot+'-'+variant
 if(!price)defaults[slot]=id
 parts.push({id,slot,variant,name,price,delta,...data})
}
add('engine','Motor de serie',0)
add('engine','Cilindro de bajos',350,{accel:8,speed:-4})
add('engine','Escape de expansión',520,{speed:8,accel:-6})
add('engine','Volante de inercia',670,{stability:11,accel:-5,turn:-1})
add('engine','Kit de competición',1000,{speed:7,accel:8,stability:-11,brake:-4})
add('ratio','Corona de 80 dientes',0)
add('ratio','Corta · 88 dientes',260,{accel:11,speed:-8})
add('ratio','Larga · 74 dientes',320,{speed:10,accel:-9})
add('ratio','Salida lanzada · 71',460,{speed:14,accel:-15})
add('brakes','Disco macizo',0)
add('brakes','Pastillas blandas',280,{brake:7,grip:-3})
add('brakes','Disco ventilado',480,{brake:10,accel:-3,turn:-2})
add('brakes','Pinzas de cuatro pistones',790,{brake:15,stability:-6,turn:-3})
add('tire','Mixto',0)
add('tire','Liso blando',350,{grip:8,speed:-3})
add('tire','Baja resistencia',450,{speed:6,grip:-6})
add('tire','Semislick direccional',620,{grip:5,turn:5,stability:-5})
add('tire','Trasero ancho',820,{grip:9,stability:6,turn:-7,accel:-3})
add('steering','Eje neutro',0)
add('steering','Convergencia cerrada',280,{stability:7,turn:-5})
add('steering','Avance deportivo',475,{turn:9,brake:-3,stability:-3})
add('steering','Manguetas de carrera',700,{turn:14,grip:-4,stability:-6})

add('wing','Sin alerón',0)
add('wing','Labio bajo',240,{stability:4,speed:-2})
add('wing','Ala simple',490,{grip:4,stability:6,speed:-5})
add('wing','Biplano',950,{stability:12,grip:6,speed:-8,turn:-3})
add('side','Pontones de serie',0)
add('side','Barras tubulares',210,{accel:5,stability:-3})
add('side','Pontones reforzados',430,{stability:8,accel:-4})
add('side','Perfil de carbono',860,{turn:6,accel:3,stability:-5})
add('nose','Carenado clásico',0)
add('nose','Defensa de acero',290,{stability:5,turn:-4})
add('nose','Cuña baja',510,{speed:4,turn:-3})
add('nose','Doble aleta',700,{turn:6,grip:4,speed:-4,accel:-2})
add('rim','Plata · 5 radios',0,{},{color:0xc2cbda,spokes:5})
add('rim','Grafito · 3 radios',230,{accel:3,grip:-2},{color:0x495162,spokes:3})
add('rim','Bronce · 7 radios',370,{grip:4,accel:-2},{color:0xec9c3d,spokes:7})
add('rim','Blanco · 6 radios',450,{turn:3,brake:-2},{color:0xf4f1de,spokes:6})
add('rim','Titanio · 8 radios',690,{brake:4,stability:-2},{color:0x8db8c8,spokes:8})
add('wheel','Aro de fábrica',0)
add('wheel','Rally · Alcántara',310,{stability:5,turn:-4})
add('wheel','Fórmula · Recortado',480,{turn:6,stability:-4})
add('wheel','Sprint · Compacto',595,{turn:8,grip:-4})

// Pintura y dorsales se eligen por gusto. Los efectos de la carrocería
// proceden del perfil, las protecciones y la carga del alerón.
for(const [i,[name,color]] of [
 ['Azul García',0x1265e5],['Rojo cereza',0xe62431],['Blanco marfil',0xfff6df],
 ['Verde botella',0x008965],['Amarillo sol',0xffce14],['Naranja fuego',0xff620c],
 ['Lila del campo',0x945ce8],['Negro ónice',0x222632],['Rosa fucsia',0xf71f89],
 ['Azul hielo',0x66e4ff],['Granate',0x980b3e],['Verde ácido',0xa2e82b],
 ['Bronce',0xc57a49],['Gris acero',0x8897ab],['Turquesa',0x00d3bf],['Azul noche',0x192f67]
].entries()){
 add('paint',name,i?150+50*Math.floor(i/4):0,{},{color})
 add('accent',name,i===4?0:100,{},{color})
}
add('livery','Rayo',0)
add('livery','Doble franja',160)
add('livery','Bandera a cuadros',290)
add('livery','Flechas',220)
add('livery','Liso',100)
for(const number of ['01','03','05','07','08','10','11','12','14','16','17','22','23','27','33','46','55','63','69','77','88','93','95','99']){
 add('plate','Dorsal '+number,number==='01'?0:100,{},{number})
}

const byId=new Map(parts.map(p=>[p.id,p]))
export function kartPart(id){return byId.get(id)}
export function installed(equipped={},slot){
 const part=kartPart(equipped?.[slot])
 return part?.slot===slot?part:kartPart(defaults[slot])
}
export function kartStats(equipped={}){
 const totals=Object.fromEntries(Object.keys(attributes).map(k=>[k,0]))
 for(const slot of Object.keys(slots)){
  for(const [key,n] of Object.entries(installed(equipped,slot).delta))totals[key]+=n
 }
 for(const key in totals)totals[key]=1+totals[key]/100
 return totals
}
