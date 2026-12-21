import {radioTitle,radioMuted} from './sound.js'

// Both game modes share one prompt and dashboard. The left stick remains
// available for steering while the other thumb brakes or opens the door.
export function carHud(toggle,send=()=>{}){
 const get=id=>document.getElementById(id)
 get('hud').insertAdjacentHTML('beforeend',`
  <button id="getIn" hidden aria-keyshortcuts="C">
   <kbd>C</kbd><svg viewBox="0 0 28 24" aria-hidden="true"><path d="M4 10 7 4h14l3 6M2 9l2 1h20l2-1M4 10l-1 3v6h22v-6l-1-3M5 19v2m18-2v2M6 14h3m10 0h3m-10 2h4"/></svg>Conducir
  </button>
  <div id="cockpit" hidden>
   <div class="instruments">
    <div class="velocity"><strong id="speed">0</strong><span>KM/H</span><b id="gear">N</b></div>
    <div class="speedTrack"><i id="speedBar"></i></div>
    <div class="station"><svg viewBox="0 0 22 18" aria-hidden="true"><path d="M2 7v4m4-8v12m5-14v16m5-12v8m4-6v4"/></svg>Radio Robledo</div>
    <div id="track"></div>
   </div>
   <div class="carButtons">
    <button id="brake" aria-keyshortcuts="Space"><kbd>Espacio</kbd> Frenar</button>
    <button id="getOut" aria-keyshortcuts="C"><kbd>C</kbd> Bajar</button>
   </div>
  </div>`)
 const cockpit=get('cockpit'),prompt=get('getIn'),brake=get('brake')
 const speed=get('speed'),gear=get('gear'),bar=get('speedBar'),title=get('track')
 let braking=false,previous=-1
 prompt.onclick=get('getOut').onclick=toggle
 brake.onpointerdown=e=>{
  brake.setPointerCapture(e.pointerId)
  braking=true;send()
 }
 function release(){
  if(braking){braking=false;send()}
 }
 brake.onlostpointercapture=release
 function paint(car,available){
  if(prompt.hidden===!!available)prompt.hidden=!available
  if(cockpit.hidden===!!car){
   cockpit.hidden=!car
   document.body.classList.toggle('driving',!!car)
   if(!car)release()
  }
  if(!car)return
  const n=Math.round(Math.abs(car.speed)*3.6)
  if(previous!==n){
   speed.textContent=n
   bar.style.transform='scaleX('+n/60+')'
   previous=n
  }
  const direction=n?car.speed>0?'D':'R':'N'
  if(gear.textContent!==direction)gear.textContent=direction
  const track=radioMuted()?'Silenciada':radioTitle()
  if(title.textContent!==track)title.textContent=track
 }
 return {paint,release,get braking(){return braking}}
}
