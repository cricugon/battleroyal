// The portrait in the roster must use the same seed as the 3D character.
export function hash(value){
 let n=1
 for(const char of String(value))n=(Math.imul(n,31)+char.charCodeAt(0))>>>0
 return n
}
