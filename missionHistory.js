import {TITLE as fishingTitle} from './shared/fishing.js'
import {kartTitle} from './shared/kartLesson.js'
import {TITLE as netTitle} from './shared/crayfish.js'
import {TITLE as birdTitle} from './shared/birds.js'
import {TITLE as henTitle} from './shared/henLesson.js'
import {henArt} from './henArt.js'
import {TITLE as woodTitle} from './shared/woodLesson.js'
import {TITLE as pigTitle} from './shared/josua.js'
import {pigArt} from './pigArt.js'
import {TITLE as navaTitle} from './shared/jules.js'
import {readSoloNava} from './solo/missionStats.js'
import {readSoloBirds,readSoloCrayfish,readSoloFishing,readSoloMowing,readSoloForage,readSoloFiesta,readSoloWine,soloWineProgress} from './solo/missionStats.js'
import {TITLE as fairTitle} from './shared/fiesta.js'
import {TITLE as flourTitle} from './shared/harinaStory.js'
import {TITLE as huntTitle} from './shared/huntTutorial.js'
import {TITLE as poachingTitle} from './shared/poaching.js'
import {TITLE as ambushTitle} from './shared/ambush.js'
import {CRAYFISH_PRICE,LYNX_BAIT_LEVEL} from './shared/catalog.js'
import {readSoloHarina,readSoloCordero,soloCorderoEligible} from './solo/missionStats.js'
import {TITLE as corderoTitle} from './shared/corderoStory.js'
import {coinIcon} from './online/coinIcon.js'
import {TITLE as housingTitle,PRICE,FLATS} from './shared/housing.js'
import {TITLE as sphinxTitle,PRICE as sphinxPrice} from './shared/sphinx.js'
import {TITLE as wineTitle,REWARD as wineReward} from './shared/wineInfo.js'

const pitch=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <g fill="none" stroke="#fff" opacity=".55" stroke-width="2">
  <path d="M5 5h290v142H5zM150 5v142M5 36h41v80H5m290 0h-41V36h41M5 57h18v38H5m290 0h-18V57h18"/>
  <circle cx="150" cy="76" r="26"/>
 </g>
 <g transform="rotate(16 172 76)">
  <ellipse cx="176" cy="111" rx="81" ry="9" fill="#072619" opacity=".47"/>
  <path d="M83 96l-14-2 12 7zm10-9L79 74l7 16zm-9 20-26 6 21 1zm26-1L93 84l7 22zm149-60-8 12 12-6zm14 30-10 5 14-1z" fill="#cfec6c"/>
  <g stroke="#142330" stroke-linejoin="round" stroke-width="3">
   <path d="M141 66l-33 1-13 9 9 22h34" fill="#2f414c"/>
   <path d="M104 85h19m-17 6h13" stroke="#192833"/>
   <path d="M107 67h26l2 8H96z" fill="#ffb02a"/>
   <path d="M154 71l-9-35q5-6 14-3l7 21h16q9 0 7 11z" fill="#364952"/>
   <path d="M169 62h18m18 8-11-25m-8 5 15-10" stroke-width="6"/>
   <path d="M125 86l7-21h52l2 14h12l-2-26 38 1q14 0 15 13l-2 23-25 9h-72z" fill="#fa671e"/>
   <path d="M143 85h98v12h-98z" fill="#344454"/>
   <path d="M163 95h47l6 10h-58z" fill="#f78018"/>
   <path d="M120 79l10-17h39l9 23h-9l-7-13h-27l-6 11z" fill="#ffab23"/>
  </g>
  <path d="M200 56h32q9 0 12 6h-43z" fill="#ffb832"/>
  <path d="M246 67l-3 15h-9l-3-15z" fill="#15232c"/>
  <path d="M235 65h12v6h-10z" fill="#fff3ac"/>
  <path d="M207 69l2 8m5-8 2 8m5-8 2 8" stroke="#772b22" stroke-width="3"/>
  ${[[147,95,21],[225,98,16]].map(([x,y,r])=>`<g transform="translate(${x} ${y})">
   <circle r="${r}" fill="#101d26"/><circle r="${r-4}" fill="none" stroke="#36434e" stroke-width="4" stroke-dasharray="5 5"/>
   <circle r="${r/2}" fill="#ffd04f"/><circle r="4" fill="#91441d"/>
  </g>`).join('')}
 </g>
</svg>`
const festival=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle cx="224" cy="69" r="44" fill="#ffce71"/>
 <path d="M0 82Q40 50 146 84L260 70L300 78V152H0" fill="#573e64"/>
 <path d="M0 106L132 92L300 105V152H0" fill="#203044"/>
 <path d="M0 8Q161 63 300 9" stroke="#291f38" stroke-width="2" fill="none"/>
 ${Array.from({length:13},(_,i)=>`<path transform="translate(${i*24},${8+28*Math.sin(i/12*Math.PI)})" d="M0 0h19l-9 22z" fill="${['#e9486a','#ffe27d','#48e1c0'][i%3]}"/>`).join('')}
 <g transform="translate(201 101) rotate(-35)" stroke="#422b3f" stroke-width="3">
  <path d="M-31-32Q-9-24 0-27Q23-32 31-4Q33 28 7 28Q-11 20-30 32A34 34 0 1 1-31-32" fill="#ef9347"/>
  <circle r="14" fill="#391d35" stroke="#ffeaa7"/>
  <path d="M16-7H91V7H16Z" fill="#633941"/>
  <path d="M87-9L109-11V11L87 9Z" fill="#ad6136"/>
  <path d="M-39-15V15" stroke-width="8"/>
  <path d="M-39 0H107M-39-4H107M-39 4H107" stroke="#fff1ba" stroke-width=".92"/>
 </g>
</svg>`
const mini=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle fill="#ffe696" cx="230" cy="50" r="33"/>
 <path d="M0 81 57 53l41 3 33-15 80 28 37-6 52 12v77H0" fill="#906432"/>
 <path d="M0 96q176-27 300-2v58H0Z" fill="#cc8a36"/>
 <path d="M151 99 0 123m153-23L33 152m144-51 64 51m-43-55 102 26" stroke="#f8c454" stroke-width="7"/>
 <ellipse cx="176" cy="126" rx="112" ry="9" fill="#673f23"/>
 <g stroke="#172531" stroke-width="4" stroke-linejoin="round">
  <rect x="83" y="94" width="115" height="32" rx="16" fill="#495560"/>
  <g fill="#fcb12a"><circle cx="102" cy="110" r="10"/><circle cx="178" cy="110" r="10"/>
   <circle cx="128" cy="110" r="8"/><circle cx="152" cy="110" r="8"/></g>
  <path d="M79 69h28l6-43h54l17 49-7 22H78Z" fill="#ffb517"/>
  <path d="M122 33h34l13 39h-47Z" fill="#76bacc"/>
  <path d="m130 34 25 36m-10-37 16 24" stroke="#c1eef0"/>
  <path d="M104 21h70v9h-70zm-26 57h22m-22 8h22" fill="#354553"/>
  <path d="m105 65 9-9 109 40-3 15-109-33Z" fill="#f79814"/>
  <path d="M167 83h-49v8h50" fill="#e1edef"/>
  <circle cx="115" cy="67" r="6" fill="#fddd88"/>
  <path d="m211 108 11-27 35 9-7 26Z" fill="#edb442"/>
  <path d="m230 83-6 26m24-22-6 25" stroke="#94652c"/>
  <path d="m202 90 14 4 8 15 45 9-3 6h-46l-17-10Z" fill="#505d62"/>
 </g>
