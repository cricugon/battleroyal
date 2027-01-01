import {navaLimit,navaPlots} from './shared/nava.js'
import {tractors,tools,cereals,fertilizers,stockLimit,orderLimit} from './shared/navaShop.js'
import {yieldQuote} from './shared/navaCrops.js'
import {PEN_PRICE,PIG_PRICE,PIG_LIMIT,PIG_AREA} from './shared/pigCare.js'

const num=n=>n.toLocaleString('es-ES',{useGrouping:'always'})

export function rentGuide(region){
 const garden=region==='vega'
 return `<h3>Cómo funciona el rento</h3>
 <p>En <b>Todos contra todos</b>, abre el tablón de la Secretaría del Ayuntamiento y elige <b>${garden?'Huertas':'La Nava'}</b>. Puedes alquilar <b>sin límite</b> aunque ya tengas dos parcelas en propiedad en esta zona. El rento permite cultivar. No cuenta como compra para misiones ni regalos.</p>
 <p><b>Si eres el dueño</b>, elige una parcela sin anuncio de venta ni cultivos vivos.${garden?' Cierra las regueras y retira todos los muebles.':''} Pulsa <b>Poner a rento</b>. Elige un porcentaje de venta del 0 al 100 % y un fijo diario entre cero y el precio municipal de la parcela. Usa cifras enteras y deja al menos una por encima de cero.</p>
 <p><b>Publicar rento</b> pone en pausa el trabajo en la finca. Mientras nadie haya aceptado la oferta, puedes pulsar <b>Retirar rento</b> para volver a cultivarla.</p>
 <p><b>Para alquilar</b>, busca una oferta, revisa las dos cifras y pulsa <b>Tomar a rento</b>. Solo tú puedes trabajar esa tierra mientras dure el acuerdo. Los dos estáis protegidos dentro de la finca.${garden?' No se pueden colocar muebles. El coto de caza sigue siendo del dueño.':''}</p>
 <p><b>En cada venta</b>, el dueño cobra el porcentaje acordado sobre la cosecha de esa parcela. Si vendes por 200 monedas al 15 %, él cobra 30 y tú recibes 170. El fijo se paga aparte.</p>
 ${garden?'<p>En la tienda verás la comisión antes de vender. Si mezclas frutos iguales, se venden primero los de rento. Conservan sus condiciones al guardarlos en un cobertizo o venderlos después de terminar el contrato.</p>':''}
 <p><b>El fijo se cobra cada 24 horas</b> desde que aceptas, incluso sin conexión o sin cosecha. Si te falta saldo, pagas la primera vez y puedes quedar en negativo. Si cubres la siguiente cuota, vuelves a estar al día. Si te falta saldo <b>dos veces seguidas</b>, no se cobra la segunda y el dueño recupera la parcela y los cultivos sin compensación.</p>
 <p><b>Si pulsas Dejar rento</b> como inquilino, entregas lo que quede en la parcela sin cobrar nada por ello.</p>
 <p><b>Si el dueño pulsa Cancelar rento</b>, debe pagar la semilla y una parte del precio de venta según el avance del cultivo. Sin saldo suficiente, el rento sigue activo. ${garden?'Cuentan los días de crecimiento con riego para el próximo corte. Una lechuga con dos días de los cuatro necesarios supone 6 de semilla y la mitad de 36 de venta, en total 24 monedas.':'Cuenta el tiempo de maduración desde la siembra. A las 9 horas, una cebada de 18 horas lleva la mitad. Al coste de la semilla se suma la mitad de su precio de venta.'}</p>`
}

