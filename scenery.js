import {barNuevo} from './barnuevo.js'
import {bonanzaRoad} from './bonanzaRoad.js'
import {povedilla} from './povedilla.js'
import {quarryYard} from './quarryModel.js'
import {cemeteryScenery} from './cementerio.js'
import {bonanzaServicios} from './bonanzaServicios.js'
import {ventaBonanza} from './ventaBonanza.js'
import {travesiaN322,travesiaLamp} from './travesiaN322.js'
import {avenues} from './avenida.js'
import {casaRoja} from './casaRoja.js'
import {obra} from './obra.js'
import {enclosures} from './walls.js'
import {caminoAlto} from './caminoAlto.js'
import {estate} from './boleaEstate.js'
import {cubillico} from './cubillico.js'
import {cubillicoPatio} from './cubillicoPatio.js'
import {julesWorkshop} from './julesWorkshop.js'
import {busStop} from './parada.js'
import {sports} from './sports.js'
import {calistenia} from './calistenia.js'
import {parquePiscina} from './parquePiscina.js'
import {buildSchool} from './school.js'
import {library} from './library.js'
import {arena} from './arena.js'
import {fairground} from './fair.js'
import {mayorCourt} from './mayor.js'
import {calvario,posteMayor} from './calvario.js'
import {benchMayor} from './shared/mayor.js'
import {lorcaLamp,lorcaStreet} from './lorca.js'
import {huertasPole,huertasStreet} from './huertas.js'
import {pool} from './pool.js'
import {highway} from './highway.js'
import {plant,grove} from './foliage.js'
import {overhead} from './exteriors.js'
import {farolaZapateros} from './calleZapateros.js'
import {treeBed,drain,details} from './streetprops.js'
import {parqueCorreos} from './parqueCorreos.js'
import {tunnelGeometry} from './underpass.js';
import {dist,blocked,ground,solid,roads,plazaTrees,rand} from './world.js'
import streetLamps from './geo/streetLamps.json'
import {inicioBolea} from './boleaInicio.js'
import {salidaBolea} from './boleaSalida.js'
import {centroBolea,posteBolea} from './bolea.js'
import {face,chunk,frame,tube,flush,lod,blob,tint} from './geometry.js'
import {lamp} from './buildings.js'
const metal=0x304045,wood=0x985032;
function bench(x,z,dx,dz,stone=false){
 let y=ground(x,z),{box,rod}=frame(x,y,z,dx,dz)
 for(let j of [-.69,.69]){
 box(j,.206,0,.099,.465,.52,metal)
 if(!stone){
 rod(j,.219,-.19,j,1.04,-.347,.045,metal)
 box(j,.663,.05,.059,.058,.53,metal)
 box(j,.55,.291,.045,.243,.045,metal)
 }}
 for(let j=-1;j<2;j++){box(0,.448,j*.181,1.976,.081,.167,stone?0xe1ceae:wood);if(!stone)box(0,.792+j*.156,-.283-j*.033,1.938,.138,.07,wood)}
 for(let i=-1;i<=1;i++)solid(x+i*.64*dx,z+i*.64*dz,.32)
}
export function scenery(scene){
 chunk(-40,-885)
 for(const [x,z,r,j] of plazaTrees){
 plant(scene,x,ground(x,z),z,r,j);solid(x,z,j===0?.44:.167);treeBed(x,z,j===0)
 }
 bench(-28.36,-893.1,.718,.696)
 bench(-47.9,-881, .679,.734)
 bench(-54.6,-888.46,.666,.742)
 bench(-24.44,-876.11,-.86,.51)
 lamp(-50,-887);lamp(-25.08,-883.31);lamp(-55.34,-901.4);
 for(let [x,z] of [[-50.51,-880.32],[-31.89,-876.57]]){
 let f=frame(x,ground(x,z),z);f.rod(0,-.02,0,0,.83,0,.22,metal,12,.28);f.rod(0,.79,0,0,.85,0,.31,0x19262c,12)
 }
 enclosures();avenues(scene,bench,lamp);details();parqueCorreos(bench,lamp);highway()
 bonanzaRoad();ventaBonanza();bonanzaServicios();cemeteryScenery();povedilla()
 scene.add(quarryYard())
 casaRoja();obra();travesiaN322(scene)
 barNuevo(scene);buildSchool(scene);library(scene,lamp,bench);sports(scene);pool(scene);arena();fairground();tunnelGeometry()
 calistenia();parquePiscina(scene,bench)
 calvario()
 inicioBolea()
 centroBolea()
 salidaBolea()
 caminoAlto(scene)
 estate()
 // The road lamps are fixed so an edit to a house cannot move a pole
 // or leave a stale collision on the server.
 // El tendido sale de la esquina de la casa del 15.
 let anterior=[43.92,-927.41]
 for(const [x,z,kind,dx,dz] of streetLamps){
  chunk(x,z)
  if(kind==='poste')lorcaLamp(x,z)
  else if(kind==='bolea')posteBolea(x,z,dx,dz)
  else if(kind==='travesia')travesiaLamp(x,z)
  else if(kind==='posteMayor')posteMayor(x,z)
  else if(kind==='fragua')farolaZapateros(x,z,dx,dz)
  else if(kind==='huertas')huertasPole(x,z)
  else if(kind==='zapateros'){
   farolaZapateros(x,z,dx,dz)
   overhead(...anterior,x,z,5.57,1)
   anterior=[x,z]
  }
  else lamp(x,z)
 }
 for(let r of roads){
 if(r.type!=='residential')continue
 let holes=14,wire=7
 for(let j=1;j<r.pts.length;j++){
 let [x,z]=r.pts[j-1],[X,Z]=r.pts[j],len=dist(x,z,X,Z),dx=(X-x)/len,dz=(Z-z)/len;
 if(len<.1)continue;
 for(let q=0;q<len;q+=2.9){
 let a=x+dx*q,b=z+dz*q;
 if(dist(a,b,-68.59,-985.89)<19||Math.abs(a)>440||Math.abs(b+914)>496)continue;
 let step=Math.min(2.9,len-q);wire+=step;holes+=step;chunk(a,b);
 if(r.name==='Avenida del Ayuntamiento'&&b< -1048)continue
 if(dist(a,b,-40,-884)<20)continue
 if(holes>31&&!(r.name==='Calle Cubillico'&&a>245)){
   drain(a+.831*dz,b-.831*dx);holes=0
 }
 if(wire>35){
   const hit=d=>{for(let k=2.24;k<7.8;k+=.2){
    let A=a+k*d*dz,B=b-k*d*dx
    if(blocked(A,B,.02,true))return [A,B]
   }}
   let A=hit(-1),B=hit(1)
   if(A&&B){
    const count=rand()<.5?1:2
    // En estas calles el tendido sigue la línea de postes y fachadas.
    const fragua=r.name==='Calle de la Fragua'&&b> -850
    if(r.name!=='Calle Zapateros'&&r!==roads[39]&&!fragua&&!(b> -779&&a>113&&a<173))overhead(...A,...B,4.29,count)
    wire=0
   }
 }
 }
 }
 }
 cubillico();cubillicoPatio();julesWorkshop(scene);busStop();mayorCourt();lorcaStreet();huertasStreet()
 chunk(benchMayor[0],benchMayor[1]);bench(...benchMayor)
 flush(scene);grove(scene);flush(scene)
}
