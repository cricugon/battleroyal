// Las claves de los acabados son permanentes. Cambiar el orden o traducir
// el catálogo no modifica las colecciones guardadas en las cuentas.
export const WEAPONS=['pistol','smg','rifle','marksman','shotgun','sniper']
export const TIERS=[
 {name:'Común',color:'#b8c8d6',price:6},
 {name:'Poco común',color:'#62e5a1',price:18},
 {name:'Rara',color:'#57b8ff',price:45},
 {name:'Épica',color:'#d293ff',price:120},
 {name:'Legendaria',color:'#ffc750',price:300}
]

// Clave, nombre, dibujo y colores de base, contraste y detalle.
const finishes=[
 [
  ['clay','Arcilla','solid','b05e42 562f29 ffc49d'],
  ['olive','Olivo','solid','748448 34402d d0d693'],
  ['slate','Pizarra','stripe','536c87 2b394a a3cacb'],
  ['sand','Arena','solid','dcb87c 755d40 f9e9c2'],
  ['wine','Garnacha','solid','9b3347 482234 e7aa95'],
  ['fir','Pinar','stripe','328466 1f4036 a7d8ac'],
  ['night','Asfalto','solid','333646 151a25 c0c6d0'],
  ['sea','Ultramar','solid','3162a3 192d52 92c9ff'],
  ['saffron','Azafrán','stripe','d38636 794221 ffe282'],
  ['fog','Bruma','solid','aebfbe 53666c e9ffff'],
  ['plum','Ciruela','stripe','885c9b 4a3457 e6acd9'],
  ['rust','Óxido','camo','9d7050 69432e d59965']
 ],[
  ['road','Carretera','stripe','ff6d21 242830 ffde8b'],
  ['sage','Romero','camo','acc87e 365c4e d3df9e'],
  ['coral','Coral','wave','fa6d68 9e314a ffcc91'],
  ['ice','Ventisca','camo','e7fcff 446b8b a1cedf'],
  ['lagoon','Laguna','wave','1eb9bb 145679 9bf4ce'],
  ['soil','Barbecho','pixel','ac854c 564634 ffce79'],
  ['flint','Sílex','hex','828999 36353f f6f2d6'],
  ['orchid','Orquídea','stripe','dd5299 702e6a ffc6e5'],
  ['hazard','Peligro','stripe','f7cc37 252631 fff2a3'],
  ['field','Monte bajo','pixel','729941 293d2d bfc883'],
  ['petrol','Gasolina','hex','237592 192d43 49e5eb'],
  ['dusk','Anochecer','camo','706ab8 302b52 bfbdec']
 ],[
  ['pool','Piscina','pixel','27e1df 165e9a eefffb'],
  ['lava','Magma','tiger','f05224 3c1d2b ffc833'],
  ['jade','Jade','marble','18c68a 135550 dbfaff'],
  ['rally','Rally','stripe','f3313c 192c51 ffffff'],
  ['berry','Mora','camo','893ee5 39176f f489db'],
  ['reef','Arrecife','wave','138bb8 153d77 ff937d'],
  ['venom','Veneno','hex','b7ee27 223b44 82d338'],
  ['tundra','Tundra','tiger','d5e7f2 213458 6bdaf2'],
  ['copper','Cobre','metal','e18d5b 6c2f21 ffe0b3'],
  ['blush','Cerezo','marble','ffacbc b33260 fff5e7'],
  ['nightfall','Trasnoche','pixel','414695 150e3d 56f6e2'],
  ['honey','Panal','hex','e8a40d 65372b fff58a']
 ],[
  ['aurora','Aurora','wave','46ffd1 452186 fa65ea'],
  ['cyber','Cortocircuito','pixel','ff389a 211739 38eafa'],
  ['ruby','Rubí','metal','ea1744 571130 ffd0c6'],
  ['plasma','Plasma','marble','9042fa 280955 68f9ff'],
  ['hornet','Avispón','tiger','ffdf18 191629 ff6559'],
  ['moon','Plata lunar','metal','e4f4ff 5963a2 ffffff'],
  ['glacier','Glaciar','hex','24e1ff 232368 ffffff'],
  ['firefly','Luciérnaga','camo','6cff72 082e47 ebff60'],
  ['flare','Llamarada','wave','ff8023 911047 fff891'],
  ['zebra','Cebra','tiger','fcfaf7 1c1822 ff3188'],
  ['comet','Cometa','stripe','4266ff 18095c 51fffa'],
  ['quartz','Cuarzo','marble','fff3eb 7f4e94 ff82af']
 ],[
  ['gold','Oro puro','metal','ffbc28 93470c fff9b0'],
  ['onyx','Ónix real','marble','202036 070914 ffcc52'],
  ['dragon','Dragón','hex','ed223c 43112c ffd454'],
  ['crown','Corona','stripe','6121ba 2c114d ffea60'],
  ['opal','Ópalo','marble','80fafb 6544ef ffe78c'],
  ['midas','Midas','tiger','ffcf35 2b2029 fff8be'],
  ['eclipse','Eclipse','wave','391358 060c27 ff873c'],
  ['emerald','Esmeralda','metal','17e2a2 00474b ffc942'],
  ['porcelain','Porcelana','marble','fff6df 587191 f8ac29'],
  ['nova','Supernova','pixel','f443aa 3615aa fff24f'],
  ['sapphire','Zafiro','metal','236dff 19096c 89fff8'],
  ['phoenix','Fénix','tiger','ff5317 a00832 fff469']
 ]
]
export const SKINS=WEAPONS.flatMap(weapon=>finishes.flatMap((list,tier)=>
 list.map(([key,name,pattern,palette])=>({
  id:weapon+'-'+key,weapon,tier,name,pattern,colors:palette.split(' ').map(c=>'#'+c)
 }))))
const byId=new Map(SKINS.map(s=>[s.id,s]))
export const getSkin=id=>byId.get(id)??null

// Cada ranura admite únicamente una skin de su tipo. La ausencia de una
// clave selecciona el aspecto original del arma.
export function validLoadout(loadout){
 return loadout!==null&&typeof loadout==='object'&&!Array.isArray(loadout)&&
  Object.entries(loadout).every(([weapon,id])=>getSkin(id)?.weapon===weapon)
}
