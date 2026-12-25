import * as T from 'three'
import {attach,baseGroup,piece} from './corderoModel.js'

const {sin,cos,PI}=Math
const black=0x251e1a,cream=0xefe9d4,white=0xfff8e9,brown=0x74543b,nose=0x43332a
const wool=[0xefe8d4,0xe7ddc9,0xf2eddc,0xeee7d4,0xe1d7c0]
function fleece({oval}){
 oval(cream,0,0,0,.255,.273,.475,0,0,15)
 // Mechones superpuestos en anillos alternos, dejando libres pecho y patas.
 for(let j=0;j<7;j++){
  const z=(j-3)*.116,f=Math.sqrt(1-(z/.453)**2)
  for(let i=0;i<11;i++){
   const a=(i+.47*(j%2))*.5712,s=.111+.008*cos(i*27+j*34)
   oval(wool[(i+2*j)%5],.182*f*sin(a),.018+.20*f*cos(a),z,
    s,s,.14,.26*sin(i),a,6)
  }
 }
 oval(cream,0,-.074,-.457,.074,.139,.074,.24)
}
function eweHead({oval,rod,box,part}){
 const hide=0xe5d9bb
 oval(cream,0,.111,.145,.186,.193,.275,-.52)
 oval(hide,0,.242,.337,.139,.158,.173)
 oval(0xf5ebd6,0,.188,.442,.105,.112,.146,.55)
 oval(0x80584e,0,.119,.555,.077,.036,.038,.4)
 oval(0x533932,0,.083,.517,.064,.010,.038,.35)
 oval(hide,0,.08,.473,.079,.047,.061,.49)
 for(const s of [-1,1]){
  oval(nose,.036*s,.12,.58,.019,.009,.009,0,s*.27)
  oval(0xb69b77,.109*s,.261,.414,.034,.045,.046)
  oval(black,.12*s,.263,.421,.028,.029,.035)
  oval(white,.129*s,.277,.448,.007,.007,.006)
  oval(hide,.18*s,.282,.312,.139,.044,.058,.14,-s*.44)
  oval(0xdba392,.204*s,.274,.344,.098,.025,.023,.12,-s*.45)
 }
 for(let i=-2;i<=2;i++)
  oval(wool[i+2],i*.049,.366-.011*i*i,.341+.012*sin(6*i),.071,.058,.091,.14,0,7)
 box(0xe9a619,.247,.199,.356,.049,.065,.008,.004)
 for(let i=0;i<4;i++)box(black,.231+.009*i,.193,.361,.004,.021,.002)
 // Collar de cuero con esquila de latón.
 part(new T.TorusGeometry(.181,.019,6,16).scale(1,.95,1).rotateX(-.52),brown,0,.147,.207)
 rod(brown,0,-.014,.259,0,-.075,.277,.017)
 part(new T.CylinderGeometry(.032,.052,.08,8),0xb78937,0,-.101,.275)
 oval(black,0,-.143,.275,.032,.011,.029)
}
function eweLeg({oval,rod}){
 oval(0xd3c5a5,0,-.105,0,.074,.138,.087)
 rod(0xe8dfce,0,-.16,0,0,-.414,0,.04)
 oval(0xcebe9e,0,-.26,0,.048,.057,.044)
 oval(black,0,-.432,.018,.05,.05,.076)
}
export function sheep(seed=0){
 const g=baseGroup('Oveja con esquila')
 const body=attach(g,piece('Vellón',fleece))
 const head=attach(body,piece('Esquila y crotal',eweHead),0,.021,.308)
 const legs=[]
 for(const s of [-1,1])for(const end of [-1,1]){
  legs.push(attach(body,piece('Pezuña',eweLeg),s*.137,-.103,end*.264))
 }
 g.userData.pose=(t,pose='graze',fold=pose==='rest'?1:0)=>{
  t+=seed*2.17
  const rest=pose==='rest',graze=pose==='graze',moving=pose==='walk',held=pose==='carry'
  const stride=sin(8*t)
  body.position.y=.584-.256*fold+.004*sin(3.21*t)+(moving?.019*stride*stride:0)
  body.rotation.z=held?.054*sin(7*t):0
  head.rotation.set(graze?1.536+.043*sin(t*4.85):.055*sin(3.71*t)+(held?-.15:rest?.097:0),
   (.128+(rest?.276:.049))*sin(t*1.52)+.051*cos(3.84*t),.043*cos(t*2.26))
  for(const [i,l] of legs.entries()){
   const end=i%2?1:-1,sign=i<2?-1:1
   const swing=moving?.54*stride*sign*end:held?.23*sin(7*t+i)-end*.135:.057*sign*end
   l.rotation.x=fold*end*1.354+(1-fold)*swing
   l.rotation.z=rest?sign*.058:held?.07*sign:0
  }
 }
 g.userData.pose(0)
 return g
}
export const SHEEP_SEAT=[0,.912,-1.05]
export function seatSheep(ewe,t){
 ewe.position.set(...SHEEP_SEAT)
 ewe.rotation.set(0,PI,0)
 ewe.userData.pose(t,'rest')
}

