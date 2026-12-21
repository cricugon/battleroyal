import {silhouettes} from './weaponPaths.js'
import {getSkin} from '../shared/skins.js'

// Use the same outline as the inventory. Pattern units stay in weapon
// coordinates so a small card and its enlarged preview match.
const finishes={
 stripe:'<path d="M-9 20 2 0h8L-1 20M11 20 22 0h8L19 20"/><path fill="currentColor" d="M2 20 13 0h2L4 20"/>',
 camo:'<path d="M0 5 5 4 9 8 15 7 19 11 15 15 11 15 7 18 2 14 0 15ZM13 0h7v4h-5Z"/><path fill="currentColor" d="M2 6 7 2l4 4-2 2H5ZM12 14l5-3 3 2-5 4Z"/>',
 pixel:'<path d="M0 0h10v5H5v5H0Zm10 10h10v5h-5v5h-5ZM5 8h7v4H5Z"/><path fill="currentColor" d="M12 2h5v5h-5ZM0 13h5v4H0Z"/>',
 hex:'<g stroke="currentColor" stroke-width=".76"><path d="m0 5 3-5h6l3 5-3 5H3zM9 10l3-5h6l3 5-3 5h-6Z" fill-opacity=".72"/><path d="m0 15 3-5h6l3 5-3 5H3z" fill-opacity=".22"/></g>',
 tiger:'<path d="M0 0h9l5 13L7 6l1 7ZM10 20 7 8l6 8 1-3 6 7Z"/><path fill="currentColor" d="M12 0h3l4 9-5-5ZM1 20l-1-8 5 8Z"/>',
 wave:'<path d="M0 8Q5 0 10 8T20 8v7q-5 8-10 0T0 15Z"/><path stroke="currentColor" d="M0 5Q5-3 10 5T20 5" fill="none" stroke-width="1.5"/>',
 marble:'<path d="M0 14 8 9 9 6 18 0h2v3L12 8 9 13 0 16Z" opacity=".8"/><path stroke="currentColor" d="M0 11 6 8 9 3 13 0M3 20l7-5 4-6 6-2M6 8 5 4 0 1" stroke-width="1.3" fill="none"/>'
}
// The lobby and the in-game HUD are separate bundles in the same document.
const prefix='finish'+Math.random().toString(36).slice(2)+'-'
let sequence=0
export function skinIcon(weapon,skinId){
 if(!Object.hasOwn(silhouettes,weapon))return ''
 const skin=getSkin(skinId)
 const {colors:[base,shade,trim],pattern}=skin?.weapon===weapon?skin:
  {colors:['#687685','#253443','#cad6e0'],pattern:'solid'}
 const key=prefix+(++sequence),pistol=weapon==='pistol'
 const transform=pistol?'translate(22 0) scale(2)':'translate(6 9) scale(1.58)'
 const tile=finishes[pattern],fill=tile?'url(#'+key+'p)':pattern==='metal'?'url(#'+key+'m)':base
 const h=pistol?9:14
 return `<svg class="bg-weapon" viewBox="0 0 240 86" style="stroke:none" aria-hidden="true" focusable="false">
  <defs>
   <path id="${key}" fill-rule="evenodd" clip-rule="evenodd" d="${silhouettes[weapon]}"/>
   <clipPath id="${key}c"><use href="#${key}"/></clipPath>
   ${tile?`<pattern id="${key}p" patternUnits="userSpaceOnUse" width="20" height="20" patternTransform="scale(.68)">
    <rect width="20" height="20" fill="${base}"/><g color="${trim}" fill="${shade}">${tile}</g></pattern>`:''}
   <linearGradient id="${key}m" x2="95%" y2="30%">
    <stop stop-color="${shade}"/><stop offset=".18" stop-color="${base}"/><stop offset=".33" stop-color="${trim}"/>
    <stop offset=".4" stop-color="${base}"/><stop offset=".57" stop-color="${shade}"/><stop offset=".79" stop-color="${base}"/>
    <stop offset=".86" stop-color="${trim}"/><stop offset="1" stop-color="${base}"/>
   </linearGradient>
   <linearGradient id="${key}s" x2="0%" y2="100%">
    <stop stop-color="#fff" stop-opacity=".3"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".68" stop-opacity=".13"/><stop offset="1" stop-opacity=".6"/>
   </linearGradient>
  </defs>
  <g transform="${transform}">
   <use href="#${key}" stroke="#030912" stroke-width="1.3" fill="${fill}"/>
   <g clip-path="url(#${key}c)">
    <path d="M0 0h150v42H0z" fill="url(#${key}s)"/>
    <path fill="${shade}" opacity=".87" d="${pistol?'M15 15h70v3H15ZM27 22h13l-6 15H22Z':'M0 0h150v10H0ZM0 19h141v2H0ZM33 24h18l-6 18H33ZM121 12h25v12h-25Z'}"/>
    <path d="M3 ${h}h138M21 25l-3 12m6-12-3 12m6-12-3 12m6-12-3 12" stroke="#fff" stroke-opacity=".5" stroke-width=".65"/>
    <path d="${pistol?'M47 13h25v1H47Zm-9 16h-9l-1 3h9Z':'M32 13h2v10h-2ZM74 12h2v9h-2ZM59 12h13v1H59Zm73 1h2v8h-2ZM54 2h2v9h-2ZM36 29h14v2H36Z'}" fill="${trim}"/>
    <path d="M0 17h120M45 10v12M62 15v7M36 26h12" stroke="#081521" stroke-width=".65" opacity=".55"/>
    <g fill="#07101d" stroke="#ffffff99" stroke-width=".28"><circle cx="40" cy="16" r=".92"/><circle cx="59" cy="16" r=".9"/></g>
   </g>
  </g>
 </svg>`
}
