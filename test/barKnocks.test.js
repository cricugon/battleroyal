import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group} from 'three'
import {impactMs,knockMs,scoldMs} from '../shared/boardKnocks.js'
import {BoardKnocks} from '../server/boardKnocks.js'
import {boardSeats} from '../shared/boardTable.js'
import {bartenderName} from '../shared/barNuevo.js'
import {boardPunch} from '../barPunch.js'
import {createBoardReaction} from '../barKnockView.js'

test('Los golpes recientes se acumulan aunque cambie la silla y la bronca sube de tono sin cortar frases',()=>{
 const series=interval=>{
  const table=new BoardKnocks()
  for(let i=0;i<5;i++)table.add(i%4,i*interval)
  return table.snapshot(4*interval+impactMs+2350)
 }
 const rapid=series(900),sparse=series(4800),slow=series(16000)
 assert.ok(rapid.anger>sparse.anger&&sparse.anger>slow.anger)
 assert.deepEqual([rapid,sparse,slow].map(v=>v.reply.tier),[2,1,0])
 const table=new BoardKnocks()
 table.add(0,0)
 const first=table.snapshot(impactMs)
 table.add(1,knockMs)
 assert.equal(table.snapshot(1800).reply.text,first.reply.text)
 const reply=table.snapshot(3100).reply
 assert.notEqual(reply.text,first.reply.text)
 assert.equal(reply.tier,1)
 assert.equal(table.snapshot(knockMs+impactMs+scoldMs),undefined)
 const together=new BoardKnocks()
 for(let i=0;i<4;i++)together.add(i,i*90)
 assert.equal(together.snapshot(impactMs).reply.at,impactMs)
 assert.equal(together.snapshot(impactMs).reply.tier,2)
})

test('El puño se alza, toca la mesa al sonar, rebota y se recoge en el tiempo de una animación',()=>{
 const p={board:{knocks:{hands:[500,null,null,null]}}}
 const pose=age=>{p.boardNow=500+age;return boardPunch(p,0)}
 assert.equal(pose(-1),undefined)
 assert.equal(boardPunch(p,1),undefined)
 const rise=pose(185),hit=pose(impactMs),bounce=pose(365)
 assert.ok(rise.y>hit.y+.29&&bounce.y>hit.y+.04)
 assert.ok(hit.z>rise.z+.06&&Math.abs(hit.x-rise.x)<.03)
 assert.ok(Math.abs(hit.y-.049-.767)<.002)
 assert.equal(pose(knockMs),undefined)
})

test('Una sola escucha por golpe, con el mismo Tabernero en la partida y al mirar desde el bar',t=>{
 const document=globalThis.document
 const text={},panel={dataset:{},querySelector:()=>text,setAttribute(){}}
 globalThis.document={createElement:()=>panel}
 t.after(()=>{if(document)globalThis.document=document;else delete globalThis.document})
 const host=()=>({append(el){el.parentNode=this},querySelector(){}})
 const hud=host(),menu=host(),scene=new Scene(),actor=new Group()
 actor.name=bartenderName
 scene.add(actor)
 const table=new BoardKnocks(),played=[]
 const p={...boardSeats[1],boardSeat:1,board:{}}
 const view=createBoardReaction(p,hud,menu,scene,(d,count)=>played.push([d,count]))
 function draw(now){
  p.boardNow=now
  p.board.knocks=table.snapshot(now)
  view.paint(true)
 }
 menu.open=true
 table.add(1,0)
 draw(160)
 const glove=scene.getObjectByName('closed-hand')
 const height=glove.position.y
 assert.deepEqual(played,[])
 draw(impactMs)
 draw(impactMs+10)
 assert.ok(glove.position.y<height)
 assert.deepEqual(played,[[0,1]])
 assert.equal(panel.parentNode,menu)
 assert.ok(!panel.hidden&&actor.userData.scold.anger>0)
 const line=text.textContent
 menu.open=false
 delete p.boardSeat
 draw(800)
 assert.ok(!glove.parent.visible)
 assert.equal(panel.parentNode,hud)
 assert.equal(text.textContent,line)
 table.add(0,900)
 table.add(2,900)
 draw(900+impactMs)
 draw(900+impactMs+16)
 assert.equal(played.length,3)
 assert.deepEqual(played.map(([d,n])=>n),[1,2,2])
 draw(900+impactMs+scoldMs)
 assert.ok(panel.hidden&&!actor.userData.scold)
})