</svg>`
const flats=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle fill="#ffde88" cx="105" cy="69" r="44"/>
 <path d="M0 81 63 60 113 89 180 65 240 86 300 50V152H0" fill="#806876"/>
 <path d="m0 98 57-17 73 22 62-24 108 14v59H0" fill="#41465b"/>
 <path d="M128 122v-10h158v40H128z" fill="#ae5442"/>
 <path d="M246 48 288 71v81h-42z" fill="#22364c"/>
 <path d="M153 18h3v11h-3zm9-5h3v16h-3zm64-2h3v18h-3zm6 7h3v11h-3z" fill="#273346"/>
 ${[28,56,84,112].map((y,i)=>`<g transform="translate(0 ${y})">
  <path d="M148 0h93v28h-93Z" fill="#553e4a"/>
  <path d="M150 0v28m28-28v28m32-28v28m28-28v28" stroke="#edad76" stroke-width="8"/>
  <path d="M${i?128:141} 0H${i?254:247}v7H${i?128:141}Z" fill="#ffcc8f"/>
  <path d="m${i?254:247} 0 38 14v7L${i?254:247} 7Z" fill="#7d5053"/>
  <path d="M154 7h80l-80 8z" fill="#203044" opacity=".65"/>
 </g>`).join('')}
 <path d="M0 140h300v12H0" fill="#192d3e"/>
 <g transform="translate(107,83) rotate(32)" stroke="#273448" stroke-width="3" stroke-linejoin="round">
  <path d="M18-7h68v23H74V8h-8v6H55V7H18a24 24 0 1 1 0-14Z" fill="#ffbd36"/>
  <circle cx="-10" r="7" fill="#573e42"/>
  <path d="M21-2h58" stroke="#fff1a7"/>
 </g>
</svg>`
const wine=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle fill="#ffcd84" cx="135" cy="58" r="44"/>
 <path d="M0 94 96 53l98 37 81-46 25 4v104H0" fill="#72394b"/>
 <path d="M0 109q112-48 300-11v54H0Z" fill="#352a3e"/>
 <ellipse cx="198" cy="132" rx="100" ry="10" fill="#241f30"/>
 <g stroke="#281d30" stroke-width="3" stroke-linejoin="round">
  ${[0,1,2].map((i)=>`<g transform="translate(${151+i*43} ${i===1?10:21})">
   <path d="M-8 7H8v30q0 7 9 14v46h-34V51q9-7 9-14Z" fill="${i===1?'#521d35':'#163b38'}"/>
   <path d="M-9 4H9v22H-9z" fill="${i===1?'#eeb058':'#e04d3c'}"/>
   <path d="M-9 10H9M-14 60H14v22h-28Z" fill="#f1ddae"/>
   <path d="M-5 29v10l-7 12" stroke="#fff6cb" fill="none" stroke-width="2" opacity=".59"/>
  </g>`).join('')}
  <path d="M120 85h148v21H120zm0 25h148v21H120z" fill="#da8343"/>
  <path d="M116 80h13v55h-13zm143 0h13v55h-13z" fill="#ffb965"/>
  <path d="M133 90h122m-122 25h122" stroke="#ffd681"/>
  <path d="M176 83h36v50h-36z" fill="#ffe5ae"/>
  <path d="M185 102q7-15 17-11-3 10-17 11Z" fill="#4a813b" stroke-width="2"/>
  <g fill="#792345" stroke-width="1.5">
   <circle cx="188" cy="106" r="5"/><circle cx="200" cy="106" r="5"/>
   <circle cx="194" cy="119" r="5"/><circle cx="194" cy="111" r="6"/>
  </g>
 </g>
