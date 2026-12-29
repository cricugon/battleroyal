import lots from './geo/lots.json'
import {parkOutline,barracksGarden,parkMeadow} from './shared/parqueCorreos.js'
import {walks} from './shared/sidewalkCorners.js'
import {solarBarcelona,plazaPass,bendAsphalt} from './shared/barcelona.js'
import {yardAsphalt,yardIsland} from './shared/cubillicoPatio.js'
import surfaces from './geo/roadSurface.json'

import {grassMap,gravelMap,sandMap,cracked,tarmac,cobbles,asphaltNormal} from './surfaces.js'
import {contact,rolling,groundNoise,smoothSeams} from './terrain/groundDetail.js'
import {schoolMask} from './schoolGround.js'
import {sportsCut} from './sportsGround.js'
import {storeCut} from './shared/superM.js'
import {estancoCut} from './shared/estanco.js'
import {churchGarden} from './churchGround.js'
import {northSurface,northCell} from './bonanzaTerrain.js'
import {southSurface,southShader,southMesh,countrysideShader} from './povedillaTerrain.js'
import {meadow as poolPark,walks as parkWalks} from './shared/charca.js'
import {apron} from './shared/fair.js'
import {at as n322,sections as barWalk} from './shared/barWalk.js'
import {bank,abutmentGrass,junction,meadow,poolPath} from './shared/poolLane.js'
import {openPlot,concrete,solarPlaceta} from './shared/mayor.js'
import {prado} from './shared/bolea.js'
import {boleaPlots,paintBoleaRoads} from './shared/boleaPlots.js'
import {accesoNave,mallaNave} from './shared/boleaInicio.js'
import {fondoPinar} from './shared/boleaSalida.js'
import {era,solarFragua} from './shared/calvario.js'
import {pradosAltos,corralAlto,carrilesAltos,sembrado} from './shared/caminoAlto.js'
import {explanada} from './shared/fuenteCorreos.js'
import {stairCut} from './shared/tunnel.js'
import {laneCut} from './shared/tunnelPlan.js'
import {libraryMask,forecourt} from './libraryGround.js'
import {terrainY,meshHeight,reliefCell,roads,grounds,squares,houses,cemeteryRoad} from './world.js'
import * as T from 'three';
import fields from './terrain/fields.jpg'
import {canvas,texture} from './geometry.js'
const mayorCorreos=[[70.23,-858.45],[74.65,-859],[80.63,-852.65],[89.96,-843.97],[88,-838],[74.2,-854.37]]
// La plaza de la parada está asfaltada hasta la travesía. Su límite
// peatonal en el mapa llega al eje de la nacional, el pavimento no.
const barNuevo=[n322(-36,4.52),n322(3.9,4.52),[-2.27,-1060.6],[15.606,-1049.425],
 [19.9,-1044.39],[16.2,-1040.21],[8.13,-1048.22],[-19.02,-1031.35],[-24.24,-1030.66],[-27.57,-1026.41]]
const shoulder=[n322(2.4,4.28),...barWalk.map(pair=>pair[0]),n322(90,8.35),n322(90,4.28)]
// El asfalto llega a la curva de la acera de Mayor junto a la placeta.
const mayorHuertas=[[.5,-945],[3.36,-944.86],[6.58,-936.81],[5.41,-936.41],[4.81,-934.21],[2,-934]]
// El adoquín de la plaza llega al chaflán de la tapia, a ras de las puertas.
const pasoZapateros=[[21.6,-904.84],[24.44,-901.92],[11.07,-894.79],
 [4.64,-890.18],[-.39,-886.17],[-4.46,-882.72],[-9,-886],[-1.84,-893.18],[.63,-894.54]]
