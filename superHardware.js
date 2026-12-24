import {sign} from './superLabels.js'

// Un único lineal en el lateral que queda a la izquierda según se entra.
// La ferretería se dibuja en los mismos lotes y atlas que la alimentación.
const steel=0xb9c2c9,gunmetal=0x535f6b,black=0x172936,white=0xfaf7e7
const red=0xdb3925,yellow=0xffbd19,blue=0x1471b9,teal=0x068677,orange=0xfc7522
const paints=[yellow,red,blue,teal,orange]

function tools({box,bar,card}){
 // Taladros a batería, con su portabrocas, ventilación, gatillo y empuñadura.
 for(let i=0;i<3;i++){
  const x=-1.24+.272*i,y=2.133,c=paints[i],z=-.17
  box(x-.012,y,z,.163,.093,.083,c)
  box(x-.085,y,z,.031,.086,.087,black)
  box(x+.078,y,z,.042,.07,.078,gunmetal)
  box(x+.104,y,z,.028,.052,.054,black)
  box(x+.129,y,z,.029,.017,.021,steel)
  box(x+.021,y-.058,z,.029,.033,.026,black)
  bar(x-.04,y-.031,x-.018,y-.172,z+.028,.056,c,.042)
  bar(x-.051,y-.043,x-.027,y-.166,z+.031,.021,black)
  box(x-.011,y-.184,z,.13,.049,.083,black)
  box(x-.011,y-.158,z,.116,.017,.066,c)
  for(const s of [-1,0,1])card(x-.055+.011*s,y,z+.043,.006,.036,black)
  card(x+.023,y,z+.043,.056,.031,black)
  card(x+.023,y,z+.044,.046,.006,white)
 }
 // Serruchos de dos largos. El dentado queda a la vista bajo la hoja.
 for(let j=0;j<2;j++){
  const y=1.768-.198*j,c=j?orange:blue
  bar(-1.238,y,-.566-.1*j,y+.023,-.163,.126,steel,.046)
  for(let k=0;k<23-j*4;k++)bar(-1.2+.027*k,y-.05+.0026*k,-1.194+.027*k,y-.073+.0026*k,-.168,.021,gunmetal,.002)
  box(-1.271,y+.061,-.149,.173,.038,.06,c)
  box(-1.264,y-.046,-.149,.148,.032,.06,c)
  box(-1.2,y,-.149,.058,.134,.063,c)
  bar(-1.35,y+.062,-1.329,y-.055,-.119,.037,c)
 }
 // Nivel de burbuja y cintas métricas con carcasa de goma.
 box(-.969,1.396,-.155,.785,.069,.061,yellow)
 for(const x of [-1.251,-.971,-.71]){
  card(x,1.396,-.123,.059,.046,black)
  card(x,1.396,-.122,.05,.024,0xadff37)
  card(x,1.396,-.121,.012,.024,white)
 }
 for(let i=0;i<6;i++){
  const x=-1.302+i*.13
  box(x,1.254,-.15,.095,.086,.063,black)
  card(x,1.254,-.114,.073,.067,i%2?orange:yellow)
  card(x,1.254,-.113,.043,.039,black)
  box(x+.046,1.226,-.15,.027,.014,.026,steel)
 }
 // Martillos de uña y llaves fijas con bocas abiertas.
 for(let i=0;i<4;i++){
  const x=-.412+i*.223
  box(x,2.053,-.179,.036,.298,.039,i===0?0xc68a43:steel)
  box(x,2.188,-.179,.148,.064,.06,gunmetal)
  box(x+.076,2.188,-.179,.028,.071,.067,steel)
  bar(x-.058,2.192,x-.113,2.142,-.152,.055,gunmetal,.011)
  box(x,1.936,-.179,.046,.159,.044,paints[i])
  for(let k=0;k<4;k++)card(x,1.894+.027*k,-.156,.047,.01,black)
 }
 for(let i=0;i<4;i++){
  const x=.406+i*.123,r=.102+i*.016
  box(x,2.04,-.171,.028,2*r,.027,steel)
  card(x,2.04,-.156,.013,r*1.5,gunmetal)
  for(const s of [-1,1])for(const q of [-1,1])bar(x,2.04+r*s,x+q*.036,2.04+(r+.046)*s,-.15,.048,steel,.02)
 }
 // Alicates y tenazas, destornilladores y paletinas en su ganchera.
 for(let i=0;i<5;i++){
  const x=-.43+.146*i,y=1.69
  for(const s of [-1,1]){
   bar(x+.039*s,y-.148,x,y,-.157,.026,paints[i],.036)
   bar(x,y,x-.013*s,y+.086,-.155,.032,steel,i%2?.013:.024)
  }
  box(x,y,-.15,.045,.045,.035,gunmetal)
 }
 for(let i=0;i<8;i++){
  const x=-.457+i*.095
  box(x,1.408,-.159,.013,.147,.014,steel)
  box(x,1.278,-.159,.046,.121,.046,paints[i%5])
  box(x,1.333,-.159,.054,.022,.055,black)
  card(x,1.274,-.135,.015,.085,black)
 }
 for(let i=0;i<4;i++){
  const x=.409+i*.116
  for(let j=0;j<2;j++){
   const y=1.311+j*.295
   box(x,y+.051,-.167,.036,.15,.035,paints[(i+j)%5])
   box(x,y-.038,-.167,.086,.054,.036,steel)
   box(x,y-.109,-.167,.083,.086,.03,0xddb778)
   for(let k=-2;k<=2;k++)card(x+k*.014,y-.112,-.151,.003,.075,0x966335)
  }
 }
 for(let i=0;i<3;i++)for(let j=0;j<5;j++){
  const x=.926+i*.178,y=2.1-.199*j
  box(x,y,-.186,.146,.175,.038,black)
  card(x,y,-.165,.143,.171,0xffffff,sign.blister+(i+j*3)%6)
  box(x,y+.082,-.194,.022,.009,.114,steel)
 }
}