</svg>`
const flock=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle cx="186" cy="58" r="44" fill="#ffdb8d"/>
 <path d="M0 94Q75 43 169 89T300 66V152H0Z" fill="#809655"/>
 <path d="M0 127Q80 114 155 108T300 94V152H0Z" fill="#45623f"/>
 <g fill="#203233"><path d="M106 58l7-48 7 48zm-19 6 6-37 7 37zM56 59h54v6H56z"/>
  <path d="M56 66h47v20H56z" fill="#f3d9b8"/>
  <ellipse cx="198" cy="138" rx="76" ry="7" opacity=".44"/>
  <path d="M151 94h13v42h-10zm30 3h10v32h-10zm30-5h11v40h-10zm14-3h12l-3 50h-9z"/>
 </g>
 <path fill="#fff5dc" stroke="#ded3b6" stroke-width="3" d="M145 73q-7-25 16-26 9-22 33-10 21-10 32 9 22-4 23 22 17 10 3 28 0 15-24 13-7 12-24 7-20 9-32-3-19 6-25-10-25-7-2-30Z"/>
 <g fill="#283439"><path d="M222 63q31-21 41 5l-4 22q-9 22-31 6l-9-24Z"/>
  <path d="M231 61q-21-9-34 2 8 16 26 10zm26-1q19-16 30 1-12 11-27 9Z"/>
 </g>
 <path fill="#fff5dc" d="M216 64q-6-16 8-18 5-11 17-5 12-8 20 4 14 0 5 17-5 7-15 2-17 8-22 0Z"/>
 <circle cx="232" cy="74" r="3" fill="white"/><circle cx="255" cy="73" r="3" fill="white"/>
 <path d="M239 88q6-5 13 0l-6 4Z" fill="#dc9d94"/>
</svg>`
const parish=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle cx="181" cy="52" r="44" fill="#ffdc8c"/>
 <path d="M0 81L74 43l60 36 96-20 70-26v119H0Z" fill="#9d745e"/>
 <path d="M0 73l109 7 47-11 60 14 84-26v95H0Z" fill="#757954"/>
 <path d="M109 82h31L86 152H0Z" fill="#4a4650"/>
 <path d="M124 84l-4 5h-3l6-5zm-14 12-17 16h-5l19-16Zm-36 29-28 27H30l36-27Z" fill="#ffe8be"/>
 <g fill="#273737"><path d="M194 83q-2-29 6-45 8 15 6 45zm77-10q-2-27 7-46 6 21 5 46Z"/>
  <path d="M207 86V43l20-15 19 15v43Z" fill="#fff1cd"/>
  <path d="M246 86V43l23 3v40Z" fill="#cfa87f"/>
  <path d="M201 45l26-20 16 4 30 18-27-1-19-14-19 14Z" fill="#a9442d"/>
  <path d="M225 28V12h4v16zm-5-12h14v4h-14zm2 39v-7a5 5 0 0 1 10 0v7zm-3 31V70a8 8 0 0 1 16 0v16Z"/>
 </g>
 <ellipse cx="187" cy="136" rx="93" ry="8" fill="#172333" opacity=".58"/>
 <path d="M105 124l5-25 34-10 34-24h57l19 28 9 10-1 23-25 4-122-1Z" fill="#121720"/>
 <path d="M115 100l62-10 65 4-18 7-51-4Z" fill="#3c4656"/>
 <path d="M153 89l28-20h35l-21 20zm50 1 18-20 10 1 11 19Z" fill="#87a9b5"/>
 <path d="M110 105l27 4 3 6-29-4zm45 4 30-7-10 10-22 3Z" fill="#fff4d8"/>
 <path d="M105 123l71 3m40-4 17-2m-100-12 9 10 12-10" stroke="#dc8555" stroke-width="3" fill="none"/>
 <g fill="#374153" stroke="#0a0c12" stroke-width="6">
  <circle cx="124" cy="128" r="9"/><circle cx="198" cy="126" r="12"/><circle cx="248" cy="121" r="10"/>
 </g>
 <circle cx="198" cy="126" r="4" fill="#df965b"/><circle cx="248" cy="121" r="3" fill="#df965b"/>
</svg>`
const stag=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <path fill="#d29052" d="M0 0H300V152H0z"/>
 <circle cx="159" cy="72" r="65" fill="#ffdb88"/>
 <path fill="#616744" d="M0 49L45 62 77 94 119 83 178 98 264 51 300 57V152H0z"/>
 <path fill="#243c36" d="M0 97Q110 122 149 107T300 82V152H0z"/>
 <g transform="translate(151 101)" fill="#472d24">
  <path d="M-21 7L-29-28 -18-34 0-30 18-34 29-28 21 7 11 35 0 40 -11 35z"/>
  <path fill="#cb8144" d="M-21-26L-4-21 0-6 4-21 21-26 13 3 6 25 -6 25 -13 3z"/>
  <path fill="#181d18" d="M-8 23H8L4 30H-4z"/>
  ${[-1,1].map(side=>`<g transform="scale(${side} 1)">
   <path d="M19-21Q30-44 61-39Q49-13 19-16"/>
   <path d="M16-29Q60-56 53-92M40-50L38-78M26-37L22-63M52-70Q67-74 76-89M50-58Q72-58 85-73M44-49L71-48" fill="none" stroke="#432e22" stroke-width="5" stroke-linecap="round"/>
   <ellipse cx="14" cy="-4" rx="3.5" ry="3" fill="#151a16"/>
  </g>`).join('')}
 </g></svg>`
const lynx=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <path fill="#43888c" d="M0 0H300V152H0z"/>
 <circle fill="#ffda91" cx="187" cy="86" r="61"/>
 <path fill="#356065" d="M0 68L64 42 129 87 172 64 222 80 268 53 300 67V152H0z"/>
 <path fill="#16353b" d="M0 101Q58 67 135 104T300 87V152H0z"/>
 <g fill="#14292e">
  <path d="M47 25Q68 19 84 34Q98 18 123 22L113 29Q96 29 85 43Q71 31 56 33Z"/>
  <path d="M68 55Q79 47 93 53Q100 43 114 42L110 48Q103 48 94 59Q82 53 75 58Z"/>
 </g>
 <g transform="translate(192 91)">
  <path fill="#d18440" d="M-42-10Q-39-45 0-48Q39-45 42-10L35 24 11 43H-11L-35 24Z"/>
  ${[-1,1].map(side=>`<g transform="scale(${side} 1)" fill="#281f20">
   <path d="M18-39L46-62 51-83 53-62 49-42 38-21Z"/>
   <path fill="#edb475" d="M24-38L44-53 36-25Z"/>
   <path d="M37-17L60 3 49 1 61 19 49 15 48 32 41 23 37 41 15 32Z"/>
   <path fill="#ffe1ad" d="M27-11L44 8 36 7 41 20 26 15 24 32 8 40H0V12L10 6Z"/>
   <path d="M9-9Q19-19 33-15Q26-2 14-4L7 9Z"/>
   <circle cx="19" cy="-10" r="5" fill="#ffce54"/>
   <ellipse cx="19" cy="-10" rx="1.75" ry="3.8"/>
   <path d="M6-38L12-32 10-21 6-29ZM18-31L24-28 19-23Z"/>
   <circle cx="20" cy="16" r="1.6"/><circle cx="13" cy="20" r="1.4"/>
   <path fill="none" stroke="#382829" stroke-width="2" d="M0 16V23Q7 30 12 26"/>
  </g>`).join('')}
  <path d="M-10 10Q0 6 10 10L0 19Z" fill="#281f20"/>
 </g>
