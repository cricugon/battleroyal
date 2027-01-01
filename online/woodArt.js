// Dibujos de las recetas vistos desde el frente de los modelos.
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

const door='<path fill="#a66436" d="M1 7h30v61H1zm0 63h30v10H1z"/>'+
 '<path fill="#1e3434" d="M4 10h24v55H4z"/>'+
 '<path fill="#d8914c" d="M1 7h30v3H1zM1 65h30v3H1z"/>'+
 '<path fill="#2a3432" d="M0 16h8v4H0zM0 56h8v4H0zm10 17h12v4H10zm16-43h4v14h-4z"/>'+
 '<path fill="#bfd1c8" d="M16 14h2v23h1v9h-5V36h2Z"/>'+
 '<path fill="#edab62" d="M13 30h3v7h-3zm2 15h4l-3 9-1 8H8l3-14 3 1Z"/>'+
 '<path fill="#ffce6c" d="M15 13h4v2h-4zm-4 28h3v3h-3zm1 33h8v2h-8z"/>'
const armory='<path fill="#392921" d="M52 90h7v10h-7zm54 7h7v10h-7zm16-7h7v10h-7z"/>'+
 '<path fill="#754428" d="M113 20l18-7v79l-18 7z"/>'+
 '<path fill="#a86536" d="M117 25l11-4v68l-11 5z"/>'+
 '<path fill="#c98641" d="M114 25l17-7v4l-17 7zm0 62 17-7v4l-17 7z"/>'+
 '<g transform="matrix(1 .11 0 1 50 12)"><path fill="#583322" d="M0 4h64v79H0z"/>'+
 door+'<g transform="translate(64 0) scale(-1 1)">'+door+'</g>'+
 '<path fill="#eaa358" d="M-1 3h66v3H-1zm0 78h66v3H-1z"/>'+
 '<path fill="#f3bd56" d="M25 34h14v10H25z"/><path stroke="#45301c" stroke-width="2" d="M32 37v4"/>'+
 '<circle cx="32" cy="38" r="1.8" fill="#45301c"/></g>'+
 '<path fill="#547d76" d="M46 10l19-7 72 8-19 7z"/><path fill="#354743" d="M46 10l72 8 19-7v5l-19 7-72-8z"/>'+
 '<path stroke="#8eb3a4" stroke-width="1.6" d="M46 10l72 8 19-7" fill="none"/>'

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

// La puerta y las contraventanas del porche miran al sur, hacia el jugador.
const windowPane='<rect x="0" y="0" width="15" height="15" fill="#284947" stroke="#ffe2af" stroke-width="2"/>'+
 '<path d="M1 1h13L1 14z" fill="#648d86"/><path d="M7.5 0v15M0 7.5h15" stroke="#ffe2af" stroke-width="1.5"/>'