function supplies({box,card,round}){
 // Botes grandes de pintura, con borde de hojalata y tapa de color.
 for(let i=0;i<10;i++){
  const x=-1.267+.282*i,c=paints[i%4]
  round(x,.123,-.193,.136,.136,[[0,1,steel],[.023,.97,c],[.267,1,steel],[.286,1,c]],71,8,true)
  card(x,.263,-.063,.193,.18,white,sign.paint+i%4)
 }
 // Cubetas abiertas de tornillería, botes pequeños y bobinas de cable.
 for(let i=0;i<8;i++){
  const x=-1.248+.354*i,c=i%2?blue:red
  if(i>=4){
   for(const s of [-1,1]){
    box(x+s*.079,.596,-.183,.154,.228,.226,black)
    card(x+s*.079,.596,-.069,.152,.212,white,sign.coil+i%5)
   }
  }else{
   box(x,.545,-.197,.325,.147,.32,c)
   box(x,.617,-.19,.281,.026,.267,gunmetal)
   for(let k=0;k<7;k++){
    box(x+.034*(k-3),.647,-.128,.021,.072,.022,steel)
    box(x+.034*(k-3),.682,-.128,.027,.017,.027,i%2?yellow:steel)
   }
   card(x,.547,-.036,.138,.08,white,sign.blister+i)
  }
 }
 // Tubos de sellador y sprays. Los aplicadores se estrechan hacia arriba.
 for(let i=0;i<32;i++){
  const x=-1.349+.087*i,c=paints[i%5]
  if(i<14){
   round(x,.802,-.099,.039,.039,[[0,1,steel],[.2,1,c],[.258,.92,c]],71,5,true)
   card(x,.902,-.065,.058,.16,white,sign.paint+2)
  }else{
   box(x,.893,-.105,.068,.186,.073,white)
   card(x,.893,-.067,.064,.149,c,sign.paint+3)
   round(x,.986,-.105,.031,.031,[[0,1,c],[.097,.1,c]],71,5,true)
  }
 }
 for(let i=0;i<18;i++){
  const x=-1.316+i*.155,c=paints[(i+2)%5]
  box(x,2.77,-.175,.149,.227,.221,c)
  card(x,2.77,-.062,.137,.216,white,sign.blister+i%6)
 }
}

