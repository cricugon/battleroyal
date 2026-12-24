import {sign} from './superLabels.js'

// Productos de ferretería detrás de la caja.
const steel=0xb9c2c9,gunmetal=0x535f6b,black=0x172936,white=0xfaf7e7
const red=0xdb3925,yellow=0xffbd19,blue=0x1471b9,teal=0x068677,orange=0xfc7522
const paints=[yellow,red,blue,teal,orange]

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
   card(x,1.37,-.078,pitch*.82,.231,white,i%2?sign.coil+i%5:sign.batteries)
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