</svg>`
const sphinx=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <rect width="300" height="152" fill="#102541"/>
 <circle cx="173" cy="79" r="67" fill="#244568" stroke="#a57f41" stroke-width="2"/>
 <circle cx="173" cy="79" r="59" fill="none" stroke="#f4c968" stroke-width="5" stroke-dasharray="1 6"/>
 <path fill="#356383" d="M0 125 84 47 153 126 237 41 300 109V152H0Z"/>
 <path fill="#1e3c56" d="M84 47 59 123 153 126ZM237 41 214 126 300 109Z"/>
 <path fill="#9d662c" d="M0 120Q84 101 168 124T300 107V152H0Z"/>
 <g stroke="#3b2a25" stroke-width="2.5" stroke-linejoin="round">
  <path fill="#d99232" d="M144 70Q174 69 214 87Q256 68 267 100Q274 117 248 121H144Z"/>
  <path fill="#f3b843" d="M252 116Q224 114 230 95Q243 84 254 98L267 119H209L214 112Z"/>
  <path fill="#f9c453" d="M167 68Q145 72 141 105L101 109Q91 109 92 121H179L188 91Z"/>
  <path fill="#ffdb74" d="M178 93Q171 109 154 110L120 112Q110 114 110 124H183L198 109"/>
  <path fill="#edab39" d="M185 54Q196 75 213 87L172 94L163 68Z"/>
  <path fill="#ffd968" d="M139 46Q141 32 167 36L187 52L176 83L148 78L133 77L132 65L125 63L135 54Z"/>
  <path fill="#f8b740" d="M136 47Q123 34 162 25Q191 19 196 50L219 81L176 104L170 62L159 44Z"/>
  <path fill="none" stroke="#225073" stroke-width="5" d="M164 45L193 40M170 55L195 51M174 66L201 62M176 78L209 72M178 90L209 83"/>
  <path fill="#ffe895" d="M132 45L135 36L168 34L171 45Z"/>
  <path fill="#283653" d="M139 54Q147 50 157 54L139 56ZM132 71L143 70M136 78L143 79L140 92L132 90Z"/>
  <path fill="#d49538" d="M82 124H278V138H82Z"/>
  <path stroke="#ffe894" stroke-width="4" d="M85 128H275M116 117L115 122M123 116L122 122M130 116L129 122"/>
 </g>
 <path fill="#fbe399" d="M232 11L234 21 244 23 234 25 232 35 230 25 220 23 230 21ZM100 27L102 34 109 36 102 38 100 45 98 38 91 36 98 34Z"/>
</svg>`
const sphinxCost=sphinxPrice.toLocaleString('es-ES',{useGrouping:'always'})
const catalog=[{
 id:'mowing',name:'La primera siega',place:'Campo de fútbol',art:pitch,local:readSoloMowing,
 hint:'Entra a pie en el círculo de luz del campo junto a la charca y acepta la misión del alguacil.',
 prize:'Gana 6 monedas cada vez y 80 XP la primera vez.'
},{
 id:'forage',name:'Cuatro alpacas',place:'Cuadras de caballos',art:mini,local:readSoloForage,
 hint:'Busca al Caballista en la puerta de las cuadras (21). Tienes 10 minutos para recoger la mini en el Calvario y traer la paja de la era frente a Bar Nuevo.',
 prize:'Gana 10 monedas cada vez y 80 XP la primera vez.'
},{
 id:'fiesta',name:fairTitle,place:'Casetas del ferial',art:festival,local:readSoloFiesta,
 hint:'Habla con Fabio bajo la cúpula del ferial (17). Tienes 10 minutos para traer a los tres músicos desde la Venta Bonanza (24) con la pickup.',
 prize:'Gana 20 monedas cada vez y 80 XP la primera vez.'
},{
 id:'housing',name:housingTitle,place:'Patio de Mayor 31',art:flats,
 hint:'Salta al patio de la casa con el mural de la Virgen de Cortes, en el cruce de Mayor, Correos y Cubillico. Busca el círculo de luz para hablar con el Inversor Misterioso.',
 prize:`Puedes reservar un piso por ${PRICE} monedas o rechazar la oferta y volver otro día. Ganas 80 XP la primera vez.`
},{
 id:'wine',name:wineTitle,place:'Calle Cubillico',art:wine,local:readSoloWine,
 hint:'Sube por la calle Cubillico hasta la última casa de la izquierda. Echato necesita que le traigas una arroba de vino.',
 localPrize:'Al entregar el vino, el Bar Nuevo quedará abierto en este navegador. Solo puedes completar el encargo una vez.',
 prize:`Entrega el vino para abrir el Bar Nuevo y ganar ${wineReward} monedas y hasta 80 XP. Solo puedes completar el encargo una vez.`
},{
 id:'cordero',name:corderoTitle,place:'Pista polideportiva',art:flock,local:readSoloCordero,
 hint:'Busca a Fabio entre los árboles de la pista, junto a la piscina. Le falta la carne para la comida popular de San Antonio.',
 prize:'Gana 20 monedas por entrega, o 10 si hay multa, y hasta 80 XP la primera vez.'
},{
 id:'harina',name:flourTitle,place:'Altar de la iglesia',art:parish,local:readSoloHarina,
 hint:'Habla con el cura en el altar. Te prestará su Cupra negro para ir a la parroquia de Povedilla a por harina.',
 prize:'Gana 20 monedas por entrega y hasta 80 XP la primera vez.'
},{
 id:'hunt',name:huntTitle,place:'Frente al cuartel',art:stag,
 hint:'Completa las siete misiones anteriores a la de caza en Todos contra todos. Con el Inversor vale cualquier respuesta. Después busca al Cazador en la esquina de Correos, Huertas y Federico García Lorca.',
 prize:'Una sola vez por cuenta. Ganas hasta 80 XP y podrás usar el Montero y recoger y vender caza mayor y menor. Los ciervos y jabalíes también se pueden despiezar.'
},{
 id:'poaching',name:poachingTitle,place:'Casa del Cazador',art:lynx,
 hint:`Termina «${huntTitle}» en Todos contra todos y vuelve al portal de Huertas, frente al cuartel. El Cazador quiere enseñarte qué pasa después de abatir un jabalí.`,
 prize:`Una vez por cuenta. Ganas hasta 80 XP y desbloqueas la recogida y venta de buitres y linces y el encargo «${ambushTitle}».`
},{
 id:'ambush',name:ambushTitle,place:'Casa del Cazador',
 art:`<svg class="msField" viewBox="0 0 300 152" preserveAspectRatio="xMaxYMid slice" style="min-height:100%" aria-hidden="true">
 <path fill="#f3a761" d="M0 0h300v152H0z"/>
 <circle fill="#ffdf91" cx="139" cy="73" r="44"/>
 <path fill="#b4654b" d="M0 54 72 82 113 68 180 89 259 48 300 64V152H0Z"/>
 <path fill="#53664f" d="M0 75 84 94 138 89 175 103 262 73 300 82V152H0Z"/>
 <path fill="#263e38" d="M0 97Q92 83 165 119L300 98V152H0Z"/>
 <g stroke="#432e29" stroke-linejoin="round">
  <path d="M174 75l-6 55m62-55 6 55m-39-55-1 48" stroke-width="7"/>
  <path d="m171 88 64 34m-65 0 62-34" stroke-width="4"/>
  <path fill="#ca7745" stroke-width="3" d="M168 43h71v39h-71z"/>
  <path fill="#83412c" stroke-width="3" d="M211 43h28v39h-28z"/>
  <path fill="#492c28" stroke-width="2" d="M174 48h30v14h-30zM217 48h16v13h-16z"/>
  <path d="M169 68h41m-41 7h41m2-7h25m-25 7h25" stroke-width="1.5" opacity=".6"/>
  <path fill="#67382a" stroke-width="3" d="m160 43 25-19h39l23 19z"/>
  <path fill="#e99a57" stroke-width="3" d="m160 43 27-19 29 19z"/>
  <path stroke-width="6" d="M157 83h87M133 133l30-50m-12 52 30-52"/>
  <path stroke="#e4a568" stroke-width="3" d="M161 90h16m-21 8h16m-21 8h16m-20 8h16m-21 8h16"/>
 </g>
 <path fill="#172f2d" d="M300 152H0v-24q81-11 138 3t135-10l-2-29a17 17 0 0 1-6-33q20-25 35-1Z"/>
 <path stroke="#61312e" stroke-width="2" fill="none" d="M93 43q7-2 11 4 3-7 11-7m4-8q6-2 9 2 3-5 8-5"/>
 </svg>`,
 hint:`Termina «${poachingTitle}» en Todos contra todos y vuelve al portal de Huertas. El Cazador te enseñará a poner cebo y a esperar en una torreta de la Vega. Puedes ir a cualquier nivel.`,
 prize:`Una vez por cuenta. Ganas hasta 80 XP y desbloqueas los cebos de jabalí y ciervo. Aprendes también a preparar el de lince, que se fabrica a partir del nivel ${LYNX_BAIT_LEVEL}.`
},{
 id:'fishing',name:fishingTitle,place:'Charca de Angelón',local:readSoloFishing,
 art:`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <rect width="300" height="152" fill="#115967"/>
 <path fill="#278c91" d="M0 25Q50 56 105 27T220 27T330 27V92H0"/>
 <path d="M201 0v46q0 27-16 20t-3-18" fill="none" stroke="#fff9cd" stroke-width="2.6"/>
 <path fill="#f3a342" stroke="#102e40" stroke-width="4" d="M81 91Q130 35 204 81Q168 127 85 105L49 126L54 93L48 67ZM110 65L144 40L171 65M114 112l28 22 17-21"/>
 <path d="M169 69q-19 18-3 36M80 89l-16 5 15 5" fill="none" stroke="#98512d" stroke-width="4"/>
 <circle cx="181" cy="82" r="6" fill="#102e40"/>
 <g fill="none" stroke="#99dfdb" stroke-width="2"><circle cx="217" cy="73" r="5"/><circle cx="228" cy="54" r="9"/><path d="M0 138h51m130-13h94M12 42h75"/></g>
 </svg>`,
 hint:'El Inversor Misterioso te espera junto al agua en el parque de Angelón. No hace falta haber reservado un piso.',
 localPrize:'Aprende a pescar y desbloquea el Arquillo en este navegador. Solo una vez.',
 prize:'Desbloquea la laguna, los hidropedales y la venta de pescado entero. Hasta 80 XP. Solo una vez.'
},{
 id:'crayfish',name:netTitle,place:'Charca de Angelón',local:readSoloCrayfish,
 art:`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <rect width="300" height="152" fill="#133d4b"/>
 <path fill="#20646d" d="M0 39Q80 82 150 45T300 36V152H0"/>
 <path d="M0 109q51 16 103 1t99 2t98-8" fill="none" stroke="#439399" stroke-width="4"/>
 <g stroke="#a9dbc0" stroke-width="3" fill="none" transform="rotate(-16 150 72)">
 <path d="M95 41L140 -12L203 41M95 41l12 74M203 41l-12 74M106 47l70 76m-42-68 56 60m-80 2 70-68m-42 73 60-68"/>
 <ellipse cx="149" cy="41" rx="54" ry="12"/><ellipse cx="149" cy="77" rx="48" ry="12"/><ellipse cx="149" cy="115" rx="42" ry="10"/></g>
 <g fill="#f46235" stroke="#6b2823" stroke-width="3" stroke-linejoin="round"><path d="M97 97l-29-8q-28-30 6-37l-4 16 16-9q10 9-5 24l23 6M118 86l14-20q-16-26 7-33l3 15 15-10q10 20-15 33l-16 23"/>
 <path d="M84 115l-22 8 18 2-10 14 26-11 20-24-14-1Z"/><ellipse cx="111" cy="97" rx="23" ry="17"/></g>
 <circle cx="105" cy="85" r="4"/><circle cx="120" cy="86" r="4"/></svg>`,
 hint:'Termina «El negocio del sedal» y vuelve a la charca. Lleva a Axel en el Ribera por el desvío de Villanueva de la Fuente.',
 localPrize:'Aprende a usar cangrejeras y desbloquea el río en este navegador. Solo una vez.',
 prize:'Desbloquea el río, las redes y la venta de cangrejos a '+CRAYFISH_PRICE+' monedas por unidad. Hasta 80 XP. Solo una vez.'
},{
 id:'birds',name:birdTitle,place:'Parque de Angelón',local:readSoloBirds,
 art:`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <circle cx="185" cy="68" r="52" fill="#ffdd8d"/>
 <path d="M0 90Q70 55 158 97T310 75V155H0" fill="#4a8a6e"/>
 <path d="M308 80Q186 117 4 131v14Q147 126 237 109l71-14zM91 125L51 91l26 15 31 16Z" fill="#512f27"/>
 <path fill="#94c85c" d="M80 109q-22-37-61-32 19 29 61 32M100 121q-25-40-8-62 24 30 8 62M243 100q6-37 47-46-17 37-47 46M255 98q20 23 47 20-21-26-47-20M111 130q-7 26-61 25 25-23 61-25"/>
 <g stroke="#45251e" stroke-linejoin="round" fill="none" stroke-width="3"><path d="M163 87l-7 24 9 2m-9-2-8 3m31-29 1 21 9 3m-9-3-7 6"/></g>
 <path fill="#202334" d="M145 73l-56 13 12 4-6 10 54-13Z"/>
 <path fill="#fff3db" d="M133 73q26-17 43-34c20-24 47-12 42 13q-4 48-47 45-22-1-38-24Z"/>
 <path fill="#c88a58" d="M130 75q17-13 47-37l16 16q17 27-9 36-26 8-54-15Z"/>
 <path fill="#202334" d="M114 87q36-29 50-31 19-1 16 11-2 17-66 20M173 42q20-33 42-9l-7 10q-24-9-18 17l-15-9Z"/>
 <path fill="#f3bf2c" d="M141 66l12-7 16 17-13 5Z"/>
 <path fill="#e94025" d="M215 32q10 8 2 26l-18 3q10-6 3-16l3-10z"/>
 <path fill="#ffaf49" d="M219 39l16 6-16 5Z"/>
 <circle cx="208" cy="41" r="4" fill="#1b1721"/><circle cx="209" cy="40" r="1.4" fill="#fff"/>
 <path d="M129 79l7-1m1-5 5-1m-2 9 7-1" stroke="#fff3db" stroke-width="2.6"/>
 </svg>`,
 hint:`Termina «${netTitle}» en este modo y busca a Axel entre los árboles del parque. Te prestará lo necesario para atrapar tu primer pájaro.`,
 localPrize:'Desbloquea las jaulas y el cebo de liga para practicar gratis en el parque. Solo una vez.',
 prize:'Desbloquea el equipo en las dos tiendas y la venta de pájaros a Axel. Hasta 80 XP. Solo una vez.'
},{
 id:'nava',name:navaTitle,place:'Cubillico · La Nava',local:readSoloNava,
 art:`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <rect width="300" height="152" fill="#9bd1db"/><circle cx="238" cy="38" r="26" fill="#fff2b0"/>
 <path fill="#8d9149" d="M0 70Q70 46 150 64T300 55V95H0Z"/>
 <path fill="#edb45a" d="M0 82Q145 72 300 79V152H0Z"/>
 <path fill="#a8673b" d="M32 152L144 80 78 152M110 152l43-72-9 72M182 152l-20-72 60 72M258 152l-86-72 128 66v6"/>
 <path fill="#243b3e" d="M114 85V26h54l12 51 24 6v17h-96Z"/>
 <path fill="#d4ece7" d="M121 35h34v31h-34ZM160 35h4l8 31h-12Z"/>
 <path fill="#c7462b" d="M106 23h69v8h-69ZM94 70h113v24H94Z"/>
 <circle cx="115" cy="95" r="31" fill="#243037"/><circle cx="115" cy="95" r="16" fill="#f3d9a8"/>
 <circle cx="192" cy="100" r="20" fill="#243037"/><circle cx="192" cy="100" r="10" fill="#f3d9a8"/></svg>`,
 hint:'Visita primero la Vega y baja por el callejón del 21 de Cubillico. Busca a Jules junto a la valla de la explanada.',
 localPrize:'Una vez en Individual. Abre el camino a la Nava para recorrer sus secanos.',
 prize:'Una vez en Todos contra todos. Abre la Nava, la tienda de Jules y la compraventa de hasta dos parcelas. Ganas 20 monedas y hasta 80 XP.'
},{
 id:'pigs',name:pigTitle,place:'La Nava · Granja de Josua',art:pigArt,
 hint:'Compra una parcela de secano y habla con Josua dentro de las naves, antes de la salida a la Vega. Practica las cuatro faenas con sus gorrinos.',
 prize:'Puedes volver si rechazas el trato. Al comprar el corral por 3.000 monedas ganas hasta 80 XP y cierras la misión. Cada gorrino cuesta 500 monedas.'
},{
 id:'wood',name:woodTitle,place:'Parque de Angelón · La Vega',
 art:`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <rect width="300" height="152" fill="#a3d8d6"/><circle cx="210" cy="50" r="32" fill="#fff0b0"/>
 <path fill="#74904a" d="M0 94Q89 77 161 97T300 77V152H0Z"/>
 ${[20,48,77,107,240,272].map((x,i)=>`<g transform="translate(${x} ${i%3*8})"><path d="M0 112V49" stroke="#67472f" stroke-width="8"/><ellipse cy="41" rx="18" ry="55" fill="${i%2?'#54753d':'#31583b'}"/></g>`).join('')}
 <path fill="#70402a" d="m45 116 127-9 4 35-130 6Zm39-32 84-9 3 35-84 6Z"/>
 <g fill="#ffd38a" stroke="#9d643e" stroke-width="5"><circle cx="47" cy="131" r="16"/><circle cx="89" cy="100" r="16"/><circle cx="100" cy="132" r="16"/></g>
 <g transform="rotate(32 178 80)"><rect x="172" y="12" width="13" height="145" rx="5" fill="#bf773c" stroke="#6a3b25" stroke-width="3"/><path d="M156 23h41l22-10v52L195 51h-39Z" fill="#364354"/><path d="M211 17q8 17 0 44l9 5q9-26 0-54Z" fill="#edf6f6"/></g></svg>`,
 hint:`Tras «${birdTitle}» en Todos contra todos, vuelve con las jaulas vacías al árbol de Axel. Llévalo en coche a la Vega y aprende a fabricar un leñero.`,
  prize:'Mesa de trabajo, primer leñero y acceso a la compra del hacha y la motosierra. Hasta 80 XP. Una vez por cuenta. Puedes hacerla sin tener huerta.'
 },{
 id:'hens',name:henTitle,place:'Parque de Angelón · La Vega',art:henArt,
 hint:`Tras «${woodTitle}», con una huerta de la Vega en propiedad, vuelve al árbol de Axel en Todos contra todos. Aprenderás a cuidar gallinas en un corral de prueba.`,
 prize:'Desbloquea la compra de gallinas, los cuidados, los huevos y la gallinaza. Hasta 80 XP la primera vez. Puedes repetir la lección.'
 },{
 id:'kart',name:kartTitle,place:'El Cubillo · Taller García González',
 art:`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true">
 <rect width="300" height="152" fill="#122945"/>
 <path d="M0 125 300 20v132H0" fill="#15487e"/>
 <g transform="rotate(-7 150 85)"><path fill="#0c121c" d="M46 74h50v48H46zm162 0h50v48h-50Z"/>
 <path fill="#218af0" stroke="#92dcff" stroke-width="3" d="m85 85 43-16 7-25h30l7 25 43 16 15 29H71z"/>
 <path fill="#ffca37" d="M140 47h20l8 40h-36z"/><path stroke="#fff" stroke-width="5" d="M66 103h166m-124-39h84"/>
 <path stroke="#101c29" stroke-width="7" d="M112 64l-12-27h100l-12 27"/></g></svg>`,
 hint:'Viaja a El Cubillo desde la Vega o por la N-322 pasada la Venta Bonanza. Habla con el mecánico en la nave blanca y azul.',
 prize:'Completa dos vueltas de prueba. Recibirás tu kart y acceso al taller, a Circuito y a Carrera. Hasta 80 XP. Solo una vez.'
},{
 id:'sphinx',name:sphinxTitle,place:'Patio de Mayor 31',art:sphinx,
 hint:`Cuando pasen 24 horas desde que reservaste un piso en «${housingTitle}», vuelve al patio del Inversor. Lleva el Ribera granate a Súper M y tráele la esfinge de oro.`,
 prize:`Ganas hasta 80 XP la primera vez. Puedes aportar ${sphinxCost} monedas para el ático del Inversor o rechazar el pago y repetir el encargo.`
}]
const pageSize=5
const day=new Intl.DateTimeFormat('es-ES',{day:'2-digit',month:'short',year:'numeric'})
const hour=new Intl.DateTimeFormat('es-ES',{hour:'2-digit',minute:'2-digit'})
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const cup=icon('M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v1q0 5 5.5 6M18 5h4v1q0 5-5.5 6M12 14v4m-5 3h10l-2-3H9Z')
const flag=icon('M5 22V3m0 1q4-3 8-1t7 0v10q-3 2-7 0t-8 1')
const check=icon('m4 12 5 5L20 6')
const pad=n=>String(n).padStart(2,'0')
function clock(ms){
 if(!Number.isFinite(ms))return '—'
 const seconds=Math.floor(ms/1000)
 return (seconds>=3600?Math.floor(seconds/3600)+':':'')+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60)+
  '<small>,'+String(ms%1000).padStart(3,'0')+'</small>'
}
function stat(label,value,caption=''){
 return `<div><span>${label}</span><b>${value}</b>${caption?'<small>'+caption+'</small>':''}</div>`
}
function flatLabel(flat){
 return FLATS.includes(flat)?flat.charAt(0).toUpperCase()+flat.slice(1):'—'
}
function line(result,index,best,local,kind){
 const {at,elapsed,coins,xp}=result
 const record=elapsed===best
 const diff=record?cup+'Récord':best?'+'+clock(elapsed-best):'—'
 const decision=kind==='pigs'?['Corral '+result.pen,'−3.000 monedas']:kind==='housing'?[flatLabel(result.flat),result.paid?'Reservado':'Rechazado']:
  kind==='sphinx'?[result.paid?sphinxCost+' monedas':'Sin pago',flatLabel(result.flat)]:null
 const prize=local?'':decision?
  `<td class="msFlat">${decision[0]}<small>${decision[1]}</small>${xp?'<small>+'+Number(xp)+' XP</small>':''}</td>`:
  `<td><span class="msPay">${coinIcon}+${Number(coins)}${xp?'<em>+'+Number(xp)+' XP</em>':''}</span></td>`
 return `<tr class="${record?'msBest':''}">
  <td>${index}</td><td>${day.format(at)} <small>${hour.format(at)}${result.fined?' · Multa de Fabio':''}</small></td>
  <td>${clock(elapsed)}</td><td><span class="msDiff">${diff}</span></td>${prize}
 </tr>`
}

