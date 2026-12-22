// Los mismos distintivos en el vestuario y en el recorrido de niveles.
const shirts=[
 ['#974034','#dac398','<path d="M15 8v17M18 12h4v3h-4z"/>'],
 ['#376952','#fbda55','<path d="M12 9v17M15 12h5v2h-5zM10 14h2v3h-2z"/>'],
 ['#ff842f','#f3f5e1','<path stroke-width="2.6" d="M8 16h16M8 21h16M12 7v9M20 7v9"/>'],
 ['#687451','#313e30','<path d="m5 10 5 1 4-4 3 6-7 5ZM22 7l4 4-5 5-4-3ZM9 24l5-4 5 3-2 5H9ZM21 18l3 2v5l-4-1Z"/>'],
 ['#35404e','#ffdc38','<path stroke-width="2.5" d="m4 10 4 2m20-2-4 2M8 21h16M8 16h16"/>'],
 ['#3179ca','#162f64','<path d="M12 6h-2v12h12V6h-2v6h-8Z"/><path stroke="#bce4ff" d="M13 14h6v3h-6z"/>'],
 ['#c7443b','#fff5dc','<path d="M11 5v21M21 5v21"/><text x="16" y="20">10</text>'],
 ['#9edbfb','#fff','<path stroke-width="3" d="M10 6v20M16 8v18M22 6v20"/><text x="16" y="20" fill="#192c40">9</text>'],
 ['#b52e35','#461d28','<path stroke-width="3" opacity=".8" d="M5 10h22M8 16h16M8 22h16M11 7v19M17 8v18M22 6v20"/><path stroke="#e67465" d="M14 8v18"/>'],
 ['#146351','#f5e1b5','<path d="M7 6l3-1-2 8-2 3-5-3ZM25 6l-3-1 2 8 2 3 5-3ZM9 24h14"/><text x="17" y="21">R</text>'],
 ['#12a3af','#fff','<path fill="#132f4c" stroke="none" d="M12 4q4 6 8 0l6 2 4 5H2l4-5Z"/><path stroke-width="3.5" d="M11 17h10M16 12v10"/><path d="M9 24h14"/>'],
 ['#272c35','#ffd055','<path stroke-width="2" d="M5 9h22M3 12h26M16 5v21"/><path fill="#171e28" d="M11 14h10v5l-5 4-5-4Z"/><text x="16" y="19" style="font-size:7px">322</text>'],
 ['#e44332','#fff','<path stroke-width="3" d="M6 8h20M4 11h24"/><path stroke-width="3" stroke="#1b2224" d="M6 8h3m3 0h3m3 0h3m3 0h2M4 11h2m3 0h3m3 0h3m3 0h3m3 0h2"/><text x="16" y="24">22</text>'],
 ['#562696','#33e7fb','<path fill="none" stroke-width="2.7" d="m6 8 10 8L26 8M9 24h14"/><path fill="none" stroke-width="2.4" stroke="#ff50b6" d="m8 14 8 6 8-6"/>'],
 ['#ddeafa','#74a7c8','<path d="M6 8h6v4h5v5h-7v-4H5ZM21 7h4v4h-4Zm-6 14h4v-7h4v11h-8Z"/><path fill="#32628e" stroke="none" d="M6 11h4v4H6zm9-3h4v4h-4zm-7 12h5v5H8zm10-2h6v4h-6Z"/>'],
 ['#161921','#ffce50','<path fill="none" stroke-width="2" d="m7 6 9 5 9-5M9 21q0 4 6 4m8-4q0 4-6 4M3 11l4 2m22-2-4 2"/><text x="16" y="21" style="font-size:11px">100</text>']
]
function shirt(i){
 const [main,trim,pattern]=shirts[i]
 return `<svg viewBox="0 0 32 32" class="kitIcon" aria-hidden="true">
  <path fill="${main}" stroke="#fff" stroke-opacity=".38" d="M12 4q4 6 8 0l6 2 5 7-5 3-2-3v14H8V13l-2 3-5-3 5-7Z"/>
  <g stroke="${trim}" fill="${trim}">${pattern}</g><path stroke="#0005" d="M8 26h16M11 4q5 9 10 0"/></svg>`
}
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const lens=[
 icon('M4 20 20 4M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0'),
 icon('M2 9h8v4a4 4 0 0 1-8 0Zm12 0h8v4a4 4 0 0 1-8 0Zm-4 2h4M3 12h6m6 0h6M4 14h4m8 0h4'),
 icon('M2 11Q2 6 10 8q2 6-4 9-5 0-4-6Zm20 0q0-5-8-3-2 6 4 9 5 0 4-6ZM9 8h6m-5 3h4'),
 icon('M2 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm12 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm-4-1h4'),
 accessory('<g stroke="#ffd4c3" fill="#db6099"><circle cx="8" cy="16" r="6"/><circle cx="24" cy="16" r="6"/></g><path stroke="#ffd4c3" d="M14 15h4M5 15l3-2m13 2 3-2"/>'),
 accessory('<path stroke="#91bdef" fill="#152b46" d="M1 11h30v9h-5V11H6v9H1Z"/><path fill="#1786cc" stroke="#fff" d="M4 10Q16 6 28 10V20Q27 22 21 22L16 18 11 22Q5 22 4 20Z"/><path stroke="#70edff" d="M8 17l6-6m1 4 4-4"/>'),
 accessory('<path stroke="#2a1418" fill="#ff8231" d="M1 11Q16 13 31 11L27 19Q20 24 16 15 10 24 5 19Z"/><path stroke="#ffe893" d="M5 14h7m8 0h7"/>'),
 accessory('<path fill="#161925" stroke="#fdd86a" d="M2 12 7 9 14 12 13 19 8 22 2 19ZM18 12 25 9 30 12 30 19 24 22 19 19ZM14 13Q16 11 18 13"/><path stroke="#fff9" d="m5 15 3-2m13 2 3-2"/>')
]
function accessory(art){
 return '<svg class="kitIcon" viewBox="0 0 32 32" aria-hidden="true"><g stroke-width="1.5">'+art+'</g></svg>'
}
const hats=[
 lens[0],
 accessory('<path fill="#cc3440" stroke="#ff7f69" d="M4 20Q3 7 15 7Q26 7 26 19Z"/><path stroke="#8f232e" fill="#a82834" d="M4 19h23l4 4Q26 27 4 19Z"/><path stroke="#fff" d="M15 17v-6h3c3 0 3 3 0 3h-3m2 0 3 3"/>'),
 accessory('<path fill="#167d88" stroke="#74ddd8" d="M6 22Q4 6 16 6T26 22Z"/><path stroke="#87cfd1" d="m10 17 2-8m4 8V8m6 9-2-8"/><rect x="4" y="17" width="24" height="8" rx="2" stroke="#a9ede2" fill="#219da6"/><path stroke="#fff8d5" d="M20 20h3v2h-3Z"/>'),
 accessory('<path stroke="#f8c78b" fill="#b87741" d="M8 20 10 8Q11 6 15 9Q19 7 22 8L24 20Z"/><path stroke="#5b3425" stroke-width="3" d="M10 16h13"/><path fill="#935732" stroke="#e3ac6f" d="M1 17Q16 22 31 17Q28 24 16 24T1 17Z"/>'),
 accessory('<path stroke="#fff6ac" fill="#ffb629" d="M5 21Q4 8 16 8T27 21L31 23H1Z"/><path stroke="#9e640f" d="M12 9 13 16m7-7-1 7M7 19h18"/><path fill="#ffe58c" stroke="#fff6ac" d="M14 16V7h4v9Z"/>'),
 accessory('<path stroke="#b1b8c5" fill="#131823" d="M2 16Q2 12 10 10Q20 5 27 11Q30 15 28 21H8Z"/><path stroke="#787e8b" stroke-width="3" d="M9 22h18"/><path stroke="#ffcf55" fill="#ffcf55" d="m22 13 1 2 3 1-3 1-1 2-1-2-3-1 3-1Z"/>')
]

export function avatarIcon(field,index){
 if(field==='outfit')return shirt(index)
 return (field==='hat'?hats:lens)[index]
}