const coat=0x28272a,tan=0xb47c47
function dogBody({oval,rod}){
 oval(coat,0,0,0,.154,.181,.384,.06)
 oval(0x343032,0,-.02,-.209,.151,.144,.158)
 oval(white,0,.027,.206,.158,.202,.165)
 oval(white,0,.115,.283,.13,.184,.128,-.51)
 for(let j=0;j<6;j++)
  oval(cream,.117*sin(j*4),-.03,.221+.028*cos(j),.046,.151,.069,-.46,.22*sin(j))
 rod(0xa32d22,0,.147,.265,0,.177,.289,.144,14)
 oval(0xdbaf52,0,.044,.371,.038,.045,.014)
}
function dogHead({oval,part}){
 oval(coat,0,0,.022,.132,.145,.155)
 for(const s of [-1,1]){
  oval(tan,.097*s,-.035,.068,.046,.069,.069)
  oval(coat,.102*s,.121,-.018,.056,.113,.035,-.26,-s*.378)
  part(new T.ConeGeometry(.046,.124,7).scale(1,1,.65).rotateZ(-s*.34),0x93584d,.114*s,.145,0)
  oval(tan,.073*s,.059,.126,.039,.017,.024,0,s*.28)
  oval(black,.076*s,.021,.137,.025,.023,.024)
  oval(white,.076*s,.027,.158,.008,.008,.007)
 }
 oval(white,0,.052,.136,.026,.097,.034,.37)
 oval(white,0,-.042,.174,.075,.056,.109,.04)
 oval(0x18181b,0,-.023,.269,.054,.035,.038)
}
function jaw({oval,part}){
 oval(cream,0,-.012,.075,.06,.035,.094)
 oval(0x522830,0,.014,.078,.058,.019,.095)
 oval(0xb05a60,0,.021,.116,.036,.014,.094,.1)
 for(const s of [-1,1])part(new T.ConeGeometry(.008,.04,5),white,.043*s,.033,.125)
}
function dogLeg({oval,rod}){
 oval(coat,0,-.067,0,.056,.153,.086)
 rod(tan,0,-.129,0,0,-.259,-.034,.033)
 rod(white,0,-.245,-.033,0,-.359,.005,.028)
 oval(cream,0,-.363,.022,.042,.032,.068)
}
export function sheepdog(){
 const root=baseGroup('Perro pastor')
 const body=attach(root,piece('Perro · pecho',dogBody))
 const head=attach(body,piece('Perro · cabeza',dogHead),0,.223,.348)
 const mouth=attach(head,piece('Perro · mandíbula',jaw),0,-.091,.089)
 const tail=attach(body,piece('Perro · rabo',({oval})=>{
  oval(coat,0,-.034,-.138,.061,.065,.188,-.291)
  oval(white,0,-.094,-.321,.041,.045,.12,-.36)
 }),0,.069,-.312)
 const legs=[]
 for(const s of [-1,1])for(const end of [-1,1])
  legs.push(attach(body,piece('Perro · pata',dogLeg),s*.092,-.041,end*.211))
 root.userData.pose=(t,attack=0,dead=0)=>{
  const bite=Math.max(0,sin(t*11)),leap=bite*attack
  body.position.y=.439+.112*leap-.26*dead
  body.rotation.set(-.238*leap+.056*attack*sin(15*t),0,1.56*dead)
  head.rotation.set(.05*sin(t*4)-attack*.29+.08*leap,(1-attack)*.28*sin(t*1.66),.085*cos(4*t))
  mouth.rotation.x=.175+attack*(.48-.55*bite)+.09*sin(8*t)
  tail.rotation.set(.49+.52*attack,.68*sin(t*6),0)
  for(const [i,leg] of legs.entries()){
   const end=i%2?1:-1,side=i<2?-1:1
   leg.rotation.x=attack*end*(.72*sin(16*t+side*.41)-.28*leap)+.12*side
  }
 }
 return root
}