export function hardware(f){
 const {box,card,shadow}=f
 shadow(0,-.12,5.12,1.08)
 box(0,1.314,-.457,2.87,2.62,.091,black)
 for(let i=0;i<12;i++)for(let j=0;j<5;j++){
  card(-1.32+i*.24,1.254+j*.24,-.26,.241,.241,white,sign.pegboard)
 }
 for(const s of [-1,1])box(s*1.423,1.31,-.23,.037,2.606,.442,black)
 for(const y of [.11,.451,.769,1.118,2.356,2.625]){
  box(0,y,-.247,2.87,.045,.482,steel)
  box(0,y,-.025,2.875,.048,.045,black)
  card(0,y+.016,-.001,2.87,.012,yellow)
  if(y<2.35)for(let i=0;i<10;i++)card(-1.256+i*.28,y,.001,.083,.051,white,sign.price+i)
 }
 box(0,2.49,-.225,2.875,.238,.425,black)
 card(0,2.49,-.011,1.195,.221,white,sign.hardware)
 card(-1.024,2.49,-.011,.686,.164,white,sign.tools)
 card(1.024,2.49,-.011,.686,.164,white,sign.electric)
 for(const y of [2.26,1.8,1.487])box(-.281,y,-.228,2.19,.018,.019,steel)
 tools(f)
 supplies(f)
}

// El expositor gira en la esquina junto al mostrador. Bombillas, regletas,
// guantes y pilas a la altura de los ojos, cajas de reserva en el altillo.
export function behindTill(frame){
 function rack(f,n,width,tag){
  const {box,bar,card,round}=f
  const pitch=width/n
  box(0,1.554,-.231,width,1.627,.02,gunmetal)
  for(const s of [-1,1])box(s*(width/2-.012),1.221,-.13,.027,2.425,.24,black)
  for(const y of [.904,1.212,1.535,1.878,2.221]){
   box(0,y,-.132,width,.022,.248,steel)
   box(0,y,-.015,width,.048,.03,black)
   card(0,y+.016,.001,width,.011,yellow)
  }
  box(0,2.332,-.128,width,.171,.23,black)
  card(0,2.332,-.011,.651,.151,white,tag)
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*pitch,c=paints[i%5]
   // Bombillas blancas con casquillo roscado en cartón azul.
   box(x,1.056,-.141,pitch*.92,.251,.119,i%2?blue:teal)
   round(x,.98,-.079,.057,.04,[[0,.44,steel],[.049,.5,white],[.112,1,white],[.147,.82,white],[.167,.35,white]],71,6,true)
   for(let j=0;j<3;j++)card(x,.99+j*.011,-.054,.058,.005,gunmetal)
   card(x,1.212,.003,.073,.04,white,sign.price+i)
   box(x,1.37,-.146,pitch*.92,.239,.131,black)
   card(x,1.37,-.078,pitch*.82,.231,white,i%2?sign.coil+i%5:sign.blister+5)
   box(x,1.718,-.113,.086,.293,.059,white)
   card(x,1.83,-.081,.047,.029,red)
   for(let j=0;j<3;j++){
    const b=1.618+j*.073
    card(x,b,-.081,.057,.05,steel)
    for(const s of [-1,1])card(x+s*.014,b,-.079,.01,.014,black)
   }
   card(x,1.878,.003,.073,.04,white,sign.price+4+i)
   // Puño de punto, palma engomada y cinco dedos.
   box(x,2.05,-.147,pitch*.86,.286,.018,black)
   box(x,2.034,-.112,.105,.109,.032,c)
   box(x,1.961,-.11,.106,.043,.033,white)
   bar(x-.037,2.012,x-.071,2.067,-.087,.034,c,.025)
   for(let k=0;k<4;k++){
    const dx=x+(k-1.5)*.026
    const top=2.179-.011*Math.abs(k-1)-.012*(k===3)
    bar(dx,2.084,dx+.005,top,-.097,.023,c,.018)
   }
   round(x,2.42,-.123,pitch*.478,.095,[[0,1,steel],[.027,1,c],[.225,1,steel],[.249,1,c]],71,6,true)
   card(x,2.538,-.038,pitch*.764,.183,white,sign.paint+i%4)
  }
 }
 rack(frame(-2.482,-4.599,Math.PI/2),7,1.416,sign.electric)
 frame(-2.5,-5.319).box(0,1.667,0,.066,1.494,.069,black)
 rack(frame(-2.194,-5.623,.824),4,.798,sign.deal)
}
