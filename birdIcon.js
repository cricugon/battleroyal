import {birdColours} from './shared/birdSpecies.js'

// Las únicas partes variables del dibujo provienen de la paleta del juego.
export function birdPortrait({species,color}){
 const ink='#202937',white='#fffae8'
 const plumage=Object.hasOwn(birdColours,color)?'#'+birdColours[color].toString(16).padStart(6,'0'):ink
 const finch=species==='jilguero',sparrow=species==='gorrion',partridge=species==='perdiz'
 const pigeon=species==='palomo'||species==='torcaz',pied=color==='pinto'
 const body=finch?'#dfb174':plumage
 const bill=partridge?'#ef4a29':species==='mirlo'||pigeon?'#f4af37':'#eacf9e'
 return `<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="none">
  <circle cx="32" cy="32" r="30" fill="#6ba6a2"/>
  <circle cx="32" cy="32" r="27" fill="#446f72"/>
  <path fill="#f3b550" d="m27 43-2 10h6l-3-2 2-8m3 0 1 10h6l-4-2v-8"/>
  <path stroke="#fcc872" stroke-width="2.8" stroke-linecap="round" d="m11 55 42-4"/>
  <path fill="${body}" d="M4 48 22 32Q28 27 33 17C40 4 57 12 53 26Q49 56 19 44L7 51Z"/>
  <path fill="${bill}" d="m52 18 10 5-10 2Z"/>
  ${pigeon?`<path fill="${color==='blanco'?white:'#69d1b3'}" d="M32 21Q39 28 51 24L49 30Q38 35 29 27Z"/>
   <path fill="${species==='torcaz'?white:'#9153a4'}" d="M28 25Q35 31 43 31L38 35 25 30Z"/>`:''}
  ${finch||sparrow||partridge?`<path fill="${white}" d="M33 16Q40 20 53 18L51 28Q40 34 31 24Z"/>
   <path fill="${ink}" d="M33 17Q45 21 51 17L51 21 35 23Z"/>`:''}
  ${finch?`<path fill="${ink}" d="M29 24Q35 4 50 13L46 16Q39 14 35 26Z"/>
   <path fill="${plumage}" d="M43 12Q55 11 53 25L47 28Q41 22 43 12Z"/>`:''}
  <path fill="${finch?ink:pied?white:body}" d="M8 43Q24 20 34 28Q45 37 8 43Z"/>
  <path fill="#0003" d="M8 43Q24 20 34 28Q45 37 8 43Z"/>
  <path fill="${finch?'#ffda27':pied?ink:white}" opacity="${pigeon||finch?1:.52}" d="M21 31 26 28 32 38 26 40Z"/>
  ${partridge?'<path stroke="#462922" stroke-width="2" d="m22 42 3 4m3-5 3 6m3-8 3 7m2-9 3 6"/>':''}
  <circle cx="46" cy="18.8" r="3" fill="#ffe7a4"/><circle cx="46" cy="19" r="2" fill="#171c26"/>
 </g></svg>`
}

export const cageIcon=`<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <g stroke="#402a15" stroke-width="2">
  <path d="M10 51V32a22 22 0 0 1 44 0v19Z" fill="#153d48"/>
  <rect x="7" y="49" width="50" height="12" rx="4" fill="#a96c29"/>
 </g>
 <g stroke="#ffd076" stroke-width="3">
  <circle cx="32" cy="6" r="4"/>
  <path d="M10 50V32a22 22 0 0 1 44 0v18M8 50h48M10 59h44"/>
  <path d="M21 46V30q0-12 11-19 11 7 11 19v16M32 11v35M12 25h40" stroke="#be955a" stroke-width="1.7"/>
  <path d="M15 44h34" stroke="#e59842"/>
 </g>
 <g stroke="none">
  <path fill="#f3a12f" d="m31 39-2 6h3l2-6m3-1-1 7h3l1-8m3-11 7 5-7 1Z"/>
  <path fill="#ffda42" d="M15 41q9-7 12-10c3-4 3-10 11-10 4 0 7 4 7 9-1 7-5 12-13 12l-7-2Z"/>
  <path fill="#f85b26" d="M32 24q9-8 13 3l-1 5q-8 2-12-8Z"/>
  <circle cx="39" cy="27" r="2" fill="#1d1922"/>
  <path fill="#273140" d="M14 39q6-10 13-11c9-2 11 8 3 10Z"/>
  <path fill="#ffbb27" d="m23 31 5-2 4 8-5 1Z"/>
  <rect x="12" y="52" width="40" height="4" rx="2" fill="#296873"/>
  <rect x="28" y="52" width="8" height="4" rx="1" fill="#ffe49d"/>
 </g>
</svg>`