const cabin='<path fill="#744223" d="M19 48l101 7v45L20 89zm101 7 39-13v40l-39 18z"/>'+
 '<path d="M121 61l37-14m-37 20 37-14m-37 20 37-15m-37 21 37-15m-37 21 37-15m-37 21 37-15" stroke="#995c32" stroke-width="4"/>'+
 '<path fill="#355951" d="M11 49 67 19l43-10 57 33-46 17Z"/>'+
 '<path d="m66 20 56 37M76 18l56 36M87 15l56 35M98 12l56 34M110 10l56 32" stroke="#648d77" stroke-width="2"/>'+
 '<path fill="#603821" d="m121 57 46-17v5l-46 17z"/>'+
 '<path fill="#a28d7e" d="M124 26V9h12v24l-7 2Z"/><path fill="#c6b7a4" d="M124 9h6v21l-6-4Z"/>'+
 '<path fill="#a65334" d="M122 8l7-1 9 2v3l-7 1-9-2zm1 6 8 2 6-1v3l-6 1-8-2Z"/>'+
 '<g transform="matrix(1 .1 0 1 19 10)">'+
 '<path fill="#c4874f" d="M0 37 48 4l50 33v39H0Z"/>'+
 '<path d="M6 38h87M16 31h63M26 24h43M1 54h96M1 61h96M1 68h96" stroke="#92532d" stroke-width="2"/>'+
 '<path d="M-6 41 48 3l55 38M1 38v40h96V38M35 75V48h27v28" fill="none" stroke="#603821" stroke-width="5"/>'+
 '<path d="M-6 38 48 0l55 38" fill="none" stroke="#d89c5e" stroke-width="3"/>'+
 '<circle cx="48" cy="24" r="7" stroke="#ffe2af" stroke-width="2" fill="#284947"/>'+
 '<path d="M48 18v12M42 24h12" stroke="#ffe2af" stroke-width="1.5"/>'+
 '<g transform="translate(9 52)">'+windowPane+'</g><g transform="translate(73 52)">'+windowPane+'</g>'+
 '<path fill="#192426" d="M38 49h22v28H38z"/>'+
 '<path fill="#326158" d="M28 52l9-3v26l-9 4zM61 49l9 3v27l-9-4z"/>'+
 '<path d="m29 54 7 18m26 0 7-18" stroke="#648d77" stroke-width="2"/>'+
 '<path fill="#db975a" d="M-5 80 0 75h98l-6 5z"/><path fill="#67391e" d="M-5 80h97v4H-5z"/>'+
 '<path d="M0 47v34m90 0V47M0 57l10-10m70 0 10 10" stroke="#844722" stroke-width="5"/>'+
 '<path fill="#416d60" d="M-8 47 0 36h98l-5 11Z"/>'+
 '<path d="M-8 47H93" stroke="#603821" stroke-width="4"/>'+
 '<path d="M-8 45H93M0 36h98" stroke="#82a789" stroke-width="2"/></g>'

// Pluma parda y pluma listada, atadas a una bolsa con una huella.
const lynxBait='<path d="M82 42C65 13 43 8 24 11l10 15 13 1-8 3Q51 46 82 42Z" fill="#b77442"/>'+
 '<path d="M24 11Q60 5 82 42L56 25l-2-8-1 6Z" fill="#f3c790"/>'+
 '<path d="M31 14Q68 29 89 49" stroke="#794527" stroke-width="2.7" fill="none"/>'+
 '<path d="M91 46Q100 6 152 6L139 26l-15 3 10 2Q117 48 91 46Z" fill="#f6e8cd"/>'+
 '<path d="M101 25l9 1 1-11 7-3-3 15 14 4-6 5-15-6-3 8-7-2 2-8zm24-15 5-1-2 10 12 5-7 3-11-6Z" fill="#916448"/>'+
 '<path d="M143 11Q110 23 89 49" fill="none" stroke="#603821" stroke-width="2.7"/>'+
 '<path d="M72 40 62 25l13 3 7-9 12 7 11-6 9 10-7 10Q150 98 99 100H75Q31 95 72 40Z" fill="#804924"/>'+
 '<path d="m69 27 9 4 5-9 11 8 11-7 4 7-5 9H78Z" fill="#cb8a4c"/>'+
 '<path d="M76 42Q37 95 76 96h20Q132 94 102 42Z" fill="#c78145"/>'+
 '<path d="M75 44Q51 80 66 86L87 47 79 70 102 43" fill="#de9c59"/>'+
 '<path d="M71 38q18 5 37 0M71 43q18 5 37 0m-4-1 16 24m-16-24 19 10" fill="none" stroke="#f4d395" stroke-width="3"/>'+
 '<g fill="#603821" transform="translate(90 70)"><path d="M-11 6Q0-12 11 6Q14 15 0 11Q-14 15-11 6Z"/>'+
 '<ellipse cx="-5" cy="-8" rx="3.3" ry="5"/><ellipse cx="5" cy="-8" rx="3.3" ry="5"/>'+
 '<ellipse cx="-13" cy="-2" rx="3" ry="4"/><ellipse cx="13" cy="-2" rx="3" ry="4"/></g>'

