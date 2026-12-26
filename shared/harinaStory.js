export const TITLE='Harina de otro costal'
export const REWARD=20
export const answers=['Voy al cortijo de Fabio.','Le llevo al cura harina para las hostias.','Soy sobrino de Antoñito.']
export const suspicion='Verás tú la harina esta…\n¿Y por qué en bolsas de deporte?'
const dialogue={
 intro:[
  [0,9,'Cura','Hijo, me he quedado sin harina.\n¿Y ahora cómo hago las hostias?'],
  [9,15,'Tú','Le bajo un paquete del Súper M.'],
  [15,25,'Cura','¡Que no vale cualquier harina!\nLa mejor la tienen en Povedilla.'],
  [25,34,'Cura','Ve a la parroquia. Las mujeres\nya te tienen el encargo listo.'],
  [34,42,'Cura','Te presto mi Cupra, el negro de ahí fuera.\n¡Y con juicio!']
 ],
 load:[
  [0,8,'Pilar','¿Vienes de Robledo, hijo?\nRosario, trae la otra bolsa.'],
  [8,16,'Rosario','¡Ay, qué peso! Que no diga el cura\nque le escatimamos.'],
  [16,23,'Pilar','¡Hala, ve con Dios!\nDale recuerdos de las dos.']
 ],
 stop:[
  [0,8,'Guardia','¡Alto! A usted le conozco yo.\nVenía un poco fuerte, ¿eh?'],
  [8,16,'Guardia pelirrojo','Ya decía yo que me sonaba esa cara.\n¡Cómo corre ese Cupra!'],
  [16,24,'Guardia','Vaya abriendo el maletero.\n¿Adónde va con tanta prisa?']
 ],
 cortijo:[
  [0,5,'Tú',answers[0]],
  [5,14,'Guardia','¡Ah, al cortijo! Deje el maletero.\nA pasarlo bien y con precaución.']
 ],
 inspect:[
  [0,7,'Tú',answers[1]],
  [7,14,'Guardia','¿Harina? ¡Abra el maletero ahora mismo!'],
  [14,22,'Guardia pelirrojo','¡Dos bolsas de deporte!\nVamos a ver qué lleva aquí…'],
  [22,30,'Guardia','¡Madre de Dios! ¿Y todo este polvo blanco\nes para el cura?'],
  [30,37,'Tú','Por favor, pruébenlo.\n¡Que es harina!'],
  [37,46,'Guardia pelirrojo','¡Coño, si es harina de verdad!\nHala, continúe. Y más despacio.']
 ],
 finish:[
  [0,6,'Cura','Dame una, hijo. Yo te ayudo.'],
  [6,12,'Tú','¿Y tanta harina para qué?'],
  [12,21,'Cura','Mira. Harina de trigo, agua\ny a remover bien en la olla.'],
  [21,29,'Cura','A la plancha. Bien finitas.\n¿Ves cómo salen las obleas?'],
  [29,37,'Tú','¡Anda, si eran para hacer hostias\nde verdad!'],
  [37,46,'Cura','Esta ya está consagrada.\nQue Dios te bendiga, hijo.']
 ]
}
const nephew=[
 [0,5,'Tú',answers[2]],
 [5,14,'Guardia','¿Dónde va? Ya lo han dicho veinte.\n¡Y ni se parece! Abra atrás.'],
 ...dialogue.inspect.slice(2)
]
export const sceneLines=m=>m.phase==='inspect'&&m.nephew?nephew:dialogue[m.phase]
export const isFilm=phase=>phase==='choice'||Object.hasOwn(dialogue,phase)
