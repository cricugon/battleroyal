// Dibujos de las dos recetas vistos desde el frente de los modelos.
const log=(x,y)=>'<g transform="translate('+x+' '+y+')">'+
 '<path d="M-3-7l27-9q10-2 10 5 1 7-5 9L3 7Z" fill="#794932"/>'+
 '<circle r="7.5" fill="#f3c27c" stroke="#573421" stroke-width="2"/><circle r="3.6" fill="none" stroke="#c57e43" stroke-width="1"/>'+
 '<path d="M0-7L1-4" stroke="#8e5125" stroke-width="1"/></g>'

const rack='<path fill="#64432d" d="M31 88V29l37-13v62zm83 15V37l37-13v68z"/>'+
 '<path fill="#a16a38" d="M30 81l38-14 83 11-36 15z"/>'+
 '<path fill="#70462b" d="M32 43l84 14v6L32 51zM68 20v56l-7 3V19zm75 6v59l8-5V25z"/>'+
 [4,3,2].map((n,j)=>Array.from({length:n},(_,i)=>log(48+i*16+j*8,74+i*2-j*13)).join('')).join('')+
 '<path fill="#d79756" d="M31 28l7 1v61l-7-1zm78 9 7 1v63l-7-1zM31 81l85 12v6L31 87z"/>'+
 '<path fill="#af763c" d="M116 71l35-13v9l-35 13zm0-23 35-13v8l-35 13zm0 45 35-13v7l-35 13z"/>'+
 '<path fill="#376561" d="M23 27l44-14 93 9-39 19z"/><path fill="#233f41" d="M23 27l98 14 39-19v5l-39 20-98-14z"/>'+
 '<path d="M35 28l42-14M50 30l41-14M65 32l42-14M80 34l41-15M95 36l41-15M110 38l41-16" stroke="#81ada1" stroke-width="2"/>'

const shed='<path d="M25 42l84-27 53 16v44l-86 27-51-12z" fill="#513827"/>'+
 '<path fill="#a76b3b" d="M25 89l83-25 55 10-86 26z"/>'+
 '<path d="M105 34v35m55-39v48m-27-40v49M104 47v48" stroke="#d79554" stroke-width="5"/>'+
 '<path fill="#8f582e" d="M31 84V63l18-6 16 4v22L47 87Z"/><path fill="#e1a158" d="M31 64l17 4v20l-17-4Z"/>'+
 '<path d="M35 65v19m9-17v19" stroke="#734e37" stroke-width="2"/>'+
 '<path fill="none" stroke="#c9904d" stroke-width="4" d="M26 48l16 16M74 54 60 66M50 50V25M74 66l20-22m12 4 11 12m16-21 12 12M160 35l-10 14"/>'+
 '<path d="M25 44v48m51-39v49" stroke="#f1b56c" stroke-width="6"/>'+
 '<path d="M25 88v7m51 2v7m28-13v6m29-14v6m27-14v5" stroke="#aaa493" stroke-width="9"/>'+
 '<path d="M15 43 48 22l86-15 33 25-87 24z" fill="#376561"/><path d="M15 43 48 22l32 34z" fill="#815030"/>'+
 '<path d="M15 43 48 22l32 34 87-24M24 49l53 10" fill="none" stroke="#e0a061" stroke-width="4"/>'+
 '<path d="M55 21l31 33M66 20l32 31M77 18l31 29M88 16l32 28M99 14l32 27M110 12l31 26M121 10l32 25M132 8l33 25" stroke="#82afa5" stroke-width="2"/>'+
 '<path d="M80 56l87-24m-119-10 86-15" stroke="#274647" stroke-width="4"/>'

export function illustration(kind){
 return '<svg viewBox="0 0 180 114" aria-hidden="true"><ellipse cx="92" cy="93" rx="72" ry="12" fill="#090d0d" opacity=".34"/>'+(kind==='rack'?rack:shed)+'</svg>'
}
