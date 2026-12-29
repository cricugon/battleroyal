import {condition,huntShare,illegalGame,specialGame} from './hunting.js'

// El que trae la pieza a Huertas no tiene por qué ser quien disparó.
export function hunterRemark(animal,previous,random=Math.random,seller){
 const {species,size,points,value:{whole,hide,meat,trophy}}=animal
 const net=value=>value-huntShare(value,animal.coto,seller)
 const price=net(whole)
 const deer=species==='deer',state=condition(animal),lines=[]
 if(illegalGame(animal)){
  const speciesLine=species==='lynx'?'¡Un lince! Y yo con los prismáticos\nsin ver más que conejos.':'¡Un buitre! Recógele las alas,\nque se me ve desde el cuartel.'
  const money=(animal.damage?'Así de tocao, ':'Toma, ')+price+' monedas.\nY por lo que más quieras, ¡chsss!'
  return previous===speciesLine?money:previous===money||random()<.5?speciesLine:money
 }
 if(state==='Intacto'){
  lines.push(
   deer?'¡Qué limpio viene el venao!\nDa gloria pasarle la mano por el lomo.'
       :'Mira qué piel trae el jabalí.\n¡Pa hacerme un chaleco de los buenos!',
   '¡Así me gustan a mí, de un tiro!\nNi en los libros salen tan limpios.',
   `Una pieza así vale más entera.\nToma, ${price} monedas y tan amigos.`
  )
  if(price===200)lines.push('¡Doscientas monedas! Me dejas tieso\ny más contento que unas pascuas.')
  if(size>=1.15)lines.push('¡Qué pedazo de bicho y qué bien viene!\nVoy a tener que ensanchar la puerta.')
  if(size<=.92)lines.push('Es menudo, pero mira qué tiro.\n¡Ni un remiendo le hace falta a la piel!')
 }else if(state==='Herido'){
  lines.push(
   deer?'El venao viene tocao. ¡Qué lástima!\nCon lo fino que tiene el pelo…'
       :'Este jabalí viene tocao, ¿eh?\nLa carne pa las gachas sigue valiendo.',
   'Mira aquí, debajo del pelo.\n¡Ay, lo que cuesta un tiro de más!',
   `Con esa herida se queda en ${price} monedas.\nA mí también me duele, criatura.`
  )
 }else{
  lines.push(
   deer?'¡Madre mía, el pobre venao!\nSi me descuido, veo el cuartel a través.'
       :'¿Esto es un jabalí o una criba?\n¡Si por aquí se cuelan los garbanzos!',
   'Con esta piel hago yo un colador.\nY todavía se me cuelan los fideos.',
   `Tan castigao, ${price} monedas.\n¡Y porque me puede el vicio, que si no…!`
  )
  if(size>=1.15)lines.push('¡Con el porte que tiene este animal!\nY la piel hecha un mapa, qué pena.')
 }
 if(state!=='Intacto'){
  if(deer&&!points)lines.push('Sin cuernas y con la piel tocá…\nMenos mal que me gustan los guisos.')
  else if(deer)lines.push(`La piel, regular. Pero esas ${points*2} puntas\nme van a lucir en la cochera.`)
  else if(points>=3)lines.push('¡Qué navajas! Menos mal que el tiro\nha perdonao los colmillos.')
  else lines.push('Con la piel tocá y esos colmillos\nchiquitines, poco te puedo dar.')
 }else if(deer){
  if(!points)lines.push('Sin cuernas. ¿Y ahora qué hago yo\ntoda la tarde sin contar puntas?')
  else if(points===6)lines.push('¡Seis y seis, como don Eustaquio!\nCalla, que las voy a contar otra vez.')
  else if(points===1)lines.push('Una punta en cada lao. Pues mira,\n¡ya sé dónde colgar los prismáticos!')
  else lines.push(`Salen ${points*2} puntas. Cuando llegue al bar\nya serán ${points*2+2}, que nos conocemos.`)
 }else if(points>=3){
  lines.push('¡Mira qué navajas gasta el tío!\nCon esos colmillos pelo yo las patatas.')
 }else{
  lines.push('Los colmillos son chiquitines.\nPa un llavero del Montero me apañan.')
 }
 if(specialGame(animal))lines.push(deer?
  '¡Doce en cada asta! Espera, que voy\na por papel, que me faltan dedos.':
  '¡Aparta esas navajas, que me dejas\nla camisa de cuadros sin botones!')
 if(net(hide)+net(meat)+net(trophy)>price)lines.push('Pa otra vez, una así, a trozos.\nEn la tienda le sacas más que aquí.')
 const choices=lines.filter(line=>line!==previous)
 return choices[Math.floor(random()*choices.length)]
}
