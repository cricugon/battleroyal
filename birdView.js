import {createBirdField,createBirdScene} from './birdScene.js'
import {beacon} from './mowingField.js'
import {START,LESSON} from './shared/birdSite.js'
import {TITLE,REACH,atAxel,distance,freeCages,isBirdRun,isFilm,near,usable,describe,canFreeBird,BIRD_FLIGHT_MS} from './shared/birds.js'
import {spotFor} from './shared/birdGround.js'
import {lines} from './shared/birdDialogue.js'
import {birdWait} from './shared/birdSales.js'
import {hasHenRequirements} from './shared/henLesson.js'

const seconds=(s,now)=>Math.ceil((s.readyAt-now)/1000)+' s'
const action=(title,line,prompt,details)=>({near:true,title,line,prompt,details,action:details?'birdAct':null})

function lesson(p,m,now){
 const back=m.phase==='return',waiting=m.phase==='wait'
 const target=back?START:LESSON,close=near(p,target)
 const goal=back?'Vuelve al árbol de Axel.':waiting?'Ha picado un jilguero. Vuelve al palo.':'Ve al claro junto a la charca.'
 const prompt=back?'Entregar el jilguero':waiting?'Guardar en la jaula':'Colocar palo con cebo'
 const range=close?'':'  '+Math.round(distance(p,target))+' m'
 if(waiting&&now<m.readyAt)return action(TITLE,'Espera a que pique el jilguero · '+seconds(m,now)+range)
 const instruction=back?'Axel te espera junto al árbol.':waiting?'¡Ha picado! Guarda el jilguero.':'Usa el palo que te ha prestado Axel.'
 return action(TITLE,close?instruction:goal+range,prompt,close?{op:'lesson',phase:m.phase}:null)
}

export function createBirdView(scene,driverModel){
 const field=createBirdField(scene),halo=beacon()
 scene.add(halo.group,halo.diamond)
 let movie
 function hide(){
  halo.group.visible=halo.diamond.visible=false
  movie?.hide()
  field.hide()
 }
 function paint(p,m,playing,serverNow){
  const now=p.birdClock??serverNow,solo=p.birdClock!=null
  if(p.birdFlights?.length&&p.birdFlights.some(f=>now-f.since>=BIRD_FLIGHT_MS)){
   p.birdFlights=p.birdFlights.filter(f=>now-f.since<BIRD_FLIGHT_MS)
  }
  const run=isBirdRun(m),gear=p.birdGear,first=gear?.birds[0]
  let sticks=p.birdSticks??[]
  const pins=[]
  p.birdMarker=null
  p.birdPins=pins
  halo.group.visible=halo.diamond.visible=false
  if(run&&isFilm(m)){
   field.hide()
   movie??=createBirdScene(scene,driverModel)
   const age=Math.max(0,(now-m.since)/1000)
   return {film:true,title:m.kind==='birdSale'?'Axel · '+m.bird.name:TITLE,where:'Parque de Angelón',
    view:movie.update(m,age),row:lines(m).find(([a,b])=>age>=a&&age<b)}
  }
  movie?.hide()
  const waiting=run&&m.phase==='wait'
  const tree=!m&&p.crayfishDone
  const wait=tree&&p.birdsDone&&birdWait(p,now)
  const woodFirst=wait&&!p.woodDone&&!p.woodSaving
  // El árbol tiene un solo halo. Tras el curso se vende desde el menú.
  const yardFirst=tree&&hasHenRequirements(p)&&(p.woodSaving||p.hensDone||wait)
  if(run||tree&&!p.birdsPending&&!woodFirst&&!yardFirst&&(!p.birdsDone||first)){
   const point=tree||m.phase==='return'?START:LESSON
   const busy=tree?wait||!first&&p.birdsBusy:waiting&&now<m.readyAt
   const kind=busy?'busy':tree?first?'return':'start':point===START?'return':'load'
   const offer=solo?'Axel · Entregar aves':'Axel · Vender aves'
   const label=wait||(tree?first?offer:busy?'Axel ocupado':TITLE:point===START?'Volver con Axel':'Palo con cebo')
   p.birdMarker={...point,kind,label,mission:'birds'}
   const range=distance(p,point)
   if(range<105){
    halo.group.visible=halo.diamond.visible=true
    halo.update(point,kind,now,REACH)
    // De cerca, despejar la rama y evitar que el halo tape a Axel.
    const scale=Math.min(1,.5+Math.max(0,range-2)*.12)
    halo.diamond.scale.set(scale,1.5*scale,scale)
    halo.group.scale.y*=scale
   }
  }
  if(!m&&p.birdsDone)for(const s of sticks){
   if(s.mine||s.loot)pins.push({x:s.x,z:s.z,id:s.id,kind:now>=s.readyAt?'birdReady':'birdWait'})
  }
  if(waiting)sticks=[...sticks,{...LESSON,id:'lesson',since:m.since,readyAt:m.readyAt,bird:m.bird}]
  // El comprador sigue en la rama aunque no lleves aves o estés de paso
  // en otra misión. En El rey del río ya acompaña al jugador.
  const perched=run?m.phase==='return':tree||p.birdsDone&&m?.kind!=='crayfish'&&m?.kind!=='wood'&&m?.kind!=='hens'
  field.update(p,sticks,now,perched,waiting)
  if(run)return lesson(p,m,now)
  if(m||!playing||p.birdsPending)return
  if(atAxel(p)){
   if(yardFirst)return
   if(wait)return action('Venta de aves',wait)
   if(first)return action('Axel · '+gear.birds.length+(gear.birds.length===1?' ave':' aves'),describe(first)+(solo?'':' · '+first.price+' monedas'),
    solo?'Entregar a Axel':'Vender a Axel',{op:'sell',id:first.id})
   if(p.birdsDone)return
   if(p.birdsBusy)return action(TITLE,'Axel está enseñando a otro jugador.')
   return action(TITLE,'¡Chis, chis! Axel te llama desde el árbol.','Hablar con Axel',{op:'start'})
  }
  if(!p.birdsDone||!gear)return
  const placed=sticks.filter(s=>s.mine).length
  const s=sticks.filter(s=>(s.mine||s.loot)&&near(p,s)).sort((a,b)=>distance(a,p)-distance(b,p))[0]
  if(s){
   const title=s.loot?'Palo abandonado':'Palo con cebo'
   if(s.busy)return action(title,'Guardando…')
   if(now<s.readyAt)return action(title,'Espera a que pique un pájaro · '+seconds(s,now))
   if(!usable(p,gear,s,placed,now))return action(title,'Necesitas una jaula libre.')
   const offer=action(title,s.bird?describe(s.bird)+(solo?'':' · '+s.bird.price+' monedas'):'Ha picado un pájaro.',
    'Guardar en jaula',{op:'take',id:s.id})
   if(canFreeBird(p,s,now))offer.freeBird=true
   return offer
  }
  if(!p.birdBlocked&&gear.bait&&freeCages(gear,placed)>0&&spotFor(p,sticks)){
   return {...action(TITLE,'Coloca un palo en tierra libre.','Palo con cebo · '+gear.bait,{op:'place'}),compact:true}
  }
 }
 return {paint,hide}
}
