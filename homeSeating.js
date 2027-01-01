import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {piece} from './corderoModel.js'
import {furniture} from './shared/furniture.js'

const sides=[-1,1],walnut=0x66381f,oak=0xb36a37,honey=0xd99c56,brass=0xe6b257,linen=0xffeed1

// Una sola malla por modelo, compartida entre La Bolea y las cabañas.
// Ambos apoyan en Y=0, con el frente hacia +Z y la cama de través.
function bed({box,oval,rod}){
 for(const s of sides){
  const x=s*.712,top=s<0?.714:.647
  for(const t of sides){
   const z=t*.46
   box(walnut,x,top/2,z,.111,top,.111)
   for(const y of [.056,.37,top-.041])box(oak,x,y,z,.126,.069,.126)
   oval(honey,x,top+.036,z,.062,.07,.062)
   rod(brass,x,.309,z,x,.309,t*.524,.024)
  }
  for(let i=-3;i<=3;i++)box(i%2?oak:0xa05a2c,x,(top+.22)/2,i*.116,.065,top-.28,.111)
  box(honey,x,top-.061,0,.104,.081,.876,.017)
  box(oak,0,.282,s*.454,1.36,.18,.079,.014)
  box(honey,0,.352,s*.494,1.34,.026,.015)
 }
 box(linen,0,.422,0,1.334,.19,.936,.066)
 box(0xe4c498,-.464,.547,0,.337,.085,.737,.04)
 box(0xfff9e7,-.477,.577,0,.333,.132,.735,.063)
 // Colcha azul con embozo, cenefa tejida y ribete mostaza.
 box(0x2d687e,.197,.508,0,.934,.155,.993,.062)
 box(0xa6d7ce,-.17,.554,0,.206,.104,1.006,.04)
 for(const x of [.33,.53])box(linen,x,.52,0,.033,.146,1.003,.022)
 for(let i=-4;i<=4;i++)box(i%2?honey:linen,.43,.587,i*.104,.074,.013,.072)
 for(const s of sides)box(honey,.199,.48,.494*s,.866,.02,.014)
}

function sofa({box,oval,part}){
 const pine=0x225348,teal=0x388172,light=0x56a28c
 for(const s of sides)for(const t of sides){
  box(walnut,s*.645,.093,t*.39,.109,.186,.115)
  box(brass,s*.645,.028,t*.39,.112,.049,.119)
 }
 box(oak,0,.157,0,1.47,.082,.941,.016)
 box(pine,0,.269,0,1.52,.184,.99,.049)
 box(pine,0,.583,-.383,1.506,.628,.197,.072,-.106)
 for(const s of sides){
  box(teal,s*.67,.477,0,.209,.439,1.027,.085)
  box(light,s*.669,.672,.045,.211,.116,.917,.051)
  box(teal,s*.292,.412,.092,.579,.174,.798,.074)
  box(0x47937e,s*.292,.6887,-.223,.583,.46,.211,.079,-.159)
  for(const dx of [-.118,.118])oval(pine,s*.292+dx,.733,-.115,.019,.019,.008)
  // Cojines de lino y arcilla con botón central.
  const cushion=new RoundedBoxGeometry(.267,.267,.143,2,.058)
  part(cushion.rotateZ(s*.39).rotateX(-.27),s>0?0xe18542:linen,s*.381,.688,.043)
  oval(s>0?linen:honey,s*.381,.688,.115,.026,.026,.012)
 }
}

export function homeSeat(kind){
 const group=new T.Group()
 group.name=furniture[kind].name
 group.add(piece('La Bolea · '+kind,kind==='bed'?bed:sofa))
 return group
}
