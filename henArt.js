// Lámina del cuaderno de Axel en la ficha de misión y el mostrador del árbol.
function hen(x,y,size,feather,wing){
 return `<g transform="translate(${x} ${y}) scale(${size})">
  <ellipse cx="0" cy="5" rx="33" ry="5" fill="#66532b" opacity=".27"/>
  <path d="M-6-15v18l7 1m5-18v16l7 2" fill="none" stroke="#984316" stroke-width="3" stroke-linecap="round"/>
  <path d="M-18-14Q-41-22-39-45L-22-36-24-49Q-9-44-8-28" fill="#34413b"/>
  <path d="M-27-28Q-23-40 0-35Q5-58 20-54Q32-53 29-34Q32-8 9-5Q-24-3-27-28" fill="${feather}"/>
  <path d="M-26-26Q-1-45 9-24Q3-6-21-19L-15-23Z" fill="${wing}"/>
  <path d="M8-52Q2-63 13-60Q17-71 22-60Q32-64 28-53L22-49Z M26-37q8 11 1 11q-5 0-5-10" fill="#c13e20"/>
  <path d="M28-44l13 6-14 3Z" fill="#f6971c"/><circle cx="21" cy="-44" r="3" fill="#1e2524"/>
 </g>`
}
export const henArt=`<svg class="msField" viewBox="0 0 300 152" aria-hidden="true" fill="none" stroke="none">
 <rect width="300" height="152" fill="#a2dcd4"/><circle cx="232" cy="35" r="22" fill="#fff5c3"/>
 <path d="M0 64Q66 40 158 71Q232 50 300 65V152H0" fill="#719156"/>
 <path d="M0 88Q144 68 300 85V152H0" fill="#eaba70"/>
 <path d="M129 53H300M129 73H300M159 41v50m43-50v47m41-47v47m41-47v47" stroke="#fff1cd" stroke-width="7"/>
 <path d="M18 45L70 10l54 35v57H18Z" fill="#af5635"/>
 <path d="M32 44v58m16-58v58m16-58v58m16-58v58m16-58v58m16-58v58" stroke="#974229" stroke-width="3"/>
 <path d="M7 52L70 9l65 43" stroke="#653928" stroke-width="11"/>
 <path d="M44 102V61h43v41" fill="#46281b" stroke="#ffe0a6" stroke-width="6"/>
 <path d="M42 102h47l-22 29H8Z" fill="#ae7d46"/>
 ${hen(66,123,.72,'#f8e6bf','#d3ac74')}
 ${hen(235,110,.78,'#ad4b2b','#873827')}
 ${hen(149,136,1.35,'#fff9e9','#e9cea6')}
 <path d="M191 131q42-13 81 0l-9 13h-60Z" fill="#a76836"/>
 <g fill="#fff8d5"><ellipse cx="217" cy="128" rx="8" ry="10"/><ellipse cx="234" cy="125" rx="9" ry="12"/><ellipse cx="250" cy="130" rx="8" ry="9"/></g>
 <path d="M195 133l19 2 12-4 14 6 29-6" stroke="#f4cb5c" stroke-width="5"/>
</svg>`
