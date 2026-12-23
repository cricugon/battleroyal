// Pies de Javier y desplazamiento hasta su escondite al agacharse.
export const sites={
 calvario:{x:121.95,y:49.378,z:-679.32,hideX:-1.6},
 bolea:{x:30.06,y:50.702,z:-691.5,hideX:0}
}

export function ambushSite({x,z}){
 // Camino de Bolea entre las dos tapias de piedra.
 if(x>=23.4&&x<=29.5&&z>=-711.5&&z<=sites.bolea.z)return 'bolea'
 // Por Mayor se ve desde unos 20 m. Si se cruza la era, esperar a
 // rebasar la cruz del Calvario para que no tape al tirador.
 if(x>=121&&x<=150&&z>=(x<=128?-699.8:-691)&&z<=sites.calvario.z)return 'calvario'
}