// Zapateros carece de acera. Incluir los retranqueos de los portones.
const calzadaZapateros=[
 [35.34,-913.12],[39.86,-928.64],[44.11,-936.76],[47.62,-941.08],[49.71,-940.26],
 [52.07,-941.52],[71.87,-958.14],[72.84,-959.02],[84.16,-978.42],[91.91,-994.45],
 [98.91,-1010.2],[104.2,-1014.84],[107.44,-1010.42],[94.81,-986.94],[96.44,-983.62],
 [93.18,-982.78],[88.93,-976.68],[90.02,-975.86],[87.73,-974.32],[84.31,-970.1],
 [85.18,-967.19],[80.13,-962.04],[80.25,-959.38],[75.63,-955.47],[63,-942.24],
 [44.29,-927.14],[42.41,-920.48],[43.19,-918.7],[40.73,-916.42],[39.82,-913.19]
]
// PI-07.1 separates the paved right-of-way from unsealed approaches.
// Fill each material at once so the joins between survey polygons disappear.
function streetSurfaces(g,asphalt,dirt){
 for(const [type,ink] of [['asphalt',asphalt],['dirt',dirt]]){
  g.beginPath()
  for(const s of surfaces)if(s.type===type){
   g.moveTo(...s.pts[0])
   for(let j=1;j<s.pts.length;j++)g.lineTo(...s.pts[j])
   g.closePath()
  }
  g.fillStyle=ink
  g.fill()
 }
}
function scape(g,w,h){
 let s=w/1070;g.fillStyle='black';g.fillRect(0,0,w,h);g.translate(w*.5,h*.5);g.scale(s,s);g.translate(10,935)
 function path(pts,width,c){
 g.beginPath();for(let [x,z] of pts)g.lineTo(x,z)
 if(width){g.lineJoin=g.lineCap='round';g.lineWidth=width;g.strokeStyle=c;g.stroke()}
 else {g.fillStyle=c;g.fill()}
 }
 for(let a of grounds){
 if(a.type==='residential')path(a.pts,0,'#000070')
 if(a===grounds[8])continue // La solera y el césped de la iglesia tienen su propia malla.
 if((a.type==='park'&&a!==grounds[23])||a.type==='grassland')path(a.pts,0,'#00ff13')
 if(a.type==='swimming'||a.type==='swimming_pool')path(a.pts,0,'#00fffe')
 }
 // Bancal de cereal al otro lado de la talanquera del parque.
 path([[-321,-1040.5],[-263.2,-1041.9],[-219.5,-1044.4],[-216.65,-1047.44],
  [-235.1,-1068.92],[-266.4,-1096.91],[-312.7,-1129.77],[-338.31,-1093.6]],0,'#00e200')
 let wide=t=>t==='track'?3.24:t==='trunk'?8.9:t==='residential'?2.74:2.1
 for(let r of roads)path(r.pts,wide(r.type)+.734,r.type==='track'?'#000091':'#8a0011')
 for(let r of roads)path(r.pts,wide(r.type),r.type==='track'?'#0000bb':r.type==='trunk'?'#8f0000':'#b80000')
 streetSurfaces(g,'#b80000','#000070')
 for(const r of roads)if(r.type==='trunk')path(r.pts,8.9,'#8f0000')
 // In the avenue the carriageway runs right up to the narrow tiled kerbs.
 path([[42.41,-1128.02],[50.49,-1110],[57.54,-1093.61],[62.6,-1081.63],[71.91,-1060.86],[73.11,-1056.61],[74.13,-1043.24],[83.62,-1044.47],[91.11,-1051.32],[84.9,-1058.22],[82.73,-1058.19],[71.28,-1084.48],[66.96,-1091.94],[48.79,-1132.674]],0,'#b80000')
 path([[81.65,-1047.58],[107.25,-1070.63],[112.75,-1072.37]],6.81,'#b80000')
 path([[93.96,-1130],[95.23,-1122.67],[106.84,-1089.84],[112.75,-1072.37]],6.42,'#ba0000')
 for(let [x,z,X,Z,width] of walks){
  let l=Math.hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l
  let d=width+.45
  path([[x,z],[X,Z],[X-dz*d,Z+dx*d],[x-dz*d,z+dx*d]],0,'#b80000')
 }
 path([[97.79,-827.82],[104.86,-828.4],[107.24,-812.93],[109.19,-811.48],[109.31,-808.19],[113.67,-795.072],[99.52,-794.74],[98.627,-817.58]],0,'#b80000')
 path([[85,-841],[91,-845],[99,-842],[98,-832],[91,-831],[87,-835]],0,'#bf0000')
 path(mayorCorreos,0,'#b80000')
 path(mayorHuertas,0,'#b80000')
 path(calzadaZapateros,0,'#b80000')
 path(pasoZapateros,0,'#ff0000')
 path(explanada,0,'#b80000')
 path(forecourt,0,'#b80000')
 // La curva de Vera Cruz y la explanada de Bar Nuevo carecen de adoquín.
 for(let q of squares)if(q!==squares[1]&&q!==squares[2]){path(q.pts,0,'#ff0000');path(q.pts,1,'#ff0000')}
 path(shoulder,0,'#aa0000')
 path(barNuevo,0,'#b80000')
 path(apron,0,'#b80000')
 path(junction,0,'#b80000')
 path(poolPath,1.98,'#b80000')
 path(cemeteryRoad,4.34,'#ab0000')
 path(bendAsphalt,0,'#b80000')
 path(plazaPass,0,'#ff0000')
 paintBoleaRoads(g,'#ae0000','#000')
 path(yardAsphalt,0,'#b80000')
 path(yardIsland,0,'#000070')
 contact(g)
}
function parcels(g,w,h){
 let s=w/1070;g.fillStyle='black';g.fillRect(0,0,w,h);g.translate(w*.5,h*.5);g.scale(s,s);g.translate(10,935)
 function path(pts){g.beginPath();for(let [x,z] of pts)g.lineTo(x,z)}
 const inks={grass:'#ff0000',gravel:'#00ff00',dirt:'#0000ff',concrete:'#ffff00'}
 for(let q of lots){path(q.pts);g.fillStyle=inks[q.type];g.fill()}
 // Bare ground and gravel on the approaches to the community sports grounds
 path([[-180,-1055],[-194,-1073],[-179,-1101],[-163,-1105],[-154,-1087],[-136,-1085],[-133,-1076],[-160,-1067]])
 g.fillStyle=inks.dirt;g.fill()
 // Paseo de tierra entre las dos hileras de árboles de la pista.
 path([[-167.79,-1062.08],[-170.05,-1059.96],[-175.52,-1051.58],[-181.95,-1042.63],[-188.5,-1031.39],
  [-194.19,-1020.79],[-193.23,-1016.66],[-190.48,-1017.3],[-189.35,-1021.31],[-178.12,-1040.23],
  [-167.53,-1053.21],[-165.51,-1053.58],[-166.3,-1058.79],[-163.97,-1059.69]])
 g.fill()
 path(poolPark);g.fillStyle=inks.grass;g.fill()
 for(const line of parkWalks){
  path(line);g.lineWidth=2.3;g.strokeStyle=inks.dirt;g.stroke()
 }
 for(let q of roads){
  path(q.pts);g.lineCap='round';g.lineJoin='round'
  g.strokeStyle=q.type==='track'?inks.gravel:'#000000'
  g.lineWidth=q.type==='trunk'?8.41:q.type==='track'?2.774:q.type==='residential'?3.06:1.885
  g.stroke()
 }
 streetSurfaces(g,'#000000',inks.gravel)
 // Calle de la Bolea. La franja asfaltada, sin aceras en las eras, se
 // ensancha ante el primer porche. Los dos accesos conservan su firme claro.
 const bolea=roads[39].pts
 path(prado);g.fillStyle=inks.grass;g.fill()
 path([[20,-716.55],[15,-689],[-93,-713],[-90,-739],[-86,-740],[-64.78,-731.38],
  [-39,-724],[-15.34,-716.98],[12.17,-717.45]]);g.fill()
 path([[-86,-740],[-82,-755],[-25,-759],[22,-745],[29.5,-731],[33.5,-724],...bolea.slice(1,5)]);g.fill()
 path(mallaNave);g.fillStyle=inks.dirt;g.fill()
 path(bolea.slice(1,5));g.lineWidth=4.14;g.strokeStyle=inks.dirt;g.stroke()
 path([...bolea.slice(1,5),[-85.35,-740.22]]);g.lineWidth=3.35;g.strokeStyle='#000';g.stroke()
 path(accesoNave);g.fillStyle=inks.concrete;g.fill()
 path([[-103.55,-757.59],[-87.77,-751.51],[-86.59,-748.01],[-91,-743.76],[-105.3,-750.34]])
 g.fillStyle='#000';g.fill()
 path([[-103.55,-757.59],[-87.77,-751.51],[-86.6,-748.24],[-93.65,-744.93],[-102,-749.87]]);g.fillStyle=inks.concrete;g.fill()
 path(roads[2].pts.slice(0,2).concat([[-180.31,-738.36]]));g.strokeStyle=inks.concrete;g.lineWidth=5.96;g.stroke()
 path([...fondoPinar,[-217.6,-784.03],[-239.48,-790.15],[-261.82,-796.36],[-274.09,-803.75]])
 g.fillStyle=inks.dirt;g.fill()
 path([[-315,-797.65],[-294.65,-806.1],[-290.45,-808.16],[-284.37,-811.87],
  [-277.97,-800.33],[-266.8,-789.53],[-266,-783],[-287.8,-785.46],[-307,-791]])
 g.fillStyle=inks.grass;g.fill()
 path([[-281.66,-810.36],[-275,-801.35],[-260.72,-794.82],[-239.48,-789.24],[-236,-787.7],[-235.91,-789.11],[-261.82,-796.36],[-274.09,-803.75]])
 g.fillStyle=inks.dirt;g.fill()
 path(bolea.slice(-5));g.strokeStyle='#000';g.lineWidth=4.21;g.stroke()
 path([[-308,-801.44],[-291.25,-808.47],[-287.56,-808.12],[-287.07,-811.12],[-292,-808.82],[-308.6,-802.13]])
 g.fillStyle=inks.gravel;g.fill()
 path([[-287.51,-810.91],[-279.75,-802.43]]);g.strokeStyle=inks.concrete;g.lineWidth=4.55;g.stroke()
 path([[-321.35,-801.92],[-291.05,-814.78],[-238.12,-835.72]])
 g.strokeStyle='#000';g.lineWidth=8.41;g.stroke()
 path(shoulder);g.fillStyle='#000';g.fill()
 for(const pts of [parkOutline,barracksGarden,parkMeadow]){path(pts);g.fillStyle=inks.grass;g.fill()}
 path(mayorCorreos);g.fillStyle='#000';g.fill()
 path(mayorHuertas);g.fill()
 path(calzadaZapateros);g.fill()
 path(pasoZapateros);g.fill()
 path(concrete);g.fillStyle=inks.concrete;g.fill()
 path(explanada);g.fill()
 path(forecourt);g.fill()
 path(barNuevo);g.fill()
 // La huella peatonal acaba en el eje. Extender el hormigón hasta la
 // acera opuesta evita que la curva quede dividida en dos pavimentos.
 path([...squares[2].pts.slice(0,8),[60.16,-864.2],[55.36,-865.34],[48.92,-860.22],
  [42.37,-858.49],[39.25,-858.77],[31.46,-865.53],[28.19,-862.24]])
 g.fill()
 path(openPlot);g.fillStyle=inks.grass;g.fill()
 path(houses[solarPlaceta].pts);g.fill()
 path(meadow);g.fill()
 path(bank);g.fill()
 path(abutmentGrass);g.fill()
 path(junction);g.fillStyle='#000';g.fill()
 path(poolPath);g.lineWidth=1.98;g.strokeStyle=inks.concrete;g.stroke()
 path(apron);g.fillStyle='#000000';g.fill()
 path(roads[47].pts)
 g.lineWidth=3.45;g.strokeStyle=inks.gravel;g.stroke()
 // Fin del hormigón de Mayor. Los dos ramales de tierra pasan por
 // fuera del plinto y vuelven a unirse detrás del depósito bajo.
 path(era);g.fillStyle=inks.dirt;g.fill()
 for(const [x,z,r,d] of [[130.25,-692.71,3.8,5.46],[133.31,-674.98,5.36,7.86],[166,-759,6,6]]){
  g.beginPath();g.ellipse(x,z,r,d,-.24,0,Math.PI*2);g.fillStyle=inks.grass;g.fill()
 }
 path(solarFragua);g.fillStyle=inks.grass;g.fill()
 path([[156.2,-763.91],[161.51,-765.11],[164.83,-761.83],[162.37,-756.35],[158.91,-754.59],[153.43,-757.04]])
 g.fillStyle=inks.dirt;g.fill()
 path([[119,-717.81],[124.62,-717.69],[125.43,-706.12],[126.22,-697.2],[121,-696.31]])
 g.fillStyle=inks.concrete;g.fill()
 for(const [line,width] of [
  [[[124.1,-697.67],[124.95,-681.42],[127.35,-664.05]],4.29],
  [[[125.1,-703.37],[136.9,-697],[140.1,-687.43],[140.7,-669.6],[136.64,-661.38]],4.24],
  [[[134.44,-698.47],[149.69,-699.14],[173.1,-691.43],[192,-687]],3.51],
  [[[154.98,-760.21],[160.15,-758.56],[163.51,-756.49]],2.42]
 ]){
  path(line);g.lineWidth=width;g.strokeStyle=inks.gravel;g.stroke()
 }
 // Alcor de Bolea. El camino de las cuadras conserva hierba entre
 // las rodadas, mientras que la prolongación de Mayor es más ancha.
 for(const pts of pradosAltos){path(pts);g.fillStyle=inks.grass;g.fill()}
 path(sembrado);g.fillStyle='#00ffff';g.fill()
 path(corralAlto);g.fillStyle=inks.dirt;g.fill()
 for(const pts of carrilesAltos){path(pts);g.lineWidth=3.12;g.strokeStyle=inks.gravel;g.stroke()}
 const desdeBolea=[...roads[37].pts.slice(0,-1),[26.2,-718.4]]
 path(desdeBolea);g.lineWidth=4.57;g.strokeStyle=inks.grass;g.stroke()
 path(desdeBolea);g.lineWidth=2.86;g.strokeStyle=inks.gravel;g.stroke()
 path(desdeBolea.slice(1));g.lineWidth=.64;g.strokeStyle=inks.grass;g.stroke()
 path(roads[68].pts.slice(-5));g.lineWidth=4.63;g.strokeStyle=inks.dirt;g.stroke()
 g.lineWidth=3.83;g.strokeStyle=inks.gravel;g.stroke()
 path([roads[37].pts[1],[84.3,-574.7],roads[68].pts.at(-3)])
 g.lineWidth=3.68;g.stroke()
 path([[132,-1136],[158,-1140],[170,-1165],[176,-1210],[132,-1222]])
 g.fillStyle=inks.grass;g.fill()
 path([[190,-1191],[211,-1206],[255,-1233],[233,-1381],[205,-1363]])
 g.fillStyle=inks.grass;g.fill()
 path([[129,-1215],[176,-1210],[188,-1354],[113,-1329]])
 g.fillStyle='#00ffff';g.fill()
 path(cemeteryRoad);g.lineWidth=5.38;g.strokeStyle=inks.gravel;g.stroke()
 path(cemeteryRoad.slice(0,8));g.lineWidth=4.26;g.strokeStyle='#000000';g.stroke()
 path(cemeteryRoad.slice(7));g.lineWidth=4.24;g.strokeStyle='#009500';g.stroke()
 path(bendAsphalt);g.fillStyle='#000';g.fill()
 path(plazaPass);g.fill()
 path(solarBarcelona);g.fillStyle='#ff00ff';g.fill()
 for(const {pts} of boleaPlots){path(pts);g.fillStyle=inks.grass;g.fill()}
 paintBoleaRoads(g,'#000',inks.concrete)
 path(yardAsphalt);g.fillStyle='#000';g.fill()
 path(yardIsland);g.fillStyle=inks.dirt;g.fill()
 rolling(g)
}
export function terrain(scene,detailed=false){
 const relief=detailed&&!!asphaltNormal
 const mat=new T.MeshLambertMaterial({color:0xffffff})
 mat.customProgramCacheKey=()=>relief?'ground-detail':'ground'
 const resolution=detailed?3072:2048
 const mask=texture(canvas(resolution,resolution,scape),false,false)
 const lotsMap=texture(canvas(resolution,resolution,parcels),false,false)
 mask.anisotropy=lotsMap.anisotropy=2
 const northMap=texture(canvas(1024,2560,northSurface),false,false)
 const southMap=texture(canvas(1024,3072,southSurface),false,false)
 northMap.anisotropy=southMap.anisotropy=2
 const noise=groundNoise()
 const sat=new T.TextureLoader().load(fields);sat.colorSpace=T.SRGBColorSpace;sat.anisotropy=2;
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{mask:{value:mask},sat:{value:sat},noiseTex:{value:noise},tarmac:{value:tarmac},cobbles:{value:cobbles},parcels:{value:lotsMap},dryMap:{value:cracked},sandMap:{value:sandMap},grassMap:{value:grassMap},gravelMap:{value:gravelMap}})
  sh.uniforms.northMap={value:northMap}
  sh.uniforms.southMap={value:southMap}
  if(relief)sh.uniforms.asphaltNormal={value:asphaltNormal}
  sh.vertexShader='varying vec2 worldXZ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldXZ=position.xz;')
  sh.fragmentShader=`
  varying vec2 worldXZ;
  uniform sampler2D mask, noiseTex, tarmac, cobbles, sat, parcels, dryMap, sandMap, gravelMap, grassMap, northMap, southMap;
  ${relief?'#define ASPHALT_RELIEF\nuniform sampler2D asphaltNormal;':''}
  `+sh.fragmentShader.replace('#include <map_fragment>',`
  vec2 p=worldXZ;
  ${sportsCut}
  ${storeCut}
  ${estancoCut}
  // El terreno sube por Correos y asomaría entre las dos hileras de bancos.
  if(p.x>99. && p.x<126. && p.y< -1021. && p.y> -1042.){
   vec2 local=mat2(${churchGarden.dx},${-churchGarden.dz},${churchGarden.dz},${churchGarden.dx})*(p-vec2(${houses[12].pts[0].join(',')}));
   if(local.x>.05 && local.x<23.53 && local.y<-.05 && local.y> -8.47)discard;
   // La baldosa del atrio baja hasta el peldaño y también cubre sus esquinas.
   if(abs(local.x-5.44)<2.33 && local.y>-.08 && local.y<1.53)discard;
  }
  if (p.y < -1057. && p.x>45. && p.x<109. && distance(p,cameraPosition.xz)<102.){
  ${schoolMask}
  ${libraryMask}
  }
  vec2 offset=p-vec2(-68.59,-985.895);
  vec2 lane=mat2(.83265,-.5538,.5538,.83265)*offset;
  ${laneCut}
  ${stairCut}
  vec2 mapuv=(p-vec2(-10.,-935.))*vec2(1.,-1.)/1070.+.5;
  float fade=1.-smoothstep(.475,.499,max(abs(mapuv.x-.5),abs(mapuv.y-.5)));
  float groundRange=length(cameraPosition.xz-p);
  float closeUp=1.-smoothstep(15.,73.,groundRange);
  const mat2 turn=mat2(.8,-.6,.6,.8);
  vec3 cloud=texture2D(noiseTex,p*.0139).rgb;
  vec3 wear=texture2D(noiseTex,turn*p*.0781).rgb;
  vec2 grit=texture2D(noiseTex,p*.273).rg;
  float patchiness=mix(cloud.r,wear.r,.44);
  vec2 irregular=(vec2(grit.r,wear.g)-.5)*.11/1070.;
  vec4 surfaceMask=texture2D(mask,mapuv+irregular);
  vec4 lotMask=texture2D(parcels,mapuv+irregular);
  float ao=(1.-surfaceMask.a)*fade;
  float wheels=(1.-lotMask.a)*fade*(.54+.8*patchiness);
  // Retain these material weights for the rain and puddle pass.
  vec3 roadway=surfaceMask.rgb*fade;
  vec3 lot=lotMask.rgb*fade;
  if(p.y< -1340. && abs(p.x-160.)<320.){
   vec2 uvNorth=(p+vec2(160.,1264.)+irregular*1070.)/vec2(640.,-1536.);
   vec3 north=texture2D(northMap,uvNorth).rgb;
   float t=(1.-smoothstep(-1430.,-1340.,p.y))*(1.-smoothstep(309.,320.,abs(p.x-160.)));
   float crop=smoothstep(.78,.97,north.r);
   vec3 parc=mix(vec3(north.b,north.b+north.g,0.),north.bgg,crop);
   roadway=mix(roadway,vec3(north.r*(1.-crop),0.,0.),t);
   lot=mix(lot,parc,t);
  }
  ${southShader}
  // Magenta identifica la tierra rojiza del derribo en la máscara de parcelas.
  float redEarth=max(0.,lot.r+lot.b-1.);
  lot.r-=redEarth;
  // El cian del plano de parcelas distingue la tierra arada al este de Mayor.
  float tilled=max(0.,lot.g+lot.b-1.);
  lot.gb-=vec2(tilled);
  float concrete=max(0.,lot.r+lot.g-1.);
  float crossing=smoothstep(.82,.996,roadway.r);
  float paved=smoothstep(.17,.5,roadway.r);
  float macadam=paved*(1.-crossing)*(1.-max(max(lot.g,lot.b),lot.r));
  float track=lot.g-concrete;
  float cracks=wear.b*smoothstep(.19,.62,cloud.r)*(1.-smoothstep(5.,14.,groundRange));

  // Keep the aerial photograph's field colours at distance. Near the player
  // its low frequency tint carries over into the mineral and straw layers.
  vec3 field=texture2D(sat,abs(p-vec2(-2100.,1180.))/4400.).rgb;
  vec3 sand=texture2D(sandMap,turn*p*.294).rgb*vec3(.66,.62,.56);
  vec3 barren=texture2D(dryMap,p*.213).rgb*vec3(.69,.58,.47);
  vec3 growth=texture2D(grassMap,(p*turn)*.314).rgb*vec3(.716,.917,.97);
  vec3 gravel=texture2D(gravelMap,p*.339).rgb*vec3(.74,.831,.96);
  float variation=.56*wear.r+.29*cloud.r+.15*grit.r;
  float chips=smoothstep(.77,.96,wear.g)*smoothstep(.26,.64,patchiness)*closeUp;
  vec3 dry=mix(barren,sand,.24+.69*smoothstep(.23,.71,variation));
  float mineralHeight=(dry.r-.30)*.019;
  dry=mix(dry,vec3(.558,.501,.414),chips*.51);
  float straw=smoothstep(.34,.69,patchiness+.17*(grit.r-.5)+(field.g-field.r)*1.18);
  vec3 scrub=mix(dry,growth,straw);
  vec3 farm=mix(field*vec3(1.12,1.16,.94),vec3(.315,.262,.155),.17);
  vec3 base=mix(farm,scrub*clamp(.65+1.41*field,.7,1.39),.37+.4*closeUp);
  base=mix(base,dry,roadway.b);
  vec3 pathMix=mix(gravel,dry,.16+.49*wear.r);
  pathMix*=clamp(1.+2.47*(gravel.r-.355),.68,1.52);
  pathMix=mix(pathMix,vec3(.548,.487,.405),chips*.82);
  pathMix*=1.+wheels*.53-.25*cloud.r;
  pathMix=mix(pathMix,growth,(1.-wheels)*.39*smoothstep(.57,.84,variation));

  // Keep the paving joints aligned. Project the bitumen and its normals
  // through the same rotation so individual stones catch the light.
  vec2 st=mat2(.895,-.446,.446,.895)*p*.4;
  vec3 block=texture2D(cobbles,st).rgb;
  float joint=smoothstep(.29,.446,block.r);
  vec3 pave=vec3(.421,.387,.334)*clamp(.98+(block.r-.45)*3.36,.33,1.37);
  pave*=.84+.16*joint+.22*(wear.r-.5);
  pave=mix(pave,growth,ao*(1.-joint)*.51);
  vec2 uvRoad=p*.196;
  vec3 grain=texture2D(tarmac,uvRoad).rgb;
  vec2 roadSlope=vec2(0.);
  vec2 gx=dFdx(p),gy=dFdy(p);
  #ifdef ASPHALT_RELIEF
   if(macadam*closeUp>.001){
    vec2 ux=turn*gx*.241,uy=turn*gy*.241,uvAlt=turn*p*.241;
    float blend=smoothstep(.26,.75,variation)*closeUp;
    grain=mix(grain,textureGrad(tarmac,uvAlt,ux,uy).rgb,blend);
    vec2 n0=textureGrad(asphaltNormal,uvRoad,gx*.196,gy*.196).rg*2.-1.;
    vec2 n1=textureGrad(asphaltNormal,uvAlt,ux,uy).rg*2.-1.;
    roadSlope=mix(n0,n1*turn,blend)*1.24;
   }
  #endif
  float localRoad=smoothstep(.50,.71,roadway.r);
  vec3 asp=mix(vec3(.149,.15,.152),vec3(.252,.246,.235),localRoad);
  asp*=clamp(1.+(grain-vec3(.52,.50,.49))*3.08,.42,1.71);
  asp*=1.+.44*(patchiness-.5)-.235*wheels;
  asp=mix(asp,dry,.31*ao*wear.r);
  asp*=1.-.64*cracks;
  ${countrysideShader}
  base=mix(base,asp,paved);
  base=mix(base,pave,crossing);
  base=mix(base,mix(growth*vec3(.75,1.28,.88),vec3(.045,.5,.61),roadway.b),roadway.g);
  vec3 meadowMix=scrub;
  if(p.y> -720. && p.y< -540. && p.x> -45. && p.x<170.){
   float highFields=smoothstep(-720.,-712.,p.y);
   float blades=smoothstep(.18,.62,variation+.23*(grit.r-.5));
   vec3 moss=mix(dry*vec3(.75,.77,.57),growth*vec3(.8,1.08,.76),.35+.63*blades);
   meadowMix=mix(scrub,moss,highFields);
   pathMix*=mix(vec3(1.),vec3(1.04,.91,.81)*(.94+.3*wheels),highFields);
  }
  base=mix(base,meadowMix,lot.r-concrete);
  base=mix(base,pathMix,track);
  base=mix(base,dry,lot.b);
  // La tierra suelta se ve más clara y polvorienta desde los tejados.
  vec3 clay=mix(vec3(.99,.74,.53),vec3(.81,.46,.32),closeUp);
  base=mix(base,mix(dry,gravel,.38)*clay*(.63+.64*wear.r+.14*grit.g),redEarth);
  base=mix(base,vec3(.393,.365,.327)*clamp(1.+(grain.r-.52)*1.66,.47,1.42),concrete);
  if(tilled>0.){
   float furrow=sin(dot(p,vec2(9.25,4.14))+3.4*cloud.r+.54*wear.r);
   base=mix(base,barren*vec3(1.02,.58,.365)*(.92+.21*furrow*closeUp+.34*wear.g),tilled);
  }
  base*=1.+.27*(cloud.r-.5)+.22*(grit.r-.5)+.103*(grit.g-.5);
  diffuseColor.rgb=base*(1.-.75*ao);
  `).replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  // Convert the small changes in material height (metres) to a world
  // gradient. This leaves the actual surface and movement mesh untouched.
  float h=mix(mineralHeight,(growth.r-.22)*.023,straw);
  h=mix(h,(gravel.r-.355)*.042,track);
  h=mix(h,mineralHeight,lot.b);
  h=mix(h,(block.r-.45)*.011+(joint-1.)*.0025,crossing);
  h=mix(h,(grain.r-.52)*.009,concrete);
  #ifdef ASPHALT_RELIEF
   h=mix(h,-cracks*.006,macadam);
  #else
   h=mix(h,(grain.r-.52)*.011-cracks*.006,macadam);
  #endif
  float det=gx.x*gy.y-gx.y*gy.x;
  vec2 slope=mat2(gy.y,-gy.x,-gx.y,gx.x)*vec2(dFdx(h),dFdy(h))*sign(det)/max(abs(det),1e-7);
  slope=clamp(roadSlope*macadam-slope,-.52,.52)*closeUp;
  normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
  `)
 }
 let sequence=[];
 for(let d=-2200;d<=2200;){sequence.push(d);d+=d < -600||d>=600?80:d < -360||d>=360?15:5}
 const n=sequence.length;
 for(let d=sequence[n-1]+80;d<=3960;d+=80)sequence.push(d)
 const rows=sequence.length,southCell=southMesh(sequence,n,reliefCell)
 let pos=[]
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
 let x=sequence[i]+50,z=sequence[j]-950;pos.push(x,terrainY(x,z)-.022,z)
 }
 let terrain=new T.Group();
 for(let j=0;j<rows-1;j+=24)for(let i=0;i<n-1;i+=24){
 let ix=[],vs=[],ids=new Map()
 const id=(x,z)=>{
  const key=x*10000+z
  if(!ids.has(key)){
   ids.set(key,vs.length/3)
   vs.push(x,meshHeight(x,z)-.022,z)
  }
  return ids.get(key)
 }
 for(let b=j;b<Math.min(rows,j+25);b++)for(let a=i;a<Math.min(i+25,n);a++){
 const k=(b*n+a)*3
 ids.set(pos[k]*10000+pos[k+2],vs.length/3)
 vs.push(pos[k],pos[k+1],pos[k+2])
 }
 const w=Math.min(n-i,25)
 for(let b=j+1;b<Math.min(rows,j+25);b++)for(let a=i+1;a<Math.min(i+25,n);a++){
  const o=(b-j)*w+a-i,k=(o-w-1)*3
  if(northCell(vs[k],vs[k+2],sequence[b]-950,id,ix,sequence[a]-sequence[a-1]))continue
  if(southCell(a,b,id,ix))continue
  if(!reliefCell(vs[k],vs[k+2],id,ix))ix.push(o-w-1,o-1,o,o-w-1,o,o-w)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ix);g.computeVertexNormals()
 let mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;terrain.add(mesh)
 }
 smoothSeams(terrain)
 scene.add(terrain);return terrain
}
