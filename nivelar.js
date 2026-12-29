import {fuenteGround} from './shared/fuenteCorreos.js'
import {cubillicoGround} from './shared/cubillicoPatio.js'
// The 5 m DEM smooths the cut into the hillside across the ring itself.
// Preserve the street grade outside the immediate perimeter.
export function nivelar(x,z,original){
  if(x>200&&x<320&&z> -905&&z< -800)return cubillicoGround(x,z,original)
  // El terreno interpolado del solar asomaría por las baldosas bajo la
  // ventana nueva del bar. Rebajar solo esa esquina de la cuadrícula.
  if(x>12&&x<18&&z> -1053&&z< -1047){
    const r=Math.hypot(x-15,z+1050)
    if(r<3)return original-.13*(1-r/3)
  }
  if(x>90&&x<99&&z> -849&&z< -837)return fuenteGround(x,z,original)
  // El MDT interpola en diagonal desde la N-322 hasta las naves. En la
  // calzada de García Lorca el desnivel es longitudinal. El huerto queda
  // por debajo del bordillo y recupera su cota fuera de la franja.
  if(x>83&&x<113&&z> -1191&&z< -1116){
    const axis=z< -1158?98.78-(z+1158)*.119:z< -1134?94.24-(z+1134)*.189:
      94.24+Math.max(0,z+1130)*.195
    const d=x-axis
    const t=Math.min(1,(z+1191)/11,(-1116-z)/10,(10-Math.abs(d))/6)
    if(t>0){
      const street=22.49+(z+1177.43)*.043+d*.013
      return original+(street-original)*t*t*(3-2*t)
    }
  }
  const u=x+164,v=z+965.08,d2=u*u+v*v
  if(d2>=32*32)return original
  if(d2<=19*19)return 19.96
  const t=(Math.sqrt(d2)-19)/13
  return 19.96+(original-19.96)*(t*t*(3-2*t))
}
