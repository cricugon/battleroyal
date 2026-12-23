// Android tablets requesting the desktop site can present themselves as
// Linux PCs. Attaching a mouse can also change the primary pointer to fine.
export function touchDevice(view=globalThis,nav=view.navigator??{}){
 if(view.matchMedia?.('(pointer:coarse)').matches)return true
 if(nav.userAgentData?.platform==='Android'||/Android|iPad|iPhone|iPod/i.test(nav.userAgent))return true
 return nav.maxTouchPoints>0&&/Linux|MacIntel/i.test(nav.platform)
}