function missionSheet(item,stats,local,missions){
 const {runs,best,bestAt,recent}=stats
 const housing=item.id==='housing',sphinx=item.id==='sphinx'
 const paid=(housing||sphinx)&&recent?.find(r=>r.paid)
 const state=paid?(housing?'Piso reservado':'Pago confirmado'):'Completada'
 const sheet=document.createElement('section')
 sheet.className='msSheet'
 sheet.dataset.mission=item.id
 sheet.innerHTML=`
  <div class="msBanner">
   ${item.art}
   <div class="msState ${runs?'msDone':''}">${runs?check+state:flag+'Pendiente'}</div>
   <h3>${item.name}</h3>
   <div class="msPlace">${icon('M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z')}${item.place}</div>
  </div>`
 if(!runs){
  sheet.insertAdjacentHTML('beforeend',`<div class="msEmpty">
   <h4>Aún no has completado esta misión</h4>
   <p>${item.hint}</p>
   <p>${local?item.localPrize||'En Individual puedes practicar y superar tu récord.':item.prize}</p>
  </div>`)
  return sheet
 }
 const average=recent.length?Math.round(recent.reduce((sum,r)=>sum+r.elapsed,0)/recent.length):null
 sheet.insertAdjacentHTML('beforeend',`<div class="msStats">
  ${stat('Veces completada',runs.toLocaleString('es-ES'))}
  ${stat(cup+'Récord personal',clock(best),bestAt?day.format(bestAt):'')}
  ${stat('Último tiempo',clock(recent[0]?.elapsed),recent.length?day.format(recent[0].at):'')}
  ${stat('Media reciente',clock(average),recent.length?recent.length+(recent.length===1?' tiempo':' tiempos'):'')}
 </div>`)
 if(housing){
  const detail=paid?
   `<strong>${flatLabel(paid.flat)} · Reserva confirmada</strong>Pagaste ${PRICE} monedas el ${day.format(paid.at)}. Esta misión ya está cerrada.`:
   'Has rechazado la oferta. Vuelve al patio para ver otro piso.'
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing">${detail}</p>`)
 }
 if(sphinx){
  const detail=paid?
   `<strong>${flatLabel(paid.flat)} · Conservas tu reserva</strong>Pagaste ${sphinxCost} monedas para el ático del Inversor el ${day.format(paid.at)}. Esta misión ya está cerrada.`:
   'Rechazaste el pago y conservas tu reserva. Puedes repetir el encargo en el patio del Inversor.'
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing">${detail}</p>`)
 }
 if(item.id==='wine'){
  const where=local?'en Individual desde este navegador':'en Todos contra todos'
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Bar Nuevo desbloqueado</strong>Ya puedes entrar siempre ${where}.</p>`)
 }
 if(item.id==='hunt'){
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Caza y Montero desbloqueados</strong>Este encargo ya está cerrado. La segunda salida con el Cazador se llama «${poachingTitle}».</p>`)
 }
 if(item.id==='poaching'){
  const next=missions.ambush?.runs?'Has terminado los tres encargos del Cazador.':`Vuelve al portal del Cazador para empezar «${ambushTitle}».`
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Caza furtiva desbloqueada</strong>Ya puedes recoger buitres y linces. ${next}</p>`)
 }
 if(item.id==='ambush'){
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Cebos de caza desbloqueados</strong>En Súper M y el estanco tienes maíz para los jabalíes y manzanas para los ciervos. Desde el nivel ${LYNX_BAIT_LEVEL}, con un gorrión y una perdiz en sus jaulas, puedes preparar un cebo de lince al día en la mesa de trabajo de Axel. Este encargo ya está cerrado.</p>`)
 }
 if(item.id==='crayfish'){
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Río desbloqueado</strong>Para pescar por libre, conduce hasta «Ir al río» en la N-322 hacia Alcaraz. También has desbloqueado «${birdTitle}» con Axel en el parque de Angelón.</p>`)
 }
 if(item.id==='birds'){
  const where=local?'Practica gratis en el parque. Axel te espera en el árbol para recoger tus pájaros.':'Captura pájaros en el parque y en la Vega. Axel te espera en el árbol para comprártelos de uno en uno.'
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Jaulas y cebo de liga desbloqueados</strong>La lección ya está terminada. ${where}</p>`)
 }
 if(item.id==='hens'){
  sheet.insertAdjacentHTML('beforeend','<p class="msNote msHousing"><strong>Cría de gallinas desbloqueada</strong>Desde el nivel 12, fabrica un gallinero con 40 de leña y colócalo en tu huerta. Axel vende las gallinas en su árbol. Compra pienso y vende huevos en Súper M o el estanco.</p>')
 }
 if(item.id==='wood'){
  sheet.insertAdjacentHTML('beforeend',`<p class="msNote msHousing"><strong>Mesa de trabajo desbloqueada</strong>Ya puedes fabricar muebles desde el inventario. En Súper M y en el estanco, abre Huerta → Herramientas para comprar un hacha o una motosierra. Elige cuál usar en la mochila. Axel sigue comprando aves en su árbol.</p>`)
 }
 if(!recent.length){
  sheet.insertAdjacentHTML('beforeend','<p class="msNote">Se conservan las veces completadas y el récord anterior. No hay fechas ni tiempos individuales de esas partidas.</p>')
  return sheet
 }
 const pages=Math.ceil(recent.length/pageSize)
 sheet.insertAdjacentHTML('beforeend',`<div class="msList">
  <h4>Últimos tiempos</h4>
  <table aria-label="Últimos tiempos de ${item.name}">
   <thead><tr><th>N.º</th><th>Fecha y hora</th><th>Tiempo</th><th>Al récord</th>${local?'':housing?'<th>Piso ofrecido</th>':sphinx?'<th>Aportación</th>':'<th>Premios</th>'}</tr></thead>
   <tbody></tbody>
  </table>
  ${pages>1?`<div class="msPages">
   <button type="button" aria-label="Página anterior">‹ Anterior</button>
   <span aria-live="polite"></span>
   <button type="button" aria-label="Página siguiente">Siguiente ›</button>
  </div>`:''}
  ${runs>recent.length?'<p class="msNote">El detalle incluye los últimos '+recent.length+' tiempos guardados. El total y el récord incluyen todas las veces completadas.</p>':''}
 </div>`)
 const [prev,next]=sheet.querySelectorAll('.msPages button')
 function page(n){
  const first=n*pageSize
  sheet.querySelector('tbody').innerHTML=recent.slice(first,first+pageSize).map((r,i)=>line(r,runs-first-i,best,local,item.id)).join('')
  if(pages===1)return
  sheet.querySelector('.msPages span').textContent=(n+1)+' / '+pages
  const focused=document.activeElement
  prev.disabled=n===0
  next.disabled=n===pages-1
  prev.onclick=()=>page(n-1)
  next.onclick=()=>page(n+1)
  if(focused===next&&next.disabled)prev.focus({preventScroll:true})
  if(focused===prev&&prev.disabled)next.focus({preventScroll:true})
 }
 page(0)
 return sheet
}

