import {questions,answers} from './shared/wine.js'
import {bartenderName} from './shared/barNuevo.js'
import {answers as flour} from './shared/harinaStory.js'

const placard=`
 <section class="jobAnswers" role="group" aria-labelledby="answerQuestion" hidden>
  <div><b></b><span></span></div>
  <h2 id="answerQuestion"></h2>
  <nav aria-label="Elige tu respuesta"></nav>
 </section>`

export function missionAnswers(root,send){
 root.insertAdjacentHTML('beforeend',placard)
 const panel=root.querySelector('.jobAnswers'),list=panel.querySelector('nav')
 let quiz,kind,buttons=[]
 function answer(index){
  if(panel.hidden)return
  if(kind==='harina')send('harinaAnswer',{index})
  else send('wineAnswer',{quiz,index})
 }
 function show(m,playing){
  const patrol=m?.kind==='harina'
  if(!playing||m?.phase!=='choice'||(!patrol&&m.kind!=='wine')){
   if(!panel.hidden)panel.hidden=true
   return
  }
  if(!panel.hidden&&kind===m.kind&&m.quiz===quiz)return
  kind=m.kind
  panel.id=kind+'Choice'
  panel.querySelector('b').textContent=patrol?'Guardia Civil':bartenderName
  quiz=m.quiz
  panel.hidden=false
  panel.querySelector('span').textContent=patrol?'Alcaraz · N-322':'Pregunta '+(quiz+1)+' de '+questions.length
  panel.querySelector('h2').textContent=patrol?'¿Adónde va con tanta prisa?':questions[quiz]
  const options=patrol?flour:answers[quiz]
  const order=patrol?[0,1,2]:quiz===0?[1,0,2]:quiz===1?[0,1]:[1,0]
  buttons=order.map((index,j)=>{
   const b=document.createElement('button'),n=document.createElement('kbd')
   b.type='button'
   n.textContent=String(j+1)
   b.append(n,options[index])
   b.onclick=()=>answer(index)
   return b
  })
  list.replaceChildren(...buttons)
  buttons[0].focus({preventScroll:true})
 }
 function key(e){
  if(panel.hidden)return false
  e.preventDefault()
  if(e.repeat)return true
  const i=Math.max(0,buttons.indexOf(document.activeElement)),code=e.code
  if(/^Digit[123]$/.test(code))buttons[Number(code.at(-1))-1]?.click()
  else if(code==='Enter'||code==='NumpadEnter')buttons[i].click()
  else if(code.startsWith('Arrow')||code==='Tab'){
   const prev=code==='ArrowUp'||code==='ArrowLeft'||code==='Tab'&&e.shiftKey
   buttons[(i+(prev?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true})
  }
  return true
 }
 return {show,key}
}
