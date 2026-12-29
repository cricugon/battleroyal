const investor='Inversor Misterioso',you='Tú',grocer='Tendero'

// Todas las viviendas, incluido «segundo B», caben en el tiempo de {vivienda}.
function lines(...script){
 let end=0
 return script.map(([actor,text])=>{
  const start=end
  end+=Math.ceil(text.length/5)/2+2.5
  return [start,end,actor,text]
 })
}

export const dialogue={
 intro:lines(
  [investor,'¡Hombre, mi vecino del {vivienda}!\nPrecisamente te iba a llamar.'],
  [you,'¿Ya tiene las llaves?'],
  [investor,'Las del coche, sí. Me acaba de llegar\nun adorno para casa y me hace falta un favor.'],
  [investor,'Me lo han dejado en Súper M.\n¿Me lo subirías en el Ribera granate? Pesa un poco.'],
  [you,'¿Y cómo voy a saber cuál es?'],
  [investor,'Tú abre el maletero.\nEl de la tienda está deseando verte.']
 ),
 load:lines(
  [grocer,'¡Me cago en ti y en el del sombrero!\n¡Toda la mañana con esta mierda en la puerta!'],
  [you,'¿Ese es el adorno?\n¡Si es una esfinge de oro!'],
  [grocer,'¡Y con la pirámide dentro, joder!\nAgarra de ahí, artista.'],
  [grocer,'A la de tres. Una… dos…\n¡Que me pillas los dedos, coño!'],
  [you,'¡Empuje un poco más!'],
  [grocer,'¡Hala, tira! Y dile al faraón\nque a la próxima se lo mando a portes debidos.']
 ),
 offer:lines(
  [investor,'Despacio, despacio…\nCuidado con la nariz, que estas se rompen por ahí.'],
  [you,'¡Agarre usted también!\nQue si me caigo, me quedo yo sin la mía.'],
  [investor,'Muchas gracias, chaval.\nMira qué bien queda entre las palmeras.'],
  [you,'¿Y la obra? Desde que le di las cien monedas\nno he visto moverse ni un ladrillo.'],
  [investor,'Las inversiones del ático van un poco lentas.\nCon 1.000 monedas más podríamos ir mucho más deprisa.'],
  [you,'¿Mil más? ¿Y para su ático?\nA ver si el que le ha pagado la esfinge he sido yo.'],
  [investor,'Vamos a ver. ¿Tú comprarías un piso\nen una casa sin terminar?'],
  [you,'Yo le he reservado uno.'],
  [investor,'Porque tú tienes vista. Los demás quieren verlo.\nEn cuanto enseñe el ático, vendo los que quedan.'],
  [investor,'Y con ese dinero acabamos la obra.\nDime, ¿puedo contar contigo?']
 ),
 accept:lines(
  [you,'Le doy las mil. La próxima vez que me llame,\nquiero que sea por las llaves.'],
  [investor,'Eso está hecho, vecino.\nY las de tu casa te las llevo yo en persona.'],
  [you,'Con que me las baje andando, me conformo.']
 ),
 decline:lines(
  [you,'Con las cien que le di ya tiene bastante.\nSi va con prisas, venda la esfinge.'],
  [investor,'¿Ahora que la tengo aquí arriba?\nAnda, piénsatelo. Ya sabes dónde vivo.']
 )
}

export const duration=phase=>dialogue[phase]?.at(-1)[1]*1000||0