// Desde la pausa de Individual también funciona en la versión descargada.
export function openMissions(user,request){
 const dialog=document.createElement('dialog')
 dialog.id='missionHistory'
 dialog.setAttribute('aria-labelledby','msTitle')
 dialog.innerHTML=`
  <header>
   <div><small></small><h2 id="msTitle">Misiones</h2></div>
   <button type="button" class="msClose" aria-label="Cerrar misiones">${icon('M5 5l14 14m0-14L5 19')}</button>
  </header>
  <div class="msModes">
   ${request?`<nav aria-label="Modo de juego">
    <button type="button" aria-pressed="true" autofocus>Todos contra todos</button>
    <button type="button" aria-pressed="false">Individual</button>
   </nav>`:'<b>Individual</b>'}
   <span class="msCount"></span>
  </div>
  <div class="missionScroll" tabindex="0"></div>`
 const one=q=>dialog.querySelector(q),body=one('.missionScroll'),count=one('.msCount')
 const tabs=[...dialog.querySelectorAll('nav button')]
 one('header small').textContent=user.name?'Mi perfil  /  '+user.name:'Mi perfil'
 one('.msClose').onclick=()=>dialog.close()
 let active
 async function show(local){
  active?.abort()
  const controller=active=new AbortController()
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(local===(i===1))))
  body.scrollTop=0
  count.textContent=''
  body.setAttribute('aria-busy','true')
  body.innerHTML='<p class="msNotice">Cargando misiones…</p>'
  try{
   const missions=local?null:(await request('history/missions',undefined,controller.signal)).missions
   if(controller.signal.aborted)return
   const progress=local?soloWineProgress(user.id):null
   const showWine=local?progress.wineEligible||progress.wineDone:!!missions.wine
   const showCordero=local?soloCorderoEligible(user.id):!!missions.cordero
   const available=catalog.filter(item=>(!local||item.local)&&(item.id!=='wine'||showWine)&&(item.id!=='cordero'||showCordero))
   const entries=available.map(item=>[item,local?item.local(user.id):missions[item.id]||{runs:0}])
   const done=entries.filter(([,stats])=>stats.runs).length
   count.textContent='Completadas '+done+' / '+entries.length
   body.replaceChildren(...entries.map(([item,stats])=>missionSheet(item,stats,local,missions)))
   if(local)body.insertAdjacentHTML('beforeend','<p class="msNote">Los tiempos de Individual se guardan en este navegador. Las misiones solo dan monedas y experiencia en Todos contra todos.</p>')
  }catch{
   if(controller.signal.aborted)return
   body.innerHTML='<div class="msNotice" role="alert">No se han podido cargar tus misiones.<button type="button">Reintentar</button></div>'
   one('.msNotice button').onclick=()=>{tabs[0]?.focus();show(local)}
  }finally{if(!controller.signal.aborted)body.removeAttribute('aria-busy')}
 }
 tabs.forEach((tab,i)=>tab.onclick=()=>show(i===1))
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if(e.target.closest('nav')&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   const other=tabs.find(tab=>tab!==e.target)
   other.focus();other.click()
  }
 }
 dialog.onkeyup=e=>e.stopPropagation()
 dialog.onclose=()=>{active?.abort();dialog.remove()}
 document.body.append(dialog)
 dialog.showModal()
 show(!request)
}
