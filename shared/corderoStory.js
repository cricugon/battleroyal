// Tiempos en segundos. Dejar margen al último fotograma tras los 89,234 s de música.
export const partySeconds=90
export const handoffSeconds=8
export const TITLE='Un cordero para San Antonio'
const delivery=[0,9,'Fabio','¡Nene, qué pinta tiene esa sartén!\nYa tenemos comida para San Antonio.']
export const dialogue={
 intro:[
  [0,8,'Fabio','¡Nene! Menos mal.\n¿Te acuerdas del lío de los músicos?'],
  [8,15,'Tú','¿Otra vez tiraos en la Venta?'],
  [15,25,'Fabio','Peor. Es la comida popular de San Antonio\ny estamos sin carne. ¡Ni una tajá!'],
  [25,31,'Tú','¿Y qué quieres que haga yo, Fabio?'],
  [31,40,'Fabio','Consígueme un cordero como sea.\nHay varios pastores. Alguno te presta.'],
  [40,46,'Tú','¿Prestao? ¿Y luego qué le devuelvo?'],
  [46,55,'Fabio','Coge la pickup. Pasao el cementerio,\na la izquierda hay un rebaño.']
 ],
 stop:[
  [0,8,'Guardia','¡Alto! El de la pickup.\n¿Cuántos lleva hoy en la caja?'],
  [8,16,'Guardia pelirrojo','Uno. Cuatro patas y sin cinturón.\n¿También viene a cantar?'],
  [16,25,'Tú','Me manda el alcalde.\nEs pa la comida de San Antonio, que vamos tarde.'],
  [25,32,'Guardia','¿Otra vez? Pues la multa,\na nombre de Fabio.'],
  [32,40,'Guardia pelirrojo','Tome y siga. Que a por la próxima\noveja venga él.']
 ],
 thanks:[
  delivery,
  [9,17,'Fabio','¡La primera tapa pa ti!\nEntra, que ya toca la charanga.'],
  [17,25,'Fabio','¡Dile al teniente y al alguacil\nque las mesas son pa comer!']
 ],
 fined:[
  delivery,
  [9,15,'Tú','Toma, Fabio. Esto también es pa ti.'],
  [15,23,'Fabio','¿Una multa a mi nombre? ¡Si no he salido\nde la pista!'],
  [23,32,'Fabio','De las veinte te descuento diez\npa pagar la multa. ¡Vaya jornalito!'],
  [32,41,'Fabio','¡Entra al bar! El teniente y el alguacil\nestán encima de las mesas.']
 ]
}
const soloFine=dialogue.fined.slice()
soloFine[3]=[23,32,'Fabio','Ya me toca pagarla a mí.\n¡Vaya forma de estrenar las fiestas!']
export function sceneLines(m){
 if(m.phase==='thanks'&&m.fined)return m.individual?soloFine:dialogue.fined
 return dialogue[m.phase]
}
export function sceneSeconds(m){
 if(m.phase==='party')return partySeconds
 if(m.phase==='handoff')return handoffSeconds
 return sceneLines(m).at(-1)[1]
}