const coop='<path fill="#8a5927" d="M37 33h78v57H37z"/>'+
 '<path fill="#6a422d" d="M115 33l33-6v45l-33 18Z"/>'+
 '<path d="M114 42 147 31M114 50 147 39M115 58l32-11m-32 19 32-11m-32 19 32-11" stroke="#99653a" stroke-width="3"/>'+
 '<path fill="#bb8044" d="M37 33 76 9l39 24zM41 38h68v49H41z"/>'+
 '<path fill="#d46c36" d="m76 10 35-6 44 24-37 12z"/>'+
 '<path d="m86 9 42 28M98 8l42 25M109 6l41 24" stroke="#b04627" stroke-width="3"/>'+
 '<path d="M29 38 76 10l42 28 37-10" stroke="#f7c080" stroke-width="5"/>'+
 '<path d="M60 92V42h31v50" fill="#492d1b" stroke="#ffdc91" stroke-width="4"/>'+
 '<path fill="#d5aa5e" d="m37 80 78-3 32 2-36 24H12Z"/>'+
 '<path stroke="#63391b" stroke-width="5" d="M17 68v37m27-37v37m46-37v37m25-37v37m29-59v36"/>'+
 '<path stroke="#e9b470" stroke-width="4" d="M14 79h33m-33 14h33m40-14h28l30-23m-58 37h28l30-23"/>'+
 '<path stroke="#944126" stroke-width="3" d="M67 87v12m9-12v12"/>'+
 '<path fill="#f3e5b3" d="M48 62q18 16 24 3c0-19 18-21 17-3l-2 17c-4 18-33 19-39-17Z"/>'+
 '<path fill="#d39545" d="m87 57 11 5-11 3Zm-29 15q22-4 17 10-13 6-17-10Z"/>'+
 '<path fill="#cf2f27" d="M76 53q-5-13 2-9 3-10 7 0 10-5 2 9Z"/><circle fill="#342215" cx="83" cy="58" r="2"/>'

// Las tres cúpulas de latón descansan en un banco abierto por los dos lados.
const cage=(x,plume,wing)=>'<g transform="translate('+x+' 39)">'+
 '<path d="M1 34V15a15 15 0 0 1 30 0v19Z" fill="#192c30"/>'+
 '<path d="M4 28h24" stroke="#dc9850" stroke-width="2"/>'+
 '<path fill="'+plume+'" d="M3 27l9-10q4-13 12-5c4 9-5 17-13 13Z"/>'+
 '<path fill="'+wing+'" d="M7 23q5-10 12-5-2 7-12 5Z"/>'+
 '<circle cx="21" cy="13" r="1.5" fill="#15232e"/><path d="m25 13 5 2-5 1Z" fill="#ff9546"/>'+
 '<path stroke="#e9b55d" stroke-width="1.2" fill="none" d="M9 33V14Q9 5 16 1q7 4 7 13v19M16 1v32M1 10h30"/>'+
 '<path stroke="#ffda91" stroke-width="2" fill="none" d="M1 34V15a15 15 0 0 1 30 0v19M0 33h32"/>'+
 '<rect x="-1" y="34" width="34" height="5" rx="2" fill="#388780"/></g>'
const aviary='<path fill="#724529" d="M20 30h8v68h-8zm128 0h8v68h-8z"/>'+
 '<path d="M24 96V31l16 14m112 51V31l-16 14" stroke="#c8874c" stroke-width="5" fill="none"/>'+
 '<path d="M17 76h142v8H17Z" fill="#79432a"/><path d="M17 78h142" stroke="#e1a25b" stroke-width="4"/>'+
 cage(34,'#f85e35','#642d29')+cage(72,'#ffde47','#e69130')+cage(110,'#97ceeb','#3e709a')+
 '<path d="M10 31 30 9h118l19 22z" fill="#be542c"/>'+
 '<path d="M34 10 18 31m29-21L32 31m28-21L50 31m23-21-5 21m20-21v21m13-21 6 21m7-21 11 21m3-21 14 21m-1-21 17 21" stroke="#ed8a4c" stroke-width="4"/>'+
 '<path d="M10 32h157M28 9h121" stroke="#75311e" stroke-width="6"/>'+
 '<path d="M10 30h157M28 7h121" stroke="#f59b5e" stroke-width="3"/>'

