// Node normalises handshake header names to lower case. The result is only
// a display hint for the roster, and includes tablets in the mobile group.
export function detectDevice(headers,hints={}){
 const ua=headers?.['user-agent']||''
 if(hints?.touchDevice===true||headers?.['sec-ch-ua-mobile']==='?1')return 'mobile'
 // Tablets may advertise a desktop layout even with an Android platform.
 if(/^"?(Android|iOS|iPadOS)"?$/i.test(headers?.['sec-ch-ua-platform']))return 'mobile'
 if(/Android|iPhone|iPad|iPod|Mobile|Tablet|Kindle|Silk\/|Windows Phone|Opera Mini/i.test(ua))return 'mobile'
 // iPadOS Safari in desktop mode can present the same UA as macOS Safari.
 if(hints?.macTouch===true&&/\bMacintosh\b/i.test(ua))return 'mobile'
 return 'pc'
}
