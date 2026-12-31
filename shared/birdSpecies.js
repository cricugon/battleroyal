export const sizes=['pequeño','mediano','grande']

// La ficha en el inventario y los anuncios usan el plumaje del modelo del mundo.
export const birdColours={
 pardo:0x9d6943,canela:0xce7740,blanco:0xfff6e8,negro:0x272738,bronce:0x8e532b,
 rojo:0xe73520,amarillo:0xffd828,dorado:0xffad0c,naranja:0xff8622,
 gris:0x8999af,pinto:0x394559,tornasol:0x306979,parda:0xac774e,
 roja:0xb34d2b,blanca:0xfff8ea,azul:0x477fbe
}

// Cada fila de precios corresponde a un plumaje. Dentro de ella van
// los tres tamaños, de menor a mayor. La tasación no cambia al vender.
export const species={
 gorrion:{name:'Gorrión',colors:['pardo','canela','blanco'],prices:[[30,35,45],[40,50,60],[175,220,310]]},
 mirlo:{name:'Mirlo',colors:['negro','bronce','blanco'],prices:[[35,45,55],[65,80,105],[210,285,420]]},
 jilguero:{name:'Jilguero',colors:['rojo','amarillo','dorado'],prices:[[45,55,75],[85,120,165],[300,425,600]]},
 canario:{name:'Canario',colors:['amarillo','naranja','rojo'],prices:[[60,75,95],[115,150,210],[300,500,700]]},
 palomo:{name:'Palomo',colors:['gris','pinto','blanco','tornasol'],prices:[[75,95,120],[135,180,245],[270,340,500],[550,725,900]]},
 perdiz:{name:'Perdiz',colors:['parda','roja','blanca'],prices:[[30,40,55],[55,75,115],[160,250,450]]},
 torcaz:{name:'Torcaz',colors:['gris','azul','blanca'],prices:[[35,50,65],[70,105,155],[280,430,900]]}
}

function specimen(id,key,color,size){
 const row=species[key],price=row.prices[color][size]
 return {id,species:key,name:row.name,color:row.colors[color],size:sizes[size],price,rare:price>=150}
}
export const lessonBird=()=>specimen('lesson','jilguero',0,1)

export function rollBird(zone,id,random=Math.random){
 const r=random(),plume=random(),size=random()
 const key=zone==='vega'?(r<.65?'perdiz':'torcaz'):
  r<.62?'gorrion':r<.80?'mirlo':r<.91?'jilguero':r<.97?'canario':'palomo'
 const color=key==='palomo'?(plume<.7?0:plume<.92?1:plume<.98?2:3):
  plume<.83?0:plume<.99?1:2
 return specimen(id,key,color,size<.6?0:size<.91?1:2)
}

export function validBird(bird){
 if(!bird||typeof bird.id!=='string'||!bird.id||bird.id.length>64||typeof bird.species!=='string'||
  !Object.hasOwn(species,bird.species))return false
 const row=species[bird.species],color=row.colors.indexOf(bird.color),size=sizes.indexOf(bird.size)
 return bird.name===row.name&&color>=0&&size>=0&&row.prices[color][size]===bird.price&&bird.rare===(bird.price>=150)
}