const table='<path fill="#71432b" d="M25 42h13v55H25zm103 0h13v55h-13zM47 29h10v45H47zm102 0h10v45h-10z"/>'+
 '<path fill="#bf773c" d="M25 52h116v11H25zm5 27h105v7H30z"/><path fill="#efb761" d="M14 39l30-20h126l-22 20Z"/>'+
 '<path fill="#a65c31" d="M14 39h134v12H14z"/><path fill="#713f2c" d="M148 39l22-20v12l-22 20z"/>'+
 '<path stroke="#b07340" stroke-width="2" d="M27 32h128M36 25h125"/><path fill="#344348" d="M24 91h15v7H24zm103 0h15v7h-15z"/>'
const cabinet=glass=>'<path fill="#4a332b" d="M28 17h116v82H28z"/><path fill="#8d4e2a" d="M144 17l15-9v80l-15 11z"/>'+
 '<path fill="#efbd73" d="M23 15l15-9h125l-14 9z"/><path fill="#bd7745" d="M23 15h126v8H23zm5 8h9v75h-9zm107 0h9v75h-9zM24 89h124v9H24z"/>'+
 '<path fill="#eba45b" d="M31 98h15v6H31zm95 0h15v6h-15zM36 80h100v8H36z"/>'+
 (glass?'<path fill="#66b6c3" opacity=".51" d="M38 23h96v57H38z"/><path fill="#fff" opacity=".32" d="M38 56l34-33h14L38 71zm51 24l45-45v12l-32 33Z"/>'+
 '<path fill="#d29553" d="M84 23h4v57h-4z"/><path fill="#ffc650" d="M76 45h4v14h-4zm16 0h4v14h-4z"/>':
 '<path fill="#d69854" d="M37 38h98v6H37zm0 20h98v6H37z"/><path fill="#714534" d="M37 44h98v4H37zm0 20h98v4H37z"/>')
const bed='<path fill="#9d5931" d="M17 25h34v66H17zm7 59h128v15H24z"/><path fill="#ecc488" d="M17 25l23-12h14v47H40V28H17zM19 62l35-22h110l-35 22z"/><path fill="#fff3db" d="M24 57l28-17 26 3-29 20-25 8z"/><path fill="#61969c" d="M46 63l32-20h84l-31 22v18H46z"/><path fill="#afe2d9" d="M57 63l30-20h8L65 63v20h-8z"/><path fill="#bd7745" d="M125 54h9v45h-9zm9 7 28-17v26l-28 17z"/>'
const sofa='<path fill="#955434" d="M23 70h135v18H23zm5 12h10v16H28zm114 0h10v16h-10z"/><rect x="28" y="18" width="124" height="52" rx="11" fill="#41847f"/><path stroke="#265959" stroke-width="3" d="M90 19v55"/><rect x="28" y="57" width="124" height="20" rx="7" fill="#74b3a5"/><path fill="#ddb171" d="M15 44h21v38H15zm129 0h21v38h-21z"/><path fill="#ffdb88" d="M47 29l24 7-5 24-25-6z"/>'
const drawings={rack,armory,shed,cabin,coop,aviary,lynxBait,table,bed,sofa,shelf:cabinet(false),showcase:cabinet(true)}
export function illustration(kind){
 return '<svg viewBox="0 0 180 114" aria-hidden="true"><ellipse cx="92" cy="93" rx="72" ry="12" fill="#090d0d" opacity=".34"/>'+drawings[kind]+'</svg>'
}