export function navaManual(){
 const margin=(id,fertilizer)=>num(yieldQuote({area:10000},id,fertilizer).net)
 return `<article class="vgManual" tabindex="0">
 <h3>Del cementerio a la Vega</h3>
 <p>Visita la Vega y ve a la explanada del <b>21 de Cubillico</b>. Completa <b>Por el surco</b> con Jules para viajar a la Nava. En la bajada al cementerio, el ramal derecho te deja elegir entre el secano y el viaje directo a la Vega.</p>
 <p>Desde Robledo, las <b>${navaPlots.length} parcelas</b> quedan a la izquierda tras el campo de prácticas. Hay aparcamiento de Vespinos en ambos extremos. Al otro lado están las naves de Josua y el enlace con la Vega. Puedes regresar por el mismo camino.</p>
 <p>En Todos contra todos, el camino es peligroso. <b>Estás a salvo en las dos naves y en las parcelas que posees o tienes a rento.</b> Aquí no hay animales de caza.</p>
 <p>Cuando vayas por libre, elige <b>Pausa → Volver a Robledo</b> para regresar al camino del cementerio a pie o con tu vehículo.</p>
 ${rentGuide('nava')}
 <h3>Comprar y vender secano</h3>
 <p>Tras la lección de Jules, ve al <b>Ayuntamiento → Secretaría → Tablón → La Nava</b>. Las parcelas miden entre una y dos hectáreas. El Ayuntamiento cobra 1.000 monedas por hectárea. Puedes tener hasta <b>${navaLimit} en propiedad</b>, aparte de las huertas y el solar de Robledo.</p>
 <p>En el mismo tablón puedes comprar a otro jugador o poner precio a tu finca, cambiarlo o retirar la oferta. La tierra sigue siendo tuya hasta que la vendes. El comprador recibe también el cultivo que haya en la finca.</p>
 <h3>Tractores y aperos</h3>
 <p>Jules se queda el tractor de prácticas. En su explanada de Cubillico, junto a la valla, compra y selecciona el tuyo. Todos dan la misma cosecha.</p>
 ${Object.values(tractors).map(t=>`<p><b>${t.name} · ${num(t.price)} monedas</b>. ${t.description}</p>`).join('')}
 <p>En <b>Tractores → Vender</b> puedes devolvérselo a Jules por la mitad del precio de tienda o anunciarlo al precio que quieras en su tablón. Conservas tus aperos y productos.</p>
 <p>Compra los aperos una sola vez. Sirven para todos tus tractores. Para abonar te basta la cuba o el esparcidor según el abono que elijas.</p>
 ${Object.values(tools).map(t=>`<p><b>${t.name} · ${num(t.price)}</b>. ${t.description}</p>`).join('')}
 <h3>Labores y cosecha</h3>
 <p>Al acabar cada labor o vender el grano, sales junto al camino. Desde allí puedes trabajar de nuevo o elegir <b>Volver a Robledo</b> en la ficha de tu parcela. Si te vas mientras trabajan Jules o el tractor automático, seguirás donde estés.</p>
 <p>Compra en casa de Jules semilla y abono suficientes para la superficie de la finca. Puedes pedir hasta ${orderLimit/10000} ha de una vez y guardar hasta ${stockLimit/10000} ha de cada producto. Una hectárea son 10.000 m².</p>
 <p>A pie, en la finca o en su acceso junto al camino, pulsa <b>Trabajar mi parcela</b> o <b>Trabajar a rento</b>. Labra, siembra, abona si quieres antes de que madure y cosecha. El reloj corre desde la siembra incluso si sales del juego. Elige cada labor por separado.</p>
 <p><b>Conducir.</b> Sigue las flechas con los mandos del coche. Los tramos verdes del plano están hechos. Frena y baja para pausar. Para continuar, selecciona la misma labor y el mismo producto. El gasto de reservas se confirma al terminar.</p>
 <p><b>Contratar a Jules.</b> Con el Sierra o el Vega puedes pagarle por cada labor. Revisa primero el jornal. Usa tu equipo y tus productos. Con el Nava la máquina trabaja sola, sin jornales.</p>
 <p><b>Vender a Jules.</b> El grano segado queda en la parcela hasta que elijas venderlo. Jules lo recoge allí y, si hay rento, se reparte la venta. Para empezar otro cultivo, vuelve a labrar.</p>
 <h3>Abono, plazos y beneficios</h3>
 <p>El <b>purín</b> cuesta ${fertilizers.pig.cost} monedas por hectárea y requiere la cuba. La <b>gallinaza</b> cuesta ${fertilizers.poultry.cost} y se aplica con el esparcidor. También puedes producirlos criando gorrinos en la Nava y gallinas en la Vega.</p>
 <p>Beneficio en monedas por hectárea descontando semilla y abono de tienda, antes de jornales y rento. Sin abonar queda la mitad del margen que dejaría el purín.</p>
 <div class="vgTable"><table><thead><tr><th>Cereal</th><th>Semilla</th><th>Plazo</th><th>Con purín</th><th>Con gallinaza</th><th>Sin abono</th></tr></thead><tbody>
 ${Object.entries(cereals).map(([id,c])=>`<tr><td>${c.name}</td><td>${c.seed}</td><td>${c.minutes/60} h</td><td>${margin(id,'pig')}</td><td>${margin(id,'poultry')}</td><td>${margin(id,'none')}</td></tr>`).join('')}
 </tbody></table></div>
 <h3>Los gorrinos de Josua</h3>
 <p>Con una parcela de la Nava <b>en propiedad</b>, entra a pie en las naves y habla con Josua. En <b>A todo cerdo</b> puedes practicar y comprar un corral por ${num(PEN_PRICE)} monedas. Si no aceptas, puedes volver. Una vez comprado, lo conservas aunque vendas la finca.</p>
 <p>Sigue el cartel del pasillo hasta tu corral. Josua vende gorrinos por ${PIG_PRICE} monedas cada uno, hasta ${PIG_LIMIT}. Puedes ver los de otros jugadores, pero solo cuidar los tuyos. Los útiles, el agua y el alimento son gratis.</p>
 <p>Cada día, antes de medianoche en Madrid, <b>echa pienso, retira el estiércol, friega el barro y llena el bebedero</b>. Al completar las cuatro tareas recibes purín para ${num(PIG_AREA/10000)} ha por animal. Si compras más, repite las faenas para los nuevos. Solo producen una vez al día.</p>
 <p>El día que falte algún cuidado no recibirás purín. Tras cuatro días completos seguidos sin atención, los animales mueren.</p>
 </article>`
}

// El índice usa los mismos títulos del manual y no depende de la longitud
// de cada apartado ni de la orientación de la pantalla.
export function fillGuide(body,html){
 body.className='fieldGuide'
 body.innerHTML='<nav aria-label="Índice de la guía"></nav><select aria-label="Apartado de la guía"></select>'+html
 const nav=body.querySelector('nav'),select=body.querySelector('select'),article=body.querySelector('article')
 const titles=[...article.querySelectorAll('h3')]
 const buttons=titles.map((title,i)=>{
  const btn=document.createElement('button')
  btn.textContent=title.textContent
  btn.onclick=()=>jump(i)
  nav.append(btn)
  select.add(new Option(title.textContent,String(i)))
  return btn
 })
 let current=-1
 function mark(i){
  if(current===i)return
  current=i
  select.selectedIndex=i
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 }
 function jump(i){
  article.scrollTop=titles[i].offsetTop-12
  mark(i)
 }
 select.onchange=()=>jump(select.selectedIndex)
 article.onscroll=()=>{
  const end=article.scrollTop+article.clientHeight>=article.scrollHeight-1
  if(end&&current>=0&&titles[current].offsetTop>=article.scrollTop)return
  let i=0
  while(i+1<titles.length&&titles[i+1].offsetTop<=article.scrollTop+20)i++
  mark(i)
 }
 mark(0)
}
