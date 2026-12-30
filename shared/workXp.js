// Las acciones pequeñas se contabilizan en veinteavos de XP. El nivel
// y los premios de misiones y duelos siguen usando puntos enteros.
export const XP_UNIT=20
export const workTasks={
 pigs:{label:'Ganadería',action:'Completar el cuidado diario de un gorrino',units:10},
 hens:{label:'Gallinero',action:'Completar el cuidado diario de una gallina',units:10},
 hunt:{label:'Caza',action:'Abatir un ciervo, jabalí, buitre o lince',units:100},
 smallGame:{label:'Caza menor',action:'Abatir una pieza menor',units:40},
 skin:{label:'Despiece',action:'Despellejar una pieza',units:20},
 sellGame:{label:'Venta de caza',action:'Vender una pieza mayor entera',units:60},
 sellPart:{label:'Venta de caza',action:'Vender una pieza menor o una parte',units:20},
 fish:{label:'Pesca',action:'Pescar y guardar un pez',units:40},
 sellFish:{label:'Venta de pesca',action:'Vender un pez',units:20},
 crayfish:{label:'Cangrejera',action:'Recoger 20 cangrejos',units:1,example:20},
 sellCrayfish:{label:'Venta de cangrejos',action:'Vender 20 cangrejos',units:1,example:20},
 bird:{label:'Captura de aves',action:'Enjaular un pájaro de tu palo',units:40},
 sellBird:{label:'Venta a Axel',action:'Vender un pájaro a Axel',units:20},
 sow:{label:'Siembra',action:'Sembrar 10 casillas labradas',units:2,example:10},
 water:{label:'Riego',action:'Regar a mano 20 plantas',units:1,example:20},
 harvest:{label:'Cosecha',action:'Cosechar 4 casillas maduras',units:5,example:4},
 sellCrop:{label:'Venta de cosecha',action:'Vender 20 frutos',units:1,example:20},
 chop:{label:'Tala',action:'Terminar de talar un chopo',units:20},
 craft:{label:'Carpintería',action:'Fabricar muebles (por cada 10 de leña)',units:2,example:10},
 craftBait:{label:'Mesa de trabajo',action:'Fabricar un cebo de lince',units:40}
}

export function workUnits(kind,count=1){
 if(!Object.hasOwn(workTasks,kind)||!Number.isSafeInteger(count)||count<=0)return 0
 const units=workTasks[kind].units*count
 return Number.isSafeInteger(units)?units:0
}
